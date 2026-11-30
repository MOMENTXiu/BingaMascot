#!/usr/bin/env node
/**
 * REA-Clack Universal Pet Pack CLI (.reapet bundle v1)
 *
 * Usage:
 *   node app/tools/pack_pet.mjs validate <dir-or-.reapet>
 *   node app/tools/pack_pet.mjs pack <pet-dir> <out.reapet>
 *   node app/tools/pack_pet.mjs unpack <in.reapet> <out-dir>
 */

import fs from "node:fs";
import path from "node:path";

const FORMAT_ID = "reapet-bundle/v1";
const PET_ID_REGEX = /^[a-z0-9][a-z0-9_-]{1,47}$/;
const SAFE_REL_PATH_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/;
const MAX_FILES = 64;
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MiB
const MAX_TOTAL_BYTES = 25 * 1024 * 1024; // 25 MiB

const MIME_BY_EXT = {
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".txt": "text/plain",
  ".md": "text/markdown",
};

const TEXT_EXTS = new Set([".json", ".svg", ".txt", ".md"]);

export function isValidPetId(id) {
  return typeof id === "string" && PET_ID_REGEX.test(id);
}

export function isSafeRelativePath(rel) {
  if (typeof rel !== "string" || rel.length === 0) return false;
  if (rel.startsWith("/") || rel.startsWith("\\")) return false;
  if (rel.includes("..") || rel.includes("\\") || rel.includes("\0") || rel.includes(":")) return false;
  if (rel.includes("//") || rel.endsWith("/")) return false;
  if (!SAFE_REL_PATH_REGEX.test(rel)) return false;
  const segments = rel.split("/");
  return segments.every((seg) => seg.length > 0 && seg !== "." && seg !== "..");
}

