"use strict";
// CH76: qualified combined successor — CH73 package gate/keyboard on the CH69+CH74 corrected runtime.
// Base: #363 CH73 0083e09ecdfc7b814cdbf8e7ca2107d84df38b62. Corrected runtime delta: #355 a0131f98 -> #361 03047819.
// Copies the rebuilt CH73 layer from dist/ChamberV849 (built from production src at this head), verifies every changed
// runtime blob in the output, keeps all 26 modes + all-off default + CH73 keyboard overlay, and writes isolated
// dist/ChamberV850 + CH76-MANIFEST.json. Production src/, index.html, assets and every earlier package receipt are not
// modified by this script. Usage: node tools/qa/ch76/build.js [--force]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.join(__dirname, "..", "..", ".."), SRC = __dirname;
const PINS = {
  baseCh73: "0083e09ecdfc7b814cdbf8e7ca2107d84df38b62",
  baseCh71: "8a1966860a54d6123f6b14f7053307e36a4493be",
  baseCh68: "37e070bf14bc53ca61661eef3a16fde43b0700d5",
  ch70: "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3",
  ch67: "54a32f6c80e8f57573a4ba5810e571878ca22ff5"
};
const DELTA = {
  from: "a0131f98988112475cf1d1e230192e51ea3d0f32", fromPr: 355,
  to: "030478197cabe01faf363b2053718758cb69acda", toPr: 361,
  note: "Full CH69 + CH74 simulation/QA delta imported: deterministic rPower, keyed RNG selection (4-draw advance), lawful career driver, non-pinned Ledger zoom override."
};
// Every changed production source blob in the CH69+CH74 delta (LF-normalized SHA-256 and bytes).
const CORRECTED_SOURCES = {
  "src/alliance.js": { sha256: "a4944fb791c63e7626deb06673bcf457d4b617f9e0375a029f06bc68e4e6c554", bytes: 25789 },
  "src/art.js": { sha256: "6fd8f667bfd7cda12f0ef5541eb99e12dbdc5d43f074e39d2338c8fe6002a842", bytes: 15610 },
  "src/courts.js": { sha256: "28410e8a9f55b3addbb78ecd4e19bde46f7c19d98cf4be232389750da593836e", bytes: 21805 },
  "src/econ.js": { sha256: "bc992406e2949898b3d2192a532691c4bb2c15450262e130ad914c318e078f38", bytes: 13632 },
  "src/economy.js": { sha256: "08c98ee7d649fca9cb5032fd5ba025e85a3a8509e6167135f805ad43e369a457", bytes: 8638 },
  "src/energy.js": { sha256: "1b736bfee5e456753aaa3940b858f3440f1d164fbfaaae5b5c97a9068e61814d", bytes: 36964 },
  "src/exec.js": { sha256: "c36da1fa51c5b8e98fa3cb349cc88e342ceb853f5ef48524f15fb05c6b16d7ed", bytes: 52854 },
  "src/justice.js": { sha256: "d2c6f4d44a6e7a9f275382d8438a7f3e403d01f31770a185bae45a22caf6098a", bytes: 24691 },
  "src/lg-floor.css": { sha256: "8aa3f7bb109e896096ac0418a01aff1133cbd749d1e6576ef797bd8fb9e53db3", bytes: 25858 },
  "src/office.js": { sha256: "279744e213fbec04cc58bb30740f81ee29bb9d61041a884665536d20c7a6d418", bytes: 103802 },
  "src/policy.js": { sha256: "7322cfb1e3fbe53a9c00876f7548f0006b4b29aad4035ae66e6399e1e8d449f5", bytes: 29304 },
  "src/politics.js": { sha256: "44cd7a592d927e3c2edb8fc001a87fd8a46e1d55a0f6b41bbbde4d0231a1ef87", bytes: 9203 },
  "src/sim.js": { sha256: "c046dd87ebbddbd621a957c682e8cd87063631ba7e86dc020b7103478694d4d7", bytes: 26876 },
  "src/stories.js": { sha256: "394c2c94869be35cb7170cdd0706fd51bd8ed53af0b2784164a7ff292dc06e19", bytes: 91565 },
  "src/story.js": { sha256: "7db88a0194fe56991b17375aa9646f914b69eb5e05723922b6576b248011aaa4", bytes: 22361 },
  "src/util.js": { sha256: "c200f5bdc9ba74fccfe165401807f8d883ae9562abc8f379ab5b15692d59f576", bytes: 7391 }
};
const V849 = path.join(ROOT, "dist", "ChamberV849");
const DEST = path.join(ROOT, "dist", "ChamberV850");
const GAME = path.join(DEST, "Game");
const fail = m => { console.error("CH76 build rejected: " + m); process.exit(1); };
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

