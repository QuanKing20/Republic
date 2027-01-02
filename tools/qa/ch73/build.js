"use strict";
// CH73: package gate and Chamber keyboard overlay (internal comparison candidate).
// Base: #360 CH71 8a1966860a54d6123f6b14f7053307e36a4493be.
// Preserves the CH71 26 modes and all-off default, keeps the pinned CH70/CH68/CH67 layers byte-for-byte, and adds one
// package-only keyboard overlay after CH70 and before CH61-R1/CH65-R1. Output is isolated at dist/ChamberV849.
// Production src/, index.html, assets and every earlier package/receipt are untouched.
// Usage: node tools/qa/ch73/build.js [--force]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.join(__dirname, "..", "..", "..");
const SRC = __dirname;
const PINS = {
  baseCh71: "8a1966860a54d6123f6b14f7053307e36a4493be",
  baseCh68: "37e070bf14bc53ca61661eef3a16fde43b0700d5",
  ch70: "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3",
  ch67: "54a32f6c80e8f57573a4ba5810e571878ca22ff5"
};
const V848 = path.join(ROOT, "dist", "ChamberV848");
const DEST = path.join(ROOT, "dist", "ChamberV849");
const GAME = path.join(DEST, "Game");
const fail = m => { console.error("CH73 build rejected: " + m); process.exit(1); };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const lf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
const shaText = p => sha(lf(fs.readFileSync(p)));
const count = (s, t) => s.split(t).length - 1;
const gitEnv = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
function gitOut(args) { return cp.execFileSync("git", args, { cwd: ROOT, env: gitEnv, maxBuffer: 64 * 1024 * 1024, timeout: 30000 }); }
function gitTry(args) { try { return gitOut(args); } catch (e) { return null; } }
function patchOnce(text, anchor, insert, label) {
  const n = count(text, anchor);
  if (n !== 1) fail(`patch ${label}: expected 1 match, found ${n}`);
  return text.replace(anchor, () => insert);
}

for (const [k, p] of Object.entries(PINS)) if (!gitTry(["cat-file", "-e", p + "^{commit}"])) fail("missing pinned commit " + k + " " + p + " (run node tools/qa/ch73/pin-preflight.js --fetch)");
if (!gitTry(["merge-base", "--is-ancestor", PINS.baseCh71, "HEAD"])) fail("base CH71 is not an ancestor of HEAD");
// Pinned CH71 sources and CH70 overlay must still match their pins; CH73 never rewrites an earlier layer.
for (const [pin, rel, label] of [
  [PINS.baseCh71, "tools/qa/ch71/build.js", "CH71 build source"],
  [PINS.baseCh71, "tools/qa/ch71/package.py", "CH71 package source"],
  [PINS.baseCh71, "tools/qa/ch71/LAUNCH.html", "CH71 launcher"],
  [PINS.baseCh71, "tools/qa/ch71/PACKAGE-README.txt", "CH71 package readme"],
  [PINS.ch70, "tools/qa/comparison-v8_4_6/chamber-ch70.css", "CH70 CSS"],
  [PINS.ch70, "tools/qa/comparison-v8_4_6/chamber-ch70.js", "CH70 JS"],
  [PINS.ch67, "tools/qa/comparison-v8_4_5/chamber-ch67.css", "CH67 CSS"],
  [PINS.ch67, "tools/qa/comparison-v8_4_5/chamber-ch67.js", "CH67 JS"]
]) {
  const pinnedBlob = lf(gitOut(["show", pin + ":" + rel])), local = lf(fs.readFileSync(path.join(ROOT, rel)));
  if (sha(pinnedBlob) !== sha(local)) fail(label + " differs from pin: " + rel);
}
if (!fs.existsSync(path.join(V848, "Game", "index.html"))) fail("Build the CH71 layer first (CH65 layers then node tools/qa/ch68/build.js --force && node tools/qa/ch71/build.js --force)");
if (!fs.existsSync(path.join(V848, "CH71-MANIFEST.json"))) fail("CH71 manifest missing in dist/ChamberV848");
if (fs.existsSync(DEST) && !process.argv.includes("--force")) fail("Move the previous dist/ChamberV849 aside first (or use --force)");

