import {
  MAX_BUNDLE_FILE_BYTES,
  MAX_BUNDLE_FILES,
  MAX_BUNDLE_TOTAL_BYTES,
  isSafeRelativePath,
  isValidPetId,
  type PetManifestV1,
  type ReapetBundleV1,
} from "../../types/petManifest";
import type { AssetResolver } from "./meshRigActor";

export type BundleValidationResult =
  | { ok: true; manifest: PetManifestV1; decodedFiles: Map<string, Uint8Array> }
  | { ok: false; error: string };

const utf8Encoder = new TextEncoder();

export function decodeBase64ToBytes(b64: string): Uint8Array {
  const cleaned = b64.replace(/\s+/g, "");
  if (typeof atob === "function") {
    const bin = atob(cleaned);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }
  const maybeBuffer = (globalThis as unknown as {
    Buffer?: { from(input: string, enc: string): Uint8Array };
  }).Buffer;
  if (maybeBuffer) {
    return new Uint8Array(maybeBuffer.from(cleaned, "base64"));
  }
  throw new Error("Base64 decoding is unavailable in this environment");
}

export function encodeBytesToBase64(bytes: Uint8Array): string {
  const maybeBuffer = (globalThis as unknown as {
    Buffer?: { from(input: Uint8Array): { toString(enc: string): string } };
  }).Buffer;
  if (maybeBuffer) {
    return maybeBuffer.from(bytes).toString("base64");
  }
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]!);
  }
  return btoa(bin);
}

/** 校验 `ReapetBundleV1` 格式、ID、路径安全性、必需资源与解码体积上限 */
export function validateReapetBundle(raw: unknown): BundleValidationResult {
  if (typeof raw !== "object" || raw === null) {
    return { ok: false, error: "无效的宠物包：顶层必须是 JSON 对象" };
  }
  const bundle = raw as Partial<ReapetBundleV1>;
  if (bundle.format !== "reapet-bundle/v1") {
    return { ok: false, error: `不支持的宠物包格式: ${String(bundle.format)}` };
  }

  const manifest = bundle.manifest;
  if (!manifest || typeof manifest !== "object") {
    return { ok: false, error: "缺少 manifest 清单" };
  }
  if (manifest.schemaVersion !== 1) {
    return { ok: false, error: `不支持的 manifest schemaVersion: ${String(manifest.schemaVersion)}` };
  }
  if (!isValidPetId(manifest.id)) {
    return { ok: false, error: `非法的宠物 ID: ${String(manifest.id)}` };
  }
  if (typeof manifest.name !== "string" || manifest.name.trim().length === 0) {
    return { ok: false, error: "manifest.name 不能为空" };
  }
  if (manifest.rendererKind !== "mesh-rig" && manifest.rendererKind !== "procedural-cat") {
    return { ok: false, error: `不支持的 rendererKind: ${String(manifest.rendererKind)}` };
  }

  if (!bundle.files || typeof bundle.files !== "object") {
    return { ok: false, error: "缺少 files 资源映射" };
  }

  const entries = Object.entries(bundle.files);
  if (entries.length === 0) {
    return { ok: false, error: "宠物包不包含任何资源文件" };
  }
  if (entries.length > MAX_BUNDLE_FILES) {
    return { ok: false, error: `文件数量超限（最多 ${MAX_BUNDLE_FILES} 个）` };
  }

  const decodedFiles = new Map<string, Uint8Array>();
  let totalBytes = 0;

  for (const [relPath, entry] of entries) {
    if (!isSafeRelativePath(relPath)) {
      return { ok: false, error: `检测到非法文件路径: ${relPath}` };
    }
    if (!entry || typeof entry !== "object") {
      return { ok: false, error: `文件条目无效: ${relPath}` };
    }
    if (entry.encoding !== "utf8" && entry.encoding !== "base64") {
      return { ok: false, error: `不支持的编码类型 (${relPath}): ${String(entry.encoding)}` };
    }
    if (typeof entry.content !== "string") {
      return { ok: false, error: `文件内容必须为字符串: ${relPath}` };
    }

    let bytes: Uint8Array;
    try {
      bytes =
        entry.encoding === "utf8"
          ? utf8Encoder.encode(entry.content)
          : decodeBase64ToBytes(entry.content);
    } catch (err) {
      return {
        ok: false,
        error: `解码文件失败 (${relPath}): ${err instanceof Error ? err.message : String(err)}`,
      };
    }

    if (bytes.byteLength > MAX_BUNDLE_FILE_BYTES) {
      return { ok: false, error: `单个文件超过 10 MiB 限制: ${relPath}` };
    }
    totalBytes += bytes.byteLength;
    if (totalBytes > MAX_BUNDLE_TOTAL_BYTES) {
      return { ok: false, error: "宠物包总解压体积超过 25 MiB 限制" };
    }
    decodedFiles.set(relPath, bytes);
  }

  // 校验 manifest 引用的必需文件存在
  const requiredPaths: string[] = [];
  if (manifest.rendererKind === "mesh-rig") {
    const a = manifest.assets as {
      rig?: string;
      atlas?: string;
      atlasImage?: string;
      animations?: string;
      walkingMeta?: string;
      walkingFrames?: string[];
    };
    if (!a.rig || !a.atlas || !a.atlasImage || !a.animations) {
      return { ok: false, error: "mesh-rig 缺少必需资源路径 (rig/atlas/atlasImage/animations)" };
    }
    requiredPaths.push(a.rig, a.atlas, a.atlasImage, a.animations);
    if (a.walkingMeta) requiredPaths.push(a.walkingMeta);
    if (Array.isArray(a.walkingFrames)) requiredPaths.push(...a.walkingFrames);
  } else {
    const a = manifest.assets as { palette?: string };
    if (!a.palette) {
      return { ok: false, error: "procedural-cat 缺少 palette 资源路径" };
    }
    requiredPaths.push(a.palette);
  }
  if (manifest.avatar) requiredPaths.push(manifest.avatar);

  for (const reqPath of requiredPaths) {
    if (!isSafeRelativePath(reqPath)) {
      return { ok: false, error: `manifest 引用了非法路径: ${reqPath}` };
    }
    if (!decodedFiles.has(reqPath)) {
      return { ok: false, error: `宠物包缺少 manifest 声明的文件: ${reqPath}` };
    }
  }

  return { ok: true, manifest, decodedFiles };
}

