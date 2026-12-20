"""1:1 Coral xNFT (xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55) validator & Swig v1 helpers."""

from __future__ import annotations

import re
from urllib.parse import urlparse

XNFT_PROGRAM_ID = "xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55"
TOKEN_METADATA_PROGRAM_ID = "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s"
SWIG_PROGRAM_ID = "swigypWHEksbC64pWKwah1WTeh9JXwx8H1rJHLdbQMB"
LP_ZAP_PROGRAM_ID = "ETZVHjJsKTN6xdByfuEmaNmxmYDzpp8LmiTzpNqX4AnQ"

CORAL_STORAGES = ("arweave", "aws", "ipfs")
XNFT_V1_STORAGES = ("arweave", "aws", "ipfs", "https")
XNFT_TAGS = ("none", "defi", "game", "nfts")

_B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
_B58_MAP = {c: i for i, c in enumerate(_B58)}
_SEMVER_RE = re.compile(r"^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$")
_HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
_ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,40}$")


def decode_base58(value: str) -> bytes:
    if not isinstance(value, str) or not value:
        raise ValueError("Empty base58 string")
    num = 0
    for ch in value:
        if ch not in _B58_MAP:
            raise ValueError(f"Invalid base58 character: {ch}")
        num = num * 58 + _B58_MAP[ch]
    raw = num.to_bytes((num.bit_length() + 7) // 8, "big") if num else b""
    pad = len(value) - len(value.lstrip("1"))
    return b"\x00" * pad + raw


def is_valid_pubkey(value: str) -> bool:
    try:
        return len(decode_base58(value)) == 32
    except Exception:
        return False


def is_safe_entrypoint(value: str) -> bool:
    if not isinstance(value, str) or not value:
        return False
    if value.startswith("./") or value.startswith("/"):
        return True
    parsed = urlparse(value)
    if parsed.scheme == "https" and bool(parsed.netloc):
        return True
    return parsed.scheme == "http" and parsed.hostname in ("localhost", "127.0.0.1")


def validate_manifest(raw: object) -> dict:
    errors: list[str] = []
    warnings: list[str] = []
    if not isinstance(raw, dict):
        return {"ok": False, "coral_strict_ok": False, "errors": ["Manifest must be an object"], "warnings": warnings}

    kind = raw.get("kind")
    if kind not in ("app", "collectible"):
        errors.append(f"kind must be 'app' or 'collectible' (got {kind!r})")
    version = raw.get("version")
    if not isinstance(version, str) or not _SEMVER_RE.match(version):
        errors.append(f"version must be semver (got {version!r})")
    contact = raw.get("contact")
    if not isinstance(contact, str) or not contact.strip():
        errors.append("contact must be non-empty")
    storage = raw.get("storage")
    if storage not in XNFT_V1_STORAGES:
        errors.append(f"storage must be one of {XNFT_V1_STORAGES}")
    elif storage not in CORAL_STORAGES:
        warnings.append(f"storage '{storage}' is a Swig xNFT v1 extension (strict Coral: arweave|aws|ipfs)")

    eps = raw.get("entrypoints")
    if not isinstance(eps, dict) or not isinstance(eps.get("default"), dict):
        errors.append("entrypoints.default must be an object")
    else:
        for ek, ev in eps.items():
            if not isinstance(ev, dict) or not ev:
                errors.append(f"entrypoints.{ek} must define at least one platform")
                continue
            for pk, pv in ev.items():
                if pk not in ("web", "ios", "android"):
                    errors.append(f"entrypoints.{ek}.{pk} invalid platform")
                elif not is_safe_entrypoint(pv):
                    errors.append(f"entrypoints.{ek}.{pk} unsafe or invalid URL")

    if kind == "app":
        name = raw.get("name")
        if not isinstance(name, str) or not (1 <= len(name) <= 32):
            errors.append("app.name must be 1..32 chars")
        desc = raw.get("description")
        if not isinstance(desc, str) or not (5 <= len(desc) <= 40):
            errors.append("app.description must be 5..40 chars")
        website = raw.get("website")
        if not isinstance(website, str) or not website.startswith(("https://", "http://")):
            errors.append("app.website must be http(s) URL")
        icon = raw.get("icon")
        if not isinstance(icon, dict) or not any(icon.get(k) for k in ("sm", "md", "lg")):
            errors.append("app.icon must define sm, md, or lg")
        tag = raw.get("tag")
        if tag is not None and tag not in XNFT_TAGS:
            errors.append(f"tag must be one of {XNFT_TAGS}")
    elif kind == "collectible":
        cm = raw.get("collectibleMint")
        if not isinstance(cm, str) or not is_valid_pubkey(cm):
            errors.append("collectible.collectibleMint must be a valid Solana pubkey")

    pids = raw.get("programIds")
    if pids is not None:
        if not isinstance(pids, list):
            errors.append("programIds must be a list")
        else:
            for pid in pids:
                if not isinstance(pid, str) or not is_valid_pubkey(pid):
                    errors.append(f"Invalid Solana pubkey in programIds: {pid!r}")

    swig = raw.get("swig")
    if swig is not None:
        if not isinstance(swig, dict):
            errors.append("swig block must be an object")
        else:
            sid = swig.get("id")
            if not isinstance(sid, str) or not _ID_RE.match(sid):
                errors.append("swig.id must match ^[a-z0-9][a-z0-9-]{1,40}$")
            if not isinstance(swig.get("embeddable"), bool):
                errors.append("swig.embeddable must be bool")
            ac = swig.get("accentColor")
            if ac is not None and (not isinstance(ac, str) or not _HEX_RE.match(ac)):
                errors.append("swig.accentColor must be #RRGGBB")

    return {
        "ok": len(errors) == 0,
        "coral_strict_ok": len(errors) == 0 and storage in CORAL_STORAGES,
        "errors": errors,
        "warnings": warnings,
    }
