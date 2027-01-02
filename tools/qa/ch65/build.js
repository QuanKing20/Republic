"use strict";
// CH65: consolidated desktop comparison package.
// Base: bcaaafd0f857ba99747239e6de187e2673faaf83 (#349 CH61-R1), which sits on V8.4.2 (#345 CH58 a78f29c4).
// Integrates corrected pinned #350 CH63-R1 1a05550fe7d56157602e775a67295b3f81260a7a (CH59-R2 ccd4c8ee + CH52 overlay ba6473c4).
// Builds everything in dist/ on a COPY; production src/, root index.html, saves, earlier packages and pins are untouched.
// Usage: node tools/qa/ch65/build.js [--force]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.join(__dirname, "..", "..", "..");
const SRC = __dirname;
const PINS = {
  ch61R1: "bcaaafd0f857ba99747239e6de187e2673faaf83",
  ch63: "1a05550fe7d56157602e775a67295b3f81260a7a",
  ch59R2: "ccd4c8eef3855bf22e3cd7134d2acfe2700ee994",
  ch52: "ba6473c41dc57a84904906a55f5de712b47a2c97",
  ch51: "4be6ae7b6ee295b6a850dc3d3d3dc9652393edfa",
  ch58: "a78f29c4c2ed89e3c5971a58f9f09607d7660eee",
  ch57R1: "c2f810becc3d8142402f7413c86572185c69d190",
  ch56: "1c0d01e1789a5eb2562f35c735d6646f57ecf005"
};
const V842 = path.join(ROOT, "dist", "ChamberV842");
const V843 = path.join(ROOT, "dist", "ChamberV843");
const V844 = path.join(ROOT, "dist", "ChamberV844");
const CH61 = path.join(ROOT, "dist", "ChamberV84Consolidated");
const DEST = path.join(ROOT, "dist", "ChamberV845");
const GAME = path.join(DEST, "Game");
const G61 = path.join(CH61, "Game"), G842 = path.join(V842, "Game"), G844 = path.join(V844, "Game");
const PY = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const shaFile = p => sha(fs.readFileSync(p));
const fail = m => { console.error("CH65 build rejected: " + m); process.exit(1); };
const count = (s, t) => s.split(t).length - 1;
const lf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
const shaText = p => sha(lf(fs.readFileSync(p)));
function run(cmd, args, label) {
  try { cp.execFileSync(cmd, args, { cwd: ROOT, stdio: "inherit", maxBuffer: 64 * 1024 * 1024 }); }
  catch (e) { fail("prerequisite failed (" + label + "): " + cmd + " " + args.join(" ")); }
}
function gitOut(args) { return cp.execFileSync("git", args, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }).toString("utf8").trim(); }
function patchIdx(text, anchor, insert, label) {
  if (count(text, anchor) !== 1) fail(`index anchor ${label} count ${count(text, anchor)}`);
  if (anchor === "</head>") return text.replace(anchor, () => insert);
  return text.replace(anchor, () => anchor + insert);
}

// 0) Pinned ancestry / availability (fail closed; never silently mix).
for (const [k, p] of Object.entries(PINS)) {
  try { gitOut(["cat-file", "-e", p + "^{commit}"]); } catch (e) { fail("missing pinned commit " + k + " " + p + " (fetch history first)"); }
}
for (const k of ["ch61R1", "ch63", "ch59R2", "ch58", "ch51"]) {
  try { cp.execFileSync("git", ["merge-base", "--is-ancestor", PINS[k], "HEAD"], { cwd: ROOT, stdio: "ignore" }); }
  catch (e) { fail("pinned commit " + k + " " + PINS[k] + " is not an ancestor of HEAD"); }
}
if (!fs.existsSync(path.join(V842, "Game", "index.html"))) fail("Build V8.4.2 first: node tools/package.js && python tools/qa/comparison-v8_4/build.py && python tools/qa/comparison-v8_4_1/build.py && python tools/qa/comparison-v8_4_2/build.py");
if (fs.existsSync(DEST) && !process.argv.includes("--force")) fail("Move the previous dist/ChamberV845 aside first (or use --force)");
for (const p of [V843, V844, DEST]) fs.rmSync(p, { recursive: true, force: true });

