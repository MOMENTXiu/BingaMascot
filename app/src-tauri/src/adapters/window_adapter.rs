//! 窗口行为适配器：拖动 / 重置位置 / 尺寸校准 / 命中区域白名单穿透 watcher。

use std::sync::{Arc, Mutex};

use tauri::{AppHandle, Emitter, LogicalPosition, Manager, PhysicalSize, WebviewWindow};

use crate::domain::error::AppError;
use crate::domain::input::{is_interactive_at, CursorPos, HitRegion};
use crate::domain::settings::Settings;

pub(crate) const WINDOW_W: f64 = 564.0;
pub(crate) const WINDOW_H: f64 = 480.0;

#[derive(Default)]
pub(crate) struct HitRegionsState {
    pub regions: Mutex<Vec<HitRegion>>,
}

pub(crate) fn ensure_visible(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
    }
}

pub(crate) fn is_main_visible(app: &AppHandle) -> Result<bool, AppError> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| AppError::Window("main 窗口不存在".into()))?;
    win.is_visible()
        .map_err(|e| AppError::Window(e.to_string()))
}

pub(crate) fn toggle_main_visibility(app: &AppHandle) -> Result<(), AppError> {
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
    Ok(())
}

pub(crate) fn begin_drag(app: &AppHandle) -> Result<(), AppError> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| AppError::Window("main 窗口不存在".into()))?;
    win.start_dragging()
        .map_err(|e| AppError::Window(e.to_string()))
}

pub(crate) fn apply_reset_position(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let centered = win.current_monitor().ok().flatten().map(|m| {
            let msize = m.size();
            let mscale = m.scale_factor();
            let logical_w = msize.width as f64 / mscale;
            let logical_h = msize.height as f64 / mscale;
            LogicalPosition::new((logical_w - WINDOW_W) / 2.0, (logical_h - WINDOW_H) / 2.0)
        });
        match centered {
            Some(pos) => {
                let _ = win.set_position(pos);
            }
            None => {
                let _ = win.center();
            }
        }
    }
}

pub(crate) fn reset_window_bounds(
    app: &AppHandle,
    width: f64,
    height: f64,
) -> Result<(), AppError> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| AppError::Window("main 窗口不存在".into()))?;
    win.set_size(PhysicalSize::new(width as u32, height as u32))
        .map_err(|e| AppError::Window(e.to_string()))
}

pub(crate) fn apply_main_window_settings(app: &AppHandle, s: &Settings) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_always_on_top(s.always_on_top);
    }
}

pub(crate) fn cursor_in_window(win: &WebviewWindow) -> Option<CursorPos> {
    let cursor = win.cursor_position().ok()?;
    let origin = win.outer_position().ok()?;
    let window_scale = win.scale_factor().ok()?;
    let cursor_scale = crate::adapters::platform::window::cursor_scale(win)?;
    Some(CursorPos {
        x: cursor.x / cursor_scale - f64::from(origin.x) / window_scale,
        y: cursor.y / cursor_scale - f64::from(origin.y) / window_scale,
    })
}

/// 穿透 watcher:命中区域白名单常驻生效(33ms 轮询)
pub(crate) fn spawn_clickthrough_watcher(
    app: AppHandle,
    settings: Arc<Mutex<Settings>>,
    hit_regions: Arc<HitRegionsState>,
) {
    std::thread::spawn(move || {
        let mut last_interactive: Option<bool> = None;
        loop {
            std::thread::sleep(std::time::Duration::from_millis(33));
            let Some(win) = app.get_webview_window("main") else {
                continue;
            };
            let click_through = settings.lock().unwrap().click_through;
            let Some(cursor) = cursor_in_window(&win) else {
                continue;
            };
            let regions = hit_regions.regions.lock().unwrap().clone();
            let interactive = is_interactive_at(&regions, cursor, click_through);

            if last_interactive != Some(interactive) {
                // 区域内 → 可交互(false = 不忽略光标事件)
                let _ = win.set_ignore_cursor_events(!interactive);
                last_interactive = Some(interactive);
            }
        }
    });
}
