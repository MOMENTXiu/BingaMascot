//! macOS 窗口与托盘平台适配细节。

use std::os::unix::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::Duration;

use tauri::{ActivationPolicy, App, AppHandle, WebviewWindow};

use crate::domain::error::AppError;
use crate::domain::settings::Settings;

pub(crate) const TRAY_PREFERS_TEMPLATED: bool = true;
pub(crate) const TRAY_MENU_ON_LEFT_CLICK: bool = true;
pub(crate) const TRAY_DEFAULT_USE_44: bool = true;

/// macOS 使用系统原生 template 着色，无需按深浅任务栏区分黑白 PNG。
pub(crate) fn tray_prefers_light_monochrome() -> bool {
    false
}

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

/// 若当前可执行文件位于 `<App>.app/Contents/MacOS/<bin>`，解析返回 `<App>.app` 包路径；否则回退原路径。
pub(crate) fn resolve_macos_restart_target(exe_path: &Path) -> PathBuf {
    if let Some(macos_dir) = exe_path.parent() {
        if macos_dir.file_name().and_then(|s| s.to_str()) == Some("MacOS") {
            if let Some(contents_dir) = macos_dir.parent() {
                if contents_dir.file_name().and_then(|s| s.to_str()) == Some("Contents") {
                    if let Some(bundle_dir) = contents_dir.parent() {
                        if bundle_dir.extension().and_then(|s| s.to_str()) == Some("app") {
                            return bundle_dir.to_path_buf();
                        }
                    }
                }
            }
        }
    }
    exe_path.to_path_buf()
}

/// macOS 脱离进程组延迟重启：先确保当前进程完全退出释放 single-instance 锁，再由 LaunchServices 拉起新实例。
pub(crate) fn restart_app(app: &AppHandle) -> Result<(), AppError> {
    let exe =
        std::env::current_exe().map_err(|e| AppError::Window(format!("无法定位应用路径: {e}")))?;
    let target = resolve_macos_restart_target(&exe);
    let pid = std::process::id().to_string();

    let script = r#"pid="$1"; target="$2"; i=0; while kill -0 "$pid" 2>/dev/null && [ "$i" -lt 40 ]; do sleep 0.1; i=$((i+1)); done; sleep 0.15; /usr/bin/open -n "$target" || /usr/bin/open "$target""#;
    Command::new("/bin/sh")
        .arg("-c")
        .arg(script)
        .arg("sh")
        .arg(&pid)
        .arg(&target)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .process_group(0)
        .spawn()
        .map_err(|e| AppError::Window(format!("启动重启脚本失败: {e}")))?;

    let app_handle = app.clone();
    std::thread::spawn(move || {
        // 留出短暂窗口让本次 IPC Ok(()) 返回前端展示提示
        std::thread::sleep(Duration::from_millis(120));
        app_handle.exit(0);
        std::thread::sleep(Duration::from_millis(800));
        std::process::exit(0);
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolve_macos_restart_target_extracts_app_bundle_or_falls_back() {
        let bundled = Path::new("/Applications/REA Clack Pet.app/Contents/MacOS/rea-clack-pet");
        assert_eq!(
            resolve_macos_restart_target(bundled),
            PathBuf::from("/Applications/REA Clack Pet.app")
        );

        let dev_bin = Path::new("/Users/dev/target/debug/rea-clack-pet");
        assert_eq!(
            resolve_macos_restart_target(dev_bin),
            PathBuf::from("/Users/dev/target/debug/rea-clack-pet")
        );
    }
}
