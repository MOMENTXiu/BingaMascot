//! 窗口行为:拖动 / 重置位置 / 尺寸校准 / 穿透应用(命中区域白名单)
//! 穿透机制对齐 WINDOW_SYSTEM.md §2 与 KEYBOARD_MOUSE_ANALYSIS.md §8.1:
//! - 完全穿透 = WS_EX_TRANSPARENT 常驻(等价 Tauri set_ignore_cursor_events(true))
//! - 命中区域(猫身/键盘/恢复按钮)内光标 → 恢复交互;离开 → 回到穿透

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, LogicalPosition, Manager, WebviewWindow};

use crate::input_frame::CursorPos;
use crate::settings::Settings;
use crate::state::{HitRegionsState, SharedState};

pub const WINDOW_W: f64 = 564.0;
pub const WINDOW_H: f64 = 480.0;

/// set_hit_regions:前端上报命中区域(逻辑坐标)
#[tauri::command]
pub fn set_hit_regions(state: tauri::State<'_, HitRegionsState>, regions: Vec<HitRegion>) {
    *state.regions.lock().unwrap() = regions;
}

/// begin_drag:启动系统级窗口拖动(前端 pointerdown 位移 >5px 后调用)
#[tauri::command]
pub fn begin_drag(app: AppHandle) -> Result<(), String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "main 窗口不存在".to_string())?;
    win.start_dragging().map_err(|e| e.to_string())
}

/// reset_position:把桌宠移回主显示器可见区域(居中)
#[tauri::command]
pub fn reset_position(app: AppHandle) -> Result<(), String> {
    apply_reset_position(&app);
    Ok(())
}

/// reset_window_bounds:按物理像素重设窗口尺寸(视口失配自愈,逆向 kn() 行为)
#[tauri::command]
pub fn reset_window_bounds(app: AppHandle, width: f64, height: f64) -> Result<String, String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "main 窗口不存在".to_string())?;
    win.set_size(tauri::PhysicalSize::new(width as u32, height as u32))
        .map_err(|e| e.to_string())?;
    Ok(String::new())
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct HitRegion {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub kind: String, // "ellipse" | "rect"
    #[serde(default)]
    pub recovery: bool,
}

pub fn apply_reset_position(app: &AppHandle) {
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

/// 应用设置中的窗口相关项(置顶/穿透/输入同步授权)
pub fn apply_settings(app: &AppHandle, s: &Settings) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_always_on_top(s.always_on_top);
    }
    // 全局输入同步授权门控:仅在用户显式开启时运行
    #[cfg(windows)]
    {
        crate::input::apply_enabled(app, s.input_sync_enabled);
        crate::input::apply_flags(s.privacy_mode, s.paused);
    }
    crate::tray::update_icon_for_settings(app, s);
    let _ = app.emit("pet-settings", s);
}

pub(crate) fn cursor_in_window(win: &WebviewWindow) -> Option<CursorPos> {
    let cursor = win.cursor_position().ok()?;
    let origin = win.outer_position().ok()?;
    let window_scale = win.scale_factor().ok()?;
    #[cfg(windows)]
    let cursor_scale = window_scale;
    // Tao scales the macOS cursor by the primary monitor and the window by its own monitor.
    #[cfg(target_os = "macos")]
    let cursor_scale = win.primary_monitor().ok().flatten()?.scale_factor();
    Some(CursorPos {
        x: cursor.x / cursor_scale - f64::from(origin.x) / window_scale,
        y: cursor.y / cursor_scale - f64::from(origin.y) / window_scale,
    })
}

/// 穿透 watcher:命中区域白名单**常驻生效**(33ms 轮询,对齐逆向推送节奏)。
/// - clickThrough=false(标准模式):区域外一律穿透 —— 透明边框 = 猫/键盘/鼠标设备实际范围;
/// - clickThrough=true(完全穿透):仅"恢复"按钮可交互,其余(含猫身)全部穿透。
pub fn spawn_clickthrough_watcher(app: AppHandle) {
    std::thread::spawn(move || {
        let mut last_interactive: Option<bool> = None;
        loop {
            std::thread::sleep(std::time::Duration::from_millis(33));
            let Some(win) = app.get_webview_window("main") else {
                continue;
            };
            let click_through = {
                let state = app.state::<SharedState>();
                let guard = state.settings.lock().unwrap();
                guard.click_through
            };
            let Some(cursor) = cursor_in_window(&win) else {
                continue;
            };

            // 画布坐标即窗口逻辑坐标(画布铺满窗口;前端已按用户缩放换算)
            let regions = app
                .state::<HitRegionsState>()
                .regions
                .lock()
                .unwrap()
                .clone();
            let interactive = if click_through {
                // 完全穿透:仅恢复按钮
                regions.iter().any(|r| r.recovery && hit_test(r, cursor.x, cursor.y))
            } else {
                // 标准模式:白名单区域(猫+30px 边距 / 键盘 / 鼠标设备 / 恢复按钮)
                regions.iter().any(|r| hit_test(r, cursor.x, cursor.y))
            };

            if last_interactive != Some(interactive) {
                // 区域内 → 可交互(false = 不忽略光标事件)
                let _ = win.set_ignore_cursor_events(!interactive);
                last_interactive = Some(interactive);
            }
        }
    });
}

fn hit_test(r: &HitRegion, x: f64, y: f64) -> bool {
    let cx = r.x + r.width / 2.0;
    let cy = r.y + r.height / 2.0;
    let dx = (x - cx) / (r.width / 2.0);
    let dy = (y - cy) / (r.height / 2.0);
    match r.kind.as_str() {
        "ellipse" => dx * dx + dy * dy <= 1.0,
        _ => dx.abs() <= 1.0 && dy.abs() <= 1.0,
    }
}

/// 初始窗口位置恢复(M4 接持久化;当前先保证可见)
pub fn ensure_visible(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
    }
}
