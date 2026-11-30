//! 输入模型、权限评估、窗口命中区域及纯滚轮/触控板过滤判定逻辑。

use serde::{Deserialize, Serialize};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

pub(crate) const SCROLL_MAY_BEGIN: i64 = 128;
pub(crate) const SCROLL_ENDED: i64 = 4;
pub(crate) const SCROLL_CANCELLED: i64 = 8;
pub(crate) const TRACKPAD_SCROLL_THRESHOLD: i64 = 18;
pub(crate) const TRACKPAD_SCROLL_COOLDOWN: Duration = Duration::from_millis(220);
pub(crate) const MOUSE_SCROLL_COOLDOWN: Duration = Duration::from_millis(90);
pub(crate) const SCROLL_IDLE_RESET: Duration = Duration::from_millis(220);
pub(crate) const CURSOR_JITTER_THRESHOLD: f64 = 2.0;

pub(crate) const NO_CURSOR: CursorPos = CursorPos {
    x: -10000.0,
    y: -10000.0,
};

#[derive(Debug, Clone, PartialEq, Serialize)]
pub(crate) struct PulseEvent {
    pub id: u64,
    pub code: String,
    #[serde(rename = "atMs")]
    pub at_ms: u64,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Permissions {
    pub input_monitoring: bool,
    pub accessibility: bool,
    pub supported: bool,
    pub listener_running: bool,
    pub message: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub(crate) struct CursorPos {
    pub x: f64,
    pub y: f64,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) enum PointingDevice {
    Mouse,
    Trackpad,
}

/// 输入能力枚举：区分通用能力与平台扩展能力，供上层按能力降级而非判断 OS。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) enum InputCapability {
    // 通用能力
    KeyboardActivity,
    PointerActivity,
    ScrollActivity,
    DeviceDiscovery,
    // 扩展能力
    TrackpadGesture,
    SecureInputDetection,
    InputMonitoringPermission,
    AccessibilityPermission,
}

/// 单项输入能力当前可用状态。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) enum CapabilityState {
    Available,
    Unsupported,
    PermissionRequired,
    Unavailable,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct InputFrame {
    pub seq: u64,
    pub keys: Vec<String>,
    pub buttons: Vec<String>,
    pub cursor: CursorPos,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pointing_device: Option<PointingDevice>,
    pub pulses: Vec<PulseEvent>,
    pub privacy: bool,
    pub system_privacy: bool,
    pub typing_active: bool,
    pub paused: bool,
    pub permissions: Permissions,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PanelStatus {
    pub permissions: Permissions,
    pub privacy: bool,
    pub system_privacy: bool,
    pub paused: bool,
    pub typing_active: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct HitRegion {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub kind: String, // "ellipse" | "rect"
    #[serde(default)]
    pub recovery: bool,
}

pub(crate) fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// 纯规则：评估输入监听权限状态与用户引导文案
pub(crate) fn evaluate_permissions(
    enabled: bool,
    input_mon: bool,
    ax_trusted: bool,
    running: bool,
    paused: bool,
    tap_failed: bool,
) -> Permissions {
    let allowed = input_mon || ax_trusted;
    let message = match (enabled, allowed, paused, running, tap_failed) {
        (false, ..) => "全局输入同步已关闭",
        (true, false, ..) => "全局输入同步已开启但未取得权限：若覆盖安装前已授权，请先在「输入监控」中取消勾选或移除旧项后重新添加并重启",
        (true, true, true, ..) => "已暂停 · 休息中",
        (true, true, false, false, true) => {
            "监听未启动：请在「输入监控」中取消勾选或移除旧项后重新勾选 REA Clack Pet 并重启应用"
        }
        (true, true, false, false, false) => "正在连接输入监听",
        (true, true, false, true, _) => "",
    };
    Permissions {
        input_monitoring: input_mon,
        accessibility: ax_trusted,
        supported: true,
        listener_running: running,
        message: message.into(),
    }
}

/// 纯规则：滚轮与触控板连续滚动/惯性过滤状态机
#[derive(Debug, Default)]
pub(crate) struct ScrollTracker {
    accum_x: i64,
    accum_y: i64,
    last_scroll_event: Option<Instant>,
    last_scroll_pulse: Option<Instant>,
}

impl ScrollTracker {
    pub fn reset(&mut self) {
        self.accum_x = 0;
        self.accum_y = 0;
        self.last_scroll_event = None;
        self.last_scroll_pulse = None;
    }

    pub fn record_scroll(
        &mut self,
        delta_y: i64,
        delta_x: i64,
        continuous: bool,
        phase: i64,
        momentum: i64,
        now: Instant,
    ) -> Option<&'static str> {
        if continuous {
            // 丢弃松手后的系统惯性滚动事件
            if momentum != 0 {
                return None;
            }
            if phase == SCROLL_MAY_BEGIN
                || phase == SCROLL_ENDED
                || phase == SCROLL_CANCELLED
                || self
                    .last_scroll_event
                    .is_some_and(|prev| now.duration_since(prev) > SCROLL_IDLE_RESET)
            {
                self.accum_x = 0;
                self.accum_y = 0;
            }
            if phase == SCROLL_ENDED || phase == SCROLL_CANCELLED {
                return None;
            }

            if self
                .last_scroll_pulse
                .is_some_and(|prev| now.duration_since(prev) < TRACKPAD_SCROLL_COOLDOWN)
            {
                self.last_scroll_event = Some(now);
                return None;
            }

            // 反向滑动时立即清零旧累计，避免拖拽方向切换迟滞
            if (self.accum_y > 0 && delta_y < 0) || (self.accum_y < 0 && delta_y > 0) {
                self.accum_y = 0;
            }
            if (self.accum_x > 0 && delta_x < 0) || (self.accum_x < 0 && delta_x > 0) {
                self.accum_x = 0;
            }

            self.accum_y += delta_y;
            self.accum_x += delta_x;
            self.last_scroll_event = Some(now);

            let abs_y = self.accum_y.abs();
            let abs_x = self.accum_x.abs();
            if abs_y.max(abs_x) < TRACKPAD_SCROLL_THRESHOLD {
                return None;
            }

            // 轴向主次判定，抑制斜向手势抖动
            let code = if abs_y * 2 >= abs_x * 3 || abs_y >= abs_x {
                if self.accum_y > 0 {
                    "WheelUp"
                } else {
                    "WheelDown"
                }
            } else if self.accum_x > 0 {
                "WheelLeft"
            } else {
                "WheelRight"
            };

            self.accum_x = 0;
            self.accum_y = 0;
            self.last_scroll_pulse = Some(now);
            Some(code)
        } else {
            if self
                .last_scroll_pulse
                .is_some_and(|prev| now.duration_since(prev) < MOUSE_SCROLL_COOLDOWN)
            {
                return None;
            }
            let code = match (delta_y, delta_x) {
                (y, _) if y > 0 => "WheelUp",
                (y, _) if y < 0 => "WheelDown",
                (_, x) if x > 0 => "WheelLeft",
                (_, x) if x < 0 => "WheelRight",
                _ => return None,
            };
            self.last_scroll_pulse = Some(now);
            Some(code)
        }
    }
}

/// 纯规则：触控板微颤防抖（无按键/脉冲时忽略 < 2.0px 的静止微抖）
pub(crate) fn stabilize_trackpad_cursor(
    pointing_device: PointingDevice,
    has_activity: bool,
    next_cursor: CursorPos,
    last_emitted_cursor: Option<CursorPos>,
) -> CursorPos {
    if pointing_device == PointingDevice::Trackpad && !has_activity {
        if let Some(prev) = last_emitted_cursor {
            if (next_cursor.x - prev.x).hypot(next_cursor.y - prev.y) < CURSOR_JITTER_THRESHOLD {
                return prev;
            }
        }
    }
    next_cursor
}

/// 纯规则：命中区域几何判定
pub(crate) fn hit_test(r: &HitRegion, x: f64, y: f64) -> bool {
    let cx = r.x + r.width / 2.0;
    let cy = r.y + r.height / 2.0;
    let dx = (x - cx) / (r.width / 2.0);
    let dy = (y - cy) / (r.height / 2.0);
    match r.kind.as_str() {
        "ellipse" => dx * dx + dy * dy <= 1.0,
        _ => dx.abs() <= 1.0 && dy.abs() <= 1.0,
    }
}

/// 纯规则：判断光标在当前穿透模式下是否命中可交互区域
pub(crate) fn is_interactive_at(
    regions: &[HitRegion],
    cursor: CursorPos,
    click_through: bool,
) -> bool {
    if click_through {
        regions
            .iter()
            .any(|r| r.recovery && hit_test(r, cursor.x, cursor.y))
    } else {
        regions.iter().any(|r| hit_test(r, cursor.x, cursor.y))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trackpad_filters_momentum_and_throttles_bursts() {
        let mut tracker = ScrollTracker::default();
        let mut pulses = Vec::new();
        let t0 = Instant::now();

        // 惯性滚动事件必须被完全过滤
        if let Some(code) = tracker.record_scroll(-25, 0, true, 0, 2, t0) {
            pulses.push(code);
        }
        assert!(pulses.is_empty());

        // 连续细粒度触控板滚动累计未达阈值不触发，达阈值后在冷却时间内仅触发 1 次
        for i in 0..15 {
            if let Some(code) =
                tracker.record_scroll(-4, 0, true, 2, 0, t0 + Duration::from_millis(i * 12))
            {
                pulses.push(code);
            }
        }
        assert_eq!(pulses, vec!["WheelDown"]);

        // 冷却期过后再累计足够距离可触发第 2 次
        for i in 0..8 {
            if let Some(code) =
                tracker.record_scroll(5, 0, true, 2, 0, t0 + Duration::from_millis(260 + i * 12))
            {
                pulses.push(code);
            }
        }
        assert_eq!(pulses, vec!["WheelDown", "WheelUp"]);
    }

    #[test]
    fn discrete_mouse_wheel_triggers_within_mouse_cooldown() {
        let mut tracker = ScrollTracker::default();
        let mut pulses = Vec::new();
        let t0 = Instant::now();

        if let Some(code) = tracker.record_scroll(-3, 0, false, 0, 0, t0) {
            pulses.push(code);
        }
        if let Some(code) =
            tracker.record_scroll(-3, 0, false, 0, 0, t0 + Duration::from_millis(20))
        {
            pulses.push(code);
        }
        assert_eq!(pulses, vec!["WheelDown"]);

        if let Some(code) =
            tracker.record_scroll(3, 0, false, 0, 0, t0 + Duration::from_millis(120))
        {
            pulses.push(code);
        }
        assert_eq!(pulses, vec!["WheelDown", "WheelUp"]);
    }
}
