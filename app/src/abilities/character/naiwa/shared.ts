// 奶蛙渲染共用数学、头空间投影与命中区域

import type { EllipseRegion } from "../../../types/protocol";
import type { Pose } from "../../pose/pose";
import { ANCHOR_X, ANCHOR_Y, GLOBAL_SCALE } from "../../scene/layout";

export type Pt = [number, number];

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function smooth(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function norm(t: number, lo: number, hi: number): number {
  if (hi <= lo) return 0;
  return Math.max(0, Math.min(1, (t - lo) / (hi - lo)));
}

export function screenToWorld(p: { x: number; y: number }, scale: number): { x: number; y: number } {
  const k = scale * GLOBAL_SCALE;
  return { x: (p.x - ANCHOR_X) / k + ANCHOR_X, y: (p.y - ANCHOR_Y) / k + ANCHOR_Y };
}

/** 躯干高度权重:地面 y>=312 钉住,颈 y<=132 全量 */
export function naiwaMt(y: number): number {
  const e = Math.max(0, Math.min(1, (312 - y) / 180));
  return e * (0.8 + 0.2 * e);
}

/** 头组位移 */
export function naiwaKt(pose: Pose): { x: number; y: number } {
  return { x: pose.headLean.x + pose.turn * 1.25, y: pose.headLean.y + pose.gaze.y * 0.6 };
}

/** 头组滚转 */
export function naiwaOe(pose: Pose): number {
  return pose.turn * 0.0075 + pose.headLean.x * 32e-5;
}

/** 躯干与肚皮共用的平滑位移场：在肩颈处与头部自然融合 */
export function bodyShiftAt(pose: Pose, y: number): Pt {
  const kt = naiwaKt(pose);
  const tNeck = smooth(norm(195 - y, 0, 62));
  const mt = naiwaMt(y);
  const nx = lerp(mt * pose.trunk.x, kt.x, tNeck);
  const ny = lerp(mt * (pose.trunk.y + pose.breath), kt.y + pose.breath, tNeck);
  return [nx, ny];
}

/** 统一身体坐标映射 */
export function bodyPoint(pose: Pose, u: number, d: number): Pt {
  const [dx, dy] = bodyShiftAt(pose, d);
  return [u + dx, d + dy];
}

export interface HeadProject {
  project: (h: number, u: number, d: number) => Pt;
  contour: (h: number, u: number, d: number) => Pt;
  cy: number;
  cp: number;
}

export function headProject(yaw: number, pitch: number): HeadProject {
  const n = Math.cos(yaw);
  const s = Math.sin(yaw);
  const o = Math.cos(pitch);
  const i = Math.sin(pitch);
  const r = Math.hypot(n, 0.78 * s);
  const project: (h: number, u: number, d: number) => Pt = (h, u, d) => [
    h * n + d * s,
    u * o + (d * n - h * s) * i,
  ];
  const contour: (h: number, u: number, d: number) => Pt = (h, u, d) => [
    h * r + d * s,
    u * o + (d * n - h * s) * i,
  ];
  return { project, contour, cy: n, cp: o };
}

/** 计算头部与躯干在世界坐标下的精确接缝锚点，保证任何转头/歪头角度都严丝合缝 */
export function headNeckSeam(pose: Pose): {
  hx: number;
  hy: number;
  rot: number;
  left: Pt;
  right: Pt;
  proj: HeadProject;
} {
  const kt = naiwaKt(pose);
  const hx = 231 + kt.x;
  const hy = 126 + kt.y + pose.breath;
  const rot = naiwaOe(pose);
  const proj = headProject(pose.headYaw, pose.headPitch);
  const cL = proj.contour(-45, 6, 0);
  const cR = proj.contour(45, 6, 0);
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const toWorld = ([lx, ly]: Pt): Pt => [
    hx + lx * cosR - ly * sinR,
    hy + lx * sinR + ly * cosR,
  ];
  return {
    hx,
    hy,
    rot,
    left: toWorld(cL),
    right: toWorld(cR),
    proj,
  };
}

const HEAD_REGION: EllipseRegion = { x: 183, y: 78, width: 96, height: 92, kind: "ellipse" };

const BODY_REGIONS: EllipseRegion[] = [
  { x: 164, y: 146, width: 134, height: 98, kind: "ellipse" },
  { x: 148, y: 188, width: 166, height: 110, kind: "ellipse" },
  { x: 146, y: 238, width: 170, height: 96, kind: "ellipse" },
];

function shiftRegion(r: EllipseRegion, pose: Pose): EllipseRegion {
  const [dx, dy] = bodyShiftAt(pose, r.y + r.height / 2);
  return { ...r, x: r.x + dx, y: r.y + dy };
}

/** 坐姿奶蛙命中区域全集:头 + 躯干×3 + 尾巴 */
export function sittingHitRegions(pose: Pose): EllipseRegion[] {
  const t = naiwaKt(pose);
  return [
    { ...HEAD_REGION, x: HEAD_REGION.x + t.x, y: HEAD_REGION.y + t.y },
    ...BODY_REGIONS.map((r) => shiftRegion(r, pose)),
    { x: 294, y: 292 + pose.tail * 0.14, width: 28, height: 32, kind: "ellipse" },
  ];
}

/** 奶蛙肩点（位于圆肩轮廓内部，与躯干自然一体） */
export function shoulderOf(pose: Pose, side: "left" | "right"): Pt {
  return bodyPoint(pose, side === "left" ? 176 : 286, 178);
}
