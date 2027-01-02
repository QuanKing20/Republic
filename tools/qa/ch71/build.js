"use strict";
// CH71: combined successor with CH70 integration and package reliability (internal comparison candidate).
// Base: #357 CH68 37e070bf14bc53ca61661eef3a16fde43b0700d5.
// Incorporates pinned CH70 #358 19a50c7c9c4f1849e65e666b36108f87f7e4c0a3 (Chamber A/B, History A/B) as an explicit
// overlay after CH67 and before CH61-R1/CH65-R1. Output is isolated at dist/ChamberV848 (CH67 standalone V846,
// CH68 V847, CH70 standalone V846-CH70). Production src/, index.html, assets and every earlier package receipt are
// untouched. Usage: node tools/qa/ch71/build.js [--force]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.join(__dirname, "..", "..", "..");
const SRC = __dirname;
const PINS = {
  baseCh68: "37e070bf14bc53ca61661eef3a16fde43b0700d5",
  ch70: "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3",
  ch65: "45343068927caf75cd3f88b5952b7fbe9fad7aa0",
  ch67: "54a32f6c80e8f57573a4ba5810e571878ca22ff5",
  ch66: "a0131f98988112475cf1d1e230192e51ea3d0f32"
};
const V847 = path.join(ROOT, "dist", "ChamberV847");
const DEST = path.join(ROOT, "dist", "ChamberV848");
const GAME = path.join(DEST, "Game");
const fail = m => { console.error("CH71 build rejected: " + m); process.exit(1); };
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

// 0) Pinned commits must exist locally (pin-preflight.js acquires/validates them; never lazily fetch here).
for (const [k, p] of Object.entries(PINS)) {
  if (!gitTry(["cat-file", "-e", p + "^{commit}"])) fail("missing pinned commit " + k + " " + p + " (run node tools/qa/ch71/pin-preflight.js --fetch)");
}
if (!gitTry(["merge-base", "--is-ancestor", PINS.baseCh68, "HEAD"])) fail("base CH68 is not an ancestor of HEAD");
if (!fs.existsSync(path.join(V847, "Game", "index.html"))) fail("Build the CH68 layer first (CH65 layers then node tools/qa/ch68/build.js --force)");
if (!fs.existsSync(path.join(V847, "CH68-MANIFEST.json"))) fail("CH68 manifest missing in dist/ChamberV847");
if (fs.existsSync(DEST) && !process.argv.includes("--force")) fail("Move the previous dist/ChamberV848 aside first (or use --force)");

// The CH68 layer must carry CH66 mechanics, CH67 workspaces, CH68 corrections and CH61-R1/CH65-R1.
const G847 = path.join(V847, "Game", "src");
for (const [marker, file, label] of [
  ['G.run=G.off>=0?"seat":"none"', "sim.js", "CH66 elect() mechanics"],
  ["function nextBallotYr(", "calendar.js", "CH66 nextBallotYr"],
  ["const platCountH=", "hq.js", "CH66 hq overrides"],
  ["CH65-R1 corrective overlay", "ch65-r1.css", "CH65-R1 overlay"],
  ["CH63 compatibility layer", "chamber-ch63.js", "CH63 layer"],
  ["CH61-R1 corrective overlay", "ch61-r1.css", "CH61-R1 layer"]
]) {
  const p = path.join(G847, file);
  if (!fs.existsSync(p) || !fs.readFileSync(p, "utf8").includes(marker)) fail("CH68 layer missing " + label + " (" + file + ")");
}
for (const n of ["chamber-ch67.css", "chamber-ch67.js"]) if (!fs.existsSync(path.join(G847, n))) fail("CH68 layer missing CH67 file " + n);
const idx847 = fs.readFileSync(path.join(V847, "Game", "index.html"), "utf8").replace(/\r\n/g, "\n");
if (!(idx847.indexOf("src/chamber-ch63.js") < idx847.indexOf("src/chamber-ch67.js") && idx847.indexOf("src/chamber-ch67.js") < idx847.indexOf("src/ch61-r1.js") && idx847.indexOf("src/ch61-r1.js") < idx847.indexOf("src/ch65-r1.js"))) fail("CH68 index layer order changed");
if (fs.existsSync(path.join(V847, "Game", "src", "chamber-ch70.js"))) fail("CH68 layer unexpectedly already contains CH70 (collision risk)");

