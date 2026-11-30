//! Windows 全局键鼠输入同步适配器 —— 仅在用户明确开启 `inputSyncEnabled` 后运行。

#![cfg(windows)]

use std::collections::BTreeSet;
use std::sync::atomic::{AtomicBool, AtomicIsize, AtomicU64, Ordering};
use std::sync::mpsc;
use std::sync::{Arc, Mutex};

use tauri::{AppHandle, Emitter, Manager};
use windows::core::PCWSTR;
use windows::Win32::Foundation::{LPARAM, LRESULT, POINT, WPARAM};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::Input::KeyboardAndMouse::MapVirtualKeyW;
use windows::Win32::UI::WindowsAndMessaging::{
    CallNextHookEx, GetClassNameW, GetForegroundWindow, GetGUIThreadInfo, GetMessageW,
    GetWindowLongPtrW, PostThreadMessageW, SetWindowsHookExW, UnhookWindowsHookEx, GUITHREADINFO,
    HHOOK, KBDLLHOOKSTRUCT, LLKHF_INJECTED, LLMHF_INJECTED, MSG, WH_KEYBOARD_LL, WH_MOUSE_LL,
    WM_QUIT,
};
use windows::Win32::UI::WindowsAndMessaging::{
    WM_KEYDOWN, WM_KEYUP, WM_LBUTTONDOWN, WM_LBUTTONUP, WM_MBUTTONDOWN, WM_MBUTTONUP,
    WM_RBUTTONDOWN, WM_RBUTTONUP, WM_SYSKEYDOWN, WM_SYSKEYUP, WM_XBUTTONDOWN, WM_XBUTTONUP,
};

use crate::domain::error::AppError;
use crate::domain::input::{
    current_status_revision, evaluate_hook_permissions, filter_frame_for_privacy,
    next_status_revision, now_ms, windows_scan_to_code, CapabilityState, CursorPos,
    InputCapability, InputFrame, PanelStatus, PulseEvent, NO_CURSOR,
};
use crate::domain::settings::Settings;
use crate::providers::InputPermissionGateway;

const ES_PASSWORD: isize = 0x20;
const CURSOR_TICK_MS: u64 = 33;
const TYPING_ACTIVE_MS: u64 = 400;

pub(crate) type HealthStatusCallback = Arc<dyn Fn(&Settings, bool, &PanelStatus) + Send + Sync>;

#[derive(Default)]
pub(crate) struct WindowsInputAdapter;

impl WindowsInputAdapter {
    pub fn new() -> Self {
        Self
    }
}

impl InputPermissionGateway for WindowsInputAdapter {
    fn capability_state(&self, cap: InputCapability) -> CapabilityState {
        match cap {
            InputCapability::KeyboardActivity
            | InputCapability::PointerActivity
            | InputCapability::ScrollActivity
            | InputCapability::DeviceDiscovery
            | InputCapability::SecureInputDetection => CapabilityState::Available,
            InputCapability::TrackpadGesture
            | InputCapability::InputMonitoringPermission
            | InputCapability::AccessibilityPermission => CapabilityState::Unsupported,
        }
    }

    fn snapshot_frame(&self) -> InputFrame {
        snapshot_frame()
    }

    fn request_input_monitoring(&self) {}

    fn open_privacy_settings(&self) -> Result<(), AppError> {
        Err(AppError::Permission(
            "Windows 平台无需且不支持输入监控隐私设置入口".into(),
        ))
    }
}

pub(crate) fn start_emitter(
    app: &AppHandle,
    settings: Arc<Mutex<Settings>>,
    on_status_change: HealthStatusCallback,
) {
    *HEALTH_DISPATCH.lock().unwrap() = Some((Arc::clone(&settings), Arc::clone(&on_status_change)));
    InputService::start_emitter(app, settings, on_status_change);
}

#[derive(Default)]
struct InputShared {
    keys: BTreeSet<String>,
    buttons: BTreeSet<String>,
    pulses: Vec<PulseEvent>,
    last_keydown_ms: u64,
    system_privacy: bool,
}

static KB_HOOK: AtomicIsize = AtomicIsize::new(0);
static MOUSE_HOOK: AtomicIsize = AtomicIsize::new(0);
static HOOK_THREAD_ID: AtomicU64 = AtomicU64::new(0);
static RUNNING: AtomicBool = AtomicBool::new(false);
static ENABLED: AtomicBool = AtomicBool::new(false);
static HOOK_FAILED: AtomicBool = AtomicBool::new(false);
static SHARED: Mutex<InputShared> = Mutex::new(InputShared::new());
static PULSE_SEQ: AtomicU64 = AtomicU64::new(1);
static LAST_STATUS: Mutex<Option<PanelStatus>> = Mutex::new(None);
static HEALTH_DISPATCH: Mutex<Option<(Arc<Mutex<Settings>>, HealthStatusCallback)>> =
    Mutex::new(None);

