"use strict";
// CH68: combined successor integration (internal comparison candidate).
// Base: #353 CH65 45343068927caf75cd3f88b5952b7fbe9fad7aa0.
// Incorporates:
//   - CH66 #355 a0131f98988112475cf1d1e230192e51ea3d0f32 (production election lifecycle mechanics) through the rebuilt
//     production sources in dist/ChamberV845 (the build refuses if those mechanics are not present in the layer).
//   - CH67 #354 54a32f6c80e8f57573a4ba5810e571878ca22ff5 (Stories/Laws workspaces A/B) as an explicit overlay after CH63,
//     before CH61-R1 and CH65-R1. CH67's independent output is isolated at dist/ChamberV846 so it cannot collide with CH65's
//     dist/ChamberV845.
//   - CH68 package-only corrections: CH19 next election year after a lost campaign uses nextBallotYr (2030 for a 2028 loss);
//     CH19/CH56 primary ballot and poll labels are phase-accurate.
// Writes dist/ChamberV847 + CH68-MANIFEST.json + CH68 LAUNCH.html. Production src/, index.html, assets and every earlier
// package/receipt are not modified by this script. Usage: node tools/qa/ch68/build.js [--force]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.join(__dirname, "..", "..", "..");
const SRC = __dirname;
const PINS = {
  baseCh65: "45343068927caf75cd3f88b5952b7fbe9fad7aa0",
  ch67: "54a32f6c80e8f57573a4ba5810e571878ca22ff5",
  ch66: "a0131f98988112475cf1d1e230192e51ea3d0f32",
  ch63: "1a05550fe7d56157602e775a67295b3f81260a7a",
  ch61R1: "bcaaafd0f857ba99747239e6de187e2673faaf83"
};
const V845 = path.join(ROOT, "dist", "ChamberV845");
const DEST = path.join(ROOT, "dist", "ChamberV847");
const GAME = path.join(DEST, "Game");
const fail = m => { console.error("CH68 build rejected: " + m); process.exit(1); };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const lf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
const shaText = p => sha(lf(fs.readFileSync(p)));
const count = (s, t) => s.split(t).length - 1;
function gitOut(args) { return cp.execFileSync("git", args, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }); }
function patchOnce(text, anchor, insert, label) {
  const n = count(text, anchor);
  if (n !== 1) fail(`patch ${label}: expected 1 match, found ${n}`);
  return text.replace(anchor, () => insert);
}

// 0) Pinned commits must exist; earlier frozen layers must be present.
for (const [k, p] of Object.entries(PINS)) {
  try { gitOut(["cat-file", "-e", p + "^{commit}"]); } catch (e) { fail("missing pinned commit " + k + " " + p); }
}
try { cp.execFileSync("git", ["merge-base", "--is-ancestor", PINS.baseCh65, "HEAD"], { cwd: ROOT, stdio: "ignore" }); }
catch (e) { fail("base CH65 " + PINS.baseCh65 + " is not an ancestor of HEAD"); }
if (!fs.existsSync(path.join(V845, "Game", "index.html"))) fail("Build the CH65 layer first (node tools/package.js; python tools/qa/comparison-v8_4/build.py; python tools/qa/comparison-v8_4_1/build.py; python tools/qa/comparison-v8_4_2/build.py; node tools/qa/ch65/build.js --force)");
if (fs.existsSync(DEST) && !process.argv.includes("--force")) fail("Move the previous dist/ChamberV847 aside first (or use --force)");
// The CH65 layer must carry the CH66 production mechanics and the CH65/CH61/CH63 layers.
const G845 = path.join(V845, "Game", "src");
for (const [marker, file, label] of [
  ['G.run=G.off>=0?"seat":"none"', "sim.js", "CH66 elect() ends automatic campaign for anyone out of office"],
  ["function nextBallotYr(", "calendar.js", "CH66 next-ballot-year helper"],
  ["const platCountH=", "hq.js", "CH66 truthful platform/calendar overrides"],
  ["CH65-R1 corrective overlay", "ch65-r1.css", "CH65-R1 contrast overlay"],
  ["CH63 compatibility layer", "chamber-ch63.js", "CH63 layer"],
  ["CH61-R1 corrective overlay", "ch61-r1.css", "CH61-R1 layer"]
]) {
  const p = path.join(G845, file);
  if (!fs.existsSync(p) || !fs.readFileSync(p, "utf8").includes(marker)) fail("CH65/CH66 layer missing " + label + " (" + file + ")");
}
fs.rmSync(DEST, { recursive: true, force: true });
fs.cpSync(V845, DEST, { recursive: true });
fs.copyFileSync(path.join(DEST, "CH65-MANIFEST.json"), path.join(DEST, "CH65-INHERITED.json"));
const ch65Man = JSON.parse(fs.readFileSync(path.join(V845, "CH65-MANIFEST.json"), "utf8"));