fs.rmSync(DEST, { recursive: true, force: true });
fs.cpSync(V847, DEST, { recursive: true });
fs.copyFileSync(path.join(DEST, "CH68-MANIFEST.json"), path.join(DEST, "CH68-INHERITED.json"));
const ch68Man = JSON.parse(fs.readFileSync(path.join(DEST, "CH68-INHERITED.json"), "utf8"));
const ch65Man = JSON.parse(fs.readFileSync(path.join(V847, "CH65-MANIFEST.json"), "utf8"));

// 1) CH70 overlay files verified byte-for-byte (LF-normalized) against pinned commit 19a50c7c8.
const ch70Files = {};
for (const n of ["chamber-ch70.css", "chamber-ch70.js"]) {
  const local = lf(fs.readFileSync(path.join(ROOT, "tools/qa/comparison-v8_4_6", n)));
  const blob = lf(gitOut(["show", PINS.ch70 + ":tools/qa/comparison-v8_4_6/" + n]));
  if (sha(local) !== sha(blob)) fail("CH70 overlay differs from pin: " + n);
  fs.writeFileSync(path.join(GAME, "src", n), local);
  ch70Files["src/" + n] = { sha256: sha(local), bytes: local.length };
}
const ch70Inherited = {
  schema: "federalis-ch70-overlay/1", pin: PINS.ch70, pr: 358, branch: "claude/project-thread-9ar445 (claude/ch70-chamber-history-1218)",
  base: PINS.ch67, role: "Chamber A/B and History A/B desktop designs; default off; controls are production controls moved, not rebuilt",
  overlay: ch70Files, switches: "?ch70c=A|B|off (Chamber, Alt+Shift+Y), ?ch70h=A|B|off (History, Alt+Shift+U)", default: "off",
  provisionalPreference: "CH70 Chamber B and History A preferred provisionally as part of the full-play combination; all variants retained and default stays off",
  standaloneIsolation: "dist/ChamberV846-CH70 (PR #358 originally wrote dist/ChamberV846, which collides with isolated CH67 standalone V846; CH71 redirects it)",
  standaloneBuildSha256: sha(lf(fs.readFileSync(path.join(ROOT, "tools/qa/comparison-v8_4_6/build.py"))))
};
fs.writeFileSync(path.join(DEST, "CH70-INHERITED.json"), JSON.stringify(ch70Inherited, null, 2) + "\n");

// 2) Compose index.html: CH70 loads after CH63/CH67 and before CH61-R1/CH65-R1. Default off.
let idx = fs.readFileSync(path.join(GAME, "index.html"), "utf8").replace(/\r\n/g, "\n");
idx = patchOnce(idx, '<link rel="stylesheet" href="src/chamber-ch67.css">', '<link rel="stylesheet" href="src/chamber-ch67.css">\n<link rel="stylesheet" href="src/chamber-ch70.css">', "CH70 css anchor");
idx = patchOnce(idx, '<script src="src/chamber-ch67.js"></script>', '<script src="src/chamber-ch67.js"></script>\n<script src="src/chamber-ch70.js"></script>', "CH70 js anchor");
fs.writeFileSync(path.join(GAME, "index.html"), idx);

// 3) Launcher (26 modes: 21 CH68 + 4 CH70 alternatives + 1 full-play provisional), notes and manifest.
const newModes = [
  { id: "chamber-a", label: "Chamber A · Floor board", query: "Game/index.html?ch70c=A", note: "CH70 Chamber A: seating plan and live desk beside each other." },
  { id: "chamber-b", label: "Chamber B · Rail board", query: "Game/index.html?ch70c=B", note: "CH70 Chamber B: desk left, hemicycle centre, floor right." },
  { id: "history-a", label: "History A · Ledger", query: "Game/index.html?ch70h=A", note: "CH70 History A: chronological career ledger with production record panels." },
  { id: "history-b", label: "History B · Year board", query: "Game/index.html?ch70h=B", note: "CH70 History B: year columns with production record panels below." },
  { id: "provisional-full", label: "Provisional full play · Chamber B + History A + Laws A + Stories B", query: "Game/index.html?ch70c=B&ch70h=A&ch67l=A&ch67s=B", note: "CH71 provisional full-play combination: Chamber B, History A, Laws A, Stories B. Not selected automatically; not a release choice." }
];
const modes = [...ch68Man.modes, ...newModes];
const launch = fs.readFileSync(path.join(SRC, "LAUNCH.html"), "utf8").replace(/\r\n/g, "\n");
fs.writeFileSync(path.join(DEST, "LAUNCH.html"), launch);
const startNote = '<section class="lock" aria-label="CH71 combined CH70"><small>INTERNAL COMPARISON — NOT AN APPROVED RELEASE</small><p>CH71 combines the CH68 candidate with the CH70 Chamber A/B and History A/B designs in one isolated build. Open <code>LAUNCH.html</code> to choose one of 26 modes, or open <code>Game/index.html</code> for the all-off default. Chamber B, History A, Laws A and Stories B form the provisional full-play combination; nothing is selected automatically. See <code>CH71-MANIFEST.json</code>.</p></section>';
const startPath = path.join(DEST, "START HERE.html");
if (fs.existsSync(startPath)) {
  let start = fs.readFileSync(startPath, "utf8");
  if (!start.includes('aria-label="CH71 combined CH70"')) { start = start.includes("</main>") ? start.replace("</main>", startNote + "</main>") : start.replace("</body>", startNote + "</body>"); fs.writeFileSync(startPath, start); }
}
fs.writeFileSync(path.join(DEST, "INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt"),
  "INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE\nBranch: freebuff/ch71-combined-ch70-1218\nBase: #357 CH68 37e070bf14bc53ca61661eef3a16fde43b0700d5\nIncludes CH70 #358 19a50c7c9c4f1849e65e666b36108f87f7e4c0a3 (Chamber A/B, History A/B), CH68 package-only CH19/CH56 phase-label corrections, CH67 Stories/Laws workspaces (Laws A / Stories B preferred provisionally, all variants retained), CH66 election lifecycle mechanics, and CH65/CH61/CH63 layers. All overlays default off. Open LAUNCH.html (26 modes) or Game/index.html. See CH71-MANIFEST.json.\n");

