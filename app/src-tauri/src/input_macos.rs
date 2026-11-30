//! macOS 输入监听。事件监听只读，键位和按键脉冲只在内存中保留。

use std::collections::BTreeSet;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use core_foundation::runloop::{kCFRunLoopDefaultMode, CFRunLoop, CFRunLoopSource};
use core_graphics::event::{
    CGEvent, CGEventTap, CGEventTapLocation, CGEventTapOptions, CGEventTapPlacement, CGEventType,
    CallbackResult, EventField, KeyCode,
};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use crate::input_frame::{now_ms, CursorPos, InputFrame, Permissions, PointingDevice, PulseEvent};
use crate::state::SharedState;
use crate::windowctl::cursor_in_window;

const TICK: Duration = Duration::from_millis(33);
const PERMISSION_CHECK: Duration = Duration::from_millis(500);
const RETRY_INTERVAL: Duration = Duration::from_secs(1);
const TYPING_ACTIVE: Duration = Duration::from_millis(400);
// Values from the macOS SDK's IOLLEvent.h and CGEventTypes.h.
const TOUCH_MOUSE_SUBTYPE: i64 = 3;
const SCROLL_PHASE: u32 = 99;
const SCROLL_MOMENTUM_PHASE: u32 = 123;
const SCROLL_MAY_BEGIN: i64 = 128;
const SCROLL_ENDED: i64 = 4;
const SCROLL_CANCELLED: i64 = 8;
const TRACKPAD_SCROLL_THRESHOLD: i64 = 18;
const TRACKPAD_SCROLL_COOLDOWN: Duration = Duration::from_millis(220);
const MOUSE_SCROLL_COOLDOWN: Duration = Duration::from_millis(90);
const SCROLL_IDLE_RESET: Duration = Duration::from_millis(220);
const TRACKPAD_HYSTERESIS: Duration = Duration::from_millis(450);
const CURSOR_JITTER_THRESHOLD: f64 = 2.0;
const NO_CURSOR: CursorPos = CursorPos {
    x: -10000.0,
    y: -10000.0,
};

static PULSE_SEQ: AtomicU64 = AtomicU64::new(1);
static STATUS: Mutex<Option<PanelStatus>> = Mutex::new(None);

#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGPreflightListenEventAccess() -> bool;
    fn CGRequestListenEventAccess() -> bool;
}

#[link(name = "ApplicationServices", kind = "framework")]
extern "C" {
    fn AXIsProcessTrusted() -> bool;
}

#[link(name = "Carbon", kind = "framework")]
extern "C" {
    fn IsSecureEventInputEnabled() -> u8;
}

#[derive(Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct PanelStatus {
    permissions: Permissions,
    privacy: bool,
    system_privacy: bool,
    paused: bool,
    typing_active: bool,
}

fn permissions(
    enabled: bool,
    input_mon: bool,
    ax_trusted: bool,
    running: bool,
    paused: bool,
    tap_failed: bool,
) -> Permissions {
    let allowed = input_mon || ax_trusted;
    let message = match (enabled, allowed, paused, running, tap_failed) {
        (false, ..) => "全局输入同步已关闭",
        (true, false, ..) => "全局输入同步已开启但未取得权限：若覆盖安装前已授权，请先在「输入监控」中取消勾选或移除旧项后重新添加并重启",
        (true, true, true, ..) => "已暂停 · 休息中",
        (true, true, false, false, true) => {
            "监听未启动：请在「输入监控」中取消勾选或移除旧项后重新勾选 REA Clack Pet 并重启应用"
        }
        (true, true, false, false, false) => "正在连接输入监听",
        (true, true, false, true, _) => "",
    };
    Permissions {
        input_monitoring: input_mon,
        accessibility: ax_trusted,
        supported: true,
        listener_running: running,
        message: message.into(),
    }
}

pub fn request_input_monitoring() {
    // 只有用户在设置中打开全局同步或主动点击请求授权时才调用系统授权弹窗。
    unsafe {
        if !CGPreflightListenEventAccess() {
            CGRequestListenEventAccess();
        }
    }
}

pub fn open_privacy_settings() -> Result<(), String> {
    std::process::Command::new("open")
        .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent")
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("无法打开系统设置: {e}"))
}

pub struct InputService;

