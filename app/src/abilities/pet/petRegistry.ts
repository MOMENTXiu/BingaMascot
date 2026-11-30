import type { PetManifestV1, PetPackSummary, ReapetBundleV1 } from "../../types/petManifest";
import { isBuiltinPetId } from "../../types/petManifest";
import { MeshRigActor, type AssetResolver } from "./meshRigActor";
import type { PetActor } from "./petActor";
import { bundleToObjectUrls, validateReapetBundle } from "./petPackCodec";
import { HUANGZONGZI_PALETTE, ProceduralCatActor } from "./proceduralCatActor";

/** 内置兜底清单（在测试或静态 manifest 加载完成前提供立即可用的角色定义） */
export const DEFAULT_BUILTIN_MANIFESTS: Record<string, PetManifestV1> = {
  bingo: {
    schemaVersion: 1,
    id: "bingo",
    name: "Bingo（冰狗）",
    subtitle: "2D 骨骼软陶",
    rendererKind: "mesh-rig",
    avatar: "avatar.svg",
    assets: {
      rig: "bingo.rig.json",
      atlas: "bingo_atlas.json",
      atlasImage: "bingo_atlas.png",
      animations: "bingo.animations.json",
    },
    stageAlignment: {
      sourceSize: { w: 1024, h: 1024 },
      groundAnchor: { x: 512, y: 886 },
      assetToWorld: 0.285,
      worldAnchor: { x: 230, y: 335 },
      renderMargin: 320,
      providesOwnShadow: true,
    },
    capabilities: {
      pawIK: true,
      gazeTracking: true,
      mouthMode: "continuous",
      lipSync: true,
      dragPhysics: true,
      clickReactions: true,
      wireframeDebug: true,
      walkingSprite: false,
      states: [
        "idle",
        "hover",
        "happy",
        "wave",
        "thinking",
        "talking",
        "surprised",
        "sleep",
        "dragging",
        "landing",
      ],
      expressions: ["neutral", "happy", "surprised", "sleepy", "thinking", "wink", "talking"],
      motions: ["wave", "happy", "surprised", "bounce", "nod"],
    },
    interactions: {
      hitZones: [
        { id: "body", bone: "Body", offset: { x: 0, y: -195 }, rx: 122, ry: 68, space: "world", action: "happy" },
        { id: "cream_l", bone: "Cream_L_Tip", offset: { x: 0, y: 40 }, rx: 56, ry: 52, space: "world", action: "surprised" },
        { id: "cream_c", bone: "Cream_C_Tip", offset: { x: 0, y: 40 }, rx: 56, ry: 52, space: "world", action: "surprised" },
        { id: "cream_r", bone: "Cream_R_Tip", offset: { x: 0, y: 40 }, rx: 56, ry: 58, space: "world", action: "surprised" },
        { id: "paw_l", bone: "Hand_L", rx: 28, ry: 28, space: "world", action: "wave" },
        { id: "paw_r", bone: "Hand_R", rx: 28, ry: 28, space: "world", action: "wave" },
      ],
      onDoubleClick: "wave",
      typingFallback: "none",
      pettingResponse: { param: "CheekBlush", weight: 0.85 },
    },
    handover: {
      style: "push-squish",
    },
  },
  pig: {
    schemaVersion: 1,
    id: "pig",
    name: "粉色小猪",
    subtitle: "Live2D 骨骼网格",
    rendererKind: "mesh-rig",
    avatar: "avatar.svg",
    assets: {
      rig: "rig.json",
      atlas: "atlas.json",
      atlasImage: "atlas.png",
      animations: "animations.json",
      walkingMeta: "walking/walking.json",
      walkingFrames: [
        "walking/walk_01.png",
        "walking/walk_02.png",
        "walking/walk_03.png",
        "walking/walk_04.png",
        "walking/walk_05.png",
      ],
    },
    stageAlignment: {
      sourceSize: { w: 1024, h: 1024 },
      groundAnchor: { x: 512, y: 872 },
      targetWorldHeight: 270,
      assetToWorld: 0.31,
      worldAnchor: { x: 230, y: 335 },
      renderMargin: 320,
      providesOwnShadow: false,
    },
    capabilities: {
      pawIK: true,
      gazeTracking: true,
      mouthMode: "discrete",
      lipSync: true,
      dragPhysics: true,
      clickReactions: true,
      wireframeDebug: true,
      walkingSprite: true,
      states: [
        "idle",
        "hover",
        "happy",
        "wave",
        "thinking",
        "talking",
        "surprised",
        "sleep",
        "dragging",
        "landing",
      ],
      expressions: ["normal", "typing", "sleeping"],
      motions: ["wave", "happy", "surprised", "bounce", "nod"],
    },
    interactions: {
      hitZones: [
        { id: "ear_l", bone: "Ear_Left", rx: 95, ry: 95, action: "surprised" },
        { id: "ear_r", bone: "Ear_Right", rx: 95, ry: 95, action: "surprised" },
        { id: "nose", bone: "Nose", rx: 90, ry: 75, action: "happy" },
        { id: "belly", bone: "Body_Deformer", offset: { x: 0, y: 60 }, rx: 220, ry: 180, action: "bounce" },
        { id: "paw_l", bone: "Paw_Left", rx: 90, ry: 90, action: "wave" },
        { id: "paw_r", bone: "Paw_Right", rx: 90, ry: 90, action: "wave" },
      ],
      onDoubleClick: "wave",
      typingFallback: "none",
    },
    handover: {
      style: "push-squish",
    },
  },
  black: {
    schemaVersion: 1,
    id: "black",
    name: "黑猫",
    subtitle: "经典矢量手绘",
    rendererKind: "procedural-cat",
    avatar: "avatar.svg",
    assets: {
      palette: "palette.json",
      duelVoice: "/assets/duel.wav",
    },
    stageAlignment: {
      sourceSize: { w: 564, h: 480 },
      groundAnchor: { x: 230, y: 330 },
      assetToWorld: 1,
      worldAnchor: { x: 230, y: 330 },
      providesOwnShadow: false,
    },
    capabilities: {
      pawIK: false,
      gazeTracking: true,
      mouthMode: "none",
      lipSync: false,
      dragPhysics: false,
      clickReactions: false,
      wireframeDebug: false,
      states: ["idle", "typing", "mouse", "sleeping", "privacy", "paused"],
      expressions: [],
      motions: [],
    },
    interactions: {
      hitZones: [],
      typingFallback: "none",
    },
    handover: {
      style: "cat-duel",
      duelGroup: "cat",
      voiceAudio: "/assets/duel.wav",
    },
  },
  siamese: {
    schemaVersion: 1,
    id: "siamese",
    name: "暹罗猫",
    subtitle: "经典矢量手绘",
    rendererKind: "procedural-cat",
    avatar: "avatar.svg",
    assets: {
      palette: "palette.json",
      duelVoice: "/assets/duel.wav",
    },
    stageAlignment: {
      sourceSize: { w: 564, h: 480 },
      groundAnchor: { x: 230, y: 330 },
      assetToWorld: 1,
      worldAnchor: { x: 230, y: 330 },
      providesOwnShadow: false,
    },
    capabilities: {
      pawIK: false,
      gazeTracking: true,
      mouthMode: "none",
      lipSync: false,
      dragPhysics: false,
      clickReactions: false,
      wireframeDebug: false,
      states: ["idle", "typing", "mouse", "sleeping", "privacy", "paused"],
      expressions: [],
      motions: [],
    },
    interactions: {
      hitZones: [],
      typingFallback: "none",
    },
    handover: {
      style: "cat-duel",
      duelGroup: "cat",
      voiceAudio: "/assets/duel.wav",
    },
  },
};

