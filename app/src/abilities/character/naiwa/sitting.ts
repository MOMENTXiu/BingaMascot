// 奶蛙坐姿渲染器
// 两层绘制与主渲染器 z 序一致:Back = 小尾凸+梨形胖身+奶白大肚皮+蛙脚丫(键盘/鼠标之下),Front = 双臂+深灰四指蛙爪+蛙头(键盘/鼠标之上)

import type { Pose } from "../../pose/pose";
import { PAW_REST } from "../../scene/layout";
import { naiwaPaletteOf, type NaiwaPalette } from "./palette";
import {
  bodyPoint,
  bodyShiftAt,
  headNeckSeam,
  lerp,
  shoulderOf,
  type Pt,
} from "./shared";

function resolvePalette(paletteOrBreed: NaiwaPalette | string): NaiwaPalette {
  return typeof paletteOrBreed === "string" ? naiwaPaletteOf(paletteOrBreed) : paletteOrBreed;
}

function ellipseFill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient,
  rot = 0,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** 奶蛙身侧后方的深色短尾凸（站起转身时可见的小尾巴） */
export function drawNaiwaTail(ctx: CanvasRenderingContext2D, pose: Pose, palette: NaiwaPalette): void {
  const sway = pose.tail * 0.14;
  const [tx, ty] = bodyShiftAt(pose, 302);
  ctx.beginPath();
  ctx.moveTo(298 + tx, 294 + ty);
  ctx.bezierCurveTo(314 + tx, 292 + sway, 321 + tx, 302 + sway, 316 + tx, 314 + sway * 0.6);
  ctx.bezierCurveTo(311 + tx, 321 + sway * 0.4, 300 + tx, 323 + ty, 294 + tx, 320 + ty);
  ctx.closePath();
  const grad = ctx.createLinearGradient(294 + tx, 294 + ty, 319 + tx, 318 + ty);
  grad.addColorStop(0, palette.bodyLow);
  grad.addColorStop(0.55, palette.limbTip);
  grad.addColorStop(1, palette.limbDark);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

/** 奶蛙三趾蹼足（暗灰橄榄渐变，蹲坐时从肚皮两侧微微探出） */
export function drawNaiwaFoot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: -1 | 1,
  palette: NaiwaPalette,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.beginPath();
  ctx.moveTo(-10, -5);
  ctx.quadraticCurveTo(0, -6, 9, -2);
  ctx.quadraticCurveTo(18, 1, 18, 5.5);
  ctx.quadraticCurveTo(11, 7.5, 5, 5.5);
  ctx.quadraticCurveTo(9, 10, 4.5, 11.5);
  ctx.quadraticCurveTo(-1, 11.5, -3.5, 7);
  ctx.quadraticCurveTo(-7, 11, -12, 9.5);
  ctx.quadraticCurveTo(-15, 7, -10.5, 3);
  ctx.quadraticCurveTo(-13, -2, -10, -5);
  ctx.closePath();

  const g = ctx.createLinearGradient(-10, -6, 14, 10);
  g.addColorStop(0, palette.bodyLow);
  g.addColorStop(0.45, palette.limbTip);
  g.addColorStop(1, palette.limbDark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = palette.limbDark;
  ctx.lineWidth = 1.0;
  ctx.stroke();
  ctx.restore();
}

/** 统一的全身纵向渐变（头、身、肩使用同一套世界高度标尺，接缝处色值完全一致） */
function makeUnifiedBodyGrad(ctx: CanvasRenderingContext2D, topY: number, palette: NaiwaPalette): CanvasGradient {
  const g = ctx.createLinearGradient(0, topY, 0, topY + 260);
  g.addColorStop(0, palette.bodyTop);
  g.addColorStop(0.32, palette.bodyTop);
  g.addColorStop(0.62, palette.bodyMid);
  g.addColorStop(1, palette.bodyLow);
  return g;
}

/** 奶蛙胖梨形躯干 + 大圆奶白肚皮（起点/终点直接对齐头部接缝点，彻底消除转头断层） */
export function drawNaiwaBody(ctx: CanvasRenderingContext2D, pose: Pose, palette: NaiwaPalette): void {
  const pt = (u: number, d: number): Pt => {
    const [dx, dy] = bodyShiftAt(pose, d);
    return [u + dx, d + dy];
  };
  const seam = headNeckSeam(pose);

  // 外轮廓沿头部接缝点 seam.left → 胖圆肩 → 圆大肚腩 → seam.right，仅描躯干外缘不描头内闭口线
  const torsoOutline = new Path2D();
  torsoOutline.moveTo(...seam.left);
  torsoOutline.bezierCurveTo(...pt(178, 158), ...pt(150, 192), ...pt(145, 246));
  torsoOutline.bezierCurveTo(...pt(140, 290), ...pt(154, 323), ...pt(181, 331));
  torsoOutline.bezierCurveTo(...pt(208, 336), ...pt(254, 336), ...pt(281, 331));
  torsoOutline.bezierCurveTo(...pt(308, 323), ...pt(322, 290), ...pt(317, 246));
  torsoOutline.bezierCurveTo(...pt(312, 192), ...pt(284, 158), ...seam.right);

  const bodyFill = new Path2D(torsoOutline);
  bodyFill.quadraticCurveTo(seam.hx, seam.hy - 18, ...seam.left);
  bodyFill.closePath();

  ctx.fillStyle = makeUnifiedBodyGrad(ctx, seam.hy - 51, palette);
  ctx.fill(bodyFill);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.25;
  ctx.stroke(torsoOutline);

  // 奶白大圆肚皮（居中偏下，圆鼓鼓）
  const [bx, by] = pt(231, 250);
  ctx.save();
  ctx.clip(bodyFill);
  const bellyGrad = ctx.createRadialGradient(bx, by - 22, 10, bx, by + 6, 78);
  bellyGrad.addColorStop(0, palette.bellyInner);
  bellyGrad.addColorStop(0.75, palette.bellyOuter);
  bellyGrad.addColorStop(1, palette.bellyOuter);
  ellipseFill(ctx, bx, by, 67, 68, bellyGrad);

  // 肚皮底部与大腿之间的淡淡立体阴影弧
  const [alx, aly] = pt(196, 314);
  const [acx, acy] = pt(231, 324);
  const [arx, ary] = pt(266, 314);
  ctx.beginPath();
  ctx.moveTo(alx, aly);
  ctx.quadraticCurveTo(acx, acy, arx, ary);
  ctx.strokeStyle = "rgba(180, 125, 35, 0.22)";
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.restore();

  // 两只矮胖蛙脚丫
  drawNaiwaFoot(ctx, 186 + pose.trunk.x * 0.05, 329, -1, palette, 0.94);
  drawNaiwaFoot(ctx, 276 + pose.trunk.x * 0.05, 329, 1, palette, 0.94);
}

/** 奶蛙绿框大圆眼（浅绿虹膜 + 纯黑瞳孔 + 微高光；眨眼/睡觉闭合；抚摸弯眼） */
export function drawNaiwaEye(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  pos: Pt,
  scaleX: number,
  scaleY: number,
  palette: NaiwaPalette,
): void {
  ctx.save();
  ctx.translate(pos[0], pos[1]);
  ctx.scale(Math.max(0.2, scaleX), Math.max(0.2, scaleY));

  const open = 1 - pose.closed;
  if (open < 0.14) {
    ctx.beginPath();
    ctx.moveTo(-9, 0.5);
    ctx.quadraticCurveTo(0, 5.5, 9, 0.5);
    ctx.strokeStyle = palette.pupil;
    ctx.lineWidth = 2.3;
    ctx.stroke();
  } else if (pose.petting > 0.35 && !pose.sleeping) {
    ctx.beginPath();
    ctx.moveTo(-8.5, 2.5);
    ctx.quadraticCurveTo(0, -6.2, 8.5, 2.5);
    ctx.strokeStyle = palette.pupil;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  } else {
    ctx.scale(1, open);
    const irisGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, 11.2);
    irisGrad.addColorStop(0, palette.iris);
    irisGrad.addColorStop(0.75, palette.iris);
    irisGrad.addColorStop(1, palette.irisRim);
    ellipseFill(ctx, 0, 0, 10.6, 10.6, irisGrad);
    ctx.strokeStyle = "rgba(45, 100, 45, 0.35)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    const gx = Math.max(-2.8, Math.min(2.8, pose.gaze.x * 0.72));
    const gy = Math.max(-2.6, Math.min(2.6, pose.gaze.y * 0.72));
    ellipseFill(ctx, gx, gy, 5.5, 5.7, palette.pupil);
    ellipseFill(ctx, gx - 1.9, gy - 2.1, 1.5, 1.5, "rgba(255,255,255,0.85)");
  }
  ctx.restore();
}

