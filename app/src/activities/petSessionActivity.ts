// 主桌宠会话编排 Activity:
// 承载生命周期、设置应用、输入帧投递、音效节流、命中区同步、Bingo 指针交互决策与调试钩子；
// 通过构造函数注入窄 Ports，不直接拼装 DOM，不依赖外部 SDK 或视图层。

import type { BingoController } from "../abilities/bingo/controller";
import type { BingoAPI, BingoStateName } from "../abilities/bingo/types";
import type { CharacterStage } from "../abilities/character/characterStage";
import type { PoseEngine } from "../abilities/pose/engine";
import { defaultPose, type Pose } from "../abilities/pose/pose";
import { ANCHOR_X, ANCHOR_Y, CANVAS_HEIGHT, CANVAS_WIDTH, GLOBAL_SCALE } from "../abilities/scene/layout";
import type { Renderer } from "../abilities/scene/renderer";
import type { InputProviderPort, PetGateway, SoundPort, WindowDragPort } from "../ports";
import type { Breed, PetInputFrame, Settings } from "../types/protocol";
import { DEFAULT_SETTINGS } from "../types/settings";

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
  bingo: BingoController;
  selectBreed: (breed: Breed, animate?: boolean) => void;
  debugHandover: (from: Breed, to: Breed, t: number) => void;
  clearHandover: () => void;
}

export interface ViewportMetrics {
  getWindowSize(): { width: number; height: number; dpr: number };
  getCanvasMetrics(): { rectLeft: number; rectTop: number; rectWidth: number; rectHeight: number; pixelWidth: number };
}

export interface PointerSample {
  clientX: number;
  clientY: number;
  button: number;
  ctrlKey: boolean;
  now: number;
}

export interface PetSessionDeps {
  gateway: PetGateway;
  dragPort: WindowDragPort;
  inputProvider: InputProviderPort;
  sound: SoundPort;
  renderer: Renderer;
  engine: PoseEngine;
  characterStage: CharacterStage;
  viewport?: ViewportMetrics;
  onRecoveryChange?: (visible: boolean) => void;
  onBreedChange?: (breed: Breed) => void;
}

const DEFAULT_VIEWPORT: ViewportMetrics = {
  getWindowSize: () => ({
    width: typeof window !== "undefined" ? window.innerWidth : CANVAS_WIDTH,
    height: typeof window !== "undefined" ? window.innerHeight : CANVAS_HEIGHT,
    dpr: typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
  }),
  getCanvasMetrics: () => ({
    rectLeft: 0,
    rectTop: 0,
    rectWidth: CANVAS_WIDTH,
    rectHeight: CANVAS_HEIGHT,
    pixelWidth: CANVAS_WIDTH,
  }),
};

export class PetSessionActivity {
  private readonly gateway: PetGateway;
  private readonly dragPort: WindowDragPort;
  private readonly inputProvider: InputProviderPort;
  private readonly sound: SoundPort;
  private readonly renderer: Renderer;
  private readonly engine: PoseEngine;
  private readonly characterStage: CharacterStage;
  private readonly viewport: ViewportMetrics;
  private readonly onRecoveryChange?: (visible: boolean) => void;
  private readonly onBreedChange?: (breed: Breed) => void;

  private settings: Settings = { ...DEFAULT_SETTINGS };
  private debugPose: Pose | null = null;
  private raf = 0;
  private disposed = false;
  private visible = true;
  private lastSeq = 0;
  private lastRender = 0;
  private lastTick = 0;
  private frameSystemPrivacy = false;
  private frameTypingActive = false;
  private framePrivacy = false;
  private framePaused = false;
  private boundsCheckDone = false;
  private recoveryShown = false;
  private unlisteners: Array<() => void> = [];

  private lastHitRegionsJson = "";
  private hitRegionsBusy = false;

  // 指针交互状态
  private downPos: { x: number; y: number; at: number } | null = null;
  private prevMove: { x: number; y: number; at: number } | null = null;
  private dragging = false;
  private lastClickAt = 0;

  constructor(deps: PetSessionDeps) {
    this.gateway = deps.gateway;
    this.dragPort = deps.dragPort;
    this.inputProvider = deps.inputProvider;
    this.sound = deps.sound;
    this.renderer = deps.renderer;
    this.engine = deps.engine;
    this.characterStage = deps.characterStage;
    this.viewport = deps.viewport ?? DEFAULT_VIEWPORT;
    this.onRecoveryChange = deps.onRecoveryChange;
    this.onBreedChange = deps.onBreedChange;
  }