function getMime(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

function isTextFile(relPath) {
  return TEXT_EXTS.has(path.extname(relPath).toLowerCase());
}

function validateBase64Strict(content) {
  if (typeof content !== "string") {
    throw new Error("Base64 content must be a string");
  }
  const cleaned = content.replace(/\s+/g, "");
  if (cleaned.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    throw new Error("Invalid base64 encoding");
  }
  return Buffer.from(cleaned, "base64");
}

function assertFiniteNum(val, label, errors) {
  if (typeof val !== "number" || !Number.isFinite(val)) {
    errors.push(`${label} must be a finite number`);
  }
}

export function validateManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    return { errors: ["manifest must be a JSON object"], requiredAssets: [] };
  }

  if (manifest.schemaVersion !== 1) {
    errors.push(`schemaVersion must be 1 (got ${JSON.stringify(manifest.schemaVersion)})`);
  }
  if (!isValidPetId(manifest.id)) {
    errors.push(`Invalid pet id ${JSON.stringify(manifest.id)}: must match ${PET_ID_REGEX}`);
  }
  if (typeof manifest.name !== "string" || manifest.name.trim().length === 0) {
    errors.push("manifest.name must be a non-empty string");
  }
  if (manifest.rendererKind !== "mesh-rig" && manifest.rendererKind !== "procedural-cat") {
    errors.push(`Invalid rendererKind ${JSON.stringify(manifest.rendererKind)}: expected "mesh-rig" or "procedural-cat"`);
  }

  // stageAlignment
  const sa = manifest.stageAlignment;
  if (!sa || typeof sa !== "object") {
    errors.push("manifest.stageAlignment is required");
  } else {
    if (!sa.sourceSize || typeof sa.sourceSize !== "object") {
      errors.push("stageAlignment.sourceSize is required");
    } else {
      assertFiniteNum(sa.sourceSize.w, "stageAlignment.sourceSize.w", errors);
      assertFiniteNum(sa.sourceSize.h, "stageAlignment.sourceSize.h", errors);
      if (sa.sourceSize.w <= 0 || sa.sourceSize.h <= 0) {
        errors.push("stageAlignment.sourceSize.w and h must be > 0");
      }
    }
    if (!sa.groundAnchor || typeof sa.groundAnchor !== "object") {
      errors.push("stageAlignment.groundAnchor is required");
    } else {
      assertFiniteNum(sa.groundAnchor.x, "stageAlignment.groundAnchor.x", errors);
      assertFiniteNum(sa.groundAnchor.y, "stageAlignment.groundAnchor.y", errors);
    }
    if (sa.targetWorldHeight !== undefined) {
      assertFiniteNum(sa.targetWorldHeight, "stageAlignment.targetWorldHeight", errors);
      if (sa.targetWorldHeight <= 0) errors.push("stageAlignment.targetWorldHeight must be > 0");
    }
    if (sa.assetToWorld !== undefined) {
      assertFiniteNum(sa.assetToWorld, "stageAlignment.assetToWorld", errors);
      if (sa.assetToWorld <= 0) errors.push("stageAlignment.assetToWorld must be > 0");
    }
  }

  // capabilities
  if (!manifest.capabilities || typeof manifest.capabilities !== "object") {
    errors.push("manifest.capabilities is required");
  } else {
    if (typeof manifest.capabilities.gazeTracking !== "boolean") {
      errors.push("capabilities.gazeTracking must be boolean");
    }
    if (!["continuous", "discrete", "none"].includes(manifest.capabilities.mouthMode)) {
      errors.push("capabilities.mouthMode must be continuous | discrete | none");
    }
    if (!Array.isArray(manifest.capabilities.states)) {
      errors.push("capabilities.states must be an array");
    }
  }

  // interactions
  if (!manifest.interactions || typeof manifest.interactions !== "object") {
    errors.push("manifest.interactions is required");
  } else if (!Array.isArray(manifest.interactions.hitZones)) {
    errors.push("interactions.hitZones must be an array");
  }

  // handover
  if (!manifest.handover || typeof manifest.handover !== "object") {
    errors.push("manifest.handover is required");
  } else if (!["cat-duel", "push-squish", "hop-slide"].includes(manifest.handover.style)) {
    errors.push("handover.style must be cat-duel | push-squish | hop-slide");
  }

  // Required asset paths
  const requiredAssets = [];
  const checkRelAsset = (field, relPath) => {
    if (typeof relPath !== "string" || relPath.length === 0) {
      errors.push(`Missing required asset field: ${field}`);
      return;
    }
    if (!isSafeRelativePath(relPath)) {
      errors.push(`Unsafe relative asset path in ${field}: ${JSON.stringify(relPath)}`);
      return;
    }
    requiredAssets.push({ field, path: relPath });
  };

  if (manifest.avatar !== undefined) {
    if (typeof manifest.avatar !== "string" || !isSafeRelativePath(manifest.avatar)) {
      errors.push(`Unsafe manifest.avatar path: ${JSON.stringify(manifest.avatar)}`);
    } else {
      requiredAssets.push({ field: "avatar", path: manifest.avatar });
    }
  }

  const assets = manifest.assets;
  if (!assets || typeof assets !== "object") {
    errors.push("manifest.assets is required");
  } else if (manifest.rendererKind === "mesh-rig") {
    checkRelAsset("assets.rig", assets.rig);
    checkRelAsset("assets.atlas", assets.atlas);
    checkRelAsset("assets.atlasImage", assets.atlasImage);
    checkRelAsset("assets.animations", assets.animations);
    if (assets.walkingMeta !== undefined) {
      checkRelAsset("assets.walkingMeta", assets.walkingMeta);
    }
    if (assets.walkingFrames !== undefined) {
      if (!Array.isArray(assets.walkingFrames)) {
        errors.push("assets.walkingFrames must be an array");
      } else {
        assets.walkingFrames.forEach((f, idx) => checkRelAsset(`assets.walkingFrames[${idx}]`, f));
      }
    }
  } else if (manifest.rendererKind === "procedural-cat") {
    checkRelAsset("assets.palette", assets.palette);
    if (assets.duelVoice !== undefined && typeof assets.duelVoice === "string" && !assets.duelVoice.startsWith("/")) {
      checkRelAsset("assets.duelVoice", assets.duelVoice);
    }
  }

  return { errors, requiredAssets };
}

function walkDirectory(rootDir, currentDir = rootDir, out = []) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === ".DS_Store") continue;
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkDirectory(rootDir, full, out);
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, full).split(path.sep).join("/");
      out.push({ rel, full });
    } else {
      throw new Error(`Unsupported non-regular file entry: ${full}`);
    }
  }
  return out;
}

