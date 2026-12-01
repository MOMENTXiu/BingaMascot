// 奶蛙（Naiwa）大笑动画、挥手换岗交接、ProceduralNaiwaActor 与 .reapet 自定义色板测试
import { describe, expect, it } from "vitest";
import {
  HANDOVER_TIMELINE,
  NaiwaHandover,
  handoverPoses,
  naiwaHandoverHitRegions,
} from "../src/abilities/character/naiwa/handover";
import {
  LAUGH_ENVELOPE,
  LAUGH_TIMELINE,
  NaiwaLaugh,
  computeLaughFrame,
  laughHitRegions,
  sampleEnvelope,
} from "../src/abilities/character/naiwa/laugh";
import { NAIWA_BREEDS, naiwaPaletteOf } from "../src/abilities/character/naiwa/palette";
import { sittingHitRegions } from "../src/abilities/character/naiwa/shared";
import { HandoverDirector } from "../src/abilities/pet/handoverDirector";
import { validateReapetBundle } from "../src/abilities/pet/petPackCodec";
import { DEFAULT_BUILTIN_MANIFESTS, PetRegistry } from "../src/abilities/pet/petRegistry";
import { ProceduralNaiwaActor } from "../src/abilities/pet/proceduralNaiwaActor";
import { createZeroSignals } from "../src/abilities/pet/signals";
import { defaultPose } from "../src/abilities/pose/pose";
import type { ReapetBundleV1 } from "../src/types/petManifest";