impl InputService {
    pub fn start_emitter(app: &AppHandle) {
        let handle = app.clone();
        std::thread::Builder::new()
            .name("macos-input".into())
            .spawn(move || input_loop(handle))
            .expect("启动 macOS 输入线程失败");
    }
}

pub fn snapshot_frame() -> serde_json::Value {
    let status = STATUS.lock().unwrap().clone().unwrap_or(PanelStatus {
        permissions: permissions(false, false, false, false, false, false),
        privacy: false,
        system_privacy: false,
        paused: false,
        typing_active: false,
    });
    serde_json::json!(InputFrame {
        seq: 0,
        keys: vec![],
        buttons: vec![],
        cursor: NO_CURSOR,
        pointing_device: PointingDevice::Mouse,
        pulses: vec![],
        privacy: status.privacy,
        system_privacy: status.system_privacy,
        typing_active: status.typing_active,
        paused: status.paused,
        permissions: status.permissions,
    })
}

#[derive(Default)]
struct Capture {
    privacy: bool,
    keys: BTreeSet<&'static str>,
    buttons: BTreeSet<&'static str>,
    pulses: Vec<PulseEvent>,
    last_keydown: Option<Instant>,
    interrupted: bool,
    pointing_device: Option<PointingDevice>,
    scroll_device: Option<PointingDevice>,
    scroll_accum_x: i64,
    scroll_accum_y: i64,
    last_scroll_event: Option<Instant>,
    last_scroll_pulse: Option<Instant>,
    last_trackpad_seen: Option<Instant>,
}

impl Capture {
    fn clear_keys(&mut self) {
        self.keys.clear();
        self.pulses
            .retain(|p| p.code.starts_with("Mouse") || p.code.starts_with("Wheel"));
        self.last_keydown = None;
    }

    fn record(&mut self, kind: CGEventType, event: &CGEvent) {
        use CGEventType::*;
        let is_keyboard = matches!(kind, KeyDown | KeyUp | FlagsChanged);
        if is_keyboard {
            // 系统启用安全键盘输入后，清除旧键位和尚未发出的键盘脉冲。
            if secure_input() {
                self.clear_keys();
                return;
            }
            if self.privacy {
                if matches!(kind, KeyDown | FlagsChanged) {
                    self.last_keydown = Some(Instant::now());
                }
                return;
            }

            let key = event.get_integer_value_field(EventField::KEYBOARD_EVENT_KEYCODE) as u16;
            if let Some(code) = key_code(key) {
                if key == KeyCode::CAPS_LOCK && matches!(kind, FlagsChanged) {
                    self.pulses.push(pulse(code));
                    return;
                }
                let down = match kind {
                    KeyDown => true,
                    KeyUp => false,
                    _ => modifier_down(key, event.get_flags().bits()),
                };
                update_held(&mut self.keys, &mut self.pulses, code, down);
            }
        } else if !self.privacy {
            self.observe_pointing_device(kind, event);
            let button = match kind {
                LeftMouseDown | LeftMouseUp => "MouseLeft",
                RightMouseDown | RightMouseUp => "MouseRight",
                OtherMouseDown | OtherMouseUp => {
                    match event.get_integer_value_field(EventField::MOUSE_EVENT_BUTTON_NUMBER) {
                        2 => "MouseMiddle",
                        3 => "MouseBack",
                        4 => "MouseForward",
                        _ => return,
                    }
                }
                ScrollWheel => {
                    let delta = event
                        .get_integer_value_field(EventField::SCROLL_WHEEL_EVENT_POINT_DELTA_AXIS_1);
                    let horizontal = event
                        .get_integer_value_field(EventField::SCROLL_WHEEL_EVENT_POINT_DELTA_AXIS_2);
                    let phase = event.get_integer_value_field(SCROLL_PHASE);
                    let momentum = event.get_integer_value_field(SCROLL_MOMENTUM_PHASE);
                    let continuous =
                        event.get_integer_value_field(EventField::SCROLL_WHEEL_EVENT_IS_CONTINUOUS) != 0;
                    self.record_scroll(
                        delta,
                        horizontal,
                        continuous,
                        phase,
                        momentum,
                        Instant::now(),
                    );
                    return;
                }
                _ => return,
            };
            let down = matches!(kind, LeftMouseDown | RightMouseDown | OtherMouseDown);
            update_held(&mut self.buttons, &mut self.pulses, button, down);
        }
    }

