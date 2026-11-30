//! 托盘健康度与状态计算能力原子。

use crate::domain::error::AppError;
use crate::domain::settings::Settings;
use crate::domain::tray::{tray_state_for_mode, tray_tooltip, TrayIconState};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) struct TrayHealthPresentation {
    pub icon_state: TrayIconState,
    pub tooltip: &'static str,
}

/// 计算给定设置与单色模式下的托盘图标状态。
pub(crate) fn compute_tray_state(
    settings: &Settings,
    listener_running: bool,
    mono_mode: bool,
) -> TrayIconState {
    tray_state_for_mode(settings, listener_running, mono_mode)
}

/// 计算托盘健康度展示（图标状态 + 悬停提示文案）。
pub(crate) fn compute_tray_health(
    settings: &Settings,
    listener_running: bool,
    mono_mode: bool,
) -> TrayHealthPresentation {
    TrayHealthPresentation {
        icon_state: tray_state_for_mode(settings, listener_running, mono_mode),
        tooltip: tray_tooltip(
            settings.input_sync_enabled,
            settings.paused,
            listener_running,
        ),
    }
}

/// 解析外部传入的状态名。
pub(crate) fn parse_tray_status(status: &str) -> Result<TrayIconState, AppError> {
    TrayIconState::from_str_name(status)
        .ok_or_else(|| AppError::InvalidInput(format!("未知托盘状态: {status}")))
}
