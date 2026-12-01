// 奶蛙视频同款大笑动画控制器与渲染器
// 严格复刻视频动作编排（8.25s 原声音轨 + 5 幕动作）：
// 1) 0.00s~1.65s：仰天狂笑 + 双手捧肚拍打，头后仰、大嘴全开露齿、笑眼弯成缝
// 2) 1.65s~2.55s：俯身蹲下捂肚狂笑，屈膝弹跳、身体前倾
// 3) 2.55s~4.05s：喘气偷瞄，睁大绿框圆眼左右张望、喘笑节奏与音频同步
// 4) 4.05s~6.50s：双手高举抱头狂笑（"笑裂了"经典动作），双肘外展、双手捂住太阳穴/头顶两侧剧烈抖动
// 5) 6.50s~8.25s：放手睁眼喘息 → 再次俯身捂肚狂笑收尾

import type { EllipseRegion } from "../../../types/protocol";
import type { Pose } from "../../pose/pose";
import { drawShadow } from "../../scene/shadow";
import { naiwaPaletteOf, type NaiwaPalette } from "./palette";
import { drawNaiwaFoot, drawSittingNaiwaBack, drawSittingNaiwaFront } from "./sitting";
import { lerp, norm, smooth, type Pt } from "./shared";

// 从原视频提取的 50ms 步长真实笑声 RMS 包络（共 165 个采样点，对应 0..8250ms）
export const LAUGH_ENVELOPE: readonly number[] = [
  0.0, 0.0, 0.271, 1.0, 0.937, 0.913, 0.945, 0.853, 0.974, 0.916,
  0.807, 1.0, 1.0, 0.74, 0.78, 0.983, 0.703, 0.895, 0.943, 0.874,
  0.837, 0.897, 1.0, 0.766, 0.978, 0.965, 1.0, 0.939, 0.982, 0.871,
  1.0, 0.773, 0.688, 0.942, 1.0, 0.82, 0.781, 0.851, 0.791, 0.7,
  0.773, 0.837, 0.995, 0.663, 0.781, 0.639, 0.922, 0.598, 0.701, 0.653,
  0.605, 0.841, 0.501, 0.577, 0.374, 0.909, 0.531, 0.59, 0.403, 0.466,
  0.681, 0.47, 0.308, 0.613, 0.644, 0.423, 0.395, 0.283, 0.635, 0.421,
  0.348, 0.287, 0.781, 0.446, 0.472, 0.316, 0.611, 0.741, 0.491, 0.28,
  0.279, 0.215, 0.698, 1.0, 0.945, 0.84, 0.907, 1.0, 0.664, 0.899,
  0.96, 0.895, 0.965, 0.964, 0.878, 1.0, 0.899, 0.973, 0.943, 0.949,
  0.945, 0.841, 0.864, 0.926, 0.999, 0.894, 0.958, 0.753, 1.0, 0.852,
  0.938, 0.722, 1.0, 0.655, 0.855, 0.933, 1.0, 0.735, 0.808, 0.733,
  1.0, 0.744, 0.87, 0.854, 0.954, 0.533, 0.747, 0.733, 1.0, 0.649,
  0.449, 0.748, 1.0, 0.536, 0.48, 0.676, 1.0, 0.476, 0.365, 0.504,
  1.0, 0.599, 0.415, 0.428, 1.0, 0.684, 0.444, 0.352, 1.0, 0.56,
  0.371, 0.319, 0.941, 0.572, 0.32, 0.538, 0.86, 0.834, 1.0, 1.0,
  1.0, 1.0, 0.992, 0.696, 0.0,
];

export const LAUGH_TIMELINE = {
  standIn: 140, // 起身过渡
  audioOffset: 140, // 原声起始时间偏移
  audioDur: 8250, // 原声时长
  laughEnd: 8390, // 大笑结束时刻
  sitOut: 8690, // 平滑坐回桌前
  end: 8690,
} as const;

