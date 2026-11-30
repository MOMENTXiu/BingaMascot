//! 系统托盘 —— Bingo 彩色 / 单色模板 / 状态徽章托盘图标 + 实时勾选菜单

use std::sync::{
    atomic::{AtomicBool, Ordering},
    Mutex, OnceLock,
};

use tauri::{
    image::Image,
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::{TrayIcon, TrayIconBuilder},
    AppHandle, Emitter, Manager, Wry,
};

use crate::settings::Settings;
use crate::state::SharedState;

pub const TRAY_ID: &str = "rea-clack-tray";

/// 菜单条目 id 约定(事件处理用)
pub const MI_TOGGLE_VISIBLE: &str = "mi-visible";
pub const MI_SETTINGS: &str = "mi-settings";
pub const MI_TOGGLE_PAUSE: &str = "mi-pause";
pub const MI_TOGGLE_PRIVACY: &str = "mi-privacy";
pub const MI_TOGGLE_CLICKTHROUGH: &str = "mi-clickthrough";
pub const MI_TOGGLE_INPUT_SYNC: &str = "mi-input-sync";
pub const MI_TOGGLE_TRAY_MONO: &str = "mi-tray-mono";
pub const MI_CHAR_BINGO: &str = "mi-char-bingo";
pub const MI_CHAR_BLACK: &str = "mi-char-black";
pub const MI_CHAR_SIAMESE: &str = "mi-char-siamese";
pub const MI_RESET_POS: &str = "mi-resetpos";
pub const MI_QUIT: &str = "mi-quit";

static MONO_TEMPLATE_MODE: AtomicBool = AtomicBool::new(false);
static LAST_LISTENER_RUNNING: AtomicBool = AtomicBool::new(true);

struct TrayMenuHandles {
    char_bingo: CheckMenuItem<Wry>,
    char_black: CheckMenuItem<Wry>,
    char_siamese: CheckMenuItem<Wry>,
    pause: CheckMenuItem<Wry>,
    privacy: CheckMenuItem<Wry>,
    clickthrough: CheckMenuItem<Wry>,
    input_sync: CheckMenuItem<Wry>,
    tray_mono: CheckMenuItem<Wry>,
}

static TRAY_HANDLES: OnceLock<Mutex<Option<TrayMenuHandles>>> = OnceLock::new();

fn handles_slot() -> &'static Mutex<Option<TrayMenuHandles>> {
    TRAY_HANDLES.get_or_init(|| Mutex::new(None))
}

const ICON_COLOR_44: &[u8] = include_bytes!("../icons/tray/tray-color-44.png");
const ICON_COLOR_32: &[u8] = include_bytes!("../icons/tray/tray-color-32.png");
const ICON_TEMPLATE_44: &[u8] = include_bytes!("../icons/tray/tray-template-44.png");
const ICON_STATUS_THINKING: &[u8] = include_bytes!("../icons/tray/tray-status-thinking.png");
const ICON_STATUS_SLEEP: &[u8] = include_bytes!("../icons/tray/tray-status-sleep.png");
const ICON_STATUS_ALERT: &[u8] = include_bytes!("../icons/tray/tray-status-alert.png");
const ICON_STATUS_BUSY: &[u8] = include_bytes!("../icons/tray/tray-status-busy.png");
const ICON_STATUS_RUNNING: &[u8] = include_bytes!("../icons/tray/tray-status-running.png");
const ICON_STATUS_ERROR: &[u8] = include_bytes!("../icons/tray/tray-status-error.png");
const ICON_STATUS_UPDATE: &[u8] = include_bytes!("../icons/tray/tray-status-update.png");

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TrayIconState {
    Default,
    Thinking,
    Sleep,
    Alert,
    Busy,
    Running,
    Error,
    Update,
    Template,
}

impl TrayIconState {
    pub fn from_str_name(name: &str) -> Option<Self> {
        match name.trim().to_ascii_lowercase().as_str() {
            "default" | "idle" => Some(Self::Default),
            "thinking" => Some(Self::Thinking),
            "sleep" | "paused" => Some(Self::Sleep),
            "alert" | "privacy" | "notice" => Some(Self::Alert),
            "busy" => Some(Self::Busy),
            "running" | "active" => Some(Self::Running),
            "error" => Some(Self::Error),
            "update" => Some(Self::Update),
            "template" | "mono" => Some(Self::Template),
            _ => None,
        }
    }

    pub fn is_template(self) -> bool {
        matches!(self, Self::Template)
    }

