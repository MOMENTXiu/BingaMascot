//! 全局键鼠输入同步服务 —— 仅在用户明确开启 `inputSyncEnabled` 后运行。
//! 行为对齐 KEYBOARD_MOUSE_ANALYSIS.md:
//! - WH_KEYBOARD_LL(0x0D)/WH_MOUSE_LL(0x0E),INJECTED 事件过滤
//! - 键盘:Set-1 扫描码(+扩展前缀)→ KeyboardEvent.code
//! - 鼠标:按键/滚轮事件;光标位置由帧循环轮询 GetCursorPos
//! - systemPrivacy:前台焦点控件为 ES_PASSWORD 的 "Edit" → 键盘事件全部丢弃
//! - 隐私边界:paused/privacyMode 时帧内键位/脉冲清空;停止即卸载钩子;全部状态仅内存

#![cfg(windows)]

use serde::Serialize;
use std::collections::BTreeSet;
use std::sync::atomic::{AtomicBool, AtomicIsize, AtomicU64, Ordering};
use std::sync::mpsc;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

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

const ES_PASSWORD: isize = 0x20;
const CURSOR_TICK_MS: u64 = 33;
const TYPING_ACTIVE_MS: u64 = 400;

// ---------------- 共享内存状态 ----------------

#[derive(Default)]
struct InputShared {
    keys: BTreeSet<String>,
    buttons: BTreeSet<String>,
    pulses: Vec<PulseEvent>,
    last_keydown_ms: u64,
    system_privacy: bool,
}

