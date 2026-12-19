"use strict";
// CH80: opt-in People desk on the CH77 combined package. Usage: node tools/qa/ch80/build.js [--force]
// Base: dist/V849-PORTRAIT (node tools/qa/ch75/build.js --base=dist/ChamberV849/Game), verified by its CH75-MANIFEST.json hashes.
// Output: dist/V850-PEOPLE. The only changed base files are index.html (2 tags) and LAUNCH.html (3 modes); ch80.js/css are added. Without ?ch80=1 the overlay does nothing.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3);
const BASE = path.resolve(ROOT, arg("base") || "dist/V849-PORTRAIT"), DEST = path.resolve(ROOT, arg("out") || "dist/V850-PEOPLE"), GAME = path.join(DEST, "Game");
const fail = m => { console.error("CH80 build rejected: " + m); process.exit(1); };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const lf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
if (fs.existsSync(DEST) && !process.argv.includes("--force")) fail("dist/V850-PEOPLE exists (use --force)");
const mp = path.join(BASE, "CH75-MANIFEST.json"); if (!fs.existsSync(mp)) fail("base manifest missing: " + mp);
const bm = JSON.parse(fs.readFileSync(mp, "utf8")); if (bm.schema !== "republic-ch75-portrait/1" || bm.modes.length !== 28) fail("base is not the CH77 28-mode package");
for (const [rel, w] of Object.entries(bm.files)) if (sha(lf(fs.readFileSync(path.join(BASE, "Game", rel)))) !== w.sha256) fail("base overlay file differs from manifest: " + rel);
fs.rmSync(DEST, { recursive: true, force: true }); fs.cpSync(BASE, DEST, { recursive: true });
const files = {};
for (const n of ["ch80.js", "ch80.css"]) { const b = lf(fs.readFileSync(path.join(__dirname, "overlay", n))); fs.writeFileSync(path.join(GAME, "src", n), b); files["src/" + n] = { sha256: sha(b), bytes: b.length }; }
const ip = path.join(GAME, "index.html"); let idx = fs.readFileSync(ip, "utf8").replace(/\r\n/g, "\n"); const before = sha(Buffer.from(idx));
const once = (a, r) => { if (idx.split(a).length !== 2) fail("anchor not unique: " + a); idx = idx.replace(a, () => r); };
once("</head>", '<link rel="stylesheet" href="src/ch80.css">\n</head>'); once("</body>", '<script src="src/ch80.js"></script>\n</body>');
if (idx.lastIndexOf("src/ch80.js") < idx.lastIndexOf("src/pid75.js")) fail("ch80 must load after pid75");
fs.writeFileSync(ip, idx);
const add = [
  { id: "people-desk", label: "People desk (CH80)", query: "Game/index.html?pid75=1&ch80=1", note: "CH80 opt-in compact political roster: leadership bench, committees/wings/caucuses, dealings filter, dossier beside the list." },
  { id: "people-desk-cat2", label: "People desk + second catalog", query: "Game/index.html?pid75=1&ch80=1&ch57cat=1", note: "Same desk on a new career with the CH57 second portrait catalog." },
  { id: "people-desk-chamber-b", label: "People desk + Chamber B", query: "Game/index.html?pid75=1&ch80=1&ch70c=B&ch70h=A&ch67l=A&ch67s=B", note: "Desk beside the CH70/CH67 chamber layers." }
];
const modes = [...bm.modes, ...add];
let lh = fs.readFileSync(path.join(DEST, "LAUNCH.html"), "utf8");
const html = add.map(m => `<a class="mode" data-mode="${m.id}" href="${m.query.replace(/&/g, "&amp;")}"><b>${m.label}</b><span>${m.note}</span></a>`).join("\n      ");
if (lh.split("</main>").length !== 2) fail("launcher anchor"); lh = lh.replace("</main>", () => html + "\n</main>").replace(/CH77 combined preview/g, "CH80 combined preview"); fs.writeFileSync(path.join(DEST, "LAUNCH.html"), lh);
const changed = { "index.html": { before, after: sha(Buffer.from(idx)), why: "adds src/ch80.css (head) and src/ch80.js (after pid75.js)" } };
const rules = [
  ["31 modes: the 28 CH77 modes unchanged and in order, then three people-desk modes", modes.length === 31 && bm.modes.every((m, i) => modes[i].id === m.id && modes[i].query === m.query)],
  ["default mode is the all-off page", modes[0].query === "Game/index.html"],
  ["every base file other than index.html, LAUNCH.html and the two new files is byte-identical", (function w(d, rel) { return fs.readdirSync(d, { withFileTypes: true }).every(e => { const r = rel ? rel + "/" + e.name : e.name, f = path.join(d, e.name); if (e.isDirectory()) return w(f, r); if (r in changed || r in files || /^(\.\.\/)?(LAUNCH\.html|CH80-MANIFEST\.json)$/.test(r)) return true; return sha(fs.readFileSync(f)) === sha(fs.readFileSync(path.join(BASE, "Game", r))); }); })(GAME, "")],
  ["no nested ZIP", (function w(d) { return fs.readdirSync(d, { withFileTypes: true }).every(e => e.isDirectory() ? w(path.join(d, e.name)) : !/\.zip$/i.test(e.name)) })(DEST)]
];
for (const [l, ok] of rules) if (!ok) fail("rule failed: " + l);
const head = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT }).toString().trim();
fs.writeFileSync(path.join(DEST, "CH80-MANIFEST.json"), JSON.stringify({ schema: "republic-ch80-people-desk/1", base: { package: "dist/V849-PORTRAIT", manifest: "CH75-MANIFEST.json", modes: bm.modes.length, sourceHead: bm.sourceHead }, sourceHead: head, changedSources: changed, modes, files, rules: rules.map(([r, ok]) => ({ rule: r, result: "ok" })) }, null, 2) + "\n");
console.log(JSON.stringify({ built: DEST, modes: modes.length, head }, null, 2));