    fn record_scroll(
        &mut self,
        delta_y: i64,
        delta_x: i64,
        continuous: bool,
        phase: i64,
        momentum: i64,
        now: Instant,
    ) {
        if continuous {
            // 丢弃松手后的系统惯性滚动事件
            if momentum != 0 {
                return;
            }
            if phase == SCROLL_MAY_BEGIN
                || phase == SCROLL_ENDED
                || phase == SCROLL_CANCELLED
                || self
                    .last_scroll_event
                    .is_some_and(|prev| now.duration_since(prev) > SCROLL_IDLE_RESET)
            {
                self.scroll_accum_x = 0;
                self.scroll_accum_y = 0;
            }
            if phase == SCROLL_ENDED || phase == SCROLL_CANCELLED {
                return;
            }

            if self
                .last_scroll_pulse
                .is_some_and(|prev| now.duration_since(prev) < TRACKPAD_SCROLL_COOLDOWN)
            {
                self.last_scroll_event = Some(now);
                return;
            }

            // 反向滑动时立即清零旧累计，避免拖拽方向切换迟滞
            if (self.scroll_accum_y > 0 && delta_y < 0)
                || (self.scroll_accum_y < 0 && delta_y > 0)
            {
                self.scroll_accum_y = 0;
            }
            if (self.scroll_accum_x > 0 && delta_x < 0)
                || (self.scroll_accum_x < 0 && delta_x > 0)
            {
                self.scroll_accum_x = 0;
            }

            self.scroll_accum_y += delta_y;
            self.scroll_accum_x += delta_x;
            self.last_scroll_event = Some(now);

            let abs_y = self.scroll_accum_y.abs();
            let abs_x = self.scroll_accum_x.abs();
            if abs_y.max(abs_x) < TRACKPAD_SCROLL_THRESHOLD {
                return;
            }

            // 轴向主次判定，抑制斜向手势抖动
            let code = if abs_y * 2 >= abs_x * 3 || abs_y >= abs_x {
                if self.scroll_accum_y > 0 {
                    "WheelUp"
                } else {
                    "WheelDown"
                }
            } else if self.scroll_accum_x > 0 {
                "WheelLeft"
            } else {
                "WheelRight"
            };

            self.scroll_accum_x = 0;
            self.scroll_accum_y = 0;
            self.last_scroll_pulse = Some(now);
            self.pulses.push(pulse(code));
        } else {
            if self
                .last_scroll_pulse
                .is_some_and(|prev| now.duration_since(prev) < MOUSE_SCROLL_COOLDOWN)
            {
                return;
            }
            let code = match (delta_y, delta_x) {
                (y, _) if y > 0 => "WheelUp",
                (y, _) if y < 0 => "WheelDown",
                (_, x) if x > 0 => "WheelLeft",
                (_, x) if x < 0 => "WheelRight",
                _ => return,
            };
            self.last_scroll_pulse = Some(now);
            self.pulses.push(pulse(code));
        }
    }

    fn observe_pointing_device(&mut self, kind: CGEventType, event: &CGEvent) {
        let now = Instant::now();
        if matches!(kind, CGEventType::ScrollWheel) {
            let phase = event.get_integer_value_field(SCROLL_PHASE);
            let momentum = event.get_integer_value_field(SCROLL_MOMENTUM_PHASE);
            let continuous =
                event.get_integer_value_field(EventField::SCROLL_WHEEL_EVENT_IS_CONTINUOUS) != 0;
            if phase == SCROLL_MAY_BEGIN || (continuous && phase != 0) {
                self.scroll_device = Some(PointingDevice::Trackpad);
                self.last_trackpad_seen = Some(now);
            } else if !continuous && phase == 0 && momentum == 0 {
                self.scroll_device = Some(PointingDevice::Mouse);
                self.last_trackpad_seen = None;
            }
            // Continuous scrolling and momentum can also come from a Magic Mouse.
            if let Some(device) = self.scroll_device {
                self.pointing_device = Some(device);
            }
        } else {
            let subtype = event.get_integer_value_field(EventField::MOUSE_EVENT_SUB_TYPE);
            match subtype {
                TOUCH_MOUSE_SUBTYPE => {
                    self.pointing_device = Some(PointingDevice::Trackpad);
                    self.last_trackpad_seen = Some(now);
                }
                0 => {
                    let is_explicit_click = matches!(
                        kind,
                        CGEventType::LeftMouseDown
                            | CGEventType::RightMouseDown
                            | CGEventType::OtherMouseDown
                    );
                    let in_trackpad_hysteresis = !is_explicit_click
                        && self
                            .last_trackpad_seen
                            .is_some_and(|t| now.duration_since(t) < TRACKPAD_HYSTERESIS);
                    if !in_trackpad_hysteresis {
                        self.pointing_device = Some(PointingDevice::Mouse);
                    }
                }
                _ => {}
            }
            self.scroll_device = None;
        }
    }
}