#[derive(Clone, Serialize)]
pub struct PulseEvent {
    id: u64,
    code: String,
    #[serde(rename = "atMs")]
    at_ms: u64,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Permissions {
    pub input_monitoring: bool,
    pub accessibility: bool,
    pub supported: bool,
    pub listener_running: bool,
    pub message: String,
}

#[derive(Serialize, Clone, Copy)]
pub struct CursorPos {
    pub x: f64,
    pub y: f64,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct InputFrame {
    pub seq: u64,
    pub keys: Vec<String>,
    pub buttons: Vec<String>,
    /// 协议契约:对象 {x,y}(前端 PetInputFrame.cursor);不要改为数组
    pub cursor: CursorPos,
    pub pulses: Vec<PulseEvent>,
    pub privacy: bool,
    pub system_privacy: bool,
    pub typing_active: bool,
    pub paused: bool,
    pub permissions: Permissions,
}

pub fn empty_frame_json() -> serde_json::Value {
    serde_json::json!({
        "seq": 0, "keys": [], "buttons": [], "cursor": {"x": -10000, "y": -10000},
        "pulses": [], "privacy": false, "systemPrivacy": false, "typingActive": false,
        "paused": false,
        "permissions": {"inputMonitoring": false, "accessibility": false,
            "supported": true, "listenerRunning": false, "message": ""}
    })
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

// ---------------- 全局钩子句柄与线程 ----------------

static KB_HOOK: AtomicIsize = AtomicIsize::new(0);
static MOUSE_HOOK: AtomicIsize = AtomicIsize::new(0);
static HOOK_THREAD_ID: AtomicU64 = AtomicU64::new(0);
static RUNNING: AtomicBool = AtomicBool::new(false);
static SHARED: Mutex<InputShared> = Mutex::new(InputShared::new());
static PULSE_SEQ: AtomicU64 = AtomicU64::new(1);

// 设置快照(emitter 线程读取,主线程更新)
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

// ---------------- 扫描码 → KeyboardEvent.code ----------------

pub fn scan_to_code(scan: u32, extended: bool) -> Option<String> {
    if scan == 0 {
        return None;
    }
    // 扩展前缀键(E0)
    if extended {
        return match scan {
            0x1C => Some("NumpadEnter".into()),
            0x1D => Some("ControlRight".into()),
            0x35 => Some("NumpadDivide".into()),
            0x36 => Some("ShiftRight".into()),
            0x38 => Some("AltRight".into()),
            0x47 => Some("Home".into()),
            0x48 => Some("ArrowUp".into()),
            0x49 => Some("PageUp".into()),
            0x4A => Some("NumpadSubtract".into()),
            0x4B => Some("ArrowLeft".into()),
            0x4D => Some("ArrowRight".into()),
            0x4E => Some("NumpadAdd".into()),
            0x4F => Some("End".into()),
            0x50 => Some("ArrowDown".into()),
            0x51 => Some("PageDown".into()),
            0x52 => Some("Insert".into()),
            0x53 => Some("Delete".into()),
            0x5B => Some("MetaLeft".into()),
            0x5C => Some("MetaRight".into()),
            0x5D => Some("ContextMenu".into()),
            0x37 => Some("PrintScreen".into()),
            _ => None,
        };
    }
    let code = match scan {
        0x01 => "Escape",
        0x02..=0x0A => return Some(format!("Digit{}", scan - 1)),
        0x0B => "Digit0",
        0x0C => "Minus",
        0x0D => "Equal",
        0x0E => "Backspace",
        0x0F => "Tab",
        0x10..=0x19 => {
            let ch = char::from(b'Q' + (scan - 0x10) as u8);
            return Some(format!("Key{ch}"));
        }
        0x1A => "BracketLeft",
        0x1B => "BracketRight",
        0x1C => "Enter",
        0x1D => "ControlLeft",
        0x1E..=0x26 => {
            let ch = char::from(b'A' + (scan - 0x1E) as u8);
            return Some(format!("Key{ch}"));
        }
        0x27 => "Semicolon",
        0x28 => "Quote",
        0x29 => "Backquote",
        0x2A => "ShiftLeft",
        0x2B => "Backslash",
        0x2C..=0x32 => {
            let ch = char::from(b'Z' + (scan - 0x2C) as u8);
            return Some(format!("Key{ch}"));
        }
        0x33 => "Comma",
        0x34 => "Period",
        0x35 => "Slash",
        0x39 => "Space",
        0x3A => "CapsLock",
        0x3B => "F1",
        0x3C => "F2",
        0x3D => "F3",
        0x3E => "F4",
        0x3F => "F5",
        0x40 => "F6",
        0x41 => "F7",
        0x42 => "F8",
        0x43 => "F9",
        0x44 => "F10",
        0x45 => "NumLock",
        0x46 => "ScrollLock",
        0x47 => "Numpad7",
        0x48 => "Numpad8",
        0x49 => "Numpad9",
        0x4A => "NumpadSubtract",
        0x4B => "Numpad4",
        0x4C => "Numpad5",
        0x4D => "Numpad6",
        0x4E => "NumpadAdd",
        0x4F => "Numpad1",
        0x50 => "Numpad2",
        0x51 => "Numpad3",
        0x52 => "Numpad0",
        0x53 => "NumpadDecimal",
        0x56 => "IntlBackslash",
        0x57 => "F11",
        0x58 => "F12",
        _ => return None,
    };
    Some(code.into())
}

// ---------------- systemPrivacy 检测 ----------------

/// 前台焦点控件是否为 ES_PASSWORD 的 Win32 Edit(密码框)
unsafe fn check_system_privacy() -> bool {
    let fg = GetForegroundWindow();
    if fg.is_invalid() {
        return true; // 无前台 → 保守视为受保护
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

// ---------------- 钩子回调 ----------------

unsafe extern "system" fn keyboard_proc(ncode: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    if ncode >= 0 {
        let kb = &*(lparam.0 as *const KBDLLHOOKSTRUCT);
        let injected = (kb.flags.0 & LLKHF_INJECTED.0) != 0;
        if !injected {
            // 密码框激活时丢弃全部键盘事件(仍放行系统)
            let privacy = SHARED.lock().map(|g| g.system_privacy).unwrap_or(false);
            if !privacy {
                let vk = kb.vkCode;
                let scan = kb.scanCode;
                let extended = (kb.flags.0 & 0x1) != 0; // LLKHF_EXTENDED
                let msg = wparam.0 as u32;
                let is_down = matches!(msg, WM_KEYDOWN | WM_SYSKEYDOWN);
                let is_up = matches!(msg, WM_KEYUP | WM_SYSKEYUP);
                if is_down || is_up {
                    // Pause 键走 VK 特判(Pause 的扫描序列特殊)
                    let code = if vk == 0x13 {
                        Some("Pause".to_string())
                    } else {
                        scan_to_code(scan, extended)
                    };
                    if let Some(code) = code {
                        if let Ok(mut g) = SHARED.lock() {
                            if is_down {
                                if !g.keys.contains(&code) {
                                    g.pulses.push(PulseEvent {
                                        id: PULSE_SEQ.fetch_add(1, Ordering::Relaxed),
                                        code: code.clone(),
                                        at_ms: now_ms(),
                                    });
                                }
                                g.keys.insert(code.clone());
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
        if !injected {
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
                    // WM_MOUSEWHEEL:高字为增量
                    let delta = (ms.mouseData >> 16) as u16 as i16;
                    if delta != 0 {
                        let code = if delta > 0 { "WheelUp" } else { "WheelDown" };
                        if let Ok(mut g) = SHARED.lock() {
                            g.pulses.push(PulseEvent {
                                id: PULSE_SEQ.fetch_add(1, Ordering::Relaxed),
                                code: code.into(),
                                at_ms: now_ms(),
                            });
                        }
                    }
                    (None, false)
                }
                _ => (None, false),
            };
            if let Some(code) = code {
                if let Ok(mut g) = SHARED.lock() {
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
    CallNextHookEx(None, ncode, wparam, lparam)
}

// ---------------- 服务生命周期 ----------------

unsafe fn hook_thread_main(ready: mpsc::Sender<()>) {
    // 记录本线程 id:停机时向其投递 WM_QUIT 以结束消息泵
    HOOK_THREAD_ID.store(
        windows::Win32::System::Threading::GetCurrentThreadId() as u64,
        Ordering::Release,
    );
    let hmod = GetModuleHandleW(PCWSTR::null()).expect("GetModuleHandleW 失败");
    let hinst = windows::Win32::Foundation::HINSTANCE(hmod.0);
    let kb = SetWindowsHookExW(WH_KEYBOARD_LL, Some(keyboard_proc), Some(hinst), 0);
    let mo = SetWindowsHookExW(WH_MOUSE_LL, Some(mouse_proc), Some(hinst), 0);
    if kb.is_err() || mo.is_err() {
        log::error!("钩子安装失败 kb={kb:?} mouse={mo:?}");
        let _ = ready.send(());
        return;
    }
    KB_HOOK.store(kb.unwrap().0 as isize, Ordering::Release);
    MOUSE_HOOK.store(mo.unwrap().0 as isize, Ordering::Release);
    RUNNING.store(true, Ordering::Release);
    let _ = ready.send(());
    // LL 钩子要求安装线程持续泵消息;WM_QUIT → GetMessageW 返回 Err → 退出
    let mut msg = MSG::default();
    loop {
        let pumped = GetMessageW(&mut msg, None, 0, 0).as_bool();
        if !pumped {
            break;
        }
    }
}

pub struct InputService {
    pub enabled: bool,
}

impl InputService {
    /// 开启全局同步:安装钩子(发射线程由 start_emitter 常驻)
    pub fn start(_app: &AppHandle) -> Result<(), String> {
        if RUNNING.load(Ordering::Acquire) {
            return Ok(());
        }
        let (tx, rx) = mpsc::channel();
        std::thread::Builder::new()
            .name("input-hooks".into())
            .spawn(move || unsafe { hook_thread_main(tx) })
            .map_err(|e| e.to_string())?;
        // 等待安装完成(最多 3s)
        for _ in 0..300 {
            if rx.try_recv().is_ok() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(10));
        }
        if !RUNNING.load(Ordering::Acquire) {
            return Err("全局输入钩子安装失败".into());
        }
        // 记录钩子线程 id(用于停机投递 WM_QUIT)
        // PostThreadMessageW 需要线程 id;用专用线程封装
        // emitter 线程为常驻(见 start_emitter):此处仅置 RUNNING,发射线程自动切到全量模式
        log::info!("全局输入同步已开启");
        Ok(())
    }

    /// 常驻帧发射线程(应用启动即开):光标轮询不依赖授权;
    /// 授权开启时由 RUNNING 门控补发键鼠态与脉冲(仍全部内存态、零上传)。
    pub fn start_emitter(app: &AppHandle) {
        if EMITTER_THREAD.lock().unwrap().is_some() {
            return;
        }
        let handle = app.clone();
        let emitter = std::thread::Builder::new()
            .name("input-emit".into())
            .spawn(move || emitter_loop(handle))
            .map_err(|e| e.to_string())
            .expect("启动帧发射线程失败");
        EMITTER_THREAD.lock().unwrap().replace(emitter);
    }

    /// 停止:卸载钩子、结束发射线程、清空全部内存态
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
            let tid = HOOK_THREAD_ID.load(Ordering::Acquire);
            if tid != 0 {
                let _ = PostThreadMessageW(tid as u32, WM_QUIT, WPARAM(0), LPARAM(0));
            }
        }
        if let Ok(mut g) = SHARED.lock() {
            g.clear();
        }
        // 发射线程常驻,不 join —— 停止授权后自动切换为仅光标模式
        // 发送最后一帧(全空)让前端复位
        let frame = InputFrame {
            seq: FRAME_SEQ.fetch_add(1, Ordering::Relaxed),
            keys: vec![],
            buttons: vec![],
            cursor: CursorPos { x: -10000.0, y: -10000.0 },
            pulses: vec![],
            privacy: PRIVACY_MODE.load(Ordering::Relaxed),
            system_privacy: false,
            typing_active: false,
            paused: PAUSED.load(Ordering::Relaxed),
            permissions: current_permissions(false),
        };
        let _ = app.emit("pet-input", &frame);
        log::info!("全局输入同步已停止");
    }
}

static FRAME_SEQ: AtomicU64 = AtomicU64::new(1);
static EMITTER_THREAD: Mutex<Option<std::thread::JoinHandle<()>>> = Mutex::new(None);

fn current_permissions(listener_running: bool) -> Permissions {
    Permissions {
        input_monitoring: listener_running,
        accessibility: true,
        supported: true,
        listener_running,
        message: String::new(),
    }
}

fn emitter_loop(app: AppHandle) {
    let mut last_cursor = POINT {
        x: i32::MAX,
        y: i32::MAX,
    };
    let mut last_sig = String::new();
    let mut last_status_sig = String::new();
    let mut privacy_check_counter: u32 = 0;
    let mut last_privacy = false;
    loop {
        // 常驻:授权与否只影响帧内容(键鼠态),光标轮询始终运行
        std::thread::sleep(std::time::Duration::from_millis(CURSOR_TICK_MS));
        let paused = PAUSED.load(Ordering::Relaxed);
        let privacy = PRIVACY_MODE.load(Ordering::Relaxed);

        // 光标轮询(失败保持哨兵);换算为窗口内逻辑坐标(与逆向一致)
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
        // systemPrivacy:每 15 帧(~500ms)检一次;状态翻转强制发帧
        privacy_check_counter = privacy_check_counter.wrapping_add(1);
        let sys_privacy = if privacy_check_counter % 15 == 0 || !last_privacy {
            unsafe { check_system_privacy() }
        } else {
            last_privacy
        };

        let frame;
        let running = RUNNING.load(Ordering::Acquire);
        {
            let mut g = match SHARED.lock() {
                Ok(g) => g,
                Err(_) => continue,
            };
            if running && g.system_privacy != sys_privacy {
                // 密码框状态翻转:立即清空键盘态
                g.keys.clear();
                g.pulses.clear();
            }
            g.system_privacy = sys_privacy;

            let now = now_ms();
            let typing_active = running
                && privacy
                && !paused
                && g.last_keydown_ms > 0
                && now.saturating_sub(g.last_keydown_ms) < TYPING_ACTIVE_MS;

            let pulses = if running { std::mem::take(&mut g.pulses) } else { vec![] };

            // 变更签名:无变化且无脉冲时不发帧(运行标志参与签名,授权切换即时发帧)
            let sig = format!(
                "{}|{}|{}|{}|{}|{}|{}|{}",
                running as u8,
                if running { g.keys.len() } else { 0 },
                if running { g.buttons.len() } else { 0 },
                rel.x,
                rel.y,
                privacy as u8,
                paused as u8,
                sys_privacy as u8
            );
            if sig == last_sig && pulses.is_empty() {
                continue;
            }
            last_sig = sig;
            last_cursor = pt;

            let (keys, buttons) = if running && !(privacy || paused) {
                (
                    g.keys.iter().cloned().collect(),
                    g.buttons.iter().cloned().collect(),
                )
            } else {
                (vec![], vec![])
            };
            let pulses = if running && !(privacy || paused) {
                pulses
            } else {
                vec![]
            };

            frame = InputFrame {
                seq: FRAME_SEQ.fetch_add(1, Ordering::Relaxed),
                keys,
                buttons,
                cursor: CursorPos { x: rel.x as f64, y: rel.y as f64 },
                pulses,
                privacy,
                system_privacy: sys_privacy,
                typing_active,
                paused,
                permissions: current_permissions(running),
            };
            last_privacy = sys_privacy;
            // panel-status:设置窗口状态徽章(仅状态签名变化时发)
            let status_sig = format!("{}|{}|{}|{}|{}", running as u8, privacy, paused, sys_privacy, typing_active);
            if status_sig != last_status_sig {
                last_status_sig = status_sig;
                let _ = app.emit_to(
                    "settings",
                    "panel-status",
                    serde_json::json!({
                        "permissions": current_permissions(true),
                        "systemPrivacy": sys_privacy,
                        "paused": paused,
                        "typingActive": typing_active,
                    }),
                );
            }
        }
        let _ = app.emit("pet-input", &frame);
    }
}

/// 设置变更入口(由 settings 应用层调用)
pub fn apply_enabled(app: &AppHandle, enabled: bool) {
    if enabled {
        if let Err(e) = InputService::start(app) {
            log::error!("开启输入同步失败: {e}");
        }
    } else {
        InputService::stop(app);
    }
}

pub fn apply_flags(privacy: bool, paused: bool) {
    PRIVACY_MODE.store(privacy, Ordering::Relaxed);
    PAUSED.store(paused, Ordering::Relaxed);
}

pub fn is_running() -> bool {
    RUNNING.load(Ordering::Acquire)
}

/// 当前帧快照(get_state 用)
pub fn snapshot_frame() -> serde_json::Value {
    if !RUNNING.load(Ordering::Acquire) {
        return empty_frame_json();
    }
    let g = SHARED.lock();
    let g = match g {
        Ok(g) => g,
        Err(_) => return empty_frame_json(),
    };
    serde_json::json!({
        "seq": 0,
        "keys": g.keys.iter().cloned().collect::<Vec<_>>(),
        "buttons": g.buttons.iter().cloned().collect::<Vec<_>>(),
        "cursor": {"x": -10000, "y": -10000},
        "pulses": [],
        "privacy": PRIVACY_MODE.load(Ordering::Relaxed),
        "systemPrivacy": g.system_privacy,
        "typingActive": false,
        "paused": PAUSED.load(Ordering::Relaxed),
        "permissions": {"inputMonitoring": true, "accessibility": true,
            "supported": true, "listenerRunning": true, "message": ""}
    })
}

/// MapVirtualKeyW 兜底:未命中扫描码表的键忽略(保持原版行为)
#[allow(dead_code)]
fn vk_to_scan(vk: u32) -> u32 {
    unsafe {
        MapVirtualKeyW(
            vk,
            windows::Win32::UI::Input::KeyboardAndMouse::MAP_VIRTUAL_KEY_TYPE(0),
        )
    }
}
