// Tauri 原生适配器:统一封装主窗与设置窗 IPC、事件监听与原生窗口拖动物理反馈
// 全前端仅 adapters/ 允许导入 @tauri-apps/*。

import type {
  PetGateway,
  PetStateSnapshot,
  SettingsGateway,
  SettingsStateSnapshot,
  WindowDragPort,
} from "../ports";
import type { HitRegion, PanelStatus, PartialSettings, PetAction, PetInputFrame, Settings } from "../types/protocol";

type UnlistenFn = () => void;

export function isTauriEnvironment(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

async function tauriListen<T>(event: string, cb: (payload: T) => void): Promise<UnlistenFn> {
  const { listen } = await import("@tauri-apps/api/event");
  return listen<T>(event, (e) => cb(e.payload));
}

/** 主桌宠窗口 Tauri IPC 与原生拖动适配器 */
export class TauriPetAdapter implements PetGateway, WindowDragPort {
  readonly isNative = true as const;
  private cleanups: UnlistenFn[] = [];

  getState(): Promise<PetStateSnapshot> {
    return tauriInvoke<PetStateSnapshot>("get_state");
  }

  updateSettings(patch: PartialSettings): Promise<Settings> {
    return tauriInvoke<Settings>("update_settings", { patch });
  }

  async onInput(cb: (frame: PetInputFrame) => void): Promise<UnlistenFn> {
    const un = await tauriListen<PetInputFrame>("pet-input", cb);
    this.cleanups.push(un);
    return un;
  }

  async onSettings(cb: (settings: Settings) => void): Promise<UnlistenFn> {
    const un = await tauriListen<Settings>("pet-settings", cb);
    this.cleanups.push(un);
    return un;
  }

  async onAction(cb: (action: PetAction | string) => void): Promise<UnlistenFn> {
    const un = await tauriListen<PetAction | string>("pet-action", cb);
    this.cleanups.push(un);
    return un;
  }

  async beginDrag(): Promise<void> {
    await tauriInvoke<void>("begin_drag");
  }

  async onWindowMoved(cb: (pos: { x: number; y: number }) => void): Promise<UnlistenFn> {
    try {
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      const win = getCurrentWindow();
      const unmove = await win.onMoved(({ payload }) => cb({ x: payload.x, y: payload.y }));
      this.cleanups.push(unmove);
      return unmove;
    } catch {
      return () => {};
    }
  }

  async setHitRegions(regions: HitRegion[]): Promise<void> {
    await tauriInvoke<void>("set_hit_regions", { regions });
  }

  resetWindowBounds(width: number, height: number): Promise<string> {
    return tauriInvoke<string>("reset_window_bounds", { width, height });
  }

  async setTrayStatus(status: string): Promise<void> {
    await tauriInvoke<void>("set_tray_status", { status });
  }

  async quitApp(): Promise<void> {
    await tauriInvoke<void>("quit_app");
  }

  dispose(): void {
    for (const un of this.cleanups) un();
    this.cleanups = [];
  }
}

/** 设置窗口 Tauri IPC 适配器 */
export class TauriSettingsAdapter implements SettingsGateway {
  readonly isNative = true as const;
  private cleanups: UnlistenFn[] = [];

  getSettingsState(): Promise<SettingsStateSnapshot> {
    return tauriInvoke<SettingsStateSnapshot>("get_settings_state");
  }

  updateSettings(patch: PartialSettings): Promise<Settings> {
    return tauriInvoke<Settings>("update_settings", { patch });
  }

  async onSettings(cb: (settings: Settings) => void): Promise<UnlistenFn> {
    const un = await tauriListen<Settings>("pet-settings", cb);
    this.cleanups.push(un);
    return un;
  }

  async onStatus(cb: (status: PanelStatus) => void): Promise<UnlistenFn> {
    const un = await tauriListen<PanelStatus>("panel-status", cb);
    this.cleanups.push(un);
    return un;
  }

  async resetPosition(): Promise<void> {
    await tauriInvoke<void>("reset_position");
  }

  requestInputPermission(): Promise<PanelStatus | null> {
    return tauriInvoke<PetInputFrame>("request_input_permission");
  }

  async openPrivacySettings(): Promise<void> {
    await tauriInvoke<void>("open_privacy_settings");
  }

  async restartApp(): Promise<void> {
    await tauriInvoke<void>("restart_app");
  }

  async quitApp(): Promise<void> {
    await tauriInvoke<void>("quit_app");
  }

  async closeWindow(): Promise<void> {
    await tauriInvoke<void>("plugin:window|close", { label: "settings" }).catch(() =>
      tauriInvoke<void>("plugin:window|close", {}),
    );
  }

  dispose(): void {
    for (const un of this.cleanups) un();
    this.cleanups = [];
  }
}