  async start(): Promise<void> {
    if (this.disposed) return;
    const assetsReady = this.characterStage.init();
    try {
      const state = await this.gateway.getState();
      if (this.disposed) return;
      this.settings = state.settings;
      if (state.input && state.input.seq !== undefined) this.applyFrame(state.input);
    } catch (err) {
      console.error("get_state 失败,使用默认状态", err);
    }
    if (this.disposed) return;

    this.characterStage.selectBreed(this.settings.breed, false);
    this.characterStage.configure({
      duelVoice: this.settings.duelVoice,
      reducedMotion: this.settings.reducedMotion,
      animationEnabled: this.settings.animationEnabled,
    });
    this.engine.configure(this.toEngineSettings());
    this.syncRendererOptions();
    this.onBreedChange?.(this.settings.breed);

    await this.inputProvider.start();
    if (this.disposed) return;

    if (this.gateway.isNative) {
      this.unlisteners.push(await this.gateway.onInput((f) => this.applyFrame(f)));
      this.unlisteners.push(await this.gateway.onSettings((s) => this.applySettings(s)));
      this.unlisteners.push(await this.gateway.onAction((a) => this.applyAction(a)));
      await this.setupNativeInteractions();
    }

    this.attachDebugHook();
    await assetsReady;
    if (this.disposed) return;

    if (typeof requestAnimationFrame === "function") {
      this.lastTick = performance.now();
      this.loop(this.lastTick);
    }
  }

  getSettings(): Readonly<Settings> {
    return this.settings;
  }

  setRecoveryRect(rect: { x: number; y: number; width: number; height: number } | null): void {
    this.renderer.setRecoveryRect(rect);
  }

  disableClickThrough(): void {
    void this.gateway.updateSettings({ clickThrough: false });
  }

  selectBreed(breed: Breed, animate = true): void {
    this.settings = { ...this.settings, breed };
    this.characterStage.selectBreed(breed, animate && !this.settings.reducedMotion && !this.settings.paused);
    this.onBreedChange?.(breed);
  }

  switchBreedDemo(): void {
    const order: Breed[] = ["bingo", "black", "siamese"];
    const cur = this.characterStage.getBreed();
    const next = order[(order.indexOf(cur) + 1) % order.length] ?? "bingo";
    this.selectBreed(next, true);
  }

  setBingoState(state: BingoStateName): void {
    if (!this.characterStage.isUsingBingo()) return;
    this.characterStage.getBingoController().setState(state);
  }

  setBingoDebugWireframe(enabled: boolean): void {
    this.characterStage.setDebugWireframe(enabled);
  }

  providerDemo(kind: string): void {
    this.inputProvider.demo?.(kind);
  }

  handleResize(): void {
    this.renderer.resize();
    this.boundsCheckDone = false;
  }

  handlePointerDown(pt: PointerSample): boolean {
    if (pt.button !== 0 || pt.ctrlKey) return false;
    const bingo = this.characterStage.getBingoController();
    const usingBingo = this.characterStage.isUsingBingo();
    const world = this.clientToWorld(pt.clientX, pt.clientY);
    if (usingBingo && !bingo.isPointInCharacter(world.x, world.y) && !this.gateway.isNative) return false;
    if (!usingBingo && !this.gateway.isNative) return false;

    this.downPos = { x: pt.clientX, y: pt.clientY, at: pt.now };
    this.prevMove = { x: pt.clientX, y: pt.clientY, at: pt.now };
    this.dragging = false;
    return !this.gateway.isNative;
  }

