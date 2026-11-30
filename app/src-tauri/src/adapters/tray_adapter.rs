//! 系统托盘适配器 —— Bingo 彩色 / 单色模板 / 状态徽章托盘图标 + 实时勾选菜单。

use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};

use tauri::{
    image::Image,
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::{TrayIcon, TrayIconBuilder},
    AppHandle, Wry,
};

use crate::domain::error::AppError;
use crate::domain::settings::Settings;
use crate::domain::tray::{TrayAction, TrayIconState};
use crate::providers::TrayGateway;

pub(crate) const TRAY_ID: &str = "rea-clack-tray";

pub(crate) const MI_TOGGLE_VISIBLE: &str = "mi-visible";
pub(crate) const MI_SETTINGS: &str = "mi-settings";
pub(crate) const MI_TOGGLE_PAUSE: &str = "mi-pause";
pub(crate) const MI_TOGGLE_PRIVACY: &str = "mi-privacy";
pub(crate) const MI_TOGGLE_CLICKTHROUGH: &str = "mi-clickthrough";
pub(crate) const MI_TOGGLE_INPUT_SYNC: &str = "mi-input-sync";
pub(crate) const MI_TOGGLE_TRAY_MONO: &str = "mi-tray-mono";
pub(crate) const MI_CHAR_BINGO: &str = "mi-char-bingo";
pub(crate) const MI_CHAR_BLACK: &str = "mi-char-black";
pub(crate) const MI_CHAR_SIAMESE: &str = "mi-char-siamese";
pub(crate) const MI_RESET_POS: &str = "mi-resetpos";
pub(crate) const MI_QUIT: &str = "mi-quit";

const ICON_COLOR_44: &[u8] = include_bytes!("../../icons/tray/tray-color-44.png");
const ICON_COLOR_32: &[u8] = include_bytes!("../../icons/tray/tray-color-32.png");
const ICON_TEMPLATE_44: &[u8] = include_bytes!("../../icons/tray/tray-template-44.png");
const ICON_STATUS_THINKING: &[u8] = include_bytes!("../../icons/tray/tray-status-thinking.png");
const ICON_STATUS_SLEEP: &[u8] = include_bytes!("../../icons/tray/tray-status-sleep.png");
const ICON_STATUS_ALERT: &[u8] = include_bytes!("../../icons/tray/tray-status-alert.png");
const ICON_STATUS_BUSY: &[u8] = include_bytes!("../../icons/tray/tray-status-busy.png");
const ICON_STATUS_RUNNING: &[u8] = include_bytes!("../../icons/tray/tray-status-running.png");
const ICON_STATUS_ERROR: &[u8] = include_bytes!("../../icons/tray/tray-status-error.png");
const ICON_STATUS_UPDATE: &[u8] = include_bytes!("../../icons/tray/tray-status-update.png");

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

pub(crate) struct TauriTrayGateway {
    app: AppHandle,
    handles: Mutex<Option<TrayMenuHandles>>,
    mono_template_mode: AtomicBool,
    last_listener_running: AtomicBool,
}

impl TauriTrayGateway {
    pub fn new(app: AppHandle) -> Self {
        Self {
            app,
            handles: Mutex::new(None),
            mono_template_mode: AtomicBool::new(false),
            last_listener_running: AtomicBool::new(true),
        }
    }

    fn set_handles(&self, handles: TrayMenuHandles) {
        if let Ok(mut guard) = self.handles.lock() {
            *guard = Some(handles);
        }
    }
}

