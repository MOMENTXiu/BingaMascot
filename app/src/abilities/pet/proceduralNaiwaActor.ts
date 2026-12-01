import type { PetCapabilities, PetManifestV1 } from "../../types/petManifest";
import { isBuiltinPetId, isProceduralNaiwaAssets } from "../../types/petManifest";
import type { EllipseRegion } from "../../types/protocol";
import { drawWalkingNaiwa, type WalkNaiwa } from "../character/naiwa/handover";
import {
  NaiwaLaugh,
  drawLaughBack,
  drawLaughFront,
  laughHitRegions,
  type LaughFrame,
} from "../character/naiwa/laugh";
import { NaiwaLaughVoice } from "../character/naiwa/laughVoice";
import {
  naiwaPaletteOf,
  parseNaiwaPaletteJson,
  type NaiwaPalette,
} from "../character/naiwa/palette";
import { sittingHitRegions } from "../character/naiwa/shared";
import {
  drawSittingNaiwaBack,
  drawSittingNaiwaFront,
} from "../character/naiwa/sitting";
import { defaultPose, type Pose } from "../pose/pose";
import type { PetActor, PetActorEvent, PetTransform } from "./petActor";
import type { NormalizedPetSignals } from "./signals";

export interface ProceduralNaiwaActorOptions {
  manifest: PetManifestV1;
  resolveAssetUrl?: (relPath: string) => string;
  initialPalette?: NaiwaPalette;
  onDispose?: () => void;
}

/**
 * 程序化奶蛙角色适配器：
 * 包装 `naiwa/sitting.ts`、`naiwa/laugh.ts`（8.25s 视频同款 5 幕大笑）、
 * `naiwa/laughVoice.ts`（纯 WebAudio）与 `naiwa/handover.ts` 实现统一 `PetActor` 接口；
 * 全部运行时状态封装于实例内，避免全局可变单例，支持用户自定义 `.reapet` 色板。
 */
export class ProceduralNaiwaActor implements PetActor {
  readonly id: string;
  readonly manifest: PetManifestV1;
  readonly capabilities: PetCapabilities;

  private readonly resolveUrl: (relPath: string) => string;
  private readonly onDisposeCb?: () => void;
  private readonly laugh = new NaiwaLaugh();
  private readonly laughVoice: NaiwaLaughVoice;

  private palette: NaiwaPalette;
  private readonly hasInitialPalette: boolean;
  private ready = true;
  private disposed = false;
  private loadingPromise: Promise<void> | null = null;
  private lastPose: Pose = defaultPose();
  private lastSignals: NormalizedPetSignals | null = null;
  private nowMs = 0;
  private cachedLaughFrame: LaughFrame | null = null;
  private reducedMotion = false;
  private animationEnabled = true;
  private voiceEnabled = true;
  private listeners = new Set<(ev: PetActorEvent) => void>();

  constructor(options: ProceduralNaiwaActorOptions) {
    this.id = options.manifest.id;
    this.manifest = options.manifest;
    this.capabilities = options.manifest.capabilities;
    this.resolveUrl =
      options.resolveAssetUrl ?? ((rel) => `/assets/pets/${options.manifest.id}/${rel}`);
    this.onDisposeCb = options.onDispose;
    this.hasInitialPalette = Boolean(options.initialPalette);
    this.palette = options.initialPalette ?? naiwaPaletteOf(options.manifest.id);

    const laughVoiceSpec = isProceduralNaiwaAssets(options.manifest.assets)
      ? options.manifest.assets.laughVoice
      : undefined;
    const laughAudioUrl = laughVoiceSpec
      ? laughVoiceSpec.startsWith("/")
        ? laughVoiceSpec
        : this.resolveUrl(laughVoiceSpec)
      : "/assets/laugh.wav";
    this.laughVoice = new NaiwaLaughVoice(laughAudioUrl);
  }

  private applyPaletteJson(raw: unknown): boolean {
    const parsed = parseNaiwaPaletteJson(raw);
    if (!parsed) return false;
    this.palette = parsed;
    return true;
  }

