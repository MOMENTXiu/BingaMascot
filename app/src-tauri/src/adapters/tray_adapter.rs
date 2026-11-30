//! 系统托盘适配器 —— 主线程序列化渲染 + 单锁状态快照，消除健康回调与单色切换并发竞态。

use std::sync::{Arc, Mutex};

use tauri::{
    image::Image,
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::{TrayIcon, TrayIconBuilder},
    AppHandle, Wry,
};

use crate::domain::error::AppError;
use crate::domain::settings::Settings;
use crate::domain::tray::{tray_state_for_mode, TrayAction, TrayHealthPresentation, TrayIconState};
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
const ICON_TEMPLATE_32: &[u8] = include_bytes!("../../icons/tray/tray-template-32.png");
const ICON_TEMPLATE_WHITE_32: &[u8] = include_bytes!("../../icons/tray/tray-template-white-32.png");
const ICON_STATUS_THINKING: &[u8] = include_bytes!("../../icons/tray/tray-status-thinking.png");
const ICON_STATUS_SLEEP: &[u8] = include_bytes!("../../icons/tray/tray-status-sleep.png");
const ICON_STATUS_ALERT: &[u8] = include_bytes!("../../icons/tray/tray-status-alert.png");
const ICON_STATUS_BUSY: &[u8] = include_bytes!("../../icons/tray/tray-status-busy.png");
const ICON_STATUS_RUNNING: &[u8] = include_bytes!("../../icons/tray/tray-status-running.png");
const ICON_STATUS_ERROR: &[u8] = include_bytes!("../../icons/tray/tray-status-error.png");
const ICON_STATUS_UPDATE: &[u8] = include_bytes!("../../icons/tray/tray-status-update.png");
const ICON_STATUS_THINKING_32: &[u8] =
    include_bytes!("../../icons/tray/tray-status-thinking-32.png");
const ICON_STATUS_SLEEP_32: &[u8] = include_bytes!("../../icons/tray/tray-status-sleep-32.png");
const ICON_STATUS_ALERT_32: &[u8] = include_bytes!("../../icons/tray/tray-status-alert-32.png");
const ICON_STATUS_BUSY_32: &[u8] = include_bytes!("../../icons/tray/tray-status-busy-32.png");
const ICON_STATUS_RUNNING_32: &[u8] = include_bytes!("../../icons/tray/tray-status-running-32.png");
const ICON_STATUS_ERROR_32: &[u8] = include_bytes!("../../icons/tray/tray-status-error-32.png");
const ICON_STATUS_UPDATE_32: &[u8] = include_bytes!("../../icons/tray/tray-status-update-32.png");

#[derive(Clone)]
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

struct TrayStateInner {
    mono_mode: bool,
    listener_running: bool,
    desired_icon: TrayIconState,
    desired_tooltip: Option<String>,
    desired_generation: u64,
    applied_generation: u64,
    handles: Option<TrayMenuHandles>,
}

impl Default for TrayStateInner {
    fn default() -> Self {
        Self {
            mono_mode: false,
            listener_running: true,
            desired_icon: TrayIconState::Default,
            desired_tooltip: None,
            desired_generation: 0,
            applied_generation: 0,
            handles: None,
        }
    }
}

pub(crate) struct TauriTrayGateway {
    app: AppHandle,
    shared: Arc<Mutex<TrayStateInner>>,
}

impl TauriTrayGateway {
    pub fn new(app: AppHandle) -> Self {
        Self {
            app,
            shared: Arc::new(Mutex::new(TrayStateInner::default())),
        }
    }

    fn set_handles(&self, handles: TrayMenuHandles) {
        if let Ok(mut guard) = self.shared.lock() {
            guard.handles = Some(handles);
        }
    }

    fn schedule_flush(&self) -> Result<(), AppError> {
        let app = self.app.clone();
        let shared = Arc::clone(&self.shared);
        self.app
            .run_on_main_thread(move || {
                let _ = flush_latest_tray_state(&shared, |icon, tooltip| {
                    apply_tray_on_main(&app, icon, tooltip.as_deref())
                });
            })
            .map_err(|e| AppError::Tray(e.to_string()))
    }