// 1) Build frozen upstream layers on copies.
run(PY, ["tools/qa/comparison-v8_4_3/build.py"], "CH59-R2 V8.4.3 layer");
run(PY, ["tools/qa/comparison-v8_4_4/build.py"], "CH52+CH63 V8.4.4 layer");
run("node", ["tools/qa/ch61/build.js", "--force"], "CH61-R1 consolidated layer");
for (const p of [V843, V844, CH61]) if (!fs.existsSync(path.join(p, "Game", "index.html"))) fail("prerequisite build missing: " + p);

// 2) Start from V8.4.4 (CH59-R2 + CH52 + CH63) and layer CH61-R1 files explicitly.
fs.cpSync(V844, DEST, { recursive: true });
fs.copyFileSync(path.join(DEST, "CH63.json"), path.join(DEST, "CH63-INHERITED.json"));
const ch61Man = JSON.parse(fs.readFileSync(path.join(CH61, "CH61-MANIFEST.json"), "utf8"));
const manifest = {
  schema: "federalis-ch65-consolidated-desktop/1",
  name: "Federalis Consolidated Desktop Comparison (internal)",
  label: "INTERNAL COMPARISON — NOT AN APPROVED RELEASE",
  branch: "freebuff/consolidated-desktop-comparison-1218",
  base: { commit: PINS.ch61R1, pr: 349, content: "CH61-R1 on V8.4.2 (#345 CH58 a78f29c4; V8.4.1 #337 4be6ae7b)" },
  pinned: {
    ch63: { commit: PINS.ch63, pr: 350, role: "CH63-R1 compatibility layer over CH59-R2 + pinned CH52 (provenance-based law status; corrected semantics)", status: "corrected_pinned_commit", correctedReceipt: true },
    ch59R2: { commit: PINS.ch59R2, pr: 347, role: "CH59-R2 differentiated analytic layouts and sparse states (Economy/Energy/History/Justice)" },
    ch52: { commit: PINS.ch52, pr: 336, role: "CH52 institutional overlay (Laws status index, Courts docket first, Justice levers)" },
    ch51: { commit: PINS.ch51, pr: 337, role: "V8.4.1 base accessibility closure" },
    ch58: { commit: PINS.ch58, pr: 345, role: "CH58 cross-screen finish overlay" },
    ch57R1: { commit: PINS.ch57R1, pr: 344, role: "People A/B/C layouts and versioned portrait catalog v2 (Freebuff 1; not independently certified)" },
    ch56: { commit: PINS.ch56, pr: 342, role: "Elections A/B/C and Office A/B/C comparison views" }
  },
  ch65R1: { task: "CH65-R1 corrective overlay for the Elections selected candidacy card contrast defect reported in #65 addendum", files: {}, corrections: [] },
  productionFrozen: {},
  layers: { ch51: ch61Man.layers.ch51, ch58: ch61Man.layers.ch58, ch57: ch61Man.layers.ch57, ch56: ch61Man.layers.ch56, ch61R1: ch61Man.ch61R1 },
  ch63Layer: {
    manifest: JSON.parse(fs.readFileSync(path.join(V844, "CH63.json"), "utf8")),
    inheritedFrom: "dist/ChamberV844 (pinned CH63 build over V8.4.3)",
    precedence: [
      "CH59 vs CH52 on Justice: CH59 layout wins; CH52 keeps aria-labels and levers-after-brief order (CH63 CSS).",
      "CH59 vs CH52 on Laws: CH52 index/chips/filter own lawbooks with laws; CH59 empty lawbook owns an empty book (index hidden).",
      "CH52 vs CH59 state label: all-carried-out repeal reads Carried out (CH63 layer).",
      "CH52 vs CH63 accessibility: visible tile text is the accessible name; focus ring on tiles.",
      "CH52 Courts: docket first; CH63 adds real empty-docket routes (Laws, Draft, Executive where relevant).",
      "CH61-R1 vs CH56/CH57/Nation: CH61-R1 CSS/JS load last and keep all CH61-R1 contrast/switch/header/accessible-name/compact repairs.",
      "CH56 vs inherited CH19 Elections preview: explicit ST.elx > 0 wins; default leaves inherited preview untouched."
    ],
    conflicts: "No unresolved layer conflicts; CH52/CH59 conflicts are resolved by the pinned CH63 layer as recorded above."
  },
  defaultOff: {
    rule: "With no query or setting, all overlays are off and every screen matches V8.4.2 default pixels/text/state (tested in verify.cjs).",
    switches: {
      ch58: "?ch58=on|off or Alt+Shift+F",
      ch57: "?ch57=A|B|C (or ?ch53=A|B|C) or Alt+Shift+P",
      ch57cat: "?ch57cat=1 opts a NEW career into catalog v2; legacy saves stay v1",
      elections: "Settings > Elections screen, ?elx=0|1|2|3, or in-page switch",
      office: "Settings > Office screen, ?ofx=0|1|2|3, or in-page switch",
      ch59: "?ch59=on|off (Alt+Shift+G); variants ?ch59v=A|B (Alt+Shift+H)",
      ch52: "?ch52=on|off (Alt+Shift+L)",
      ch63: "?ch63=on|off turns both CH52 and CH59 on (Alt+Shift+K); fails closed if either layer is missing"
    }
  },
  modes: [
    { id: "default", label: "Default · all overlays off", query: "Game/index.html", note: "Exact V8.4.2 default presentation; no automatic winner." },
    { id: "ch58", label: "CH58 finish", query: "Game/index.html?ch58=on", note: "Cross-screen finish overlay." },
    { id: "people-a", label: "People A · Directory cards", query: "Game/index.html?ch57=A", note: "CH57 People A with CH61-R1 header/compact fixes." },
    { id: "people-b", label: "People B · Split directory", query: "Game/index.html?ch57=B", note: "CH57 People B with content-aware hero." },
    { id: "people-c", label: "People C · Compact table", query: "Game/index.html?ch57=C", note: "CH57 People C with content-aware hero." },
    { id: "people-a-cat2", label: "People A + catalog v2", query: "Game/index.html?ch57=A&ch57cat=1", note: "New career only: 112 identities (12 appended CH57 identities)." },
    { id: "elections-a", label: "Elections A · Race board", query: "Game/index.html?elx=1", note: "CH56 Elections A." },
    { id: "elections-b", label: "Elections B · Ballot sheet", query: "Game/index.html?elx=2", note: "CH56 Elections B with CH61-R1 contrast fix." },
    { id: "elections-c", label: "Elections C · Terrain desk", query: "Game/index.html?elx=3", note: "CH56 Elections C." },
    { id: "office-a", label: "Office A · Triage desk", query: "Game/index.html?ofx=1", note: "CH56 Office A with CH61-R1 queue contrast fix." },
    { id: "office-b", label: "Office B · Day sheet", query: "Game/index.html?ofx=2", note: "CH56 Office B with CH61-R1 power-card contrast fix." },
    { id: "office-c", label: "Office C · Authority board", query: "Game/index.html?ofx=3", note: "CH56 Office C with CH61-R1 contrast fix." },
    { id: "ch59-a", label: "CH59 A · Analytic layouts", query: "Game/index.html?ch59=on&ch59v=A", note: "Economy/Energy/History/Justice layouts." },
    { id: "ch59-b", label: "CH59 B · Analytic layouts", query: "Game/index.html?ch59=on&ch59v=B", note: "Alternate compact analytic layouts." },
    { id: "ch52", label: "CH52 · Institutional overlay", query: "Game/index.html?ch52=on", note: "Laws status index/filter, Courts docket first, Justice levers." },
    { id: "ch63-both", label: "CH63 · CH52 + CH59 together", query: "Game/index.html?ch63=on", note: "Both switches on, with CH63 resolved precedence." }
  ],
  files: {}
};