/** 奶蛙圆顶头部（与躯干接缝严丝合缝，色值完全一致） */
export function drawNaiwaHead(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  paletteOrBreed: NaiwaPalette | string,
  sideProgress = 0,
): void {
  const palette = resolvePalette(paletteOrBreed);
  const seam = headNeckSeam(pose);
  ctx.save();
  ctx.translate(seam.hx, seam.hy);
  ctx.rotate(seam.rot);

  const { project, contour, cy, cp } = seam.proj;
  const cLeft = contour(-45, 6, 0);
  const cRight = contour(45, 6, 0);

  const head = new Path2D();
  head.moveTo(...cLeft);
  head.bezierCurveTo(...contour(-46, -16, -2), ...contour(-34, -49, -5), ...contour(0, -51, -5));
  head.bezierCurveTo(...contour(34, -49, -5), ...contour(46, -16, -2), ...cRight);
  head.bezierCurveTo(...contour(30, 26, 4), ...contour(-30, 26, 4), ...cLeft);
  head.closePath();

  // 与躯干共用同一纵向渐变标尺（本地 y=-51 对应世界 seam.hy-51）
  ctx.fillStyle = makeUnifiedBodyGrad(ctx, -51, palette);
  ctx.fill(head);

  const crownOutline = new Path2D();
  crownOutline.moveTo(...cLeft);
  crownOutline.bezierCurveTo(...contour(-46, -16, -2), ...contour(-34, -49, -5), ...contour(0, -51, -5));
  crownOutline.bezierCurveTo(...contour(34, -49, -5), ...contour(46, -16, -2), ...cRight);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 1.25;
  ctx.stroke(crownOutline);

  const eyeY = -17 + pose.gaze.y * 0.45 + 3.2 * pose.keyboardReady;
  const sinYaw = Math.sin(pose.headYaw);
  for (const side of [-1, 1] as const) {
    const occlude = Math.max(0, side * sinYaw);
    const pos = project(side * 20.5 + pose.turn * 0.35, eyeY, 22 - 15 * occlude);
    const ex = (Math.cos(pose.headYaw + side * 0.24) / Math.cos(0.24)) * (1 - 0.14 * occlude);
    drawNaiwaEye(ctx, pose, pos, ex * (1 - 0.14 * sideProgress), cp, palette);
  }

  if (pose.petting > 0.05 && !pose.sleeping) {
    ctx.save();
    ctx.globalAlpha *= Math.min(0.75, pose.petting * 0.75);
    for (const side of [-1, 1] as const) {
      const [bx, by] = project(side * 27, eyeY + 13, 18);
      ellipseFill(ctx, bx, by, 7.5 * Math.max(0.4, cy), 4.6 * cp, palette.blush);
    }
    ctx.restore();
  }

  const mouthY = 1.5 + pose.gaze.y * 0.4 + 3.5 * pose.keyboardReady;
  const [mx, my] = project(pose.turn * 0.38, mouthY, 28);
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(Math.max(0.45, Math.abs(cy)), Math.max(0.55, cp));

  const activeKey = !pose.sleeping && !pose.paused && !pose.privacy && pose.pressed.size > 0;
  if (activeKey) {
    ctx.beginPath();
    ctx.moveTo(-11, -1.5);
    ctx.quadraticCurveTo(0, 1.5, 11, -1.5);
    ctx.quadraticCurveTo(7, 7.5, 0, 7.5);
    ctx.quadraticCurveTo(-7, 7.5, -11, -1.5);
    ctx.closePath();
    ctx.fillStyle = palette.mouthDark;
    ctx.fill();
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-13.5, -0.5);
    ctx.quadraticCurveTo(0, 4.2, 13.5, -0.5);
    ctx.strokeStyle = palette.pupil;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14.5, -1.2);
    ctx.lineTo(-12.5, 0.2);
    ctx.moveTo(14.5, -1.2);
    ctx.lineTo(12.5, 0.2);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