fn pulse(code: &str) -> PulseEvent {
    PulseEvent {
        id: PULSE_SEQ.fetch_add(1, Ordering::Relaxed),
        code: code.into(),
        at_ms: now_ms(),
    }
}

fn update_held(
    held: &mut BTreeSet<&'static str>,
    pulses: &mut Vec<PulseEvent>,
    code: &'static str,
    down: bool,
) {
    if down {
        if held.insert(code) {
            pulses.push(pulse(code));
        }
    } else {
        held.remove(code);
    }
}

// 只从输入线程和该线程的事件回调访问 Carbon 的安全输入状态。
fn secure_input() -> bool {
    unsafe { IsSecureEventInputEnabled() != 0 }
}

struct EventTap {
    _tap: CGEventTap<'static>,
    source: CFRunLoopSource,
}

impl EventTap {
    fn start(capture: Arc<Mutex<Capture>>) -> Result<Self, ()> {
        use CGEventType::*;
        let tap = CGEventTap::new(
            CGEventTapLocation::Session,
            CGEventTapPlacement::TailAppendEventTap,
            CGEventTapOptions::ListenOnly,
            vec![
                KeyDown,
                KeyUp,
                FlagsChanged,
                LeftMouseDown,
                LeftMouseUp,
                RightMouseDown,
                RightMouseUp,
                OtherMouseDown,
                OtherMouseUp,
                ScrollWheel,
                MouseMoved,
                LeftMouseDragged,
                RightMouseDragged,
                OtherMouseDragged,
            ],
            move |_, kind, event| {
                let mut capture = capture.lock().unwrap();
                match kind {
                    TapDisabledByTimeout | TapDisabledByUserInput => capture.interrupted = true,
                    _ if !capture.interrupted => capture.record(kind, event),
                    _ => {}
                }
                CallbackResult::Keep
            },
        )?;
        let source = tap.mach_port().create_runloop_source(0)?;
        CFRunLoop::get_current().add_source(&source, unsafe { kCFRunLoopDefaultMode });
        tap.enable();
        Ok(Self { _tap: tap, source })
    }
}

impl Drop for EventTap {
    fn drop(&mut self) {
        CFRunLoop::get_current().remove_source(&self.source, unsafe { kCFRunLoopDefaultMode });
    }
}

