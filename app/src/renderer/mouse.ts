// 虚拟鼠标渲染器 —— 在世界坐标 pose.mouse 处绘制,随按钮/滚轮状态高亮

import type { Pose } from "../animation/pose";

export function drawMouse(ctx: CanvasRenderingContext2D, pose: Pose, now: number): void {
  const { x, y } = pose.mouse;
  const flashing = (code: string): boolean => {
    const at = pose.flashes.get(code);
    return pose.buttons.has(code) || (at !== undefined && now - at < 135);
  };

  // 底座阴影已在 ShadowRenderer 处理
  const w = 42;
  const h = 54;
  const r = 16;

  // 主体
  const body = new Path2D();
  body.moveTo(x - w / 2, y - h / 2 + r);
  body.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2);
  body.lineTo(x + w / 2 - r, y - h / 2);
  body.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r);
  body.lineTo(x + w / 2, y + h / 2 - 6);
  body.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - 10, y + h / 2);
  body.lineTo(x - w / 2 + 10, y + h / 2);
  body.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - 6);
  body.closePath();

  const grad = ctx.createRadialGradient(x - 8, y - 16, 4, x, y, h);
  grad.addColorStop(0, "#fffdf6");
  grad.addColorStop(0.55, "#f5f1e8");
  grad.addColorStop(1, "#dad4ca");
  ctx.fillStyle = grad;
  ctx.fill(body);
  ctx.strokeStyle = "#625d5b";
  ctx.lineWidth = 1.1;
  ctx.stroke(body);

  // 左右键高亮
  for (const [code, dir] of [["MouseLeft", -1], ["MouseRight", 1]] as const) {
    const hot = flashing(code);
    const half = new Path2D();
    half.moveTo(x, y - h / 2 + 3);
    half.quadraticCurveTo(x + dir * (w / 2), y - h / 2 + 2, x + dir * (w / 2 - 1), y - h / 6);
    half.lineTo(x + dir * (w / 2 - 1), y + 2);
    half.lineTo(x, y + 2);
    half.closePath();
    ctx.fillStyle = hot ? "#d8e58e" : "rgba(255,253,247,0.38)";
    ctx.fill(half);
    ctx.strokeStyle = "#cec7bb";
    ctx.lineWidth = 0.8;
    ctx.stroke(half);
  }

  // 滚轮(高亮金色)
  const wheelHot = flashing("WheelUp") || flashing("WheelDown") || flashing("MouseMiddle");
  ctx.fillStyle = wheelHot ? "#b58a3d" : "#e0b56b";
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 12, 6, 11, 3);
  ctx.fill();
  ctx.strokeStyle = "#a17e4f";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x, y - 3);
  ctx.stroke();
}
