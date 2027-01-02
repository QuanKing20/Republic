// Builds the playable distribution: only what a player needs (index.html + src + the readme), no tests, QA material or tools.
// Usage: node tools/package.js   -> dist/Federalis/ and dist/Federalis.zip (Node 22+). Open dist/Federalis/index.html.
const fs = require("fs"), path = require("path"), zlib = require("node:zlib");
const root = path.join(__dirname, ".."), out = path.join(root, "dist", "Federalis");
// Preserve unrelated distribution outputs. Removing the old ZIP also prevents stale entries on update.
const dist = path.dirname(out);
if (fs.existsSync(dist) && fs.lstatSync(dist).isSymbolicLink()) throw Error("Expected a local dist directory");
fs.rmSync(out, { recursive: true, force: true });
fs.rmSync(path.join(dist, "Federalis.zip"), { force: true });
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
fs.writeFileSync(path.join(out, "HOW_TO_PLAY.txt"), "Federalis: Political Sandbox\n\nDouble-click index.html to play. It works offline in any modern browser. Your career saves in the browser on this computer.\n");
const credits = path.join(root, "CREDITS.txt");
if (fs.existsSync(credits) && fs.lstatSync(credits).isFile()) fs.copyFileSync(credits, path.join(out,"CREDITS.txt"));
const html = fs.readFileSync(path.join(out, "index.html"), "utf8"), missing = [...html.matchAll(/(?:src|href)="((?:src|assets)\/[^"]+)"/g)].map(m => m[1]).filter(f => !fs.existsSync(path.join(out, f)));
if (missing.length) { console.error("missing files:", missing); process.exit(1); }
// Single-disk ZIP32, UTF-8 names, fixed DOS timestamp (1980-01-01).
// Never resolve tar.exe from PATH. GNU tar can silently write TAR to a .zip.
const files = fs.readdirSync(out, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => path.relative(dist, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
  .sort();
if (files.length >= 0xffff) throw Error("Too many files for ZIP32");
const releaseFiles = process.argv.includes("--release") || process.env.GITHUB_REF_TYPE==="tag" ? new Map() : null;
const local = [], central = [];
let offset = 0;
for (const file of files) {
  const name = Buffer.from(file);
  // Match the accepted Windows artifact even on LF checkouts. Only touch copied runtime text.
  const target = path.join(dist, file);
  let data = fs.readFileSync(target);
  if (/\.(?:html|css|js|json)$/.test(file)) {
    const text = data.toString("utf8");
    if (!Buffer.from(text).equals(data)) throw Error("Invalid UTF-8 " + file);
    const canonical = Buffer.from(text.replace(/\r?\n/g, "\r\n"));
    if (!canonical.equals(data)) fs.writeFileSync(target, canonical);
    data = canonical;
  }
  releaseFiles?.set(file.slice("Federalis/".length),data);
  const compressed = zlib.deflateRawSync(data);
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x800, 6);
  header.writeUInt16LE(8, 8);
  header.writeUInt16LE(33, 12);
  header.writeUInt32LE(zlib.crc32(data), 14);
  header.writeUInt32LE(compressed.length, 18);
  header.writeUInt32LE(data.length, 22);
  header.writeUInt16LE(name.length, 26);
  local.push(header, name, compressed);

  const record = Buffer.alloc(46);
  record.writeUInt32LE(0x02014b50);
  record.writeUInt16LE(20, 4);
  header.copy(record, 6, 4);
  record.writeUInt32LE(offset, 42);
  central.push(record, name);
  offset += header.length + name.length + compressed.length;
}
const directory = Buffer.concat(central);
if (offset + directory.length >= 0xffffffff) throw Error("Build exceeds ZIP32 limit");
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(directory.length, 12);
end.writeUInt32LE(offset, 16);
if (releaseFiles) require("./asset-clearance.cjs").enforce(releaseFiles,"game");
const target = path.join(dist, "Federalis.zip");
try {
  fs.writeFileSync(target, Buffer.concat([...local, directory, end]), { flag: "wx" });
} catch (error) {
  if (error.code !== "EEXIST") fs.rmSync(target, { force: true });
  throw error;
}
console.log("dist/Federalis.zip", files.length, "files");