    fn sync_menu_checks_inner(&self, s: &Settings, mono_mode: bool) {
        let handles = {
            let Ok(guard) = self.shared.lock() else {
                return;
            };
            guard.handles.clone()
        };
        let Some(h) = handles else {
            return;
        };
        let settings = s.clone();
        let _ = self.app.run_on_main_thread(move || {
            let breed = settings.breed.as_str();
            let _ = h.char_bingo.set_checked(breed == "bingo");
            let _ = h.char_black.set_checked(breed == "black");
            let _ = h
                .char_siamese
                .set_checked(breed == "siamese" || breed == "huangzongzi");
            let _ = h.pause.set_checked(settings.paused);
            let _ = h.privacy.set_checked(settings.privacy_mode);
            let _ = h.clickthrough.set_checked(settings.click_through);
            let _ = h.input_sync.set_checked(settings.input_sync_enabled);
            let _ = h.tray_mono.set_checked(mono_mode);
        });
    }
}

/// 在单锁下按最新 generation 刷新托盘图标与 tooltip，保证乱序到达的异步任务绝不会回滚最新状态。
fn flush_latest_tray_state<F>(
    shared: &Arc<Mutex<TrayStateInner>>,
    mut apply_fn: F,
) -> Result<(), AppError>
where
    F: FnMut(TrayIconState, Option<String>) -> Result<(), AppError>,
{
    let (generation, icon, tooltip) = {
        let guard = shared.lock().unwrap();
        if guard.applied_generation >= guard.desired_generation {
            return Ok(());
        }
        (
            guard.desired_generation,
            guard.desired_icon,
            guard.desired_tooltip.clone(),
        )
    };

    apply_fn(icon, tooltip)?;

    let mut guard = shared.lock().unwrap();
    if generation > guard.applied_generation {
        guard.applied_generation = generation;
    }
    Ok(())
}

fn apply_tray_on_main(
    app: &AppHandle,
    state: TrayIconState,
    tooltip: Option<&str>,
) -> Result<(), AppError> {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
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
    if let Some(tip) = tooltip {
        let _ = tray.set_tooltip(Some(tip));
    }
    Ok(())
}

impl TrayGateway for TauriTrayGateway {
    fn sync_menu_checks(&self, s: &Settings) {
        let mono = self.is_mono_mode();
        self.sync_menu_checks_inner(s, mono);
    }

    fn sync_for_settings(&self, s: &Settings) -> Result<(), AppError> {
        let mono = {
            let mut guard = self.shared.lock().unwrap();
            let icon = tray_state_for_mode(s, guard.listener_running, guard.mono_mode);
            guard.desired_icon = icon;
            guard.desired_generation += 1;
            guard.mono_mode
        };
        self.sync_menu_checks_inner(s, mono);
        self.schedule_flush()
    }

    fn sync_health(
        &self,
        settings: &Settings,
        listener_running: bool,
        health: TrayHealthPresentation,
    ) -> Result<(), AppError> {
        {
            let mut guard = self.shared.lock().unwrap();
            guard.listener_running = listener_running;
            // 在锁内按最新 mono_mode 重新仲裁，防止健康回调使用锁外过期快照覆盖单色图标
            guard.desired_icon = tray_state_for_mode(settings, listener_running, guard.mono_mode);
            guard.desired_tooltip = Some(health.tooltip.to_string());
            guard.desired_generation += 1;
        }
        self.schedule_flush()
    }

    fn toggle_mono_mode(&self, settings: &Settings) -> Result<(), AppError> {
        let mono = {
            let mut guard = self.shared.lock().unwrap();
            guard.mono_mode = !guard.mono_mode;
            guard.desired_icon =
                tray_state_for_mode(settings, guard.listener_running, guard.mono_mode);
            guard.desired_generation += 1;
            guard.mono_mode
        };
        self.sync_menu_checks_inner(settings, mono);
        self.schedule_flush()
    }

    fn apply_status_override(
        &self,
        state: TrayIconState,
        settings: &Settings,
    ) -> Result<(), AppError> {
        let mono_enabled = {
            let mut guard = self.shared.lock().unwrap();
            let switched_to_template = state == TrayIconState::Template;
            if switched_to_template {
                guard.mono_mode = true;
            }
            guard.desired_icon = state;
            guard.desired_generation += 1;
            switched_to_template
        };
        if mono_enabled {
            self.sync_menu_checks_inner(settings, true);
        }
        self.schedule_flush()
    }