fn input_loop(app: AppHandle) {
    let capture = Arc::new(Mutex::new(Capture::default()));
    let mut tap = None;
    let mut input_mon = false;
    let mut ax_trusted = false;
    let mut allowed = false;
    let mut was_enabled = false;
    let mut tap_fail_count: u32 = 0;
    let mut next_permission_check = Instant::now();
    let mut next_retry = Instant::now();
    let mut previous_frame = None;
    let mut last_emitted_cursor: Option<CursorPos> = None;
    let mut pointing_device = PointingDevice::Mouse;
    let mut seq = 1;
    loop {
        let (enabled, privacy, paused) = {
            let state = app.state::<SharedState>();
            let settings = state.settings.lock().unwrap();
            (
                settings.input_sync_enabled,
                settings.privacy_mode,
                settings.paused,
            )
        };
        let now = Instant::now();
        if enabled != was_enabled || now >= next_permission_check {
            if enabled {
                input_mon = unsafe { CGPreflightListenEventAccess() };
                ax_trusted = unsafe { AXIsProcessTrusted() };
                allowed = input_mon || ax_trusted;
            } else {
                input_mon = false;
                ax_trusted = false;
                allowed = false;
                tap_fail_count = 0;
            }
            next_permission_check = now + PERMISSION_CHECK;
            was_enabled = enabled;
        }

        let mut state = capture.lock().unwrap();
        if !allowed || paused || state.interrupted || !enabled {
            tap = None;
        }
        if tap.is_none() || privacy != state.privacy {
            *state = Capture {
                privacy,
                ..Capture::default()
            };
        }
        if enabled && allowed && !paused && tap.is_none() && now >= next_retry {
            drop(state);
            match EventTap::start(Arc::clone(&capture)) {
                Ok(t) => {
                    tap = Some(t);
                    tap_fail_count = 0;
                }
                Err(()) => {
                    tap_fail_count = tap_fail_count.saturating_add(1);
                }
            }
            next_retry = now + RETRY_INTERVAL;
            state = capture.lock().unwrap();
        }

        let running = tap.is_some();
        let secure = running && secure_input();
        if secure {
            state.clear_keys();
        }
        if let Some(device) = state.pointing_device.take() {
            pointing_device = device;
        }
        let status = PanelStatus {
            permissions: permissions(
                enabled,
                input_mon,
                ax_trusted,
                running,
                paused,
                tap_fail_count >= 2,
            ),
            privacy,
            system_privacy: secure,
            paused,
            typing_active: privacy
                && state
                    .last_keydown
                    .is_some_and(|at| at.elapsed() < TYPING_ACTIVE),
        };
        let mut frame = InputFrame {
            seq: 0,
            keys: state.keys.iter().copied().map(str::to_owned).collect(),
            buttons: state.buttons.iter().copied().map(str::to_owned).collect(),
            cursor: NO_CURSOR,
            pointing_device,
            pulses: std::mem::take(&mut state.pulses),
            privacy,
            system_privacy: secure,
            typing_active: status.typing_active,
            paused,
            permissions: status.permissions.clone(),
        };
        drop(state);

        if let Some(cursor) = app
            .get_webview_window("main")
            .as_ref()
            .and_then(cursor_in_window)
        {
            let mut next_cursor = CursorPos {
                x: cursor.x.round(),
                y: cursor.y.round(),
            };
            // 触控板微颤防抖：无按键/脉冲时忽略 < 2.0px 的静止微抖
            if pointing_device == PointingDevice::Trackpad
                && frame.pulses.is_empty()
                && frame.keys.is_empty()
                && frame.buttons.is_empty()
            {
                if let Some(prev_c) = last_emitted_cursor {
                    if (next_cursor.x - prev_c.x).hypot(next_cursor.y - prev_c.y)
                        < CURSOR_JITTER_THRESHOLD
                    {
                        next_cursor = prev_c;
                    }
                }
            }
            frame.cursor = next_cursor;
            last_emitted_cursor = Some(next_cursor);
        }
        let status_changed = {
            let mut last = STATUS.lock().unwrap();
            let changed = last.as_ref() != Some(&status);
            if changed {
                *last = Some(status.clone());
            }
            changed
        };
        if status_changed {
            crate::tray::sync_input_health(&app, enabled, paused, running);
            let _ = app.emit_to("settings", "panel-status", &status);
        }
        if previous_frame.as_ref() != Some(&frame) {
            frame.seq = seq;
            let _ = app.emit_to("main", "pet-input", &frame);
            seq += 1;
            frame.seq = 0;
            frame.pulses.clear();
            previous_frame = Some(frame);
        }
        if running {
            CFRunLoop::run_in_mode(unsafe { kCFRunLoopDefaultMode }, TICK, false);
        } else {
            std::thread::sleep(TICK);
        }
    }
}

// IOKit device-specific modifier bits distinguish left and right modifier keys.
fn modifier_down(key: u16, flags: u64) -> bool {
    let mask = match key {
        KeyCode::CONTROL => 0x0001,
        KeyCode::SHIFT => 0x0002,
        KeyCode::RIGHT_SHIFT => 0x0004,
        KeyCode::COMMAND => 0x0008,
        KeyCode::RIGHT_COMMAND => 0x0010,
        KeyCode::OPTION => 0x0020,
        KeyCode::RIGHT_OPTION => 0x0040,
        KeyCode::RIGHT_CONTROL => 0x2000,
        KeyCode::FUNCTION => 0x00800000,
        _ => return false,
    };
    flags & mask != 0
}