/** 奶蛙肉肉手臂 + 渐变暗灰四指蛙手（肩锚点全部内嵌在圆肩轮廓内，绝无尖角或断层） */
export function drawNaiwaArm(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  side: "left" | "right",
  paletteOrBreed: NaiwaPalette | string,
): void {
  const palette = resolvePalette(paletteOrBreed);
  const start = shoulderOf(pose, side);
  const s = pose[side];
  const paw: Pt = [s.x, s.y];

  const typingLift = pose.keyboardReady * Math.max(0, Math.min(1, (PAW_REST[side].y - s.y) / 48));
  const grip =
    side === "left" && pose.pointingDevice !== "trackpad"
      ? Math.min(1, pose.mouseReach / 0.85) * Math.max(0, Math.min(1, (start[0] - paw[0] - 8) / 42))
      : 0;

  let control: Pt;
  if (grip > 0) {
    const a = start[0] - paw[0];
    const l = start[1] - paw[1];
    const h = Math.hypot(a, l) || 1;
    const u = 0.2 * Math.sqrt(Math.max(0, 110 * 110 - (h / 2) ** 2));
    control = [(start[0] + paw[0]) / 2 + ((2 * l) / h) * u, (start[1] + paw[1]) / 2 - ((2 * a) / h) * u];
  } else {
    const outward = side === "left" ? -1 : 1;
    control = [
      (start[0] + paw[0]) / 2 + outward * (24 + 12 * typingLift),
      (start[1] + paw[1]) / 2 + 16 * typingLift,
    ];
  }

  // 外肩锚点紧贴躯干斜坡内部，内腋锚点深嵌腹侧，外切线随手臂实际方向插值，彻底杜绝肩角突出
  const outerAnchor = bodyPoint(pose, side === "left" ? 171 : 291, 176);
  const innerAnchor = bodyPoint(pose, side === "left" ? 186 : 276, 198);
  const rootMid = bodyPoint(pose, side === "left" ? 178 : 284, 176);
  const outward = side === "left" ? -1 : 1;
  const outerTangent: Pt = [
    lerp(outerAnchor[0], control[0], 0.36) + outward * 1.5,
    lerp(outerAnchor[1], control[1], 0.36),
  ];

  drawNaiwaArmGeometry(ctx, start, control, paw, grip, palette, side, {
    outer: outerAnchor,
    outerTangent,
    inner: innerAnchor,
    rootMid,
  });
}

