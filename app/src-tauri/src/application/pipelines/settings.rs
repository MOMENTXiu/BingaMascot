//! 设置业务编排管线：统一 Tauri 命令与托盘菜单两条更新路径，保证单调 revision 与断路重同步。

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

use crate::application::abilities::settings::{
    build_breed_patch, build_toggle_patch, merge_and_validate_settings,
    should_request_input_permission,
};
use crate::application::abilities::tray::parse_tray_status;
use crate::domain::error::AppError;
use crate::domain::input::{CapabilityState, InputCapability, InputFrame};
use crate::domain::settings::{Settings, VersionedSettings, APP_VERSION};
use crate::providers::{
    InputPermissionGateway, SettingsNotifier, SettingsStore, TrayGateway, WindowController,
};

#[derive(Debug, Clone, PartialEq)]
pub(crate) struct AppStateSnapshot {
    pub settings: VersionedSettings,
    pub input: InputFrame,
    pub version: String,
    pub visible: bool,
}

pub(crate) struct SettingsPipeline {
    settings_state: Arc<Mutex<Settings>>,
    sync_lock: Mutex<()>,
    revision: AtomicU64,
    pending_resync: AtomicBool,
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
            sync_lock: Mutex::new(()),
            revision: AtomicU64::new(1),
            pending_resync: AtomicBool::new(false),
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

    pub fn current_versioned_settings(&self) -> VersionedSettings {
        let guard = self.settings_state.lock().unwrap();
        VersionedSettings {
            settings: guard.clone(),
            revision: self.revision.load(Ordering::Acquire),
        }
    }

    pub fn get_snapshot(&self) -> AppStateSnapshot {
        AppStateSnapshot {
            settings: self.current_versioned_settings(),
            input: self.input_gateway.snapshot_frame(),
            version: APP_VERSION.into(),
            visible: self.window.is_main_visible().unwrap_or(true),
        }
    }

    /// 应用启动时将已加载设置同步到窗口、托盘与前端。
    pub fn apply_startup_settings(&self, settings: &Settings) {
        let _sync_guard = self.sync_lock.lock().unwrap();
        let versioned = VersionedSettings {
            settings: settings.clone(),
            revision: self.revision.load(Ordering::Acquire),
        };
        self.window.apply_settings(&versioned.settings);
        self.sync_tray_for_settings(&versioned.settings);
        if self.notifier.emit_settings(&versioned).is_err() {
            self.pending_resync.store(true, Ordering::Release);
        }
    }

    /// 统一设置更新管线：合并校验 → 持久化 → 提交内存态与单调版本 → 广播与本地应用。
    /// 一旦持久化成功提交，即使广播失败也必须完成窗口/托盘/权限本地应用，并标记 `pending_resync` 供同值重试恢复。
    pub fn update_settings(
        &self,
        patch: &serde_json::Value,
    ) -> Result<VersionedSettings, AppError> {
        self.update_settings_with_status(patch)
            .map(|(versioned, _)| versioned)
    }

    fn update_settings_with_status(
        &self,
        patch: &serde_json::Value,
    ) -> Result<(VersionedSettings, bool), AppError> {
        let _sync_guard = self.sync_lock.lock().unwrap();
        let (versioned, changed, request_input_monitoring) = {
            let mut guard = self.settings_state.lock().unwrap();
            let (merged, changed) = merge_and_validate_settings(&guard, patch);
            if !changed {
                let rev = self.revision.load(Ordering::Acquire);
                let current_versioned = VersionedSettings {
                    settings: merged,
                    revision: rev,
                };
                if !self.pending_resync.load(Ordering::Acquire) {
                    return Ok((current_versioned, false));
                }
                drop(guard);
                self.window.apply_settings(&current_versioned.settings);
                self.sync_tray_for_settings(&current_versioned.settings);
                return match self.notifier.emit_settings(&current_versioned) {
                    Ok(()) => {
                        self.pending_resync.store(false, Ordering::Release);
                        Ok((current_versioned, false))
                    }
                    Err(err) => {
                        log::error!("pet-settings 重同步广播失败: {err}");
                        Err(AppError::Notification(format!(
                            "设置已保存但广播失败: {err}"
                        )))
                    }
                };
            }
            if let Err(err) = self.store.save(&merged) {
                log::error!("settings.json 写入失败: {err}");
                return Err(AppError::Persistence(format!("设置写入磁盘失败: {err}")));
            }
            let request_perm = should_request_input_permission(&guard, &merged);
            *guard = merged.clone();
            let rev = self.revision.fetch_add(1, Ordering::AcqRel) + 1;
            (
                VersionedSettings {
                    settings: merged,
                    revision: rev,
                },
                true,
                request_perm,
            )
        };

        let emit_res = self.notifier.emit_settings(&versioned);
        if emit_res.is_err() {
            self.pending_resync.store(true, Ordering::Release);
        } else {
            self.pending_resync.store(false, Ordering::Release);
        }

        // 已提交设置无论广播是否失败都必须完成本地窗口、托盘与权限请求同步
        self.window.apply_settings(&versioned.settings);
        self.sync_tray_for_settings(&versioned.settings);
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

        if let Err(err) = emit_res {
            log::error!("pet-settings 广播失败: {err}");
            return Err(AppError::Notification(format!(
                "设置已保存但广播失败: {err}"
            )));
        }

        Ok((versioned, changed))
    }

