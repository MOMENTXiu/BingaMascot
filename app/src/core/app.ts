// 应用核心:装配渲染器、PoseEngine、输入通道,驱动 rAF 循环
// 原生模式:pet-input 帧驱动(全局同步默认关闭,settings.inputSyncEnabled 开启后才运行);
// 浏览器/预览模式:页面级输入演示。

import { ipc } from "../services/ipc";
import { Renderer } from "../renderer/renderer";
import { PoseEngine } from "../animation/engine";
import { defaultPose, type Pose } from "../animation/pose";
import {
  clearDebugHandover,
  configureCat,
  debugHandoverFrame,
  disposeCharacter,
  getBingoController,
  getCatBreed,
  initBingoCharacter,
  isHandoverActive,
  isUsingBingo,
  selectCatBreed,
  updateBingoCharacter,
} from "../renderer/character";
import type { BingoAPI } from "../bingo/types";
import { DEFAULT_SETTINGS } from "../settings/defaults";
import { ANCHOR_X, ANCHOR_Y, CANVAS_HEIGHT, CANVAS_WIDTH, GLOBAL_SCALE, KEYBOARD_RECT, keyCapCenterProjection } from "../scene/layout";
import type { Breed, PetInputFrame, Settings } from "../types/protocol";
import { BrowserInputProvider, MockInputProvider, type InputProvider } from "../input/providers";
import { SoundEngine } from "../services/sound";

const WORLD_K = (scale: number): number => scale * GLOBAL_SCALE;

declare global {
  interface Window {
    Bingo?: BingoAPI;
  }
}

/** 调试/验收钩子:注入冻结姿态、切换品种、Bingo 控制器 */
export interface ReaDebug {
  setPose: (patch: Partial<Pose> | null) => void;
  engine: PoseEngine;
  renderer: Renderer;
  bingo: ReturnType<typeof getBingoController>;
  selectBreed: (breed: Breed, animate?: boolean) => void;
  debugHandover: (from: Breed, to: Breed, t: number) => void;
  clearHandover: () => void;
}