export function validatePetDirectory(dirPath) {
  const absDir = path.resolve(dirPath);
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    throw new Error(`Pet directory not found: ${dirPath}`);
  }
  const manifestPath = path.join(absDir, "pet.manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing pet.manifest.json in ${dirPath}`);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const { errors, requiredAssets } = validateManifest(manifest);

  const files = walkDirectory(absDir).filter((f) => f.rel !== "pet.manifest.json");
  if (files.length > MAX_FILES) {
    errors.push(`Too many files (${files.length} > ${MAX_FILES})`);
  }

  let totalBytes = 0;
  const fileMap = new Map();
  for (const f of files) {
    if (!isSafeRelativePath(f.rel)) {
      errors.push(`Unsafe relative file path in directory: ${f.rel}`);
      continue;
    }
    const stat = fs.statSync(f.full);
    if (stat.size > MAX_FILE_BYTES) {
      errors.push(`File ${f.rel} exceeds max 10 MiB (${stat.size} bytes)`);
    }
    totalBytes += stat.size;
    fileMap.set(f.rel, f.full);
  }
  if (totalBytes > MAX_TOTAL_BYTES) {
    errors.push(`Total pack size exceeds max 25 MiB (${totalBytes} bytes)`);
  }

  for (const req of requiredAssets) {
    const full = fileMap.get(req.path);
    if (!full) {
      errors.push(`Missing required asset ${req.field} -> ${req.path}`);
      continue;
    }
    if (req.path.endsWith(".json")) {
      try {
        JSON.parse(fs.readFileSync(full, "utf8"));
      } catch (err) {
        errors.push(`Invalid JSON in ${req.path}: ${err.message}`);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Validation failed for ${dirPath}:\n  - ${errors.join("\n  - ")}`);
  }

  return {
    kind: "directory",
    id: manifest.id,
    name: manifest.name,
    rendererKind: manifest.rendererKind,
    fileCount: files.length,
    totalBytes,
    manifest,
    files,
  };
}

export function validateReapetBundle(bundle, sourceLabel = "<bundle>") {
  const errors = [];
  if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)) {
    throw new Error(`${sourceLabel}: bundle must be a JSON object`);
  }
  if (bundle.format !== FORMAT_ID) {
    errors.push(`format must be "${FORMAT_ID}" (got ${JSON.stringify(bundle.format)})`);
  }
  if (typeof bundle.exportedAt !== "string" || bundle.exportedAt.length === 0) {
    errors.push("exportedAt must be a non-empty ISO string");
  }

  const { errors: manifestErrors, requiredAssets } = validateManifest(bundle.manifest);
  errors.push(...manifestErrors);

  if (!bundle.files || typeof bundle.files !== "object" || Array.isArray(bundle.files)) {
    errors.push("bundle.files must be an object map");
  } else {
    const entries = Object.entries(bundle.files);
    if (entries.length > MAX_FILES) {
      errors.push(`Too many files in bundle (${entries.length} > ${MAX_FILES})`);
    }

    let totalBytes = 0;
    const decoded = new Map();

    for (const [relPath, entry] of entries) {
      if (!isSafeRelativePath(relPath)) {
        errors.push(`Unsafe bundle file path: ${JSON.stringify(relPath)}`);
        continue;
      }
      if (!entry || typeof entry !== "object") {
        errors.push(`Invalid file entry for ${relPath}`);
        continue;
      }
      if (entry.encoding !== "utf8" && entry.encoding !== "base64") {
        errors.push(`Invalid encoding for ${relPath}: ${JSON.stringify(entry.encoding)}`);
        continue;
      }
      if (typeof entry.mime !== "string" || entry.mime.length === 0) {
        errors.push(`Missing mime for ${relPath}`);
      }
      if (typeof entry.content !== "string") {
        errors.push(`Missing string content for ${relPath}`);
        continue;
      }

      let buf;
      try {
        buf = entry.encoding === "base64" ? validateBase64Strict(entry.content) : Buffer.from(entry.content, "utf8");
      } catch (err) {
        errors.push(`Failed decoding ${relPath}: ${err.message}`);
        continue;
      }

      if (buf.byteLength > MAX_FILE_BYTES) {
        errors.push(`Decoded file ${relPath} exceeds 10 MiB (${buf.byteLength} bytes)`);
      }
      totalBytes += buf.byteLength;
      decoded.set(relPath, buf);
    }

    if (totalBytes > MAX_TOTAL_BYTES) {
      errors.push(`Decoded bundle size exceeds 25 MiB (${totalBytes} bytes)`);
    }

    for (const req of requiredAssets) {
      const buf = decoded.get(req.path);
      if (!buf) {
        errors.push(`Missing required asset ${req.field} -> ${req.path}`);
        continue;
      }
      if (req.path.endsWith(".json")) {
        try {
          JSON.parse(buf.toString("utf8"));
        } catch (err) {
          errors.push(`Invalid JSON in bundle asset ${req.path}: ${err.message}`);
        }
      }
    }

    if (errors.length === 0) {
      return {
        kind: "bundle",
        id: bundle.manifest.id,
        name: bundle.manifest.name,
        rendererKind: bundle.manifest.rendererKind,
        fileCount: entries.length,
        totalBytes,
        decoded,
      };
    }
  }

  throw new Error(`Validation failed for ${sourceLabel}:\n  - ${errors.join("\n  - ")}`);
}

export function validateTarget(targetPath) {
  const abs = path.resolve(targetPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Target not found: ${targetPath}`);
  }
  const stat = fs.statSync(abs);
  if (stat.isDirectory()) {
    return validatePetDirectory(abs);
  }
  const raw = fs.readFileSync(abs, "utf8");
  const bundle = JSON.parse(raw);
  return validateReapetBundle(bundle, targetPath);
}

export function packPet(petDir, outPath) {
  const info = validatePetDirectory(petDir);
  const files = {};
  for (const f of info.files.sort((a, b) => a.rel.localeCompare(b.rel))) {
    const raw = fs.readFileSync(f.full);
    const text = isTextFile(f.rel);
    files[f.rel] = {
      encoding: text ? "utf8" : "base64",
      mime: getMime(f.rel),
      content: text ? raw.toString("utf8") : raw.toString("base64"),
    };
  }

  const bundle = {
    format: FORMAT_ID,
    exportedAt: new Date().toISOString(),
    manifest: info.manifest,
    files,
  };

  validateReapetBundle(bundle, outPath);
  const outAbs = path.resolve(outPath);
  fs.mkdirSync(path.dirname(outAbs), { recursive: true });
  fs.writeFileSync(outAbs, JSON.stringify(bundle, null, 2) + "\n", "utf8");
  return {
    id: info.id,
    fileCount: Object.keys(files).length,
    totalBytes: info.totalBytes,
    bundleBytes: fs.statSync(outAbs).size,
    outAbs,
  };
}

export function unpackPet(inPath, outDir) {
  const absIn = path.resolve(inPath);
  const bundle = JSON.parse(fs.readFileSync(absIn, "utf8"));
  const info = validateReapetBundle(bundle, inPath);

  const absOut = path.resolve(outDir);
  fs.mkdirSync(absOut, { recursive: true });

  fs.writeFileSync(
    path.join(absOut, "pet.manifest.json"),
    JSON.stringify(bundle.manifest, null, 2) + "\n",
    "utf8",
  );

  for (const [relPath, buf] of info.decoded.entries()) {
    const dest = path.resolve(absOut, relPath);
    if (!dest.startsWith(absOut + path.sep)) {
      throw new Error(`Refusing path traversal write outside target directory: ${relPath}`);
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buf);
  }

  return validatePetDirectory(absOut);
}

function printUsage() {
  console.error(
    [
      "Usage:",
      "  node app/tools/pack_pet.mjs validate <dir-or-.reapet>",
      "  node app/tools/pack_pet.mjs pack <pet-dir> <out.reapet>",
      "  node app/tools/pack_pet.mjs unpack <in.reapet> <out-dir>",
    ].join("\n"),
  );
}

function main() {
  const [, , cmd, arg1, arg2] = process.argv;
  if (!cmd || !arg1) {
    printUsage();
    process.exit(1);
  }
  if (cmd === "validate") {
    const res = validateTarget(arg1);
    console.log(
      `[OK] Valid ${res.kind}: id=${res.id} (${res.name}), renderer=${res.rendererKind}, files=${res.fileCount}, decodedBytes=${res.totalBytes}`,
    );
    return;
  }
  if (cmd === "pack") {
    if (!arg2) {
      printUsage();
      process.exit(1);
    }
    const res = packPet(arg1, arg2);
    console.log(
      `[OK] Packed ${res.id} -> ${arg2} (${res.fileCount} files, decoded=${res.totalBytes} B, bundle=${res.bundleBytes} B)`,
    );
    return;
  }
  if (cmd === "unpack") {
    if (!arg2) {
      printUsage();
      process.exit(1);
    }
    const res = unpackPet(arg1, arg2);
    console.log(
      `[OK] Unpacked ${res.id} -> ${arg2} (${res.fileCount} files, bytes=${res.totalBytes})`,
    );
    return;
  }
  printUsage();
  process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main();
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }
}