export interface LaughFrame {
  breed: string;
  elapsed: number;
  audioElapsed: number;
  amp: number; // 当前音强 0..1
  standMix: number; // 0=坐姿, 1=站姿大笑
  crouch: number; // 0=挺直, 1=俯身弯腰大笑
  headTiltBack: number; // -0.45(前倾低头)..+0.95(仰天大笑)
  headTurn: number; // 轻微晃头 -1..1
  eyeOpen: number; // 0=笑眯缝, 1=睁圆眼
  gazeX: number; // 睁眼偷瞄偏移 -1..1
  mouthOpen: number; // 0..1 张口幅度
  headGrab: number; // 0=双手捧肚, 1=双手抱头
  bodyBob: number; // 躯干上下颤抖 px
  bellySquish: number; // 肚皮鼓荡比例
  shakeX: number; // 笑颤水平偏移
  reducedMotion: boolean;
}

export function sampleEnvelope(audioMs: number): number {
  if (audioMs <= 0 || audioMs >= LAUGH_TIMELINE.audioDur) return 0;
  const pos = audioMs / 50;
  const idx = Math.floor(pos);
  const frac = pos - idx;
  const a = LAUGH_ENVELOPE[Math.min(idx, LAUGH_ENVELOPE.length - 1)] ?? 0;
  const b = LAUGH_ENVELOPE[Math.min(idx + 1, LAUGH_ENVELOPE.length - 1)] ?? 0;
  return lerp(a, b, frac);
}

export function computeLaughFrame(
  breed: string,
  elapsed: number,
  reducedMotion = false,
): LaughFrame {
  const standInMix = smooth(norm(elapsed, 0, LAUGH_TIMELINE.standIn));
  const sitOutMix = 1 - smooth(norm(elapsed, LAUGH_TIMELINE.laughEnd, LAUGH_TIMELINE.sitOut));
  const standMix = Math.min(standInMix, sitOutMix);

  const t = Math.max(0, elapsed - LAUGH_TIMELINE.audioOffset);
  const amp = sampleEnvelope(t);

  // 第1幕 (0..1650ms): 仰天狂笑 + 捂肚
  // 第2幕 (1650..2550ms): 俯身蹲笑 + 捂肚
  // 第3幕 (2550..4050ms): 喘气偷瞄（睁眼）
  // 第4幕 (4050..6500ms): 双手抱头狂笑
  // 第5幕 (6500..8250ms): 短暂放手睁眼 → 捂肚俯身狂笑收尾
  const pAct1Lean = smooth(norm(t, 1450, 1850));
  const pAct2Start = smooth(norm(t, 2450, 2750));
  const pAct3Start = smooth(norm(t, 3950, 4250));
  const pAct4Drop = smooth(norm(t, 6450, 6750));
  const pAct4Crunch = smooth(norm(t, 6800, 7100));

  // 俯身幅度
  let crouch = 0.08;
  crouch = lerp(crouch, 0.85, pAct1Lean);
  crouch = lerp(crouch, 0.16, pAct2Start);
  crouch = lerp(crouch, 0.34, pAct3Start);
  crouch = lerp(crouch, 0.14, pAct4Drop);
  crouch = lerp(crouch, 0.82, pAct4Crunch);

  // 头部后仰角度（+后仰仰天，-前倾低头）
  let headTiltBack = 0.88;
  headTiltBack = lerp(headTiltBack, -0.32, pAct1Lean);
  headTiltBack = lerp(headTiltBack, 0.08, pAct2Start);
  headTiltBack = lerp(headTiltBack, 0.14, pAct3Start);
  headTiltBack = lerp(headTiltBack, -0.05, pAct4Drop);
  headTiltBack = lerp(headTiltBack, -0.35, pAct4Crunch);

  // 双手抱头权重（0=捧肚，1=抱头）
  const headGrab = smooth(norm(t, 4000, 4280)) * (1 - smooth(norm(t, 6420, 6720)));

  // 睁眼（第3幕喘气时睁眼 + 第5幕放手瞬间眨睁）
  const peek1 = smooth(norm(t, 2500, 2720)) * (1 - smooth(norm(t, 3850, 4120)));
  const peek2 = smooth(norm(t, 6450, 6650)) * (1 - smooth(norm(t, 6850, 7080)));
  const eyeOpen = Math.max(peek1, peek2);

  const gazeX = eyeOpen > 0.1 ? Math.sin(t * 0.0055) * 0.65 : 0;

  // 颤抖与嘴张合随真实音强同步脉动
  const motionScale = reducedMotion ? 0.25 : 1;
  const rapidWave = Math.sin(t * 0.044); // ~7Hz 笑声胸腔震动
  const swayWave = Math.sin(t * 0.017);
  const mouthOpen = Math.min(1, 0.32 + amp * 0.62 + rapidWave * 0.08 * amp);
  const bodyBob =
    (-Math.abs(rapidWave) * (5.5 + amp * 8.5) - amp * 4) * motionScale;
  const bellySquish = (0.045 * amp + 0.03 * rapidWave * amp) * motionScale;
  const shakeX = swayWave * (2.5 + amp * 3.5) * motionScale;
  const headTurn = Math.sin(t * 0.022) * (0.045 + amp * 0.05) * motionScale;

  return {
    breed,
    elapsed,
    audioElapsed: t,
    amp,
    standMix,
    crouch,
    headTiltBack,
    headTurn,
    eyeOpen,
    gazeX,
    mouthOpen,
    headGrab,
    bodyBob,
    bellySquish,
    shakeX,
    reducedMotion,
  };
}