  handlePointerMove(pt: PointerSample): void {
    const bingo = this.characterStage.getBingoController();
    const usingBingo = this.characterStage.isUsingBingo();
    const world = this.clientToWorld(pt.clientX, pt.clientY);

    if (this.downPos && !this.dragging) {
      const dist = Math.hypot(pt.clientX - this.downPos.x, pt.clientY - this.downPos.y);
      if (dist > 5) {
        this.dragging = true;
        if (usingBingo) bingo.beginDrag();
        if (this.gateway.isNative) {
          this.downPos = null;
          void this.dragPort.beginDrag();
        }
      }
    }

    if (!usingBingo || this.characterStage.isHandoverActive()) return;

    if (this.dragging && !this.gateway.isNative && this.downPos && this.prevMove) {
      const dt = Math.max(0.008, (pt.now - this.prevMove.at) / 1000);
      const vx = ((pt.clientX - this.prevMove.x) / dt) / 650;
      const vy = ((pt.clientY - this.prevMove.y) / dt) / 650;
      const offsetX = Math.max(-24, Math.min(24, (pt.clientX - this.downPos.x) * 0.25));
      const offsetY = Math.max(-18, Math.min(18, (pt.clientY - this.downPos.y) * 0.25));
      bingo.updateDragVelocity(vx, vy, offsetX, offsetY);
      this.prevMove = { x: pt.clientX, y: pt.clientY, at: pt.now };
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
  }

  handlePointerEnd(pt: { clientX: number; clientY: number; now: number }): void {
    if (this.characterStage.isUsingBingo()) {
      const bingo = this.characterStage.getBingoController();
      if (this.dragging && !this.gateway.isNative) {
        bingo.endDrag();
      } else if (this.downPos && !this.dragging && !this.characterStage.isHandoverActive()) {
        const elapsed = pt.now - this.downPos.at;
        if (elapsed < 380) {
          const world = this.clientToWorld(pt.clientX, pt.clientY);
          const isDouble = pt.now - this.lastClickAt < 320;
          this.lastClickAt = pt.now;
          bingo.handleClick(world.x, world.y, isDouble);
        }
      }
    }
    this.downPos = null;
    this.prevMove = null;
    this.dragging = false;
  }

  handlePointerLeave(): void {
    if (!this.dragging) this.characterStage.getBingoController().setHover(false);
  }

  private clientToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const m = this.viewport.getCanvasMetrics();
    const scaleX = CANVAS_WIDTH / (m.rectWidth || CANVAS_WIDTH);
    const scaleY = CANVAS_HEIGHT / (m.rectHeight || CANVAS_HEIGHT);
    const cx = (clientX - m.rectLeft) * scaleX;
    const cy = (clientY - m.rectTop) * scaleY;
    const k = WORLD_K(this.settings.scale);
    return {
      x: (cx - ANCHOR_X) / k + 230,
      y: (cy - ANCHOR_Y) / k + 405,
    };
  }

  private attachDebugHook(): void {
    if (typeof window === "undefined") return;
    const bingo = this.characterStage.getBingoController();
    window.Bingo = bingo;
    (window as unknown as { __reaDebug?: ReaDebug }).__reaDebug = {
      setPose: (patch) => {
        this.debugPose = patch ? { ...defaultPose(), ...patch } : null;
      },
      engine: this.engine,
      renderer: this.renderer,
      bingo,
      selectBreed: (breed, animate) => {
        this.characterStage.selectBreed(breed, animate ?? false);
        this.settings = { ...this.settings, breed };
        this.onBreedChange?.(breed);
      },
      debugHandover: (from, to, t) => this.characterStage.debugHandoverFrame(from, to, t),
      clearHandover: () => this.characterStage.clearDebugHandover(),
    };
  }

  private applyAction(a: string): void {
    if (a === "show") this.visible = true;
    else if (a === "hide") this.visible = false;
    else if (a === "settings") {
      console.info("打开设置");
    }
  }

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

  applyFrame(f: PetInputFrame): void {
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

    const now = Date.now();
    for (const p of f.pulses) {
      if (now - p.atMs > 200) continue;
      if (p.code.startsWith("Wheel")) continue;
      const channel = p.code.startsWith("Mouse") ? "mouse" : "keyboard";
      this.sound.play(channel, this.settings);
    }
    this.syncRecoveryVisibility();
  }

  applySettings(s: Settings): void {
    const breedChanged = s.breed !== this.settings.breed;
    this.settings = s;
    this.engine.configure(this.toEngineSettings());
    this.syncRendererOptions();
    this.syncRecoveryVisibility();
    this.characterStage.configure({
      duelVoice: s.duelVoice,
      reducedMotion: s.reducedMotion,
      animationEnabled: s.animationEnabled,
    });
    if (breedChanged) {
      this.characterStage.selectBreed(s.breed, s.handoverAnimation && !s.reducedMotion && !s.paused);
      this.onBreedChange?.(s.breed);
    }
  }

  private syncRecoveryVisibility(): void {
    if (!this.gateway.isNative) return;
    const need = this.settings.clickThrough;
    if (need !== this.recoveryShown) {
      this.recoveryShown = need;
      this.onRecoveryChange?.(need);
      if (!need) this.renderer.setRecoveryRect(null);
    }
  }