    fn png_bytes(self) -> &'static [u8] {
        match self {
            Self::Default => {
                if cfg!(target_os = "macos") {
                    ICON_COLOR_44
                } else {
                    ICON_COLOR_32
                }
            }
            Self::Thinking => ICON_STATUS_THINKING,
            Self::Sleep => ICON_STATUS_SLEEP,
            Self::Alert => ICON_STATUS_ALERT,
            Self::Busy => ICON_STATUS_BUSY,
            Self::Running => ICON_STATUS_RUNNING,
            Self::Error => ICON_STATUS_ERROR,
            Self::Update => ICON_STATUS_UPDATE,
            Self::Template => ICON_TEMPLATE_44,
        }
    }
}

pub fn load_icon(state: TrayIconState) -> tauri::Result<Image<'static>> {
    let bytes = state.png_bytes();
    let img = Image::from_bytes(bytes)?;
    Ok(img.to_owned())
}

pub fn tray_state_with_health(s: &Settings, listener_running: bool) -> TrayIconState {
    if MONO_TEMPLATE_MODE.load(Ordering::Relaxed) {
        return TrayIconState::Template;
    }
    if s.paused {
        TrayIconState::Sleep
    } else if s.privacy_mode {
        TrayIconState::Alert
    } else if s.input_sync_enabled && !listener_running {
        TrayIconState::Alert
    } else if s.input_sync_enabled {
        TrayIconState::Running
    } else {
        TrayIconState::Default
    }
}

pub fn tray_state_for_settings(s: &Settings) -> TrayIconState {
    tray_state_with_health(s, LAST_LISTENER_RUNNING.load(Ordering::Relaxed))
}

pub fn sync_menu_checks(s: &Settings) {
    let Ok(guard) = handles_slot().lock() else {
        return;
    };
    let Some(h) = guard.as_ref() else {
        return;
    };
    let breed = s.breed.as_str();
    let _ = h.char_bingo.set_checked(breed == "bingo");
    let _ = h.char_black.set_checked(breed == "black");
    let _ = h
        .char_siamese
        .set_checked(breed == "siamese" || breed == "huangzongzi");
    let _ = h.pause.set_checked(s.paused);
    let _ = h.privacy.set_checked(s.privacy_mode);
    let _ = h.clickthrough.set_checked(s.click_through);
    let _ = h.input_sync.set_checked(s.input_sync_enabled);
    let _ = h
        .tray_mono
        .set_checked(MONO_TEMPLATE_MODE.load(Ordering::Relaxed));
}

pub fn apply_tray_icon(app: &AppHandle, state: TrayIconState) -> tauri::Result<()> {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return Ok(());
    };
    let icon = load_icon(state)?;
    if cfg!(target_os = "macos") && state.is_template() {
        tray.set_icon_templated(Some(icon))?;
    } else {
        tray.set_icon(Some(icon))?;
    }
    Ok(())
}

pub fn update_icon_for_settings(app: &AppHandle, s: &Settings) {
    sync_menu_checks(s);
    let state = tray_state_for_settings(s);
    if let Err(e) = apply_tray_icon(app, state) {
        log::warn!("更新托盘图标失败: {e}");
    }
}

/// 同步输入监听健康度到托盘图标与悬停提示（掉权限/未启动时显示 Alert 与引导文案）
pub fn sync_input_health(app: &AppHandle, enabled: bool, paused: bool, listener_running: bool) {
    LAST_LISTENER_RUNNING.store(listener_running, Ordering::Relaxed);
    let settings_snapshot = {
        let state = app.state::<SharedState>();
        let cloned = state.settings.lock().unwrap().clone();
        cloned
    };
    let icon_state = tray_state_with_health(&settings_snapshot, listener_running);
    if let Err(e) = apply_tray_icon(app, icon_state) {
        log::warn!("同步输入监听托盘图标失败: {e}");
    }
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let tip = if enabled && !paused && !listener_running {
            "REA Clack Pet — 输入监控未生效（打开设置重新授权）"
        } else {
            "REA Clack Pet"
        };
        let _ = tray.set_tooltip(Some(tip));
    }
}

pub fn set_status(app: &AppHandle, status: &str) -> Result<(), String> {
    let state = TrayIconState::from_str_name(status)
        .ok_or_else(|| format!("未知托盘状态: {status}"))?;
    if state == TrayIconState::Template {
        MONO_TEMPLATE_MODE.store(true, Ordering::Relaxed);
    }
    apply_tray_icon(app, state).map_err(|e| e.to_string())
}

