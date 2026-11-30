use serde::Serialize;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Clone, PartialEq, Serialize)]
pub struct PulseEvent {
    pub(crate) id: u64,
    pub(crate) code: String,
    #[serde(rename = "atMs")]
    pub(crate) at_ms: u64,
}

#[derive(Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Permissions {
    pub input_monitoring: bool,
    pub accessibility: bool,
    pub supported: bool,
    pub listener_running: bool,
    pub message: String,
}

#[derive(Clone, Copy, PartialEq, Serialize)]
pub struct CursorPos {
    pub x: f64,
    pub y: f64,
}

#[cfg(target_os = "macos")]
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum PointingDevice {
    Mouse,
    Trackpad,
}

#[derive(Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InputFrame {
    pub seq: u64,
    pub keys: Vec<String>,
    pub buttons: Vec<String>,
    pub cursor: CursorPos,
    #[cfg(target_os = "macos")]
    pub pointing_device: PointingDevice,
    pub pulses: Vec<PulseEvent>,
    pub privacy: bool,
    pub system_privacy: bool,
    pub typing_active: bool,
    pub paused: bool,
    pub permissions: Permissions,
}

pub(crate) fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}