export class PetApp {
  private renderer: Renderer;
  private engine: PoseEngine;
  private provider: InputProvider; // 浏览器/演示输入(原生模式下作为演示源)
  private sound = new SoundEngine();
  private settings: Settings = { ...DEFAULT_SETTINGS };
  private raf = 0;
  private disposed = false;
  private lastSeq = 0;
  private unlisteners: Array<() => void> = [];
  private lastRender = 0;
  private lastTick = 0;
  private frameSystemPrivacy = false;
  private frameTypingActive = false;
  private framePrivacy = false;
  private framePaused = false;
  private boundsCheckDone = false;
  private recoveryEl: HTMLElement | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    inputMode: "browser" | "mock",
  ) {
    this.renderer = new Renderer(canvas, {
      scale: 1,
      showKeyLabels: false,
      showKeyBubbles: true,
      reducedMotion: false,
    });
    this.engine = new PoseEngine({
      privacyMode: false,
      paused: false,
      reducedMotion: false,
      scale: 1,
      showKeyBubbles: true,
      idleSleepEnabled: true,
    });
    this.provider = inputMode === "mock" ? new MockInputProvider() : new BrowserInputProvider();
  }

  async start(): Promise<void> {
    const assetsReady = initBingoCharacter();
    try {
      const state = await ipc.getState();
      this.settings = state.settings;
      if (state.input && state.input.seq !== undefined) this.applyFrame(state.input);
    } catch (err) {
      console.error("get_state 失败,使用默认状态", err);
    }
    selectCatBreed(this.settings.breed, false); // 启动品种,不播交接
    configureCat({
      duelVoice: this.settings.duelVoice,
      reducedMotion: this.settings.reducedMotion,
      animationEnabled: this.settings.animationEnabled,
    });
    this.engine.configure(this.toEngineSettings());
    this.syncRendererOptions();

    await this.provider.start();
    this.setupBingoInteractions();

    if (ipc.isNative) {
      this.unlisteners.push(await ipc.onInput((f) => this.applyFrame(f)));
      this.unlisteners.push(await ipc.onSettings((s) => this.applySettings(s)));
      this.unlisteners.push(await ipc.onAction((a) => this.applyAction(a)));
      this.setupNativeInteractions();
    }

    window.addEventListener("resize", this.onResize);
    this.attachDebugHook();
    await assetsReady;
    this.lastTick = performance.now();
    this.loop(this.lastTick);
  }

  private static debugPose: Pose | null = null;

  private attachDebugHook(): void {
    const bingo = getBingoController();
    window.Bingo = bingo;
    (window as unknown as { __reaDebug?: ReaDebug }).__reaDebug = {
      setPose: (patch) => {
        PetApp.debugPose = patch ? { ...defaultPose(), ...patch } : null;
      },
      engine: this.engine,
      renderer: this.renderer,
      bingo,
      selectBreed: (breed, animate) => {
        selectCatBreed(breed, animate ?? false); // 调试默认免交接,避免覆盖验收场景
        this.settings = { ...this.settings, breed };
      },
      debugHandover: (from, to, t) => debugHandoverFrame(from, to, t),
      clearHandover: () => clearDebugHandover(),
    };
  }

  /** 切换角色(供预览控制栏与外部调用) */
  selectBreed(breed: Breed, animate = true): void {
    this.settings = { ...this.settings, breed };
    selectCatBreed(breed, animate && !this.settings.reducedMotion && !this.settings.paused);
  }

  /** 演示:循环切换角色(Bingo → 黑猫 → 暹罗猫 → Bingo) */
  switchBreedDemo(): void {
    const order: Breed[] = ["bingo", "black", "siamese"];
    const cur = getCatBreed();
    const next = order[(order.indexOf(cur) + 1) % order.length] ?? "bingo";
    this.selectBreed(next, true);
  }

  private visible = true;

  private applyAction(a: string): void {
    if (a === "show") this.visible = true;
    else if (a === "hide") this.visible = false;
    else if (a === "settings") {
      // M4:设置窗口打开;当前阶段仅日志
      console.info("打开设置(M4 接入)");
    }
  }

  private onResize = (): void => {
    this.renderer.resize();
    this.boundsCheckDone = false; // 尺寸变化后重新校准
  };

  private toEngineSettings() {
    return {
      privacyMode: this.settings.privacyMode,
      paused: this.settings.paused,
      reducedMotion: this.settings.reducedMotion,
      scale: this.settings.scale,
      showKeyBubbles: this.settings.showKeyBubbles,
      idleSleepEnabled: this.settings.idleSleepEnabled,
    };
  }

  private syncRendererOptions(): void {
    this.renderer.setOptions({
      scale: this.settings.scale,
      showKeyLabels: this.settings.showKeyLabels,
      showKeyBubbles: this.settings.showKeyBubbles,
      reducedMotion: this.settings.reducedMotion,
    });
  }

  private applyFrame(f: PetInputFrame): void {
    if (f.seq !== 0) {
      if (f.seq <= this.lastSeq) return;
      this.lastSeq = f.seq;
    }
    const k = WORLD_K(this.settings.scale);
    const cursorWorld =
      f.cursor.x === -10000
        ? { x: -10000, y: -10000 }
        : { x: (f.cursor.x - ANCHOR_X) / k + 230, y: (f.cursor.y - ANCHOR_Y) / k + 405 };
    this.engine.receive({
      seq: f.seq,
      keys: new Set(f.keys),
      buttons: new Set(f.buttons),
      cursor: cursorWorld,
      pointingDevice: f.pointingDevice,
      pulses: f.pulses,
      privacy: f.privacy,
      systemPrivacy: f.systemPrivacy,
      typingActive: f.typingActive,
      paused: f.paused,
    });
    this.framePrivacy = f.privacy;
    this.framePaused = f.paused;
    this.frameSystemPrivacy = f.systemPrivacy;
    this.frameTypingActive = f.typingActive;
    // 全局同步脉冲 → 音效
    for (const p of f.pulses) {
      if (nowMs2(f) - p.atMs > 200) continue;
      const channel = p.code.startsWith("Mouse") || p.code.startsWith("Wheel") ? "mouse" : "keyboard";
      if (p.code.startsWith("Wheel")) continue;
      this.sound.play(channel, this.settings);
    }
    this.updateRecoveryButton();
    function nowMs2(_f: PetInputFrame): number { return Date.now(); }
  }

  private applySettings(s: Settings): void {
    const inputSyncChanged = s.inputSyncEnabled !== this.settings.inputSyncEnabled;
    const breedChanged = s.breed !== this.settings.breed;
    this.settings = s;
    this.engine.configure(this.toEngineSettings());
    this.syncRendererOptions();
    this.updateRecoveryButton();
    configureCat({
      duelVoice: s.duelVoice,
      reducedMotion: s.reducedMotion,
      animationEnabled: s.animationEnabled,
    });
    if (breedChanged) {
      // 交接条件对齐原版 It(index:2170):开关开 && 未减速 && 未暂停
      selectCatBreed(s.breed, s.handoverAnimation && !s.reducedMotion && !s.paused);
    }
    void inputSyncChanged; // 授权切换由 Rust 侧 input::apply_enabled 处理
  }

  /** 穿透模式下的"恢复交互"按钮(叶子图标语义) */
  private updateRecoveryButton(): void {
    if (!ipc.isNative) return;
    const need = this.settings.clickThrough && !this.recoveryEl;
    if (need) {
      const el = document.createElement("button");
      el.id = "recover-interaction";
      el.textContent = "恢复";
      el.title = "关闭穿透,恢复交互";
      el.style.cssText =
        "position:fixed;right:10px;bottom:10px;padding:4px 10px;border-radius:8px;" +
        "border:1px solid #b0aaab;background:#fffdf6;color:#302d32;font-size:12px;cursor:pointer;";
      el.addEventListener("click", () => {
        void ipc.updateSettings({ clickThrough: false });
      });
      document.body.appendChild(el);
      this.recoveryEl = el;
    } else if (!this.settings.clickThrough && this.recoveryEl) {
      this.recoveryEl.remove();
      this.recoveryEl = null;
      this.renderer.setRecoveryRect(null);
    }
    if (this.recoveryEl) {
      const r = this.recoveryEl.getBoundingClientRect();
      // 按钮相对画布的矩形(画布铺满窗口)
      this.renderer.setRecoveryRect({ x: r.left, y: r.top, width: r.width, height: r.height });
    }
  }

  private clientToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / (rect.width || CANVAS_WIDTH);
    const scaleY = CANVAS_HEIGHT / (rect.height || CANVAS_HEIGHT);
    const cx = (clientX - rect.left) * scaleX;
    const cy = (clientY - rect.top) * scaleY;
    const k = WORLD_K(this.settings.scale);
    return {
      x: (cx - ANCHOR_X) / k + 230,
      y: (cy - ANCHOR_Y) / k + 405,
    };
  }

  /** Bingo 悬停视线跟随、点击互动与拖拽惯性/落地回弹(浏览器预览 & 原生窗口双端适配) */
  private setupBingoInteractions(): void {
    const bingo = getBingoController();
    let downPos: { x: number; y: number; at: number } | null = null;
    let prevMove: { x: number; y: number; at: number } | null = null;
    let dragging = false;
    let lastClickAt = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.ctrlKey) return;
      const world = this.clientToWorld(e.clientX, e.clientY);
      if (isUsingBingo() && !bingo.isPointInCharacter(world.x, world.y) && !ipc.isNative) return;
      if (!isUsingBingo() && !ipc.isNative) return;
      downPos = { x: e.clientX, y: e.clientY, at: performance.now() };
      prevMove = { x: e.clientX, y: e.clientY, at: performance.now() };
      dragging = false;
      if (!ipc.isNative) {
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // 忽略合成测试指针捕获异常
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const world = this.clientToWorld(e.clientX, e.clientY);

      if (downPos && !dragging) {
        const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dist > 5) {
          dragging = true;
          if (isUsingBingo()) bingo.beginDrag();
          if (ipc.isNative) {
            downPos = null;
            void ipc.beginDrag();
          }
        }
      }

      if (!isUsingBingo() || isHandoverActive()) return;

      if (dragging && !ipc.isNative && downPos && prevMove) {
        const dt = Math.max(0.008, (now - prevMove.at) / 1000);
        const vx = ((e.clientX - prevMove.x) / dt) / 650;
        const vy = ((e.clientY - prevMove.y) / dt) / 650;
        const offsetX = Math.max(-24, Math.min(24, (e.clientX - downPos.x) * 0.25));
        const offsetY = Math.max(-18, Math.min(18, (e.clientY - downPos.y) * 0.25));
        bingo.updateDragVelocity(vx, vy, offsetX, offsetY);
        prevMove = { x: e.clientX, y: e.clientY, at: now };
        return;
      }

      const hovering = bingo.isPointInCharacter(world.x, world.y);
      if (hovering) {
        const normX = Math.max(-1, Math.min(1, (world.x - 230) / 120));
        const normY = Math.max(-1, Math.min(1, (world.y - 255) / 100));
        bingo.setHover(true, normX, normY);
      } else {
        bingo.setHover(false);
      }
    };

    const finishPointer = (e: PointerEvent) => {
      if (isUsingBingo()) {
        if (dragging && !ipc.isNative) {
          bingo.endDrag();
        } else if (downPos && !dragging && !isHandoverActive()) {
          const elapsed = performance.now() - downPos.at;
          if (elapsed < 380) {
            const world = this.clientToWorld(e.clientX, e.clientY);
            const now = performance.now();
            const isDouble = now - lastClickAt < 320;
            lastClickAt = now;
            bingo.handleClick(world.x, world.y, isDouble);
          }
        }
      }
      downPos = null;
      prevMove = null;
      dragging = false;
      if (!ipc.isNative && this.canvas.hasPointerCapture?.(e.pointerId)) {
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };

    const onPointerLeave = () => {
      if (!dragging) bingo.setHover(false);
    };

    this.canvas.addEventListener("pointerdown", onPointerDown);
    this.canvas.addEventListener("pointermove", onPointerMove);
    this.canvas.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointerup", finishPointer);
    window.addEventListener("pointercancel", finishPointer);
    this.unlisteners.push(() => {
      this.canvas.removeEventListener("pointerdown", onPointerDown);
      this.canvas.removeEventListener("pointermove", onPointerMove);
      this.canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerup", finishPointer);
      window.removeEventListener("pointercancel", finishPointer);
    });
  }

  /** 原生交互:窗口拖动物理联动 + 命中区域节流上报 + 视口校准 */
  private setupNativeInteractions(): void {
    const bingo = getBingoController();
    // 监听 Tauri 原生窗口拖动位移，驱动 Bingo Dragging 惯性与释放回弹
    void import("@tauri-apps/api/window")
      .then(async ({ getCurrentWindow }) => {
        const win = getCurrentWindow();
        let lastX: number | null = null;
        let lastY: number | null = null;
        let lastT = performance.now();
        let settleTimer: number | null = null;
        const unmove = await win.onMoved(({ payload }) => {
          if (!isUsingBingo() || isHandoverActive()) return;
          const now = performance.now();
          if (lastX !== null && lastY !== null) {
            const dt = Math.max(0.01, (now - lastT) / 1000);
            const vx = ((payload.x - lastX) / dt) / 900;
            const vy = ((payload.y - lastY) / dt) / 900;
            if (Math.hypot(payload.x - lastX, payload.y - lastY) > 1.5) {
              bingo.beginDrag();
              bingo.updateDragVelocity(vx, vy);
              if (settleTimer !== null) window.clearTimeout(settleTimer);
              settleTimer = window.setTimeout(() => {
                bingo.endDrag();
                settleTimer = null;
              }, 160);
            }
          }
          lastX = payload.x;
          lastY = payload.y;
          lastT = now;
        });
        this.unlisteners.push(() => {
          unmove();
          if (settleTimer !== null) window.clearTimeout(settleTimer);
        });
      })
      .catch(() => {
        // 非桌面窗口环境忽略
      });

    // 命中区域节流上报(逆向 wn():内容变化才发,33ms/200ms 节流)
    const hitTimer = window.setInterval(() => {
      if (!ipc.isNative || this.disposed) return;
      const regions = this.renderer.hitRegions();
      const json = JSON.stringify(regions);
      if (json === this.lastHitRegionsJson || this.hitRegionsBusy) return;
      this.hitRegionsBusy = true;
      this.lastHitRegionsJson = json;
      void ipc
        .setHitRegions(regions)
        .catch((err) => console.warn("set_hit_regions 失败", err))
        .finally(() => {
          this.hitRegionsBusy = false;
        });
    }, 200);
    this.unlisteners.push(() => window.clearInterval(hitTimer));
    // 视口校准(逆向 kn():偏差 >2px 重设物理尺寸,重试 2 次)
    this.checkBounds();
  }

  private async checkBounds(): Promise<void> {
    if (this.boundsCheckDone || !ipc.isNative) return;
    const fits = () =>
      Math.abs(window.innerWidth - CANVAS_WIDTH) <= 2 && Math.abs(window.innerHeight - CANVAS_HEIGHT) <= 2;
    if (!fits()) {
      for (let i = 0; i < 2 && !fits(); i++) {
        try {
          await ipc.resetWindowBounds(
            Math.round(CANVAS_WIDTH * (window.devicePixelRatio || 1)),
            Math.round(CANVAS_HEIGHT * (window.devicePixelRatio || 1)),
          );
          await new Promise((r) => setTimeout(r, 300));
        } catch (err) {
          console.warn("窗口尺寸校准失败", err);
        }
      }
      if (!fits()) console.warn("视口与场景不一致", window.innerWidth, window.innerHeight, window.devicePixelRatio);
    }
    this.boundsCheckDone = true;
  }

  private lastHitRegionsJson = "";
  private hitRegionsBusy = false;


  /** 渲染循环:活跃 60fps / 空闲 24fps;固定物理步长由引擎内部子步保证 */
  private loop = (t: number): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (!this.visible) {
      this.lastTick = t;
      this.sound.stopAll();
      return;
    }
    const pulses = this.provider.drainPulses();
    const now = Date.now();

    // 演示光标(浏览器预览):画布逻辑坐标 → 世界坐标(换算与 native applyFrame 一致),每帧喂引擎
    const rawCursor = this.provider.cursor();
    let demoCursorWorld: { x: number; y: number } | null = null;
    if (rawCursor) {
      const canvasRect = this.canvas.getBoundingClientRect();
      const dpr = this.canvas.width / CANVAS_WIDTH;
      const cx = (rawCursor.x - canvasRect.left) * dpr;
      const cy = (rawCursor.y - canvasRect.top) * dpr;
      demoCursorWorld = { x: (cx - ANCHOR_X) / WORLD_K(this.settings.scale) + 230, y: (cy - ANCHOR_Y) / WORLD_K(this.settings.scale) + 405 };
    }

    // 音效:每个新脉冲一次(≤200ms 新鲜度;隐私/暂停静音)
    for (const p of pulses) {
      if (now - p.atMs > 200) continue;
      const channel = p.code.startsWith("Mouse") || p.code.startsWith("Wheel") ? "mouse" : "keyboard";
      if (p.code.startsWith("Wheel")) continue; // 滚轮不响(对齐原版)
      this.sound.play(channel, this.settings);
    }

    // 演示输入(仅预览/mock):脉冲按需,光标仅有真实采样时携带(省略=不擦追踪状态)。
    // 原生模式下禁用 —— Rust pet-input 帧是光标与脉冲的唯一写者,避免双写互擦。
    if (!ipc.isNative && (pulses.length > 0 || demoCursorWorld)) {
      const frame: Parameters<PoseEngine["receive"]>[0] = {
        seq: 0, // 演示输入不受 seq 门控
        keys: new Set(this.provider.heldKeys()),
        buttons: new Set(this.provider.heldButtons()),
        pulses,
        privacy: this.framePrivacy,
        systemPrivacy: this.frameSystemPrivacy,
        typingActive: this.frameTypingActive,
        paused: this.framePaused,
      };
      if (demoCursorWorld) frame.cursor = demoCursorWorld;
      this.engine.receive(frame);
    }

    const dt = Math.min((t - this.lastTick) / 1000, 0.06);
    this.lastTick = t;
    const pose: Pose = this.engine.update(dt, now);
    const shown: Pose = PetApp.debugPose ?? pose; // 调试冻结姿态优先(仅影响渲染)
    const handoverActive = isHandoverActive();
    if (isUsingBingo() || handoverActive) updateBingoCharacter(dt, shown);

    const bingoActive = isUsingBingo() && getBingoController().isActiveMotion();
    const active = pulses.length > 0 || pose.pressed.size > 0 || pose.bubbles.length > 0 || pose.active || bingoActive || handoverActive;
    const minInterval = active ? 1000 / 60 : 1000 / 24;
    if (t - this.lastRender < minInterval - 1) return;
    this.lastRender = t;

    this.renderer.draw(shown, now);
  };

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /** 转发演示触发到当前输入提供者 */
  providerDemo(kind: string): void {
    this.provider.demo?.(kind);
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.onResize);
    this.provider.stop();
    disposeCharacter();
    for (const un of this.unlisteners) un();
    this.unlisteners = [];
  }
}

// KEYBOARD_RECT/keyCapCenterProjection 供测试与后续模块复用
void KEYBOARD_RECT;
void keyCapCenterProjection;
