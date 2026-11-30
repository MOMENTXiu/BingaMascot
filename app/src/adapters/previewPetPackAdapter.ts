// 浏览器预览模式宠物包适配器（IndexedDB / localStorage 持久化 + 内置静态包打包导出）

import { encodeBytesToBase64, validateReapetBundle } from "../abilities/pet/petPackCodec";
import type { PetPackGateway } from "../ports";
import {
  isBuiltinPetId,
  isMeshRigAssets,
  isProceduralCatAssets,
  isSafeRelativePath,
  type PetManifestV1,
  type PetPackSummary,
  type ReapetBundleFileEntry,
  type ReapetBundleV1,
} from "../types/petManifest";

const DB_NAME = "rea-clack-pet-packs";
const STORE_NAME = "packs";
const LOCAL_STORAGE_KEY = "rea-clack-pet-packs-v1";
const BROADCAST_CHANNEL = "rea-clack-preview-pet-packs";

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof globalThis === "undefined") return null;
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function getSafeIndexedDb(): IDBFactory | null {
  try {
    if (typeof globalThis === "undefined") return null;
    return globalThis.indexedDB ?? null;
  } catch {
    return null;
  }
}

interface StoredPackRecord {
  id: string;
  summary: PetPackSummary;
  bundle: ReapetBundleV1;
  updatedAt?: number;
}

interface SharedFallbackStore {
  records: Map<string, StoredPackRecord>;
  tombstones: Map<string, number>;
  degraded: boolean;
  listeners: Set<() => void>;
}

const SHARED_FALLBACK_STORES = new Map<string, SharedFallbackStore>();

function getSharedFallbackStore(namespace: string): SharedFallbackStore {
  let store = SHARED_FALLBACK_STORES.get(namespace);
  if (!store) {
    store = {
      records: new Map<string, StoredPackRecord>(),
      tombstones: new Map<string, number>(),
      degraded: false,
      listeners: new Set<() => void>(),
    };
    SHARED_FALLBACK_STORES.set(namespace, store);
  }
  return store;
}

let lastMutationTs = 0;
function nextMutationTimestamp(): number {
  const now = Date.now();
  lastMutationTs = now > lastMutationTs ? now : lastMutationTs + 1;
  return lastMutationTs;
}

function guessMimeAndEncoding(relPath: string): { encoding: "utf8" | "base64"; mime: string } {
  const lower = relPath.toLowerCase();
  if (lower.endsWith(".json")) return { encoding: "utf8", mime: "application/json" };
  if (lower.endsWith(".svg")) return { encoding: "utf8", mime: "image/svg+xml" };
  if (lower.endsWith(".png")) return { encoding: "base64", mime: "image/png" };
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return { encoding: "base64", mime: "image/jpeg" };
  if (lower.endsWith(".webp")) return { encoding: "base64", mime: "image/webp" };
  if (lower.endsWith(".wav")) return { encoding: "base64", mime: "audio/wav" };
  return { encoding: "base64", mime: "application/octet-stream" };
}

function extractAvatarDataUrl(bundle: ReapetBundleV1): string | undefined {
  const avatarPath = bundle.manifest.avatar;
  if (!avatarPath) return undefined;
  const entry = bundle.files[avatarPath];
  if (!entry) return undefined;
  const mime = entry.mime || (avatarPath.toLowerCase().endsWith(".svg") ? "image/svg+xml" : "image/png");
  return entry.encoding === "base64"
    ? `data:${mime};base64,${entry.content}`
    : `data:${mime};charset=utf-8,${encodeURIComponent(entry.content)}`;
}

function toSummary(bundle: ReapetBundleV1): PetPackSummary {
  const avatarDataUrl = extractAvatarDataUrl(bundle);
  return {
    id: bundle.manifest.id,
    name: bundle.manifest.name,
    ...(bundle.manifest.subtitle ? { subtitle: bundle.manifest.subtitle } : {}),
    rendererKind: bundle.manifest.rendererKind,
    builtin: false,
    ...(avatarDataUrl ? { avatarDataUrl } : {}),
    manifest: bundle.manifest,
  };
}

