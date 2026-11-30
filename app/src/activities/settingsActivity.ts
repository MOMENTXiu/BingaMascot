// 设置任务编排 Activity:
// 负责设置加载、补丁校验与并发覆盖防护、防抖缩放、状态监听及隐私授权/重启任务流。
// 严禁直接导入外部适配器、视图层或桌面运行时 SDK。

import type { SettingsGateway } from "../ports";
import type { PanelStatus, PartialSettings, Settings } from "../types/protocol";
import { DEFAULT_SETTINGS, mergeSettings } from "../types/settings";

export interface SettingsActivityListener {
  onSettings?(settings: Settings): void;
  onStatus?(status: PanelStatus): void;
  onToast?(message: string): void;
}

/** 从未知补丁中提取合法的 PartialSettings（保留未知键过滤与数值钳制） */
export function sanitizeSettingsPatch(base: Settings, rawPatch: unknown): PartialSettings {
  if (typeof rawPatch !== "object" || rawPatch === null) return {};
  const merged = mergeSettings(base, rawPatch);
  const raw = rawPatch as Record<string, unknown>;
  const patch: PartialSettings = {};
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    if (key in raw) {
      (patch as Record<string, unknown>)[key] = merged[key];
    }
  }
  return patch;
}

export class SettingsActivity {
  private settings: Settings = { ...DEFAULT_SETTINGS };
  private status: PanelStatus | null = null;
  private pendingId = 0;
  private scaleTimer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;
  private unlisteners: Array<() => void> = [];
  private listeners = new Set<SettingsActivityListener>();

  constructor(private readonly gateway: SettingsGateway) {}

  getSettings(): Readonly<Settings> {
    return this.settings;
  }

  getStatus(): Readonly<PanelStatus> | null {
    return this.status;
  }

  subscribe(listener: SettingsActivityListener): () => void {
    this.listeners.add(listener);
    listener.onSettings?.({ ...this.settings });
    if (this.status) listener.onStatus?.(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitSettings(s: Settings): void {
    for (const l of this.listeners) l.onSettings?.({ ...s });
  }

  private emitStatus(st: PanelStatus): void {
    for (const l of this.listeners) l.onStatus?.(st);
  }

  private emitToast(msg: string): void {
    for (const l of this.listeners) l.onToast?.(msg);
  }

  async load(): Promise<void> {
    if (this.disposed) return;
    try {
      this.unlisteners.push(
        await this.gateway.onSettings((s) => {
          if (this.disposed) return;
          this.settings = mergeSettings(DEFAULT_SETTINGS, s);
          this.emitSettings(this.settings);
        }),
      );
      this.unlisteners.push(
        await this.gateway.onStatus((st) => {
          if (this.disposed) return;
          this.status = st;
          this.emitStatus(st);
        }),
      );
      const state = await this.gateway.getSettingsState();
      if (this.disposed) return;
      this.settings = mergeSettings(DEFAULT_SETTINGS, state.settings);
      this.status = state.input;
      this.emitSettings(this.settings);
      this.emitStatus(state.input);
    } catch (err) {
      console.error(err);
      if (!this.disposed) this.emitToast("设置加载失败，请重试");
    }
  }

  /** 提交设置补丁:最新意图覆盖过期响应;失败回滚当前已确认值并提示 */
  async updatePatch(rawPatch: Record<string, unknown>): Promise<void> {
    if (this.disposed) return;
    const sanitized = sanitizeSettingsPatch(this.settings, rawPatch);
    if (Object.keys(sanitized).length === 0) return;

    const id = ++this.pendingId;
    try {
      const normalized = await this.gateway.updateSettings(sanitized);
      if (id === this.pendingId && !this.disposed) {
        this.settings = mergeSettings(DEFAULT_SETTINGS, normalized);
        this.emitSettings(this.settings);
      }
    } catch (err) {
      console.error(err);
      if (id === this.pendingId && !this.disposed) {
        this.emitToast(typeof err === "string" ? err : "操作未完成，请重试");
        this.emitSettings(this.settings);
      }
    }
  }

  /** 防抖缩放提交(140ms) */
  scheduleScale(percent: number): void {
    if (this.disposed) return;
    if (this.scaleTimer !== null) globalThis.clearTimeout(this.scaleTimer);
    this.scaleTimer = globalThis.setTimeout(() => {
      this.scaleTimer = null;
      void this.updatePatch({ scale: percent / 100 });
    }, 140);
  }

  /** 取消挂起缩放并重置为 100% */
  async resetScale(): Promise<void> {
    if (this.scaleTimer !== null) {
      globalThis.clearTimeout(this.scaleTimer);
      this.scaleTimer = null;
    }
    await this.updatePatch({ scale: 1 });
  }

  async resetPosition(): Promise<void> {
    try {
      await this.gateway.resetPosition();
      if (!this.gateway.isNative && !this.disposed) {
        this.emitToast("桌宠位置已重置（预览模式）");
      }
    } catch (err) {
      console.error(err);
      if (!this.disposed) this.emitToast("操作未完成，请重试");
    }
  }

  async requestInputPermission(): Promise<void> {
    try {
      const st = await this.gateway.requestInputPermission();
      if (this.disposed) return;
      if (st) {
        this.status = st;
        this.emitStatus(st);
      } else if (!this.gateway.isNative) {
        this.emitToast("已在系统层面触发输入监控授权（预览模式）");
      }
    } catch (err) {
      console.error(err);
      if (!this.disposed) this.emitToast("操作未完成，请重试");
    }
  }

  async openPrivacySettings(): Promise<void> {
    try {
      await this.gateway.openPrivacySettings();
      if (!this.gateway.isNative && !this.disposed) {
        this.emitToast("正在打开系统设置 → 输入监控（预览模式）");
      }
    } catch (err) {
      console.error(err);
      if (!this.disposed) this.emitToast("操作未完成，请重试");
    }
  }

  async restartApp(): Promise<void> {
    try {
      await this.gateway.restartApp();
      if (!this.gateway.isNative && !this.disposed) {
        this.emitToast("已触发重启应用（预览模式）");
      }
    } catch (err) {
      console.error(err);
      if (!this.disposed) this.emitToast("操作未完成，请重试");
    }
  }

  async quitApp(): Promise<void> {
    if (!this.gateway.isNative) {
      this.emitToast("浏览器预览模式下无法退出桌面应用");
      return;
    }
    try {
      await this.gateway.quitApp();
    } catch (err) {
      console.error(err);
      if (!this.disposed) this.emitToast("操作未完成，请重试");
    }
  }

  async closeWindow(): Promise<void> {
    if (!this.gateway.isNative) return;
    await this.gateway.closeWindow();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.scaleTimer !== null) {
      globalThis.clearTimeout(this.scaleTimer);
      this.scaleTimer = null;
    }
    for (const un of this.unlisteners) un();
    this.unlisteners = [];
    this.listeners.clear();
    this.gateway.dispose();
  }
}