export class NaiwaLaugh {
  private play: { start: number } | undefined;

  get playing(): boolean {
    return this.play !== undefined;
  }

  get audioStart(): number | null {
    return this.play ? this.play.start + LAUGH_TIMELINE.audioOffset : null;
  }

  start(now: number): void {
    this.play = { start: now };
  }

  stop(): void {
    this.play = undefined;
  }

  toggle(now: number): boolean {
    if (this.play && now - this.play.start > 350) {
      this.play = undefined;
      return false;
    }
    this.play = { start: now };
    return true;
  }

  frame(breed: string, now: number, reducedMotion = false): LaughFrame | null {
    if (!this.play) return null;
    const elapsed = now - this.play.start;
    if (elapsed >= LAUGH_TIMELINE.end) {
      this.play = undefined;
      return null;
    }
    return computeLaughFrame(breed, elapsed, reducedMotion);
  }
}

// ---------------- 绘制工具 ----------------

function drawFourFingerHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  flipX: number,
  palette: NaiwaPalette,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flipX, 1);

  // 掌心到四根圆手指
  ctx.beginPath();
  ctx.moveTo(-8, -7);
  ctx.quadraticCurveTo(4, -10, 12, -8); // 拇指/上指
  ctx.quadraticCurveTo(17, -6.5, 16, -3.5);
  ctx.quadraticCurveTo(19, -2, 18, 1); // 食指
  ctx.quadraticCurveTo(19.5, 3, 17, 5); // 中指
  ctx.quadraticCurveTo(16, 8, 11, 7.5); // 无名/小指
  ctx.quadraticCurveTo(2, 9, -8, 7);
  ctx.closePath();

  const hg = ctx.createLinearGradient(-8, 0, 18, 0);
  hg.addColorStop(0, palette.limbTip);
  hg.addColorStop(1, palette.limbDark);
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = palette.limbDark;
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // 手指缝阴影线
  ctx.strokeStyle = "rgba(28, 24, 18, 0.5)";
  ctx.lineWidth = 1.0;
  for (const fy of [-3.5, 0.5, 4.2]) {
    ctx.beginPath();
    ctx.moveTo(6, fy);
    ctx.lineTo(15.5, fy + (fy > 0 ? 0.8 : -0.4));
    ctx.stroke();
  }
  ctx.restore();
}

