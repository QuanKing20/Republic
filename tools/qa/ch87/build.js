"use strict";
// CH87 builder. Copies a Game folder into an isolated output folder and adds the opt-in judicial overlay.
// Usage: node tools/qa/ch87/build.js [--game <dir containing index.html>] [--out <new empty dir>]
//   default --game: repository root (production index.html, src, assets); default --out: dist/CH87-<timestamp-free> (must not exist)
// Writes Game/index.html UNCHANGED (default off) and Game/judicial.html (same page + the overlay), plus LAUNCH-CH87.html.
// An earlier package launcher (e.g. CH85 LAUNCH.html with its 28 modes) is copied verbatim if found next to the game
// folder; this builder never edits it. Production sources, manifests, save code and other overlays are not touched.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(__dirname, "..", "..", "..");
const game = path.resolve(arg("--game", ROOT)), out = path.resolve(arg("--out", path.join(ROOT, "dist", "CH87")));
const fail = m => { console.error("CH87 build rejected: " + m); process.exit(1); };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
if (!fs.existsSync(path.join(game, "index.html"))) fail("no index.html in " + game);
if (fs.existsSync(out)) fail("output exists; choose a new folder: " + out);
const G = path.join(out, "Game");
fs.mkdirSync(G, { recursive: true });
const only = game === ROOT ? new Set(["index.html", "src", "assets"]) : null;
for (const e of fs.readdirSync(game)) { if (only && !only.has(e)) continue; fs.cpSync(path.join(game, e), path.join(G, e), { recursive: true }); }
const idx = fs.readFileSync(path.join(G, "index.html"), "utf8");
if (idx.split('<script src="src/main.js"></script>').length !== 2) fail("expected exactly one main.js script tag");
if (idx.split("</head>").length !== 2) fail("expected exactly one </head>");
fs.mkdirSync(path.join(G, "ch87"), { recursive: true });
for (const f of ["judicial-ch87.js", "judicial-ch87.css"]) fs.copyFileSync(path.join(__dirname, f), path.join(G, "ch87", f));
const page = idx.replace("</head>", '<link rel="stylesheet" href="ch87/judicial-ch87.css">\n</head>').replace('<script src="src/main.js"></script>', '<script src="ch87/judicial-ch87.js"></script>\n<script src="src/main.js"></script>');
fs.writeFileSync(path.join(G, "judicial.html"), page);
const prior = path.join(path.dirname(game), "LAUNCH.html");
if (game !== ROOT && fs.existsSync(prior)) fs.copyFileSync(prior, path.join(out, "LAUNCH.html"));
fs.writeFileSync(path.join(out, "LAUNCH-CH87.html"), `<!doctype html><meta charset="utf-8"><title>Republic CH87 comparison</title><body style="font:16px system-ui;background:#0d121a;color:#e4e8ee;padding:24px;max-width:760px"><h1>Courts and Justice workspaces (internal comparison)</h1><p>Not an approved release. Default is the unchanged game.</p><ul>
<li><a style="color:#e6c878" href="Game/index.html">Default (workspaces off, unchanged)</a></li>
<li><a style="color:#e6c878" href="Game/judicial.html?ch87=1">Courts and Justice workspaces</a></li>
<li><a style="color:#e6c878" href="Game/judicial.html?ch87=courts">Courts workspace only</a></li>
<li><a style="color:#e6c878" href="Game/judicial.html?ch87=justice">Justice workspace only</a></li></ul>
<p>Choose a mode, then start or load a career as usual. Saves are the game's normal saves for this folder.</p></body>`);
const files = {}; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else files[path.relative(out, p).replace(/\\/g, "/")] = sha(fs.readFileSync(p)); } })(out);
const gameSrc = {}; for (const k of Object.keys(files)) if (k.startsWith("Game/") && k !== "Game/judicial.html" && !k.startsWith("Game/ch87/")) { const orig = path.join(game, k.slice(5)); if (!fs.existsSync(orig) || sha(fs.readFileSync(orig)) !== files[k]) fail("copied file differs from source: " + k); gameSrc[k] = 1; }
fs.writeFileSync(path.join(out, "CH87-MANIFEST.json"), JSON.stringify({ added: ["Game/judicial.html", "Game/ch87/judicial-ch87.js", "Game/ch87/judicial-ch87.css", "LAUNCH-CH87.html"], inheritedIdentical: Object.keys(gameSrc).length, files }, null, 1));
console.log(JSON.stringify({ out, inheritedIdentical: Object.keys(gameSrc).length, files: Object.keys(files).length }));
