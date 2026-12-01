// 奶蛙换岗交接动画：新奶蛙从左侧摇摇摆摆走入 → 面对面挥手打招呼 → 原奶蛙从右侧离场 → 新奶蛙落座办公

import type { EllipseRegion } from "../../../types/protocol";
import type { Pose } from "../../pose/pose";
import { CANVAS_WIDTH } from "../../scene/layout";
import { drawShadow } from "../../scene/shadow";
import { naiwaPaletteOf, type NaiwaPalette } from "./palette";
import { drawNaiwaArmGeometry, drawNaiwaFoot, drawSittingNaiwaBack, drawSittingNaiwaFront } from "./sitting";
import { lerp, norm, screenToWorld, smooth, type Pt } from "./shared";

export const HANDOVER_TIMELINE = {
  approachEnd: 2000, // 新奶蛙从左侧走近
  greetEnd: 3500, // 两只奶蛙面对面挥手
  exitEnd: 5100, // 原奶蛙从右侧离场
  walkEnd: 5750, // 新奶蛙走到桌前中央
  sitEnd: 6250, // 落座并混入实时姿态
  end: 6250,
} as const;

export const NAIWA_HANDOVER_TIMELINE = HANDOVER_TIMELINE;

export interface WalkNaiwa {
  breed: string;
  palette?: NaiwaPalette;
  x: number;
  y: number;
  waddle: number;
  bob: number;
  step: number;
  stride: number;
  lookX: number;
  wave: number;
  happy: boolean;
  sitMix: number;
}

export interface NaiwaHandoverFrame {
  resident: WalkNaiwa | null;
  visitor: WalkNaiwa;
  leftEdge: number;
  rightEdge: number;
}

export type HandoverFrame = NaiwaHandoverFrame;

export function handoverPoses(from: string, to: string, elapsed: number, scale: number): NaiwaHandoverFrame {
  const T = HANDOVER_TIMELINE;
  const pApproach = smooth(norm(elapsed, 0, T.approachEnd));
  const pGreet = norm(elapsed, T.approachEnd, T.greetEnd);
  const pExit = smooth(norm(elapsed, T.greetEnd, T.exitEnd));
  const pWalkDesk = smooth(norm(elapsed, T.greetEnd + 220, T.walkEnd));
  const pSit = smooth(norm(elapsed, T.walkEnd, T.sitEnd));

  const leftEdge = Math.max(-52, screenToWorld({ x: 4, y: 0 }, scale).x);
  const rightEdge = Math.min(518, screenToWorld({ x: CANVAS_WIDTH - 6, y: 0 }, scale).x);

  const vStartX = leftEdge - 95;
  const vWaitX = 132;
  const vX = lerp(lerp(vStartX, vWaitX, pApproach), 231, pWalkDesk);
  const vStride = Math.sin(Math.PI * pApproach) + 0.85 * Math.sin(Math.PI * pWalkDesk);
  const vStep = (pApproach * 3.5 + pWalkDesk * 2.0) * Math.PI * 2;
  const vWave = pGreet > 0 && pGreet < 1 ? Math.sin(Math.PI * pGreet) * (0.75 + 0.25 * Math.sin(pGreet * Math.PI * 5)) : 0;

  const visitor: WalkNaiwa = {
    breed: to,
    x: vX,
    y: 332,
    waddle: Math.sin(vStep) * 0.075 * vStride,
    bob: -Math.abs(Math.sin(vStep)) * 5.5 * vStride,
    step: vStep,
    stride: vStride,
    lookX: lerp(1, 0, pWalkDesk),
    wave: vWave,
    happy: pGreet > 0.1 && pGreet < 0.95,
    sitMix: pSit,
  };

  let resident: WalkNaiwa | null = null;
  if (pExit < 1) {
    const rX = lerp(231, rightEdge + 105, pExit);
    const rStride = Math.sin(Math.PI * pExit);
    const rStep = pExit * 4.5 * Math.PI * 2;
    const rLook = pApproach < 1 ? -pApproach : lerp(-1, 1, Math.min(1, pExit * 2));
    resident = {
      breed: from,
      x: rX,
      y: 332,
      waddle: Math.sin(rStep) * 0.075 * rStride,
      bob: -Math.abs(Math.sin(rStep)) * 5.5 * rStride,
      step: rStep,
      stride: rStride,
      lookX: rLook,
      wave: vWave * 0.9,
      happy: pGreet > 0.1 && pGreet < 0.95,
      sitMix: 0,
    };
  }

  return { resident, visitor, leftEdge, rightEdge };
}

export const naiwaHandoverPoses = handoverPoses;

export class NaiwaHandover {
  chosen = "naiwa";
  play: { from: string; to: string; start: number } | undefined;

  get playing(): boolean {
    return this.play !== undefined;
  }

  select(breed: string, now: number, animate: boolean): void {
    const prev = this.chosen;
    this.chosen = breed;
    if (!animate || breed === prev) {
      if (!animate) this.play = undefined;
      return;
    }
    if (!this.play) {
      this.play = { from: prev, to: breed, start: now };
    }
  }