// Frozen production files: verify exact base blobs (canonical LF).
for (const f of ["index.html", "src/menu.js", "src/ui.js", "src/elections.js", "src/screens.js", "assets/portraits/index.js"]) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const raw = fs.readFileSync(p), data = lf(raw);
  const got = sha(data), expected = sha(lf(cp.execFileSync("git", ["show", PINS.ch58 + ":" + f], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 })));
  if (got !== expected) fail(`production file differs from frozen base ${f}: ${got}`);
  manifest.productionFrozen[f] = { sha256Lf: got, status: "frozen_unchanged" };
}

// Patched CH61 files: V844 must still be byte-identical to V842 before we copy the CH61 patched version.
const patched = ["src/menu.js", "src/ui.js", "src/elections.js"];
manifest.ch61Patches = [];
for (const f of patched) {
  const h844 = sha(lf(fs.readFileSync(path.join(G844, f)))), h842 = sha(lf(fs.readFileSync(path.join(G842, f))));
  if (h844 !== h842) fail("unexpected CH63 change to CH61-patched file " + f + "; resolve overlap explicitly");
  const h61 = sha(lf(fs.readFileSync(path.join(G61, f)))), hOut = h61;
  if (h61 === h842) fail("CH61 candidate did not patch " + f);
  fs.copyFileSync(path.join(G61, f), path.join(GAME, f));
  if (sha(lf(fs.readFileSync(path.join(GAME, f)))) !== hOut) fail("copy mismatch " + f);
  manifest.ch61Patches.push({ file: f, baseSha256Lf: h842, ch63Sha256Lf: h844, ch61Sha256Lf: h61, resultSha256Lf: hOut, overlap: "none (V844 unchanged from V842)" });
}
// Added CH61 overlay files and catalog v2 assets.
const added = ["src/raceview.js", "src/deskview.js", "src/ch56.css", "src/chamber-ch57-catalog.js", "src/chamber-ch57-people.js", "src/chamber-ch57-people.css", "src/ch61-r1.css", "src/ch61-r1.js"];
for (const f of added) {
  const from = path.join(G61, f);
  if (!fs.existsSync(from)) fail("missing CH61 file " + f);
  if (fs.existsSync(path.join(GAME, f))) fail("refusing to overwrite existing file " + f);
  fs.mkdirSync(path.dirname(path.join(GAME, f)), { recursive: true });
  fs.copyFileSync(from, path.join(GAME, f));
}
let copiedAssets = 0;
for (const rel of Object.keys(ch61Man.layers.ch57.assets)) {
  const from = path.join(G61, rel), to = path.join(GAME, rel);
  if (!fs.existsSync(from)) fail("missing CH61 asset " + rel);
  if (fs.existsSync(to)) fail("refusing to overwrite existing portrait asset " + rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to); copiedAssets++;
}
if (copiedAssets !== 60) fail("expected 60 CH57 catalog v2 portraits, copied " + copiedAssets);
// CH65-R1 package-only corrective CSS and JS (loaded last, after CH61-R1).
{
  for (const [srcName, dstName] of [["r1.css", "src/ch65-r1.css"], ["r1.js", "src/ch65-r1.js"]]) {
    const data = lf(fs.readFileSync(path.join(SRC, srcName)));
    fs.writeFileSync(path.join(GAME, dstName), data);
    manifest.ch65R1.files[dstName] = { sha256: sha(data), bytes: data.length };
  }
  manifest.ch65R1.corrections.push({ id: "elections-selected-contrast", issue: "#65 addendum: Elections selected incumbent/office card (.k.s.cdc.on) rendered #241a09 ink on a dark foundation gradient (~1.2:1); Chamber A/B selected card status/tag inherited gold ink on gold (1.03:1)", fix: "CH65-R1 CSS restores light inks (#f1e5d0 title, #d2dbe6 body, #dbd3c6 reason, semantic status colors) on dark foundation candidacy cards and proof-dark status/tag ink on the gold original/Chamber A/B cards; worst-case measured contrast is 7.3:1 (original) and 8.46:1 (foundation) across 24 theme x CH56 variant states" });
  manifest.ch65R1.corrections.push({ id: "keyboard-shortcut-conflict", issue: "V8.4 install.js capture listener swallowed Alt+Shift+G for the CH59 shortcut and opened the design preview (blocking later shortcuts)", fix: "CH65-R1 JS window-capture listener routes Alt+Shift+G to CH59.set before install.js; plain Alt+G still opens the design preview" });
}

