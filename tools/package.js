// Builds the playable distribution: only what a player needs (index.html + src + the readme), no tests, QA material or tools.
// Usage: node tools/package.js [--out=DIR]  -> DIR/Republic/ and DIR/Republic.zip, a real ZIP on every platform.
// The archive is written by tools/zip-write.js and read back before the build reports success: Windows tar used to
// write a tar archive named Republic.zip, which Explorer and the acceptance check both reject.
const fs = require("fs"), path = require("path");
const { writeZip, walkFiles, verifyZip } = require("./zip-write");
const root = path.join(__dirname, "..");
const distArg = process.argv.find(a => a.startsWith("--out="));
if (distArg && !distArg.slice(6)) throw Error("Choose a fresh package output directory");
const dist = distArg ? path.resolve(distArg.slice(6)) : path.join(root, "dist");
const distInfo = fs.lstatSync(dist, { throwIfNoEntry: false });
if (distInfo && !distInfo.isDirectory()) throw Error("Package output must be a real directory");
if (distArg && distInfo && fs.readdirSync(dist).length) throw Error("Custom package output must be empty");
const out = path.join(dist, "Republic");
const existing = fs.lstatSync(out, { throwIfNoEntry: false });
if (existing) {
  const realRoot = fs.realpathSync(root), realOut = fs.realpathSync(out);
  if (!existing.isDirectory() || path.relative(realRoot, realOut) !== path.join("dist", "Republic")) {
    throw Error("Existing package must be the checkout's real dist/Republic directory");
  }
  fs.rmSync(out, { recursive: true });
}
const oldZip = fs.lstatSync(path.join(dist, "Republic.zip"), { throwIfNoEntry: false });
if (oldZip && !oldZip.isFile()) throw Error("Existing package archive must be a regular file");
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(root, "index.html"), path.join(out, "index.html"));
fs.cpSync(path.join(root, "src"), path.join(out, "src"), { recursive: true });
const assets = path.join(root, "assets");
const experimentalPortraits = path.join(assets, "portraits_wip");
if (fs.existsSync(assets)) {
  fs.cpSync(assets, path.join(out, "assets"), {
    recursive: true,
    filter: source => source !== experimentalPortraits,
  });
}
fs.writeFileSync(path.join(out, "HOW_TO_PLAY.txt"), "Republic: Political Sandbox\n\nDouble-click index.html to play. It works offline in any modern browser. Your career saves in the browser on this computer.\n");
const html = fs.readFileSync(path.join(out, "index.html"), "utf8"), missing = [...html.matchAll(/(?:src|href)="((?:src|assets)\/[^"]+)"/g)].map(m => m[1]).filter(f => !fs.existsSync(path.join(out, f)));
if (missing.length) { console.error("missing files:", missing); process.exit(1); }
const zipPath = path.join(dist, "Republic.zip");
const entries = walkFiles(out).map(f => ({ name: f.name, data: fs.readFileSync(f.full), mtime: fs.statSync(f.full).mtime }));
const built = writeZip(zipPath, entries);
const opened = verifyZip(fs.readFileSync(zipPath)), expected = entries.map(e => e.name);
if (opened.length !== expected.length || expected.some(n => !opened.includes(n))) { fs.rmSync(zipPath, { force: true }); console.error("the archive did not read back as a ZIP of the build"); process.exit(1); }
if (fs.readFileSync(zipPath).subarray(0, 2).toString("latin1") !== "PK") { fs.rmSync(zipPath, { force: true }); console.error("the archive does not begin with a ZIP signature"); process.exit(1); }
console.log(path.relative(root, zipPath) + " (" + (built.bytes / 1e6).toFixed(1) + " MB, " + built.count + " entries)");
console.log("playable build in " + path.relative(root, out) + " (" + fs.readdirSync(path.join(out, "src")).length + " source files)");