static PRIVACY_MODE: AtomicBool = AtomicBool::new(false);
static PAUSED: AtomicBool = AtomicBool::new(false);

impl InputShared {
    const fn new() -> Self {
        Self {
            keys: BTreeSet::new(),
            buttons: BTreeSet::new(),
            pulses: Vec::new(),
            last_keydown_ms: 0,
            system_privacy: false,
        }
    }

    fn clear(&mut self) {
        self.keys.clear();
        self.buttons.clear();
        self.pulses.clear();
        self.last_keydown_ms = 0;
    }
}

pub(crate) fn scan_to_code(scan: u32, extended: bool) -> Option<String> {
    windows_scan_to_code(scan, extended).map(str::to_owned)
}

unsafe fn check_system_privacy() -> bool {
    let fg = GetForegroundWindow();
    if fg.is_invalid() {
        return true;
    }
    let mut gti = GUITHREADINFO {
        cbSize: std::mem::size_of::<GUITHREADINFO>() as u32,
        ..Default::default()
    };
    if GetGUIThreadInfo(0, &mut gti).is_err() || gti.hwndFocus.is_invalid() {
        return false;
    }
    let focus = gti.hwndFocus;
    let mut buf = [0u16; 128];
    let n = GetClassNameW(focus, &mut buf);
    if n <= 0 {
        return false;
    }
    let class = String::from_utf16_lossy(&buf[..n as usize]).to_ascii_lowercase();
    if class != "edit" {
        return false;
    }

    let style = GetWindowLongPtrW(focus, windows::Win32::UI::WindowsAndMessaging::GWL_STYLE);
    (style & ES_PASSWORD) != 0
}

unsafe extern "system" fn keyboard_proc(ncode: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if ncode >= 0 {
        let kb = &*(lparam.0 as *const KBDLLHOOKSTRUCT);
        let injected = (kb.flags.0 & LLKHF_INJECTED.0) != 0;
        let paused = PAUSED.load(Ordering::Acquire);
        let running = RUNNING.load(Ordering::Acquire);
        if !injected && running && !paused {
            let user_privacy = PRIVACY_MODE.load(Ordering::Acquire);
            let vk = kb.vkCode;
            let scan = kb.scanCode;
            let extended = (kb.flags.0 & 0x1) != 0;
            let msg = wparam.0 as u32;
            let is_down = matches!(msg, WM_KEYDOWN | WM_SYSKEYDOWN);
            let is_up = matches!(msg, WM_KEYUP | WM_SYSKEYUP);
            if is_down || is_up {
                if let Ok(mut g) = SHARED.lock() {
                    if g.system_privacy {
                        // 系统密码保护期完全丢弃键盘事件（也不记录打字心跳）
                    } else if user_privacy {
                        // 隐私模式仅记录匿名按下时间戳，绝不记录键码或脉冲
                        if is_down {
                            g.last_keydown_ms = now_ms();
                        }
                    } else {
                        let code = if vk == 0x13 {
                            Some("Pause".to_string())
                        } else {
                            scan_to_code(scan, extended)
                        };
                        if let Some(code) = code {
                            if is_down {
                                if !g.keys.contains(&code) {
                                    g.pulses.push(PulseEvent {
                                        id: PULSE_SEQ.fetch_add(1, Ordering::Relaxed),
                                        code: code.clone(),
                                        at_ms: now_ms(),
                                    });
                                }
                                g.keys.insert(code);
                                g.last_keydown_ms = now_ms();
                            } else {
                                g.keys.remove(&code);
                            }
                        }
                    }
                }
            }
        }
    }
    CallNextHookEx(None, ncode, wparam, lparam)
}

