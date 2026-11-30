// 角色渲染编排:支持 Bingo（冰狗 2D 骨骼网格）与 原版双猫（黑猫 / 暹罗猫）切换
// 交接策略:
// - Bingo ↔ 猫: 伸爪推走抢座演出（bingoPushHandover）
// - 黑猫 ↔ 暹罗猫: 保留原版双猫对峙交接演出（handover + DuelVoice）

import type { Pose } from "../animation/pose";
import { BingoController } from "../bingo/controller";
import type { Breed } from "../types/protocol";
import {
  BingoPushHandover,
  drawPushHandoverBack,
  drawPushHandoverFront,
  pushHandoverHitRegions,
  type PushBingoDrawer,
  type PushHandoverFrame,
} from "./bingoPushHandover";
import { DuelVoice } from "./cat/duelVoice";
import {
  CatHandover,
  drawHandoverBack,
  drawHandoverFront,
  handoverHitRegions,
  type HandoverFrame,
} from "./cat/handover";
import { paletteOf } from "./cat/palette";
import { sittingHitRegions, type EllipseRegion } from "./cat/shared";
import { drawSittingCatBack, drawSittingCatFront } from "./cat/sitting";

const bingo = new BingoController();
const handover = new CatHandover();
const pushHandover = new BingoPushHandover();
const duelVoice = new DuelVoice();

let activeBreed: Breed = "bingo";
let scale = 1;
let duelVoiceEnabled = true;
let debugFrame: HandoverFrame | null = null;
let debugPushFrame: PushHandoverFrame | null = null;
let lastCatFrame: HandoverFrame | null = null;
let lastPushFrame: PushHandoverFrame | null = null;

export function getBingoController(): BingoController {
  return bingo;
}

export function initBingoCharacter(): Promise<void> {
  return bingo.init();
}

export function updateBingoCharacter(dt: number, pose?: Pose): void {
  if (activeBreed !== "bingo" && !isHandoverActive()) return;
  bingo.update(dt, pose);
}

export function setBingoDebugWireframe(enabled: boolean): void {
  bingo.setDebugWireframe(enabled);
}

export function isUsingBingo(): boolean {
  return activeBreed === "bingo";
}

export function setCharacterScale(s: number): void {
  scale = s;
}

/** 角色切换(Bingo ↔ 猫播放伸爪推走动画，黑猫 ↔ 暹罗猫保留原版对峙交接) */
export function selectCatBreed(breed: Breed, animate: boolean, now = performance.now()): void {
  const prev = activeBreed;
  activeBreed = breed;
  debugFrame = null;
  debugPushFrame = null;
  lastCatFrame = null;
  lastPushFrame = null;

  if (!animate || prev === breed) {
    pushHandover.stop();
    if (breed === "bingo") handover.play = undefined;
    else handover.select(breed, now, false);
    duelVoice.sync(null, now);
    return;
  }

  if (prev === "bingo" || breed === "bingo") {
    handover.play = undefined;
    if (breed !== "bingo") handover.chosen = breed;
    duelVoice.sync(null, now);
    pushHandover.start(prev, breed, now);
    return;
  }

  pushHandover.stop();
  handover.chosen = prev;
  handover.select(breed, now, true);
}

export function getCatBreed(): Breed {
  return activeBreed;
}

export function configureCat(opts: {
  duelVoice?: boolean;
  reducedMotion?: boolean;
  animationEnabled?: boolean;
}): void {
  if (typeof opts.duelVoice === "boolean") {
    duelVoiceEnabled = opts.duelVoice;
    if (!opts.duelVoice) duelVoice.sync(null, performance.now());
  }
  if (typeof opts.reducedMotion === "boolean") bingo.setReducedMotion(opts.reducedMotion);
  if (typeof opts.animationEnabled === "boolean") bingo.setAnimationEnabled(opts.animationEnabled);
}

export function isHandoverActive(): boolean {
  return debugPushFrame !== null || debugFrame !== null || pushHandover.playing || handover.playing;
}

export function debugHandoverFrame(from: Breed, to: Breed, t: number): void {
  if (from === "bingo" || to === "bingo") {
    debugFrame = null;
    debugPushFrame = pushHandover.debugFrame(from, to, t);
  } else {
    debugPushFrame = null;
    debugFrame = handover.debugFrame(from, to, t, scale);
  }
}

export function clearDebugHandover(): void {
  debugFrame = null;
  debugPushFrame = null;
}

function currentPushFrame(): PushHandoverFrame | null {
  if (debugPushFrame) return debugPushFrame;
  return pushHandover.frame(performance.now());
}

function currentCatFrame(): HandoverFrame | null {
  if (debugFrame) return debugFrame;
  const now = performance.now();
  const J = handover.frame(now, scale);
  duelVoice.sync(duelVoiceEnabled && handover.playing ? handover.duelStart : null, now);
  return J;
}

const drawPushBingo: PushBingoDrawer = (ctx, state, pass, pose) => {
  bingo.drawPushHandover(ctx, state, pass, pose);
};

/** 背层:推走交接 / 双猫交接 或常驻角色背层(键盘/鼠标之下) */
export function drawCharacterBack(ctx: CanvasRenderingContext2D, pose: Pose): void {
  const push = currentPushFrame();
  if (push) {
    lastPushFrame = push;
    lastCatFrame = null;
    duelVoice.sync(null, performance.now());
    drawPushHandoverBack(ctx, push, pose, drawPushBingo);
    return;
  }

  lastPushFrame = null;
  const J = currentCatFrame();
  lastCatFrame = J;
  if (J) {
    drawHandoverBack(ctx, J, pose);
    return;
  }
  if (activeBreed === "bingo") bingo.drawBack(ctx);
  else drawSittingCatBack(ctx, pose, paletteOf(activeBreed));
}

/** 前层:落座过渡前掌 / 双猫前层 或常驻角色前层(键盘/鼠标之上) */
export function drawCharacterFront(ctx: CanvasRenderingContext2D, pose: Pose): void {
  if (lastPushFrame) {
    const push = lastPushFrame;
    lastPushFrame = null;
    drawPushHandoverFront(ctx, push, pose, drawPushBingo);
    return;
  }

  const J = lastCatFrame;
  lastCatFrame = null;
  if (J) {
    drawHandoverFront(ctx, J, pose);
    return;
  }
  if (activeBreed === "bingo") bingo.drawFront(ctx);
  else drawSittingCatFront(ctx, pose, paletteOf(activeBreed));
}

/** 命中区域:与当前角色/交接帧同源 */
export function characterHitRegions(pose: Pose): EllipseRegion[] {
  const push = lastPushFrame ?? (debugPushFrame ?? pushHandover.frame(performance.now()));
  if (push) return pushHandoverHitRegions(push, pose);
  const J = lastCatFrame ?? (debugFrame ?? handover.frame(performance.now(), scale));
  if (J) return handoverHitRegions(J, pose);
  if (activeBreed === "bingo") return bingo.hitRegions();
  return sittingHitRegions(pose);
}

/** 卸载释放 GPU/WebGL 与音频资源 */
export function disposeCharacter(): void {
  bingo.dispose();
  duelVoice.dispose();
}
