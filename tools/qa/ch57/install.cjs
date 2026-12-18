"use strict";
// CH57 default-off People + versioned portrait catalog pilot installer.
// Copies a built V8.4 Game to dist/ChamberV84PeopleCh57, adds the CH57 overlay and (when present)
// appends only NEW portrait identities to the candidate copy. Production files and assets are untouched.
// Usage: node tools/qa/ch57/install.cjs <V84 Game dir>
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..", "..", "..");
const srcArg = process.argv[2] || path.join(root, "dist/ChamberV84/Game");
const dest = path.join(root, "dist/ChamberV84PeopleCh57");
const game = path.join(dest, "Game");
const fail = m => { console.error(m); process.exit(1); };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const shaFile = p => sha(fs.readFileSync(p));
if (fs.existsSync(dest)) fail("Move the previous dist/ChamberV84PeopleCh57 aside first: " + dest);
const src = path.resolve(srcArg);
const indexFile = path.join(src, "index.html");
if (!fs.existsSync(indexFile)) fail("V8.4 build not found: " + src);
let html = fs.readFileSync(indexFile, "utf8").replace(/\r\n/g, "\n");
if (!html.includes('href="src/comparison-v8.css"') || !html.includes('src="src/chamber-ch42.js"')) fail("Not a V8.4 build (missing CH40/CH42 overlays)");
if (html.includes("chamber-ch57-people") || html.includes("chamber-ch57-catalog")) fail("Source already contains CH57 overlay");
const count = (s, t) => s.split(t).length - 1;
if (count(html, "</head>") !== 1) fail("Unexpected head marker count");
if (count(html, '<script src="src/main.js"></script>') !== 1) fail("Unexpected main.js marker count");
const js = fs.readFileSync(path.join(__dirname, "chamber-ch57-people.js"));
const css = fs.readFileSync(path.join(__dirname, "chamber-ch57-people.css"));
fs.mkdirSync(dest, { recursive: true });
fs.cpSync(src, game, { recursive: true });
fs.writeFileSync(path.join(game, "src", "chamber-ch57-people.js"), js);
fs.writeFileSync(path.join(game, "src", "chamber-ch57-people.css"), css);
const sourceIndexSha = sha(Buffer.from(html));
html = html.replace("</head>", '<link rel="stylesheet" href="src/chamber-ch57-people.css">\n</head>');
const manifest = {
  schema: "republic-ch57-people-catalog-install/1",
  base: "V8.4 (#331 08f66e3f02497f8b4f6b5b552387d9db3cb3c309 build) on CH53 base 19db7c22c7e88b038b233197378abb31356a45cb",
  sourceGame: src.replace(/\\/g, "/"),
  sourceIndexSha256: sourceIndexSha,
  overlay: {
    "src/chamber-ch57-people.js": sha(js),
    "src/chamber-ch57-people.css": sha(css)
  },
  loadOrder: { css: "last, after comparison-v8.css", js: "after chamber-ch42.js and catalog script, before main.js" },
  defaultOff: "no query: layout and catalog off. Layout ?ch57=A|B|C (or ?ch53=A|B|C, Alt+Shift+P); catalog pilot ?ch57cat=1 for a new career only",
  productionFilesChanged: false,
  catalog: null
};
const catFile = path.join(__dirname, "catalog-v2.json");
let injectedScripts = "";
if (fs.existsSync(catFile)) {
  const cat = JSON.parse(fs.readFileSync(catFile, "utf8"));
  if (!cat || cat.version !== 2 || !Array.isArray(cat.added) || !cat.added.length) fail("catalog-v2.json is not a non-empty v2 catalog");
  const baseIndex = path.join(game, "assets", "portraits", "index.js");
  const baseSrc = fs.readFileSync(baseIndex, "utf8");
  const addedIds = cat.added.map(e => e.i);
  if (new Set(addedIds).size !== addedIds.length) fail("Duplicate ids in catalog-v2.json");
  for (const id of addedIds) {
    if (baseSrc.includes('"i":"' + id + '"')) fail("Catalog addition collides with an existing PLIB id: " + id);
  }
  const copied = {};
  const stages = "abcde";
  for (const e of cat.added) {
    if (!e || e.n !== 5 || !Array.isArray(e.b) || e.b.join(",") !== "0,1,2,3,4") fail("Catalog entry must be a complete 5-stage identity: " + (e && e.i));
    for (let i = 0; i < 5; i++) {
      const name = e.i + stages[i] + ".webp";
      const from = path.join(__dirname, "portraits", name);
      if (!fs.existsSync(from)) fail("Missing portrait stage file: " + from);
      const to = path.join(game, "assets", "portraits", name);
      if (fs.existsSync(to)) fail("Refusing to overwrite an existing candidate portrait file: " + name);
      fs.copyFileSync(from, to);
      copied["assets/portraits/" + name] = shaFile(to);
    }
  }
  const catalogJs = "/* CH57 versioned catalog v2: append-only additions over the frozen base library. */\nconst CH57_CATALOG=" + JSON.stringify(cat, null, 1) + ";\n";
  fs.writeFileSync(path.join(game, "src", "chamber-ch57-catalog.js"), catalogJs);
  injectedScripts = '<script src="src/chamber-ch57-catalog.js"></script>\n<script src="src/chamber-ch57-people.js"></script>\n<script src="src/main.js"></script>';
  manifest.catalog = { version: cat.version, baseVersion: cat.baseVersion, baseCount: cat.baseCount, added: addedIds, assets: copied, catalogJsSha256: sha(Buffer.from(catalogJs)) };
} else {
  injectedScripts = '<script src="src/chamber-ch57-people.js"></script>\n<script src="src/main.js"></script>';
}
html = html.replace('<script src="src/main.js"></script>', injectedScripts);
fs.writeFileSync(path.join(game, "index.html"), html);
manifest.indexSha256 = sha(Buffer.from(html));
fs.writeFileSync(path.join(dest, "CH57-INSTALL.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ dest, indexSha256: manifest.indexSha256, catalog: manifest.catalog ? { version: manifest.catalog.version, added: manifest.catalog.added.length } : null, overlay: manifest.overlay }, null, 2));
