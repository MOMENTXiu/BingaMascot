//! macOS 窗口与托盘平台适配细节。

use tauri::{ActivationPolicy, App, AppHandle, WebviewWindow};

use crate::domain::settings::Settings;

pub(crate) const TRAY_PREFERS_TEMPLATED: bool = true;
pub(crate) const TRAY_MENU_ON_LEFT_CLICK: bool = true;
pub(crate) const TRAY_DEFAULT_USE_44: bool = true;

/// macOS 设为 Accessory（隐藏 Dock 图标，保留状态栏托盘）。
pub(crate) fn configure_app_policy(app: &mut App) {
    app.set_activation_policy(ActivationPolicy::Accessory);
}

/// Tao scales the macOS cursor by the primary monitor and the window by its own monitor.
pub(crate) fn cursor_scale(win: &WebviewWindow) -> Option<f64> {
    Some(win.primary_monitor().ok().flatten()?.scale_factor())
}

/// macOS 输入监听线程直接读取共享 Settings，无需主动启停底层钩子。
pub(crate) fn apply_input_settings(_app: &AppHandle, _settings: &Settings) {}