fn key_code(key: u16) -> Option<&'static str> {
    let code = match key {
        KeyCode::ANSI_A => "KeyA",
        KeyCode::ANSI_B => "KeyB",
        KeyCode::ANSI_C => "KeyC",
        KeyCode::ANSI_D => "KeyD",
        KeyCode::ANSI_E => "KeyE",
        KeyCode::ANSI_F => "KeyF",
        KeyCode::ANSI_G => "KeyG",
        KeyCode::ANSI_H => "KeyH",
        KeyCode::ANSI_I => "KeyI",
        KeyCode::ANSI_J => "KeyJ",
        KeyCode::ANSI_K => "KeyK",
        KeyCode::ANSI_L => "KeyL",
        KeyCode::ANSI_M => "KeyM",
        KeyCode::ANSI_N => "KeyN",
        KeyCode::ANSI_O => "KeyO",
        KeyCode::ANSI_P => "KeyP",
        KeyCode::ANSI_Q => "KeyQ",
        KeyCode::ANSI_R => "KeyR",
        KeyCode::ANSI_S => "KeyS",
        KeyCode::ANSI_T => "KeyT",
        KeyCode::ANSI_U => "KeyU",
        KeyCode::ANSI_V => "KeyV",
        KeyCode::ANSI_W => "KeyW",
        KeyCode::ANSI_X => "KeyX",
        KeyCode::ANSI_Y => "KeyY",
        KeyCode::ANSI_Z => "KeyZ",
        KeyCode::ANSI_0 => "Digit0",
        KeyCode::ANSI_1 => "Digit1",
        KeyCode::ANSI_2 => "Digit2",
        KeyCode::ANSI_3 => "Digit3",
        KeyCode::ANSI_4 => "Digit4",
        KeyCode::ANSI_5 => "Digit5",
        KeyCode::ANSI_6 => "Digit6",
        KeyCode::ANSI_7 => "Digit7",
        KeyCode::ANSI_8 => "Digit8",
        KeyCode::ANSI_9 => "Digit9",
        KeyCode::ANSI_EQUAL => "Equal",
        KeyCode::ANSI_MINUS => "Minus",
        KeyCode::ANSI_LEFT_BRACKET => "BracketLeft",
        KeyCode::ANSI_RIGHT_BRACKET => "BracketRight",
        KeyCode::ANSI_QUOTE => "Quote",
        KeyCode::ANSI_SEMICOLON => "Semicolon",
        KeyCode::ANSI_BACKSLASH => "Backslash",
        KeyCode::ANSI_COMMA => "Comma",
        KeyCode::ANSI_SLASH => "Slash",
        KeyCode::ANSI_PERIOD => "Period",
        KeyCode::ANSI_GRAVE => "Backquote",
        KeyCode::ISO_SECTION => "IntlBackslash",
        KeyCode::JIS_YEN => "IntlYen",
        KeyCode::JIS_UNDERSCORE => "IntlRo",
        KeyCode::JIS_EISU => "Lang2",
        KeyCode::JIS_KANA => "Lang1",
        KeyCode::RETURN => "Enter",
        KeyCode::TAB => "Tab",
        KeyCode::SPACE => "Space",
        KeyCode::DELETE => "Backspace",
        KeyCode::ESCAPE => "Escape",
        KeyCode::COMMAND => "MetaLeft",
        KeyCode::RIGHT_COMMAND => "MetaRight",
        KeyCode::SHIFT => "ShiftLeft",
        KeyCode::RIGHT_SHIFT => "ShiftRight",
        KeyCode::CAPS_LOCK => "CapsLock",
        KeyCode::OPTION => "AltLeft",
        KeyCode::RIGHT_OPTION => "AltRight",
        KeyCode::CONTROL => "ControlLeft",
        KeyCode::RIGHT_CONTROL => "ControlRight",
        KeyCode::FUNCTION => "Fn",
        KeyCode::HOME => "Home",
        KeyCode::PAGE_UP => "PageUp",
        KeyCode::FORWARD_DELETE => "Delete",
        KeyCode::END => "End",
        KeyCode::PAGE_DOWN => "PageDown",
        KeyCode::LEFT_ARROW => "ArrowLeft",
        KeyCode::RIGHT_ARROW => "ArrowRight",
        KeyCode::UP_ARROW => "ArrowUp",
        KeyCode::DOWN_ARROW => "ArrowDown",
        KeyCode::ANSI_KEYPAD_DECIMAL => "NumpadDecimal",
        KeyCode::ANSI_KEYPAD_MULTIPLY => "NumpadMultiply",
        KeyCode::ANSI_KEYPAD_PLUS => "NumpadAdd",
        KeyCode::ANSI_KEYPAD_CLEAR => "NumLock",
        KeyCode::ANSI_KEYPAD_DIVIDE => "NumpadDivide",
        KeyCode::ANSI_KEYPAD_ENTER => "NumpadEnter",
        KeyCode::ANSI_KEYPAD_MINUS => "NumpadSubtract",
        KeyCode::ANSI_KEYPAD_EQUAL => "NumpadEqual",
        KeyCode::JIS_KEYPAD_COMMA => "NumpadComma",
        KeyCode::ANSI_KEYPAD_0 => "Numpad0",
        KeyCode::ANSI_KEYPAD_1 => "Numpad1",
        KeyCode::ANSI_KEYPAD_2 => "Numpad2",
        KeyCode::ANSI_KEYPAD_3 => "Numpad3",
        KeyCode::ANSI_KEYPAD_4 => "Numpad4",
        KeyCode::ANSI_KEYPAD_5 => "Numpad5",
        KeyCode::ANSI_KEYPAD_6 => "Numpad6",
        KeyCode::ANSI_KEYPAD_7 => "Numpad7",
        KeyCode::ANSI_KEYPAD_8 => "Numpad8",
        KeyCode::ANSI_KEYPAD_9 => "Numpad9",
        KeyCode::F1 => "F1",
        KeyCode::F2 => "F2",
        KeyCode::F3 => "F3",
        KeyCode::F4 => "F4",
        KeyCode::F5 => "F5",
        KeyCode::F6 => "F6",
        KeyCode::F7 => "F7",
        KeyCode::F8 => "F8",
        KeyCode::F9 => "F9",
        KeyCode::F10 => "F10",
        KeyCode::F11 => "F11",
        KeyCode::F12 => "F12",
        KeyCode::F13 => "F13",
        KeyCode::F14 => "F14",
        KeyCode::F15 => "F15",
        KeyCode::F16 => "F16",
        KeyCode::F17 => "F17",
        KeyCode::F18 => "F18",
        KeyCode::F19 => "F19",
        KeyCode::F20 => "F20",
        _ => return None,
    };
    Some(code)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trackpad_filters_momentum_and_throttles_bursts() {
        let mut cap = Capture::default();
        let t0 = Instant::now();

        // 惯性滚动事件必须被完全过滤
        cap.record_scroll(-25, 0, true, 0, 2, t0);
        assert!(cap.pulses.is_empty());

        // 连续细粒度触控板滚动累计未达阈值不触发，达阈值后在冷却时间内仅触发 1 次
        for i in 0..15 {
            cap.record_scroll(-4, 0, true, 2, 0, t0 + Duration::from_millis(i * 12));
        }
        assert_eq!(cap.pulses.len(), 1);
        assert_eq!(cap.pulses[0].code, "WheelDown");

        // 冷却期过后再累计足够距离可触发第 2 次
        for i in 0..8 {
            cap.record_scroll(5, 0, true, 2, 0, t0 + Duration::from_millis(260 + i * 12));
        }
        assert_eq!(cap.pulses.len(), 2);
        assert_eq!(cap.pulses[1].code, "WheelUp");
    }

    #[test]
    fn discrete_mouse_wheel_triggers_within_mouse_cooldown() {
        let mut cap = Capture::default();
        let t0 = Instant::now();
        cap.record_scroll(-3, 0, false, 0, 0, t0);
        cap.record_scroll(-3, 0, false, 0, 0, t0 + Duration::from_millis(20));
        assert_eq!(cap.pulses.len(), 1);
        cap.record_scroll(3, 0, false, 0, 0, t0 + Duration::from_millis(120));
        assert_eq!(cap.pulses.len(), 2);
        assert_eq!(cap.pulses[1].code, "WheelUp");
    }
}
