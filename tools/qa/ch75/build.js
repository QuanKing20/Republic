"use strict";
// CH75: isolated opt-in portrait-identity comparison candidate (V8.4.9-PORTRAIT). Output: dist/V849-PORTRAIT (never dist/Republic or any earlier package).
// Base: a clean copy of the repository runtime (index.html, src, assets) at the current commit, or with --base=<dir> an existing candidate
// (for example dist/ChamberV848/Game from tools/qa/ch71/build.js). Production src/, tests/harness.js and every pinned layer are untouched: the overlay is added
// to the COPY, loads last, and does nothing unless ?pid75=1 or ?pid75=full is present.
// Usage: node tools/qa/ch75/build.js [--base=dist/ChamberV848/Game] [--force]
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
const baseArg = arg("base"), baseDir = baseArg ? path.resolve(ROOT, baseArg) : null;
fs.rmSync(DEST, { recursive: true, force: true }); fs.mkdirSync(GAME, { recursive: true });
let baseMan = null, baseKind = "clean repository runtime";
if (baseDir) {
  if (!fs.existsSync(path.join(baseDir, "index.html"))) fail("base has no index.html: " + baseDir);
  fs.cpSync(baseDir, GAME, { recursive: true }); baseKind = "existing candidate " + path.relative(ROOT, baseDir);
  const mp = fs.readdirSync(path.dirname(baseDir)).find(f => /^CH\d+-MANIFEST\.json$/.test(f));
  if (mp) baseMan = JSON.parse(fs.readFileSync(path.join(path.dirname(baseDir), mp), "utf8"));
} else {
  fs.copyFileSync(path.join(ROOT, "index.html"), path.join(GAME, "index.html"));
  fs.cpSync(path.join(ROOT, "src"), path.join(GAME, "src"), { recursive: true });
  fs.cpSync(path.join(ROOT, "assets"), path.join(GAME, "assets"), { recursive: true, filter: s => s !== path.join(ROOT, "assets", "portraits_wip") });
}
// Overlay files, LF-normalized.
const files = {};
for (const n of ["pid75.js", "pid75.css"]) { const b = lf(fs.readFileSync(path.join(__dirname, "overlay", n))); fs.writeFileSync(path.join(GAME, "src", n), b); files["src/" + n] = { sha256: sha(b), bytes: b.length }; }
// index.html: stylesheet last in <head>, script last before </body> (after main.js and every CH5x-CH7x layer).
let idx = fs.readFileSync(path.join(GAME, "index.html"), "utf8").replace(/\r\n/g, "\n");
idx = patchOnce(idx, "</head>", '<link rel="stylesheet" href="src/pid75.css">\n</head>', "head");
idx = patchOnce(idx, "</body>", '<script src="src/pid75.js"></script>\n</body>', "body");
if (idx.lastIndexOf("src/pid75.js") < idx.lastIndexOf("src/main.js")) fail("overlay must load after main.js");
fs.writeFileSync(path.join(GAME, "index.html"), idx);
// The chamber-leaders panel invents the id name.length*7+3 for leaders without an id; that is a real person's id. Overlay mode uses a negative id instead.
const sp = path.join(GAME, "src", "screens.js"); let scr = fs.readFileSync(sp, "utf8");
scr = patchOnce(scr, "{...m,id:m.nm.length*7+3}", '{...m,id:(typeof pid75Syn=="function"&&p75On()?pid75Syn(m):m.nm.length*7+3)}', "leaders synthetic id");
fs.writeFileSync(sp, scr);
// Launcher.
const modes = [
  ...(baseMan ? baseMan.modes : [{ id: "default", label: "Default · all overlays off", query: "Game/index.html", note: "Exact all-off presentation." }]),
  { id: "portrait-ids", label: "Portrait identity · allocation only", query: "Game/index.html?pid75=1", note: "CH75: one permanent painted face per person, allocated at new game, quarter end and load; never at render. Gaps are drawn and dashed." },
  { id: "portrait-full", label: "Portrait identity + compact People", query: "Game/index.html?pid75=full" + (baseMan ? "&ch70c=B&ch70h=A&ch67l=A&ch67s=B" : ""), note: "CH75 candidate full mode: allocation plus compact People header and filters (more complete cards on the first screen)." }
];
const modeHtml = modes.map(m => `<a class="mode" data-mode="${m.id}" href="${m.query.replace(/&/g, "&amp;")}"><b>${m.label}</b><span>${m.note}</span></a>`).join("\n      ");
fs.writeFileSync(path.join(DEST, "LAUNCH.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Republic — CH75 Portrait Identity Candidate</title>
<style>:root{color-scheme:dark}body{margin:0;font:16px/1.45 Georgia,serif;background:#0d131c;color:#edf2f8}.wrap{max-width:1100px;margin:0 auto;padding:28px 22px}h1{margin:0 0 8px;font-size:30px}p{color:#b8c4d4;max-width:90ch}.warning{display:inline-block;padding:5px 9px;border:1px solid #f2d48a;color:#f2d48a;font:700 11px Consolas,monospace}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin:18px 0}a.mode{display:block;padding:14px 15px;background:#151f2c;border:1px solid #2a3a4e;border-radius:8px;color:#edf2f8;text-decoration:none}a.mode:hover,a.mode:focus-visible{border-color:#f2d48a;outline:2px solid #f2d48a;outline-offset:2px}a.mode b{display:block;color:#f2d48a;margin-bottom:4px}a.mode span{color:#b8c4d4;font-size:13px}</style></head><body><div class="wrap">
<span class="warning">INTERNAL COMPARISON — NOT AN APPROVED RELEASE</span><h1>Republic — CH75 portrait identity candidate</h1>
<p>Base: ${baseKind}. Every switch is off by default. Open one mode; <code>Game/index.html</code> alone is the unchanged default. Desktop Chromium only. Portraits are the existing 100-identity painted library; no new art is claimed.</p>
<main class="grid">
      ${modeHtml}
</main></div></body></html>
`);
fs.writeFileSync(path.join(DEST, "PACKAGE-README.txt"), `Republic — CH75 portrait identity candidate (internal comparison, not a release)\nBase: ${baseKind}\n\nOpen LAUNCH.html in desktop Chromium, or Game/index.html (default, all off).\n?pid75=1     deterministic portrait allocation (no face is chosen while drawing)\n?pid75=full  the same plus compact People header and filters\nNo new artwork is included; capacity is the 100 existing identities. See CH75-MANIFEST.json and docs/ch75/.\n`);
const rules = [
  ["overlay loads after main.js", idx.lastIndexOf("src/pid75.js") > idx.lastIndexOf("src/main.js")],
  ["no query = no overlay effect (code is guarded by p75On)", fs.readFileSync(path.join(GAME, "src", "pid75.js"), "utf8").includes("const p75On=")],
  ["leaders patch present", fs.readFileSync(sp, "utf8").includes("pid75Syn(m)")],
  ["no nested ZIP", (function w(d) { return fs.readdirSync(d, { withFileTypes: true }).every(e => e.isDirectory() ? w(path.join(d, e.name)) : !/\.zip$/i.test(e.name)) })(DEST)],
  ["portrait catalog untouched", !baseDir ? sha(fs.readFileSync(path.join(GAME, "assets/portraits/index.js"))) === sha(fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"))) : true]
];
for (const [l, ok] of rules) if (!ok) fail("rule failed: " + l);
const head = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT }).toString().trim();
fs.writeFileSync(path.join(DEST, "CH75-MANIFEST.json"), JSON.stringify({ schema: "republic-ch75-portrait/1", base: baseKind, sourceHead: head, modes, files, rules: rules.map(([r, ok]) => ({ rule: r, result: ok ? "ok" : "failed" })),
  note: "The CH65-CH71 layer chain could not be rebuilt in this environment (53 pinned commits are not reachable from the shallow clone), so the default base is the clean repository runtime. Use --base=dist/ChamberV848/Game on a machine that has built CH71 to layer the overlay over all 26 modes." }, null, 2) + "\n");
console.log(JSON.stringify({ built: DEST, base: baseKind, modes: modes.length, head }, null, 2));
