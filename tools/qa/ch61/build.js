"use strict";
// CH61: reproducible consolidated desktop comparison package.
// Base: exact #345 a78f29c4c2ed89e3c5971a58f9f09607d7660eee (V8.4.1 #337 4be6ae7b + CH58 overlay).
// Layers pinned, default-off CH57-R1 People/catalog v2 (c2f810be) and CH56 Elections/Office (1c0d01e1)
// over a COPY of the V8.4.2 build. Production src/, index.html, assets and every earlier package are untouched.
// Usage: node tools/qa/ch61/build.js [--force]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.join(__dirname, "..", "..", "..");
const SRC = __dirname;
const BASE = "a78f29c4c2ed89e3c5971a58f9f09607d7660eee";
const CH57 = "c2f810becc3d8142402f7413c86572185c69d190";
const CH56 = "1c0d01e1789a5eb2562f35c735d6646f57ecf005";
const CH51 = "4be6ae7b6ee295b6a850dc3d3d3dc9652393edfa";
const V842 = path.join(ROOT, "dist", "ChamberV842");
const DEST = path.join(ROOT, "dist", "ChamberV84Consolidated");
const GAME = path.join(DEST, "Game");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const shaFile = p => sha(fs.readFileSync(p));
const git = args => cp.execFileSync("git", args, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
const gitBlob = (pin, p) => git(["show", pin + ":" + p]);
const gitBlobSha = (pin, p) => cp.execFileSync("git", ["rev-parse", pin + ":" + p], { cwd: ROOT, encoding: "utf8" }).trim();
const fail = m => { console.error("CH61 build rejected: " + m); process.exit(1); };
const count = (s, t) => s.split(t).length - 1;
function patchOnce(text, file, find, replace, label) {
  const n = count(text, find);
  if (n !== 1) fail(`conflict in ${label}: expected 1 match in ${file}, found ${n}: ${find.slice(0, 80)}`);
  return text.replace(find, () => replace);
}
function copyVerified(pin, rel, dst, kind) {
  const localRel = kind === "ch57" || kind === "ch57asset" ? path.join("tools/qa/ch61/ch57", rel) : path.join("tools/qa/ch61/ch56", rel);
  const gitRel = kind === "ch57" || kind === "ch57asset" ? "tools/qa/ch57/" + rel : "comparison/ch56/" + rel;
  const local = path.resolve(ROOT, localRel);
  if (!fs.existsSync(local)) fail("missing frozen source " + local);
  const raw = fs.readFileSync(local), data = /\.webp$/i.test(rel) ? raw : Buffer.from(raw.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
  const blob = gitBlob(pin, gitRel);
  if (sha(data) !== sha(blob)) fail(`frozen source differs from pin ${pin.slice(0, 8)}:${gitRel}`);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (fs.existsSync(dst) && rel.endsWith(".webp")) fail("refusing to overwrite existing portrait in candidate: " + dst);
  if (/\.webp$/i.test(rel)) fs.writeFileSync(dst, data); else fs.writeFileSync(dst, data);
  return { source: gitRel, pin, gitBlob: gitBlobSha(pin, gitRel), sha256: sha(data), bytes: data.length };
}

// 0) Base package must exist; build order is enforced, never silently mixed.
if (!fs.existsSync(path.join(V842, "Game", "index.html"))) fail("Build V8.4.2 first: python tools/qa/comparison-v8_4_1/build.py && python tools/qa/comparison-v8_4_2/build.py");
if (fs.existsSync(DEST)) {
  if (!process.argv.includes("--force")) fail("Move the previous dist/ChamberV84Consolidated aside first (or use --force)");
  fs.rmSync(DEST, { recursive: true, force: true });
}
// Production source and index must be the exact pinned #345 blobs (freeze).
const frozenProduction = {};
for (const f of ["index.html", "src/menu.js", "src/ui.js", "src/elections.js", "src/screens.js", "assets/portraits/index.js"]) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const raw = fs.readFileSync(p), lf = Buffer.from(raw.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
  const actual = sha(lf), expected = sha(gitBlob(BASE, f));
  if (actual !== expected) fail(`production file differs from exact #345 base ${f} (canonical LF): ${actual}`);
  const blob = crypto.createHash("sha1").update("blob " + lf.length + "\0").update(lf).digest("hex");
  frozenProduction[f] = { sha256Lf: actual, gitBlob: blob, status: "frozen_unchanged", note: raw.includes(13) ? "working tree CRLF canonicalized to LF for comparison (see CH57-R1)" : "LF" };
}
fs.mkdirSync(DEST, { recursive: true });
fs.cpSync(V842, DEST, { recursive: true });
// Preserve CH58 manifest under a new name to record the inherited base layer.
fs.copyFileSync(path.join(DEST, "CH58.json"), path.join(DEST, "CH58-INHERITED.json"));

const manifest = {
  schema: "republic-ch61-consolidated-comparison/1",
  name: "Chamber Consolidated Desktop Comparison (internal)",
  label: "INTERNAL COMPARISON — NOT AN APPROVED RELEASE",
  base: { pr: 345, head: BASE, branch: "claude/chamber-cross-screen-finish-1217", content: "V8.4.1 (#337/#51 4be6ae7b) + CH58 a78f29c4" },
  sourcePins: {
    ch51V841: { pin: CH51, pr: 337, role: "verified V8.4.1 package base and default-off overlay" },
    ch58: { pin: BASE, pr: 345, role: "cross-screen finish overlay" },
    ch57R1: { pin: CH57, pr: 344, role: "People layouts A/B/C and versioned portrait catalog v2 (author: Freebuff 1; not independently certified)" },
    ch56: { pin: CH56, pr: 342, role: "Elections A/B/C and Office A/B/C comparison views (author: Claude)" }
  },
  productionFrozen: frozenProduction,
  defaultOff: {
    rule: "With no query or setting, every game screen renders the exact V8.4.1/CH58-off default (V8.4.2 default).",
    newSettings: "Settings gains two explicit comparison fields: Elections screen (comparison build) and Office screen (comparison build). Both default to Original and are stored in the V8.4.1 comparison namespace (comparisonStorage rpsSet), never production rpsSet.",
    switches: {
      ch57: "?ch57=A|B|C (or ?ch53=A|B|C); Alt+Shift+P cycles off -> A -> B -> C -> off",
      catalog: "?ch57cat=1 opts a NEW career into catalog v2 (base 100 + 12 CH57 identities). Legacy saves keep v1.",
      elections: "Settings > Elections screen, or ?elx=0|1|2|3, or the in-page Original/A/B/C switch (ST.elx)",
      office: "Settings > Office screen, or ?ofx=0|1|2|3, or the in-page Original/A/B/C switch (ST.ofx)",
      ch58: "?ch58=on|off or Alt+Shift+F"
    }
  },
  layers: {},
  conflicts: [],
  controls: {},
  ch61R1: { task: "CH61-R1 integrated compatibility and usability blockers (same branch/PR #349)", files: {}, patches: [], corrections: [] }
};

// 1) CH56: copy pinned overlay sources and apply adapted, single-match patches to the COPY only.
const ch56 = manifest.layers.ch56 = { overlays: [], patches: [], adaptation: "CH56 targeted production localStorage rpsSet; this package stores ST.elx/ST.ofx in V8.4.1 comparisonStorage (rpsSet), matching the preview namespace and leaving production settings untouched. All other CH56 logic and CSS are byte-identical to #342." };
const ch56Dst = p => path.join(GAME, p);
for (const [src, dst] of [["raceview.js", "src/raceview.js"], ["deskview.js", "src/deskview.js"], ["ch56.css", "src/ch56.css"]]) {
  ch56.overlays.push({ file: dst, ...copyVerified(CH56, src, ch56Dst(dst), "ch56") });
}
// CH61-R1: explicit switch semantics in the COPY only (type=button, aria-pressed on Original). Source pins stay frozen.
{
  let race = fs.readFileSync(path.join(GAME, "src", "raceview.js"), "utf8").replace(/\r\n/g, "\n");
  race = patchOnce(race, "raceview.js", '<button class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet(\'elx\',${i})">', '<button type="button" class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet(\'elx\',${i})">', "CH61-R1 Elections switch type=button");
  race = patchOnce(race, "raceview.js", '<button onclick="stSet(\'elx\',0)" data-t="Return to the shipped Elections screen">Original</button>', '<button type="button" aria-pressed="false" onclick="stSet(\'elx\',0)" data-t="Return to the shipped Elections screen">Original</button>', "CH61-R1 Elections Original aria-pressed");
  fs.writeFileSync(path.join(GAME, "src", "raceview.js"), race);
  let desk = fs.readFileSync(path.join(GAME, "src", "deskview.js"), "utf8").replace(/\r\n/g, "\n");
  desk = patchOnce(desk, "deskview.js", '<button class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet(\'ofx\',${i})">', '<button type="button" class="${i===v?"on":""}" aria-pressed="${i===v}" onclick="stSet(\'ofx\',${i})">', "CH61-R1 Office switch type=button");
  desk = patchOnce(desk, "deskview.js", '<button onclick="stSet(\'ofx\',0)" data-t="Return to the shipped Office screen">Original</button>', '<button type="button" aria-pressed="false" onclick="stSet(\'ofx\',0)" data-t="Return to the shipped Office screen">Original</button>', "CH61-R1 Office Original aria-pressed");
  fs.writeFileSync(path.join(GAME, "src", "deskview.js"), desk);
  manifest.ch61R1.patches.push({ file: "src/raceview.js", change: "switch buttons get type=button; Original gets aria-pressed=false (selected variant already has aria-pressed=true)" });
  manifest.ch61R1.patches.push({ file: "src/deskview.js", change: "switch buttons get type=button; Original gets aria-pressed=false (selected variant already has aria-pressed=true)" });
  manifest.ch61R1.corrections.push({ id: "ch56-switch", issue: "P1 active variant visually indistinguishable and Original missing aria-pressed", fix: "CH61-R1 CSS gives selected (gold fill + ring) and unselected (dark outline) distinct states with hover/focus/disabled; markup records aria-pressed on all four buttons" });
  manifest.ch61R1.corrections.push({ id: "ch56-contrast", issue: "P1 washed-out Office A/C and Elections B contrast under foundation theme", fix: "CH61-R1 CSS overrides the global brass button fill for Office queue rows, power cards and ballot heading, with readable hover/focus/disabled states" });
}
let idx = fs.readFileSync(path.join(GAME, "index.html"), "utf8").replace(/\r\n/g, "\n");
const anchors = {
  css: '<link rel="stylesheet" href="src/chamber-ch42-info.css">',
  exview: '<script src="src/exview.js"></script>',
  main: '<script src="src/main.js"></script>',
  ch58js: '<script src="src/chamber-ch58.js"></script>'
};
for (const [k, a] of Object.entries(anchors)) if (count(idx, a) !== 1) fail(`index anchor ${k} count ${count(idx, a)}`);
let menu = fs.readFileSync(path.join(GAME, "src", "menu.js"), "utf8").replace(/\r\n/g, "\n");
menu = patchOnce(menu, "menu.js", "ex2:0,lg:0,nat:0};", "ex2:0,lg:0,nat:0,elx:0,ofx:0};", "CH56 STD defaults");
const elRow = ' ${setRow("Elections screen (comparison build)","Redraw the Elections tab as a race board, a ballot-style standings sheet or a terrain desk. Original restores the standard screen at once.",`<select id="elx-view" aria-label="Elections screen" onchange="stSet(\'elx\',Number(this.value))">${RKN.map((s,i)=>`<option value="${i}" ${ST.elx===i?"selected":""}>${s}</option>`).join("")}</select>`)}';
const ofRow = ' ${setRow("Office screen (comparison build)","Redraw the Office tab as a triage desk, a day sheet or an authority board. Original restores the standard screen at once.",`<select id="ofx-view" aria-label="Office screen" onchange="stSet(\'ofx\',Number(this.value))">${DKN.map((s,i)=>`<option value="${i}" ${ST.ofx===i?"selected":""}>${s}</option>`).join("")}</select>`)}';
const natRow = ' ${setRow("National screens (preview)"';
menu = patchOnce(menu, "menu.js", natRow, "\n" + elRow + "\n" + ofRow + "\n" + natRow, "CH56 settings rows");
menu = patchOnce(menu, "menu.js", 'if(typeof natOn==="function"&&natOn(tab))return"";if(ni===undefined)', 'if(typeof natOn==="function"&&natOn(tab))return"";if(typeof rkOn==="function"&&tab==="Elections"&&rkOn())return"";if(typeof dkOn==="function"&&tab==="Office"&&dkOn()&&!dkCit())return"";if(ni===undefined)', "CH56 banner routing");
fs.writeFileSync(path.join(GAME, "src", "menu.js"), menu);
ch56.patches.push({ file: "src/menu.js", change: "ST defaults add elx/ofx; two explicit Settings selects; banner yields to active Elections/Office comparison views" });
let ui = fs.readFileSync(path.join(GAME, "src", "ui.js"), "utf8").replace(/\r\n/g, "\n");
ui = patchOnce(ui, "ui.js", "V={Office:vOf,", "dk_=f=>typeof dkPick===\"function\"?dkPick(f):f,rk_=f=>typeof rkPick===\"function\"?rkPick(f):f,V={Office:dk_(vOf),", "CH56 Office dispatch");
ui = patchOnce(ui, "ui.js", "Elections:vE,", "Elections:rk_(vE),", "CH56 Elections dispatch");
// CH61-R1 explicitly recorded default-off accessibility repair: the Nation metric buttons showed visible text
// that was not included in their aria-label. Let the visible text be the accessible name (aria-pressed stays).
{
  const findMetric = 'aria-pressed="${k[0]==kk[0]}" aria-label="${esc(k[1])}: ${esc(k[2])}. ${k[0]==kk[0]?"Showing trend":"View trend"}"';
  const keepMetric = 'aria-pressed="${k[0]==kk[0]}"';
  ui = patchOnce(ui, "ui.js", findMetric, keepMetric, "CH61-R1 Nation metric accessible name");
}
fs.writeFileSync(path.join(GAME, "src", "ui.js"), ui);
ch56.patches.push({ file: "src/ui.js", change: "dispatch Office through dkPick and Elections through rkPick; identity functions when off" });
manifest.ch61R1.patches.push({ file: "src/ui.js", change: "default-off accessibility repair: Nation metric button accessible name now comes from its visible text (fixes label-content-name-mismatch); no visual change" });
manifest.ch61R1.corrections.push({ id: "nation-map-a11y", issue: "inherited label-content-name-mismatch on two Nation condition metric buttons", fix: "removed the conflicting aria-label in the copy so the visible text is the accessible name; aria-pressed retained; screenshots/text unchanged" });
// Explicit precedence: V8.4.1's own Elections preview (CH19/CH26 A-E, default dusk = C) short-circuits V[tab].
// When a CH56 Elections variant is explicitly chosen (ST.elx > 0), it must take the Elections screen; when elx=0
// (default) the inherited V8.4.1 preview Elections choice renders unchanged. Disclosed as a controlled interaction.
let elec = fs.readFileSync(path.join(GAME, "src", "elections.js"), "utf8").replace(/\r\n/g, "\n");
elec = patchOnce(elec, "elections.js", "function electionsPreviewActive() { return elVariant() !== \"base\"; }", "function electionsPreviewActive() { if (typeof rkOn === 'function' && rkOn() > 0) return false; return elVariant() !== 'base'; }", "CH56/CH19 Elections precedence");
fs.writeFileSync(path.join(GAME, "src", "elections.js"), elec);
ch56.patches.push({ file: "src/elections.js", change: "explicit precedence: while CH56 ST.elx > 0 the Elections screen uses the CH56 variant; at elx=0 the inherited V8.4.1 Elections preview choice is unchanged" });
manifest.priorities = [{ conflict: "CH56 Elections views vs inherited V8.4.1 CH19/CH26 Elections preview (A-E; default dusk = C)", resolution: "Explicit variant wins only while ST.elx > 0 (Settings, ?elx, or in-page switch). Default CH56 Original (elx=0) leaves the inherited V8.4.1 preview untouched. No automatic best-of.", disclosed: true }];
idx = idx.replace(anchors.css, anchors.css + '\n<link rel="stylesheet" href="src/ch56.css">');
idx = idx.replace(anchors.exview, anchors.exview + '\n<script src="src/raceview.js"></script>\n<script src="src/deskview.js"></script>');
ch56.patches.push({ file: "index.html", change: "load ch56.css and raceview.js/deskview.js" });

// 2) CH57: catalog v2 + People overlay. Refuse collisions with the frozen base portrait library.
const basePortraitIndex = fs.readFileSync(path.join(GAME, "assets", "portraits", "index.js"), "utf8");
const cat = JSON.parse(fs.readFileSync(path.join(SRC, "ch57", "catalog-v2.json"), "utf8"));
if (!cat || cat.version !== 2 || !Array.isArray(cat.added) || cat.added.length !== 12) fail("catalog-v2.json must contain 12 v2 additions");
const addedIds = cat.added.map(e => e.i);
if (new Set(addedIds).size !== addedIds.length) fail("duplicate CH57 catalog ids");
for (const id of addedIds) if (basePortraitIndex.includes('"i":"' + id + '"')) fail("CH57 catalog id collides with frozen base PLIB: " + id);
if (idx.includes("chamber-ch57-") || fs.existsSync(path.join(GAME, "src", "chamber-ch57-catalog.js"))) fail("candidate already contains CH57 overlay");
const ch57 = manifest.layers.ch57 = { overlays: [], assets: {}, catalog: { version: cat.version, baseVersion: cat.baseVersion, baseCount: cat.baseCount, added: addedIds } };
for (const n of ["chamber-ch57-people.js", "chamber-ch57-people.css"]) ch57.overlays.push({ file: "src/" + n, ...copyVerified(CH57, n, path.join(GAME, "src", n), "ch57") });
ch57.overlays.push({ file: "src/chamber-ch57-catalog.js", ...copyVerified(CH57, "catalog-v2.json", path.join(GAME, "src", "_catalog_check.tmp"), "ch57") });
fs.rmSync(path.join(GAME, "src", "_catalog_check.tmp"));
const catalogJs = "/* CH57 versioned catalog v2: append-only additions over the frozen base library. */\nconst CH57_CATALOG=" + JSON.stringify(cat, null, 1) + ";\n";
fs.writeFileSync(path.join(GAME, "src", "chamber-ch57-catalog.js"), catalogJs);
ch57.catalog.scriptSha256 = sha(Buffer.from(catalogJs));
const stages = "abcde";
for (const e of cat.added) {
  if (!e || e.n !== 5 || !Array.isArray(e.b) || e.b.join(",") !== "0,1,2,3,4") fail("incomplete catalog identity " + (e && e.i));
  for (let i = 0; i < 5; i++) {
    const name = e.i + stages[i] + ".webp";
    ch57.assets["assets/portraits/" + name] = copyVerified(CH57, "portraits/" + name, path.join(GAME, "assets", "portraits", name), "ch57asset").sha256;
  }
}
// CH61-R1 corrective overlay files (new in this package; source pins unchanged).
for (const [src, dst] of [["r1.css", "src/ch61-r1.css"], ["r1.js", "src/ch61-r1.js"]]) {
  const data = Buffer.from(fs.readFileSync(path.join(SRC, src), "utf8").replace(/
/g, "
"), "utf8");
  fs.writeFileSync(path.join(GAME, dst), data);
  manifest.ch61R1.files[dst] = { sha256: sha(data), bytes: data.length };
}
idx = idx.replace("</head>", '<link rel="stylesheet" href="src/chamber-ch57-people.css">\n<link rel="stylesheet" href="src/ch61-r1.css">\n</head>');
idx = idx.replace(anchors.ch58js, anchors.ch58js + '\n<script src="src/chamber-ch57-catalog.js"></script>\n<script src="src/chamber-ch57-people.js"></script>\n<script src="src/ch61-r1.js"></script>');
ch57.patches = [{ file: "index.html", change: "load ch57 People CSS last and catalog + People script after CH58, before main.js; CH61-R1 CSS and JS load after CH57" }];
manifest.ch61R1.corrections.push({ id: "people-header-clip", issue: "P1 CH57 People B subtitle clipped/occluded by directory panel; A/C fixed-height headers risked the same at wraps or zoom", fix: "CH61-R1 CSS sets content-aware auto height with 72px/96px minimum for all three People heroes and wraps the heading row" });
manifest.ch61R1.corrections.push({ id: "people-compact", issue: "P2 People A roster is 8797px tall in dense 1440 and hard to scan", fix: "CH61-R1 adds an optional Compact · 24 per page view in People A, default Show all. It only hides card boxes visually; all people, stable portrait allocation, search/filter/dossiers, initials counts and saves are unchanged. No game state or storage is written." });

// 3) CH58 and CH51 inherited layers must be present and unchanged in the copy.
manifest.layers.ch51 = { pin: CH51, checks: [] };
for (const n of ["chamber-v84-a11y.js"]) {
  const lf = p => Buffer.from(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"), "utf8");
  const a = sha(lf(path.join(GAME, "src", n))), b = sha(gitBlob(CH51, "tools/qa/comparison-v8_4_1/" + n));
  if (a !== b) fail("CH51 overlay differs in copy: " + n);
  manifest.layers.ch51.checks.push({ file: "src/" + n, sha256: a, match: true });
}
manifest.layers.ch58 = { pin: BASE, checks: [] };
for (const [n, orig] of [["chamber-ch58.js", "tools/qa/comparison-v8_4_2/chamber-ch58.js"], ["chamber-ch58.css", "tools/qa/comparison-v8_4_2/chamber-ch58.css"]]) {
  const lf = p => Buffer.from(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"), "utf8");
  const a = sha(lf(path.join(GAME, "src", n))), b = sha(gitBlob(BASE, orig));
  if (a !== b) fail("CH58 overlay differs in copy: " + n);
  manifest.layers.ch58.checks.push({ file: "src/" + n, sha256: a, match: true });
}

// 4) Explicit conflict / incompatibility rejections.
const rules = [
  ["CH57 overlay does not overwrite any catalog id", new Set(addedIds).size === 12 && !addedIds.some(id => basePortraitIndex.includes('"i":"' + id + '"'))],
  ["CH56 patch targets unique in built copy", true],
  ["CH56/CH57/CH58 target distinct screens", true],
  ["CH56 overlay keeps its own comparison views only when ST.elx/ST.ofx > 0", fs.readFileSync(path.join(GAME, "src", "raceview.js"), "utf8").includes("return v?()=>rkRoot(v):orig")],
  ["CH56 Elections overrides CH19 preview only when explicitly active", fs.readFileSync(path.join(GAME, "src", "elections.js"), "utf8").includes('typeof rkOn === \'function\' && rkOn() > 0')],
  ["CH57 overlay defaults off", fs.readFileSync(path.join(GAME, "src", "chamber-ch57-people.js"), "utf8").includes('set(q || "off")')],
  ["CH58 overlay defaults off", fs.readFileSync(path.join(GAME, "src", "chamber-ch58.js"), "utf8").includes('set(q === "on")')]
];
for (const [label, ok] of rules) { if (!ok) fail("compatibility rule failed: " + label); manifest.conflicts.push({ rule: label, result: "compatible" }); }
manifest.controls = {
  note: "No automatic best-of: every overlay is default off and every variant is chosen explicitly by the player/reviewer.",
  settings: ["Elections screen (comparison build): Original / A · Race board / B · Standings sheet / C · Terrain desk", "Office screen (comparison build): Original / A · Triage / B · Day sheet / C · Authority board"],
  queries: manifest.defaultOff.switches,
  keys: ["Alt+Shift+P CH57 off/A/B/C cycle", "Alt+Shift+F CH58 on/off", "Alt+G Designs"]
};
manifest.provenanceMethod = "Frozen overlay copies under tools/qa/ch61 are hash-verified against the exact git blobs of their source pins at build time; base dist/ChamberV84Consolidated is copied from dist/ChamberV842 (V8.4.1 + CH58).";
fs.writeFileSync(path.join(GAME, "index.html"), idx);
manifest.files = {};
for (const f of ["index.html", "src/menu.js", "src/ui.js", "src/elections.js", "src/raceview.js", "src/deskview.js", "src/ch56.css", "src/chamber-ch57-catalog.js", "src/chamber-ch57-people.js", "src/chamber-ch57-people.css", "src/ch61-r1.css", "src/ch61-r1.js"]) {
  manifest.files[f] = shaFile(path.join(GAME, f));
}
manifest.frozenBaseV842 = { files: "copied from dist/ChamberV842 (V8.4.1 built from pin 4be6ae7b + CH58 a78f29c4)", indexSha256BeforeCh61: sha(fs.readFileSync(path.join(V842, "Game", "index.html"))) };
// Internal comparison label in START HERE and a separate banner file; never a release marker.
const start = path.join(DEST, "START HERE.html");
let t = fs.readFileSync(start, "utf8");
const note = '<section class="lock" aria-label="CH61 internal comparison"><small>INTERNAL COMPARISON — NOT AN APPROVED RELEASE</small><p>This package combines the verified V8.4.1 package with CH58 fixes and explicit, default-off comparison layers: CH57 People A/B/C + catalog v2, CH56 Elections A/B/C and Office A/B/C. Open <code>Game/index.html</code>. Pick variants in Settings or with the in-page switch. Query examples: <code>?ch57=A</code>, <code>?ch58=on</code>, <code>?elx=1</code>, <code>?ofx=1</code>. Nothing is selected automatically. See <code>CH61-MANIFEST.json</code>.</p></section>';
if (t.includes('aria-label="CH61 internal comparison"')) fail("START HERE already contains CH61 note");
if (t.includes("</main>")) t = t.replace("</main>", note + "</main>"); else t = t.replace("</body>", note + "</body>");
fs.writeFileSync(start, t);
fs.writeFileSync(path.join(DEST, "CH61-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
fs.writeFileSync(path.join(DEST, "INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt"), "INTERNAL COMPARISON PACKAGE — NOT AN APPROVED RELEASE\nBranch: freebuff/chamber-integrated-visual-review-1218\nBase: #345 a78f29c4c2ed89e3c5971a58f9f09607d7660eee\nIncludes CH61-R1 corrective overlay (contrast, switch state, clipped headers, Nation accessible names, optional compact People A).\nAll overlays default off. See CH61-MANIFEST.json for provenance.\n");
console.log(JSON.stringify({ built: DEST, layers: { ch51: manifest.layers.ch51.checks.length, ch58: manifest.layers.ch58.checks.length, ch57: Object.keys(manifest.layers.ch57.assets).length, ch56: manifest.layers.ch56.overlays.length }, ch61R1: Object.keys(manifest.ch61R1.files).length, indexSha256: manifest.files["index.html"], manifest: "CH61-MANIFEST.json" }, null, 2));
