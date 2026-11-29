// 设置窗口入口:拉取状态 → 渲染面板 → 订阅广播
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { SettingsPanel } from "./panel";
import type { PanelStatus, Settings } from "../types/protocol";
import "../style.css";
import "./panel.css";

const root = document.querySelector("#app") as HTMLElement;

const panel = new SettingsPanel(root, {
  update: (patch) => invoke<Settings>("update_settings", { patch }),
  quit: () => void invoke("quit_app"),
  resetPosition: () => invoke("reset_position"),
  close: () => void invoke("plugin:window|close", { label: "settings" }).catch(() => invoke("plugin:window|close", {})),
});

async function boot(): Promise<void> {
  const state = await invoke<{ settings: Settings; version: string }>("get_settings_state");
  panel.setSettings(state.settings);
  const unlisten = await listen<Settings>("pet-settings", (e) => panel.setSettings(e.payload));
  const unlistenStatus = await listen<PanelStatus>("panel-status", (e) => panel.setStatus(e.payload));
  window.addEventListener("beforeunload", () => {
    unlisten();
    unlistenStatus();
  });
  root.focus();
}

boot().catch((err) => {
  console.error(err);
  panel.toast("设置加载失败,请重试");
});