impl TrayGateway for TauriTrayGateway {
    fn sync_menu_checks(&self, s: &Settings) {
        let Ok(guard) = self.handles.lock() else {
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
            .set_checked(self.mono_template_mode.load(Ordering::Relaxed));
    }

    fn apply_icon(&self, state: TrayIconState) -> Result<(), AppError> {
        let Some(tray) = self.app.tray_by_id(TRAY_ID) else {
            return Ok(());
        };
        let icon = load_icon(state).map_err(|e| AppError::Tray(e.to_string()))?;
        if crate::adapters::platform::window::TRAY_PREFERS_TEMPLATED && state.is_template() {
            tray.set_icon_templated(Some(icon))
                .map_err(|e| AppError::Tray(e.to_string()))?;
        } else {
            tray.set_icon(Some(icon))
                .map_err(|e| AppError::Tray(e.to_string()))?;
        }
        Ok(())
    }

    fn set_tooltip(&self, tooltip: &str) {
        if let Some(tray) = self.app.tray_by_id(TRAY_ID) {
            let _ = tray.set_tooltip(Some(tooltip));
        }
    }

    fn set_mono_mode(&self, enabled: bool) {
        self.mono_template_mode.store(enabled, Ordering::Relaxed);
    }

    fn is_mono_mode(&self) -> bool {
        self.mono_template_mode.load(Ordering::Relaxed)
    }

    fn set_listener_running(&self, running: bool) {
        self.last_listener_running.store(running, Ordering::Relaxed);
    }

    fn is_listener_running(&self) -> bool {
        self.last_listener_running.load(Ordering::Relaxed)
    }
}

fn png_bytes(state: TrayIconState) -> &'static [u8] {
    match state {
        TrayIconState::Default => {
            if crate::adapters::platform::window::TRAY_DEFAULT_USE_44 {
                ICON_COLOR_44
            } else {
                ICON_COLOR_32
            }
        }
        TrayIconState::Thinking => ICON_STATUS_THINKING,
        TrayIconState::Sleep => ICON_STATUS_SLEEP,
        TrayIconState::Alert => ICON_STATUS_ALERT,
        TrayIconState::Busy => ICON_STATUS_BUSY,
        TrayIconState::Running => ICON_STATUS_RUNNING,
        TrayIconState::Error => ICON_STATUS_ERROR,
        TrayIconState::Update => ICON_STATUS_UPDATE,
        TrayIconState::Template => ICON_TEMPLATE_44,
    }
}

pub(crate) fn load_icon(state: TrayIconState) -> tauri::Result<Image<'static>> {
    let img = Image::from_bytes(png_bytes(state))?;
    Ok(img.to_owned())
}

fn menu_id_to_action(id: &str) -> Option<TrayAction> {
    match id {
        MI_TOGGLE_VISIBLE => Some(TrayAction::ToggleVisible),
        MI_SETTINGS => Some(TrayAction::OpenSettings),
        MI_CHAR_BINGO => Some(TrayAction::SelectBreed("bingo")),
        MI_CHAR_BLACK => Some(TrayAction::SelectBreed("black")),
        MI_CHAR_SIAMESE => Some(TrayAction::SelectBreed("siamese")),
        MI_TOGGLE_PAUSE => Some(TrayAction::TogglePause),
        MI_TOGGLE_PRIVACY => Some(TrayAction::TogglePrivacy),
        MI_TOGGLE_CLICKTHROUGH => Some(TrayAction::ToggleClickThrough),
        MI_TOGGLE_INPUT_SYNC => Some(TrayAction::ToggleInputSync),
        MI_TOGGLE_TRAY_MONO => Some(TrayAction::ToggleMonoMode),
        MI_RESET_POS => Some(TrayAction::ResetPosition),
        MI_QUIT => Some(TrayAction::Quit),
        _ => None,
    }
}

pub(crate) fn setup(
    app: &AppHandle,
    init_settings: &Settings,
    init_state: TrayIconState,
    gateway: &TauriTrayGateway,
    on_action: Arc<dyn Fn(TrayAction) + Send + Sync>,
) -> tauri::Result<TrayIcon> {
    let mono = gateway.is_mono_mode();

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

    gateway.set_handles(TrayMenuHandles {
        char_bingo,
        char_black,
        char_siamese,
        pause,
        privacy,
        clickthrough,
        input_sync,
        tray_mono,
    });

    let icon = load_icon(init_state)?;
    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .show_menu_on_left_click(crate::adapters::platform::window::TRAY_MENU_ON_LEFT_CLICK)
        .tooltip("REA Clack Pet · Bingo")
        .on_menu_event(move |_app, event| {
            if let Some(action) = menu_id_to_action(event.id.as_ref()) {
                on_action(action);
            }
        });
    builder =
        if crate::adapters::platform::window::TRAY_PREFERS_TEMPLATED && init_state.is_template() {
            builder.icon_templated(icon)
        } else {
            builder.icon(icon)
        };
    builder.build(app)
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
}