  init(): Promise<void> {
    if (this.disposed || this.hasInitialPalette) {
      this.ready = true;
      return Promise.resolve();
    }
    if (this.loadingPromise) return this.loadingPromise;
    if (!isProceduralNaiwaAssets(this.manifest.assets)) {
      return Promise.resolve();
    }
    const paletteUrl = this.resolveUrl(this.manifest.assets.palette);
    if (paletteUrl.startsWith("data:")) {
      try {
        const commaIdx = paletteUrl.indexOf(",");
        const meta = commaIdx >= 0 ? paletteUrl.slice(0, commaIdx) : "";
        const payload = commaIdx >= 0 ? paletteUrl.slice(commaIdx + 1) : "";
        const rawText = meta.includes(";base64")
          ? atob(payload)
          : decodeURIComponent(payload);
        const json = JSON.parse(rawText) as unknown;
        if (this.applyPaletteJson(json) || isBuiltinPetId(this.id)) {
          this.ready = true;
          return Promise.resolve();
        }
        return Promise.reject(new Error(`自定义奶蛙角色 '${this.id}' 色板格式无效`));
      } catch (err) {
        if (isBuiltinPetId(this.id)) {
          this.ready = true;
          return Promise.resolve();
        }
        return Promise.reject(err);
      }
    }

    this.loadingPromise = fetch(paletteUrl)
      .then(async (res) => {
        if (!res.ok) {
          if (!isBuiltinPetId(this.id)) {
            throw new Error(`加载自定义奶蛙角色 '${this.id}' 色板失败 (HTTP ${res.status})`);
          }
          return;
        }
        const json = (await res.json()) as unknown;
        if (!this.applyPaletteJson(json) && !isBuiltinPetId(this.id)) {
          throw new Error(`自定义奶蛙角色 '${this.id}' 色板缺少必需颜色字段`);
        }
      })
      .catch((err) => {
        if (!isBuiltinPetId(this.id)) {
          throw err;
        }
      })
      .finally(() => {
        this.ready = true;
      });
    return this.loadingPromise;
  }

  isReady(): boolean {
    return this.ready;
  }

  getPalette(): NaiwaPalette {
    return this.palette;
  }

  isLaughing(): boolean {
    return this.laugh.playing;
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  setAnimationEnabled(enabled: boolean): void {
    this.animationEnabled = enabled;
    if (!enabled) {
      this.stopTransientEffects();
    }
  }

  setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;
    this.laughVoice.enabled = enabled;
    if (!enabled) {
      this.laughVoice.sync(null, this.nowMs);
    } else if (this.laugh.playing) {
      this.laughVoice.sync(this.laugh.audioStart, this.nowMs);
    }
  }

  stopTransientEffects(): void {
    const wasPlaying = this.laugh.playing;
    this.laugh.stop();
    this.cachedLaughFrame = null;
    this.laughVoice.sync(null, this.nowMs);
    if (wasPlaying) {
      this.emitEvent({ type: "motionEnd", motion: "laugh", atMs: Date.now() });
    }
  }

  providesOwnShadow(): boolean {
    return this.laugh.playing;
  }