// 1) CH67 overlay files (LF-normalized package text) verified against the pinned commit.
const ch67Files = {};
for (const n of ["chamber-ch67.css", "chamber-ch67.js"]) {
  const local = lf(fs.readFileSync(path.join(ROOT, "tools/qa/comparison-v8_4_5", n)));
  const blob = lf(gitOut(["show", PINS.ch67 + ":tools/qa/comparison-v8_4_5/" + n]));
  if (sha(local) !== sha(blob)) fail("CH67 overlay differs from pin: " + n);
  fs.writeFileSync(path.join(GAME, "src", n), local);
  ch67Files["src/" + n] = { sha256: sha(local), bytes: local.length };
}
const ch67Inherited = {
  schema: "federalis-ch67-overlay/1", pin: PINS.ch67, pr: 354, branch: "claude/chamber-stories-lawbook-1218",
  base: "1a05550fe7d56157602e775a67295b3f81260a7a", isolatedOutput: "dist/ChamberV846 (standalone CH67 build; CH68 uses dist/ChamberV847)",
  overlay: ch67Files, switches: "?ch67s=A|B|off (Stories, Alt+Shift+J), ?ch67l=A|B|off (Laws, Alt+Shift+M)", default: "off",
  provisionalPreference: "Laws A / Stories B preferred provisionally by the reviewer; all variants retained and default stays off"
};
fs.writeFileSync(path.join(DEST, "CH67-INHERITED.json"), JSON.stringify(ch67Inherited, null, 2) + "\n");

// 2) Package-only CH68 corrections to the copied CH65 layers (production sources stay exactly as committed).
let elec = fs.readFileSync(path.join(GAME, "src", "elections.js"), "utf8").replace(/\r\n/g, "\n");
elec = patchOnce(elec,
  'const nom = C.nom[me.p], prim = C.out === "primary", nxo = calOn() ? calNext(k) : null;',
  'const nom = C.nom[me.p], prim = C.out === "primary", nxo = calOn() ? (typeof nextBallotYr === "function" ? nextBallotYr(k) : calNext(k)) : null;',
  "CH19 lost-campaign card next year");
elec = patchOnce(elec,
  'const nom = G.camp.nom[G.me.p], nxo = calOn() ? calNext(k) : null;',
  'const nom = G.camp.nom[G.me.p], nxo = calOn() ? (typeof nextBallotYr === "function" ? nextBallotYr(k) : calNext(k)) : null;',
  "CH19 office brief next year");
elec = patchOnce(elec,
  '<span class="el-kicker">Ballot status</span><h2>On the ballot</h2></div><span class="el-chip el-ok">Filed</span></header><p class="el-ballot-line"><b>${esc(elOfficeName(k))}</b> · ${esc(elDay(C.yr))} · ${esc(bal)}</p>',
  '<span class="el-kicker">${C.ph === "prim" ? "Primary ballot status" : "Ballot status"}</span><h2>${C.ph === "prim" ? "On the primary ballot" : "On the November ballot"}</h2></div><span class="el-chip el-ok">Filed</span></header><p class="el-ballot-line"><b>${esc(elOfficeName(k))}</b> · ${C.ph === "prim" ? `Primary · Q2 ${C.yr}` : esc(elDay(C.yr))} · ${esc(bal)}</p>',
  "CH19 primary/general ballot status label");
elec = patchOnce(elec,
  'label = C.ind ? "Three-way model: your electoral votes" : "Projected: your party’s electoral votes";',
  'label = C.ind ? "Three-way model: your electoral votes" : pr ? "If nominated: projected electoral votes for your party" : "Projected: your party’s electoral votes";',
  "CH19 presidential primary poll label");
