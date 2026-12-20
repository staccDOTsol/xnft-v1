import test from "node:test";
import assert from "node:assert/strict";
import { validateXnftManifest, isValidPubkey, XNFT_PROGRAM_ID, LP_ZAP_PROGRAM_ID } from "./index.js";

test("validates exact Coral xnft-quickstart manifest strictly", () => {
  const res = validateXnftManifest({
    name: "xNFT Quickstart",
    version: "0.0.1",
    storage: "arweave",
    description: "React Native Example",
    website: "https://wao.gg",
    kind: "app",
    tag: "defi",
    icon: { md: "./assets/icon.png" },
    contact: "team@wao.gg",
    entrypoints: { default: { web: "./web-build/index.html" } },
    programIds: [XNFT_PROGRAM_ID, LP_ZAP_PROGRAM_ID],
  });
  assert.equal(res.ok, true);
  assert.equal(res.coralStrictOk, true);
  assert.equal(res.errors.length, 0);
});

test("rejects bad pubkey, javascript entrypoint, and oversized description", () => {
  const res = validateXnftManifest({
    name: "Bad",
    version: "not-semver",
    storage: "https",
    description: "x".repeat(45),
    website: "https://example.com",
    kind: "app",
    icon: { md: "./i.png" },
    contact: "a@b.com",
    entrypoints: { default: { web: "javascript:alert(1)" } },
    programIds: ["not-a-pubkey"],
  });
  assert.equal(res.ok, false);
  assert.ok(res.errors.length >= 4);
  assert.equal(isValidPubkey(XNFT_PROGRAM_ID), true);
  assert.equal(isValidPubkey("nope"), false);
});
