# xNFT v1 — 1:1 Coral xNFT Protocol Fork + Swig Smart Wallet + TransactionV1 (`0x81`)

> Public GPL-3.0 fork of [`coral-xyz/xnft`](https://github.com/coral-xyz/xnft) (commit `232865c7`, Dec 5, 2023; live executable mainnet program **`xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55`** verified on Solana slot `483983156`, Agave `4.5.1`).

Preserves the upstream Anchor program (`programs/`), protocol docs (`docs/`), Rust CLI (`cli/`), and TypeScript client (`typescript/`) verbatim under **GPL-3.0**, and adds **2026 Swig + SIMD-0385 TransactionV1 (`0x81`) tooling**:

| Surface | Path | Package | Status |
|---|---|---|---|
| **TypeScript SDK & CLI** | `packages/xnft-ts/` | [`lping-xnft`](https://www.npmjs.com/package/lping-xnft) | **LIVE `1.0.0`** |
| **Python SDK & CLI** | `packages/xnft-py/` | [`lping-xnft`](https://pypi.org/project/lping-xnft/1.0.0/) | **LIVE `1.0.0`** |
| **Rust Crate** | `crates/xnft-rs/` | [`lping-xnft`](https://crates.io/crates/lping-xnft) | **LIVE `1.0.0`** |
| **Live App Registry** | `registry/` | 35 Coral `*.xnft.json` manifests | Validated in CI (`30` embeddable, `5` pop-out) |
| **Wallet Runtime** | [`wallet.lping.fun`](https://wallet.lping.fun) | Swig Wallet (lping) | Chrome/Brave & Firefox MV3 + PWA |

## Open Dev PR Flow (1 File to Ship Your xNFT)
1. Copy `registry/jup.xnft.json` (or run `lping-xnft init my-app.xnft.json`) into `registry/<your-id>.xnft.json`.
2. Ensure valid Coral fields (`kind`, `name` 1–32, `description` 5–40, `version` semver, `website`, `contact`, `storage`, `icon.md`, `entrypoints.default.web`, base58 `programIds`) plus optional `swig` block (`id`, `embeddable`, `solRecurringCapLamports`).
3. Validate locally:
   - TS: `cd packages/xnft-ts && npm test && node dist/cli.js validate ../../registry/<your-id>.xnft.json`
   - Python: `PYTHONPATH=packages/xnft-py/src python3 -m lping_xnft.cli validate registry/<your-id>.xnft.json`
   - Rust: `cd crates/xnft-rs && cargo test`
4. Open a PR — GitHub Actions CI validates every manifest automatically.


## Free-Market Policy (Zero Approval Gate)
There is **no editorial or curator approval gate** on xNFT listings.
- Any schema-valid PR (`kind`, `name`, `description <= 40`, safe `https://` entrypoint, valid base58 `programIds`) qualifies automatically — CI only enforces structural/XSS safety.
- Swig Wallet also lets users load **any arbitrary `https://` URL or `*.xnft.json` manifest** directly without listing first.
- Marketplace trust & ranking are governed by Coral's **permissionless on-chain review system** on mainnet **`xnft5aaToUM4UFETUQfj7NUDUBdvYHTVhNFThEYTm55`**:
  - PDA: `["review", xnft, author]` (`create_review`, 1–5 rating, master token prevents self-reviews by the xNFT owner).

## License
GNU General Public License v3.0 (see [LICENSE](./LICENSE)). Original Coral protocol copyright © 2023 Blue Coral, Inc.
