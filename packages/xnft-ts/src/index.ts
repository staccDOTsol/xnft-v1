// 1:1 Coral xNFT (xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55) manifest validator,
// base58 pubkey validation, exact seed definitions, and Swig TransactionV1 (0x81) bridge contract.

export const XNFT_PROGRAM_ID = "xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55";
export const TOKEN_METADATA_PROGRAM_ID = "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s";
export const SWIG_PROGRAM_ID = "swigypWHEksbC64pWKwah1WTeh9JXwx8H1rJHLdbQMB";
export const LP_ZAP_PROGRAM_ID = "ETZVHjJsKTN6xdByfuEmaNmxmYDzpp8LmiTzpNqX4AnQ";

export const XNFT_KINDS = ["app", "collectible"] as const;
export type XnftKind = (typeof XNFT_KINDS)[number];

export const XNFT_TAGS = ["none", "defi", "game", "nfts"] as const;
export type XnftTag = (typeof XNFT_TAGS)[number];

export const CORAL_STORAGES = ["arweave", "aws", "ipfs"] as const;
export const XNFT_V1_STORAGES = ["arweave", "aws", "ipfs", "https"] as const;
export type XnftStorage = (typeof XNFT_V1_STORAGES)[number];

export const XNFT_PDA_SEEDS = {
  access: ["access", "<wallet>", "<xnft>"],
  install: ["install", "<authority>", "<xnft>"],
  masterMint: ["mint", "<publisher>", "<name>"],
  review: ["review", "<xnft>", "<author>"],
  xnft: ["xnft", "<masterMint>"],
} as const;

export interface EntrypointPlatforms {
  android?: string;
  ios?: string;
  web?: string;
}

export interface ImageSizeOptions {
  sm?: string;
  md?: string;
  lg?: string;
}

export interface SwigExtensionMeta {
  id: string;
  shortName?: string;
  accentColor?: string;
  embeddable: boolean;
  embedNote?: string;
  chain?: "solana" | "evm" | "multi";
  status?: "prod" | "wip";
  solRecurringCapLamports?: string;
  sessionDurationLabel?: string;
  destinationAllowlist?: string[];
  verifiedPrograms?: boolean;
}

export interface XnftBuildManifest {
  kind: XnftKind;
  name?: string;
  version: string;
  description?: string;
  longDescription?: string;
  website?: string;
  contact: string;
  storage: XnftStorage;
  tag?: XnftTag;
  icon?: ImageSizeOptions;
  entrypoints: {
    default: EntrypointPlatforms;
    [entry: string]: EntrypointPlatforms;
  };
  programIds?: string[];
  collectibleMint?: string;
  installAuthority?: string;
  installVault?: string;
  price?: number;
  supply?: number;
  screenshots?: Array<string | { uri: string; type: string }>;
  swig?: SwigExtensionMeta;
}

const B58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B58_MAP = new Map<string, number>([...B58_ALPHABET].map((c, i) => [c, i]));
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function decodeBase58(str: string): Uint8Array {
  if (!str) throw new Error("Empty base58 string");
  let num = 0n;
  for (const ch of str) {
    const d = B58_MAP.get(ch);
    if (d === undefined) throw new Error(`Invalid base58 character: ${ch}`);
    num = num * 58n + BigInt(d);
  }
  const bytes: number[] = [];
  while (num > 0n) {
    bytes.push(Number(num & 0xffn));
    num >>= 8n;
  }
  for (const ch of str) {
    if (ch === "1") bytes.push(0);
    else break;
  }
  return Uint8Array.from(bytes.reverse());
}

export function isValidPubkey(val: string): boolean {
  try {
    return typeof val === "string" && decodeBase58(val).length === 32;
  } catch {
    return false;
  }
}