fs.rmSync(DEST, { recursive: true, force: true });
fs.cpSync(V848, DEST, { recursive: true });
fs.copyFileSync(path.join(DEST, "CH71-MANIFEST.json"), path.join(DEST, "CH71-INHERITED.json"));
const ch71Man = JSON.parse(fs.readFileSync(path.join(DEST, "CH71-INHERITED.json"), "utf8"));
const pinnedMan = JSON.parse(gitOut(["show", PINS.baseCh71 + ":docs/ch71/manifest.json"]).toString("utf8"));
if (JSON.stringify(JSON.parse(fs.readFileSync(path.join(DEST, "CH71-INHERITED.json"), "utf8"))) !== JSON.stringify(pinnedMan)) fail("CH71 manifest differs from pin");

const overlayFiles = {};
for (const n of ["chamber-ch73.css", "chamber-ch73.js"]) {
  const local = lf(fs.readFileSync(path.join(SRC, n)));
  fs.writeFileSync(path.join(GAME, "src", n), local);
  overlayFiles["src/" + n] = { sha256: sha(local), bytes: local.length };
}
const ch73Inherited = {
  schema: "federalis-ch73-keyboard-overlay/1", pin: PINS.baseCh71, pr: 360,
  role: "package-only Chamber keyboard navigation: roving seat tab stop, arrow/Home/End seat focus, original Enter/Space and click actions kept; no production or pinned-layer change",
  overlay: overlayFiles, switches: "none (always present in this candidate); CH70 switches and all 26 modes unchanged",
  default: "all overlay switches off"
};
fs.writeFileSync(path.join(DEST, "CH73-INHERITED.json"), JSON.stringify(ch73Inherited, null, 2) + "\n");

// Compose index.html: CH73 loads after CH70 and before CH61-R1/CH65-R1.
let idx = fs.readFileSync(path.join(GAME, "index.html"), "utf8").replace(/\r\n/g, "\n");
idx = patchOnce(idx, '<link rel="stylesheet" href="src/chamber-ch70.css">', '<link rel="stylesheet" href="src/chamber-ch70.css">\n<link rel="stylesheet" href="src/chamber-ch73.css">', "CH73 css anchor");
idx = patchOnce(idx, '<script src="src/chamber-ch70.js"></script>', '<script src="src/chamber-ch70.js"></script>\n<script src="src/chamber-ch73.js"></script>', "CH73 js anchor");
fs.writeFileSync(path.join(GAME, "index.html"), idx);

const modes = ch71Man.modes;
const launch = fs.readFileSync(path.join(SRC, "LAUNCH.html"), "utf8").replace(/\r\n/g, "\n");
fs.writeFileSync(path.join(DEST, "LAUNCH.html"), launch);
const startPath = path.join(DEST, "START HERE.html");
if (fs.existsSync(startPath)) {
  let start = fs.readFileSync(startPath, "utf8");
  if (!start.includes('aria-label="CH73 package gate and Chamber keyboard"')) {
    const note = '<section class="lock" aria-label="CH73 package gate and Chamber keyboard"><small>INTERNAL COMPARISON — NOT AN APPROVED RELEASE</small><p>CH73 adds package-only Chamber keyboard navigation over the CH71 combined candidate. All 26 modes and the all-off default remain; the pinned CH71/CH70/CH68/CH67 layers are unchanged. See <code>CH73-MANIFEST.json</code>.</p></section>';
    start = start.includes("</main>") ? start.replace("</main>", note + "</main>") : start.replace("</body>", note + "</body>");
    fs.writeFileSync(startPath, start);
  }
}
fs.writeFileSync(path.join(DEST, "INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt"),
  "INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE\nBranch: freebuff/ch73-package-gate-keyboard-1219\nBase: #360 CH71 " + PINS.baseCh71 + "\nPreserves CH71's 26 modes, all-off default, pinned CH70/CH68/CH67 layers and production source. Adds package-only Chamber keyboard navigation (roving seat focus, arrows, Enter/Space and click actions kept). Open LAUNCH.html or Game/index.html. See CH73-MANIFEST.json.\n");