export interface BundleObjectUrlSet {
  resolveUrl: AssetResolver;
  avatarDataUrl?: string;
  revoke: () => void;
}

/**
 * 将 `ReapetBundleV1` 中的文件映射为浏览器 Blob ObjectURL（无 Blob/createObjectURL 时回退 data: URL），
 * 并提供集中释放句柄 `revoke()` 以防内存泄漏。
 */
export function bundleToObjectUrls(bundle: ReapetBundleV1): BundleObjectUrlSet {
  const urlMap = new Map<string, string>();
  const objectUrlsToRevoke: string[] = [];
  const canCreateObjectUrl =
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function" &&
    typeof Blob !== "undefined";

  for (const [relPath, entry] of Object.entries(bundle.files)) {
    if (!isSafeRelativePath(relPath)) continue;
    const mime = entry.mime || "application/octet-stream";

    if (canCreateObjectUrl) {
      const bytes =
        entry.encoding === "utf8"
          ? utf8Encoder.encode(entry.content)
          : decodeBase64ToBytes(entry.content);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const blob = new Blob([copy.buffer], { type: mime });
      const objUrl = URL.createObjectURL(blob);
      urlMap.set(relPath, objUrl);
      objectUrlsToRevoke.push(objUrl);
    } else {
      const dataUrl =
        entry.encoding === "base64"
          ? `data:${mime};base64,${entry.content}`
          : `data:${mime};charset=utf-8,${encodeURIComponent(entry.content)}`;
      urlMap.set(relPath, dataUrl);
    }
  }

  let avatarDataUrl: string | undefined;
  const avatarPath = bundle.manifest.avatar;
  if (avatarPath && bundle.files[avatarPath]) {
    const av = bundle.files[avatarPath]!;
    avatarDataUrl =
      av.encoding === "base64"
        ? `data:${av.mime || "image/png"};base64,${av.content}`
        : `data:${av.mime || "image/svg+xml"};charset=utf-8,${encodeURIComponent(av.content)}`;
  }

  return {
    resolveUrl: (relPath: string) => urlMap.get(relPath) ?? relPath,
    ...(avatarDataUrl ? { avatarDataUrl } : {}),
    revoke: () => {
      if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        for (const u of objectUrlsToRevoke) {
          URL.revokeObjectURL(u);
        }
      }
      objectUrlsToRevoke.length = 0;
      urlMap.clear();
    },
  };
}