// 3) Compose index.html deterministically from the V844 index (order: CH56 early, CH58/59/52/63, CH57, CH61-R1, CH65-R1 last).
let idx = fs.readFileSync(path.join(V844, "Game", "index.html"), "utf8").replace(/\r\n/g, "\n");
idx = patchIdx(idx, '<link rel="stylesheet" href="src/chamber-ch42-info.css">', '\n<link rel="stylesheet" href="src/ch56.css">', "ch56 css");
idx = patchIdx(idx, '<script src="src/exview.js"></script>', '\n<script src="src/raceview.js"></script>\n<script src="src/deskview.js"></script>', "ch56 js");
idx = patchIdx(idx, '<script src="src/chamber-ch63.js"></script>', '\n<script src="src/chamber-ch57-catalog.js"></script>\n<script src="src/chamber-ch57-people.js"></script>\n<script src="src/ch61-r1.js"></script>\n<script src="src/ch65-r1.js"></script>', "ch57/r1 js");
idx = patchIdx(idx, '</head>', '<link rel="stylesheet" href="src/chamber-ch57-people.css">\n<link rel="stylesheet" href="src/ch61-r1.css">\n<link rel="stylesheet" href="src/ch65-r1.css">\n</head>', "ch57/r1 css");
for (const f of ["src/raceview.js", "src/deskview.js", "src/ch56.css", "src/chamber-ch57-people.js", "src/chamber-ch57-people.css", "src/chamber-ch57-catalog.js", "src/ch61-r1.css", "src/ch61-r1.js", "src/ch65-r1.css", "src/ch65-r1.js"]) {
  if (!idx.includes(f)) fail("index missing CH61 file " + f);
}
fs.writeFileSync(path.join(GAME, "index.html"), idx);

