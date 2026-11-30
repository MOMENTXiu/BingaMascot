//! Windows 窗口与托盘平台适配细节。

#![cfg(windows)]

use tauri::{App, AppHandle, WebviewWindow};

use crate::adapters::windows::input;
use crate::domain::error::AppError;
use crate::domain::settings::Settings;

pub(crate) const TRAY_PREFERS_TEMPLATED: bool = false;
pub(crate) const TRAY_MENU_ON_LEFT_CLICK: bool = false;
pub(crate) const TRAY_DEFAULT_USE_44: bool = false;

pub(crate) fn configure_app_policy(_app: &mut App) {}

pub(crate) fn cursor_scale(win: &WebviewWindow) -> Option<f64> {
    win.scale_factor().ok()
}

pub(crate) fn apply_input_settings(app: &AppHandle, settings: &Settings) {
    input::apply_enabled(app, settings.input_sync_enabled);
    input::apply_flags(settings.privacy_mode, settings.paused);
}

pub(crate) fn restart_app(app: &AppHandle) -> Result<(), AppError> {
    app.restart()
}
