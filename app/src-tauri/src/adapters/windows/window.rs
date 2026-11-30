//! Windows 窗口与托盘平台适配细节。

#![cfg(windows)]

use core::ffi::c_void;
use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{App, AppHandle, WebviewWindow};
use windows::core::w;
use windows::Win32::Foundation::ERROR_SUCCESS;
use windows::Win32::System::Registry::{RegGetValueW, HKEY_CURRENT_USER, RRF_RT_REG_DWORD};

use crate::adapters::windows::input;
use crate::domain::error::AppError;
use crate::domain::settings::Settings;

pub(crate) const TRAY_PREFERS_TEMPLATED: bool = false;
pub(crate) const TRAY_MENU_ON_LEFT_CLICK: bool = false;
pub(crate) const TRAY_DEFAULT_USE_44: bool = false;

static RESTART_REQUESTED: AtomicBool = AtomicBool::new(false);

/// 读取 Windows 任务栏浅色/深色主题（`SystemUsesLightTheme`）：
/// - `0`（深色任务栏）或读取失败 → 返回 `true`（选用白色单色图标）；
/// - `1`（浅色任务栏）→ 返回 `false`（选用黑色单色图标）。
pub(crate) fn tray_prefers_light_monochrome() -> bool {
    let mut val: u32 = 0;
    let mut size: u32 = std::mem::size_of::<u32>() as u32;
    let status = unsafe {
        RegGetValueW(
            HKEY_CURRENT_USER,
            w!("Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize"),
            w!("SystemUsesLightTheme"),
            RRF_RT_REG_DWORD,
            None,
            Some((&mut val as *mut u32).cast::<c_void>()),
            Some(&mut size),
        )
    };
    if status == ERROR_SUCCESS && size == std::mem::size_of::<u32>() as u32 {
        val == 0
    } else {
        true
    }
}

pub(crate) fn configure_app_policy(_app: &mut App) {}

pub(crate) fn cursor_scale(win: &WebviewWindow) -> Option<f64> {
    win.scale_factor().ok()
}

pub(crate) fn apply_input_settings(app: &AppHandle, settings: &Settings) -> Result<(), AppError> {
    input::apply_flags(settings.privacy_mode, settings.paused);
    input::apply_enabled(app, settings.input_sync_enabled)
}

pub(crate) fn restart_app(app: &AppHandle) -> Result<(), AppError> {
    if RESTART_REQUESTED.swap(true, Ordering::AcqRel) {
        return Err(AppError::Window("应用已在重启中，请勿重复操作".into()));
    }
    app.restart()
}
