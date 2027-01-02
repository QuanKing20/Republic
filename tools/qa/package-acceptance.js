"use strict";
// Packaged-game acceptance (issue #65, Windows and desktop release). It checks the file a player actually receives, not the repository:
//   1. (--build) builds dist/Federalis.zip with the cross-platform Node 22+ writer in tools/package.js,
//   2. reads the zip in pure Node (no unzip or PowerShell needed): rejects backslash or absolute or ".." entry names, a missing top folder, files that must never ship
//      (tests, tools, QA material, experimental portraits), a bad CRC, and any file that index.html references but the zip does not hold;
//   3. extracts it with Node into a path that contains a space and a non-ASCII letter (as C:\Users\Jose Muñoz\Downloads does), and, with --os-extract, ALSO with the
//      operating system's own extractor (Expand-Archive on Windows, unzip elsewhere) and requires both results to be byte-identical;
//   4. opens the extracted index.html through file:// with the network switched off in each requested browser: no page error, no console error, no failed request,
//      no broken image, the title is the game's;
//   5. plays: new game, eight quarters, saves with the game's own save function, closes the browser completely, starts it again on the SAME profile, loads the save,
//      and requires the same quarter, the same player and byte-identical saved text (the browser's own storage, not a simulation of it);
//   6. writes a report with the zip's sha256 and the sha256 of every packaged file. `--compare=other-report.json` lists every file whose bytes differ from another run
//      (for example the Windows build against the Linux build: line-ending changes from git autocrlf would show up here).
//   node tools/qa/package-acceptance.js [--build] [--zip=dist/Federalis.zip] [--browsers=chromium,firefox,webkit,msedge,chrome] [--os-extract] [--out=DIR] [--compare=report.json]
// Explicit --browsers= runs structure tests only. It cannot produce a PASS verdict. Exit code 0 only if every requested step passed. Needs Playwright with the browsers installed (the repository already depends on it).
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), zlib = require("node:zlib"), crypto = require("node:crypto"), cp = require("node:child_process");
const { pathToFileURL } = require("node:url");
const ROOT = path.resolve(__dirname, "../..");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

