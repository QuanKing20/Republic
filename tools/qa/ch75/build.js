"use strict";
// CH75: isolated opt-in portrait-identity comparison candidate (V8.4.9-PORTRAIT). Output: dist/V849-PORTRAIT (never dist/Republic or any earlier package).
// Base: the CH73 package (--base=dist/ChamberV849/Game, exact manifest/schema/pin/hash checks) or, with --clean, a copy of the repository runtime
// Production src/, tests/harness.js and every pinned layer are untouched: the overlay is added
// to the COPY, loads last, and does nothing unless ?pid75=1 or ?pid75=full is present.
// Usage: node tools/qa/ch75/build.js --base=dist/ChamberV849/Game [--force] [--no-preflight]   |   --clean [--force]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.join(__dirname, "..", "..", "..");
const DEST = path.join(ROOT, "dist", "V849-PORTRAIT"), GAME = path.join(DEST, "Game");
const fail = m => { console.error("CH75 build rejected: " + m); process.exit(1); };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const lf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
const count = (s, t) => s.split(t).length - 1;
const arg = n => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3);
function patchOnce(text, anchor, insert, label) { const n = count(text, anchor); if (n !== 1) fail(`patch ${label}: expected 1 match, found ${n}`); return text.replace(anchor, () => insert); }
if (fs.existsSync(DEST) && !process.argv.includes("--force")) fail("dist/V849-PORTRAIT exists (use --force)");
// CH77: the base is chosen EXPLICITLY and fail-closed. Earlier builds took the first CH*-MANIFEST.json beside the base, which in a CH73 tree is the historical CH65 manifest
// (16 modes), silently dropping ten modes. Now: exact manifest file, exact schema, exact CH71 pin, exact mode count/ids, and every recorded file hash must match the base bytes.
const EXPECT = { manifest: "CH73-MANIFEST.json", schema: "republic-ch73-package-gate-keyboard/1", pin: "8a1966860a54d6123f6b14f7053307e36a4493be", modes: 26, defaultQuery: "Game/index.html" };
const baseArg = arg("base"), clean = process.argv.includes("--clean");
if (!baseArg && !clean) fail("choose a base: --base=dist/ChamberV849/Game (the CH73 package) or --clean (clean repository runtime, 2 portrait modes only)");
const baseDir = baseArg ? path.resolve(ROOT, baseArg) : null;
let baseMan = null, baseKind = "clean repository runtime (no CH65-CH73 layers)", ignored = [], preflight = "not applicable (clean runtime)";
if (baseDir) {
  if (!fs.existsSync(path.join(baseDir, "index.html"))) fail("base has no index.html: " + baseDir);
  const pkg = path.dirname(baseDir), mp = path.join(pkg, arg("manifest") || EXPECT.manifest);
  if (!fs.existsSync(mp)) fail("exact manifest not found: " + mp);
  try { baseMan = JSON.parse(fs.readFileSync(mp, "utf8")); } catch (e) { fail("manifest unreadable: " + e.message); }
  if (baseMan.schema !== EXPECT.schema) fail("manifest schema " + baseMan.schema + " is not " + EXPECT.schema);
  if (!baseMan.base || baseMan.base.commit !== EXPECT.pin) fail("manifest base pin " + (baseMan.base && baseMan.base.commit) + " is not " + EXPECT.pin);
  if (!Array.isArray(baseMan.modes) || baseMan.modes.length !== EXPECT.modes || new Set(baseMan.modes.map(m => m.id)).size !== EXPECT.modes) fail("manifest does not list exactly " + EXPECT.modes + " distinct modes");
  const dm = baseMan.modes.find(m => m.id === "default"); if (!dm || dm.query !== EXPECT.defaultQuery) fail("manifest default mode is not the all-off page");
  for (const [rel, want] of Object.entries(baseMan.files || {})) {
    const f = /^(LAUNCH\.html|CH\d+-.*\.json)$/.test(rel) ? path.join(pkg, rel) : path.join(baseDir, rel);
    if (!fs.existsSync(f)) fail("manifest file missing in base: " + rel);
    const w = typeof want === "string" ? want : want.sha256;
    if (sha(lf(fs.readFileSync(f))) !== w) fail("base file differs from its manifest hash: " + rel);
  }
  // Every other manifest beside the base is a historical layer: recorded, never read for modes.
  ignored = fs.readdirSync(pkg).filter(f => /^CH\d+-MANIFEST\.json$/.test(f) && f !== path.basename(mp));
  // Fail-closed pin preflight (CH73): the pinned build-chain commits and blobs must be present. Skipped only with an explicit flag, and recorded.
  if (process.argv.includes("--no-preflight")) preflight = "SKIPPED by --no-preflight";
  else {
    const r = cp.spawnSync("node", [path.join(ROOT, "tools/qa/ch73/pin-preflight.js")], { cwd: ROOT, encoding: "utf8", env: { ...process.env, GIT_NO_LAZY_FETCH: "1" } });
    if (r.status !== 0) fail("CH73 pin preflight failed:\n" + (r.stdout + r.stderr).split("\n").slice(-8).join("\n"));
    preflight = (r.stdout.trim().split("\n").pop() || "ok");
  }
  baseKind = "CH73 package " + path.relative(ROOT, baseDir) + " (" + baseMan.schema + ", " + baseMan.modes.length + " modes)";
}
fs.rmSync(DEST, { recursive: true, force: true }); fs.mkdirSync(GAME, { recursive: true });
if (baseDir) fs.cpSync(baseDir, GAME, { recursive: true });
else {
  fs.copyFileSync(path.join(ROOT, "index.html"), path.join(GAME, "index.html"));
  fs.cpSync(path.join(ROOT, "src"), path.join(GAME, "src"), { recursive: true });
  fs.cpSync(path.join(ROOT, "assets"), path.join(GAME, "assets"), { recursive: true, filter: s => s !== path.join(ROOT, "assets", "portraits_wip") });
}
// Overlay files, LF-normalized.
const files = {}, changed = {};
const baseSha = rel => { const f = path.join(GAME, rel); return fs.existsSync(f) ? sha(lf(fs.readFileSync(f))) : null; };
const before = { "index.html": baseSha("index.html"), "src/screens.js": baseSha("src/screens.js") };
for (const n of ["pid75.js", "pid75.css"]) { const b = lf(fs.readFileSync(path.join(__dirname, "overlay", n))); fs.writeFileSync(path.join(GAME, "src", n), b); files["src/" + n] = { sha256: sha(b), bytes: b.length }; }
// index.html: stylesheet last in <head>, script last before </body> (after main.js and every CH5x-CH7x layer).
let idx = fs.readFileSync(path.join(GAME, "index.html"), "utf8").replace(/\r\n/g, "\n");
idx = patchOnce(idx, "</head>", '<link rel="stylesheet" href="src/pid75.css">\n</head>', "head");
idx = patchOnce(idx, "</body>", '<script src="src/pid75.js"></script>\n</body>', "body");
if (idx.lastIndexOf("src/pid75.js") < idx.lastIndexOf("src/main.js")) fail("overlay must load after main.js");
fs.writeFileSync(path.join(GAME, "index.html"), idx);
changed["index.html"] = { before: before["index.html"], after: baseSha("index.html"), why: "adds src/pid75.css (head) and src/pid75.js (after main.js and every earlier layer)" };
// The chamber-leaders panel invents the id name.length*7+3 for leaders without an id; that is a real person's id. Overlay mode uses a negative id instead.
const sp = path.join(GAME, "src", "screens.js"); let scr = fs.readFileSync(sp, "utf8");
scr = patchOnce(scr, "{...m,id:m.nm.length*7+3}", '{...m,id:(typeof pid75Syn=="function"&&p75On()?pid75Syn(m):m.nm.length*7+3)}', "leaders synthetic id");
fs.writeFileSync(sp, scr);
changed["src/screens.js"] = { before: before["src/screens.js"], after: baseSha("src/screens.js"), why: "leaders panel synthetic id name.length*7+3 -> negative id when the overlay is on (identical behaviour with the switch off)" };
// Launcher.
const modes = [
  ...(baseMan ? baseMan.modes : [{ id: "default", label: "Default · all overlays off", query: "Game/index.html", note: "Exact all-off presentation." }]),
  { id: "portrait-ids", label: "Portrait identity · allocation only", query: "Game/index.html?pid75=1", note: "CH75: one permanent painted face per person, allocated at new game, quarter end and load; never at render. Gaps are drawn and dashed." },
  { id: "portrait-full", label: "Portrait identity + compact People", query: "Game/index.html?pid75=full" + (baseMan ? "&ch70c=B&ch70h=A&ch67l=A&ch67s=B" : ""), note: "CH75 candidate full mode: allocation plus compact People header and filters (more complete cards on the first screen)." }
];
const modeHtml = modes.map(m => `<a class="mode" data-mode="${m.id}" href="${m.query.replace(/&/g, "&amp;")}"><b>${m.label}</b><span>${m.note}</span></a>`).join("\n      ");
fs.writeFileSync(path.join(DEST, "LAUNCH.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Republic — CH77 combined preview</title>
<style>:root{color-scheme:dark}body{margin:0;font:16px/1.45 Georgia,serif;background:#0d131c;color:#edf2f8}.wrap{max-width:1100px;margin:0 auto;padding:28px 22px}h1{margin:0 0 8px;font-size:30px}p{color:#b8c4d4;max-width:90ch}.warning{display:inline-block;padding:5px 9px;border:1px solid #f2d48a;color:#f2d48a;font:700 11px Consolas,monospace}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin:18px 0}a.mode{display:block;padding:14px 15px;background:#151f2c;border:1px solid #2a3a4e;border-radius:8px;color:#edf2f8;text-decoration:none}a.mode:hover,a.mode:focus-visible{border-color:#f2d48a;outline:2px solid #f2d48a;outline-offset:2px}a.mode b{display:block;color:#f2d48a;margin-bottom:4px}a.mode span{color:#b8c4d4;font-size:13px}</style></head><body><div class="wrap">
<span class="warning">INTERNAL COMPARISON — NOT AN APPROVED RELEASE</span><h1>Republic — CH77 combined preview: CH73 + portrait identity</h1>
<p>Base: ${baseKind}. Every switch is off by default. Open one mode; <code>Game/index.html</code> alone is the unchanged default. Desktop Chromium only. Portraits are the existing 100-identity painted library; no new art is claimed.</p>
<main class="grid">
      ${modeHtml}
</main></div></body></html>
`);
fs.writeFileSync(path.join(DEST, "PACKAGE-README.txt"), `Republic — CH77 combined preview: CH73 package + CH75 portrait identity overlay (internal comparison, NOT a release)\nBase: ${baseKind}\n\nOpen LAUNCH.html in desktop Chromium, or Game/index.html (default, every overlay off, identical to the CH73 package).\n${baseMan ? "LAUNCH.html lists 28 modes: the 26 CH73 modes unchanged and in order, then the two portrait modes.\n" : ""}?pid75=1     deterministic portrait allocation (no face is chosen while drawing); it combines with any other switch, e.g. Game/index.html?pid75=1&ch57=B&ch57cat=1\n?pid75=full  the same plus compact People header and filters\nNo new artwork is included: capacity is the 100 existing identities. See CH75-MANIFEST.json (changedSources lists the only two base files that differ) and docs/ch77/.\n`);
const rules = [
  ["overlay loads after main.js", idx.lastIndexOf("src/pid75.js") > idx.lastIndexOf("src/main.js")],
  ["no query = no overlay effect (code is guarded by p75On)", fs.readFileSync(path.join(GAME, "src", "pid75.js"), "utf8").includes("const p75On=")],
  ["leaders patch present", fs.readFileSync(sp, "utf8").includes("pid75Syn(m)")],
  ["no nested ZIP", (function w(d) { return fs.readdirSync(d, { withFileTypes: true }).every(e => e.isDirectory() ? w(path.join(d, e.name)) : !/\.zip$/i.test(e.name)) })(DEST)],
  ["28 modes: the 26 CH73 mode ids first, in order, then the two portrait modes", !baseMan || (modes.length === 28 && baseMan.modes.every((m, i) => modes[i].id === m.id && modes[i].query === m.query) && modes[26].id === "portrait-ids" && modes[27].id === "portrait-full")],
  ["every file of the base other than the two recorded changes and the two overlay files is byte-identical", !baseDir || (function w(d, rel) { return fs.readdirSync(d, { withFileTypes: true }).every(e => { const r = rel ? rel + "/" + e.name : e.name, f = path.join(d, e.name); if (e.isDirectory()) return w(f, r); if (r in changed || r in files) return true; return sha(fs.readFileSync(f)) === sha(fs.readFileSync(path.join(baseDir, r))); }); })(GAME, "")],
  ["portrait catalog untouched", !baseDir ? sha(fs.readFileSync(path.join(GAME, "assets/portraits/index.js"))) === sha(fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"))) : true]
];
for (const [l, ok] of rules) if (!ok) fail("rule failed: " + l);
const head = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT }).toString().trim();
fs.writeFileSync(path.join(DEST, "CH75-MANIFEST.json"), JSON.stringify({ schema: "republic-ch75-portrait/1", base: baseKind, sourceHead: head, baseManifest: baseMan ? { file: EXPECT.manifest, schema: baseMan.schema, pin: baseMan.base.commit, modes: baseMan.modes.length } : null, ignoredHistoricalManifests: ignored, pinPreflight: preflight, changedSources: changed, modes, files, rules: rules.map(([r, ok]) => ({ rule: r, result: ok ? "ok" : "failed" })),
  note: baseDir ? "Built on the CH73 package (dist/ChamberV849) rebuilt from the pinned chain. The base manifest is selected by exact name, schema, pin and file hashes; other CH*-MANIFEST.json files are never read for modes." : "Clean repository runtime: only two portrait modes. Not a combined package." }, null, 2) + "\n");
console.log(JSON.stringify({ built: DEST, base: baseKind, modes: modes.length, head }, null, 2));
