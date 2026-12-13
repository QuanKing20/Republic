// Builds the playable distribution: only what a player needs (index.html + src + the readme), no tests, QA material or tools.
// Usage: node tools/package.js   -> dist/Republic/ and dist/Republic.zip (Windows or if `zip` is installed). Open dist/Republic/index.html.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const root = path.join(__dirname, ".."), out = path.join(root, "dist", "Republic");
// Preserve unrelated distribution outputs. Removing the old ZIP also prevents stale entries on update.
const dist = path.dirname(out);
if (fs.existsSync(dist) && fs.lstatSync(dist).isSymbolicLink()) throw Error("Expected a local dist directory");
fs.rmSync(out, { recursive: true, force: true });
fs.rmSync(path.join(dist, "Republic.zip"), { force: true });
fs.mkdirSync(out, { recursive: true });
function runtimeFile(source) {
  const stat = fs.lstatSync(source);
  if (stat.isDirectory()) return true;
  const rel = path.relative(root, source).split(path.sep).join("/");
  if (!stat.isFile() || !/^(?:src\/.+\.(?:css|js)|assets\/.+\.webp|assets\/(?:portraits|scenes)\/index\.js|assets\/scenes\/candidate-provenance\.json)$/.test(rel)) {
    throw Error("Unexpected package input " + rel);
  }
  return true;
}
if (!fs.lstatSync(path.join(root, "index.html")).isFile()) throw Error("Expected a regular index.html");
fs.copyFileSync(path.join(root, "index.html"), path.join(out, "index.html"));
fs.cpSync(path.join(root, "src"), path.join(out, "src"), { recursive: true, filter: runtimeFile });
const assets = path.join(root, "assets");
const experimentalPortraits = path.join(assets, "portraits_wip");
if (fs.existsSync(assets)) {
  fs.cpSync(assets, path.join(out, "assets"), {
    recursive: true,
    filter: source => source !== experimentalPortraits && runtimeFile(source),
  });
}
fs.writeFileSync(path.join(out, "HOW_TO_PLAY.txt"), "Republic: Political Sandbox\n\nDouble-click index.html to play. It works offline in any modern browser. Your career saves in the browser on this computer.\n");
const html = fs.readFileSync(path.join(out, "index.html"), "utf8"), missing = [...html.matchAll(/(?:src|href)="((?:src|assets)\/[^"]+)"/g)].map(m => m[1]).filter(f => !fs.existsSync(path.join(out, f)));
if (missing.length) { console.error("missing files:", missing); process.exit(1); }
const archive = process.platform === "win32"
  ? ["tar.exe", ["-a", "-cf", "Republic.zip", "Republic"]]
  : ["zip", ["-qr", "Republic.zip", "Republic"]];
try {
  cp.execFileSync(archive[0], archive[1], { cwd: path.dirname(out), stdio: "inherit" });
  console.log("dist/Republic.zip");
} catch (error) {
  if (error.code !== "ENOENT" || process.platform === "win32") throw error;
  console.log("(zip not installed; copy the dist/Republic folder instead)");
}
console.log("playable build in dist/Republic (" + fs.readdirSync(path.join(out, "src")).length + " source files)");
