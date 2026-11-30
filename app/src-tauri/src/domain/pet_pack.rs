//! 通用桌宠包（.reapet / reapet-bundle/v1）领域模型、路径安全校验与纯 Rust Base64 编解码。

use std::collections::{BTreeMap, HashSet};

use serde::{Deserialize, Serialize};

use crate::domain::error::AppError;

pub(crate) const REAPET_BUNDLE_FORMAT: &str = "reapet-bundle/v1";
pub(crate) const PET_MANIFEST_SCHEMA_VERSION: u32 = 1;
pub(crate) const MAX_PACK_FILES: usize = 64;
pub(crate) const MAX_PACK_FILE_BYTES: usize = 10 * 1024 * 1024;
pub(crate) const MAX_PACK_TOTAL_BYTES: usize = 25 * 1024 * 1024;

pub(crate) const BUILTIN_BREEDS: &[(&str, &str)] = &[
    ("bingo", "Bingo（冰狗）"),
    ("pig", "粉色小猪"),
    ("black", "黑猫"),
    ("siamese", "暹罗猫"),
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct DimensionsSummary {
    pub w: f64,
    pub h: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PointSummary {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct StageAlignmentSummary {
    pub source_size: DimensionsSummary,
    pub ground_anchor: PointSummary,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub target_world_height: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub asset_to_world: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub world_anchor: Option<PointSummary>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub render_margin: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub provides_own_shadow: Option<bool>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct CapabilitiesSummary {
    #[serde(rename = "pawIK", default, skip_serializing_if = "Option::is_none")]
    pub paw_ik: Option<serde_json::Value>,
    #[serde(default)]
    pub gaze_tracking: bool,
    pub mouth_mode: String,
    #[serde(default)]
    pub lip_sync: bool,
    #[serde(default)]
    pub drag_physics: bool,
    #[serde(default)]
    pub click_reactions: bool,
    #[serde(default)]
    pub wireframe_debug: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub walking_sprite: Option<bool>,
    #[serde(default)]
    pub states: Vec<String>,
    #[serde(default)]
    pub expressions: Vec<String>,
    #[serde(default)]
    pub motions: Vec<String>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PetManifestSummary {
    pub schema_version: u32,
    pub id: String,
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subtitle: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub author: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
    pub renderer_kind: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub avatar: Option<String>,
    pub assets: serde_json::Value,
    pub stage_alignment: StageAlignmentSummary,
    pub capabilities: CapabilitiesSummary,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub interactions: Option<serde_json::Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub handover: Option<serde_json::Value>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, serde_json::Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct PetPackSummary {
    pub id: String,
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subtitle: Option<String>,
    pub renderer_kind: String,
    pub builtin: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub avatar_data_url: Option<String>,
    pub manifest: PetManifestSummary,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ReapetFileEntry {
    pub encoding: String,
    pub mime: String,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ReapetBundleV1 {
    pub format: String,
    pub exported_at: String,
    pub manifest: PetManifestSummary,
    pub files: BTreeMap<String, ReapetFileEntry>,
}

/// 校验宠物 ID：`^[a-z0-9][a-z0-9_-]{1,47}$`（2..=48 字符，小写字母/数字开头）。
pub(crate) fn is_valid_pet_id(id: &str) -> bool {
    let len = id.len();
    if !(2..=48).contains(&len) {
        return false;
    }
    let bytes = id.as_bytes();
    if !(bytes[0].is_ascii_lowercase() || bytes[0].is_ascii_digit()) {
        return false;
    }
    bytes[1..]
        .iter()
        .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || *b == b'-' || *b == b'_')
}

/// 判断是否为内置角色 ID（同时兼容历史遗留 `"huangzongzi"`）。
pub(crate) fn is_builtin_pet_id(id: &str) -> bool {
    BUILTIN_BREEDS.iter().any(|(b, _)| *b == id) || id == "huangzongzi"
}

/// 校验包内相对路径：禁止空串、前导 `/` 或 `\`、`..`、`\`、`:`、NUL、`//`，仅允许 `[a-zA-Z0-9._/-]` 且须以字母或数字开头。
pub(crate) fn is_safe_relative_path(rel: &str) -> bool {
    if rel.is_empty() || rel.len() > 256 {
        return false;
    }
    if rel.starts_with('/') || rel.starts_with('\\') || rel.ends_with('/') {
        return false;
    }
    if rel.contains("..")
        || rel.contains('\\')
        || rel.contains(':')
        || rel.contains('\0')
        || rel.contains("//")
    {
        return false;
    }
    let bytes = rel.as_bytes();
    if !bytes[0].is_ascii_alphanumeric() {
        return false;
    }
    if !bytes
        .iter()
        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'_' | b'/' | b'-'))
    {
        return false;
    }
    rel.split('/')
        .all(|seg| !seg.is_empty() && seg != "." && seg != "..")
}

/// 纯 Rust 标准 Base64 解码器（RFC 4648，忽略 ASCII 空白并校验填充与字符集）。
pub(crate) fn decode_base64(input: &str) -> Result<Vec<u8>, AppError> {
    let clean: Vec<u8> = input
        .bytes()
        .filter(|b| !b.is_ascii_whitespace())
        .collect();
    if clean.is_empty() {
        return Ok(Vec::new());
    }
    if clean.len() % 4 != 0 {
        return Err(AppError::Validation(
            "Base64 内容长度必须为 4 的倍数".into(),
        ));
    }

    let mut out = Vec::with_capacity((clean.len() / 4) * 3);
    let num_chunks = clean.len() / 4;

    for (chunk_idx, chunk) in clean.chunks_exact(4).enumerate() {
        let is_last = chunk_idx + 1 == num_chunks;
        let pad_count = chunk.iter().filter(|&&b| b == b'=').count();
        if pad_count > 0 && !is_last {
            return Err(AppError::Validation(
                "Base64 填充符 '=' 仅允许出现在末尾".into(),
            ));
        }
        if pad_count > 2 {
            return Err(AppError::Validation("Base64 末尾填充符过多".into()));
        }
        if pad_count == 1 && chunk[3] != b'=' {
            return Err(AppError::Validation("Base64 填充位置不合法".into()));
        }
        if pad_count == 2 && (chunk[2] != b'=' || chunk[3] != b'=') {
            return Err(AppError::Validation("Base64 填充位置不合法".into()));
        }

        let v0 = decode_b64_char(chunk[0])?;
        let v1 = decode_b64_char(chunk[1])?;
        let v2 = if chunk[2] == b'=' {
            0
        } else {
            decode_b64_char(chunk[2])?
        };
        let v3 = if chunk[3] == b'=' {
            0
        } else {
            decode_b64_char(chunk[3])?
        };

        out.push((v0 << 2) | (v1 >> 4));
        if chunk[2] != b'=' {
            out.push((v1 << 4) | (v2 >> 2));
        }
        if chunk[3] != b'=' {
            out.push((v2 << 6) | v3);
        }
    }

    Ok(out)
}

fn decode_b64_char(b: u8) -> Result<u8, AppError> {
    match b {
        b'A'..=b'Z' => Ok(b - b'A'),
        b'a'..=b'z' => Ok(b - b'a' + 26),
        b'0'..=b'9' => Ok(b - b'0' + 52),
        b'+' => Ok(62),
        b'/' => Ok(63),
        _ => Err(AppError::Validation(format!(
            "Base64 包含非法字符: '{}'",
            b as char
        ))),
    }
}

/// 纯 Rust 标准 Base64 编码器（RFC 4648）。
pub(crate) fn encode_base64(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    if input.is_empty() {
        return String::new();
    }
    let mut out = String::with_capacity(((input.len() + 2) / 3) * 4);
    for chunk in input.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let triple = (b0 << 16) | (b1 << 8) | b2;

        out.push(TABLE[((triple >> 18) & 0x3f) as usize] as char);
        out.push(TABLE[((triple >> 12) & 0x3f) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((triple >> 6) & 0x3f) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(triple & 0x3f) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

/// 校验导入的 `.reapet` 包并解码为 `(相对路径, 字节)` 列表（不含 `pet.manifest.json` 的自动覆盖）。
pub(crate) fn validate_reapet_bundle(
    bundle: &ReapetBundleV1,
) -> Result<Vec<(String, Vec<u8>)>, AppError> {
    if bundle.format != REAPET_BUNDLE_FORMAT {
        return Err(AppError::Validation(format!(
            "不支持的宠物包格式: {}（期望 {REAPET_BUNDLE_FORMAT}）",
            bundle.format
        )));
    }
    let manifest = &bundle.manifest;
    if manifest.schema_version != PET_MANIFEST_SCHEMA_VERSION {
        return Err(AppError::Validation(format!(
            "不支持的清单版本 schemaVersion={}（期望 {PET_MANIFEST_SCHEMA_VERSION}）",
            manifest.schema_version
        )));
    }
    if !is_valid_pet_id(&manifest.id) {
        return Err(AppError::Validation(format!(
            "非法角色 ID \"{}\"：须为 2-48 位小写字母/数字/连字符/下划线，且以字母或数字开头",
            manifest.id
        )));
    }
    if is_builtin_pet_id(&manifest.id) {
        return Err(AppError::Validation(format!(
            "内置角色 ID \"{}\" 受保护，不能覆盖导入；请改用自定义 ID",
            manifest.id
        )));
    }
    if manifest.name.trim().is_empty() {
        return Err(AppError::Validation("角色名称 manifest.name 不能为空".into()));
    }
    if manifest.renderer_kind != "mesh-rig" && manifest.renderer_kind != "procedural-cat" {
        return Err(AppError::Validation(format!(
            "不支持的渲染器类型 rendererKind=\"{}\"（仅支持 mesh-rig 或 procedural-cat）",
            manifest.renderer_kind
        )));
    }

    if bundle.files.len() > MAX_PACK_FILES {
        return Err(AppError::Validation(format!(
            "宠物包文件数量超出上限（{} > {MAX_PACK_FILES}）",
            bundle.files.len()
        )));
    }

    let mut decoded_files = Vec::with_capacity(bundle.files.len());
    let mut seen_paths = HashSet::with_capacity(bundle.files.len());
    let mut total_bytes: usize = 0;

    for (rel_path, entry) in &bundle.files {
        if !is_safe_relative_path(rel_path) {
            return Err(AppError::Validation(format!(
                "不安全的包内相对路径: \"{rel_path}\""
            )));
        }
        if !seen_paths.insert(rel_path.as_str()) {
            return Err(AppError::Validation(format!(
                "重复的包内文件路径: \"{rel_path}\""
            )));
        }

        let bytes = match entry.encoding.as_str() {
            "utf8" => {
                if entry.content.len() > MAX_PACK_FILE_BYTES {
                    return Err(AppError::Validation(format!(
                        "文件 \"{rel_path}\" 超出单文件 10 MiB 上限"
                    )));
                }
                entry.content.as_bytes().to_vec()
            }
            "base64" => {
                let estimated_max = (entry.content.len() / 4) * 3 + 3;
                if estimated_max > MAX_PACK_FILE_BYTES + 4096 {
                    // 精确检查前避免超大无效内存分配；仍需考虑空白符，仅当远超上限时提前拒绝
                    let non_ws = entry
                        .content
                        .bytes()
                        .filter(|b| !b.is_ascii_whitespace())
                        .count();
                    if (non_ws / 4) * 3 > MAX_PACK_FILE_BYTES + 3 {
                        return Err(AppError::Validation(format!(
                            "文件 \"{rel_path}\" 超出单文件 10 MiB 上限"
                        )));
                    }
                }
                let raw = decode_base64(&entry.content)?;
                if raw.len() > MAX_PACK_FILE_BYTES {
                    return Err(AppError::Validation(format!(
                        "文件 \"{rel_path}\" 超出单文件 10 MiB 上限"
                    )));
                }
                raw
            }
            other => {
                return Err(AppError::Validation(format!(
                    "文件 \"{rel_path}\" 使用了不支持的编码 \"{other}\""
                )));
            }
        };

        total_bytes = total_bytes.saturating_add(bytes.len());
        if total_bytes > MAX_PACK_TOTAL_BYTES {
            return Err(AppError::Validation(
                "宠物包解码总大小超出 25 MiB 上限".into(),
            ));
        }

        decoded_files.push((rel_path.clone(), bytes));
    }

    validate_manifest_asset_refs(manifest, &seen_paths)?;

    Ok(decoded_files)
}

fn validate_manifest_asset_refs(
    manifest: &PetManifestSummary,
    present_paths: &HashSet<&str>,
) -> Result<(), AppError> {
    let assets_obj = manifest
        .assets
        .as_object()
        .ok_or_else(|| AppError::Validation("manifest.assets 必须为 JSON 对象".into()))?;

    let require_asset_file = |key: &str| -> Result<(), AppError> {
        let rel = assets_obj
            .get(key)
            .and_then(|v| v.as_str())
            .ok_or_else(|| AppError::Validation(format!("manifest.assets.{key} 缺失或非字符串")))?;
        if !is_safe_relative_path(rel) {
            return Err(AppError::Validation(format!(
                "manifest.assets.{key} 路径不安全: \"{rel}\""
            )));
        }
        if !present_paths.contains(rel) {
            return Err(AppError::Validation(format!(
                "缺少必需资源文件 \"{rel}\"（manifest.assets.{key}）"
            )));
        }
        Ok(())
    };

    if manifest.renderer_kind == "mesh-rig" {
        require_asset_file("rig")?;
        require_asset_file("atlas")?;
        require_asset_file("atlasImage")?;
        require_asset_file("animations")?;

        if let Some(meta_val) = assets_obj.get("walkingMeta") {
            if !meta_val.is_null() {
                let rel = meta_val.as_str().ok_or_else(|| {
                    AppError::Validation("manifest.assets.walkingMeta 必须为字符串".into())
                })?;
                if !is_safe_relative_path(rel) || !present_paths.contains(rel) {
                    return Err(AppError::Validation(format!(
                        "缺少或非法 walkingMeta 资源文件: \"{rel}\""
                    )));
                }
            }
        }

        if let Some(frames_val) = assets_obj.get("walkingFrames") {
            if !frames_val.is_null() {
                let arr = frames_val.as_array().ok_or_else(|| {
                    AppError::Validation("manifest.assets.walkingFrames 必须为字符串数组".into())
                })?;
                for item in arr {
                    let rel = item.as_str().ok_or_else(|| {
                        AppError::Validation("manifest.assets.walkingFrames 元素必须为字符串".into())
                    })?;
                    if !is_safe_relative_path(rel) || !present_paths.contains(rel) {
                        return Err(AppError::Validation(format!(
                            "缺少或非法 walkingFrames 资源文件: \"{rel}\""
                        )));
                    }
                }
            }
        }
    } else if manifest.renderer_kind == "procedural-cat" {
        require_asset_file("palette")?;

        if let Some(voice_val) = assets_obj.get("duelVoice") {
            if let Some(rel) = voice_val.as_str() {
                if !rel.is_empty() && !rel.starts_with("/assets/") {
                    if !is_safe_relative_path(rel) || !present_paths.contains(rel) {
                        return Err(AppError::Validation(format!(
                            "缺少或非法 duelVoice 资源文件: \"{rel}\""
                        )));
                    }
                }
            }
        }
    }

    if let Some(avatar) = manifest.avatar.as_deref() {
        if !avatar.is_empty() {
            if !is_safe_relative_path(avatar) {
                return Err(AppError::Validation(format!(
                    "manifest.avatar 路径不安全: \"{avatar}\""
                )));
            }
            if !present_paths.contains(avatar) {
                return Err(AppError::Validation(format!(
                    "缺少 manifest.avatar 指定文件: \"{avatar}\""
                )));
            }
        }
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_manifest(id: &str, renderer_kind: &str) -> PetManifestSummary {
        let assets = if renderer_kind == "mesh-rig" {
            serde_json::json!({
                "rig": "rig.json",
                "atlas": "atlas.json",
                "atlasImage": "atlas.png",
                "animations": "animations.json"
            })
        } else {
            serde_json::json!({
                "palette": "palette.json"
            })
        };
        PetManifestSummary {
            schema_version: 1,
            id: id.into(),
            name: "测试桌宠".into(),
            subtitle: Some("测试副标题".into()),
            author: None,
            version: Some("1.0.0".into()),
            renderer_kind: renderer_kind.into(),
            avatar: Some("avatar.svg".into()),
            assets,
            stage_alignment: StageAlignmentSummary {
                source_size: DimensionsSummary { w: 1024.0, h: 1024.0 },
                ground_anchor: PointSummary { x: 512.0, y: 880.0 },
                target_world_height: Some(270.0),
                asset_to_world: None,
                world_anchor: Some(PointSummary { x: 230.0, y: 335.0 }),
                render_margin: Some(320.0),
                provides_own_shadow: Some(false),
                extra: BTreeMap::new(),
            },
            capabilities: CapabilitiesSummary {
                paw_ik: None,
                gaze_tracking: true,
                mouth_mode: "continuous".into(),
                lip_sync: true,
                drag_physics: true,
                click_reactions: true,
                wireframe_debug: true,
                walking_sprite: Some(false),
                states: vec!["idle".into()],
                expressions: vec![],
                motions: vec![],
                extra: BTreeMap::new(),
            },
            interactions: Some(serde_json::json!({ "hitZones": [] })),
            handover: Some(serde_json::json!({ "style": "push-squish" })),
            extra: BTreeMap::new(),
        }
    }

    fn utf8_entry(content: &str, mime: &str) -> ReapetFileEntry {
        ReapetFileEntry {
            encoding: "utf8".into(),
            mime: mime.into(),
            content: content.into(),
        }
    }

    fn sample_mesh_bundle(id: &str) -> ReapetBundleV1 {
        let mut files = BTreeMap::new();
        files.insert("rig.json".into(), utf8_entry("{}", "application/json"));
        files.insert("atlas.json".into(), utf8_entry("{}", "application/json"));
        files.insert(
            "atlas.png".into(),
            ReapetFileEntry {
                encoding: "base64".into(),
                mime: "image/png".into(),
                content: encode_base64(b"\x89PNG\r\n\x1a\n"),
            },
        );
        files.insert(
            "animations.json".into(),
            utf8_entry("{}", "application/json"),
        );
        files.insert(
            "avatar.svg".into(),
            utf8_entry("<svg></svg>", "image/svg+xml"),
        );
        ReapetBundleV1 {
            format: REAPET_BUNDLE_FORMAT.into(),
            exported_at: "2026-12-01T00:00:00Z".into(),
            manifest: sample_manifest(id, "mesh-rig"),
            files,
        }
    }

    #[test]
    fn pet_id_validation_matches_contract() {
        assert!(is_valid_pet_id("bingo"));
        assert!(is_valid_pet_id("pig"));
        assert!(is_valid_pet_id("my-pet_01"));
        assert!(is_valid_pet_id("a1"));
        assert!(is_valid_pet_id(&"a".repeat(48)));

        assert!(!is_valid_pet_id(""));
        assert!(!is_valid_pet_id("a"));
        assert!(!is_valid_pet_id(&"a".repeat(49)));
        assert!(!is_valid_pet_id("-pet"));
        assert!(!is_valid_pet_id("_pet"));
        assert!(!is_valid_pet_id("MyPet"));
        assert!(!is_valid_pet_id("pet!1"));
        assert!(!is_valid_pet_id("pet/1"));
        assert!(!is_valid_pet_id(".."));
    }

    #[test]
    fn relative_path_validation_rejects_traversal_and_unsafe_chars() {
        assert!(is_safe_relative_path("pet.manifest.json"));
        assert!(is_safe_relative_path("walking/walk_01.png"));
        assert!(is_safe_relative_path("textures/sub-dir/atlas.v2.png"));

        assert!(!is_safe_relative_path(""));
        assert!(!is_safe_relative_path("/etc/passwd"));
        assert!(!is_safe_relative_path("\\windows\\system32"));
        assert!(!is_safe_relative_path("../secret.json"));
        assert!(!is_safe_relative_path("a/../b.png"));
        assert!(!is_safe_relative_path("a..b.png"));
        assert!(!is_safe_relative_path("a\\b.png"));
        assert!(!is_safe_relative_path("C:foo.png"));
        assert!(!is_safe_relative_path("foo\0bar.png"));
        assert!(!is_safe_relative_path(".hidden"));
        assert!(!is_safe_relative_path("a/./b.png"));
        assert!(!is_safe_relative_path("a//b.png"));
        assert!(!is_safe_relative_path("dir/"));
        assert!(!is_safe_relative_path("foo bar.png"));
    }

    #[test]
    fn base64_roundtrip_and_error_cases() {
        for raw in [
            b"".as_slice(),
            b"f",
            b"fo",
            b"foo",
            b"foobar",
            b"\x00\x01\x02\xff\xfe\xfd\x89PNG\r\n\x1a\n",
        ] {
            let encoded = encode_base64(raw);
            let decoded = decode_base64(&encoded).expect("valid base64 must decode");
            assert_eq!(decoded, raw);
        }

        // 支持忽略合法空白
        assert_eq!(decode_base64("Zm9v\n YmFy\r\n").unwrap(), b"foobar");

        assert!(decode_base64("abc").is_err());
        assert!(decode_base64("ab=c").is_err());
        assert!(decode_base64("a===").is_err());
        assert!(decode_base64("ab==cdef").is_err());
        assert!(decode_base64("ab$d").is_err());
    }

    #[test]
    fn validate_bundle_accepts_valid_and_protects_builtins() {
        let valid = sample_mesh_bundle("custom-shiba_1");
        let files = validate_reapet_bundle(&valid).expect("valid bundle must pass");
        assert_eq!(files.len(), 5);

        for builtin in ["bingo", "pig", "black", "siamese", "huangzongzi"] {
            let mut b = sample_mesh_bundle(builtin);
            b.manifest.id = builtin.into();
            let err = validate_reapet_bundle(&b).expect_err("builtin override must fail");
            assert!(matches!(err, AppError::Validation(_)));
            assert!(err.to_string().contains("自定义 ID"));
        }
    }

    #[test]
    fn validate_bundle_rejects_bad_format_missing_files_and_size_caps() {
        let mut bad_fmt = sample_mesh_bundle("custom-a");
        bad_fmt.format = "other/v1".into();
        assert!(validate_reapet_bundle(&bad_fmt).is_err());

        let mut missing_rig = sample_mesh_bundle("custom-a");
        missing_rig.files.remove("rig.json");
        assert!(validate_reapet_bundle(&missing_rig).is_err());

        let mut too_many = sample_mesh_bundle("custom-a");
        for idx in 0..61 {
            too_many
                .files
                .insert(format!("extra_{idx}.txt"), utf8_entry("ok", "text/plain"));
        }
        assert!(too_many.files.len() > MAX_PACK_FILES);
        assert!(validate_reapet_bundle(&too_many).is_err());

        let mut oversized_file = sample_mesh_bundle("custom-a");
        oversized_file.files.insert(
            "rig.json".into(),
            utf8_entry(&"x".repeat(MAX_PACK_FILE_BYTES + 1), "application/json"),
        );
        assert!(validate_reapet_bundle(&oversized_file).is_err());

        let mut oversized_total = sample_mesh_bundle("custom-a");
        let chunk = "y".repeat(9 * 1024 * 1024);
        oversized_total
            .files
            .insert("blob1.bin".into(), utf8_entry(&chunk, "text/plain"));
        oversized_total
            .files
            .insert("blob2.bin".into(), utf8_entry(&chunk, "text/plain"));
        oversized_total
            .files
            .insert("blob3.bin".into(), utf8_entry(&chunk, "text/plain"));
        assert!(validate_reapet_bundle(&oversized_total).is_err());
    }
}
