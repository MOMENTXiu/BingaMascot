//! 设置业务编排管线：统一 Tauri 命令与托盘菜单两条更新路径。

use std::sync::{Arc, Mutex};

use crate::application::abilities::settings::{
    build_breed_patch, build_toggle_patch, merge_and_validate_settings,
    should_request_input_permission,
};
use crate::application::abilities::tray::{compute_tray_state, parse_tray_status};
use crate::domain::error::AppError;
use crate::domain::input::{CapabilityState, InputCapability, InputFrame};
use crate::domain::settings::{Settings, APP_VERSION};
use crate::domain::tray::TrayIconState;
use crate::providers::{
    InputPermissionGateway, SettingsNotifier, SettingsStore, TrayGateway, WindowController,
};

#[derive(Debug, Clone, PartialEq)]
pub(crate) struct AppStateSnapshot {
    pub settings: Settings,
    pub input: InputFrame,
    pub version: String,
}

pub(crate) struct SettingsPipeline {
    settings_state: Arc<Mutex<Settings>>,
    store: Arc<dyn SettingsStore>,
    notifier: Arc<dyn SettingsNotifier>,
    window: Arc<dyn WindowController>,
    tray: Arc<dyn TrayGateway>,
    input_gateway: Arc<dyn InputPermissionGateway>,
}

impl SettingsPipeline {
    pub fn new(
        settings_state: Arc<Mutex<Settings>>,
        store: Arc<dyn SettingsStore>,
        notifier: Arc<dyn SettingsNotifier>,
        window: Arc<dyn WindowController>,
        tray: Arc<dyn TrayGateway>,
        input_gateway: Arc<dyn InputPermissionGateway>,
    ) -> Self {
        Self {
            settings_state,
            store,
            notifier,
            window,
            tray,
            input_gateway,
        }
    }

    pub fn current_settings(&self) -> Settings {
        self.settings_state.lock().unwrap().clone()
    }

    pub fn get_snapshot(&self) -> AppStateSnapshot {
        AppStateSnapshot {
            settings: self.current_settings(),
            input: self.input_gateway.snapshot_frame(),
            version: APP_VERSION.into(),
        }
    }

    /// 应用启动时将已加载设置同步到窗口、托盘与前端。
    pub fn apply_startup_settings(&self, settings: &Settings) {
        self.window.apply_settings(settings);
        self.sync_tray_for_settings(settings);
        let _ = self.notifier.emit_settings(settings);
    }

    /// 统一设置更新管线：合并校验 → 持久化 → 更新内存态 → 广播 → 同步窗口/托盘 → 按能力查询按需请求权限。
    pub fn update_settings(&self, patch: &serde_json::Value) -> Result<Settings, AppError> {
        self.update_settings_with_status(patch)
            .map(|(merged, _)| merged)
    }

    fn update_settings_with_status(
        &self,
        patch: &serde_json::Value,
    ) -> Result<(Settings, bool), AppError> {
        let (merged, changed, request_input_monitoring) = {
            let mut guard = self.settings_state.lock().unwrap();
            let (merged, changed) = merge_and_validate_settings(&guard, patch);
            if !changed {
                return Ok((merged, false));
            }
            if let Err(err) = self.store.save(&merged) {
                log::error!("settings.json 写入失败: {err}");
                return Err(AppError::Persistence(format!("设置写入磁盘失败: {err}")));
            }
            let request_perm = should_request_input_permission(&guard, &merged);
            *guard = merged.clone();
            (merged, changed, request_perm)
        };

        if changed {
            if let Err(err) = self.notifier.emit_settings(&merged) {
                log::error!("pet-settings 广播失败: {err}");
                return Err(AppError::Notification(format!(
                    "设置已保存但广播失败: {err}"
                )));
            }
            self.window.apply_settings(&merged);
            self.sync_tray_for_settings(&merged);
            if request_input_monitoring {
                match self
                    .input_gateway
                    .capability_state(InputCapability::InputMonitoringPermission)
                {
                    CapabilityState::PermissionRequired | CapabilityState::Available => {
                        self.input_gateway.request_input_monitoring();
                    }
                    CapabilityState::Unsupported | CapabilityState::Unavailable => {}
                }
            }
        }
        Ok((merged, true))
    }