function drawLaughArm(
  ctx: CanvasRenderingContext2D,
  shoulder: Pt,
  elbow: Pt,
  hand: Pt,
  handAngle: number,
  side: -1 | 1,
  palette: NaiwaPalette,
): void {
  // 粗胖上臂+前臂渐变到腕部
  const dx = hand[0] - elbow[0];
  const dy = hand[1] - elbow[1];
  const len = Math.hypot(dx, dy) || 1;
  const dir: Pt = [dx / len, dy / len];
  const n: Pt = [-dir[1] * side, dir[0] * side];

  const sdx = elbow[0] - shoulder[0];
  const sdy = elbow[1] - shoulder[1];
  const slen = Math.hypot(sdx, sdy) || 1;
  const sn: Pt = [(-sdy / slen) * side, (sdx / slen) * side];

  const armW0 = 14;
  const armWe = 14;
  const armW1 = 9.5;

  const p0Out: Pt = [shoulder[0] + sn[0] * armW0, shoulder[1] + sn[1] * armW0];
  const p0In: Pt = [shoulder[0] - sn[0] * armW0, shoulder[1] - sn[1] * armW0];
  const eOut: Pt = [elbow[0] + n[0] * armWe, elbow[1] + n[1] * armWe];
  const eIn: Pt = [elbow[0] - n[0] * armWe, elbow[1] - n[1] * armWe];
  const hOut: Pt = [hand[0] + n[0] * armW1, hand[1] + n[1] * armW1];
  const hIn: Pt = [hand[0] - n[0] * armW1, hand[1] - n[1] * armW1];

  const armPath = new Path2D();
  armPath.moveTo(...p0Out);
  armPath.quadraticCurveTo(...eOut, ...hOut);
  armPath.lineTo(...hIn);
  armPath.quadraticCurveTo(...eIn, ...p0In);
  armPath.closePath();

  const armGrad = ctx.createLinearGradient(shoulder[0], shoulder[1], hand[0], hand[1]);
  armGrad.addColorStop(0, palette.bodyTop);
  armGrad.addColorStop(0.28, palette.bodyMid);
  armGrad.addColorStop(0.58, palette.bodyLow);
  armGrad.addColorStop(0.82, palette.limbTip);
  armGrad.addColorStop(1, palette.limbDark);
  ctx.fillStyle = armGrad;
  ctx.fill(armPath);

  const edgeGrad = ctx.createLinearGradient(shoulder[0], shoulder[1], hand[0], hand[1]);
  edgeGrad.addColorStop(0, "rgba(0,0,0,0)");
  edgeGrad.addColorStop(0.32, "rgba(0,0,0,0)");
  edgeGrad.addColorStop(0.52, palette.edge);
  edgeGrad.addColorStop(0.85, palette.limbDark);
  ctx.strokeStyle = edgeGrad;
  ctx.lineWidth = 1.25;
  ctx.stroke(armPath);

  drawFourFingerHand(ctx, hand[0], hand[1], handAngle, -side, palette);
}

