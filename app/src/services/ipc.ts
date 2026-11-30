// IPC 服务桥:native(Tauri)与 preview(浏览器)双实现
// 命令/事件清单对齐 ARCHITECTURE.md §3;M1 仅接通 get_state 与设置回环,
// pet-input/pet-action 事件通道在 M3 接通(接口先定型,避免 M3 大改)。

import type { PartialSettings, Settings, PetInputFrame, PetAction } from "../types/protocol";
import { APP_VERSION } from "../types/protocol";

export interface IpcBridge {
  readonly isNative: boolean;
  /** 拉取初始状态(设置 + 最新输入帧) */
  getState(): Promise<{ settings: Settings; input: PetInputFrame; version: string }>;
  updateSettings(patch: PartialSettings): Promise<Settings>;
  onInput(cb: (f: PetInputFrame) => void): Promise<() => void>;
  onSettings(cb: (s: Settings) => void): Promise<() => void>;
  onAction(cb: (a: PetAction) => void): Promise<() => void>;
  beginDrag(): Promise<void>;
  setHitRegions(regions: { x: number; y: number; width: number; height: number; kind: string; recovery?: boolean }[]): Promise<void>;
  resetWindowBounds(width: number, height: number): Promise<string>;
  setTrayStatus(status: string): Promise<void>;
  quitApp(): Promise<void>;
  restartApp?(): Promise<void>;
  dispose(): void;
}

// ---------- 空帧(初始状态/浏览器模式兜底) ----------

export function emptyInputFrame(): PetInputFrame {
  return {
    seq: 0,
    keys: [],
    buttons: [],
    cursor: { x: -10000, y: -10000 },
    pulses: [],
    privacy: false,
    systemPrivacy: false,
    typingActive: false,
    paused: false,
    permissions: {
      inputMonitoring: false,
      accessibility: false,
      supported: false,
      listenerRunning: false,
      message: "未启用",
    },
  };
}

// ---------- Native 实现 ----------

type UnlistenFn = () => void;

class NativeIpc implements IpcBridge {
  readonly isNative = true as const;
  private cleanups: UnlistenFn[] = [];

  private async tauri(): Promise<typeof import("@tauri-apps/api/core")> {
    return import("@tauri-apps/api/core");
  }

  async getState(): Promise<{ settings: Settings; input: PetInputFrame; version: string }> {
    const { invoke } = await this.tauri();
    return invoke("get_state");
  }

  async updateSettings(patch: PartialSettings): Promise<Settings> {
    const { invoke } = await this.tauri();
    return invoke("update_settings", { patch });
  }

  async onInput(cb: (f: PetInputFrame) => void): Promise<() => void> {
    const { listen } = await import("@tauri-apps/api/event");
    const un = await listen<PetInputFrame>("pet-input", (e) => cb(e.payload));
    this.cleanups.push(un);
    return un;
  }

  async onSettings(cb: (s: Settings) => void): Promise<() => void> {
    const { listen } = await import("@tauri-apps/api/event");
    const un = await listen<Settings>("pet-settings", (e) => cb(e.payload));
    this.cleanups.push(un);
    return un;
  }

  async onAction(cb: (a: PetAction) => void): Promise<() => void> {
    const { listen } = await import("@tauri-apps/api/event");
    const un = await listen<PetAction>("pet-action", (e) => cb(e.payload));
    this.cleanups.push(un);
    return un;
  }

  async beginDrag(): Promise<void> {
    const { invoke } = await this.tauri();
    await invoke("begin_drag");
  }

  async setHitRegions(regions: { x: number; y: number; width: number; height: number; kind: string; recovery?: boolean }[]): Promise<void> {
    const { invoke } = await this.tauri();
    await invoke("set_hit_regions", { regions });
  }

  async resetWindowBounds(width: number, height: number): Promise<string> {
    const { invoke } = await this.tauri();
    return invoke("reset_window_bounds", { width, height });
  }

  async setTrayStatus(status: string): Promise<void> {
    const { invoke } = await this.tauri();
    await invoke("set_tray_status", { status });
  }

  async quitApp(): Promise<void> {
    const { invoke } = await this.tauri();
    await invoke("quit_app");
  }

  async restartApp(): Promise<void> {
    const { invoke } = await this.tauri();
    await invoke("restart_app");
  }

  dispose(): void {
    for (const un of this.cleanups) un();
    this.cleanups = [];
  }
}

// ---------- Preview 实现(浏览器演示模式) ----------
// M1:仅提供设置回环与静态帧;页面级输入演示在 M3 的 BrowserInputProvider 接入。

class PreviewIpc implements IpcBridge {
  readonly isNative = false as const;
  private settingsHandler: ((s: Settings) => void) | null = null;
  private settings: Settings | null = null;

  async getState(): Promise<{ settings: Settings; input: PetInputFrame; version: string }> {
    if (!this.settings) {
      const { DEFAULT_SETTINGS } = await import("../settings/defaults");
      this.settings = { ...DEFAULT_SETTINGS };
    }
    return { settings: { ...this.settings }, input: emptyInputFrame(), version: APP_VERSION };
  }

  async updateSettings(patch: PartialSettings): Promise<Settings> {
    if (!this.settings) {
      const { DEFAULT_SETTINGS } = await import("../settings/defaults");
      this.settings = { ...DEFAULT_SETTINGS };
    }
    this.settings = { ...this.settings, ...patch };
    this.settingsHandler?.({ ...this.settings });
    return { ...this.settings };
  }

  async onInput(): Promise<() => void> {
    return () => {};
  }

  async onSettings(cb: (s: Settings) => void): Promise<() => void> {
    this.settingsHandler = cb;
    return () => {
      this.settingsHandler = null;
    };
  }

  async onAction(): Promise<() => void> {
    return () => {};
  }

  async beginDrag(): Promise<void> {}

  async setHitRegions(): Promise<void> {}

  async resetWindowBounds(): Promise<string> {
    return "";
  }

  async setTrayStatus(): Promise<void> {}

  async quitApp(): Promise<void> {}

  dispose(): void {
    this.settingsHandler = null;
  }
}

const isNative = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const ipc: IpcBridge = isNative ? new NativeIpc() : new PreviewIpc();
