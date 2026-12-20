#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { validateXnftManifest, XNFT_PROGRAM_ID } from "./index.js";

const [, , cmd, target] = process.argv;

if (cmd === "validate") {
  const file = path.resolve(target || "xnft.json");
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const res = validateXnftManifest(raw);
  console.log(JSON.stringify({ file, programId: XNFT_PROGRAM_ID, ...res }, null, 2));
  process.exit(res.ok ? 0 : 1);
}

if (cmd === "init") {
  const out = path.resolve(target || "xnft.json");
  const template = {
    name: "My xNFT",
    version: "1.0.0",
    description: "Built for Swig Wallet & Backpack",
    website: "https://example.com",
    contact: "dev@example.com",
    kind: "app",
    tag: "defi",
    storage: "https",
    icon: { md: "https://example.com/icon.png" },
    entrypoints: { default: { web: "https://example.com" } },
    programIds: ["ETZVHjJsKTN6xdByfuEmaNmxmYDzpp8LmiTzpNqX4AnQ"],
    swig: {
      id: "my-xnft",
      embeddable: true,
      chain: "solana",
      status: "wip",
      solRecurringCapLamports: "100000000",
      sessionDurationLabel: "24h",
    },
  };
  fs.writeFileSync(out, JSON.stringify(template, null, 2) + "\n");
  console.log(`Wrote ${out}`);
  process.exit(0);
}

console.log("Usage: lping-xnft <validate [path]|init [path]>");
process.exit(cmd ? 1 : 0);
