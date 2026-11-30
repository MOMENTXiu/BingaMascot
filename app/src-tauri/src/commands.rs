//! Tauri 命令 —— 清单对齐 ARCHITECTURE.md §3.2
//! M1 已接通:get_state / get_settings_state / update_settings / quit_app
//! M2 计划:begin_drag / reset_position / reset_window_bounds / set_hit_regions
//! M3 计划:request_permission / open_privacy_settings
//! M4+ 计划:update 相关(check_update / download_update 等,暂缓)

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State};

use crate::settings::{Settings, APP_VERSION};
use crate::state::SharedState;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppStateView {
    pub settings: Settings,
    pub input: serde_json::Value,
    pub version: String,
}

/// get_state:主窗启动时拉取(设置 + 最新输入帧快照 + 版本)
#[tauri::command]
pub fn get_state(state: State<'_, SharedState>) -> AppStateView {
    AppStateView {
        settings: state.settings.lock().unwrap().clone(),
        input: crate::input::snapshot_frame(),
        version: APP_VERSION.into(),
    }
}

/// get_settings_state:设置窗口启动时拉取
#[tauri::command]
pub fn get_settings_state(state: State<'_, SharedState>) -> AppStateView {
    get_state(state)
}

/// update_settings:合并校验 → 广播 pet-settings
#[tauri::command]
pub fn update_settings(
    app: AppHandle,
    state: State<'_, SharedState>,
    patch: serde_json::Value,
) -> Result<Settings, String> {
    #[cfg(target_os = "macos")]
    let request_input_monitoring;
    let (merged, changed) = {
        let mut guard = state.settings.lock().unwrap();
        let (m, c) = guard.merged_with(&patch);
        #[cfg(target_os = "macos")]
        {
            request_input_monitoring = m.input_sync_enabled && !guard.input_sync_enabled;
        }
        *guard = m.clone();
        (m, c)
    };
    if changed {
        // 原子化持久化
        if let Err(e) = crate::settings::persist(&app, &merged) {
            log::error!("settings.json 写入失败: {e}");
            return Err(format!("设置写入磁盘失败: {e}"));
        }
        if let Err(e) = app.emit("pet-settings", &merged) {
            log::error!("pet-settings 广播失败: {e}");
            return Err(format!("设置已保存但广播失败: {e}"));
        }
        crate::windowctl::apply_settings(&app, &merged);
        #[cfg(target_os = "macos")]
        if request_input_monitoring {
            crate::input::request_input_monitoring();
        }
    }
    Ok(merged)
}

/// open_settings:打开(或聚焦)设置窗口(托盘与单实例回调共用)
#[tauri::command]
pub fn open_settings(app: AppHandle) -> Result<bool, String> {
    crate::settings_window::open(&app)
}

/// set_tray_status:按状态名切换 Bingo 托盘图标(default/thinking/sleep/alert/busy/running/error/update/template)
#[tauri::command]
pub fn set_tray_status(app: AppHandle, status: String) -> Result<(), String> {
    crate::tray::set_status(&app, &status)
}

/// request_input_permission:触发 macOS 输入监控权限请求并返回最新输入状态快照
#[tauri::command]
pub fn request_input_permission() -> serde_json::Value {
    #[cfg(target_os = "macos")]
    crate::input::request_input_monitoring();
    crate::input::snapshot_frame()
}

/// open_privacy_settings:打开 macOS 系统设置 → 隐私与安全性 → 输入监控
#[tauri::command]
pub fn open_privacy_settings() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        return crate::input::open_privacy_settings();
    }
    #[cfg(not(target_os = "macos"))]
    Ok(())
}

/// quit_app:退出(托盘菜单与设置窗口共用)
#[tauri::command]
pub fn quit_app(app: AppHandle) {
    log::info!("quit_app 请求退出");
    app.exit(0);
}

/// restart_app:权限授权或配置更新后一键重启应用
#[tauri::command]
pub fn restart_app(app: AppHandle) {
    log::info!("restart_app 请求重启应用");
    app.restart();
}

/// app_version:诊断用
#[tauri::command]
pub fn app_version() -> String {
    APP_VERSION.into()
}

/// 占位:窗口可见性查询(M2 接管后由 window 模块实现真实逻辑)
#[tauri::command]
pub fn main_window_visible(app: AppHandle) -> Result<bool, String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "main 窗口不存在".to_string())?;
    win.is_visible().map_err(|e| e.to_string())
}