  private async setupNativeInteractions(): Promise<void> {
    const bingo = this.characterStage.getBingoController();
    let lastX: number | null = null;
    let lastY: number | null = null;
    let lastT = performance.now();
    let settleTimer: ReturnType<typeof setTimeout> | null = null;

    const unmove = await this.dragPort.onWindowMoved((pos) => {
      if (!this.characterStage.isUsingBingo() || this.characterStage.isHandoverActive()) return;
      const now = performance.now();
      if (lastX !== null && lastY !== null) {
        const dt = Math.max(0.01, (now - lastT) / 1000);
        const vx = ((pos.x - lastX) / dt) / 900;
        const vy = ((pos.y - lastY) / dt) / 900;
        if (Math.hypot(pos.x - lastX, pos.y - lastY) > 1.5) {
          bingo.beginDrag();
          bingo.updateDragVelocity(vx, vy);
          if (settleTimer !== null) globalThis.clearTimeout(settleTimer);
          settleTimer = globalThis.setTimeout(() => {
            bingo.endDrag();
            settleTimer = null;
          }, 160);
        }
      }
      lastX = pos.x;
      lastY = pos.y;
      lastT = now;
    });

    this.unlisteners.push(() => {
      unmove();
      if (settleTimer !== null) globalThis.clearTimeout(settleTimer);
    });

    const hitTimer = globalThis.setInterval(() => {
      if (!this.gateway.isNative || this.disposed) return;
      const regions = this.renderer.hitRegions();
      const json = JSON.stringify(regions);
      if (json === this.lastHitRegionsJson || this.hitRegionsBusy) return;
      this.hitRegionsBusy = true;
      this.lastHitRegionsJson = json;
      void this.gateway
        .setHitRegions(regions)
        .catch((err) => console.warn("set_hit_regions 失败", err))
        .finally(() => {
          this.hitRegionsBusy = false;
        });
    }, 200);
    this.unlisteners.push(() => globalThis.clearInterval(hitTimer));

    await this.checkBounds();
  }

  private async checkBounds(): Promise<void> {
    if (this.boundsCheckDone || !this.gateway.isNative) return;
    const fits = () => {
      const s = this.viewport.getWindowSize();
      return Math.abs(s.width - CANVAS_WIDTH) <= 2 && Math.abs(s.height - CANVAS_HEIGHT) <= 2;
    };
    if (!fits()) {
      for (let i = 0; i < 2 && !fits(); i++) {
        try {
          const s = this.viewport.getWindowSize();
          await this.gateway.resetWindowBounds(Math.round(CANVAS_WIDTH * s.dpr), Math.round(CANVAS_HEIGHT * s.dpr));
          await new Promise((r) => setTimeout(r, 300));
        } catch (err) {
          console.warn("窗口尺寸校准失败", err);
        }
      }
      if (!fits()) {
        const s = this.viewport.getWindowSize();
        console.warn("视口与场景不一致", s.width, s.height, s.dpr);
      }
    }
    this.boundsCheckDone = true;
  }

  private loop = (t: number): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (!this.visible) {
      this.lastTick = t;
      this.sound.stopAll();
      return;
    }

    const pulses = this.inputProvider.drainPulses();
    const now = Date.now();

    const rawCursor = this.inputProvider.cursor();
    let demoCursorWorld: { x: number; y: number } | null = null;
    if (rawCursor) {
      const m = this.viewport.getCanvasMetrics();
      const dpr = m.pixelWidth / CANVAS_WIDTH;
      const cx = (rawCursor.x - m.rectLeft) * dpr;
      const cy = (rawCursor.y - m.rectTop) * dpr;
      const k = WORLD_K(this.settings.scale);
      demoCursorWorld = {
        x: (cx - ANCHOR_X) / k + 230,
        y: (cy - ANCHOR_Y) / k + 405,
      };
    }

    for (const p of pulses) {
      if (now - p.atMs > 200) continue;
      if (p.code.startsWith("Wheel")) continue;
      const channel = p.code.startsWith("Mouse") ? "mouse" : "keyboard";
      this.sound.play(channel, this.settings);
    }

    if (!this.gateway.isNative && (pulses.length > 0 || demoCursorWorld)) {
      const frame: Parameters<PoseEngine["receive"]>[0] = {
        seq: 0,
        keys: new Set(this.inputProvider.heldKeys()),
        buttons: new Set(this.inputProvider.heldButtons()),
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
    const shown: Pose = this.debugPose ?? pose;
    const handoverActive = this.characterStage.isHandoverActive();
    if (this.characterStage.isUsingBingo() || handoverActive) {
      this.characterStage.update(dt, shown);
    }

    const bingoActive =
      this.characterStage.isUsingBingo() && this.characterStage.getBingoController().isActiveMotion();
    const active =
      pulses.length > 0 ||
      pose.pressed.size > 0 ||
      pose.bubbles.length > 0 ||
      pose.active ||
      bingoActive ||
      handoverActive;
    const minInterval = active ? 1000 / 60 : 1000 / 24;
    if (t - this.lastRender < minInterval - 1) return;
    this.lastRender = t;

    this.renderer.draw(shown, now);
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (typeof cancelAnimationFrame === "function" && this.raf) {
      cancelAnimationFrame(this.raf);
    }
    this.inputProvider.stop();
    this.sound.dispose();
    this.characterStage.dispose();
    for (const un of this.unlisteners) un();
    this.unlisteners = [];
    this.gateway.dispose();
  }
}
