//! 1:1 Coral xNFT (`xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55`) manifest validator & constants.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub const XNFT_PROGRAM_ID: &str = "xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55";
pub const TOKEN_METADATA_PROGRAM_ID: &str = "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s";
pub const SWIG_PROGRAM_ID: &str = "swigypWHEksbC64pWKwah1WTeh9JXwx8H1rJHLdbQMB";
pub const LP_ZAP_PROGRAM_ID: &str = "ETZVHjJsKTN6xdByfuEmaNmxmYDzpp8LmiTzpNqX4AnQ";

pub const SEED_ACCESS: &[u8] = b"access";
pub const SEED_INSTALL: &[u8] = b"install";
pub const SEED_MINT: &[u8] = b"mint";
pub const SEED_REVIEW: &[u8] = b"review";
pub const SEED_XNFT: &[u8] = b"xnft";

const B58: &[u8] = b"123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

pub fn is_valid_pubkey(s: &str) -> bool {
    if s.is_empty() || s.len() > 44 {
        return false;
    }
    let mut bytes = vec![0u8; 64];
    let mut size = 0usize;
    let mut zeros = 0usize;
    for &b in s.as_bytes() {
        if zeros == size && b == b'1' && size == 0 {
            zeros += 1;
            continue;
        }
        let digit = match B58.iter().position(|&c| c == b) {
            Some(d) => d as u32,
            None => return false,
        };
        let mut carry = digit;
        for byte in bytes.iter_mut().rev() {
            carry += 58 * (*byte as u32);
            *byte = (carry & 0xff) as u8;
            carry >>= 8;
        }
        if carry != 0 {
            return false;
        }
        size = 1;
    }
    let first_nz = bytes.iter().position(|&x| x != 0).unwrap_or(bytes.len());
    (zeros + (bytes.len() - first_nz)) == 32
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EntrypointPlatforms {
    pub android: Option<String>,
    pub ios: Option<String>,
    pub web: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImageSizeOptions {
    pub sm: Option<String>,
    pub md: Option<String>,
    pub lg: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SwigMeta {
    pub id: String,
    pub embeddable: bool,
    pub accent_color: Option<String>,
    pub sol_recurring_cap_lamports: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct XnftManifest {
    pub kind: String,
    pub name: Option<String>,
    pub version: String,
    pub description: Option<String>,
    pub website: Option<String>,
    pub contact: String,
    pub storage: String,
    pub tag: Option<String>,
    pub icon: Option<ImageSizeOptions>,
    pub entrypoints: BTreeMap<String, EntrypointPlatforms>,
    pub program_ids: Option<Vec<String>>,
    pub collectible_mint: Option<String>,
    pub swig: Option<SwigMeta>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ValidationResult {
    pub ok: bool,
    pub coral_strict_ok: bool,
    pub errors: Vec<String>,
}

pub fn validate_manifest(m: &XnftManifest) -> ValidationResult {
    let mut errors = Vec::new();
    if m.kind != "app" && m.kind != "collectible" {
        errors.push(format!("kind must be 'app' or 'collectible' (got {})", m.kind));
    }
    if m.version.split('.').count() < 3 {
        errors.push("version must be semver".into());
    }
    if m.contact.trim().is_empty() {
        errors.push("contact must be non-empty".into());
    }
    let valid_storage = matches!(m.storage.as_str(), "arweave" | "aws" | "ipfs" | "https");
    if !valid_storage {
        errors.push("storage must be arweave|aws|ipfs|https".into());
    }
    if !m.entrypoints.contains_key("default") {
        errors.push("entrypoints.default required".into());
    } else if let Some(def) = m.entrypoints.get("default") {
        if def.web.is_none() && def.ios.is_none() && def.android.is_none() {
            errors.push("entrypoints.default must specify web, ios, or android".into());
        }
        for u in [&def.web, &def.ios, &def.android].into_iter().flatten() {
            if !(u.starts_with("./") || u.starts_with('/') || u.starts_with("https://") || u.starts_with("http://localhost") || u.starts_with("http://127.0.0.1")) {
                errors.push(format!("unsafe entrypoint URL: {u}"));
            }
        }
    }
    if m.kind == "app" {
        let name_len = m.name.as_deref().map(|s| s.chars().count()).unwrap_or(0);
        if name_len == 0 || name_len > 32 {
            errors.push("app.name must be 1..32 chars".into());
        }
        let desc_len = m.description.as_deref().map(|s| s.chars().count()).unwrap_or(0);
        if !(5..=40).contains(&desc_len) {
            errors.push("app.description must be 5..40 chars".into());
        }
    } else if let Some(cm) = &m.collectible_mint {
        if !is_valid_pubkey(cm) {
            errors.push("invalid collectibleMint".into());
        }
    } else {
        errors.push("collectibleMint required for collectible kind".into());
    }
    if let Some(pids) = &m.program_ids {
        for p in pids {
            if !is_valid_pubkey(p) {
                errors.push(format!("invalid programId: {p}"));
            }
        }
    }
    let coral_strict_ok = errors.is_empty() && matches!(m.storage.as_str(), "arweave" | "aws" | "ipfs");
    ValidationResult {
        ok: errors.is_empty(),
        coral_strict_ok,
        errors,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_coral_and_rejects_bad_pubkey() {
        assert!(is_valid_pubkey(XNFT_PROGRAM_ID));
        assert!(is_valid_pubkey(LP_ZAP_PROGRAM_ID));
        assert!(!is_valid_pubkey("not-a-pubkey"));
        let json = r#"{
            "kind":"app",
            "name":"LPING JUP",
            "version":"1.0.0",
            "description":"Swap and lock forever on Orca",
            "website":"https://jup.lping.fun",
            "contact":"stacc@lping.fun",
            "storage":"arweave",
            "tag":"defi",
            "icon":{"md":"https://jup.lping.fun/favicon.svg"},
            "entrypoints":{"default":{"web":"https://jup.lping.fun"}},
            "programIds":["xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55"]
        }"#;
        let m: XnftManifest = serde_json::from_str(json).unwrap();
        let res = validate_manifest(&m);
        assert!(res.ok);
        assert!(res.coral_strict_ok);
    }
}
