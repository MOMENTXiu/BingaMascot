//! 设置模型与合并校验 —— 字段与前端 src/types/protocol.ts 一一对应。
//! M1:进程内默认值 + 补丁合并;磁盘持久化在 M4 接入(settings.rs::persist)。

use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::Manager;

pub const APP_VERSION: &str = env!("CARGO_PKG_VERSION");
pub const SETTINGS_SCHEMA_VERSION: i32 = 1;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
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
    // 重建版新增字段
    pub animation_enabled: bool,
    pub idle_sleep_enabled: bool,
    pub input_sync_enabled: bool, // 全局输入同步授权,默认 false(M3)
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
    /// 用 JSON 补丁合并:未知字段忽略、类型不符回落现值、数值越界钳制。
    /// 返回新对象;`changed` 指示是否有字段实际变化。
    pub fn merged_with(&self, patch: &serde_json::Value) -> (Settings, bool) {
        let mut out = self.clone();
        let mut changed = false;
        if !patch.is_object() {
            return (out, false);
        }
        // 借助 serde 往返做类型校验:先合并到临时 Value 再解析,失败的键整体保留现值
        let mut current = serde_json::to_value(self).unwrap_or(serde_json::Value::Null);
        if let (Some(cur), Some(pat)) = (current.as_object_mut(), patch.as_object()) {
            for (k, v) in pat {
                if cur.contains_key(k) {
                    cur.insert(k.clone(), v.clone());
                }
            }
            if let Ok(parsed) = serde_json::from_value::<Settings>(current.clone()) {
                changed = parsed != *self;
                out = Self::sanitize(parsed);
            }
        }
        (out, changed)
    }

    /// 数值范围钳制与枚举回落
    pub fn sanitize(mut s: Settings) -> Settings {
        s.keyboard_volume = s.keyboard_volume.clamp(0, 100);
        s.mouse_volume = s.mouse_volume.clamp(0, 100);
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
        s.schema_version = SETTINGS_SCHEMA_VERSION; // 迁移点:旧版本写入时升级
        s
    }
}

// ---------------- 持久化(app_config_dir/settings.json) ----------------

/// 配置文件路径;<config_dir>/settings.json
pub fn settings_path(app: &tauri::AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|d| d.join("settings.json"))
}

/// 读取:文件缺失 → 默认;JSON 损坏 → 备份损坏文件后回落默认(损坏恢复)
pub fn load(app: &tauri::AppHandle) -> Settings {
    let Some(path) = settings_path(app) else {
        return Settings::default();
    };
    match std::fs::read_to_string(&path) {
        Ok(text) => match serde_json::from_str::<Settings>(&text) {
            Ok(s) => Settings::sanitize(s),
            Err(e) => {
                log::error!("settings.json 解析失败({e}),回落默认值");
                let backup = path.with_extension("json.corrupt");
                let _ = std::fs::rename(&path, backup);
                Settings::default()
            }
        },
        Err(_) => Settings::default(), // 首次运行
    }
}

/// 原子化写入:写临时文件 → rename 覆盖
pub fn persist(app: &tauri::AppHandle, s: &Settings) -> Result<(), String> {
    let Some(path) = settings_path(app) else {
        return Err("无法解析配置目录".into());
    };
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string_pretty(s).map_err(|e| e.to_string())?;
    let tmp = path.with_extension("json.tmp");
    std::fs::write(&tmp, json).map_err(|e| e.to_string())?;
    // Windows 上 rename 覆盖已存在文件:先移除旧文件
    if path.exists() {
        std::fs::remove_file(&path).map_err(|e| e.to_string())?;
    }
    std::fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    Ok(())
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
}