const LEGACY_HUANGZONGZI_MANIFEST: PetManifestV1 = {
  ...DEFAULT_BUILTIN_MANIFESTS.siamese!,
  id: "huangzongzi",
  name: "黄粽子",
  subtitle: "虎斑猫（经典兼容）",
};

interface RegisteredPackEntry {
  summary: PetPackSummary;
  resolveUrl: AssetResolver;
  revoke?: () => void;
  bundleLoader?: () => Promise<ReapetBundleV1>;
}

/**
 * 宠物包注册表：
 * 管理内置宠物（`/assets/pets/{id}/pet.manifest.json`）与用户导入的 `.reapet` 宠物包，
 * 负责实例化 `PetActor` 并在卸载/删除时正确释放 Blob ObjectURL。
 */
export class PetRegistry {
  private packs = new Map<string, RegisteredPackEntry>();
  private actors = new Map<string, PetActor>();
  private builtinsLoaded = false;

  constructor(private readonly basePetsUrl = "/assets/pets") {
    this.seedBuiltinDefaults();
  }

  private seedBuiltinDefaults(): void {
    const bingoLegacyResolve: AssetResolver = (rel) => `/assets/bingo/${rel}`;
    this.packs.set("bingo", {
      summary: {
        id: "bingo",
        name: DEFAULT_BUILTIN_MANIFESTS.bingo!.name,
        subtitle: DEFAULT_BUILTIN_MANIFESTS.bingo!.subtitle,
        rendererKind: "mesh-rig",
        builtin: true,
        manifest: DEFAULT_BUILTIN_MANIFESTS.bingo!,
      },
      resolveUrl: bingoLegacyResolve,
    });

    for (const id of ["pig", "black", "siamese"] as const) {
      const m = DEFAULT_BUILTIN_MANIFESTS[id]!;
      this.packs.set(id, {
        summary: {
          id,
          name: m.name,
          subtitle: m.subtitle,
          rendererKind: m.rendererKind,
          builtin: true,
          avatarDataUrl: m.avatar ? `${this.basePetsUrl}/${id}/${m.avatar}` : undefined,
          manifest: m,
        },
        resolveUrl: (rel) => `${this.basePetsUrl}/${id}/${rel}`,
      });
    }
  }