describe("奶蛙模型移植：大笑、交接、角色适配器与自定义包校验", () => {
  it("音强包络覆盖 8.25s 笑声音轨并在静音段回落到 0", () => {
    expect(LAUGH_ENVELOPE.length).toBe(165);
    expect(sampleEnvelope(-10)).toBe(0);
    expect(sampleEnvelope(300)).toBeGreaterThan(0.7);
    expect(sampleEnvelope(3000)).toBeGreaterThan(0.15);
    expect(sampleEnvelope(LAUGH_TIMELINE.audioDur + 20)).toBe(0);
  });

  it("大笑动作编排随时间推进：仰天狂笑 → 喘气偷瞄 → 双手抱头狂笑", () => {
    const act1 = computeLaughFrame("naiwa", LAUGH_TIMELINE.audioOffset + 400);
    expect(act1.standMix).toBe(1);
    expect(act1.headTiltBack).toBeGreaterThan(0.6);
    expect(act1.eyeOpen).toBeLessThan(0.1);
    expect(act1.headGrab).toBeLessThan(0.05);

    const act3 = computeLaughFrame("naiwa", LAUGH_TIMELINE.audioOffset + 3200);
    expect(act3.eyeOpen).toBeGreaterThan(0.8);
    expect(act3.headGrab).toBeLessThan(0.1);

    const act4 = computeLaughFrame("naiwa", LAUGH_TIMELINE.audioOffset + 5000);
    expect(act4.headGrab).toBeGreaterThan(0.9);
    expect(act4.eyeOpen).toBeLessThan(0.1);
    expect(laughHitRegions(act4).length).toBe(2);
  });

  it("NaiwaLaugh 控制器支持触发、再次点击中断和播完自动结束", () => {
    const ctrl = new NaiwaLaugh();
    expect(ctrl.playing).toBe(false);
    expect(ctrl.toggle(1000)).toBe(true);
    expect(ctrl.playing).toBe(true);
    expect(ctrl.frame("naiwa", 2500)?.elapsed).toBe(1500);
    expect(ctrl.toggle(2600)).toBe(false);
    expect(ctrl.playing).toBe(false);

    ctrl.start(5000);
    expect(ctrl.frame("naiwa-matcha", 5000 + LAUGH_TIMELINE.end + 10)).toBeNull();
    expect(ctrl.playing).toBe(false);
  });

  it("三款内置奶蛙色板各不相同且走入/挥手/接班时序完整", () => {
    expect(naiwaPaletteOf("naiwa").bodyMid).not.toBe(naiwaPaletteOf("naiwa-matcha").bodyMid);
    expect(naiwaPaletteOf("naiwa-matcha").bodyMid).not.toBe(naiwaPaletteOf("naiwa-pink").bodyMid);
    expect(naiwaPaletteOf("naiwa").limbTip).toBe("#787059");

    const handover = new NaiwaHandover();
    handover.select("naiwa", 0, false);
    handover.select("naiwa-matcha", 1000, true);
    expect(handover.playing).toBe(true);

    const approach = handover.frame(1000 + 800, 1);
    expect(approach).not.toBeNull();
    expect(approach?.resident?.breed).toBe("naiwa");
    expect(approach?.visitor.breed).toBe("naiwa-matcha");
    expect(approach!.visitor.x).toBeLessThan(200);

    const greet = handover.frame(1000 + HANDOVER_TIMELINE.approachEnd + 700, 1);
    expect(greet?.visitor.happy).toBe(true);
    expect(greet?.visitor.wave).toBeGreaterThan(0.3);
    expect(greet?.resident?.happy).toBe(true);

    const done = handover.frame(1000 + HANDOVER_TIMELINE.end + 10, 1);
    expect(done).toBeNull();
    expect(handover.playing).toBe(false);
    expect(handover.chosen).toBe("naiwa-matcha");

    const pose = defaultPose();
    expect(sittingHitRegions(pose).length).toBeGreaterThanOrEqual(5);
    const frame = handoverPoses("naiwa", "naiwa-pink", HANDOVER_TIMELINE.approachEnd + 500, 1);
    expect(naiwaHandoverHitRegions(frame).length).toBe(4);
  });

  it("ProceduralNaiwaActor 点击触发大笑并报告动态阴影与可中断生命周期", () => {
    const actor = new ProceduralNaiwaActor({
      manifest: DEFAULT_BUILTIN_MANIFESTS.naiwa!,
    });
    const pose = defaultPose();
    actor.update(0.016, createZeroSignals(), pose);

    expect(actor.isLaughing()).toBe(false);
    expect(actor.providesOwnShadow()).toBe(false);
    expect(actor.handleClick(230, 140)).toBe(true);
    expect(actor.isLaughing()).toBe(true);
    expect(actor.providesOwnShadow()).toBe(true);
    expect(actor.isActiveMotion()).toBe(true);
    expect(actor.getState()).toBe("laugh");

    // 进入第 3 幕后点击应切换停止大笑
    actor.update(0.25, createZeroSignals(), pose);
    actor.update(0.25, createZeroSignals(), pose);
    expect(actor.handleClick(230, 220)).toBe(true);
    expect(actor.isLaughing()).toBe(false);
    expect(actor.providesOwnShadow()).toBe(false);

    // stopTransientEffects 可在切角或静音时立即清理大笑状态
    actor.playMotion("laugh");
    expect(actor.isLaughing()).toBe(true);
    actor.stopTransientEffects();
    expect(actor.isLaughing()).toBe(false);
    expect(actor.getState()).toBe("idle");

    actor.dispose();
    expect(actor.isDisposed()).toBe(true);
  });

  it("HandoverDirector 对双奶蛙使用 naiwa-greet，跨物种（Bingo↔Naiwa）自动切换通用推走演出", () => {
    const registry = new PetRegistry();
    const director = new HandoverDirector();

    director.start(registry, "naiwa", "naiwa-pink", true, 1000);
    expect(director.isActive()).toBe(true);
    const naiwaRegions = director.hitRegions(registry, defaultPose(), 1, 2200);
    expect(naiwaRegions?.length).toBe(4);

    director.start(registry, "bingo", "naiwa", true, 2000);
    expect(director.isActive()).toBe(true);
    const genericRegions = director.hitRegions(registry, defaultPose(), 1, 2400);
    expect(genericRegions?.length).toBeGreaterThanOrEqual(1);

    director.dispose();
    registry.dispose();
  });

  it("自定义 procedural-naiwa .reapet 包支持校验、注册渲染并拒绝缺失配色字段或内置 ID", () => {
    const customPalette = {
      ...NAIWA_BREEDS.naiwa,
      bodyTop: "#b8f3ff",
      bodyMid: "#6ad8f5",
      bodyLow: "#2ba4c9",
    };

    const customBundle: ReapetBundleV1 = {
      format: "reapet-bundle/v1",
      exportedAt: "2026-12-01T00:00:00.000Z",
      manifest: {
        ...DEFAULT_BUILTIN_MANIFESTS.naiwa!,
        id: "custom-sky-naiwa",
        name: "海盐蓝奶蛙",
      },
      files: {
        "palette.json": {
          encoding: "utf8",
          mime: "application/json",
          content: JSON.stringify(customPalette),
        },
        "avatar.svg": {
          encoding: "utf8",
          mime: "image/svg+xml",
          content: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'></svg>",
        },
      },
    };

    const validResult = validateReapetBundle(customBundle);
    expect(validResult.ok).toBe(true);

    const registry = new PetRegistry();
    registry.registerBundle(customBundle);
    const customActor = registry.getOrCreateActor("custom-sky-naiwa");
    expect(customActor).toBeInstanceOf(ProceduralNaiwaActor);
    expect((customActor as ProceduralNaiwaActor).getPalette().bodyMid).toBe("#6ad8f5");
    registry.dispose();

    const invalidBundle: ReapetBundleV1 = {
      ...customBundle,
      manifest: { ...customBundle.manifest, id: "custom-bad-naiwa" },
      files: {
        "palette.json": {
          encoding: "utf8",
          mime: "application/json",
          content: JSON.stringify({ bodyTop: "#ffffff" }),
        },
      },
    };
    const badResult = validateReapetBundle(invalidBundle);
    expect(badResult.ok).toBe(false);
  });
});
