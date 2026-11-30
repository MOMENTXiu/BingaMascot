//! 文件系统设置存储适配器：原子写盘与损坏文件备份自愈。

use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager};

use crate::domain::error::AppError;
use crate::domain::settings::Settings;
use crate::providers::SettingsStore;

pub(crate) struct FsSettingsStore {
    app: AppHandle,
}

impl FsSettingsStore {
    pub fn new(app: AppHandle) -> Self {
        Self { app }
    }

    fn settings_path(&self) -> Option<PathBuf> {
        self.app
            .path()
            .app_config_dir()
            .ok()
            .map(|d| d.join("settings.json"))
    }
}

impl SettingsStore for FsSettingsStore {
    fn load(&self) -> Settings {
        let Some(path) = self.settings_path() else {
            return Settings::default();
        };
        load_from_path(&path)
    }

    fn save(&self, settings: &Settings) -> Result<(), AppError> {
        let Some(path) = self.settings_path() else {
            return Err(AppError::Persistence("无法解析配置目录".into()));
        };
        save_to_path(&path, settings)
    }
}

pub(crate) fn load_from_path(path: &Path) -> Settings {
    match std::fs::read_to_string(path) {
        Ok(text) => match serde_json::from_str::<Settings>(&text) {
            Ok(s) => Settings::sanitize(s),
            Err(e) => {
                log::error!("settings.json 解析失败({e}),回落默认值");
                let backup = path.with_extension("json.corrupt");
                let _ = std::fs::rename(path, backup);
                Settings::default()
            }
        },
        Err(_) => Settings::default(), // 首次运行
    }
}

pub(crate) fn save_to_path(path: &Path, settings: &Settings) -> Result<(), AppError> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| AppError::Persistence(e.to_string()))?;
    }
    let json =
        serde_json::to_string_pretty(settings).map_err(|e| AppError::Persistence(e.to_string()))?;
    let tmp = path.with_extension("json.tmp");
    std::fs::write(&tmp, json).map_err(|e| AppError::Persistence(e.to_string()))?;
    // Windows 上 rename 覆盖已存在文件:先移除旧文件
    if path.exists() {
        std::fs::remove_file(path).map_err(|e| AppError::Persistence(e.to_string()))?;
    }
    std::fs::rename(&tmp, path).map_err(|e| AppError::Persistence(e.to_string()))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn load_recovers_from_corrupt_json_with_backup() {
        let dir =
            std::env::temp_dir().join(format!("rea_clack_pet_store_test_{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("settings.json");

        std::fs::write(&path, "{not valid json").unwrap();
        let loaded = load_from_path(&path);
        assert_eq!(loaded, Settings::default());
        assert!(path.with_extension("json.corrupt").exists());
        assert!(!path.exists());

        let custom = Settings {
            paused: true,
            scale: 1.25,
            ..Settings::default()
        };
        save_to_path(&path, &custom).unwrap();
        let reloaded = load_from_path(&path);
        assert!(reloaded.paused);
        assert!((reloaded.scale - 1.25).abs() < 1e-9);

        let _ = std::fs::remove_dir_all(&dir);
    }
}