for (const [k, p] of Object.entries(PINS)) if (!gitTry(["cat-file", "-e", p + "^{commit}"])) fail("missing pinned commit " + k + " " + p + " (run node tools/qa/ch76/pin-preflight.js --fetch)");
if (!gitTry(["merge-base", "--is-ancestor", PINS.baseCh73, "HEAD"])) fail("base CH73 is not an ancestor of HEAD");
if (!gitTry(["merge-base", "--is-ancestor", PINS.baseCh71, "HEAD"])) fail("base CH71 is not an ancestor of HEAD");
// Historical CH73/CH71/CH70/CH67 pins must still match their commits; CH76 never rewrites an earlier layer.
for (const [pin, rel, label] of [
  [PINS.baseCh73, "tools/qa/ch73/build.js", "CH73 build source"],
  [PINS.baseCh73, "tools/qa/ch73/package.py", "CH73 package source"],
  [PINS.baseCh73, "tools/qa/ch73/LAUNCH.html", "CH73 launcher"],
  [PINS.baseCh73, "tools/qa/ch73/PACKAGE-README.txt", "CH73 package readme"],
  [PINS.baseCh73, "tools/qa/ch73/chamber-ch73.js", "CH73 keyboard JS"],
  [PINS.baseCh73, "tools/qa/ch73/chamber-ch73.css", "CH73 keyboard CSS"],
  [PINS.baseCh73, "docs/ch73/manifest.json", "CH73 manifest"],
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
if (!fs.existsSync(path.join(V849, "Game", "index.html"))) fail("Build the CH73 layer first (CH65 -> CH68 -> CH71 -> CH73, then node tools/qa/ch76/build.js --force)");
if (!fs.existsSync(path.join(V849, "CH73-MANIFEST.json"))) fail("CH73 manifest missing in dist/ChamberV849");
if (fs.existsSync(DEST) && !process.argv.includes("--force")) fail("Move the previous dist/ChamberV850 aside first (or use --force)");

fs.rmSync(DEST, { recursive: true, force: true });
fs.cpSync(V849, DEST, { recursive: true });
const ch73ManLocal = JSON.parse(fs.readFileSync(path.join(DEST, "CH73-MANIFEST.json"), "utf8"));
const pinnedCh73Man = JSON.parse(gitOut(["show", PINS.baseCh73 + ":docs/ch73/manifest.json"]).toString("utf8"));
if (JSON.stringify(ch73ManLocal) !== JSON.stringify(pinnedCh73Man)) fail("CH73 manifest differs from pin");
if (ch73ManLocal.schema !== "federalis-ch73-package-gate-keyboard/1" || ch73ManLocal.modes.length !== 26) fail("CH73 manifest schema/mode count changed");
if (ch73ManLocal.modes.find(m => m.id === "default").query !== "Game/index.html") fail("CH73 default mode is not all overlaid switches off");

// Genuinely incorporate the corrected runtime: overlay every changed production source blob into Game/src/ after
// the frozen historical layers are copied. The pinned CH73/CH71/CH70/CH68/CH67 files remain untouched.
for (const rel of Object.keys(CORRECTED_SOURCES)) {
  const prod = lf(fs.readFileSync(path.join(ROOT, rel)));
  fs.writeFileSync(path.join(GAME, rel), prod);
}
// Verify every changed runtime blob in the built output against production source and the CH69+CH74 donor hashes.
const correctedRuntime = {};
for (const [rel, exp] of Object.entries(CORRECTED_SOURCES)) {
  const prodPath = path.join(ROOT, rel), outPath = path.join(GAME, rel);
  if (!fs.existsSync(prodPath)) fail("production source missing: " + rel);
  if (!fs.existsSync(outPath)) fail("output runtime blob missing: Game/" + rel);
  const prod = lf(fs.readFileSync(prodPath)), out = lf(fs.readFileSync(outPath));
  const prodSha = sha(prod), outSha = sha(out);
  if (prodSha !== exp.sha256 || prod.length !== exp.bytes) fail("production source differs from CH69/CH74 delta for " + rel + " (sha " + prodSha + ", bytes " + prod.length + ")");
  if (outSha !== exp.sha256 || out.length !== exp.bytes) fail("output Game/" + rel + " is stale or differs from corrected runtime (sha " + outSha + ", bytes " + out.length + ")");
  correctedRuntime[rel] = { sha256: outSha, bytes: out.length, matchesProduction: true, matchesDelta: true };
}
// CH76 must not silently re-package stale CH66 runtime markers.
{
  const util = lf(fs.readFileSync(path.join(GAME, "src", "util.js"))).toString("utf8");
  for (const marker of ["function rPower(", "function rPickTop(", "function rShuffle(", "for (let i = 0; i < 4; i++) rnd();"]) if (!util.includes(marker)) fail("corrected runtime marker missing in Game/src/util.js: " + marker);
  const sim = lf(fs.readFileSync(path.join(GAME, "src", "sim.js"))).toString("utf8");
  if (!sim.includes('G.run=G.off>=0?"seat":"none"')) fail("CH66 election lifecycle mechanics missing from Game/src/sim.js");
  const floor = lf(fs.readFileSync(path.join(GAME, "src", "lg-floor.css"))).toString("utf8");
  if (!floor.includes("@media (max-width:760px) and (max-height:500px)")) fail("CH74 non-pinned Ledger zoom override missing from Game/src/lg-floor.css");
}

const ch76Inherited = {
  schema: "federalis-ch76-inherited-ch73/1", pin: PINS.baseCh73, pr: 363,
  branch: "freebuff/ch73-package-gate-keyboard-1219",
  role: "CH73 package-only Chamber keyboard navigation and package gate, inherited unchanged",
  ch73ManifestSchema: ch73ManLocal.schema, modes: ch73ManLocal.modes.length,
  inheritedManifestSha256: shaText(path.join(DEST, "CH73-MANIFEST.json"))
};
fs.writeFileSync(path.join(DEST, "CH76-INHERITED.json"), JSON.stringify(ch76Inherited, null, 2) + "\n");

const modes = ch73ManLocal.modes;
const launch = fs.readFileSync(path.join(SRC, "LAUNCH.html"), "utf8").replace(/\r\n/g, "\n");
fs.writeFileSync(path.join(DEST, "LAUNCH.html"), launch);
const startPath = path.join(DEST, "START HERE.html");
if (fs.existsSync(startPath)) {
  let start = fs.readFileSync(startPath, "utf8").replace(/\r\n/g, "\n");
  if (!start.includes('aria-label="CH76 qualified combined successor"')) {
    const note = '<section class="lock" aria-label="CH76 qualified combined successor"><small>INTERNAL COMPARISON — NOT AN APPROVED RELEASE</small><p>CH76 combines the verified CH73 package, all 26 modes, all-off default and package-only Chamber keyboard navigation with the full CH69+CH74 corrected runtime (deterministic power, keyed RNG selection, lawful career driver and non-pinned Ledger zoom override). See <code>CH76-MANIFEST.json</code>.</p></section>';
    start = start.includes("</main>") ? start.replace("</main>", note + "</main>") : start.replace("</body>", note + "</body>");
    fs.writeFileSync(startPath, start);
  }
}
fs.writeFileSync(path.join(DEST, "INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt"),
  "INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE\nBranch: freebuff/ch76-qualified-combined-1219\nBase: #363 CH73 " + PINS.baseCh73 + "\nRuntime delta: #355 " + DELTA.from + " -> #361 " + DELTA.to + "\nAdds the full CH69+CH74 corrected runtime (deterministic rPower, keyed RNG selection, lawful career driver, non-pinned Ledger zoom override) on top of CH73's 26 modes, all-off default, pinned CH70/CH68/CH67 layers and package-only Chamber keyboard navigation. Open LAUNCH.html or Game/index.html. See CH76-MANIFEST.json.\n");

let idx = fs.readFileSync(path.join(GAME, "index.html"), "utf8").replace(/\r\n/g, "\n");
const rules = [
  ["Default mode is all overlays off", modes.find(m => m.id === "default").query === "Game/index.html"],
  ["26 CH71/CH73 modes preserved", modes.length === 26 && modes.filter(m => ["chamber-a", "chamber-b", "history-a", "history-b", "provisional-full"].includes(m.id)).length === 5],
  ["CH73 layer inherited and unchanged", ch73ManLocal.schema === "federalis-ch73-package-gate-keyboard/1" && JSON.stringify(ch73ManLocal) === JSON.stringify(pinnedCh73Man)],
  ["CH73 keyboard overlay files present and pinned", ["src/chamber-ch73.js", "src/chamber-ch73.css"].every(f => fs.existsSync(path.join(GAME, f))) && shaText(path.join(GAME, "src/chamber-ch73.js")) === "5b135431fc85a89ca872baef49e8a53dca7f381e42ecd258938c811730b6b661" && shaText(path.join(GAME, "src/chamber-ch73.css")) === "c06b635f3ccee4e5fb40b87f38004eab3247e0278d66a98fade80447bedf4eb6"],
  ["CH70 overlay present and unchanged", ["src/chamber-ch67.js", "src/chamber-ch67.css", "src/chamber-ch70.js", "src/chamber-ch70.css"].every(f => fs.existsSync(path.join(GAME, f))) && shaText(path.join(GAME, "src/chamber-ch70.js")) === "41d36b46c1783d5389d670cd5b6bf52e1378ac5b720578f468273c533994bc30" && shaText(path.join(GAME, "src/chamber-ch70.css")) === "e841d2cd7538b4dfc8b38487b89d0cf3a04ae99649ab53ea3b9d18600efe2e66"],
  ["CH73 keyboard loads after CH70 and before CH61-R1/CH65-R1", idx.indexOf("src/chamber-ch70.js") < idx.indexOf("src/chamber-ch73.js") && idx.indexOf("src/chamber-ch73.js") < idx.indexOf("src/ch61-r1.js") && idx.indexOf("src/ch61-r1.js") < idx.indexOf("src/ch65-r1.js")],
  ["CH73 keyboard CSS loads after CH70 CSS", idx.indexOf("src/chamber-ch70.css") < idx.indexOf("src/chamber-ch73.css") && idx.indexOf("src/chamber-ch73.css") < idx.indexOf("src/ch65-r1.css")],
  ["CH66 elect() mechanics present in candidate", fs.readFileSync(path.join(GAME, "src", "sim.js"), "utf8").includes('G.run=G.off>=0?"seat":"none"')],
  ["CH67 pinned overlay unchanged", (() => { for (const n of ["chamber-ch67.css", "chamber-ch67.js"]) { const local = lf(fs.readFileSync(path.join(GAME, "src", n))), pin = lf(gitOut(["show", PINS.ch67 + ":tools/qa/comparison-v8_4_5/" + n])); if (sha(local) !== sha(pin)) return false; } return true; })()],
  ["All 16 changed CH69/CH74 runtime blobs match production and donor hashes", Object.values(correctedRuntime).length === 16 && Object.values(correctedRuntime).every(x => x.matchesProduction && x.matchesDelta)],
  ["CH76 build is package-only and does not write production source", !/writeFileSync\(path\.join\(ROOT, "src"/.test(fs.readFileSync(path.join(SRC, "build.js"), "utf8"))],
  ["no nested ZIP in candidate", (function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).every(e => e.isDirectory() ? walk(path.join(d, e.name)) : !/\.zip$/i.test(e.name)); })(DEST)]
];
for (const [label, ok] of rules) if (!ok) fail("compatibility rule failed: " + label);

const manifest = {
  schema: "federalis-ch76-qualified-combined/1",
  name: "Federalis CH76 Qualified Combined Candidate (internal)",
  label: "INTERNAL COMPARISON — NOT AN APPROVED RELEASE",
  branch: "freebuff/ch76-qualified-combined-1219",
  base: { commit: PINS.baseCh73, pr: 363, role: "CH73 package gate and Chamber keyboard" },
  pinned: {
    ch73: { commit: PINS.baseCh73, pr: 363 }, ch71: { commit: PINS.baseCh71, pr: 360 }, ch70: { commit: PINS.ch70, pr: 358 },
    ch68: { commit: PINS.baseCh68, pr: 357 }, ch67: { commit: PINS.ch67, pr: 354 }
  },
  correctedRuntime: {
    delta: DELTA,
    note: "Every changed runtime source blob was overlaid from production src/ into Game/src/ after the frozen CH73 layer and verified byte-for-byte (LF-normalized SHA-256 and bytes) against both production and the CH69+CH74 donor delta.",
    files: correctedRuntime
  },
  ch73Layer: { inherited: ch76Inherited, loadOrder: "CH73 keyboard after CH70 CSS/JS, before CH61-R1/CH65-R1; unchanged", isolation: "dist/ChamberV849 (CH73); CH76 isolation dist/ChamberV850" },
  modes,
  launcher: { file: "LAUNCH.html", sha256: shaText(path.join(DEST, "LAUNCH.html")), modes: modes.length },
  files: {
    "index.html": shaText(path.join(GAME, "index.html")), "LAUNCH.html": shaText(path.join(DEST, "LAUNCH.html")),
    "CH73-MANIFEST.json": shaText(path.join(DEST, "CH73-MANIFEST.json")), "CH76-INHERITED.json": shaText(path.join(DEST, "CH76-INHERITED.json")),
    "src/chamber-ch73.css": shaText(path.join(GAME, "src", "chamber-ch73.css")), "src/chamber-ch73.js": shaText(path.join(GAME, "src", "chamber-ch73.js")),
    "src/chamber-ch70.css": shaText(path.join(GAME, "src", "chamber-ch70.css")), "src/chamber-ch70.js": shaText(path.join(GAME, "src", "chamber-ch70.js"))
  },
  compatibility: rules.map(([rule, ok]) => ({ rule, result: ok ? "compatible" : "failed" })),
  provenanceMethod: "Starts from the verified rebuilt CH73 layer (dist/ChamberV849), verifies pinned CH73/CH71/CH70/CH67 sources against their commits, verifies all 16 CH69+CH74 runtime source blobs in the output against production and donor hashes, keeps all 26 modes/all-off default/keyboard overlay, writes CH76-MANIFEST.json and isolates output in dist/ChamberV850."
};
fs.writeFileSync(path.join(DEST, "CH76-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ built: DEST, manifest: "CH76-MANIFEST.json", modes: modes.length, indexSha256: manifest.files["index.html"], correctedRuntime: Object.keys(correctedRuntime).length, outputRuntimeDigest: sha(JSON.stringify(correctedRuntime)) }, null, 2));