  onEvent(cb: (ev: PetActorEvent) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emitEvent(ev: PetActorEvent): void {
    for (const cb of this.listeners) cb(ev);
  }

  setState(state: string): void {
    if (this.disposed) return;
    if (state === "laugh") {
      this.playMotion("laugh");
    } else if (state === "idle") {
      this.stopTransientEffects();
    }
  }

  getState(): string {
    if (this.laugh.playing) return "laugh";
    if (this.lastPose.paused) return "paused";
    if (this.lastPose.sleeping) return "sleeping";
    if (this.lastPose.privacy) return "privacy";
    if (this.lastPose.mouseReach > 0.25 || this.lastPose.buttons.size > 0) return "mouse";
    if (this.lastPose.keyboardReady > 0.05 || this.lastPose.pressed.size > 0) return "typing";
    return "idle";
  }

  playMotion(motion: string): void {
    if (this.disposed) return;
    if (motion === "laugh" && this.animationEnabled) {
      const started = this.laugh.toggle(this.nowMs);
      if (started) {
        this.cachedLaughFrame = this.laugh.frame(this.id, this.nowMs, this.reducedMotion);
        this.laughVoice.enabled = this.voiceEnabled;
        this.laughVoice.sync(this.laugh.audioStart, this.nowMs);
        this.emitEvent({ type: "motionStart", motion: "laugh", atMs: Date.now() });
      } else {
        this.cachedLaughFrame = null;
        this.laughVoice.sync(null, this.nowMs);
        this.emitEvent({ type: "motionEnd", motion: "laugh", atMs: Date.now() });
      }
    }
  }

  private applyTypingFallback(pose: Pose, signals: NormalizedPetSignals): Pose {
    if (this.reducedMotion || !this.animationEnabled) return pose;
    const fb = this.manifest.interactions.typingFallback ?? "none";
    if (fb === "none" || signals.typingPulse <= 0.01) return pose;
    const p = signals.typingPulse;
    if (fb === "nod") {
      return { ...pose, headPitch: pose.headPitch + p * 0.14 };
    }
    if (fb === "bounce") {
      return { ...pose, trunk: { x: pose.trunk.x, y: pose.trunk.y + p * 3.5 } };
    }
    return pose;
  }

  update(dt: number, signals: NormalizedPetSignals, pose?: Pose): void {
    if (this.disposed) return;
    const clampedDt = Math.max(0, Math.min(0.25, dt));
    this.nowMs += clampedDt * 1000;
    this.lastSignals = signals;
    const base = pose ?? defaultPose();
    this.lastPose = this.applyTypingFallback(base, signals);

    if (base.sleeping || base.paused || !this.animationEnabled) {
      if (this.laugh.playing) {
        this.stopTransientEffects();
      }
      return;
    }

    const wasPlaying = this.laugh.playing;
    this.cachedLaughFrame = this.laugh.frame(this.id, this.nowMs, this.reducedMotion);
    if (wasPlaying && !this.cachedLaughFrame) {
      this.laughVoice.sync(null, this.nowMs);
      this.emitEvent({ type: "motionEnd", motion: "laugh", atMs: Date.now() });
    } else if (this.cachedLaughFrame) {
      this.laughVoice.sync(this.voiceEnabled ? this.laugh.audioStart : null, this.nowMs);
    }
  }

  private anchorOffset(): { x: number; y: number } {
    const a = this.manifest.stageAlignment.worldAnchor;
    return a ? { x: a.x - 230, y: a.y - 330 } : { x: 0, y: 0 };
  }

  drawBack(ctx: CanvasRenderingContext2D): void {
    if (this.disposed) return;
    const off = this.anchorOffset();
    const frame =
      this.cachedLaughFrame ??
      (this.laugh.playing ? this.laugh.frame(this.id, this.nowMs, this.reducedMotion) : null);

    if (off.x !== 0 || off.y !== 0) {
      ctx.save();
      ctx.translate(off.x, off.y);
      if (frame) {
        drawLaughBack(ctx, frame, this.lastPose, this.palette);
      } else {
        drawSittingNaiwaBack(ctx, this.lastPose, this.palette);
      }
      ctx.restore();
      return;
    }

    if (frame) {
      drawLaughBack(ctx, frame, this.lastPose, this.palette);
    } else {
      drawSittingNaiwaBack(ctx, this.lastPose, this.palette);
    }
  }

  drawFront(ctx: CanvasRenderingContext2D): void {
    if (this.disposed) return;
    const off = this.anchorOffset();
    const frame =
      this.cachedLaughFrame ??
      (this.laugh.playing ? this.laugh.frame(this.id, this.nowMs, this.reducedMotion) : null);

    if (off.x !== 0 || off.y !== 0) {
      ctx.save();
      ctx.translate(off.x, off.y);
      if (frame) {
        drawLaughFront(ctx, frame, this.lastPose, this.palette);
      } else {
        drawSittingNaiwaFront(ctx, this.lastPose, this.palette);
      }
      ctx.restore();
      return;
    }

    if (frame) {
      drawLaughFront(ctx, frame, this.lastPose, this.palette);
    } else {
      drawSittingNaiwaFront(ctx, this.lastPose, this.palette);
    }
  }

  drawWithTransform(
    ctx: CanvasRenderingContext2D,
    transform: PetTransform,
    pass: "back" | "front" | "all",
    pose: Pose,
  ): void {
    if (this.disposed || transform.alpha <= 0.01) return;

    if (transform.useWalkingSprite) {
      if (pass === "front") return;
      const step = (transform.walkingPhase ?? 0) * Math.PI * 2.4;
      const walkNaiwa: WalkNaiwa = {
        breed: this.id,
        palette: this.palette,
        x: transform.x,
        y: transform.y,
        waddle: Math.sin(step) * 0.06,
        bob: -Math.abs(Math.sin(step)) * 4.5,
        step,
        stride: 0.75,
        lookX: transform.signalOverrides?.gazeX ?? 0.5,
        wave: 0,
        happy: false,
        sitMix: 0,
      };
      ctx.save();
      ctx.globalAlpha *= transform.alpha;
      drawWalkingNaiwa(ctx, walkNaiwa, this.palette);
      ctx.restore();
      return;
    }

    const w = Math.max(0, Math.min(1, transform.working));
    const base = defaultPose();
    const ov = transform.paramOverrides ?? {};
    const look = ov.look ?? (transform.signalOverrides?.gazeX ?? 0);
    const tension = ov.tension ?? 0;
    const pushBack = ov.pushBack ?? 0;
    const pawLift = transform.y < 328 ? 16 : 0;

    const mix = (a: number, b: number) => a + (b - a) * w;
    const blendedPose: Pose = {
      ...base,
      headYaw: mix(look, pose.headYaw),
      headPitch: mix(0, pose.headPitch),
      gaze: {
        x: mix(look * 10, pose.gaze.x),
        y: mix(0, pose.gaze.y),
      },
      left: {
        x: mix(209 - 10 * tension - 26 * pushBack, pose.left.x),
        y: mix(322 - 22 * tension - 34 * pushBack - pawLift, pose.left.y),
        vx: 0,
        vy: 0,
      },
      right: {
        x: mix(250 + 8 * tension, pose.right.x),
        y: mix(323 - 14 * tension - pawLift, pose.right.y),
        vx: 0,
        vy: 0,
      },
      keyboardReady: pose.keyboardReady * w,
      mouseReach: pose.mouseReach * w,
      closed: pose.closed * w,
    };

    ctx.save();
    ctx.globalAlpha *= transform.alpha;
    ctx.translate(transform.x, transform.y);
    if (transform.tilt !== 0) ctx.rotate(transform.tilt);
    if (transform.scaleX !== 1 || transform.scaleY !== 1) {
      ctx.scale(transform.scaleX, transform.scaleY);
    }
    ctx.translate(-230, -330);

    if (pass === "back" || pass === "all") {
      drawSittingNaiwaBack(ctx, blendedPose, this.palette);
    }
    if (pass === "front" || pass === "all") {
      drawSittingNaiwaFront(ctx, blendedPose, this.palette);
    }

    ctx.restore();
  }

  hitRegions(pose: Pose): EllipseRegion[] {
    const frame =
      this.cachedLaughFrame ??
      (this.laugh.playing ? this.laugh.frame(this.id, this.nowMs, this.reducedMotion) : null);
    const regions = frame ? laughHitRegions(frame) : sittingHitRegions(pose);
    const off = this.anchorOffset();
    if (off.x === 0 && off.y === 0) return regions;
    return regions.map((r) => ({ ...r, x: r.x + off.x, y: r.y + off.y }));
  }

  isPointInCharacter(worldX: number, worldY: number): boolean {
    for (const r of this.hitRegions(this.lastPose)) {
      const cx = r.x + r.width * 0.5;
      const cy = r.y + r.height * 0.5;
      const rx = Math.max(1, r.width * 0.5);
      const ry = Math.max(1, r.height * 0.5);
      const nx = (worldX - cx) / rx;
      const ny = (worldY - cy) / ry;
      if (nx * nx + ny * ny <= 1.1) return true;
    }
    return false;
  }

  handleClick(worldX: number, worldY: number): boolean {
    if (!this.capabilities.clickReactions || this.disposed) return false;
    if (!this.isPointInCharacter(worldX, worldY)) return false;
    this.emitEvent({ type: "click", zone: "body", atMs: Date.now() });
    this.playMotion("laugh");
    return true;
  }

  isActiveMotion(): boolean {
    return this.laugh.playing || (this.lastSignals?.typingPulse ?? 0) > 0.05;
  }

  isDisposed(): boolean {
    return this.disposed;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.laugh.stop();
    this.cachedLaughFrame = null;
    this.laughVoice.dispose();
    this.listeners.clear();
    this.onDisposeCb?.();
  }
}
