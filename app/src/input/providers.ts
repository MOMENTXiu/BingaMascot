// 输入提供者抽象 —— M3 全量实现;M1 先定义接口并接入 Mock/浏览器演示输入,
// 保证骨架期就有可驱动动画的数据源(不涉及任何全局监听)。

import type { Pulse } from "../types/protocol";

/** 输入提供者:向消费端投递按键/按钮/滚轮脉冲与按住集合 */
export interface InputProvider {
  readonly name: string;
  start(): Promise<void>;
  stop(): void;
  /** 当前按住的键/按钮(内存态,生命周期与 provider 相同) */
  heldKeys(): Set<string>;
  heldButtons(): Set<string>;
  /** 排空脉冲队列 */
  drainPulses(): Pulse[];
  /** 最近光标(画布逻辑坐标);null = 无效/未移动 */
  cursor(): { x: number; y: number } | null;
  /** 演示触发(浏览器/开发用) */
  demo?(kind: string): void;
}

/** 内部脉冲缓冲 */
export class PulseBuffer {
  private nextId = 1;
  private pulses: Pulse[] = [];

  push(code: string): void {
    this.pulses.push({ id: this.nextId++, code, atMs: Date.now() });
    if (this.pulses.length > 48) this.pulses = this.pulses.slice(-48);
  }

  drain(): Pulse[] {
    const out = this.pulses;
    this.pulses = [];
    return out;
  }
}

/** 浏览器演示输入:只响应当前页面(不涉及全局监听) */
export class BrowserInputProvider implements InputProvider {
  readonly name = "browser";
  private buf = new PulseBuffer();
  private keys = new Set<string>();
  private buttons = new Set<string>();
  private cursorPos: { x: number; y: number } | null = null; // 画布逻辑坐标
  private handlers: Array<[EventTarget, string, EventListener]> = [];

  async start(): Promise<void> {
    const on = (t: EventTarget, ev: string, fn: EventListener) => {
      t.addEventListener(ev, fn);
      this.handlers.push([t, ev, fn]);
    };
    on(window, "keydown", ((e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input,button,select,[role=dialog]")) return;
      if (!this.keys.has(e.code)) this.buf.push(e.code);
      this.keys.add(e.code);
      if (["Space", "ArrowDown", "ArrowUp"].includes(e.code)) e.preventDefault();
    }) as EventListener);
    on(window, "keyup", ((e: KeyboardEvent) => {
      this.keys.delete(e.code);
    }) as EventListener);
    on(window, "pointerdown", ((e: PointerEvent) => {
      const code = ["MouseLeft", "MouseMiddle", "MouseRight"][e.button];
      if (code && !this.buttons.has(code)) this.buf.push(code);
      if (code) this.buttons.add(code);
    }) as EventListener);
    on(window, "pointerup", ((e: PointerEvent) => {
      const code = ["MouseLeft", "MouseMiddle", "MouseRight"][e.button];
      if (code) this.buttons.delete(code);
    }) as EventListener);
    on(window, "pointermove", ((e: PointerEvent) => {
      this.cursorPos = { x: e.clientX, y: e.clientY };
    }) as EventListener);
    on(window, "pointerout", ((e: PointerEvent) => {
      if (!e.relatedTarget) this.cursorPos = null; // 离开页面:停止追踪,防旧值钉死
    }) as EventListener);
    let wheelAccumY = 0;
    let lastWheelAt = 0;
    on(window, "wheel", ((e: WheelEvent) => {
      const now = performance.now();
      if (now - lastWheelAt > 220) wheelAccumY = 0;
      wheelAccumY += e.deltaY;
      if (now - lastWheelAt < 220 || Math.abs(wheelAccumY) < 24) return;
      this.buf.push(wheelAccumY < 0 ? "WheelUp" : "WheelDown");
      wheelAccumY = 0;
      lastWheelAt = now;
    }) as EventListener);
    on(window, "blur", (() => {
      this.keys.clear();
      this.buttons.clear();
    }) as EventListener);
  }

  stop(): void {
    for (const [t, ev, fn] of this.handlers) t.removeEventListener(ev, fn);
    this.handlers = [];
    this.keys.clear();
    this.buttons.clear();
    this.cursorPos = null;
  }

  heldKeys(): Set<string> {
    return this.keys;
  }

  heldButtons(): Set<string> {
    return this.buttons;
  }

  drainPulses(): Pulse[] {
    return this.buf.drain();
  }

  cursor(): { x: number; y: number } | null {
    return this.cursorPos;
  }
}

/** Mock 输入:脚本化脉冲序列,供自动化测试与演示 */
export class MockInputProvider implements InputProvider {
  readonly name = "mock";
  private buf = new PulseBuffer();
  private keys = new Set<string>();
  private buttons = new Set<string>();
  private timers: ReturnType<typeof setTimeout>[] = [];

  async start(): Promise<void> {}

  stop(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.keys.clear();
    this.buttons.clear();
  }

  heldKeys(): Set<string> {
    return this.keys;
  }

  heldButtons(): Set<string> {
    return this.buttons;
  }

  drainPulses(): Pulse[] {
    return this.buf.drain();
  }

  cursor(): { x: number; y: number } | null {
    return null; // mock 无光标
  }

  private tap(code: string, hold = 120, delay = 0): void {
    this.timers.push(
      setTimeout(() => {
        this.keys.add(code);
        this.buf.push(code);
        this.timers.push(setTimeout(() => this.keys.delete(code), hold));
      }, delay),
    );
  }

  /** 演示:连续敲键(对齐原版 demo 行为) */
  demo(kind: string): void {
    if (kind === "typing") {
      const seq = ["KeyH", "KeyE", "KeyL", "KeyL", "KeyO", "Space", "World0"];
      seq.forEach((c, i) => this.tap(c === "World0" ? "Digit0" : c, 120, i * 165));
    } else if (kind === "hold") {
      this.keys.add("ShiftLeft");
      this.buf.push("ShiftLeft");
      this.timers.push(setTimeout(() => this.keys.delete("ShiftLeft"), 4000));
    }
  }
}
