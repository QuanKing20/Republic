"use strict";
// CH53 People redesign candidate installer: copies a built V8.4 Game and loads the CH53 overlay last.
// Default off; no production file is modified. Usage: node tools/qa/ch53/install.cjs <V84 Game dir>
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..", "..", "..");
const srcArg = process.argv[2] || path.join(root, "dist/ChamberV84/Game");
const dest = path.join(root, "dist/ChamberV84People");
const game = path.join(dest, "Game");
const fail = m => { console.error(m); process.exit(1); };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
if (fs.existsSync(dest)) fail("Move the previous dist/ChamberV84People aside first: " + dest);
const src = path.resolve(srcArg);
const indexFile = path.join(src, "index.html");
if (!fs.existsSync(indexFile)) fail("V8.4 build not found: " + src);
let html = fs.readFileSync(indexFile, "utf8").replace(/\r\n/g, "\n");
if (!html.includes('href="src/comparison-v8.css"') || !html.includes('src="src/chamber-ch42.js"')) fail("Not a V8.4 build (missing CH40/CH42 overlays)");
if (html.includes("chamber-ch53-people")) fail("Source already contains CH53 overlay");
const count = (s, t) => s.split(t).length - 1;
if (count(html, "</head>") !== 1) fail("Unexpected head marker count");
if (count(html, '<script src="src/main.js"></script>') !== 1) fail("Unexpected main.js marker count");
const js = fs.readFileSync(path.join(__dirname, "chamber-ch53-people.js"));
const css = fs.readFileSync(path.join(__dirname, "chamber-ch53-people.css"));
fs.mkdirSync(dest, { recursive: true });
fs.cpSync(src, game, { recursive: true });
fs.writeFileSync(path.join(game, "src", "chamber-ch53-people.js"), js);
fs.writeFileSync(path.join(game, "src", "chamber-ch53-people.css"), css);
const sourceIndexSha = sha(Buffer.from(html));
html = html.replace("</head>", '<link rel="stylesheet" href="src/chamber-ch53-people.css">\n</head>');
html = html.replace('<script src="src/main.js"></script>', '<script src="src/chamber-ch53-people.js"></script>\n<script src="src/main.js"></script>');
fs.writeFileSync(path.join(game, "index.html"), html);
const manifest = {
  schema: "republic-ch53-people-install/1",
  base: "V8.4 (#331 08f66e3f02497f8b4f6b5b552387d9db3cb3c309 build)",
  sourceGame: src.replace(/\\/g, "/"),
  sourceIndexSha256: sourceIndexSha,
  indexSha256: sha(Buffer.from(html)),
  overlay: {
    "src/chamber-ch53-people.js": sha(js),
    "src/chamber-ch53-people.css": sha(css)
  },
  loadOrder: { css: "last, after comparison-v8.css", js: "last, after chamber-ch42.js and before main.js" },
  defaultOff: "?ch53=A|B|C or Alt+Shift+P; without a switch nothing is applied",
  productionFilesChanged: false
};
fs.writeFileSync(path.join(dest, "CH53-INSTALL.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest, null, 2));