// 4) LAUNCH.html and START HERE note.
const launch = fs.readFileSync(path.join(SRC, "LAUNCH.html"), "utf8").replace(/\r\n/g, "\n");
fs.writeFileSync(path.join(DEST, "LAUNCH.html"), launch);
const startPath = path.join(DEST, "START HERE.html");
let start = fs.readFileSync(startPath, "utf8");
const note = '<section class="lock" aria-label="CH65 consolidated comparison"><small>INTERNAL COMPARISON — NOT AN APPROVED RELEASE</small><p>CH65 combines the verified CH61-R1 package fixes with pinned CH63 (CH59-R2 + CH52) in one build. Open <code>LAUNCH.html</code> to choose a mode, or open <code>Game/index.html</code> for the exact all-off default. Nothing is selected automatically. See <code>CH65-MANIFEST.json</code>.</p></section>';
if (start.includes('aria-label="CH65 consolidated comparison"')) fail("START HERE already has CH65 note");
start = start.includes("</main>") ? start.replace("</main>", note + "</main>") : start.replace("</body>", note + "</body>");
fs.writeFileSync(startPath, start);
fs.writeFileSync(path.join(DEST, "INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt"),
  "INTERNAL COMPARISON PACKAGE — NOT AN APPROVED RELEASE\nBranch: freebuff/consolidated-desktop-comparison-1218\nBase: #349 bcaaafd0f857ba99747239e6de187e2673faaf83 (CH61-R1)\nIncludes pinned #350 CH63-R1 1a05550f (CH59-R2 + CH52 overlay), CH61-R1 fixes, CH65-R1 Elections selected-card contrast fix, CH57/CH56/CH58/CH51 layers.\nAll overlays default off. Open LAUNCH.html or Game/index.html. See CH65-MANIFEST.json.\n");