unsafe extern "system" fn mouse_proc(ncode: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if ncode >= 0 {
        let ms = &*(lparam.0 as *const windows::Win32::UI::WindowsAndMessaging::MSLLHOOKSTRUCT);
        let injected = (ms.flags & LLMHF_INJECTED) != 0;
        let paused = PAUSED.load(Ordering::Acquire);
        let user_privacy = PRIVACY_MODE.load(Ordering::Acquire);
        let running = RUNNING.load(Ordering::Acquire);
        if !injected && running && !paused && !user_privacy {
            let msg = wparam.0 as u32;
            let (code, down) = match msg {
                WM_LBUTTONDOWN => (Some("MouseLeft"), true),
                WM_LBUTTONUP => (Some("MouseLeft"), false),
                WM_RBUTTONDOWN => (Some("MouseRight"), true),
                WM_RBUTTONUP => (Some("MouseRight"), false),
                WM_MBUTTONDOWN => (Some("MouseMiddle"), true),
                WM_MBUTTONUP => (Some("MouseMiddle"), false),
                WM_XBUTTONDOWN => {
                    let hi = ((ms.mouseData >> 16) & 0xffff) as u16;
                    (
                        Some(if hi == 2 { "MouseBack" } else { "MouseForward" }),
                        true,
                    )
                }
                WM_XBUTTONUP => {
                    let hi = ((ms.mouseData >> 16) & 0xffff) as u16;
                    (
                        Some(if hi == 2 { "MouseBack" } else { "MouseForward" }),
                        false,
                    )
                }
                0x20A => {
                    let delta = (ms.mouseData >> 16) as u16 as i16;
                    if delta != 0 {
                        let code = if delta > 0 { "WheelUp" } else { "WheelDown" };
                        if let Ok(mut g) = SHARED.lock() {
                            if !g.system_privacy {
                                g.pulses.push(PulseEvent {
                                    id: PULSE_SEQ.fetch_add(1, Ordering::Relaxed),
                                    code: code.into(),
                                    at_ms: now_ms(),
                                });
                            }
                        }
                    }
                    (None, false)
                }
                _ => (None, false),
            };
            if let Some(code) = code {
                if let Ok(mut g) = SHARED.lock() {
                    if !g.system_privacy {
                        if down {
                            if !g.buttons.contains(code) {
                                g.pulses.push(PulseEvent {
                                    id: PULSE_SEQ.fetch_add(1, Ordering::Relaxed),
                                    code: code.into(),
                                    at_ms: now_ms(),
                                });
                            }
                            g.buttons.insert(code.into());
                        } else {
                            g.buttons.remove(code);
                        }
                    }
                }
            }
        }
    }
    CallNextHookEx(None, ncode, wparam, lparam)
}

/// 统一 RAII 守卫：确保钩子线程无论因何退出都卸载钩子、清零 RUNNING/TID/SHARED，并在异常退出时同步 Alert。
struct HookThreadCleanup;

impl Drop for HookThreadCleanup {
    fn drop(&mut self) {
        unsafe {
            let kb = KB_HOOK.swap(0, Ordering::AcqRel);
            let mo = MOUSE_HOOK.swap(0, Ordering::AcqRel);
            if kb != 0 {
                let _ = UnhookWindowsHookEx(HHOOK(kb as *mut _));
            }
            if mo != 0 {
                let _ = UnhookWindowsHookEx(HHOOK(mo as *mut _));
            }
        }
        HOOK_THREAD_ID.store(0, Ordering::Release);
        RUNNING.store(false, Ordering::Release);
        if let Ok(mut g) = SHARED.lock() {
            g.clear();
        }
        if ENABLED.load(Ordering::Acquire) {
            HOOK_FAILED.store(true, Ordering::Release);
            let paused = PAUSED.load(Ordering::Acquire);
            let privacy = PRIVACY_MODE.load(Ordering::Acquire);
            let status = PanelStatus {
                revision: 0,
                permissions: evaluate_hook_permissions(true, false, paused, true),
                privacy,
                system_privacy: false,
                paused,
                typing_active: false,
            };
            if let Some(updated) = record_status_if_changed(status) {
                if let Some((settings_store, cb)) = HEALTH_DISPATCH.lock().unwrap().as_ref() {
                    let snap = settings_store.lock().unwrap().clone();
                    cb(&snap, false, &updated);
                }
            }
        }
    }
}