/** 从静态 `/assets/pets/<id>/` 资源目录构造可导出的 `ReapetBundleV1`（供内置角色导出使用） */
export async function buildBuiltinReapetBundle(
  id: string,
  basePetsUrl = "/assets/pets",
): Promise<ReapetBundleV1> {
  const manifestRes = await fetch(`${basePetsUrl}/${id}/pet.manifest.json`);
  if (!manifestRes.ok) {
    throw new Error(`无法读取内置角色清单 "${id}": HTTP ${manifestRes.status}`);
  }
  const manifest = (await manifestRes.json()) as PetManifestV1;
  if (!manifest || manifest.schemaVersion !== 1 || manifest.id !== id) {
    throw new Error(`内置角色清单 "${id}" 格式无效`);
  }

  const assetPaths = new Set<string>();
  if (isMeshRigAssets(manifest.assets)) {
    assetPaths.add(manifest.assets.rig);
    assetPaths.add(manifest.assets.atlas);
    assetPaths.add(manifest.assets.atlasImage);
    assetPaths.add(manifest.assets.animations);
    if (manifest.assets.walkingMeta) assetPaths.add(manifest.assets.walkingMeta);
    if (Array.isArray(manifest.assets.walkingFrames)) {
      for (const frame of manifest.assets.walkingFrames) assetPaths.add(frame);
    }
  } else if (isProceduralCatAssets(manifest.assets)) {
    assetPaths.add(manifest.assets.palette);
  }
  if (manifest.avatar) {
    assetPaths.add(manifest.avatar);
  }

  const files: Record<string, ReapetBundleFileEntry> = {};
  await Promise.all(
    Array.from(assetPaths).map(async (relPath) => {
      if (!isSafeRelativePath(relPath)) {
        throw new Error(`内置角色 "${id}" 包含非法资源路径: ${relPath}`);
      }
      const res = await fetch(`${basePetsUrl}/${id}/${relPath}`);
      if (!res.ok) {
        throw new Error(`无法读取内置角色资源 "${id}/${relPath}": HTTP ${res.status}`);
      }
      const { encoding, mime } = guessMimeAndEncoding(relPath);
      const content =
        encoding === "utf8"
          ? await res.text()
          : encodeBytesToBase64(new Uint8Array(await res.arrayBuffer()));
      files[relPath] = { encoding, mime, content };
    }),
  );

  return {
    format: "reapet-bundle/v1",
    exportedAt: new Date().toISOString(),
    manifest,
    files,
  };
}

/** 浏览器预览模式宠物包存储适配器（优先 IndexedDB，降级 localStorage / 跨实例共享内存） */
export class PreviewPetPackAdapter implements PetPackGateway {
  private readonly shared: SharedFallbackStore;
  private readonly ownListeners = new Set<() => void>();
  private channel: BroadcastChannel | null = null;
  private storageHandler: ((ev: StorageEvent) => void) | null = null;
  private dbPromise: Promise<IDBDatabase | null> | null = null;

  constructor(
    private readonly basePetsUrl = "/assets/pets",
    private readonly storageKey = LOCAL_STORAGE_KEY,
  ) {
    this.shared = getSharedFallbackStore(storageKey);
    this.setupCrossTabSync();
  }

