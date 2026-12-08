// A small, dependency-free ZIP writer for the playable package.
//
// Why this exists: `tar.exe -a -cf Republic.zip` on Windows writes a *tar* archive with a .zip
// name (magic "Republic", no end-of-central-directory record), so Explorer, Expand-Archive and
// the package acceptance check all reject the "zip" the build reports. Neither Windows tar nor
// every CI image has a zip writer, so the build now writes ZIP itself: deflate where it helps,
// store where it does not, forward slashes, UTF-8 names, no zip64. Output is byte-stable for
// the same inputs and timestamps, and `verifyZip` reads it back with the same rules as
// tools/qa/package-acceptance.js.
const fs = require("fs"), path = require("path"), zlib = require("zlib");

const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
function crc32(buf) { let c = -1; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function dosTime(d) {
  const year = Math.max(1980, d.getFullYear());
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}
/** Every file under `root`, as { name: "root/rel/path", data }, sorted so archives are reproducible. */
function walkFiles(root, base = root, into = []) {
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    const p = path.join(root, e.name);
    if (e.isDirectory()) walkFiles(p, base, into);
    else if (e.isFile()) into.push({ name: path.relative(path.dirname(base), p).split(path.sep).join("/"), full: p });
  }
  return into.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}
/** Write `entries` ([{name, data, mtime?}]) to `outPath`. Refuses names a ZIP cannot store safely. */
function writeZip(outPath, entries) {
  const locals = [], central = []; let offset = 0, count = 0;
  for (const e of entries) {
    const name = String(e.name).replace(/\\/g, "/");
    if (/^([A-Za-z]:|\/)/.test(name) || name.split("/").includes("..")) throw new Error("unsafe zip entry name: " + name);
    const raw = Buffer.isBuffer(e.data) ? e.data : Buffer.from(String(e.data ?? ""), "utf8");
    const deflated = raw.length > 128 ? zlib.deflateRawSync(raw, { level: 9 }) : null;
    const useDeflate = deflated && deflated.length < raw.length;
    const body = useDeflate ? deflated : raw, method = useDeflate ? 8 : 0;
    const nameBuf = Buffer.from(name, "utf8"), crc = crc32(raw), ts = dosTime(e.mtime || new Date(2026, 0, 1));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(method, 8);
    local.writeUInt16LE(ts.time, 10); local.writeUInt16LE(ts.date, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(0x031E, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(method, 10);
    cen.writeUInt16LE(ts.time, 12); cen.writeUInt16LE(ts.date, 14); cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(body.length, 20); cen.writeUInt32LE(raw.length, 24); cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE((0o100644 << 16) >>> 0, 38); cen.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, body); central.push(cen, nameBuf);
    offset += local.length + nameBuf.length + body.length; count++;
  }
  const cd = Buffer.concat(central), eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(count, 8); eocd.writeUInt16LE(count, 10);
  eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16);
  fs.writeFileSync(outPath, Buffer.concat([...locals, cd, eocd]));
  return { count, bytes: offset + cd.length + 22 };
}
/** Entry names of a ZIP, read with the acceptance rules. Throws on anything that is not a plain ZIP. */
function verifyZip(buf) {
  let e = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("not a zip file (no end-of-central-directory record)");
  const count = buf.readUInt16LE(e + 10), cdOff = buf.readUInt32LE(e + 16);
  if (count === 0xFFFF || cdOff === 0xFFFFFFFF) throw new Error("zip64 archives are not supported");
  const names = []; let p = cdOff;
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("damaged central directory at entry " + i);
    const flags = buf.readUInt16LE(p + 8), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32);
    names.push(buf.toString(flags & 0x800 ? "utf8" : "latin1", p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
  }
  return names;
}
module.exports = { writeZip, walkFiles, verifyZip, crc32 };
