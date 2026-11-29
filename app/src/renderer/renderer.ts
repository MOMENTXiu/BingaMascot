// 主渲染器:画布管理、世界变换、子渲染器编排、命中区域收集

import type { HitRegion } from "../types/protocol";
import { defaultPose, type Pose } from "../animation/pose";
import { ANCHOR_X, ANCHOR_Y, CANVAS_HEIGHT, CANVAS_WIDTH, GLOBAL_SCALE, KEYBOARD_RECT, MOUSE_BOUNDS, projectKeyPoint } from "../scene/layout";
import {
  characterHitRegions,
  drawCharacterBack,
  drawCharacterFront,
  isHandoverActive,
  setCharacterScale,
} from "./character";
import { drawKeyboard } from "./keyboard";
import { drawMouse } from "./mouse";
import { drawShadow } from "./shadow";
import { drawBubbles, drawSleep } from "./effects";

export interface RenderOptions {
  scale: number; // 用户缩放 0.65..1.40
  showKeyLabels: boolean;
  showKeyBubbles: boolean;
  reducedMotion: boolean;
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private options: RenderOptions;
  private recoveryRect: { x: number; y: number; width: number; height: number } | null = null;
  private lastPose: Pose | null = null; // 最近一帧渲染姿态(命中区域同源用)

  constructor(canvas: HTMLCanvasElement, options: RenderOptions) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("无法创建 Canvas 2D 上下文");
    this.ctx = ctx;
    this.options = options;
    this.resize();
  }

  setOptions(o: Partial<RenderOptions>): void {
    this.options = { ...this.options, ...o };
  }

  /** 恢复交互按钮的画布内矩形(穿透模式下上报给 Rust) */
  setRecoveryRect(r: { x: number; y: number; width: number; height: number } | null): void {
    this.recoveryRect = r;
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(CANVAS_WIDTH * dpr);
    this.canvas.height = Math.round(CANVAS_HEIGHT * dpr);
    this.canvas.style.width = `${CANVAS_WIDTH}px`;
    this.canvas.style.height = `${CANVAS_HEIGHT}px`;
  }

  /** 命中区域集合(逻辑坐标)—— 由原生层换算屏幕坐标后生效 */
  hitRegions(): HitRegion[] {
    const regions: HitRegion[] = [];
    // 角色(与 characterHitRegions 同源:优先使用最近一帧实时姿态)
    regions.push(...characterHitRegions(this.lastPose ?? defaultPose()));
    // 键盘板整块(简化为一个矩形,覆盖透视投影范围)
    const tl = projectKeyPoint(KEYBOARD_RECT.x, KEYBOARD_RECT.y, 0);
    const br = projectKeyPoint(KEYBOARD_RECT.x + KEYBOARD_RECT.width, KEYBOARD_RECT.y + KEYBOARD_RECT.height, 0);
    regions.push({ x: tl.x, y: tl.y, width: br.x - tl.x, height: br.y - tl.y, kind: "rect" });
    // 恢复按钮(穿透模式)
    if (this.recoveryRect) {
      regions.push({ ...this.recoveryRect, kind: "rect", recovery: true });
    }
    void MOUSE_BOUNDS;
    return regions;
  }

  draw(pose: Pose, now: number): void {
    this.lastPose = pose;
    const ctx = this.ctx;
    const dpr = this.canvas.width / CANVAS_WIDTH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 世界变换:translate(anchor) · scale(scale·UT) · translate(-230,-405)
    ctx.save();
    ctx.translate(ANCHOR_X, ANCHOR_Y);
    const k = this.options.scale * GLOBAL_SCALE;
    ctx.scale(k, k);
    ctx.translate(-230, -405);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // 1. 阴影层(交接期间地面影由角色层按双猫位置绘制)
    setCharacterScale(this.options.scale);
    drawShadow(ctx, { x: 230, y: 382, rx: 140, ry: 7, alpha: 0.1 });
    if (!isHandoverActive()) drawShadow(ctx, { x: 230, y: 330, rx: 75, ry: 6, alpha: 0.23 });
    drawShadow(ctx, { x: pose.mouse.x - 4, y: pose.mouse.y + 20, rx: 19, ry: 4.3, alpha: 0.2 });

    // 2. 角色背层(尾+身,键盘/鼠标之下)
    drawCharacterBack(ctx, pose);

    // 3. 虚拟键盘
    drawKeyboard(ctx, pose, now, {
      showLabels: this.options.showKeyLabels,
      reducedMotion: this.options.reducedMotion,
    });

    // 4. 虚拟鼠标
    drawMouse(ctx, pose, now);

    // 5. 角色前层(双臂+头,键盘/鼠标之上)
    drawCharacterFront(ctx, pose);

    // 6. 特效层
    if (this.options.showKeyBubbles && !pose.privacy && !pose.paused) {
      drawBubbles(ctx, pose, now);
    }
    if (pose.sleeping) drawSleep(ctx, pose, this.options.reducedMotion);

    ctx.restore();
  }
}