  private setupCrossTabSync(): void {
    if (typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel(BROADCAST_CHANNEL);
        this.channel.onmessage = (ev: MessageEvent) => {
          this.handleChannelMessage(ev?.data);
        };
        this.postChannelMessage({
          type: "sync-request",
          storageKey: this.storageKey,
        });
      } catch {
        this.channel = null;
      }
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      this.storageHandler = (ev: StorageEvent) => {
        if (ev.key === this.storageKey) {
          this.emitOwnListeners();
        }
      };
      window.addEventListener("storage", this.storageHandler);
    }
  }

  private postChannelMessage(payload: Record<string, unknown>): void {
    try {
      this.channel?.postMessage(payload);
    } catch {
      // 忽略关闭后的通道异常
    }
  }

  private mergeRecord(rec: StoredPackRecord): void {
    const recTs = rec.updatedAt ?? 0;
    const deletedAt = this.shared.tombstones.get(rec.id) ?? 0;
    if (deletedAt > recTs) return;
    const existing = this.shared.records.get(rec.id);
    if (!existing || (existing.updatedAt ?? 0) <= recTs) {
      this.shared.records.set(rec.id, rec);
    }
  }

  private applyDelete(id: string, deletedAt: number): void {
    const prevTombstone = this.shared.tombstones.get(id) ?? 0;
    if (deletedAt > prevTombstone) {
      this.shared.tombstones.set(id, deletedAt);
    }
    const existing = this.shared.records.get(id);
    if (existing && (existing.updatedAt ?? 0) <= deletedAt) {
      this.shared.records.delete(id);
    }
  }

  private handleChannelMessage(raw: unknown): void {
    const data = raw as
      | {
          type?: string;
          storageKey?: string;
          degraded?: boolean;
          id?: string;
          record?: StoredPackRecord;
          deletedAt?: number;
          records?: Array<[string, StoredPackRecord]>;
          tombstones?: Array<[string, number]>;
        }
      | undefined;
    if (!data) return;

    if (data.type === "sync-request") {
      if (this.shared.records.size > 0 || this.shared.tombstones.size > 0) {
        this.postChannelMessage({
          type: "sync-state",
          storageKey: this.storageKey,
          degraded: this.shared.degraded || !getSafeLocalStorage(),
          records: Array.from(this.shared.records.entries()),
          tombstones: Array.from(this.shared.tombstones.entries()),
        });
      }
      return;
    }

    if (data.degraded || !getSafeLocalStorage()) {
      this.shared.degraded = true;
    }

    if (data.type === "upsert" && data.record) {
      this.mergeRecord(data.record);
    } else if (data.type === "delete" && typeof data.id === "string") {
      this.applyDelete(data.id, data.deletedAt ?? nextMutationTimestamp());
    } else if (data.type === "sync-state") {
      if (Array.isArray(data.tombstones)) {
        for (const [id, ts] of data.tombstones) {
          this.applyDelete(id, ts);
        }
      }
      if (Array.isArray(data.records)) {
        for (const [, rec] of data.records) {
          this.mergeRecord(rec);
        }
      }
    } else if (data.type === "sync" && Array.isArray(data.records)) {
      for (const [, rec] of data.records) {
        this.mergeRecord(rec);
      }
    }

    this.emitOwnListeners();
  }

  private emitOwnListeners(): void {
    for (const cb of this.ownListeners) cb();
  }

  private notifyUpsert(record: StoredPackRecord): void {
    for (const cb of this.shared.listeners) cb();
    this.postChannelMessage({
      type: "upsert",
      storageKey: this.storageKey,
      degraded: this.shared.degraded || !getSafeLocalStorage(),
      id: record.id,
      record,
    });
  }

  private notifyDelete(id: string, deletedAt: number): void {
    for (const cb of this.shared.listeners) cb();
    this.postChannelMessage({
      type: "delete",
      storageKey: this.storageKey,
      degraded: this.shared.degraded || !getSafeLocalStorage(),
      id,
      deletedAt,
    });
  }

  private openDb(): Promise<IDBDatabase | null> {
    if (this.dbPromise) return this.dbPromise;
    const idb = getSafeIndexedDb();
    if (!idb) {
      this.dbPromise = Promise.resolve(null);
      return this.dbPromise;
    }
    this.dbPromise = new Promise((resolve) => {
      try {
        const req = idb.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "id" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  private readLocalStorageMap(): Map<string, StoredPackRecord> {
    const storage = getSafeLocalStorage();
    if (!storage || this.shared.degraded) {
      return new Map(this.shared.records);
    }
    try {
      const raw = storage.getItem(this.storageKey);
      if (!raw) return new Map(this.shared.records);
      const parsed = JSON.parse(raw) as Record<string, StoredPackRecord>;
      const loaded = new Map(Object.entries(parsed));
      this.shared.records.clear();
      for (const [k, v] of loaded) this.shared.records.set(k, v);
      return loaded;
    } catch {
      return new Map(this.shared.records);
    }
  }

  private writeLocalStorageMap(map: Map<string, StoredPackRecord>): void {
    const snapshot = Array.from(map.entries());
    this.shared.records.clear();
    for (const [k, v] of snapshot) this.shared.records.set(k, v);
    const storage = getSafeLocalStorage();
    if (!storage) return;
    try {
      storage.setItem(this.storageKey, JSON.stringify(Object.fromEntries(snapshot)));
      this.shared.degraded = false;
    } catch {
      // 超过 localStorage 配额或被安全策略阻止时切换为跨实例共享内存权威视图
      this.shared.degraded = true;
    }
  }

  private async getAllRecords(): Promise<StoredPackRecord[]> {
    const db = await this.openDb();
    if (!db) {
      return Array.from(this.readLocalStorageMap().values());
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as StoredPackRecord[]) ?? []);
        req.onerror = () => resolve(Array.from(this.readLocalStorageMap().values()));
      } catch {
        resolve(Array.from(this.readLocalStorageMap().values()));
      }
    });
  }

  private async getRecord(id: string): Promise<StoredPackRecord | undefined> {
    const db = await this.openDb();
    if (!db) {
      return this.readLocalStorageMap().get(id);
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve((req.result as StoredPackRecord | undefined) ?? undefined);
        req.onerror = () => resolve(this.readLocalStorageMap().get(id));
      } catch {
        resolve(this.readLocalStorageMap().get(id));
      }
    });
  }

  private async putRecord(record: StoredPackRecord): Promise<void> {
    const db = await this.openDb();
    if (!db) {
      const map = this.readLocalStorageMap();
      map.set(record.id, record);
      this.writeLocalStorageMap(map);
      return;
    }
    this.shared.records.set(record.id, record);
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("IndexedDB 写入失败"));
      } catch (err) {
        reject(err);
      }
    });
  }

  private async removeRecord(id: string): Promise<void> {
    const db = await this.openDb();
    if (!db) {
      const map = this.readLocalStorageMap();
      map.delete(id);
      this.writeLocalStorageMap(map);
      return;
    }
    this.shared.records.delete(id);
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("IndexedDB 删除失败"));
      } catch (err) {
        reject(err);
      }
    });
  }

  async listPacks(): Promise<PetPackSummary[]> {
    const records = await this.getAllRecords();
    return records
      .map((r) => r.summary)
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async readPack(id: string): Promise<ReapetBundleV1> {
    const rec = await this.getRecord(id);
    if (!rec) {
      throw new Error(`未找到角色包: "${id}"`);
    }
    return rec.bundle;
  }

  async importPack(bundle: ReapetBundleV1): Promise<PetPackSummary> {
    const check = validateReapetBundle(bundle);
    if (!check.ok) {
      throw new Error(check.error);
    }
    const { manifest } = check;
    if (isBuiltinPetId(manifest.id) || manifest.id === "huangzongzi") {
      throw new Error(`内置角色 ID "${manifest.id}" 受保护，请修改 manifest.id 后再导入`);
    }

    const summary = toSummary(bundle);
    const updatedAt = nextMutationTimestamp();
    this.shared.tombstones.delete(manifest.id);
    const record: StoredPackRecord = {
      id: manifest.id,
      summary,
      bundle,
      updatedAt,
    };
    await this.putRecord(record);
    this.notifyUpsert(record);
    return summary;
  }

  async exportPack(id: string): Promise<ReapetBundleV1> {
    if (isBuiltinPetId(id)) {
      return buildBuiltinReapetBundle(id, this.basePetsUrl);
    }
    const bundle = await this.readPack(id);
    return {
      ...bundle,
      exportedAt: new Date().toISOString(),
    };
  }

  async deletePack(id: string): Promise<void> {
    if (isBuiltinPetId(id)) {
      throw new Error(`内置角色 "${id}" 不可删除`);
    }
    const deletedAt = nextMutationTimestamp();
    this.shared.tombstones.set(id, deletedAt);
    await this.removeRecord(id);
    this.notifyDelete(id, deletedAt);
  }

  async onPacksChanged(cb: () => void): Promise<() => void> {
    this.ownListeners.add(cb);
    this.shared.listeners.add(cb);
    return () => {
      this.ownListeners.delete(cb);
      this.shared.listeners.delete(cb);
    };
  }

  dispose(): void {
    for (const cb of this.ownListeners) {
      this.shared.listeners.delete(cb);
    }
    this.ownListeners.clear();
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    if (this.storageHandler && typeof window !== "undefined" && typeof window.removeEventListener === "function") {
      window.removeEventListener("storage", this.storageHandler);
      this.storageHandler = null;
    }
  }
}