elec = patchOnce(elec,
  '<span class="el-live-dot ${win ? "is-up" : "is-down"}">${win ? "Ahead" : "Behind"}</span>',
  '${pr ? `<span class="el-live-dot">Polling if nominated</span>` : `<span class="el-live-dot ${win ? "is-up" : "is-down"}">${win ? "Ahead" : "Behind"}</span>`}',
  "CH19 primary poll badge");
elec = patchOnce(elec,
  '<div><dt>Polling</dt><dd>${poll ?',
  '<div><dt>${C && C.ph === "prim" && C.ind !== me ? "Polling if nominated" : "Polling"}</dt><dd>${poll ?',
  "CH19 operations polling metric label");
fs.writeFileSync(path.join(GAME, "src", "elections.js"), elec);
let race = fs.readFileSync(path.join(GAME, "src", "raceview.js"), "utf8").replace(/\r\n/g, "\n");
const cdCount = count(race, "cdView()");
if (cdCount < 1) fail("CH56 cdView call count changed: " + cdCount);
race = race.split("cdView()").join("rkCdView()");
const raceAnchor = 'const rkRaceName=C=>`${C.yr} ${KN[C.k]||"race"}`;';
race = patchOnce(race, raceAnchor,
  raceAnchor + '\n// CH68: the CH56 views show the filed-status card (production cdView) with phase-accurate wording in a primary.\nconst rkCdView=()=>{const h=typeof cdView==="function"?cdView():"";const C=G.camp;return !C||C.ph!=="prim"?h:h.replace("On the ballot:","On the primary ballot:").replace(/You filed for the (\\d{4}) election\\./,"You filed for the $1 primary.")};',
  "CH56 primary cdView helper");
fs.writeFileSync(path.join(GAME, "src", "raceview.js"), race);

// 3) Compose index.html: CH67 layer loads after CH63 and before CH57/CH61-R1/CH65-R1.
let idx = fs.readFileSync(path.join(GAME, "index.html"), "utf8").replace(/\r\n/g, "\n");
idx = patchOnce(idx, '<link rel="stylesheet" href="src/chamber-ch63.css">', '<link rel="stylesheet" href="src/chamber-ch63.css">\n<link rel="stylesheet" href="src/chamber-ch67.css">', "CH67 css anchor");
idx = patchOnce(idx, '<script src="src/chamber-ch63.js"></script>', '<script src="src/chamber-ch63.js"></script>\n<script src="src/chamber-ch67.js"></script>', "CH67 js anchor");
fs.writeFileSync(path.join(GAME, "index.html"), idx);

// 4) Launcher, notes and manifest.
const newModes = [
  { id: "stories-a", label: "Stories A · Case workbench", query: "Game/index.html?ch67s=A", note: "CH67 Stories workbench: file list left, selected decision and record right." },
  { id: "stories-b", label: "Stories B · Agenda", query: "Game/index.html?ch67s=B", note: "CH67 Stories agenda: live decisions on cards with world chronology alongside." },
  { id: "laws-a", label: "Laws A · Register", query: "Game/index.html?ch67l=A", note: "CH67 Lawbook register: status chips, dense table, provisions and history pane." },
  { id: "laws-b", label: "Laws B · Statute book", query: "Game/index.html?ch67l=B", note: "CH67 Lawbook statute book: status rail, chapters by year, expandable laws." },
  { id: "provisional-combined", label: "Provisional · Laws A + Stories B", query: "Game/index.html?ch67l=A&ch67s=B", note: "Reviewer's provisional preference; not selected automatically and not a release choice." }
];
const modes = [...ch65Man.modes, ...newModes];
const launch = fs.readFileSync(path.join(SRC, "LAUNCH.html"), "utf8").replace(/\r\n/g, "\n");
fs.writeFileSync(path.join(DEST, "LAUNCH.html"), launch);
const startPath = path.join(DEST, "START HERE.html");
let start = fs.readFileSync(startPath, "utf8");
const startNote = '<section class="lock" aria-label="CH68 combined successor"><small>INTERNAL COMPARISON — NOT AN APPROVED RELEASE</small><p>CH68 combines the CH65 package with CH66 election lifecycle mechanics and the CH67 Stories/Laws workspaces in one isolated candidate build. Open <code>LAUNCH.html</code> to choose one of 21 modes, or open <code>Game/index.html</code> for the all-off default. Laws A and Stories B are preferred provisionally; nothing is selected automatically. See <code>CH68-MANIFEST.json</code>.</p></section>';
if (start.includes('aria-label="CH68 combined successor"')) fail("START HERE already has CH68 note");
start = start.includes("</main>") ? start.replace("</main>", startNote + "</main>") : start.replace("</body>", startNote + "</body>");
fs.writeFileSync(startPath, start);
fs.writeFileSync(path.join(DEST, "INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt"),
  "INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE\nBranch: freebuff/ch68-combined-successor-1218\nBase: #353 CH65 45343068927caf75cd3f88b5952b7fbe9fad7aa0\nIncludes CH66 #355 a0131f98988112475cf1d1e230192e51ea3d0f32 election lifecycle mechanics, CH67 #354 54a32f6c80e8f57573a4ba5810e571878ca22ff5 Stories/Laws workspaces (Laws A / Stories B preferred provisionally, all variants retained), and CH68 package-only CH19/CH56 phase-label corrections. All overlays default off. Open LAUNCH.html or Game/index.html. See CH68-MANIFEST.json.\n");

