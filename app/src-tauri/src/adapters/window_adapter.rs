//! 窗口行为适配器：拖动 / 主屏物理坐标居中重置 / 尺寸校准 / 命中区域白名单穿透 watcher。

use std::sync::{Arc, Mutex};

use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewWindow};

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

/// 纯函数：根据显示器物理原点、物理尺寸与窗口物理尺寸，计算同一物理坐标系下的居中坐标。
pub(crate) fn compute_primary_center_pos(
    monitor_pos: (i32, i32),
    monitor_size: (u32, u32),
    window_size: (u32, u32),
) -> (i32, i32) {
    let mx = i64::from(monitor_pos.0);
    let my = i64::from(monitor_pos.1);
    let mw = i64::from(monitor_size.0);
    let mh = i64::from(monitor_size.1);
    let ww = i64::from(window_size.0);
    let wh = i64::from(window_size.1);
    ((mx + (mw - ww) / 2) as i32, (my + (mh - wh) / 2) as i32)
}

pub(crate) fn apply_reset_position(app: &AppHandle) -> Result<(), AppError> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| AppError::Window("main 窗口不存在".into()))?;

    let monitor = app
        .primary_monitor()
        .ok()
        .flatten()
        .or_else(|| win.current_monitor().ok().flatten());

    if let Some(m) = monitor {
        let mpos = m.position();
        let msize = m.size();
        let wsize = win.outer_size().unwrap_or_else(|_| {
            let s = m.scale_factor();
            PhysicalSize::new((WINDOW_W * s).round() as u32, (WINDOW_H * s).round() as u32)
        });
        let (x, y) = compute_primary_center_pos(
            (mpos.x, mpos.y),
            (msize.width, msize.height),
            (wsize.width, wsize.height),
        );
        win.set_position(PhysicalPosition::new(x, y))
            .map_err(|e| AppError::Window(e.to_string()))?;
    } else {
        win.center().map_err(|e| AppError::Window(e.to_string()))?;
    }
    Ok(())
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compute_primary_center_pos_handles_origin_and_multi_monitor_offsets() {
        // 标准主屏 (0,0), 1920x1080, 窗口 564x480
        assert_eq!(
            compute_primary_center_pos((0, 0), (1920, 1080), (564, 480)),
            (678, 300)
        );

        // Retina 2x 主屏 (0,0), 2880x1800, 窗口 1128x960
        assert_eq!(
            compute_primary_center_pos((0, 0), (2880, 1800), (1128, 960)),
            (876, 420)
        );

        // 副屏在主屏左侧（负坐标），主屏本身位于 (2560, 0) 而非 (0,0) 时居中到主屏内部而非跨屏接缝
        let pos = compute_primary_center_pos((2560, 120), (1920, 1080), (564, 480));
        assert_eq!(pos, (2560 + 678, 120 + 300));

        // 若使用副屏位于负坐标 (-2560, 0) 的绝对物理原点，同样落在副屏居中而不偏移到接缝
        let neg = compute_primary_center_pos((-2560, 0), (2560, 1440), (564, 480));
        assert_eq!(neg, (-2560 + 998, 480));
    }
}
