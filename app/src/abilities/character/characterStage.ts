// 角色舞台编排:拥有清晰实例作用域与 dispose() 的有状态 Ability
// 基于 PetRegistry、PetActor、SignalNormalizer 与 HandoverDirector 统一编排任意角色（Bingo / 粉色小猪 / 黑猫 / 暹罗猫 / 自定义 .reapet 包）。

import { isBuiltinPetId, type PetPackSummary, type ReapetBundleV1 } from "../../types/petManifest";
import type { Breed, EllipseRegion } from "../../types/protocol";
import { BingoController } from "../bingo/controller";
import { HandoverDirector } from "../pet/handoverDirector";
import type { PetActor } from "../pet/petActor";
import { PetRegistry } from "../pet/petRegistry";
import { createZeroSignals, poseToNormalizedSignals } from "../pet/signals";
import type { Pose } from "../pose/pose";
import type { CharacterRenderLayer } from "../scene/renderer";

export interface CharacterConfigureOptions {
  duelVoice?: boolean;
  reducedMotion?: boolean;
  animationEnabled?: boolean;
}

/**
 * 角色舞台实例:
 * 所有者为 PetSessionActivity（或独立测试），生命周期随会话创建与 dispose() 释放，
 * 避免模块级可变全局状态在多会话或测试间互相污染。
 */
export class CharacterStage implements CharacterRenderLayer {
  private readonly registry: PetRegistry;
  private readonly bingo: BingoController;
  private readonly handover = new HandoverDirector();

  private activeBreed: Breed = "bingo";
  private scale = 1;
  private reducedMotion = false;
  private animationEnabled = true;
  private debugWireframe = false;
  private lastFlashAt = 0;
  private typingPulseBoost = 0;
  private lastLoadError: Error | null = null;
  private disposed = false;

  constructor(bingo?: BingoController, registry?: PetRegistry) {
    this.registry = registry ?? new PetRegistry();
    this.bingo = bingo ?? new BingoController();
    this.registry.setActor("bingo", this.bingo.meshActor);
  }

  getRegistry(): PetRegistry {
    return this.registry;
  }

  getBingoController(): BingoController {
    return this.bingo;
  }

  activeActor(): PetActor | null {
    if (this.disposed) return null;
    return this.registry.getOrCreateActor(this.activeBreed);
  }

  isDisposed(): boolean {
    return this.disposed;
  }

  getLastLoadError(): Error | null {
    return this.lastLoadError;
  }

  private async initializeWithSafeFallback(breed: Breed): Promise<void> {
    if (this.disposed) return;
    try {
      await this.registry.ensureActorInitialized(breed);
      if (!this.disposed && this.activeBreed === breed) {
        this.lastLoadError = null;
      }
    } catch (err) {
      if (this.disposed) return;
      const error = err instanceof Error ? err : new Error(String(err));
      this.lastLoadError = error;
      if (breed !== "bingo") {
        console.warn(`Failed to initialize pet actor '${breed}', falling back to 'bingo':`, error);
        if (!isBuiltinPetId(breed)) {
          this.registry.unregister(breed);
        }
        if (this.activeBreed === breed) {
          this.activeBreed = "bingo";
          this.handover.stop();
          await this.registry.ensureActorInitialized("bingo").catch((fallbackErr) => {
            console.warn("Fallback 'bingo' initialization failed:", fallbackErr);
          });
        }
      } else {
        console.warn("Failed to initialize default pet actor 'bingo':", error);
      }
    }
  }

  async init(basePath?: string): Promise<void> {
    if (this.disposed) return;
    if (basePath) {
      await this.bingo.init(basePath).catch((err) => {
        console.warn("Bingo basePath init error:", err);
      });
    }
    await this.registry.loadBuiltins();
    if (this.disposed) return;
    // 确保默认 BingoController 在 loadBuiltins 更新清单后仍保持注册（避免丢弃测试中注入的 mockRenderer）
    this.registry.setActor("bingo", this.bingo.meshActor);
    await this.initializeWithSafeFallback(this.activeBreed);
  }

  /** 将后端宠物包列表同步至本地注册表（惰性按需读取 .reapet 资源） */
  async syncPacks(
    packs: PetPackSummary[],
    readBundle?: (id: string) => Promise<ReapetBundleV1>,
  ): Promise<void> {
    if (this.disposed) return;
    const incomingIds = new Set(packs.map((p) => p.id));
    for (const existing of this.registry.listSummaries()) {
      if (!existing.builtin && !incomingIds.has(existing.id)) {
        this.registry.unregister(existing.id);
      }
    }
    for (const p of packs) {
      if (!p.builtin) {
        this.registry.registerSummary(
          p,
          readBundle ? () => readBundle(p.id) : undefined,
        );
      }
    }
    if (!this.registry.has(this.activeBreed)) {
      this.selectBreed("bingo", false);
    } else {
      await this.initializeWithSafeFallback(this.activeBreed);
    }
  }