pub fn setup(app: &AppHandle) -> tauri::Result<TrayIcon> {
    let init_settings = {
        let state = app.state::<SharedState>();
        let cloned = state.settings.lock().unwrap().clone();
        cloned
    };
    let mono = MONO_TEMPLATE_MODE.load(Ordering::Relaxed);

    let show_hide = MenuItem::with_id(
        app,
        MI_TOGGLE_VISIBLE,
        "显示 / 隐藏桌宠",
        true,
        None::<&str>,
    )?;
    let char_bingo = CheckMenuItem::with_id(
        app,
        MI_CHAR_BINGO,
        "Bingo（冰狗）",
        true,
        init_settings.breed == "bingo",
        None::<&str>,
    )?;
    let char_black = CheckMenuItem::with_id(
        app,
        MI_CHAR_BLACK,
        "黑猫",
        true,
        init_settings.breed == "black",
        None::<&str>,
    )?;
    let char_siamese = CheckMenuItem::with_id(
        app,
        MI_CHAR_SIAMESE,
        "暹罗猫",
        true,
        init_settings.breed == "siamese" || init_settings.breed == "huangzongzi",
        None::<&str>,
    )?;
    let char_menu = Submenu::with_items(
        app,
        "切换角色",
        true,
        &[&char_bingo, &char_black, &char_siamese],
    )?;
    let settings = MenuItem::with_id(app, MI_SETTINGS, "打开设置...", true, None::<&str>)?;
    let pause = CheckMenuItem::with_id(
        app,
        MI_TOGGLE_PAUSE,
        "暂停同步",
        true,
        init_settings.paused,
        None::<&str>,
    )?;
    let privacy = CheckMenuItem::with_id(
        app,
        MI_TOGGLE_PRIVACY,
        "隐私模式",
        true,
        init_settings.privacy_mode,
        None::<&str>,
    )?;
    let clickthrough = CheckMenuItem::with_id(
        app,
        MI_TOGGLE_CLICKTHROUGH,
        "鼠标穿透",
        true,
        init_settings.click_through,
        None::<&str>,
    )?;
    let input_sync = CheckMenuItem::with_id(
        app,
        MI_TOGGLE_INPUT_SYNC,
        "全局键鼠同步",
        true,
        init_settings.input_sync_enabled,
        None::<&str>,
    )?;
    let tray_mono = CheckMenuItem::with_id(
        app,
        MI_TOGGLE_TRAY_MONO,
        "单色托盘图标",
        true,
        mono,
        None::<&str>,
    )?;
    let resetpos = MenuItem::with_id(app, MI_RESET_POS, "重置桌宠位置", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, MI_QUIT, "退出 REA Clack Pet", true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let sep3 = PredefinedMenuItem::separator(app)?;
    let sep4 = PredefinedMenuItem::separator(app)?;

    let menu = Menu::with_items(
        app,
        &[
            &show_hide,
            &char_menu,
            &sep1,
            &settings,
            &sep2,
            &input_sync,
            &pause,
            &privacy,
            &clickthrough,
            &tray_mono,
            &sep3,
            &resetpos,
            &sep4,
            &quit,
        ],
    )?;

    if let Ok(mut guard) = handles_slot().lock() {
        *guard = Some(TrayMenuHandles {
            char_bingo,
            char_black,
            char_siamese,
            pause,
            privacy,
            clickthrough,
            input_sync,
            tray_mono,
        });
    }

    let init_state = tray_state_for_settings(&init_settings);
    let icon = load_icon(init_state)?;

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .show_menu_on_left_click(cfg!(target_os = "macos"))
        .tooltip("REA Clack Pet · Bingo")
        .on_menu_event(|app, event| handle_menu(app, event.id.as_ref()));
    builder = if cfg!(target_os = "macos") && init_state.is_template() {
        builder.icon_templated(icon)
    } else {
        builder.icon(icon)
    };
    let tray = builder.build(app)?;
    Ok(tray)
}

/// 统一的设置翻转:改 SharedState → 广播 pet-settings → 刷新托盘图标与勾选态
pub fn toggle_setting(app: &AppHandle, key: &str) {
    let state = app.state::<SharedState>();
    #[cfg(target_os = "macos")]
    let mut request_perm = false;
    let (new_settings, changed) = {
        let mut guard = state.settings.lock().unwrap();
        let mut patch = serde_json::Map::new();
        let flipped = match key {
            "paused" => !guard.paused,
            "privacyMode" => !guard.privacy_mode,
            "clickThrough" => !guard.click_through,
            "inputSyncEnabled" => {
                let next = !guard.input_sync_enabled;
                #[cfg(target_os = "macos")]
                {
                    request_perm = next;
                }
                next
            }
            _ => return,
        };
        patch.insert(key.into(), serde_json::json!(flipped));
        let (m, c) = guard.merged_with(&serde_json::Value::Object(patch));
        *guard = m.clone();
        (m, c)
    };
    if changed {
        let _ = crate::settings::persist(app, &new_settings);
        let _ = app.emit("pet-settings", &new_settings);
        crate::windowctl::apply_settings(app, &new_settings);
        #[cfg(target_os = "macos")]
        if request_perm {
            crate::input::request_input_monitoring();
        }
    }
}

/// 切换桌宠角色:更新 breed → 持久化 → 广播 pet-settings → 刷新勾选态
pub fn set_breed(app: &AppHandle, breed: &str) {
    let state = app.state::<SharedState>();
    let (new_settings, changed) = {
        let mut guard = state.settings.lock().unwrap();
        let mut patch = serde_json::Map::new();
        patch.insert("breed".into(), serde_json::json!(breed));
        let (m, c) = guard.merged_with(&serde_json::Value::Object(patch));
        *guard = m.clone();
        (m, c)
    };
    sync_menu_checks(&new_settings);
    if changed {
        let _ = crate::settings::persist(app, &new_settings);
        let _ = app.emit("pet-settings", &new_settings);
        crate::windowctl::apply_settings(app, &new_settings);
    }
}

fn handle_menu(app: &AppHandle, id: &str) {
    match id {
        MI_TOGGLE_VISIBLE => {
            if let Some(win) = app.get_webview_window("main") {
                match win.is_visible() {
                    Ok(true) => {
                        let _ = win.hide();
                        let _ = app.emit("pet-action", "hide");
                    }
                    Ok(false) => {
                        let _ = win.show();
                        let _ = app.emit("pet-action", "show");
                    }
                    Err(_) => {}
                }
            }
        }
        MI_SETTINGS => {
            let _ = crate::settings_window::open(app);
        }
        MI_CHAR_BINGO => set_breed(app, "bingo"),
        MI_CHAR_BLACK => set_breed(app, "black"),
        MI_CHAR_SIAMESE => set_breed(app, "siamese"),
        MI_TOGGLE_PAUSE => toggle_setting(app, "paused"),
        MI_TOGGLE_PRIVACY => toggle_setting(app, "privacyMode"),
        MI_TOGGLE_CLICKTHROUGH => toggle_setting(app, "clickThrough"),
        MI_TOGGLE_INPUT_SYNC => toggle_setting(app, "inputSyncEnabled"),
        MI_TOGGLE_TRAY_MONO => {
            let prev = MONO_TEMPLATE_MODE.load(Ordering::Relaxed);
            MONO_TEMPLATE_MODE.store(!prev, Ordering::Relaxed);
            let s = app.state::<SharedState>().settings.lock().unwrap().clone();
            update_icon_for_settings(app, &s);
        }
        MI_RESET_POS => {
            let _ = crate::windowctl::reset_position(app.clone());
        }
        MI_QUIT => {
            log::info!("托盘退出");
            app.exit(0);
        }
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_bingo_tray_icons_decode_cleanly() {
        let states = [
            TrayIconState::Default,
            TrayIconState::Thinking,
            TrayIconState::Sleep,
            TrayIconState::Alert,
            TrayIconState::Busy,
            TrayIconState::Running,
            TrayIconState::Error,
            TrayIconState::Update,
            TrayIconState::Template,
        ];
        for state in states {
            let img = load_icon(state).expect("tray PNG must decode");
            assert!(img.width() >= 32, "width too small for {:?}", state);
            assert!(img.height() >= 32, "height too small for {:?}", state);
            assert!(!img.rgba().is_empty());
        }
    }

    #[test]
    fn tray_state_parses_names_and_maps_settings() {
        assert_eq!(TrayIconState::from_str_name("thinking"), Some(TrayIconState::Thinking));
        assert_eq!(TrayIconState::from_str_name("template"), Some(TrayIconState::Template));
        assert_eq!(TrayIconState::from_str_name("unknown"), None);

        let mut s = Settings::default();
        assert_eq!(tray_state_with_health(&s, true), TrayIconState::Default);
        s.input_sync_enabled = true;
        assert_eq!(tray_state_with_health(&s, true), TrayIconState::Running);
        assert_eq!(tray_state_with_health(&s, false), TrayIconState::Alert);
        s.privacy_mode = true;
        assert_eq!(tray_state_with_health(&s, true), TrayIconState::Alert);
        s.paused = true;
        assert_eq!(tray_state_with_health(&s, false), TrayIconState::Sleep);
    }
}