  /** 从 `/assets/pets/index.json` 与各自 `pet.manifest.json` 加载内置宠物清单 */
  async loadBuiltins(): Promise<void> {
    if (this.builtinsLoaded) return;
    if (typeof fetch !== "function") {
      this.builtinsLoaded = true;
      return;
    }

    let ids: string[] = ["bingo", "pig", "black", "siamese"];
    try {
      const idxRes = await fetch(`${this.basePetsUrl}/index.json`);
      if (idxRes.ok) {
        const parsed = (await idxRes.json()) as unknown;
        if (Array.isArray(parsed) && parsed.every((x) => typeof x === "string")) {
          ids = parsed;
        }
      }
    } catch {
      // 无静态索引时保留默认列表
    }

    await Promise.all(
      ids.map(async (id) => {
        try {
          const res = await fetch(`${this.basePetsUrl}/${id}/pet.manifest.json`);
          if (!res.ok) return;
          const manifest = (await res.json()) as PetManifestV1;
          if (!manifest || manifest.schemaVersion !== 1 || manifest.id !== id) return;
          const prevEntry = this.packs.get(id);
          const preserveExternalActor = id === "bingo" && this.actors.has(id);
          if (!preserveExternalActor) {
            const existingActor = this.actors.get(id);
            if (existingActor) {
              existingActor.dispose();
              this.actors.delete(id);
            }
          }
          this.packs.set(id, {
            summary: {
              id,
              name: manifest.name,
              subtitle: manifest.subtitle,
              rendererKind: manifest.rendererKind,
              builtin: true,
              avatarDataUrl: manifest.avatar
                ? `${this.basePetsUrl}/${id}/${manifest.avatar}`
                : undefined,
              manifest,
            },
            resolveUrl: preserveExternalActor && prevEntry
              ? prevEntry.resolveUrl
              : (rel) => `${this.basePetsUrl}/${id}/${rel}`,
          });
        } catch {
          // 保留回退条目
        }
      }),
    );

    this.builtinsLoaded = true;
  }

  registerBundle(bundle: ReapetBundleV1): PetPackSummary {
    const check = validateReapetBundle(bundle);
    if (!check.ok) {
      throw new Error(check.error);
    }
    const { manifest } = check;
    const prev = this.packs.get(manifest.id);
    if (prev?.revoke) prev.revoke();
    const prevActor = this.actors.get(manifest.id);
    if (prevActor) {
      prevActor.dispose();
      this.actors.delete(manifest.id);
    }

    const urlSet = bundleToObjectUrls(bundle);
    const summary: PetPackSummary = {
      id: manifest.id,
      name: manifest.name,
      subtitle: manifest.subtitle,
      rendererKind: manifest.rendererKind,
      builtin: isBuiltinPetId(manifest.id),
      ...(urlSet.avatarDataUrl ? { avatarDataUrl: urlSet.avatarDataUrl } : {}),
      manifest,
    };

    this.packs.set(manifest.id, {
      summary,
      resolveUrl: urlSet.resolveUrl,
      revoke: urlSet.revoke,
    });
    return summary;
  }

