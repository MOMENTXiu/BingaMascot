//! REA Clack Pet —— 库入口(Tauri 2)
//! 模块:settings / commands / state / tray / windowctl / settings_window / input

pub mod commands;
#[cfg(windows)]
pub mod input;
#[cfg(target_os = "macos")]
#[path = "input_macos.rs"]
pub mod input;
mod input_frame;
pub mod settings;
pub mod settings_window;
pub mod state;
pub mod tray;
pub mod windowctl;

use state::{HitRegionsState, SharedState};
use tauri::{Manager, WindowEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    // 单实例:重复启动 → 聚焦既有主窗并广播 show(single-instance 插件必须最先注册)
    builder = builder.plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
        if let Some(win) = app.get_webview_window("main") {
            let _ = win.show();
        }
        // 重复启动时打开设置窗口(用户可见入口)
        let _ = settings_window::open(app);
        use tauri::Emitter;
        let _ = app.emit("pet-action", "show");
    }));

    builder
        .manage(SharedState::new(settings::Settings::default()))
        .manage(HitRegionsState::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_state,
            commands::get_settings_state,
            commands::update_settings,
            commands::quit_app,
            commands::restart_app,
            commands::app_version,
            commands::main_window_visible,
            commands::open_settings,
            commands::set_tray_status,
            commands::request_input_permission,
            commands::open_privacy_settings,
            windowctl::set_hit_regions,
            windowctl::begin_drag,
            windowctl::reset_position,
            windowctl::reset_window_bounds,
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            let handle = app.handle().clone();
            // 加载持久化设置(损坏自动回落,见 settings::load)
            let loaded = settings::load(&handle);
            {
                let state = app.state::<SharedState>();
                *state.settings.lock().unwrap() = loaded.clone();
            }
            tray::setup(&handle)?;
            windowctl::ensure_visible(&handle);
            settings_window::create_hidden(&handle)?;
            windowctl::spawn_clickthrough_watcher(handle.clone());
            // 常驻帧发射线程:光标轮询不依赖授权(仅内存态,零上传)
            input::InputService::start_emitter(&handle);
            // 应用启动态:置顶/穿透/输入授权
            windowctl::apply_settings(&handle, &loaded);
            log::info!(
                "REA Clack Pet 启动,版本 {}(输入同步: {})",
                settings::APP_VERSION,
                if loaded.input_sync_enabled {
                    "已授权"
                } else {
                    "关闭"
                }
            );
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { .. } = event {
                match window.label() {
                    settings_window::SETTINGS_LABEL => {
                        // 设置窗口关闭 → 隐藏(保活)
                        settings_window::on_close_requested(window);
                    }
                    "main" => {
                        // 主窗关闭请求:桌宠退出统一走 quit_app,防止误关
                        let _ = window.hide();
                        use tauri::Emitter;
                        let _ = window.app_handle().emit("pet-action", "hide");
                    }
                    _ => {}
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("Tauri 运行失败");
}