const rules = [
  ["Default mode is all overlays off", modes.find(m => m.id === "default").query === "Game/index.html"],
  ["26 CH71 modes preserved", modes.length === 26 && modes.filter(m => ["chamber-a", "chamber-b", "history-a", "history-b", "provisional-full"].includes(m.id)).length === 5],
  ["CH71 layer inherited and unchanged", ch71Man.schema === "federalis-ch71-combined-ch70/1" && JSON.stringify(ch71Man) === JSON.stringify(pinnedMan)],
  ["CH70 overlay present and unchanged", ["src/chamber-ch67.js", "src/chamber-ch67.css", "src/chamber-ch70.js", "src/chamber-ch70.css", "src/chamber-ch73.js", "src/chamber-ch73.css"].every(f => fs.existsSync(path.join(GAME, f))) && shaText(path.join(GAME, "src/chamber-ch70.js")) === "41d36b46c1783d5389d670cd5b6bf52e1378ac5b720578f468273c533994bc30" && shaText(path.join(GAME, "src/chamber-ch70.css")) === "e841d2cd7538b4dfc8b38487b89d0cf3a04ae99649ab53ea3b9d18600efe2e66"],
  ["CH73 loads after CH70 and before CH61-R1/CH65-R1", idx.indexOf("src/chamber-ch70.js") < idx.indexOf("src/chamber-ch73.js") && idx.indexOf("src/chamber-ch73.js") < idx.indexOf("src/ch61-r1.js") && idx.indexOf("src/ch61-r1.js") < idx.indexOf("src/ch65-r1.js")],
  ["CH73 CSS loads after CH70 CSS", idx.indexOf("src/chamber-ch70.css") < idx.indexOf("src/chamber-ch73.css") && idx.indexOf("src/chamber-ch73.css") < idx.indexOf("src/ch65-r1.css")],
  ["CH66 elect() mechanics present in candidate", fs.readFileSync(path.join(GAME, "src", "sim.js"), "utf8").includes('G.run=G.off>=0?"seat":"none"')],
  ["CH67 pinned overlay unchanged", (() => { for (const n of ["chamber-ch67.css", "chamber-ch67.js"]) { const local = lf(fs.readFileSync(path.join(GAME, "src", n))), pin = lf(gitOut(["show", PINS.ch67 + ":tools/qa/comparison-v8_4_5/" + n])); if (sha(local) !== sha(pin)) return false; } return true; })()],
  ["CH73 overlay is package-only and does not write production source", !/writeFileSync\(path\.join\(ROOT, "src"/.test(fs.readFileSync(path.join(SRC, "build.js"), "utf8"))],
  ["no nested ZIP in candidate", (function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).every(e => e.isDirectory() ? walk(path.join(d, e.name)) : !/\.zip$/i.test(e.name)); })(DEST)]
];
for (const [label, ok] of rules) if (!ok) fail("compatibility rule failed: " + label);

const manifest = {
  schema: "federalis-ch73-package-gate-keyboard/1",
  name: "Federalis CH73 Package Gate and Chamber Keyboard Candidate (internal)",
  label: "INTERNAL COMPARISON — NOT AN APPROVED RELEASE",
  branch: "freebuff/ch73-package-gate-keyboard-1219",
  base: { commit: PINS.baseCh71, pr: 360, role: "CH71 combined CH70 successor" },
  pinned: {
    ch71: { commit: PINS.baseCh71, pr: 360 }, ch70: { commit: PINS.ch70, pr: 358 }, ch68: { commit: PINS.baseCh68, pr: 357 }, ch67: { commit: PINS.ch67, pr: 354 }
  },
  ch73Layer: { inherited: ch73Inherited, loadOrder: "after CH70 CSS/JS, before CH61-R1/CH65-R1", isolation: "dist/ChamberV849" },
  modes,
  launcher: { file: "LAUNCH.html", sha256: shaText(path.join(DEST, "LAUNCH.html")), modes: modes.length },
  files: { "index.html": shaText(path.join(GAME, "index.html")), "LAUNCH.html": shaText(path.join(DEST, "LAUNCH.html")), ...overlayFiles, "src/chamber-ch70.css": shaText(path.join(GAME, "src", "chamber-ch70.css")), "src/chamber-ch70.js": shaText(path.join(GAME, "src", "chamber-ch70.js")), "CH71-INHERITED.json": shaText(path.join(DEST, "CH71-INHERITED.json")), "CH73-INHERITED.json": shaText(path.join(DEST, "CH73-INHERITED.json")) },
  compatibility: rules.map(([rule, ok]) => ({ rule, result: ok ? "compatible" : "failed" })),
  provenanceMethod: "Reuses the verified CH71 candidate (V848), verifies pinned CH71/CH70/CH67 source bytes against their commits, adds CH73 keyboard overlay after CH70 and before CH61-R1/CH65-R1, preserves all 26 modes and all-off default, and writes CH73-MANIFEST.json."
};
fs.writeFileSync(path.join(DEST, "CH73-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ built: DEST, manifest: "CH73-MANIFEST.json", modes: modes.length, indexSha256: manifest.files["index.html"], overlayFiles: Object.keys(overlayFiles).length }, null, 2));