/** 绘制站立狂笑中的奶蛙主体 */
function drawStandingLaughBody(ctx: CanvasRenderingContext2D, f: LaughFrame, palette: NaiwaPalette): void {
  const crouchDrop = f.crouch * 22;
  const bob = f.bodyBob;
  const hipY = -36 + crouchDrop * 0.45 + bob * 0.35;
  const waistY = -102 + crouchDrop * 0.8 + bob * 0.7;
  const shoulderY = -172 + crouchDrop + bob;
  const headCenterY = -212 + crouchDrop * 1.1 - f.headTiltBack * 12 + bob;

  ctx.save();
  ctx.translate(231 + f.shakeX, 336);

  // 1) 右臀侧深色小尾凸
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(58, hipY - 8);
  ctx.bezierCurveTo(78, hipY - 12, 87, hipY + 4, 78, hipY + 14);
  ctx.bezierCurveTo(71, hipY + 19, 58, hipY + 18, 52, hipY + 14);
  ctx.closePath();
  const tg = ctx.createLinearGradient(54, hipY - 6, 84, hipY + 14);
  tg.addColorStop(0, palette.bodyLow);
  tg.addColorStop(0.5, palette.limbTip);
  tg.addColorStop(1, palette.limbDark);
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  // 2) 双腿与站立蹼足（随 crouch 屈膝外扩）
  const legSpread = 34 + f.crouch * 7;
  const kneeX = 46 + f.crouch * 12;
  const kneeY = -28 + crouchDrop * 0.35;
  for (const side of [-1, 1] as const) {
    drawNaiwaFoot(ctx, side * legSpread, -3, side, palette, 1.05);

    const leg = new Path2D();
    leg.moveTo(side * (legSpread - 12), -6);
    leg.quadraticCurveTo(side * (kneeX - 18), kneeY, side * (legSpread - 16), hipY - 12);
    leg.lineTo(side * (legSpread + 18), hipY - 6);
    leg.quadraticCurveTo(side * (kneeX + 16), kneeY + 2, side * (legSpread + 11), -6);
    leg.closePath();
    const lg = ctx.createLinearGradient(0, hipY, 0, -4);
    lg.addColorStop(0, palette.bodyLow);
    lg.addColorStop(0.75, palette.bodyLow);
    lg.addColorStop(1, palette.limbTip);
    ctx.fillStyle = lg;
    ctx.fill(leg);
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 1.1;
    ctx.stroke(leg);
  }

  // 3) 胖梨形躯干 + 与狂笑头部接缝精确对齐（无断层）
  const leanX = f.crouch * 4 * Math.sin(f.elapsed * 0.015);
  const cosHT = Math.cos(f.headTurn);
  const sinHT = Math.sin(f.headTurn);
  const headX = leanX * 0.6;
  const headY = headCenterY;
  const headJoint = (lx: number, ly: number): Pt => [
    headX + lx * cosHT - ly * sinHT,
    headY + lx * sinHT + ly * cosHT,
  ];
  const neckL = headJoint(-46, 22);
  const neckR = headJoint(46, 22);

  const torsoOutline = new Path2D();
  torsoOutline.moveTo(...neckL);
  torsoOutline.bezierCurveTo(-56, shoulderY + 8, -76, waistY - 10, -76, waistY + 28);
  torsoOutline.bezierCurveTo(-76, hipY + 6, -54, hipY + 22, 0, hipY + 24);
  torsoOutline.bezierCurveTo(54, hipY + 22, 76, hipY + 6, 76, waistY + 28);
  torsoOutline.bezierCurveTo(76, waistY - 10, 56, shoulderY + 8, ...neckR);

  const body = new Path2D(torsoOutline);
  body.quadraticCurveTo(headX, headY - 8, ...neckL);
  body.closePath();

  const unifiedGrad = ctx.createLinearGradient(0, headCenterY - 56, 0, hipY + 24);
  unifiedGrad.addColorStop(0, palette.bodyTop);
  unifiedGrad.addColorStop(0.32, palette.bodyTop);
  unifiedGrad.addColorStop(0.62, palette.bodyMid);
  unifiedGrad.addColorStop(1, palette.bodyLow);
  ctx.fillStyle = unifiedGrad;
  ctx.fill(body);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.25;
  ctx.stroke(torsoOutline);

  // 4) 圆鼓鼓的奶白大肚皮（随笑声弹跳挤压）
  const bellyY = lerp(waistY + 12, hipY - 14, 0.42) + f.amp * 2.5;
  const bellyRx = 64 * (1 + f.bellySquish);
  const bellyRy = 58 * (1 - f.bellySquish * 0.75);
  ctx.save();
  ctx.clip(body);
  const bellyGrad = ctx.createRadialGradient(0, bellyY - 18, 12, 0, bellyY + 8, 72);
  bellyGrad.addColorStop(0, palette.bellyInner);
  bellyGrad.addColorStop(0.76, palette.bellyOuter);
  bellyGrad.addColorStop(1, palette.bellyOuter);
  ctx.beginPath();
  ctx.ellipse(0, bellyY, bellyRx, bellyRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = bellyGrad;
  ctx.fill();
  ctx.restore();

  // 5) 狂笑头部（支持大幅后仰仰天笑 & 前倾俯身笑）
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(f.headTurn);

  const headScaleY = 1 - Math.max(0, f.headTiltBack) * 0.08;
  const headRim = new Path2D();
  headRim.moveTo(-46, 22);
  headRim.bezierCurveTo(-50, -14, -36, -54 * headScaleY, 0, -56 * headScaleY);
  headRim.bezierCurveTo(36, -54 * headScaleY, 50, -14, 46, 22);

  const headPath = new Path2D(headRim);
  headPath.bezierCurveTo(26, 36, -26, 36, -46, 22);
  headPath.closePath();

  const hg = ctx.createLinearGradient(0, -56, 0, hipY + 24 - headCenterY);
  hg.addColorStop(0, palette.bodyTop);
  hg.addColorStop(0.32, palette.bodyTop);
  hg.addColorStop(0.62, palette.bodyMid);
  hg.addColorStop(1, palette.bodyLow);
  ctx.fillStyle = hg;
  ctx.fill(headPath);

  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.25;
  ctx.stroke(headRim);

  // 仰天抬头时脸部整体上移
  const faceShiftY = -f.headTiltBack * 20;

  // 眼睛：笑眯眯弯缝 vs 睁大绿框圆眼
  const eyeY = -18 + faceShiftY;
  for (const side of [-1, 1] as const) {
    const ex = side * 21.5;
    if (f.eyeOpen < 0.22) {
      ctx.beginPath();
      const arch = f.headTiltBack > 0.2 ? -6.5 : -4.8;
      ctx.moveTo(ex - 9.5, eyeY + 2);
      ctx.quadraticCurveTo(ex, eyeY + arch, ex + 9.5, eyeY + 2);
      ctx.strokeStyle = palette.pupil;
      ctx.lineWidth = 3.0;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex + side * 9, eyeY + 1);
      ctx.lineTo(ex + side * 12.5, eyeY + 3.5);
      ctx.strokeStyle = "rgba(60, 40, 10, 0.45)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(ex, eyeY);
      ctx.scale(1, Math.min(1, f.eyeOpen));
      const irisGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, 11.2);
      irisGrad.addColorStop(0, palette.iris);
      irisGrad.addColorStop(0.75, palette.iris);
      irisGrad.addColorStop(1, palette.irisRim);
      ctx.beginPath();
      ctx.ellipse(0, 0, 10.6, 10.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = irisGrad;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(f.gazeX * 3.0, 0.5, 5.4, 5.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = palette.pupil;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(f.gazeX * 3.0 - 1.8, -1.6, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.fill();
      ctx.restore();
    }
  }

  // 张大狂笑嘴巴：深红黑口腔 + 舌头 + 上下两排白牙
  const mouthY = 6 + faceShiftY * 0.92;
  const mouthW = 24 + f.mouthOpen * 8;
  const mouthH = 12 + f.mouthOpen * 19;

  ctx.save();
  ctx.translate(0, mouthY);

  const mouthPath = new Path2D();
  mouthPath.moveTo(-mouthW, -mouthH * 0.25);
  mouthPath.quadraticCurveTo(0, -mouthH * 0.68, mouthW, -mouthH * 0.25);
  mouthPath.bezierCurveTo(mouthW + 3, mouthH * 0.45, mouthW * 0.6, mouthH, 0, mouthH);
  mouthPath.bezierCurveTo(-mouthW * 0.6, mouthH, -mouthW - 3, mouthH * 0.45, -mouthW, -mouthH * 0.25);
  mouthPath.closePath();

  ctx.fillStyle = palette.mouthDark;
  ctx.fill(mouthPath);

  ctx.save();
  ctx.clip(mouthPath);

  ctx.beginPath();
  ctx.ellipse(0, mouthH * 0.72, mouthW * 0.64, mouthH * 0.48, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.tongue;
  ctx.fill();

  const toothCount = 7;
  ctx.fillStyle = "#fbf8f2";
  ctx.beginPath();
  ctx.moveTo(-mouthW, -mouthH * 0.7);
  ctx.lineTo(mouthW, -mouthH * 0.7);
  ctx.lineTo(mouthW, -mouthH * 0.12);
  for (let i = toothCount; i >= 0; i--) {
    const tx = lerp(-mouthW * 0.88, mouthW * 0.88, i / toothCount);
    const ty = -mouthH * 0.24 + (i % 2 === 0 ? 0 : 4.2);
    ctx.lineTo(tx, ty);
  }
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-mouthW, mouthH * 1.1);
  ctx.lineTo(mouthW, mouthH * 1.1);
  ctx.lineTo(mouthW * 0.85, mouthH * 0.78);
  for (let i = toothCount; i >= 0; i--) {
    const tx = lerp(-mouthW * 0.82, mouthW * 0.82, i / toothCount);
    const ty = mouthH * 0.82 - (i % 2 === 0 ? 3.5 : 0);
    ctx.lineTo(tx, ty);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.6;
  ctx.stroke(mouthPath);
  ctx.restore();

  ctx.restore(); // 结束 headCenterY 变换

  // 6) 双臂动画：在「双手捂肚拍打」与「双手高举抱头」之间平滑过渡
  for (const side of [-1, 1] as const) {
    const shoulder: Pt = [side * 42 + leanX * 0.4, shoulderY + 18];

    const bellySlap = Math.sin(f.elapsed * 0.032 + (side > 0 ? 0.5 : 0)) * (3.5 * f.amp);
    const bellyElbow: Pt = [side * 86, waistY - 8 + crouchDrop * 0.3];
    const bellyHand: Pt = [side * 34, bellyY - 4 + bellySlap];
    const bellyAngle = side * -0.18;

    const headShake = Math.sin(f.elapsed * 0.04) * 3.5 * f.amp;
    const headElbow: Pt = [side * 96, headCenterY + 26];
    const headHand: Pt = [side * 44, headCenterY - 26 + headShake];
    const headAngle = side * 1.12;

    const elbow: Pt = [
      lerp(bellyElbow[0], headElbow[0], f.headGrab),
      lerp(bellyElbow[1], headElbow[1], f.headGrab),
    ];
    const hand: Pt = [
      lerp(bellyHand[0], headHand[0], f.headGrab),
      lerp(bellyHand[1], headHand[1], f.headGrab),
    ];
    const angle = lerp(bellyAngle, headAngle, f.headGrab);

    drawLaughArm(ctx, shoulder, elbow, hand, angle, side, palette);
  }

  ctx.restore();
}

export function drawLaughBack(
  ctx: CanvasRenderingContext2D,
  frame: LaughFrame,
  pose: Pose,
  palette?: NaiwaPalette,
): void {
  const pal = palette ?? naiwaPaletteOf(frame.breed);
  if (frame.standMix < 0.98) {
    ctx.save();
    ctx.globalAlpha *= 1 - frame.standMix;
    drawSittingNaiwaBack(ctx, pose, pal);
    ctx.restore();
  }
  if (frame.standMix > 0.02) {
    drawShadow(ctx, { x: 231 + frame.shakeX, y: 334, rx: 72, ry: 7, alpha: 0.24 * frame.standMix });
  }
}

export function drawLaughFront(
  ctx: CanvasRenderingContext2D,
  frame: LaughFrame,
  pose: Pose,
  palette?: NaiwaPalette,
): void {
  const pal = palette ?? naiwaPaletteOf(frame.breed);
  if (frame.standMix < 0.98) {
    ctx.save();
    ctx.globalAlpha *= 1 - frame.standMix;
    drawSittingNaiwaFront(ctx, pose, pal);
    ctx.restore();
  }
  if (frame.standMix > 0.02) {
    ctx.save();
    ctx.globalAlpha *= frame.standMix;
    drawStandingLaughBody(ctx, frame, pal);
    ctx.restore();
  }
}

export function laughHitRegions(frame: LaughFrame): EllipseRegion[] {
  const crouchDrop = frame.crouch * 20;
  return [
    {
      x: 170 + frame.shakeX,
      y: 72 + crouchDrop - frame.headTiltBack * 10,
      width: 122,
      height: 112,
      kind: "ellipse",
    },
    {
      x: 136 + frame.shakeX,
      y: 162 + crouchDrop * 0.6,
      width: 190,
      height: 176,
      kind: "ellipse",
    },
  ];
}
