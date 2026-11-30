//! macOS 窗口与托盘平台适配细节。

use std::os::unix::fs::PermissionsExt;
use std::os::unix::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use tauri::{ActivationPolicy, App, AppHandle, WebviewWindow};

use crate::domain::error::AppError;
use crate::domain::settings::Settings;

pub(crate) const TRAY_PREFERS_TEMPLATED: bool = true;
pub(crate) const TRAY_MENU_ON_LEFT_CLICK: bool = true;
pub(crate) const TRAY_DEFAULT_USE_44: bool = true;

static RESTART_REQUESTED: AtomicBool = AtomicBool::new(false);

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
pub(crate) fn apply_input_settings(_app: &AppHandle, _settings: &Settings) -> Result<(), AppError> {
    Ok(())
}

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

fn is_app_bundle(path: &Path) -> bool {
    path.extension().and_then(|s| s.to_str()) == Some("app")
}

fn validate_restart_prerequisites(target: &Path, shell_path: &Path) -> Result<(), AppError> {
    if !target.exists() {
        return Err(AppError::Window(format!(
            "重启目标不存在: {}",
            target.display()
        )));
    }
    let meta = std::fs::metadata(shell_path).map_err(|e| {
        AppError::Window(format!("无法访问脚本解释器 {}: {e}", shell_path.display()))
    })?;
    if !meta.is_file() || (meta.permissions().mode() & 0o111) == 0 {
        return Err(AppError::Window(format!(
            "脚本解释器不可执行: {}",
            shell_path.display()
        )));
    }
    Ok(())
}

/// macOS 脱离进程组延迟重启：先预检与加一次性受理锁，仅确认旧 PID 完全退出释放 single-instance 锁后再拉起新实例；若等待超时则放弃二次拉起。
pub(crate) fn restart_app(app: &AppHandle) -> Result<(), AppError> {
    let exe =
        std::env::current_exe().map_err(|e| AppError::Window(format!("无法定位应用路径: {e}")))?;
    let target = resolve_macos_restart_target(&exe);
    let shell_path = Path::new("/bin/sh");
    validate_restart_prerequisites(&target, shell_path)?;

    if RESTART_REQUESTED.swap(true, Ordering::AcqRel) {
        return Err(AppError::Window("应用已在重启中，请勿重复操作".into()));
    }

    let pid = std::process::id().to_string();
    let mode = if is_app_bundle(&target) {
        "bundle"
    } else {
        "binary"
    };

    // 确认旧 PID 退出后才短暂延时并拉起目标；等待超时直接退出避免撞锁
    let script = r#"pid="$1"; mode="$2"; target="$3"; i=0; while kill -0 "$pid" 2>/dev/null && [ "$i" -lt 40 ]; do sleep 0.1; i=$((i+1)); done; if kill -0 "$pid" 2>/dev/null; then exit 0; fi; sleep 0.15; if [ "$mode" = "bundle" ]; then /usr/bin/open -n "$target" || /usr/bin/open "$target"; else "$target" >/dev/null 2>&1 & fi"#;
    if let Err(err) = Command::new(shell_path)
        .arg("-c")
        .arg(script)
        .arg("sh")
        .arg(&pid)
        .arg(mode)
        .arg(&target)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .process_group(0)
        .spawn()
    {
        RESTART_REQUESTED.store(false, Ordering::Release);
        return Err(AppError::Window(format!("启动重启守护脚本失败: {err}")));
    }

    let app_handle = app.clone();
    std::thread::spawn(move || {
        // 留出短暂窗口让本次 IPC Ok(()) 返回前端展示提示；此后永不解锁 RESTART_REQUESTED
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
        let resolved_bundle = resolve_macos_restart_target(bundled);
        assert_eq!(
            resolved_bundle,
            PathBuf::from("/Applications/REA Clack Pet.app")
        );
        assert!(is_app_bundle(&resolved_bundle));

        let dev_bin = Path::new("/Users/dev/target/debug/rea-clack-pet");
        let resolved_bin = resolve_macos_restart_target(dev_bin);
        assert_eq!(
            resolved_bin,
            PathBuf::from("/Users/dev/target/debug/rea-clack-pet")
        );
        assert!(!is_app_bundle(&resolved_bin));
    }

    #[test]
    fn validate_restart_prerequisites_rejects_missing_target() {
        let missing = Path::new("/nonexistent/REA Clack Pet.app");
        let err = validate_restart_prerequisites(missing, Path::new("/bin/sh"))
            .expect_err("missing target must fail preflight");
        assert!(matches!(err, AppError::Window(_)));
    }
}