  debugFrame(from: string, to: string, t: number, scale: number): NaiwaHandoverFrame {
    return handoverPoses(from, to, Math.max(0, Math.min(HANDOVER_TIMELINE.end, t)), scale);
  }

  frame(now: number, scale: number): NaiwaHandoverFrame | null {
    const s = this.play;
    if (!s) return null;
    const elapsed = now - s.start;
    if (elapsed < HANDOVER_TIMELINE.end) {
      return handoverPoses(s.from, s.to, elapsed, scale);
    }
    this.play = undefined;
    if (this.chosen !== s.to) {
      this.play = { from: s.to, to: this.chosen, start: now };
      return handoverPoses(s.to, this.chosen, 0, scale);
    }
    return null;
  }
}

export function drawWalkingNaiwa(
  ctx: CanvasRenderingContext2D,
  p: WalkNaiwa,
  paletteOverride?: NaiwaPalette,
): void {
  const palette = paletteOverride ?? p.palette ?? naiwaPaletteOf(p.breed);
  ctx.save();
  ctx.translate(p.x, p.y + p.bob);
  ctx.rotate(p.waddle);

  // 左右蹼足迈步
  const footL = Math.max(0, Math.sin(p.step)) * 6 * p.stride;
  const footR = Math.max(0, -Math.sin(p.step)) * 6 * p.stride;
  drawNaiwaFoot(ctx, -32, -2 - footL, -1, palette, 0.96);
  drawNaiwaFoot(ctx, 32, -2 - footR, 1, palette, 0.96);

  // 右侧小尾凸
  ctx.beginPath();
  ctx.moveTo(58, -36);
  ctx.bezierCurveTo(75, -39, 82, -23, 73, -13);
  ctx.bezierCurveTo(67, -8, 57, -7, 51, -10);
  ctx.closePath();
  const tg = ctx.createLinearGradient(51, -36, 80, -12);
  tg.addColorStop(0, palette.bodyLow);
  tg.addColorStop(0.55, palette.limbTip);
  tg.addColorStop(1, palette.limbDark);
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 胖梨形躯干（接缝点与头部左右边缘 -44,-190 / 44,-190 精确对齐，共色无断层）
  const torsoOutline = new Path2D();
  torsoOutline.moveTo(-44, -190);
  torsoOutline.bezierCurveTo(-53, -158, -74, -118, -76, -68);
  torsoOutline.bezierCurveTo(-78, -28, -68, -8, -48, -1);
  torsoOutline.bezierCurveTo(-22, 4, 22, 4, 48, -1);
  torsoOutline.bezierCurveTo(68, -8, 78, -28, 76, -68);
  torsoOutline.bezierCurveTo(74, -118, 53, -158, 44, -190);

  const body = new Path2D(torsoOutline);
  body.quadraticCurveTo(0, -206, -44, -190);
  body.closePath();

  const unifiedGrad = ctx.createLinearGradient(0, -255, 0, 4);
  unifiedGrad.addColorStop(0, palette.bodyTop);
  unifiedGrad.addColorStop(0.32, palette.bodyTop);
  unifiedGrad.addColorStop(0.62, palette.bodyMid);
  unifiedGrad.addColorStop(1, palette.bodyLow);
  ctx.fillStyle = unifiedGrad;
  ctx.fill(body);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.25;
  ctx.stroke(torsoOutline);

  // 奶白圆肚皮
  ctx.save();
  ctx.clip(body);
  const bellyGrad = ctx.createRadialGradient(0, -102, 10, 0, -78, 70);
  bellyGrad.addColorStop(0, palette.bellyInner);
  bellyGrad.addColorStop(0.75, palette.bellyOuter);
  bellyGrad.addColorStop(1, palette.bellyOuter);
  ctx.beginPath();
  ctx.ellipse(0, -82, 62, 66, 0, 0, Math.PI * 2);
  ctx.fillStyle = bellyGrad;
  ctx.fill();
  ctx.restore();

  // 圆顶头部（仅描头顶外弧，与躯干完美一体）
  const headCrown = new Path2D();
  headCrown.moveTo(-44, -190);
  headCrown.bezierCurveTo(-48, -220, -35, -252, 0, -255);
  headCrown.bezierCurveTo(35, -252, 48, -220, 44, -190);
  const head = new Path2D(headCrown);
  head.bezierCurveTo(26, -174, -26, -174, -44, -190);
  head.closePath();
  ctx.fillStyle = unifiedGrad;
  ctx.fill(head);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.25;
  ctx.stroke(headCrown);

  // 双眼与笑容
  const lx = p.lookX * 9;
  for (const side of [-1, 1] as const) {
    const ex = side * 20 + lx;
    const ey = -222;
    if (p.happy) {
      ctx.beginPath();
      ctx.moveTo(ex - 7.5, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 5.5, ex + 7.5, ey + 2);
      ctx.strokeStyle = palette.pupil;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(ex, ey, 9.6, 0, Math.PI * 2);
      ctx.fillStyle = palette.iris;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + p.lookX * 2.2, ey, 5.0, 0, Math.PI * 2);
      ctx.fillStyle = palette.pupil;
      ctx.fill();
    }
  }
  const mx = lx * 1.1;
  const my = -202;
  ctx.beginPath();
  ctx.moveTo(mx - 12, my - 1);
  ctx.quadraticCurveTo(mx, my + (p.happy ? 6 : 3.5), mx + 12, my - 1);
  ctx.strokeStyle = palette.pupil;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // 双臂摆动 / 挥手（肩锚点内嵌躯干，外切线随手势方向插值）
  const flap = Math.sin(p.step) * 14 * p.stride;
  const lStart: Pt = [-52, -152];
  const lTip: Pt = [-50 - Math.abs(flap) * 0.45, -52 + flap];
  const lCtrl: Pt = [-82 - Math.abs(flap) * 0.4, -100];
  drawNaiwaArmGeometry(ctx, lStart, lCtrl, lTip, 0, palette, "left", {
    outer: [-54, -158],
    outerTangent: [lerp(-54, lCtrl[0], 0.36) - 3, lerp(-158, lCtrl[1], 0.36)],
    inner: [-44, -138],
    rootMid: [-49, -160],
  });

  const rStart: Pt = [52, -152];
  const theta = lerp(1.58, -1.05, p.wave);
  const armLen = lerp(104, 82, p.wave);
  const rTip: Pt = [
    rStart[0] + Math.cos(theta) * armLen + Math.abs(flap) * 0.4 * (1 - p.wave),
    rStart[1] + Math.sin(theta) * armLen - flap * (1 - p.wave),
  ];
  const rCtrl: Pt = [
    rStart[0] + Math.cos(theta + 0.25) * (armLen * 0.58),
    rStart[1] + Math.sin(theta + 0.25) * (armLen * 0.58),
  ];
  drawNaiwaArmGeometry(ctx, rStart, rCtrl, rTip, 0, palette, "right", {
    outer: [54, -158],
    outerTangent: [lerp(54, rCtrl[0], 0.36) + 3, lerp(-158, rCtrl[1], 0.36)],
    inner: [44, -138],
    rootMid: [49, -160],
  });

  ctx.restore();
}

