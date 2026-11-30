// 设置窗口入口:Tauri 原生 IPC 与浏览器预览双模式
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { DEFAULT_SETTINGS, mergeSettings } from "./defaults";
import { SettingsPanel } from "./panel";
import type { PanelStatus, PetInputFrame, Settings } from "../types/protocol";
import "../style.css";
import "./panel.css";

const root = document.querySelector("#app") as HTMLElement;
const isNative = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

let previewSettings: Settings = { ...DEFAULT_SETTINGS };

const panel = new SettingsPanel(root, {
  update: (patch) => {
    if (isNative) return invoke<Settings>("update_settings", { patch });
    previewSettings = mergeSettings(previewSettings, patch);
    return Promise.resolve({ ...previewSettings });
  },
  quit: () => {
    if (isNative) void invoke("quit_app");
    else panel.toast("浏览器预览模式下无法退出桌面应用");
  },
  resetPosition: () => {
    if (isNative) return invoke("reset_position");
    panel.toast("桌宠位置已重置（预览模式）");
    return Promise.resolve();
  },
  requestInputPermission: () => {
    if (isNative) return invoke<PetInputFrame>("request_input_permission");
    panel.toast("已在系统层面触发输入监控授权（预览模式）");
    return Promise.resolve(null);
  },
  openPrivacySettings: () => {
    if (isNative) return invoke("open_privacy_settings");
    panel.toast("正在打开系统设置 → 输入监控（预览模式）");
    return Promise.resolve();
  },
  restartApp: () => {
    if (isNative) return invoke("restart_app");
    panel.toast("已触发重启应用（预览模式）");
    return Promise.resolve();
  },
  close: () => {
    if (!isNative) return;
    void invoke("plugin:window|close", { label: "settings" }).catch(() => invoke("plugin:window|close", {}));
  },
});

async function boot(): Promise<void> {
  if (!isNative) {
    panel.setSettings({ ...previewSettings });
    panel.setStatus({
      permissions: {
        inputMonitoring: true,
        accessibility: true,
        supported: true,
        listenerRunning: true,
        message: "",
      },
      systemPrivacy: false,
      paused: previewSettings.paused,
      typingActive: false,
    });
    root.focus();
    return;
  }

  const unlisten = await listen<Settings>("pet-settings", (e) => panel.setSettings(e.payload));
  const unlistenStatus = await listen<PanelStatus>("panel-status", (e) => panel.setStatus(e.payload));
  window.addEventListener("beforeunload", () => {
    unlisten();
    unlistenStatus();
  });
  const state = await invoke<{ settings: Settings; input: PetInputFrame }>("get_settings_state");
  panel.setSettings(state.settings);
  panel.setStatus(state.input);
  root.focus();
}

boot().catch((err) => {
  console.error(err);
  panel.toast("设置加载失败，请重试");
});