const ch66Src = ["src/calendar.js", "src/candidacy.js", "src/econui.js", "src/grassroots.js", "src/help.js", "src/hq.js", "src/sim.js"];
const ch66Delta = {};
for (const f of ch66Src) ch66Delta[f] = { sha256: shaText(path.join(ROOT, f)), sourcePin: PINS.ch66 };
const rules = [
  ["CH65 16 modes preserved in manifest", ch65Man.modes.every(m => modes.some(x => x.id === m.id && x.query === m.query)) && modes.length === 21],
  ["Default mode is all overlays off", modes.find(m => m.id === "default").query === "Game/index.html"],
  ["CH67 overlay present", ["src/chamber-ch67.js", "src/chamber-ch67.css"].every(f => fs.existsSync(path.join(GAME, f)))],
  ["CH67 loads after CH63", idx.indexOf("src/chamber-ch63.js") < idx.indexOf("src/chamber-ch67.js")],
  ["CH67 loads before CH61-R1 and CH65-R1", idx.indexOf("src/chamber-ch67.js") < idx.indexOf("src/ch61-r1.js") && idx.indexOf("src/chamber-ch67.js") < idx.indexOf("src/ch65-r1.js")],
  ["CH65-R1 stays last comparison layer", idx.indexOf("src/ch61-r1.js") < idx.indexOf("src/ch65-r1.js")],
  ["CH66 elect() mechanics present in candidate", fs.readFileSync(path.join(GAME, "src", "sim.js"), "utf8").includes('G.run=G.off>=0?"seat":"none"')],
  ["CH66 nextBallotYr present in candidate", fs.readFileSync(path.join(GAME, "src", "calendar.js"), "utf8").includes("function nextBallotYr(")],
  ["CH66 hq overrides present in candidate", fs.readFileSync(path.join(GAME, "src", "hq.js"), "utf8").includes("const platCountH=")],
  ["CH19 stale next year fixed in package", elec.includes("nextBallotYr(k) : calNext(k)") && elec.includes("On the primary ballot") && elec.includes("Polling if nominated")],
  ["CH19 primary poll badge removed", elec.includes("pr ? `<span class=\"el-live-dot\">Polling if nominated</span>`")],
  ["CH56 primary ballot wording fixed in package", race.includes("On the primary ballot:") && race.includes("rkCdView()")],
  ["CH67 standalone output isolated from CH65", fs.readFileSync(path.join(ROOT, "tools/qa/comparison-v8_4_5/build.py"), "utf8").includes("Path('dist/ChamberV846')")],
  ["no nested ZIP in candidate", (function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).every(e => e.isDirectory() ? walk(path.join(d, e.name)) : !/\.zip$/i.test(e.name)); })(DEST)]
];
for (const [label, ok] of rules) if (!ok) fail("compatibility rule failed: " + label);