export function drawNaiwaHandoverBack(
  ctx: CanvasRenderingContext2D,
  frame: NaiwaHandoverFrame,
  pose: Pose,
  resolvePalette: (breed: string) => NaiwaPalette = naiwaPaletteOf,
): void {
  if (frame.resident) {
    drawShadow(ctx, { x: frame.resident.x, y: 334, rx: 68, ry: 6, alpha: 0.2 });
  }
  drawShadow(ctx, { x: frame.visitor.x, y: 334, rx: 68, ry: 6, alpha: 0.2 });

  if (frame.visitor.sitMix > 0.02) {
    ctx.save();
    ctx.globalAlpha *= frame.visitor.sitMix;
    drawSittingNaiwaBack(ctx, pose, frame.visitor.palette ?? resolvePalette(frame.visitor.breed));
    ctx.restore();
  }
}

export function drawNaiwaHandoverFront(
  ctx: CanvasRenderingContext2D,
  frame: NaiwaHandoverFrame,
  pose: Pose,
  resolvePalette: (breed: string) => NaiwaPalette = naiwaPaletteOf,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(frame.leftEdge - 10, -80, frame.rightEdge - frame.leftEdge + 20, 560);
  ctx.clip();

  if (frame.resident) {
    drawWalkingNaiwa(
      ctx,
      frame.resident,
      frame.resident.palette ?? resolvePalette(frame.resident.breed),
    );
  }

  if (frame.visitor.sitMix < 0.98) {
    ctx.save();
    ctx.globalAlpha *= 1 - frame.visitor.sitMix;
    drawWalkingNaiwa(
      ctx,
      frame.visitor,
      frame.visitor.palette ?? resolvePalette(frame.visitor.breed),
    );
    ctx.restore();
  }

  if (frame.visitor.sitMix > 0.02) {
    ctx.save();
    ctx.globalAlpha *= frame.visitor.sitMix;
    drawSittingNaiwaFront(ctx, pose, frame.visitor.palette ?? resolvePalette(frame.visitor.breed));
    ctx.restore();
  }

  ctx.restore();
}

export const drawHandoverBack = drawNaiwaHandoverBack;
export const drawHandoverFront = drawNaiwaHandoverFront;

export function naiwaHandoverHitRegions(frame: NaiwaHandoverFrame): EllipseRegion[] {
  const regions: EllipseRegion[] = [];
  for (const p of [frame.resident, frame.visitor]) {
    if (!p) continue;
    regions.push({
      x: p.x - 56,
      y: p.y + p.bob - 256,
      width: 112,
      height: 110,
      kind: "ellipse",
    });
    regions.push({
      x: p.x - 76,
      y: p.y + p.bob - 166,
      width: 152,
      height: 168,
      kind: "ellipse",
    });
  }
  return regions;
}

export const handoverHitRegions = naiwaHandoverHitRegions;
