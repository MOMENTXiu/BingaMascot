// 默认设置 —— 字段与默认值对齐 ARCHITECTURE.md §3.3
// 与原版差异:inputSyncEnabled 默认 false(M3 隐私约束:全局输入同步须用户主动开启);
// 原版 breed 等字段保留在协议中,正式角色切换为 M 之后阶段实现。

import type { Settings } from "../types/protocol";

export const DEFAULT_SETTINGS: Settings = {
  keyboardSound: false,
  mouseSound: false,
  keyboardTone: "mx-clear",
  mouseTone: "crisp",
  keyboardVolume: 50,
  mouseVolume: 50,
  breed: "bingo",
  handoverAnimation: true,
  duelVoice: true,
  scale: 1,
  showKeyLabels: false,
  showKeyBubbles: true,
  privacyMode: false,
  paused: false,
  clickThrough: false,
  alwaysOnTop: true,
  reducedMotion: false,
  animationEnabled: true,
  idleSleepEnabled: true,
  inputSyncEnabled: false,
};

/** 数值范围校验与字段裁剪(损坏配置恢复的第一道防线) */
const RANGES: Record<string, { min: number; max: number }> = {
  keyboardVolume: { min: 0, max: 100 },
  mouseVolume: { min: 0, max: 100 },
  scale: { min: 0.65, max: 1.4 },
};

const ENUMS: Record<string, string[]> = {
  keyboardTone: ["mx-clear", "mx-blue"],
  mouseTone: ["crisp", "g502"],
  breed: ["bingo", "black", "siamese", "huangzongzi"],
};

/** 用补丁合并默认值:未知字段丢弃、类型不符回落默认、数值越界钳制 */
export function mergeSettings(base: Settings, patch: unknown): Settings {
  const out: Settings = { ...base };
  if (typeof patch !== "object" || patch === null) return out;
  const p = patch as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    if (!(key in p)) continue;
    const v = p[key];
    const def = DEFAULT_SETTINGS[key];
    if (typeof def === "boolean") {
      if (typeof v === "boolean") (out[key] as boolean) = v;
    } else if (typeof def === "number") {
      if (typeof v === "number" && Number.isFinite(v)) {
        const r = RANGES[key];
        (out[key] as number) = r ? Math.max(r.min, Math.min(r.max, v)) : v;
      }
    } else if (typeof def === "string") {
      if (typeof v === "string" && (!ENUMS[key] || ENUMS[key]!.includes(v))) {
        (out[key] as string) = v;
      }
    }
  }
  return out;
}
