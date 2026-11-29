//! 设置窗口:启动时预创建(隐藏),打开仅显示;关闭即隐藏(保活)
//! 窗口行为:可调尺寸、原生装饰(简洁桌面风格)、Escape 关闭由前端处理

use tauri::{AppHandle, Manager};

pub const SETTINGS_LABEL: &str = "settings";
const SETTINGS_W: f64 = 640.0;
const SETTINGS_H: f64 = 720.0;

/// 启动时预创建隐藏窗口(在 setup 主线程调用,避免运行时创建的线程问题)
pub fn create_hidden(app: &AppHandle) -> Result<(), String> {
    tauri::WebviewWindowBuilder::new(
        app,
        SETTINGS_LABEL,
        tauri::WebviewUrl::App("settings.html".into()),
    )
    .title("REA Clack Pet 设置")
    .inner_size(SETTINGS_W, SETTINGS_H)
    .min_inner_size(520.0, 560.0)
    .resizable(true)
    .visible(false)
    .build()
    .map_err(|e| e.to_string())?;
    Ok(())
}

/// 打开(显示并聚焦)设置窗口;返回 true 表示窗口已可见
pub fn open(app: &AppHandle) -> Result<bool, String> {
    if let Some(win) = app.get_webview_window(SETTINGS_LABEL) {
        let _ = win.show();
        let _ = win.set_focus();
        let _ = win.unminimize();
        return Ok(true);
    }
    // 兜底:预创建失败时尝试运行时创建
    create_hidden(app)?;
    if let Some(win) = app.get_webview_window(SETTINGS_LABEL) {
        let _ = win.show();
        let _ = win.set_focus();
        return Ok(true);
    }
    Err("设置窗口创建失败".into())
}

/// 关闭行为:隐藏而非销毁(注册于 on_window_event)
pub fn on_close_requested(win: &tauri::Window) {
    let _ = win.hide();
}