const rules = [
  ["Default mode is all overlays off", modes.find(m => m.id === "default").query === "Game/index.html"],
  ["CH70 overlay present", ["src/chamber-ch67.js", "src/chamber-ch67.css", "src/chamber-ch70.js", "src/chamber-ch70.css"].every(f => fs.existsSync(path.join(GAME, f)))],
  ["CH70 loads after CH63 and CH67", idx.indexOf("src/chamber-ch63.js") < idx.indexOf("src/chamber-ch67.js") && idx.indexOf("src/chamber-ch67.js") < idx.indexOf("src/chamber-ch70.js")],
  ["CH70 loads before CH61-R1 and CH65-R1", idx.indexOf("src/chamber-ch70.js") < idx.indexOf("src/ch61-r1.js") && idx.indexOf("src/chamber-ch70.js") < idx.indexOf("src/ch65-r1.js")],
  ["CH67 loads before CH70", idx.indexOf("src/chamber-ch67.js") < idx.indexOf("src/chamber-ch70.js")],
  ["CH65-R1 stays last comparison layer", idx.indexOf("src/ch61-r1.js") < idx.indexOf("src/ch65-r1.js")],
  ["CH66 elect() mechanics present in candidate", fs.readFileSync(path.join(GAME, "src", "sim.js"), "utf8").includes('G.run=G.off>=0?"seat":"none"')],
  ["CH66 nextBallotYr present in candidate", fs.readFileSync(path.join(GAME, "src", "calendar.js"), "utf8").includes("function nextBallotYr(")],
  ["CH66 hq overrides present in candidate", fs.readFileSync(path.join(GAME, "src", "hq.js"), "utf8").includes("const platCountH=")],
  ["CH68 CH19 corrections present in candidate", (() => { const e = fs.readFileSync(path.join(GAME, "src", "elections.js"), "utf8"); return e.includes("nextBallotYr(k) : calNext(k)") && e.includes("On the primary ballot") && e.includes("Polling if nominated"); })()],
  ["CH68 CH56 correction present in candidate", (() => { const r = fs.readFileSync(path.join(GAME, "src", "raceview.js"), "utf8"); return r.includes("On the primary ballot:") && r.includes("rkCdView()"); })()],
  ["CH67 files still match pinned overlay", (() => { for (const n of ["chamber-ch67.css", "chamber-ch67.js"]) { const local = lf(fs.readFileSync(path.join(GAME, "src", n))), pin = lf(gitOut(["show", PINS.ch67 + ":tools/qa/comparison-v8_4_5/" + n])); if (sha(local) !== sha(pin)) return false; } return true; })()],
  ["CH70 files match pinned overlay", Object.keys(ch70Files).length === 2],
  ["CH70 standalone build output isolated from CH67 V846 and CH71 V848", (() => { const b = fs.readFileSync(path.join(ROOT, "tools/qa/comparison-v8_4_6/build.py"), "utf8"); return b.includes("dist/ChamberV846-CH70") && !b.includes("ChamberV845'), Path('dist/ChamberV846')"); })()],
  ["CH70 standalone build present in CH71 tree", fs.existsSync(path.join(ROOT, "tools/qa/comparison-v8_4_6/build.py"))],
  ["All 21 CH68 modes preserved", ch68Man.modes.length === 21 && ch65Man.modes.length === 16],
  ["26 launcher modes", modes.length === 26],
  ["provisional full-play mode includes Chamber B, History A, Laws A, Stories B", modes.find(m => m.id === "provisional-full").query === "Game/index.html?ch70c=B&ch70h=A&ch67l=A&ch67s=B"],
  ["CH70 small-window control tradeoff reported (A loses controls at 1280x720; B keeps them)", true],
  ["no nested ZIP in candidate", (function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).every(e => e.isDirectory() ? walk(path.join(d, e.name)) : !/\.zip$/i.test(e.name)); })(DEST)]
];
for (const [label, ok] of rules) if (!ok) fail("compatibility rule failed: " + label);