// ---- zip reading (pure functions, unit-tested) ----------------------------------------------------------------------------------------------------------------------
const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = buf => { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
/** the entries of a zip: {name, method, csize, size, crc, offset}; throws on a damaged or unsupported archive */
function readZip(buf) {
  let e = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("not a zip file (no end-of-central-directory record)");
  const count = buf.readUInt16LE(e + 10), cdOff = buf.readUInt32LE(e + 16); if (count === 0xFFFF || cdOff === 0xFFFFFFFF) throw new Error("zip64 archives are not supported by this check");
  const out = []; let p = cdOff;
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("damaged central directory at entry " + i);
    const flags = buf.readUInt16LE(p + 8), method = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16), csize = buf.readUInt32LE(p + 20), size = buf.readUInt32LE(p + 24);
    const nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), offset = buf.readUInt32LE(p + 42);
    out.push({ name: buf.toString(flags & 0x800 ? "utf8" : "latin1", p + 46, p + 46 + nl), method, csize, size, crc, offset }); p += 46 + nl + xl + cl;
  }
  return out;
}
/** the bytes of one entry (inflated and CRC-checked) */
function entryData(buf, en) {
  if (buf.readUInt32LE(en.offset) !== 0x04034b50) throw new Error("damaged local header for " + en.name);
  const start = en.offset + 30 + buf.readUInt16LE(en.offset + 26) + buf.readUInt16LE(en.offset + 28), raw = buf.subarray(start, start + en.csize);
  const data = en.method === 0 ? Buffer.from(raw) : en.method === 8 ? zlib.inflateRawSync(raw) : (() => { throw new Error("unsupported compression method " + en.method + " for " + en.name); })();
  if (data.length !== en.size) throw new Error(`size mismatch for ${en.name}: ${data.length} not ${en.size}`);
  if (crc32(data) !== en.crc) throw new Error("CRC mismatch for " + en.name);
  return data;
}
const NEVER_SHIP = /^[^/]*\/(tests|tools|qa|qa-report|qa-review|docs|legacy|\.git|\.github|node_modules|scripts|QA|screenshots)\/|portraits_wip|\.env$|\.pem$|\.key$/;
/** structural problems with a package listing (pure): names must be portable and contain only what a player needs */
function structure(entries, indexHtml) {
  const bad = [], names = entries.map(e => e.name), files = names.filter(n => !n.endsWith("/"));
  const seen = new Set();
  for (const n of names) {
    const key = n.normalize("NFC").toLowerCase().replace(/\/$/, "");
    if (seen.has(key)) bad.push("duplicate portable name: " + n);
    seen.add(key);
    const parts = n.replace(/\/$/, "").split("/");
    if (parts.some(part => !part || /[\x00-\x1f<>:"|?*]|[ .]$/.test(part) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) bad.push("unsafe entry name: " + n);
    if (n.includes("\\")) bad.push(`backslash in entry name: ${n} (Explorer and macOS extract it as one file name)`);
    if (/^([A-Za-z]:|\/)/.test(n) || n.split("/").includes("..")) bad.push("unsafe entry name: " + n);
    if (NEVER_SHIP.test(n)) bad.push("must not ship: " + n);
  }
  const tops = new Set(names.map(n => n.split("/")[0])); if (tops.size !== 1) bad.push("expected one top folder, found: " + [...tops].join(", "));
  const top = [...tops][0]; if (!files.includes(top + "/index.html")) bad.push("no index.html at the top of the package");
  if (indexHtml) for (const m of indexHtml.matchAll(/(?:src|href)="((?:src|assets)\/[^"]+)"/g)) if (!files.includes(top + "/" + m[1])) bad.push("index.html references a file the package does not hold: " + m[1]);
  return bad;
}

// ---- running ------------------------------------------------------------------------------------------------------------------------------------------------------------
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; }, flag = n => process.argv.includes("--" + n);
const steps = []; let failed = 0;
const step = async (name, fn) => { const t0 = Date.now(); try { const detail = await fn(); steps.push({ name, ok: true, ms: Date.now() - t0, detail: detail || "" }); console.log("  ok    " + name + (detail ? "  (" + detail + ")" : "")); } catch (e) { failed++; steps.push({ name, ok: false, ms: Date.now() - t0, detail: String(e && e.message || e).split("\n")[0] }); console.log("  FAIL  " + name + ": " + String(e && e.message || e).split("\n")[0]); } };
function walk(dir, base = dir) { const out = {}; for (const f of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, f.name); if (f.isDirectory()) Object.assign(out, walk(p, base)); else out[path.relative(base, p).split(path.sep).join("/")] = sha(fs.readFileSync(p)); } return out; }

async function main() {
  const outDir = path.resolve(arg("out") || path.join(ROOT, "qa-report", "package-acceptance")); fs.mkdirSync(outDir, { recursive: true });
  const report = { tool: "package-acceptance", platform: process.platform + " " + os.release(), arch: process.arch, node: process.version, steps, files: {} };
  console.log(`package acceptance on ${report.platform} (node ${process.version})`);
  if (flag("build")) await step("build with tools/package.js", () => { cp.execFileSync(process.execPath, [path.join(ROOT, "tools/package.js")], { cwd: ROOT, stdio: "pipe" }); return "dist/Federalis.zip"; });
  const zipPath = path.resolve(arg("zip") || path.join(ROOT, "dist", "Federalis.zip")); let zip, entries;
  await step("read the zip", () => { zip = fs.readFileSync(zipPath); entries = readZip(zip); report.zip = { path: zipPath, bytes: zip.length, sha256: sha(zip), entries: entries.length }; return `${entries.length} entries, ${(zip.length / 1e6).toFixed(1)} MB, sha256 ${report.zip.sha256.slice(0, 12)}`; });
  if (!entries) return finish(report, outDir);
  const top = entries[0].name.split("/")[0];
  await step("structure: portable names, one top folder, nothing that must not ship, every referenced file present", () => {
    const idx = entries.find(e => e.name === top + "/index.html"), bad = structure(entries, idx ? entryData(zip, idx).toString("utf8") : "");
    if (bad.length) throw new Error(bad.slice(0, 5).join("; ") + (bad.length > 5 ? ` (+${bad.length - 5} more)` : "")); return "ok";
  });
  if (failed) return finish(report, outDir);
  // a path with a space and a non-ASCII letter, as a real Windows user profile often has
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "Federalis Accept ü ")), mine = path.join(base, "own"), game = path.join(mine, top);
  await step("extract with Node, CRC-checking every file, into a path with a space and a non-ASCII letter", () => {
    let n = 0; for (const en of entries) { const dest = path.join(mine, ...en.name.split("/")); if (en.name.endsWith("/")) { fs.mkdirSync(dest, { recursive: true }); continue; } fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, entryData(zip, en)); n++; }
    report.files = walk(game); return `${n} files into ${base}`;
  });
  if (flag("os-extract")) await step("extract with the operating system's own tool and compare byte for byte", () => {
    const dest = path.join(base, "os");
    if (process.platform === "win32") {
      const env = { ...process.env, FEDERALIS_PACKAGE_ZIP: zipPath, FEDERALIS_PACKAGE_DESTINATION: dest };
      // Windows PowerShell must discover its own archive module when called from PowerShell 7.
      const modulePath = Object.keys(env).find(key => key.toLowerCase() === "psmodulepath");
      if (modulePath) delete env[modulePath];
      cp.execFileSync("powershell.exe", [
        "-NoProfile", "-NonInteractive", "-Command",
        "$ErrorActionPreference = 'Stop'; Expand-Archive -LiteralPath $env:FEDERALIS_PACKAGE_ZIP -DestinationPath $env:FEDERALIS_PACKAGE_DESTINATION -Force"
      ], { stdio: "pipe", env, encoding: "utf8" });
    }
    else cp.execFileSync("unzip", ["-q", zipPath, "-d", dest], { stdio: "pipe" });
    const theirs = walk(path.join(dest, top)), a = Object.keys(report.files), b = Object.keys(theirs), diff = [...new Set([...a, ...b])].filter(f => report.files[f] !== theirs[f]);
    if (diff.length) throw new Error(`${diff.length} file(s) differ between the two extractions, e.g. ${diff.slice(0, 3).join(", ")}`); return `${b.length} files identical`;
  });
  const url = pathToFileURL(path.join(game, "index.html")).href;
  const want = (arg("browsers") ?? "chromium").split(",").map(s => s.trim()).filter(Boolean);
  report.browsers = want;
  if (new Set(want).size !== want.length || want.some(n => !["msedge","chrome","chromium","webkit","firefox"].includes(n)))
    await step("browser selection", () => { throw Error("duplicate or unknown browser"); });
  if (failed) return finish(report, outDir);
  let pw;
  if (want.length) {
    await step("load Playwright", () => { pw = require("playwright"); });
    if (!pw) return finish(report, outDir);
  }
  for (const name of want) {
    const CHANNEL = { msedge: "msedge", chrome: "chrome" }[name], engine = CHANNEL ? pw.chromium : pw[name]; // msedge / chrome = the player's installed browser (Windows ships Edge)
    if (!engine) { await step(`browser ${name}`, () => { throw new Error("unknown browser"); }); continue; }
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-profile-" + name + "-")), problems = []; // the browser profile stays in a plain ASCII path: Chromium on Linux with no locale cannot persist storage under a non-ASCII profile directory (verified), which says nothing about the game; the GAME folder is the one with the space and the umlaut
    const open = async () => { const ctx = await engine.launchPersistentContext(profile, { viewport: { width: 1440, height: 900 }, offline: true, ...(CHANNEL ? { channel: CHANNEL } : {}) }); const p = ctx.pages()[0] || await ctx.newPage();
      p.on("pageerror", e => problems.push("page error: " + String(e.message).slice(0, 120))); p.on("console", m => { if (m.type() === "error") problems.push("console error: " + m.text().slice(0, 120)); });
      ctx.on("request", r => { if (!localResource(r.url())) problems.push("external request attempted"); });
      p.on("websocket", () => problems.push("websocket attempted"));
      p.on("requestfailed", r => problems.push("failed " + r.resourceType() + " request")); await p.goto(url); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined", null, { timeout: 15000 }); return { ctx, p }; };
    let saved = null;
    await step(`${name}: opens from file:// offline with no errors and no broken images`, async () => {
      const { ctx, p } = await open(); await p.waitForTimeout(400);
      const r = await p.evaluate(async () => { const imgs = [...document.images]; await Promise.all(imgs.map(i => i.decode ? i.decode().catch(() => { }) : 0)); return { title: document.title, imgs: imgs.length, broken: imgs.filter(i => !i.naturalWidth).length, text: document.body.innerText.length }; });
      const v = ctx.browser() ? ctx.browser().version() : ""; report["browser_" + name] = v; await ctx.close();
      if (problems.length) throw new Error(problems.slice(0, 3).join("; ")); if (r.broken) throw new Error(r.broken + " broken image(s)"); if (!/Federalis/.test(r.title)) throw new Error("unexpected title: " + r.title); if (r.text < 200) throw new Error("the first screen is empty");
      return `${r.imgs} images, ${v}`;
    });
    await step(`${name}: new game, eight quarters, save, close the browser, reopen the same profile, load, identical`, async () => {
      let { ctx, p } = await open();
      saved = await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 21, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; const start = G.n.q; for (let i = 0; i < 8; i++) { tick(1); if (G.n.q !== start + i + 1) throw Error("quarter did not advance once"); } if (sv("1", 1) === false || slotText("1") !== saveText()) throw Error("manual save was not persisted exactly"); return { q: G.n.q, nm: G.me.nm, text: saveText() }; });
      await ctx.close(); ({ ctx, p } = await open());
      const back = await p.evaluate(() => { const had = !!(localStorage.getItem("rps1")); const ok = ld("1"); return { had, ok: ok !== false && typeof G !== "undefined" && !!G, q: G && G.n.q, nm: G && G.me.nm, text: G && saveText() }; });
      await ctx.close(); if (problems.length) throw new Error(problems.slice(0, 3).join("; "));
      if (!back.had) throw new Error("the save was not in the browser's storage after a restart"); if (!back.ok) throw new Error("the save did not load after a restart");
      if (back.q !== saved.q || back.nm !== saved.nm) throw new Error(`loaded quarter ${back.q} / ${back.nm}, saved ${saved.q} / ${saved.nm}`); if (back.text !== saved.text) throw new Error("the loaded career differs from the saved one");
      return `quarter ${back.q}, ${back.text.length} characters identical`;
    });
  }
  const cmp = arg("compare");
  if (cmp) await step("compare every packaged file with another run", () => { const other = JSON.parse(fs.readFileSync(path.resolve(cmp), "utf8")).files || {}, all = [...new Set([...Object.keys(report.files), ...Object.keys(other)])], diff = all.filter(f => report.files[f] !== other[f]); if (diff.length) throw new Error(`${diff.length} file(s) differ, e.g. ${diff.slice(0, 5).join(", ")} (line endings changed by git on Windows would show here)`); return `${all.length} files identical`; });
  return finish(report, outDir);
}
function finish(report, outDir) { report.verdict = failed ? "FAIL" : report.browsers?.length ? "PASS" : "STRUCTURE_ONLY"; fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 1)); console.log(`\n${report.verdict}: ${steps.filter(s => s.ok).length} of ${steps.length} steps passed -> ${path.join(outDir, "report.json")}`); return failed ? 1 : 0; }

function localResource(url) { return /^(?:file:\/\/\/|data:|blob:)/i.test(url); }
module.exports = { localResource, readZip, entryData, structure, crc32, NEVER_SHIP };
if (require.main === module) main().then(c => process.exit(c), e => { console.error("PACKAGE ACCEPTANCE ERROR", e); process.exit(2); });