// 5) Compatibility checks and final manifest.
const rules = [
  ["CH59/CH52/CH63 files present", ["src/chamber-ch59.js", "src/chamber-ch59.css", "src/chamber-ch52.js", "src/chamber-ch52.css", "src/chamber-ch63.js", "src/chamber-ch63.css"].every(f => fs.existsSync(path.join(GAME, f)))],
  ["CH61 files present", added.every(f => fs.existsSync(path.join(GAME, f)))],
  ["CH65-R1 CSS present and loaded after CH61-R1", fs.existsSync(path.join(GAME, "src/ch65-r1.css")) && idx.indexOf("src/ch61-r1.css") < idx.indexOf("src/ch65-r1.css")],
  ["CH65-R1 JS present and loaded after every comparison layer", fs.existsSync(path.join(GAME, "src/ch65-r1.js")) && idx.indexOf("src/ch61-r1.js") < idx.indexOf("src/ch65-r1.js") && idx.indexOf("src/chamber-ch57-people.js") < idx.indexOf("src/ch65-r1.js")],
  ["CH63 defaults off", fs.readFileSync(path.join(GAME, "src/chamber-ch63.js"), "utf8").includes('qs.get("ch63") === "on"')],
  ["CH59 defaults off", fs.readFileSync(path.join(GAME, "src/chamber-ch59.js"), "utf8").includes('set(q === "on")')],
  ["CH52 defaults off", fs.readFileSync(path.join(GAME, "src/chamber-ch52.js"), "utf8").includes('data-ch52') && fs.readFileSync(path.join(GAME, "src/chamber-ch52.js"), "utf8").includes('q === "on"')],
  ["CH57 defaults off", fs.readFileSync(path.join(GAME, "src/chamber-ch57-people.js"), "utf8").includes('set(q || "off")')],
  ["CH58 defaults off", fs.readFileSync(path.join(GAME, "src/chamber-ch58.js"), "utf8").includes('set(q === "on")')],
  ["CH56 default elx/ofx zero", fs.readFileSync(path.join(GAME, "src/menu.js"), "utf8").includes("elx:0,ofx:0")],
  ["CH63 JS loaded after CH52/CH59", idx.indexOf("chamber-ch52.js") < idx.indexOf("chamber-ch63.js")],
  ["CH61-R1 loaded last", idx.indexOf("chamber-ch57-people.js") < idx.indexOf("ch61-r1.js") && idx.indexOf("chamber-ch63.js") < idx.indexOf("ch61-r1.js")],
  ["no nested ZIP in candidate", (function walk(d){ return fs.readdirSync(d, { withFileTypes: true }).every(e => e.isDirectory() ? walk(path.join(d, e.name)) : !/\.zip$/i.test(e.name)); })(DEST)]
];
for (const [label, ok] of rules) { if (!ok) fail("compatibility rule failed: " + label); }
manifest.compatibility = rules.map(([rule, ok]) => ({ rule, result: ok ? "compatible" : "failed" }));
manifest.conflicts = [
  { conflict: "CH56 Elections vs CH19/CH26 preview", resolution: "explicit ST.elx > 0 wins; off leaves inherited preview unchanged", disclosed: true },
  { conflict: "CH59 vs CH52 on Justice/Laws/Courts", resolution: "pinned CH63 precedence (CH59 layout wins on Justice; CH52 owns Laws with laws and empty-docket routes; CH59 owns empty lawbook)", disclosed: true },
  { conflict: "CH61-R1 vs CH63 load order", resolution: "CH61-R1 CSS/JS load after CH63; disjoint screens except Nation/People/CH56, verified in verify.cjs", disclosed: true },
  { conflict: "CH65-R1 Elections selected-card ink vs ui3 brass-card ink rule", resolution: "CH65-R1 CSS loads last and restores light inks only for candidacy cards under the Elections screen; CH56 switch ink untouched", disclosed: true }
];
manifest.files = {};
for (const f of ["index.html", "START HERE.html", "LAUNCH.html", ...patched, ...added, "src/ch65-r1.css", "src/ch65-r1.js", "src/chamber-ch59.js", "src/chamber-ch59.css", "src/chamber-ch52.js", "src/chamber-ch52.css", "src/chamber-ch63.js", "src/chamber-ch63.css", "CH63-INHERITED.json"]) {
  const rootFile = f === "START HERE.html" || f === "LAUNCH.html" || f === "CH63-INHERITED.json";
  manifest.files[f] = shaText(path.join(rootFile ? DEST : GAME, f));
}
manifest.launcher = { file: "LAUNCH.html", sha256: shaText(path.join(DEST, "LAUNCH.html")), modes: manifest.modes.length };
manifest.provenanceMethod = "All files are copied from pinned commits or built in dist/ from the verified V8.4.2 base; frozen source pins are hash-checked by each upstream build and the pinned CH63 build refuses on CH52 blob mismatch. This script additionally checks ancestry, unchanged production files, no overlap on CH61-patched files, and load order.";
fs.writeFileSync(path.join(DEST, "CH65-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ built: DEST, manifest: "CH65-MANIFEST.json", modes: manifest.modes.length, indexSha256: manifest.files["index.html"], ch65Files: Object.keys(manifest.files).length, copiedAssets, pinnedCh63: PINS.ch63 }, null, 2));