    /// 托盘切换布尔设置项：复用统一更新管线，并在失败时恢复菜单勾选态。
    pub fn toggle_setting(&self, key: &str) -> Result<VersionedSettings, AppError> {
        let current = self.current_versioned_settings();
        let Some(patch) = build_toggle_patch(&current.settings, key) else {
            return Ok(current);
        };
        let res = self.update_settings(&patch);
        if res.is_err() {
            self.tray.sync_menu_checks(&self.current_settings());
        }
        res
    }

    /// 托盘切换桌宠角色：复用统一更新管线，并在未变更或失败时仍确保单选菜单勾选态正确。
    pub fn select_breed(&self, breed: &str) -> Result<VersionedSettings, AppError> {
        let patch = build_breed_patch(breed);
        match self.update_settings_with_status(&patch) {
            Ok((updated, true)) => Ok(updated),
            Ok((updated, false)) => {
                self.tray.sync_menu_checks(&updated.settings);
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
        let current = self.current_settings();
        self.tray.apply_status_override(state, &current)
    }

    /// 切换单色模板托盘图标模式并刷新。
    pub fn toggle_tray_mono(&self) {
        let current = self.current_settings();
        if let Err(err) = self.tray.toggle_mono_mode(&current) {
            log::warn!("切换单色托盘图标失败: {err}");
        }
    }

    pub fn sync_tray_for_settings(&self, settings: &Settings) {
        if let Err(err) = self.tray.sync_for_settings(settings) {
            log::warn!("更新托盘图标失败: {err}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::application::abilities::tray::compute_tray_state;
    use crate::domain::input::{CursorPos, HitRegion, PanelStatus, Permissions, NO_CURSOR};
    use crate::domain::tray::{TrayHealthPresentation, TrayIconState};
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
        emitted_settings: Mutex<Vec<VersionedSettings>>,
    }

    impl SettingsNotifier for MockNotifier {
        fn emit_settings(&self, payload: &VersionedSettings) -> Result<(), AppError> {
            if self.fail_emit.load(Ordering::Relaxed) {
                return Err(AppError::Notification("ipc closed".into()));
            }
            self.emitted_settings.lock().unwrap().push(payload.clone());
            Ok(())
        }

        fn emit_panel_status(&self, _status: &PanelStatus) -> Result<(), AppError> {
            Ok(())
        }
    }

    struct MockWindow {
        visible: AtomicBool,
        applied: Mutex<Vec<Settings>>,
    }

    impl Default for MockWindow {
        fn default() -> Self {
            Self {
                visible: AtomicBool::new(true),
                applied: Mutex::new(Vec::new()),
            }
        }
    }

    impl WindowController for MockWindow {
        fn apply_settings(&self, settings: &Settings) {
            self.applied.lock().unwrap().push(settings.clone());
        }
        fn is_main_visible(&self) -> Result<bool, AppError> {
            Ok(self.visible.load(Ordering::Relaxed))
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

        fn sync_for_settings(&self, settings: &Settings) -> Result<(), AppError> {
            self.sync_menu_checks(settings);
            let icon =
                compute_tray_state(settings, self.is_listener_running(), self.is_mono_mode());
            self.icons.lock().unwrap().push(icon);
            Ok(())
        }

        fn sync_health(
            &self,
            _settings: &Settings,
            listener_running: bool,
            health: TrayHealthPresentation,
        ) -> Result<(), AppError> {
            self.running.store(listener_running, Ordering::Relaxed);
            self.icons.lock().unwrap().push(health.icon_state);
            Ok(())
        }

        fn toggle_mono_mode(&self, settings: &Settings) -> Result<(), AppError> {
            let next = !self.mono.load(Ordering::Relaxed);
            self.mono.store(next, Ordering::Relaxed);
            self.sync_for_settings(settings)
        }

        fn apply_status_override(
            &self,
            state: TrayIconState,
            settings: &Settings,
        ) -> Result<(), AppError> {
            if state == TrayIconState::Template {
                self.mono.store(true, Ordering::Relaxed);
                self.sync_menu_checks(settings);
            }
            self.icons.lock().unwrap().push(state);
            Ok(())
        }

        fn is_mono_mode(&self) -> bool {
            self.mono.load(Ordering::Relaxed)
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
                revision: 0,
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
    fn update_settings_persists_broadcasts_and_syncs_tray_with_monotonic_revision() {
        let (pipeline, store, notifier, window, tray, _input) =
            build_pipeline(false, CapabilityState::PermissionRequired);
        window.visible.store(false, Ordering::Relaxed);

        let initial_snap = pipeline.get_snapshot();
        assert_eq!(initial_snap.settings.revision, 1);
        assert!(!initial_snap.visible);

        let updated = pipeline
            .update_settings(&serde_json::json!({ "paused": true, "scale": 1.2 }))
            .expect("update should succeed");

        assert_eq!(updated.revision, 2);
        assert!(updated.settings.paused);
        assert!((updated.settings.scale - 1.2).abs() < 1e-9);
        assert_eq!(store.saved.lock().unwrap().len(), 1);
        assert_eq!(notifier.emitted_settings.lock().unwrap().len(), 1);
        assert_eq!(notifier.emitted_settings.lock().unwrap()[0].revision, 2);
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
        assert_eq!(pipeline.current_versioned_settings().revision, 1);
        assert!(store.saved.lock().unwrap().is_empty());
        assert!(notifier.emitted_settings.lock().unwrap().is_empty());
        assert!(window.applied.lock().unwrap().is_empty());
        assert!(tray.icons.lock().unwrap().is_empty());
        assert_eq!(input.requests.load(Ordering::Relaxed), 0);
    }

    #[test]
    fn update_settings_notification_failure_still_applies_local_and_resyncs_on_retry() {
        let (pipeline, store, notifier, window, tray, input) =
            build_pipeline(false, CapabilityState::PermissionRequired);
        notifier.fail_emit.store(true, Ordering::Relaxed);

        let err = pipeline
            .update_settings(&serde_json::json!({ "paused": true, "inputSyncEnabled": true }))
            .expect_err("emit failure must return Notification error");
        assert!(matches!(err, AppError::Notification(_)));
        assert_eq!(store.saved.lock().unwrap().len(), 1);

        // 即使广播失败，窗口、托盘与权限请求也必须已应用
        assert_eq!(window.applied.lock().unwrap().len(), 1);
        assert_eq!(
            tray.icons.lock().unwrap().as_slice(),
            &[TrayIconState::Sleep]
        );
        assert_eq!(input.requests.load(Ordering::Relaxed), 1);

        // 恢复广播后用同值补丁重试，应重新广播同一 revision 并清除 pending_resync
        notifier.fail_emit.store(false, Ordering::Relaxed);
        let retried = pipeline
            .update_settings(&serde_json::json!({ "paused": true }))
            .expect("same-value retry should resync broadcast");
        assert_eq!(retried.revision, 2);
        assert_eq!(notifier.emitted_settings.lock().unwrap().len(), 1);
        assert_eq!(notifier.emitted_settings.lock().unwrap()[0].revision, 2);
        assert_eq!(store.saved.lock().unwrap().len(), 1);
    }

    #[test]
    fn toggle_and_select_breed_share_unified_pipeline() {
        let (pipeline, store, _notifier, _window, tray, input) =
            build_pipeline(false, CapabilityState::PermissionRequired);

        let toggled = pipeline
            .toggle_setting("inputSyncEnabled")
            .expect("toggle inputSyncEnabled should succeed");
        assert!(toggled.settings.input_sync_enabled);
        assert_eq!(input.requests.load(Ordering::Relaxed), 1);
        assert_eq!(
            tray.icons.lock().unwrap().last().copied(),
            Some(TrayIconState::Running)
        );

        let breed = pipeline
            .select_breed("black")
            .expect("select_breed should succeed");
        assert_eq!(breed.settings.breed, "black");
        assert_eq!(store.saved.lock().unwrap().len(), 2);

        // 重复选择同一角色不重复写盘，但仍刷新菜单勾选态
        let same = pipeline
            .select_breed("black")
            .expect("repeating breed should succeed");
        assert_eq!(same.settings.breed, "black");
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
        assert!(toggled.settings.input_sync_enabled);
        assert_eq!(input.requests.load(Ordering::Relaxed), 0);
    }
}