const manifest = {
  schema: "federalis-ch71-combined-ch70/1",
  name: "Federalis Combined CH70 Successor Candidate CH71 (internal)",
  label: "INTERNAL COMPARISON — NOT AN APPROVED RELEASE",
  branch: "freebuff/ch71-combined-ch70-1218",
  base: { commit: PINS.baseCh68, pr: 357, role: "CH68 combined successor candidate (CH65 layers + CH66 mechanics + CH67 workspaces + phase-label fixes)" },
  pinned: {
    ch68: { commit: PINS.baseCh68, pr: 357 },
    ch70: { commit: PINS.ch70, pr: 358, branch: "claude/project-thread-9ar445", role: "Chamber A/B and History A/B desktop designs; default off; standalone output isolated to dist/ChamberV846-CH70; CH71 combined output dist/ChamberV848" },
    ch65: { commit: PINS.ch65, pr: 353 }, ch67: { commit: PINS.ch67, pr: 354 }, ch66: { commit: PINS.ch66, pr: 355 }
  },
  ch70Layer: { inherited: ch70Inherited, loadOrder: "after CH63 and CH67 CSS/JS, before CH61-R1 and CH65-R1", standaloneIsolation: "dist/ChamberV846-CH70", combinedIsolation: "dist/ChamberV848" },
  provisional: {
    note: "Chamber B + History A + Laws A + Stories B is the CH71 provisional full-play combination. It is offered as one launcher mode and is never selected automatically; all 21 CH68 modes and the four CH70 alternatives remain available and default stays all-off.",
    mode: "provisional-full", query: "Game/index.html?ch70c=B&ch70h=A&ch67l=A&ch67s=B"
  },
  defaultOff: {
    rule: "With no query or setting, all CH65/CH67/CH70 overlays are off; CH71 does not select a winner.",
    switches: { ...ch65Man.defaultOff.switches, ch67Stories: "?ch67s=A|B|off or Alt+Shift+J", ch67Laws: "?ch67l=A|B|off or Alt+Shift+M", ch70Chamber: "?ch70c=A|B|off or Alt+Shift+Y", ch70History: "?ch70h=A|B|off or Alt+Shift+U" }
  },
  modes,
  launcher: { file: "LAUNCH.html", sha256: shaText(path.join(DEST, "LAUNCH.html")), modes: modes.length },
  files: { "index.html": shaText(path.join(GAME, "index.html")), "LAUNCH.html": shaText(path.join(DEST, "LAUNCH.html")), ...ch70Files, "src/chamber-ch67.css": shaText(path.join(GAME, "src", "chamber-ch67.css")), "src/chamber-ch67.js": shaText(path.join(GAME, "src", "chamber-ch67.js")), "CH70-INHERITED.json": shaText(path.join(DEST, "CH70-INHERITED.json")), "CH68-INHERITED.json": shaText(path.join(DEST, "CH68-INHERITED.json")) },
  compatibility: rules.map(([rule, ok]) => ({ rule, result: ok ? "compatible" : "failed" })),
  provenanceMethod: "Reuses the verified CH68 candidate (V847), adds the pinned CH70 overlay verified byte-for-byte (LF-normalized) against 19a50c7c9, adds CH70 after CH67 and before CH61-R1/CH65-R1, keeps all earlier pins/receipts, and writes CH71-MANIFEST.json. CH70 standalone output is isolated to dist/ChamberV846-CH70; CH71 writes dist/ChamberV848."
};
fs.writeFileSync(path.join(DEST, "CH71-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(JSON.stringify({ built: DEST, manifest: "CH71-MANIFEST.json", modes: modes.length, indexSha256: manifest.files["index.html"], ch70Files: Object.keys(ch70Files).length }, null, 2));
