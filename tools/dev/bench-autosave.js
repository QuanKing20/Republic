#!/usr/bin/env node
"use strict";
// Autosave benchmark on a real long-career save text: where the packing time goes, and what a different match-chain
// limit would cost in time and in save size. The packed format does not change, so a loader reads every variant.
//   node tools/dev/bench-autosave.js [--save=qa-report/runtime/long-career-save.json] [--reps=5]
//        [--chains=12,8,6,4] [--out=qa-report/runtime]
// The save text can be produced with tools/dev/profile-gameplay.js, which writes the quarter's own saveText().
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
const REPS = +(opt.reps || 5), CHAINS = String(opt.chains || "12,8,6,4").split(",").map(Number);
const saveFile = path.resolve(ROOT, opt.save || "qa-report/runtime/long-career-save.json");
if (!fs.existsSync(saveFile)) { console.error("No save text at " + path.relative(ROOT, saveFile) + " (run tools/dev/profile-gameplay.js first)."); process.exit(2); }
const TEXT = fs.readFileSync(saveFile, "utf8");
const sha = s => createHash("sha256").update(s).digest("hex");
const PACK = path.join(ROOT, "src", "pack.js"), ORIGINAL = fs.readFileSync(PACK, "utf8"), DIGEST = sha(ORIGINAL);
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.floor(s.length / 2)].toFixed(1) : null; };

function measure(chain) {
  if (chain) {
    const text = ORIGINAL.replace(/const PK_PREFIX = "RPP1:", PK_MIN = 4, PK_MAX = 258, PK_WINDOW = 65535, PK_CHAIN = \d+/, `const PK_PREFIX = "RPP1:", PK_MIN = 4, PK_MAX = 258, PK_WINDOW = 65535, PK_CHAIN = ${chain}`);
    if (text === ORIGINAL) throw Error("the chain limit is not where this bench expects it");
    fs.writeFileSync(PACK, text);
  }
  try {
    const { load } = require("../../tests/harness");
    const g = load();
    g.ctx.__save = TEXT;
    const time = code => { const t = process.hrtime.bigint(); const v = g.run(code); return [+(Number(process.hrtime.bigint() - t) / 1e6).toFixed(1), v]; };
    const rows = { utf8: [], lz: [], pack15: [], pack: [], unpack: [] };
    const [utf8Ms] = time("var __b=pkUtf8(__save)");
    const [lzMs] = time("var __z=pkLz(__b)");
    const [pack15Ms] = time("var __t=pk15(__z)");
    let packed, roundOk = false;
    for (let i = 0; i < REPS; i++) {
      const [p, out] = time("packText(__save)"); rows.pack.push(p); packed = out;
      g.ctx.__p = packed;
      const [u, back] = time("unpackText(__p)"); rows.unpack.push(u);
      roundOk = roundOk || back === TEXT;
    }
    if (!roundOk) throw Error("the packed text did not round-trip");
    return { chain: chain || 12, utf8Ms, lzMs, pack15Ms, packMs: median(rows.pack), unpackMs: median(rows.unpack), packedChars: packed.length, ratio: +(TEXT.length / packed.length).toFixed(2) };
  } finally {
    if (sha(fs.readFileSync(PACK, "utf8")) !== DIGEST) fs.writeFileSync(PACK, ORIGINAL);
    if (sha(fs.readFileSync(PACK, "utf8")) !== DIGEST) throw Error("src/pack.js was not restored");
  }
}
const rows = CHAINS.map(c => measure(c === 12 ? 0 : c));
const summary = {
  generatedAt: new Date().toISOString(), node: process.version, saveFile: path.relative(ROOT, saveFile), saveMB: +(TEXT.length / 1048576).toFixed(2), reps: REPS,
  rows, kept: 12,
  limits: ["One saved quarter on this machine; a smaller save packs proportionally faster.",
    "pkUtf8 takes the legacy path in the test harness because TextEncoder is a browser global; the browser path is faster.",
    "The chain limit is a speed/size trade only: the packed format and every existing save are unchanged."],
};
const out = path.resolve(ROOT, opt.out || "qa-report/runtime");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "autosave.json"), JSON.stringify(summary, null, 1) + "\n");
const md = [
  `# Autosave packing benchmark — ${summary.saveMB} MB save, Node ${summary.node}`, "",
  `Median of ${REPS} runs on one machine. Packed format is unchanged; only the match-chain limit differs.`, "",
  "| Chain | pkUtf8 ms | pkLz ms | pk15 ms | packText ms | unpack ms | Packed KB | Ratio |", "|---|---|---|---|---|---|---|---|",
  ...rows.map(r => `| ${r.chain} | ${r.utf8Ms} | ${r.lzMs} | ${r.pack15Ms} | ${r.packMs} | ${r.unpackMs} | ${Math.round(r.packedChars / 1024)} | ${r.ratio}× |`), "",
  ...summary.limits.map(l => `- ${l}`), "",
].join("\n");
fs.writeFileSync(path.join(out, "autosave.md"), md + "\n");
console.log(md);
