//! 设置模型与合并校验 —— 字段与前端 src/types/protocol.ts 一一对应。

use serde::{Deserialize, Serialize};

pub(crate) const APP_VERSION: &str = env!("CARGO_PKG_VERSION");
pub(crate) const SETTINGS_SCHEMA_VERSION: i32 = 1;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(default, rename_all = "camelCase")]
pub(crate) struct Settings {
    /// 持久化 schema 版本(迁移用);不在前端协议中暴露
    #[serde(rename = "schemaVersion")]
    pub schema_version: i32,
    pub keyboard_sound: bool,
    pub mouse_sound: bool,
    pub keyboard_tone: String, // "mx-clear" | "mx-blue"
    pub mouse_tone: String,    // "crisp" | "g502"
    pub keyboard_volume: i32,  // 0..=100
    pub mouse_volume: i32,     // 0..=100
    pub breed: String,         // "bingo" | "black" | "siamese" | "huangzongzi"
    pub handover_animation: bool,
    pub duel_voice: bool,
    pub scale: f64, // 0.65..=1.40
    pub show_key_labels: bool,
    pub show_key_bubbles: bool,
    pub privacy_mode: bool,
    pub paused: bool,
    pub click_through: bool,
    pub always_on_top: bool,
    pub reduced_motion: bool,
    pub animation_enabled: bool,
    pub idle_sleep_enabled: bool,
    pub input_sync_enabled: bool, // 全局输入同步授权,默认 false
}

/// 仅供 IPC 线路传输的带单调版本号设置载荷；磁盘 `settings.json` 仍保持纯净 `Settings` 结构。
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct VersionedSettings {
    #[serde(flatten)]
    pub settings: Settings,
    #[serde(default)]
    pub revision: u64,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            schema_version: SETTINGS_SCHEMA_VERSION,
            keyboard_sound: false,
            mouse_sound: false,
            keyboard_tone: "mx-clear".into(),
            mouse_tone: "crisp".into(),
            keyboard_volume: 50,
            mouse_volume: 50,
            breed: "bingo".into(),
            handover_animation: true,
            duel_voice: true,
            scale: 1.0,
            show_key_labels: false,
            show_key_bubbles: true,
            privacy_mode: false,
            paused: false,
            click_through: false,
            always_on_top: true,
            reduced_motion: false,
            animation_enabled: true,
            idle_sleep_enabled: true,
            input_sync_enabled: false,
        }
    }
}

impl Settings {
    /// 用 JSON 补丁合并:未知字段忽略、类型不符逐字段回落现值、数值越界钳制。
    /// 返回新对象;`changed` 指示是否有字段实际变化。
    pub fn merged_with(&self, patch: &serde_json::Value) -> (Settings, bool) {
        merge_patch(self, patch)
    }

    /// 数值范围钳制与枚举回落
    pub fn sanitize(s: Settings) -> Settings {
        sanitize(s)
    }
}

/// 纯函数：逐字段校验并合并 JSON 补丁，再执行范围钳制与枚举回落；单个坏字段不会连累同补丁内的合法字段。
pub(crate) fn merge_patch(current: &Settings, patch: &serde_json::Value) -> (Settings, bool) {
    let mut out = current.clone();
    let Some(pat) = patch.as_object() else {
        return (out, false);
    };
    let Ok(serde_json::Value::Object(mut cur)) = serde_json::to_value(current) else {
        return (out, false);
    };

    for (k, v) in pat {
        if !cur.contains_key(k) {
            continue;
        }
        // 音量字段与前端一致：拒绝小数（如 50.5），但对超出 i32 的大整数（如 5000000000）按 i64/u64 钳制到 0..=100
        if k == "keyboardVolume" || k == "mouseVolume" {
            if let Some(n) = v.as_i64() {
                cur.insert(k.clone(), serde_json::json!(n.clamp(0, 100)));
            } else if let Some(u) = v.as_u64() {
                cur.insert(k.clone(), serde_json::json!(u.min(100)));
            }
            continue;
        }
        let mut probe = cur.clone();
        probe.insert(k.clone(), v.clone());
        if serde_json::from_value::<Settings>(serde_json::Value::Object(probe)).is_ok() {
            cur.insert(k.clone(), v.clone());
        }
    }

    let mut changed = false;
    if let Ok(parsed) = serde_json::from_value::<Settings>(serde_json::Value::Object(cur)) {
        let sanitized = sanitize(parsed);
        changed = sanitized != *current;
        out = sanitized;
    }
    (out, changed)
}

/// 纯函数：数值范围钳制与枚举回落
pub(crate) fn sanitize(mut s: Settings) -> Settings {
    s.keyboard_volume = s.keyboard_volume.clamp(0, 100);
    s.mouse_volume = s.mouse_volume.clamp(0, 100);
    if !s.scale.is_finite() {
        s.scale = 1.0;
    }
    s.scale = s.scale.clamp(0.65, 1.40);
    if !matches!(s.keyboard_tone.as_str(), "mx-clear" | "mx-blue") {
        s.keyboard_tone = "mx-clear".into();
    }
    if !matches!(s.mouse_tone.as_str(), "crisp" | "g502") {
        s.mouse_tone = "crisp".into();
    }
    if !matches!(
        s.breed.as_str(),
        "bingo" | "black" | "siamese" | "huangzongzi"
    ) {
        s.breed = "bingo".into();
    }
    s.schema_version = SETTINGS_SCHEMA_VERSION;
    s
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_matches_frontend_contract() {
        let s = Settings::default();
        assert!(!s.input_sync_enabled, "全局输入同步必须默认关闭");
        assert_eq!(s.scale, 1.0);
        assert!(s.always_on_top);
    }

    #[test]
    fn merge_clamps_and_drops_unknown() {
        let base = Settings::default();
        let patch = serde_json::json!({
            "scale": 9.9,           // 越界 → 钳制到 1.4
            "keyboardVolume": -5,   // 越界 → 钳制到 0
            "breed": "pig",         // 非法枚举 → 回落
            "unknownField": 1,      // 未知 → 忽略
            "paused": true          // 合法
        });
        let (merged, changed) = base.merged_with(&patch);
        assert!(changed);
        assert!((merged.scale - 1.4).abs() < 1e-9);
        assert_eq!(merged.keyboard_volume, 0);
        assert_eq!(merged.breed, "bingo");
        assert!(merged.paused);
    }

    #[test]
    fn merge_bad_types_falls_back() {
        let base = Settings::default();
        let patch = serde_json::json!({ "scale": "big", "paused": "yes" });
        let (merged, changed) = base.merged_with(&patch);
        assert!(!changed);
        assert_eq!(merged.scale, 1.0);
        assert!(!merged.paused);
    }

    #[test]
    fn merge_bad_field_does_not_reject_valid_siblings() {
        let base = Settings::default();
        let patch = serde_json::json!({
            "paused": true,
            "keyboardVolume": 50.5,
            "breed": "black"
        });
        let (merged, changed) = base.merged_with(&patch);
        assert!(changed);
        assert!(merged.paused);
        assert_eq!(merged.breed, "black");
        assert_eq!(merged.keyboard_volume, 50);

        // 超出 i32 范围的合法大整数必须按 0..=100 钳制而非回落
        let huge = serde_json::json!({
            "keyboardVolume": 5_000_000_000_i64,
            "mouseVolume": -9_000_000_000_i64
        });
        let (clamped, clamped_changed) = base.merged_with(&huge);
        assert!(clamped_changed);
        assert_eq!(clamped.keyboard_volume, 100);
        assert_eq!(clamped.mouse_volume, 0);
    }
}