    /// 托盘切换布尔设置项：复用统一更新管线，并在失败时恢复菜单勾选态。
    pub fn toggle_setting(&self, key: &str) -> Result<Settings, AppError> {
        let current = self.current_settings();
        let Some(patch) = build_toggle_patch(&current, key) else {
            return Ok(current);
        };
        let res = self.update_settings(&patch);
        if res.is_err() {
            self.tray.sync_menu_checks(&current);
        }
        res
    }

    /// 托盘切换桌宠角色：复用统一更新管线，并在未变更或失败时仍确保单选菜单勾选态正确。
    pub fn select_breed(&self, breed: &str) -> Result<Settings, AppError> {
        let patch = build_breed_patch(breed);
        match self.update_settings_with_status(&patch) {
            Ok((updated, true)) => Ok(updated),
            Ok((updated, false)) => {
                self.tray.sync_menu_checks(&updated);
                Ok(updated)
            }
            Err(err) => {
                self.tray.sync_menu_checks(&self.current_settings());
                Err(err)
            }
        }
    }

    /// 按状态名切换托盘图标。
    pub fn set_tray_status(&self, status: &str) -> Result<(), AppError> {
        let state = parse_tray_status(status)?;
        if state == TrayIconState::Template {
            self.tray.set_mono_mode(true);
            self.tray.sync_menu_checks(&self.current_settings());
        }
        self.tray.apply_icon(state)
    }

    /// 切换单色模板托盘图标模式并刷新。
    pub fn toggle_tray_mono(&self) {
        let next = !self.tray.is_mono_mode();
        self.tray.set_mono_mode(next);
        let current = self.current_settings();
        self.sync_tray_for_settings(&current);
    }