/**
 * 绘制奶蛙饱满肉臂 + 腕部渐变为暗灰橄榄色四指蛙爪
 */
export function drawNaiwaArmGeometry(
  ctx: CanvasRenderingContext2D,
  start: Pt,
  control: Pt,
  tip: Pt,
  grip: number,
  palette: NaiwaPalette,
  side?: "left" | "right",
  anchors?: { outer: Pt; outerTangent: Pt; inner: Pt; rootMid: Pt },
): void {
  const dx2 = tip[0] - control[0];
  const dy2 = tip[1] - control[1];
  const len2 = Math.hypot(dx2, dy2) || 1;
  const dir2: Pt = [dx2 / len2, dy2 / len2];

  const isLeft = side ? side === "left" : tip[0] < start[0];
  const rawN: Pt = [-dir2[1], dir2[0]];
  const sign = isLeft ? 1 : -1;
  const outN: Pt = [rawN[0] * sign, rawN[1] * sign];

  const midW = 15.5 + 1.5 * grip;
  const tipW = 8.6 + 1.8 * grip;

  const p0Out: Pt = anchors ? anchors.outer : [start[0] + outN[0] * 13, start[1] + outN[1] * 13];
  const p0In: Pt = anchors ? anchors.inner : [start[0] - outN[0] * 13, start[1] - outN[1] * 13];

  const cOut: Pt = [control[0] + outN[0] * midW, control[1] + outN[1] * midW];
  const cIn: Pt = [control[0] - outN[0] * midW, control[1] - outN[1] * midW];

  const tOut: Pt = [tip[0] + outN[0] * tipW, tip[1] + outN[1] * tipW];
  const tIn: Pt = [tip[0] - outN[0] * tipW, tip[1] - outN[1] * tipW];
  const capReach = 11 + 2 * grip;
  const capOut: Pt = [tOut[0] + dir2[0] * capReach, tOut[1] + dir2[1] * capReach];
  const capIn: Pt = [tIn[0] + dir2[0] * capReach, tIn[1] + dir2[1] * capReach];

  const traceArm = (p: Path2D): void => {
    p.moveTo(...p0Out);
    if (anchors) {
      p.bezierCurveTo(...anchors.outerTangent, ...cOut, ...tOut);
    } else {
      p.quadraticCurveTo(...cOut, ...tOut);
    }
    p.bezierCurveTo(...capOut, ...capIn, ...tIn);
    p.quadraticCurveTo(...cIn, ...p0In);
  };

  // 肩部起点色值对齐躯干肩高处色值（bodyTop→bodyMid 过渡），向下自然渐变为暗灰蛙爪
  const fillPath = new Path2D();
  traceArm(fillPath);
  if (anchors) fillPath.quadraticCurveTo(...anchors.rootMid, ...p0Out);
  fillPath.closePath();

  const armGrad = ctx.createLinearGradient(start[0], start[1], tip[0] + dir2[0] * 8, tip[1] + dir2[1] * 8);
  armGrad.addColorStop(0, palette.bodyTop);
  armGrad.addColorStop(0.28, palette.bodyMid);
  armGrad.addColorStop(0.6, palette.bodyLow);
  armGrad.addColorStop(0.78, palette.limbTip);
  armGrad.addColorStop(1, palette.limbDark);
  ctx.fillStyle = armGrad;
  ctx.fill(fillPath);

  // 开放描边（肩根 0..32% 完全透明，自然融入躯干）
  const outlinePath = new Path2D();
  traceArm(outlinePath);
  const edgeGrad = ctx.createLinearGradient(p0Out[0], p0Out[1], tip[0], tip[1]);
  edgeGrad.addColorStop(0, "rgba(0,0,0,0)");
  edgeGrad.addColorStop(0.32, "rgba(0,0,0,0)");
  edgeGrad.addColorStop(0.52, palette.edge);
  edgeGrad.addColorStop(1, palette.limbDark);
  ctx.strokeStyle = edgeGrad;
  ctx.lineWidth = 1.25;
  ctx.stroke(outlinePath);

  // 爪尖处画 3 个圆润小指缝，体现奶蛙小手特征
  const fingerBase: Pt = [tip[0] + dir2[0] * 4, tip[1] + dir2[1] * 4];
  ctx.save();
  ctx.strokeStyle = "rgba(35, 30, 22, 0.45)";
  ctx.lineWidth = 1.1;
  for (const offset of [-4.0, 0, 4.0]) {
    const fx = fingerBase[0] + outN[0] * offset;
    const fy = fingerBase[1] + outN[1] * offset;
    ctx.beginPath();
    ctx.moveTo(fx - dir2[0] * 2, fy - dir2[1] * 2);
    ctx.lineTo(fx + dir2[0] * 4.5, fy + dir2[1] * 4.5);
    ctx.stroke();
  }
  ctx.restore();
}

// ————————————————————————————— 对外:Back/Front 两层 —————————————————————————————

/** 背层:小尾 + 胖身 + 奶白大肚皮 + 蛙脚(键盘/鼠标之下) */
export function drawSittingNaiwaBack(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  paletteOrBreed: NaiwaPalette | string,
): void {
  const palette = resolvePalette(paletteOrBreed);
  drawNaiwaTail(ctx, pose, palette);
  drawNaiwaBody(ctx, pose, palette);
}

/** 前层:双臂 + 蛙头(键盘/鼠标之上) */
export function drawSittingNaiwaFront(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  paletteOrBreed: NaiwaPalette | string,
): void {
  const palette = resolvePalette(paletteOrBreed);
  drawNaiwaArm(ctx, pose, "left", palette);
  drawNaiwaArm(ctx, pose, "right", palette);
  drawNaiwaHead(ctx, pose, palette);
}