unsafe fn hook_thread_main(ready: mpsc::Sender<()>) {
    let _cleanup = HookThreadCleanup;
    HOOK_THREAD_ID.store(
        windows::Win32::System::Threading::GetCurrentThreadId() as u64,
        Ordering::Release,
    );
    let hmod = match GetModuleHandleW(PCWSTR::null()) {
        Ok(m) => m,
        Err(e) => {
            log::error!("GetModuleHandleW 失败: {e}");
            let _ = ready.send(());
            return;
        }
    };
    let hinst = windows::Win32::Foundation::HINSTANCE(hmod.0);
    let kb = SetWindowsHookExW(WH_KEYBOARD_LL, Some(keyboard_proc), Some(hinst), 0);
    let mo = SetWindowsHookExW(WH_MOUSE_LL, Some(mouse_proc), Some(hinst), 0);
    match (kb, mo) {
        (Ok(kb_hook), Ok(mo_hook)) => {
            KB_HOOK.store(kb_hook.0 as isize, Ordering::Release);
            MOUSE_HOOK.store(mo_hook.0 as isize, Ordering::Release);
            RUNNING.store(true, Ordering::Release);
            let _ = ready.send(());
        }
        (kb_res, mo_res) => {
            log::error!("钩子安装失败 kb={kb_res:?} mouse={mo_res:?}");
            if let Ok(kb_hook) = kb_res {
                let _ = UnhookWindowsHookEx(kb_hook);
            }
            if let Ok(mo_hook) = mo_res {
                let _ = UnhookWindowsHookEx(mo_hook);
            }
            let _ = ready.send(());
            return;
        }
    }

    let mut msg = MSG::default();
    loop {
        let ret = GetMessageW(&mut msg, None, 0, 0).0;
        if ret == 0 {
            break;
        }
        if ret < 0 {
            log::error!("Windows 钩子消息循环 GetMessageW 返回错误: {ret}");
            break;
        }
    }
}

pub(crate) struct InputService;

impl InputService {
    pub fn start(_app: &AppHandle) -> Result<(), String> {
        if RUNNING.load(Ordering::Acquire) {
            return Ok(());
        }
        let (tx, rx) = mpsc::channel();
        std::thread::Builder::new()
            .name("input-hooks".into())
            .spawn(move || unsafe { hook_thread_main(tx) })
            .map_err(|e| e.to_string())?;
        for _ in 0..300 {
            if rx.try_recv().is_ok() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(10));
        }
        if !RUNNING.load(Ordering::Acquire) {
            return Err("全局输入钩子安装失败".into());
        }
        log::info!("全局输入同步已开启");
        Ok(())
    }

    pub fn start_emitter(
        app: &AppHandle,
        settings: Arc<Mutex<Settings>>,
        on_status_change: HealthStatusCallback,
    ) {
        if EMITTER_THREAD.lock().unwrap().is_some() {
            return;
        }
        let handle = app.clone();
        let emitter = std::thread::Builder::new()
            .name("input-emit".into())
            .spawn(move || emitter_loop(handle, settings, on_status_change))
            .map_err(|e| e.to_string())
            .expect("启动帧发射线程失败");
        EMITTER_THREAD.lock().unwrap().replace(emitter);
    }

    pub fn stop(app: &AppHandle) {
        if !RUNNING.swap(false, Ordering::AcqRel) {
            return;
        }
        unsafe {
            let kb = KB_HOOK.swap(0, Ordering::AcqRel);
            let mo = MOUSE_HOOK.swap(0, Ordering::AcqRel);
            if kb != 0 {
                let _ = UnhookWindowsHookEx(HHOOK(kb as *mut _));
            }
            if mo != 0 {
                let _ = UnhookWindowsHookEx(HHOOK(mo as *mut _));
            }
            let tid = HOOK_THREAD_ID.swap(0, Ordering::AcqRel);
            if tid != 0 {
                let _ = PostThreadMessageW(tid as u32, WM_QUIT, WPARAM(0), LPARAM(0));
            }
        }
        if let Ok(mut g) = SHARED.lock() {
            g.clear();
        }
        let enabled = ENABLED.load(Ordering::Acquire);
        let paused = PAUSED.load(Ordering::Relaxed);
        let privacy = PRIVACY_MODE.load(Ordering::Relaxed);
        let hook_failed = HOOK_FAILED.load(Ordering::Acquire);
        let status_candidate = PanelStatus {
            revision: 0,
            permissions: evaluate_hook_permissions(enabled, false, paused, hook_failed),
            privacy,
            system_privacy: false,
            paused,
            typing_active: false,
        };
        let revision = record_status_if_changed(status_candidate.clone())
            .map(|s| s.revision)
            .unwrap_or_else(current_status_revision);
        let frame = InputFrame {
            seq: FRAME_SEQ.fetch_add(1, Ordering::Relaxed),
            revision,
            keys: vec![],
            buttons: vec![],
            cursor: NO_CURSOR,
            pointing_device: None,
            pulses: vec![],
            privacy,
            system_privacy: false,
            typing_active: false,
            paused,
            permissions: status_candidate.permissions,
        };
        let _ = app.emit("pet-input", &frame);
        log::info!("全局输入同步已停止");
    }
}