  update(dt: number, pose?: Pose): void {
    if (this.disposed) return;
    const actor = this.activeActor();
    if (!actor) return;

    if (pose && !pose.sleeping && !pose.paused) {
      let newestFlash = this.lastFlashAt;
      for (const [, at] of pose.flashes) {
        if (at > newestFlash) newestFlash = at;
      }
      if (newestFlash > this.lastFlashAt) {
        this.lastFlashAt = newestFlash;
        this.typingPulseBoost = 1;
      }
      this.typingPulseBoost = Math.max(0, this.typingPulseBoost - dt * 5.5);
    } else {
      this.typingPulseBoost = 0;
    }

    const signals = pose
      ? poseToNormalizedSignals(pose, { typingPulse: this.typingPulseBoost })
      : createZeroSignals();
    actor.update(dt, signals, pose);
  }

  setDebugWireframe(enabled: boolean): void {
    this.debugWireframe = enabled;
    this.activeActor()?.setDebugWireframe?.(enabled);
  }

  getDebugWireframe(): boolean {
    return this.activeActor()?.getDebugWireframe?.() ?? this.debugWireframe;
  }

  getWireframeCapable(): boolean {
    return Boolean(this.activeActor()?.capabilities.wireframeDebug);
  }

  providesOwnShadow(): boolean {
    const actor = this.activeActor();
    if (!actor) return false;
    return Boolean(actor.manifest.stageAlignment.providesOwnShadow && actor.isReady());
  }

  isUsingBingo(): boolean {
    return this.activeBreed === "bingo";
  }

  isBingoReady(): boolean {
    return this.bingo.isReady();
  }

  isActiveMotion(): boolean {
    if (this.disposed) return false;
    return this.handover.isActive() || Boolean(this.activeActor()?.isActiveMotion?.());
  }

  setScale(scale: number): void {
    this.scale = scale;
  }

  /** 角色切换（双猫走对峙交接，其余任意宠物组合走通用推走/跃入交接） */
  selectBreed(breed: Breed, animate: boolean, now = performance.now()): void {
    if (this.disposed) return;
    const prev = this.activeBreed;
    this.activeBreed = breed;
    this.handover.start(this.registry, prev, breed, animate, now);

    const nextActor = this.activeActor();
    if (nextActor) {
      nextActor.setReducedMotion?.(this.reducedMotion);
      nextActor.setAnimationEnabled?.(this.animationEnabled);
      nextActor.setDebugWireframe?.(this.debugWireframe);
      this.registry.evictInactiveMeshActors(new Set([prev, breed]));
      void this.initializeWithSafeFallback(breed);
    }
  }

  getBreed(): Breed {
    return this.activeBreed;
  }

  configure(opts: CharacterConfigureOptions): void {
    if (typeof opts.duelVoice === "boolean") {
      this.handover.setDuelVoiceEnabled(opts.duelVoice, performance.now());
    }
    if (typeof opts.reducedMotion === "boolean") {
      this.reducedMotion = opts.reducedMotion;
    }
    if (typeof opts.animationEnabled === "boolean") {
      this.animationEnabled = opts.animationEnabled;
    }
    const actor = this.activeActor();
    if (actor) {
      actor.setReducedMotion?.(this.reducedMotion);
      actor.setAnimationEnabled?.(this.animationEnabled);
    }
  }

  isHandoverActive(): boolean {
    return this.handover.isActive();
  }

  debugHandoverFrame(from: Breed, to: Breed, t: number): void {
    this.handover.debugFrame(this.registry, from, to, t, this.scale);
  }

  clearDebugHandover(): void {
    this.handover.clearDebug();
  }

  /** 背层:交接或常驻角色背层(键盘/鼠标之下) */
  drawBack(ctx: CanvasRenderingContext2D, pose: Pose): void {
    if (this.disposed) return;
    if (this.handover.drawBack(ctx, this.registry, pose, this.scale)) {
      return;
    }
    this.activeActor()?.drawBack(ctx);
  }

  /** 前层:交接前层或常驻角色前层(键盘/鼠标之上) */
  drawFront(ctx: CanvasRenderingContext2D, pose: Pose): void {
    if (this.disposed) return;
    if (this.handover.drawFront(ctx, this.registry, pose)) {
      return;
    }
    this.activeActor()?.drawFront(ctx);
  }

  /** 命中区域:与当前角色/交接帧同源 */
  hitRegions(pose: Pose): EllipseRegion[] {
    const handoverRegions = this.handover.hitRegions(this.registry, pose, this.scale);
    if (handoverRegions) return handoverRegions;
    return this.activeActor()?.hitRegions(pose) ?? [];
  }

  /** 卸载释放 GPU/WebGL、音频、Blob ObjectURL 与交接状态 */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.handover.dispose();
    this.registry.dispose();
  }
}
