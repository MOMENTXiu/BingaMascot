// 角色渲染编排:原版 Clack-Clack 双猫(黑猫/暹罗)坐姿渲染 + 交接动画
// 契约变化(M7):渲染拆为 Back(尾+身,键盘/鼠标之下)与 Front(双臂+头,之上)两相,
// 与原版 Ts.draw z 序一致;命中区域绘制同源(坐姿 ie / 交接 ms)。
// 品种切换:selectCatBreed(breed, animate) → 交接控制器 10580ms 时间线 → 自动落座混合回引擎姿态。

import type { Pose } from "../animation/pose";
import type { Breed } from "../types/protocol";
import { paletteOf } from "./cat/palette";
import {
  CatHandover,
  drawHandoverBack,
  drawHandoverFront,
  handoverHitRegions,
  type HandoverFrame,
} from "./cat/handover";
import { DuelVoice } from "./cat/duelVoice";
import { drawSittingCatBack, drawSittingCatFront } from "./cat/sitting";
import { sittingHitRegions, type EllipseRegion } from "./cat/shared";

const handover = new CatHandover();
const duelVoice = new DuelVoice();
let scale = 1;
let duelVoiceEnabled = true;
let debugFrame: HandoverFrame | null = null;
let lastFrame: HandoverFrame | null = null;

/** 渲染器每帧同步用户缩放(交接边界按屏幕边缘换算需要) */
export function setCharacterScale(s: number): void {
  scale = s;
}

/** 品种切换(设置面板/演示/调试统一入口) */
export function selectCatBreed(breed: Breed, animate: boolean, now = performance.now()): void {
  handover.select(breed, now, animate);
}

export function getCatBreed(): Breed {
  return handover.chosen;
}

/** 对峙配音开关 */
export function configureCat(opts: { duelVoice: boolean }): void {
  duelVoiceEnabled = opts.duelVoice;
  if (!opts.duelVoice) duelVoice.sync(null, performance.now());
}

export function isHandoverActive(): boolean {
  return debugFrame !== null || handover.playing;
}

/** 调试:冻结交接时间线到指定时刻(对照 handover.gif 验收) */
export function debugHandoverFrame(from: Breed, to: Breed, t: number): void {
  debugFrame = handover.debugFrame(from, to, t, scale);
}

export function clearDebugHandover(): void {
  debugFrame = null;
}

function currentFrame(): HandoverFrame | null {
  if (debugFrame) return debugFrame;
  const now = performance.now();
  const J = handover.frame(now, scale);
  duelVoice.sync(duelVoiceEnabled && handover.playing ? handover.duelStart : null, now);
  return J;
}

/** 背层:阴影 + 剪裁 + 尾/身(键盘/鼠标之下) */
export function drawCharacterBack(ctx: CanvasRenderingContext2D, pose: Pose): void {
  const J = currentFrame();
  lastFrame = J;
  if (J) drawHandoverBack(ctx, J, pose);
  else drawSittingCatBack(ctx, pose, paletteOf(handover.chosen));
}

/** 前层:双臂 + 头(键盘/鼠标之上) */
export function drawCharacterFront(ctx: CanvasRenderingContext2D, pose: Pose): void {
  const J = lastFrame;
  lastFrame = null;
  if (J) drawHandoverFront(ctx, J, pose);
  else drawSittingCatFront(ctx, pose, paletteOf(handover.chosen));
}

/** 命中区域:坐姿 ie / 交接 ms(绘制同源) */
export function characterHitRegions(pose: Pose): EllipseRegion[] {
  const J = lastFrame ?? (debugFrame ?? handover.frame(performance.now(), scale));
  return J ? handoverHitRegions(J, pose) : sittingHitRegions(pose);
}

/** 卸载释放(音频上下文) */
export function disposeCharacter(): void {
  duelVoice.dispose();
}