static FRAME_SEQ: AtomicU64 = AtomicU64::new(1);
static EMITTER_THREAD: Mutex<Option<std::thread::JoinHandle<()>>> = Mutex::new(None);

fn record_status_if_changed(mut status: PanelStatus) -> Option<PanelStatus> {
    let mut last = LAST_STATUS.lock().unwrap();
    let changed = last.as_ref().map_or(true, |prev| !prev.same_state(&status));
    if changed {
        status.revision = next_status_revision();
        *last = Some(status.clone());
        Some(status)
    } else {
        None
    }
}

fn emitter_loop(
    app: AppHandle,
    settings_store: Arc<Mutex<Settings>>,
    on_status_change: HealthStatusCallback,
) {
    let mut last_cursor = POINT {
        x: i32::MAX,
        y: i32::MAX,
    };
    let mut previous_frame: Option<InputFrame> = None;
    let mut privacy_check_counter: u32 = 0;
    let mut last_privacy = false;
    loop {
        std::thread::sleep(std::time::Duration::from_millis(CURSOR_TICK_MS));
        let settings_snapshot = settings_store.lock().unwrap().clone();
        let enabled = ENABLED.load(Ordering::Acquire);
        let paused = PAUSED.load(Ordering::Acquire);
        let privacy = PRIVACY_MODE.load(Ordering::Acquire);
        let hook_failed = HOOK_FAILED.load(Ordering::Acquire);

        let mut pt = POINT {
            x: i32::MAX,
            y: i32::MAX,
        };
        unsafe {
            if windows::Win32::UI::WindowsAndMessaging::GetCursorPos(&mut pt).is_err() {
                pt = last_cursor;
            }
        }
        let mut rel = POINT {
            x: -10000,
            y: -10000,
        };
        if pt.x != i32::MAX {
            if let Some(win) = app.get_webview_window("main") {
                if let (Ok(origin), Ok(scale)) = (win.outer_position(), win.scale_factor()) {
                    rel.x = ((pt.x - origin.x) as f64 / scale) as i32;
                    rel.y = ((pt.y - origin.y) as f64 / scale) as i32;
                }
            }
        }
        privacy_check_counter = privacy_check_counter.wrapping_add(1);
        let sys_privacy = if privacy_check_counter % 15 == 0 || !last_privacy {
            unsafe { check_system_privacy() }
        } else {
            last_privacy
        };

        let running = RUNNING.load(Ordering::Acquire);
        let (mut frame, status_candidate) = {
            let mut g = match SHARED.lock() {
                Ok(g) => g,
                Err(_) => continue,
            };
            if g.system_privacy != sys_privacy {
                g.clear();
            }
            g.system_privacy = sys_privacy;

            let now = now_ms();
            let typing_active = running
                && privacy
                && !paused
                && !sys_privacy
                && g.last_keydown_ms > 0
                && now.saturating_sub(g.last_keydown_ms) < TYPING_ACTIVE_MS;

            let raw_pulses = if running {
                std::mem::take(&mut g.pulses)
            } else {
                vec![]
            };
            let (raw_keys, raw_buttons) = if running {
                (
                    g.keys.iter().cloned().collect(),
                    g.buttons.iter().cloned().collect(),
                )
            } else {
                (vec![], vec![])
            };
            let (keys, buttons, pulses) = filter_frame_for_privacy(
                raw_keys,
                raw_buttons,
                raw_pulses,
                privacy,
                sys_privacy,
                paused,
            );
            let permissions = evaluate_hook_permissions(enabled, running, paused, hook_failed);
            let status_candidate = PanelStatus {
                revision: 0,
                permissions: permissions.clone(),
                privacy,
                system_privacy: sys_privacy,
                paused,
                typing_active,
            };

            let frame = InputFrame {
                seq: 0,
                revision: current_status_revision(),
                keys,
                buttons,
                cursor: CursorPos {
                    x: rel.x as f64,
                    y: rel.y as f64,
                },
                pointing_device: None,
                pulses,
                privacy,
                system_privacy: sys_privacy,
                typing_active,
                paused,
                permissions,
            };
            last_cursor = pt;
            last_privacy = sys_privacy;
            (frame, status_candidate)
        };

        if let Some(updated_status) = record_status_if_changed(status_candidate) {
            frame.revision = updated_status.revision;
            on_status_change(&settings_snapshot, running, &updated_status);
        } else {
            frame.revision = current_status_revision();
        }

        if previous_frame
            .as_ref()
            .map_or(true, |prev| !prev.same_payload(&frame))
        {
            frame.seq = FRAME_SEQ.fetch_add(1, Ordering::Relaxed);
            let _ = app.emit("pet-input", &frame);
            frame.seq = 0;
            frame.pulses.clear();
            previous_frame = Some(frame);
        }
    }
}