    fn is_mono_mode(&self) -> bool {
        self.shared.lock().unwrap().mono_mode
    }

    fn is_listener_running(&self) -> bool {
        self.shared.lock().unwrap().listener_running
    }
}

pub(crate) fn select_icon_bytes(
    state: TrayIconState,
    use_44: bool,
    light_monochrome: bool,
) -> &'static [u8] {
    match state {
        TrayIconState::Default => {
            if use_44 {
                ICON_COLOR_44
            } else {
                ICON_COLOR_32
            }
        }
        TrayIconState::Thinking => {
            if use_44 {
                ICON_STATUS_THINKING
            } else {
                ICON_STATUS_THINKING_32
            }
        }
        TrayIconState::Sleep => {
            if use_44 {
                ICON_STATUS_SLEEP
            } else {
                ICON_STATUS_SLEEP_32
            }
        }
        TrayIconState::Alert => {
            if use_44 {
                ICON_STATUS_ALERT
            } else {
                ICON_STATUS_ALERT_32
            }
        }
        TrayIconState::Busy => {
            if use_44 {
                ICON_STATUS_BUSY
            } else {
                ICON_STATUS_BUSY_32
            }
        }
        TrayIconState::Running => {
            if use_44 {
                ICON_STATUS_RUNNING
            } else {
                ICON_STATUS_RUNNING_32
            }
        }
        TrayIconState::Error => {
            if use_44 {
                ICON_STATUS_ERROR
            } else {
                ICON_STATUS_ERROR_32
            }
        }
        TrayIconState::Update => {
            if use_44 {
                ICON_STATUS_UPDATE
            } else {
                ICON_STATUS_UPDATE_32
            }
        }
        TrayIconState::Template => {
            if use_44 {
                ICON_TEMPLATE_44
            } else if light_monochrome {
                ICON_TEMPLATE_WHITE_32
            } else {
                ICON_TEMPLATE_32
            }
        }
    }
}