const manifest = {
  schema: "federalis-ch68-combined-successor/1",
  name: "Federalis Combined Successor Candidate CH68 (internal)",
  label: "INTERNAL COMPARISON — NOT AN APPROVED RELEASE",
  branch: "freebuff/ch68-combined-successor-1218",
  base: { commit: PINS.baseCh65, pr: 353, role: "CH65 consolidated desktop comparison" },
  pinned: {
    ch65: { commit: PINS.baseCh65, pr: 353 },
    ch67: { commit: PINS.ch67, pr: 354, branch: "claude/chamber-stories-lawbook-1218", role: "Stories A/B and Laws A/B workspaces; provisional preference Laws A / Stories B; all variants retained; standalone output isolated to dist/ChamberV846" },
    ch66: { commit: PINS.ch66, pr: 355, branch: "freebuff/chamber-election-lifecycle-1218", role: "Election lifecycle and campaign honesty mechanics (intentional production mechanics delta)" },
    ch63: { commit: PINS.ch63, pr: 350 }, ch61R1: { commit: PINS.ch61R1, pr: 349 }
  },
  ch66MechanicsDelta: {
    note: "Intentional mechanics/text corrections from CH66 live in production src/ and are rebuilt into Game/src; they are not a visual-only layer. Default/off parity with CH65 is therefore checked for structure/state purity, not byte-identical text in corrected campaign states.",
    files: ch66Delta
  },
  ch67Layer: { inherited: ch67Inherited, loadOrder: "after CH63 CSS/JS, before CH61-R1 and CH65-R1", standaloneIsolation: "dist/ChamberV846" },
  ch68Corrections: [
    { id: "ch19-next-ballot-year-after-loss", issue: "CH19 A/B/C said 'next on the ballot in 2028' after a 2028 primary loss", fix: "Package copy of src/elections.js uses nextBallotYr(k) for the next cycle after a lost campaign (2030 after 2028)" },
    { id: "ch19-primary-ballot-poll-labels", issue: "CH19 A/B/C showed 'On the ballot' and an unqualified 'Ahead/Behind' poll badge during a primary", fix: "Primary ballot status reads 'On the primary ballot' with primary date; poll badge reads 'Polling if nominated'; C metric reads 'Polling if nominated'; presidential poll label is conditional" },
    { id: "ch56-primary-ballot-label", issue: "CH56 A/B/C kept the old 'On the ballot: ... You filed for the 2028 election' wording in a primary", fix: "Package copy of src/raceview.js wraps cdView in a primary and labels the card 'On the primary ballot' / 'filed for the primary'" }
  ],
  defaultOff: {
    rule: "With no query or setting, all CH65/CH67 overlays are off; CH68 does not select a winner.",
    switches: { ...ch65Man.defaultOff.switches, ch67Stories: "?ch67s=A|B|off or Alt+Shift+J", ch67Laws: "?ch67l=A|B|off or Alt+Shift+M" }
  },
  modes,
  launcher: { file: "LAUNCH.html", sha256: shaText(path.join(DEST, "LAUNCH.html")), modes: modes.length },
  files: { "index.html": shaText(path.join(GAME, "index.html")), "LAUNCH.html": shaText(path.join(DEST, "LAUNCH.html")), ...ch67Files, "src/elections.js": shaText(path.join(GAME, "src", "elections.js")), "src/raceview.js": shaText(path.join(GAME, "src", "raceview.js")), "CH67-INHERITED.json": shaText(path.join(DEST, "CH67-INHERITED.json")) },
  compatibility: rules.map(([rule, ok]) => ({ rule, result: ok ? "compatible" : "failed" })),
  provenanceMethod: "Reuses the verified CH65 build (rebuilt from production sources so CH66 mechanics are present), adds the pinned CH67 overlay hashes verified against 54a32f6c8, applies recorded package-only single-match patches, and writes CH68-MANIFEST.json. Earlier package ZIPs, receipts and pins are untouched."
};
fs.writeFileSync(path.join(DEST, "CH68-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ built: DEST, manifest: "CH68-MANIFEST.json", modes: modes.length, indexSha256: manifest.files["index.html"], ch67Files: Object.keys(ch67Files).length }, null, 2));