pub(crate) fn apply_enabled(app: &AppHandle, enabled: bool) -> Result<(), AppError> {
    ENABLED.store(enabled, Ordering::Release);
    if enabled {
        match InputService::start(app) {
            Ok(()) => {
                HOOK_FAILED.store(false, Ordering::Release);
                Ok(())
            }
            Err(e) => {
                log::error!("开启输入同步失败: {e}");
                HOOK_FAILED.store(true, Ordering::Release);
                let paused = PAUSED.load(Ordering::Relaxed);
                let privacy = PRIVACY_MODE.load(Ordering::Relaxed);
                let status = PanelStatus {
                    revision: 0,
                    permissions: evaluate_hook_permissions(true, false, paused, true),
                    privacy,
                    system_privacy: false,
                    paused,
                    typing_active: false,
                };
                if let Some(updated) = record_status_if_changed(status) {
                    if let Some((settings_store, cb)) = HEALTH_DISPATCH.lock().unwrap().as_ref() {
                        let snap = settings_store.lock().unwrap().clone();
                        cb(&snap, false, &updated);
                    }
                }
                Err(AppError::Permission(e))
            }
        }
    } else {
        HOOK_FAILED.store(false, Ordering::Release);
        InputService::stop(app);
        Ok(())
    }
}

pub(crate) fn apply_flags(privacy: bool, paused: bool) {
    let prev_privacy = PRIVACY_MODE.swap(privacy, Ordering::AcqRel);
    let prev_paused = PAUSED.swap(paused, Ordering::AcqRel);
    if privacy || paused || prev_privacy != privacy || prev_paused != paused {
        if let Ok(mut g) = SHARED.lock() {
            g.clear();
        }
    }
}

pub(crate) fn snapshot_frame() -> InputFrame {
    let enabled = ENABLED.load(Ordering::Acquire);
    let running = RUNNING.load(Ordering::Acquire);
    let paused = PAUSED.load(Ordering::Acquire);
    let privacy = PRIVACY_MODE.load(Ordering::Acquire);
    let hook_failed = HOOK_FAILED.load(Ordering::Acquire);
    let permissions = evaluate_hook_permissions(enabled, running, paused, hook_failed);

    let (raw_keys, raw_buttons, sys_privacy, last_keydown_ms) = match SHARED.lock() {
        Ok(g) => (
            if running {
                g.keys.iter().cloned().collect()
            } else {
                vec![]
            },
            if running {
                g.buttons.iter().cloned().collect()
            } else {
                vec![]
            },
            g.system_privacy,
            g.last_keydown_ms,
        ),
        Err(_) => (vec![], vec![], false, 0),
    };

    let typing_active = running
        && privacy
        && !paused
        && !sys_privacy
        && last_keydown_ms > 0
        && now_ms().saturating_sub(last_keydown_ms) < TYPING_ACTIVE_MS;

    let status_candidate = PanelStatus {
        revision: 0,
        permissions: permissions.clone(),
        privacy,
        system_privacy: sys_privacy,
        paused,
        typing_active,
    };
    let revision = record_status_if_changed(status_candidate)
        .map(|s| s.revision)
        .unwrap_or_else(current_status_revision);

    let (keys, buttons, pulses) =
        filter_frame_for_privacy(raw_keys, raw_buttons, vec![], privacy, sys_privacy, paused);
    InputFrame {
        seq: 0,
        revision,
        keys,
        buttons,
        cursor: NO_CURSOR,
        pointing_device: None,
        pulses,
        privacy,
        system_privacy: sys_privacy,
        typing_active,
        paused,
        permissions,
    }
}

#[allow(dead_code)]
fn vk_to_scan(vk: u32) -> u32 {
    unsafe {
        MapVirtualKeyW(
            vk,
            windows::Win32::UI::Input::KeyboardAndMouse::MAP_VIRTUAL_KEY_TYPE(0),
        )
    }
}