fn png_bytes(state: TrayIconState) -> &'static [u8] {
    select_icon_bytes(
        state,
        crate::adapters::platform::window::TRAY_DEFAULT_USE_44,
        crate::adapters::platform::window::tray_prefers_light_monochrome(),
    )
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

    const ICON_ICO: &[u8] = include_bytes!("../../icons/icon.ico");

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
    fn all_tray_matrix_variants_decode_with_exact_dimensions() {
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
        for use_44 in [true, false] {
            let expected_dim = if use_44 { 44 } else { 32 };
            for light_mono in [false, true] {
                for state in states {
                    let bytes = select_icon_bytes(state, use_44, light_mono);
                    let img = Image::from_bytes(bytes).expect("tray matrix PNG must decode");
                    assert_eq!(
                        img.width(),
                        expected_dim,
                        "width mismatch for {:?} use_44={use_44} light_mono={light_mono}",
                        state
                    );
                    assert_eq!(
                        img.height(),
                        expected_dim,
                        "height mismatch for {:?} use_44={use_44} light_mono={light_mono}",
                        state
                    );
                    assert!(!img.rgba().is_empty());
                }
            }
        }
        assert_ne!(
            select_icon_bytes(TrayIconState::Template, false, false),
            select_icon_bytes(TrayIconState::Template, false, true),
            "Windows light/dark taskbar monochrome icons must differ"
        );
    }

    #[test]
    fn windows_app_ico_contains_all_nine_dpi_entries_with_valid_headers() {
        assert!(ICON_ICO.len() > 6 + 9 * 16);
        let reserved = u16::from_le_bytes([ICON_ICO[0], ICON_ICO[1]]);
        let ico_type = u16::from_le_bytes([ICON_ICO[2], ICON_ICO[3]]);
        let count = u16::from_le_bytes([ICON_ICO[4], ICON_ICO[5]]);
        assert_eq!(reserved, 0);
        assert_eq!(ico_type, 1);
        assert_eq!(count, 9);

        let expected_sizes = [16u32, 20, 24, 32, 40, 48, 64, 128, 256];
        let mut parsed_sizes = Vec::new();
        for i in 0..usize::from(count) {
            let base = 6 + i * 16;
            let w = if ICON_ICO[base] == 0 {
                256
            } else {
                u32::from(ICON_ICO[base])
            };
            let h = if ICON_ICO[base + 1] == 0 {
                256
            } else {
                u32::from(ICON_ICO[base + 1])
            };
            assert_eq!(w, h);
            let data_size = u32::from_le_bytes([
                ICON_ICO[base + 8],
                ICON_ICO[base + 9],
                ICON_ICO[base + 10],
                ICON_ICO[base + 11],
            ]) as usize;
            let offset = u32::from_le_bytes([
                ICON_ICO[base + 12],
                ICON_ICO[base + 13],
                ICON_ICO[base + 14],
                ICON_ICO[base + 15],
            ]) as usize;
            assert!(offset + data_size <= ICON_ICO.len());
            let payload = &ICON_ICO[offset..offset + data_size];
            let is_png = payload.starts_with(b"\x89PNG\r\n\x1a\n");
            let is_bmp_dib = payload.len() >= 4
                && u32::from_le_bytes([payload[0], payload[1], payload[2], payload[3]]) == 40;
            assert!(
                is_png || is_bmp_dib,
                "ICO entry {w}x{h} missing PNG/BMP header"
            );
            parsed_sizes.push(w);
        }
        assert_eq!(parsed_sizes, expected_sizes);
    }

    #[test]
    fn stale_health_flush_never_overwrites_mono_template_icon() {
        let shared = Arc::new(Mutex::new(TrayStateInner::default()));
        let settings = Settings {
            input_sync_enabled: true,
            ..Settings::default()
        };

        // 1. 后台输入线程先触发健康同步（此时 mono_mode=false，生成 Running 期望），但主线程回调尚未执行
        {
            let mut guard = shared.lock().unwrap();
            guard.listener_running = true;
            guard.desired_icon =
                tray_state_for_mode(&settings, guard.listener_running, guard.mono_mode);
            guard.desired_tooltip = Some("REA Clack Pet".into());
            guard.desired_generation += 1;
        }
        let queued_task_1 = Arc::clone(&shared);

        // 2. 在 task 1 尚未上主线程执行前，用户点击托盘「单色托盘图标」切换 mono_mode=true
        {
            let mut guard = shared.lock().unwrap();
            guard.mono_mode = true;
            guard.desired_icon =
                tray_state_for_mode(&settings, guard.listener_running, guard.mono_mode);
            guard.desired_generation += 1;
        }
        let queued_task_2 = Arc::clone(&shared);

        // 3. 按原始顺序执行两次延迟主线程刷新，记录实际渲染的图标序列
        let mut applied_icons = Vec::new();
        flush_latest_tray_state(&queued_task_1, |icon, _tip| {
            applied_icons.push(icon);
            Ok(())
        })
        .unwrap();
        flush_latest_tray_state(&queued_task_2, |icon, _tip| {
            applied_icons.push(icon);
            Ok(())
        })
        .unwrap();

        // 第一次执行已读取最新 Template（generation 2），第二次直接跳过，绝不出现彩色 Running 覆盖 Template
        assert_eq!(applied_icons, vec![TrayIconState::Template]);

        // 4. 关闭 mono_mode 后，再次健康刷新应恢复到最新真实运行态（如 Alert）
        {
            let mut guard = shared.lock().unwrap();
            guard.mono_mode = false;
            guard.listener_running = false;
            guard.desired_icon =
                tray_state_for_mode(&settings, guard.listener_running, guard.mono_mode);
            guard.desired_tooltip =
                Some("REA Clack Pet — 输入监控未生效（打开设置重新授权）".into());
            guard.desired_generation += 1;
        }
        flush_latest_tray_state(&shared, |icon, _tip| {
            applied_icons.push(icon);
            Ok(())
        })
        .unwrap();
        assert_eq!(
            applied_icons,
            vec![TrayIconState::Template, TrayIconState::Alert]
        );
    }
}
