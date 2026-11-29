//! 系统托盘 —— 菜单结构对齐 WINDOW_SYSTEM.md §4(7 项)
//! 打开设置窗口的菜单项在 M4 接入 settings WebView;其余项即时生效。

use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{TrayIcon, TrayIconBuilder},
    AppHandle, Emitter, Manager,
};

use crate::state::SharedState;

pub const TRAY_ID: &str = "rea-clack-tray";

/// 菜单条目 id 约定(事件处理用)
pub const MI_TOGGLE_VISIBLE: &str = "mi-visible";
pub const MI_SETTINGS: &str = "mi-settings";
pub const MI_TOGGLE_PAUSE: &str = "mi-pause";
pub const MI_TOGGLE_PRIVACY: &str = "mi-privacy";
pub const MI_TOGGLE_CLICKTHROUGH: &str = "mi-clickthrough";
pub const MI_RESET_POS: &str = "mi-resetpos";
pub const MI_QUIT: &str = "mi-quit";

pub fn setup(app: &AppHandle) -> tauri::Result<TrayIcon> {
    let show_hide = MenuItem::with_id(
        app,
        MI_TOGGLE_VISIBLE,
        "显示 / 隐藏桌宠",
        true,
        None::<&str>,
    )?;
    let settings = MenuItem::with_id(app, MI_SETTINGS, "设置", true, None::<&str>)?;
    let pause = MenuItem::with_id(app, MI_TOGGLE_PAUSE, "切换暂停 / 恢复", true, None::<&str>)?;
    let privacy = MenuItem::with_id(app, MI_TOGGLE_PRIVACY, "切换隐私模式", true, None::<&str>)?;
    let clickthrough = MenuItem::with_id(
        app,
        MI_TOGGLE_CLICKTHROUGH,
        "切换完全穿透",
        true,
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
            &sep1,
            &settings,
            &sep2,
            &pause,
            &privacy,
            &clickthrough,
            &sep3,
            &resetpos,
            &sep4,
            &quit,
        ],
    )?;

    let icon = app.default_window_icon().cloned();

    let tray = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .icon(icon.ok_or_else(|| tauri::Error::AssetNotFound("default window icon".into()))?)
        .tooltip("REA Clack Pet")
        .on_menu_event(|app, event| handle_menu(app, event.id.as_ref()))
        .build(app)?;
    Ok(tray)
}

/// 统一的设置翻转:改 SharedState → 广播 pet-settings → 刷新托盘文案
pub fn toggle_setting(app: &AppHandle, key: &str) {
    let state = app.state::<SharedState>();
    let (new_settings, changed) = {
        let mut guard = state.settings.lock().unwrap();
        let mut patch = serde_json::Map::new();
        let flipped = match key {
            "paused" => !guard.paused,
            "privacyMode" => !guard.privacy_mode,
            "clickThrough" => !guard.click_through,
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
        MI_TOGGLE_PAUSE => toggle_setting(app, "paused"),
        MI_TOGGLE_PRIVACY => toggle_setting(app, "privacyMode"),
        MI_TOGGLE_CLICKTHROUGH => toggle_setting(app, "clickThrough"),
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