    pub fn sync_tray_for_settings(&self, settings: &Settings) {
        self.tray.sync_menu_checks(settings);
        let state = compute_tray_state(
            settings,
            self.tray.is_listener_running(),
            self.tray.is_mono_mode(),
        );
        if let Err(err) = self.tray.apply_icon(state) {
            log::warn!("更新托盘图标失败: {err}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::input::{CursorPos, HitRegion, PanelStatus, Permissions, NO_CURSOR};
    use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};

    struct MockStore {
        fail_save: AtomicBool,
        saved: Mutex<Vec<Settings>>,
    }

    impl MockStore {
        fn new(fail_save: bool) -> Self {
            Self {
                fail_save: AtomicBool::new(fail_save),
                saved: Mutex::new(Vec::new()),
            }
        }
    }

    impl SettingsStore for MockStore {
        fn load(&self) -> Settings {
            Settings::default()
        }

        fn save(&self, settings: &Settings) -> Result<(), AppError> {
            if self.fail_save.load(Ordering::Relaxed) {
                return Err(AppError::Persistence("disk full".into()));
            }
            self.saved.lock().unwrap().push(settings.clone());
            Ok(())
        }
    }

    #[derive(Default)]
    struct MockNotifier {
        fail_emit: AtomicBool,
        emitted_settings: Mutex<Vec<Settings>>,
    }

    impl SettingsNotifier for MockNotifier {
        fn emit_settings(&self, settings: &Settings) -> Result<(), AppError> {
            if self.fail_emit.load(Ordering::Relaxed) {
                return Err(AppError::Notification("ipc closed".into()));
            }
            self.emitted_settings.lock().unwrap().push(settings.clone());
            Ok(())
        }

        fn emit_panel_status(&self, _status: &PanelStatus) -> Result<(), AppError> {
            Ok(())
        }
    }

    #[derive(Default)]
    struct MockWindow {
        applied: Mutex<Vec<Settings>>,
    }

    impl WindowController for MockWindow {
        fn apply_settings(&self, settings: &Settings) {
            self.applied.lock().unwrap().push(settings.clone());
        }
        fn is_main_visible(&self) -> Result<bool, AppError> {
            Ok(true)
        }
        fn toggle_main_visibility(&self) -> Result<(), AppError> {
            Ok(())
        }
        fn open_settings(&self) -> Result<bool, AppError> {
            Ok(true)
        }
        fn begin_drag(&self) -> Result<(), AppError> {
            Ok(())
        }
        fn reset_position(&self) -> Result<(), AppError> {
            Ok(())
        }
        fn reset_window_bounds(&self, _width: f64, _height: f64) -> Result<(), AppError> {
            Ok(())
        }
        fn set_hit_regions(&self, _regions: Vec<HitRegion>) {}
    }

    struct MockTray {
        icons: Mutex<Vec<TrayIconState>>,
        synced_checks: Mutex<Vec<Settings>>,
        mono: AtomicBool,
        running: AtomicBool,
    }

    impl Default for MockTray {
        fn default() -> Self {
            Self {
                icons: Mutex::new(Vec::new()),
                synced_checks: Mutex::new(Vec::new()),
                mono: AtomicBool::new(false),
                running: AtomicBool::new(true),
            }
        }
    }

    impl TrayGateway for MockTray {
        fn sync_menu_checks(&self, settings: &Settings) {
            self.synced_checks.lock().unwrap().push(settings.clone());
        }
        fn apply_icon(&self, state: TrayIconState) -> Result<(), AppError> {
            self.icons.lock().unwrap().push(state);
            Ok(())
        }
        fn set_tooltip(&self, _tooltip: &str) {}
        fn set_mono_mode(&self, enabled: bool) {
            self.mono.store(enabled, Ordering::Relaxed);
        }
        fn is_mono_mode(&self) -> bool {
            self.mono.load(Ordering::Relaxed)
        }
        fn set_listener_running(&self, running: bool) {
            self.running.store(running, Ordering::Relaxed);
        }
        fn is_listener_running(&self) -> bool {
            self.running.load(Ordering::Relaxed)
        }
    }

    struct MockInputGateway {
        perm_cap: CapabilityState,
        requests: AtomicUsize,
    }

    impl MockInputGateway {
        fn new(perm_cap: CapabilityState) -> Self {
            Self {
                perm_cap,
                requests: AtomicUsize::new(0),
            }
        }
    }

    impl InputPermissionGateway for MockInputGateway {
        fn capability_state(&self, cap: InputCapability) -> CapabilityState {
            match cap {
                InputCapability::InputMonitoringPermission => self.perm_cap,
                _ => CapabilityState::Available,
            }
        }

        fn snapshot_frame(&self) -> InputFrame {
            InputFrame {
                seq: 0,
                keys: vec![],
                buttons: vec![],
                cursor: NO_CURSOR,
                pointing_device: None,
                pulses: vec![],
                privacy: false,
                system_privacy: false,
                typing_active: false,
                paused: false,
                permissions: Permissions {
                    input_monitoring: false,
                    accessibility: false,
                    supported: true,
                    listener_running: false,
                    message: String::new(),
                },
            }
        }

        fn request_input_monitoring(&self) {
            self.requests.fetch_add(1, Ordering::Relaxed);
        }

        fn open_privacy_settings(&self) -> Result<(), AppError> {
            Ok(())
        }
    }

    fn build_pipeline(
        fail_save: bool,
        perm_cap: CapabilityState,
    ) -> (
        SettingsPipeline,
        Arc<MockStore>,
        Arc<MockNotifier>,
        Arc<MockWindow>,
        Arc<MockTray>,
        Arc<MockInputGateway>,
    ) {
        let store = Arc::new(MockStore::new(fail_save));
        let notifier = Arc::new(MockNotifier::default());
        let window = Arc::new(MockWindow::default());
        let tray = Arc::new(MockTray::default());
        let input = Arc::new(MockInputGateway::new(perm_cap));
        let state = Arc::new(Mutex::new(Settings::default()));
        let pipeline = SettingsPipeline::new(
            state,
            store.clone(),
            notifier.clone(),
            window.clone(),
            tray.clone(),
            input.clone(),
        );
        (pipeline, store, notifier, window, tray, input)
    }

    #[test]
    fn update_settings_persists_broadcasts_and_syncs_tray() {
        let (pipeline, store, notifier, window, tray, _input) =
            build_pipeline(false, CapabilityState::PermissionRequired);
        let updated = pipeline
            .update_settings(&serde_json::json!({ "paused": true, "scale": 1.2 }))
            .expect("update should succeed");

        assert!(updated.paused);
        assert!((updated.scale - 1.2).abs() < 1e-9);
        assert_eq!(store.saved.lock().unwrap().len(), 1);
        assert_eq!(notifier.emitted_settings.lock().unwrap().len(), 1);
        assert_eq!(window.applied.lock().unwrap().len(), 1);
        assert_eq!(
            tray.icons.lock().unwrap().as_slice(),
            &[TrayIconState::Sleep]
        );
        assert_eq!(
            pipeline.get_snapshot().input.cursor,
            CursorPos {
                x: -10000.0,
                y: -10000.0
            }
        );
    }

    #[test]
    fn update_settings_persistence_failure_preserves_state_and_skips_side_effects() {
        let (pipeline, store, notifier, window, tray, input) =
            build_pipeline(true, CapabilityState::PermissionRequired);
        let err = pipeline
            .update_settings(&serde_json::json!({ "paused": true, "inputSyncEnabled": true }))
            .expect_err("persistence failure must return Err");

        assert!(matches!(err, AppError::Persistence(_)));
        assert!(!pipeline.current_settings().paused);
        assert!(!pipeline.current_settings().input_sync_enabled);
        assert!(store.saved.lock().unwrap().is_empty());
        assert!(notifier.emitted_settings.lock().unwrap().is_empty());
        assert!(window.applied.lock().unwrap().is_empty());
        assert!(tray.icons.lock().unwrap().is_empty());
        assert_eq!(input.requests.load(Ordering::Relaxed), 0);
    }

    #[test]
    fn update_settings_notification_failure_returns_error() {
        let (pipeline, store, notifier, _window, _tray, _input) =
            build_pipeline(false, CapabilityState::Available);
        notifier.fail_emit.store(true, Ordering::Relaxed);

        let err = pipeline
            .update_settings(&serde_json::json!({ "paused": true }))
            .expect_err("emit failure must return Notification error");
        assert!(matches!(err, AppError::Notification(_)));
        assert_eq!(store.saved.lock().unwrap().len(), 1);
    }

    #[test]
    fn toggle_and_select_breed_share_unified_pipeline() {
        let (pipeline, store, _notifier, _window, tray, input) =
            build_pipeline(false, CapabilityState::PermissionRequired);

        let toggled = pipeline
            .toggle_setting("inputSyncEnabled")
            .expect("toggle inputSyncEnabled should succeed");
        assert!(toggled.input_sync_enabled);
        assert_eq!(input.requests.load(Ordering::Relaxed), 1);
        assert_eq!(
            tray.icons.lock().unwrap().last().copied(),
            Some(TrayIconState::Running)
        );

        let breed = pipeline
            .select_breed("black")
            .expect("select_breed should succeed");
        assert_eq!(breed.breed, "black");
        assert_eq!(store.saved.lock().unwrap().len(), 2);

        // 重复选择同一角色不重复写盘，但仍刷新菜单勾选态
        let same = pipeline
            .select_breed("black")
            .expect("repeating breed should succeed");
        assert_eq!(same.breed, "black");
        assert_eq!(store.saved.lock().unwrap().len(), 2);
        assert_eq!(tray.synced_checks.lock().unwrap().len(), 3);
    }

    #[test]
    fn toggle_input_sync_degrades_gracefully_when_permission_cap_unsupported() {
        let (pipeline, _store, _notifier, _window, _tray, input) =
            build_pipeline(false, CapabilityState::Unsupported);

        let toggled = pipeline
            .toggle_setting("inputSyncEnabled")
            .expect("toggle inputSyncEnabled should succeed even when permission cap unsupported");
        assert!(toggled.input_sync_enabled);
        assert_eq!(input.requests.load(Ordering::Relaxed), 0);
    }
}