  registerSummary(
    summary: PetPackSummary,
    bundleLoader?: () => Promise<ReapetBundleV1>,
  ): void {
    const id = summary.id;
    const existing = this.packs.get(id);
    if (existing && existing.summary.builtin && summary.builtin) {
      return;
    }
    if (existing?.revoke) existing.revoke();
    const prevActor = this.actors.get(id);
    if (prevActor) {
      prevActor.dispose();
      this.actors.delete(id);
    }
    this.packs.set(id, {
      summary,
      resolveUrl: (rel) => `${this.basePetsUrl}/${id}/${rel}`,
      bundleLoader,
    });
  }

  unregister(id: string): void {
    if (isBuiltinPetId(id)) return;
    const actor = this.actors.get(id);
    if (actor) {
      actor.dispose();
      this.actors.delete(id);
    }
    const entry = this.packs.get(id);
    if (entry?.revoke) entry.revoke();
    this.packs.delete(id);
  }

  has(id: string): boolean {
    return this.packs.has(id) || id === "huangzongzi";
  }

  getSummary(id: string): PetPackSummary | undefined {
    const found = this.packs.get(id);
    if (found) return found.summary;
    if (id === "huangzongzi") {
      return {
        id: "huangzongzi",
        name: LEGACY_HUANGZONGZI_MANIFEST.name,
        subtitle: LEGACY_HUANGZONGZI_MANIFEST.subtitle,
        rendererKind: "procedural-cat",
        builtin: true,
        manifest: LEGACY_HUANGZONGZI_MANIFEST,
      };
    }
    return undefined;
  }

  listSummaries(): PetPackSummary[] {
    return Array.from(this.packs.values()).map((e) => e.summary);
  }

  /** 将已激活的外部 actor 实例注入注册表（供测试或 BingoController 兼容桥接使用） */
  setActor(id: string, actor: PetActor): void {
    const prev = this.actors.get(id);
    if (prev && prev !== actor) prev.dispose();
    this.actors.set(id, actor);
  }

  /** 获取或按需创建某宠物 ID 对应的 `PetActor` 实例 */
  getOrCreateActor(id: string): PetActor {
    const existing = this.actors.get(id);
    if (existing) return existing;

    if (id === "huangzongzi") {
      const cat = new ProceduralCatActor({
        manifest: LEGACY_HUANGZONGZI_MANIFEST,
        initialPalette: HUANGZONGZI_PALETTE,
      });
      this.actors.set(id, cat);
      return cat;
    }

    const entry = this.packs.get(id);
    if (!entry) {
      // 未知自定义 ID 尚未加载时安全回退到内置 Bingo 或默认条目
      if (id !== "bingo" && this.packs.has("bingo")) {
        return this.getOrCreateActor("bingo");
      }
      const fallback = DEFAULT_BUILTIN_MANIFESTS.bingo!;
      const actor = new MeshRigActor({ manifest: fallback });
      this.actors.set(id, actor);
      return actor;
    }

    const { summary } = entry;
    if (summary.manifest.rendererKind === "procedural-cat") {
      const cat = new ProceduralCatActor({
        manifest: summary.manifest,
        resolveAssetUrl: entry.resolveUrl,
      });
      this.actors.set(id, cat);
      return cat;
    }

    const mesh = new MeshRigActor({
      manifest: summary.manifest,
      resolveAssetUrl: entry.resolveUrl,
    });
    this.actors.set(id, mesh);
    return mesh;
  }

  /** 若该包是通过摘要延迟注册的，加载其完整 `.reapet` 资源并初始化 Actor */
  async ensureActorInitialized(id: string): Promise<PetActor> {
    const entry = this.packs.get(id);
    if (entry && entry.bundleLoader && !entry.revoke) {
      const bundle = await entry.bundleLoader();
      this.registerBundle(bundle);
    }
    const actor = this.getOrCreateActor(id);
    await actor.init();
    return actor;
  }

  dispose(): void {
    for (const actor of this.actors.values()) {
      actor.dispose();
    }
    this.actors.clear();
    for (const entry of this.packs.values()) {
      if (entry.revoke) entry.revoke();
    }
    this.packs.clear();
  }
}