export function isSafeEntrypointUrl(val: string): boolean {
  if (typeof val !== "string" || val.length === 0) return false;
  if (val.startsWith("./") || val.startsWith("/")) return true;
  try {
    const u = new URL(val);
    return u.protocol === "https:" || (u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1"));
  } catch {
    return false;
  }
}

export interface ValidationResult {
  ok: boolean;
  coralStrictOk: boolean;
  errors: string[];
  warnings: string[];
}

export function validateXnftManifest(raw: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, coralStrictOk: false, errors: ["Manifest must be a JSON object"], warnings };
  }
  const m = raw as Record<string, unknown>;

  if (m.kind !== "app" && m.kind !== "collectible") {
    errors.push(`kind must be "app" or "collectible" (got ${JSON.stringify(m.kind)})`);
  }
  if (typeof m.version !== "string" || !SEMVER_RE.test(m.version)) {
    errors.push(`version must be valid semver (got ${JSON.stringify(m.version)})`);
  }
  if (typeof m.contact !== "string" || m.contact.trim().length === 0) {
    errors.push("contact must be a non-empty string");
  }
  if (typeof m.storage !== "string" || !(XNFT_V1_STORAGES as readonly string[]).includes(m.storage)) {
    errors.push(`storage must be one of ${XNFT_V1_STORAGES.join(", ")}`);
  } else if (!(CORAL_STORAGES as readonly string[]).includes(m.storage)) {
    warnings.push(`storage "${m.storage}" is a Swig xNFT v1 live-host extension (strict Coral accepts arweave|aws|ipfs)`);
  }

  // Entrypoints
  const eps = m.entrypoints as Record<string, unknown> | undefined;
  if (!eps || typeof eps !== "object" || !eps.default || typeof eps.default !== "object") {
    errors.push("entrypoints.default must be an object with at least one of web, ios, android");
  } else {
    for (const [k, v] of Object.entries(eps)) {
      if (!v || typeof v !== "object" || Array.isArray(v)) {
        errors.push(`entrypoints.${k} must be an object`);
        continue;
      }
      const p = v as Record<string, unknown>;
      const keys = Object.keys(p);
      if (keys.length === 0) errors.push(`entrypoints.${k} must define at least one platform`);
      for (const pk of keys) {
        if (pk !== "web" && pk !== "ios" && pk !== "android") {
          errors.push(`entrypoints.${k}.${pk} is not a valid platform (web|ios|android)`);
        } else if (typeof p[pk] !== "string" || !isSafeEntrypointUrl(p[pk] as string)) {
          errors.push(`entrypoints.${k}.${pk} must be a relative path, https:// URL, or localhost dev URL`);
        }
      }
    }
  }

  if (m.kind === "app") {
    if (typeof m.name !== "string" || m.name.length < 1 || m.name.length > 32) {
      errors.push("app.name must be 1..32 chars (Coral AppBuildJsonManifestSchema)");
    }
    if (typeof m.description !== "string" || m.description.length < 5 || m.description.length > 40) {
      errors.push("app.description must be 5..40 chars (Coral AppBuildJsonManifestSchema)");
    }
    if (typeof m.website !== "string" || !/^https?:\/\//.test(m.website)) {
      errors.push("app.website must be a valid http(s) URL");
    }
    const icon = m.icon as Record<string, unknown> | undefined;
    if (!icon || typeof icon !== "object" || (!icon.sm && !icon.md && !icon.lg)) {
      errors.push("app.icon must define at least one of sm, md, lg");
    }
    if (m.tag !== undefined && !(XNFT_TAGS as readonly string[]).includes(String(m.tag))) {
      errors.push(`tag must be one of ${XNFT_TAGS.join(", ")}`);
    }
  } else if (m.kind === "collectible") {
    if (typeof m.collectibleMint !== "string" || !isValidPubkey(m.collectibleMint)) {
      errors.push("collectible.collectibleMint must be a valid Solana pubkey");
    }
  }

  if (m.programIds !== undefined) {
    if (!Array.isArray(m.programIds)) {
      errors.push("programIds must be an array of Solana base58 pubkeys");
    } else {
      for (const pid of m.programIds) {
        if (typeof pid !== "string" || !isValidPubkey(pid)) {
          errors.push(`Invalid Solana pubkey in programIds: ${JSON.stringify(pid)}`);
        }
      }
    }
  }

  if (m.swig !== undefined) {
    const s = m.swig as Record<string, unknown>;
    if (!s || typeof s !== "object") {
      errors.push("swig extension block must be an object");
    } else {
      if (typeof s.id !== "string" || !/^[a-z0-9][a-z0-9-]{1,40}$/.test(s.id)) {
        errors.push("swig.id must match /^[a-z0-9][a-z0-9-]{1,40}$/");
      }
      if (typeof s.embeddable !== "boolean") {
        errors.push("swig.embeddable must be a boolean");
      }
      if (s.accentColor !== undefined && (typeof s.accentColor !== "string" || !HEX_COLOR_RE.test(s.accentColor))) {
        errors.push("swig.accentColor must be #RRGGBB");
      }
      if (s.solRecurringCapLamports !== undefined) {
        if (!/^\d+$/.test(String(s.solRecurringCapLamports))) {
          errors.push("swig.solRecurringCapLamports must be an integer string");
        } else if (BigInt(String(s.solRecurringCapLamports)) > 5_000_000_000n) {
          warnings.push("swig.solRecurringCapLamports exceeds 5 SOL/window default review cap");
        }
      }
    }
  }

  const coralStrictOk =
    errors.length === 0 && (CORAL_STORAGES as readonly string[]).includes(String(m.storage));
  return { ok: errors.length === 0, coralStrictOk, errors, warnings };
}

export const SWIG_XNFT_BRIDGE_CHANNEL = "swig-xnft";
export const SWIG_XNFT_METHODS = [
  "connect",
  "disconnect",
  "getStatus",
  "signMessage",
  "signTransaction",
  "signAllTransactions",
  "signAndSendTransaction",
  "signTransactionV1",
  "signAndSendTransactionV1",
  "requestAppSession",
] as const;
export type SwigXnftMethod = (typeof SWIG_XNFT_METHODS)[number];
