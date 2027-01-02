"use strict";
// Adds the official Node.js runtime for Windows to a build folder so the game starts on a PC that has no Node installed.
// Downloads from nodejs.org, refuses anything whose SHA-256 differs from the pinned value (pinned from https://nodejs.org/dist/v22.24.0/SHASUMS256.txt
// on 2026-12-28), and copies only node.exe and its license. Usage: node tools/qa/fetch-node.js <build folder, e.g. dist/Federalis>
// Not verified here: the GPG signature of SHASUMS256.txt (needs the Node release keys); the pinned hash is the check.
const fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto"), cp = require("child_process"), https = require("https");
const VERSION = "v22.24.0", FILE = "node-" + VERSION + "-win-x64.zip", SHA256 = "4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366";
const DL_URL = "https://nodejs.org/dist/" + VERSION + "/" + FILE;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
function download(url, n = 5) { return new Promise((res, rej) => https.get(url, r => { if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && n) { r.resume(); return res(download(new URL(r.headers.location, url).href, n - 1)); } if (r.statusCode !== 200) return rej(Error("HTTP " + r.statusCode)); const c = []; r.on("data", d => c.push(d)); r.on("end", () => res(Buffer.concat(c))); }).on("error", rej)); }
async function fetchNode(dest, { get = download, expected = SHA256 } = {}) {
  const zip = await get(DL_URL);
  if (sha(zip) !== expected) throw Error("Node download does not match the pinned checksum; nothing was added.");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rp-node-")), zf = path.join(tmp, FILE); fs.writeFileSync(zf, zip);
  if (process.platform === "win32") cp.execFileSync(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"), ["-xf", zf, "-C", tmp]); // tar.exe (bsdtar) reads zip; Expand-Archive failed under a pwsh-started Windows PowerShell 5.1
  else cp.execFileSync("unzip", ["-q", zf, "-d", tmp]);
  const root = path.join(tmp, FILE.replace(/\.zip$/, "")), out = path.join(dest, "runtime"); fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(path.join(root, "node.exe"), path.join(out, "node.exe"));
  fs.copyFileSync(path.join(root, "LICENSE"), path.join(out, "LICENSE-node.txt"));
  fs.writeFileSync(path.join(out, "NODE-VERSION.txt"), "Node.js " + VERSION + " (official Windows x64 build from nodejs.org)\nSHA-256 of the download: " + expected + "\nLicense: LICENSE-node.txt\n");
  return out;
}
if (require.main === module) { const d = process.argv[2]; if (!d) { console.error("usage: node tools/qa/fetch-node.js <build folder>"); process.exit(2); } fetchNode(path.resolve(d)).then(o => console.log("added", o), e => { console.error(e.message); process.exit(1); }); }
module.exports = { fetchNode, VERSION, SHA256, DL_URL };
