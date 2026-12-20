"use strict";
// Portrait library audit: file integrity, decode, metadata schema, coverage and repeated-face screen.
// Pure read-only over assets/portraits and catalog; no generation, no network, no mutation of assets/state.
// Usage: node tools/qa/portraits/audit.cjs [--out docs/portrait-quality-1220/audit.json] [--corr 0.82]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "../../..");
const CHROME = process.env.CHROMIUM_EXECUTABLE || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const STAGES = ["a", "b", "c", "d", "e"], AGES = [28, 42, 57, 72, 85];
function arg(name, def) { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : def; }
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
function webpSize(buf) {
  if (buf.slice(0, 4).toString() !== "RIFF" || buf.slice(8, 12).toString() !== "WEBP") return null;
  const tag = buf.slice(12, 16).toString();
  if (tag === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (tag === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (tag === "VP8L") { const b = buf.readUIntLE(21, 4); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
  return null;
}
async function main() {
  const outPath = path.resolve(ROOT, arg("out", "qa-report/portraits/audit.json"));
  const corrThreshold = +(arg("corr", "0.82"));
  const catalogSrc = fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8");
  const catalog = JSON.parse(catalogSrc.match(/\[.*\]/s)[0]);
  const dir = path.join(ROOT, "assets/portraits");
  const issues = [], files = [], byId = new Map();
  for (const e of catalog) {
    if (!/^[A-Za-z0-9_-]+$/.test(e.i)) issues.push(`bad id ${e.i}`);
    if (byId.has(e.i)) issues.push(`duplicate id ${e.i}`);
    byId.set(e.i, e);
    if (![0, 1, 2].includes(e.g)) issues.push(`bad g ${e.i}`);
    if (!Array.isArray(e.sk) || !e.sk.length || e.sk.some(x => !Number.isInteger(x) || x < 0 || x > 7)) issues.push(`bad sk ${e.i}`);
    if (!Number.isInteger(e.hc) || e.hc < 0 || e.hc > 4) issues.push(`bad hc ${e.i}`);
    if (![0, 1].includes(e.fh) || ![0, 1].includes(e.gl)) issues.push(`bad fh/gl ${e.i}`);
    if (!Array.isArray(e.b) || !e.b.length || e.b.some(x => !Number.isInteger(x) || x < 0 || x > 4)) issues.push(`bad bands ${e.i}`);
    if (e.n != null && ![3, 5].includes(e.n)) issues.push(`bad n ${e.i}`);
    for (const k of e.b) {
      const f = `${e.i}${STAGES[k]}.webp`, p = path.join(dir, f);
      if (!fs.existsSync(p)) { issues.push(`missing file ${f}`); continue; }
      const buf = fs.readFileSync(p), sz = webpSize(buf);
      files.push({ f, id: e.i, stage: STAGES[k], age: AGES[k], bytes: buf.length, sha256: sha(buf), ...(sz || {}) });
      if (!sz || buf.length < 4000) issues.push(`invalid or tiny ${f}`);
    }
  }
  const seenSha = new Map();
  for (const x of files) { if (!seenSha.has(x.sha256)) seenSha.set(x.sha256, []); seenSha.get(x.sha256).push(x.f); }
  const duplicatePayloads = [...seenSha.values()].filter(a => a.length > 1);
  for (const a of duplicatePayloads) issues.push("duplicate payload " + a.join(","));
  const actualFiles = fs.readdirSync(dir).filter(f => /\.webp$/i.test(f));
  const referenced = new Set(files.map(x => x.f));
  const orphans = actualFiles.filter(f => !referenced.has(f));
  // Decode + face-region thumbnails in actual Chrome.
  const b = await chromium.launch({ executablePath: CHROME, args: ["--disable-gpu", "--force-color-profile=srgb", "--allow-file-access-from-files", "--disable-web-security"] });
  let decode = [], thumbs = new Map();
  try {
    const p = await b.newPage();
    const tmpDir = path.join(ROOT, "qa-report/portraits/tmp"); fs.mkdirSync(tmpDir, { recursive: true });
    const tmp = path.join(tmpDir, "audit-canvas.html"); fs.writeFileSync(tmp, "<!doctype html><meta charset=utf-8><title>audit</title>");
    await p.goto(pathToFileURL(tmp).href);
    const list = files.map(x => ({ f: x.f, url: pathToFileURL(path.join(dir, x.f)).href }));
    const res = await p.evaluate(async list => {
      const out = [];
      for (const x of list) {
        const img = new Image(); img.src = x.url;
        let ok = false, why = "";
        try { await Promise.race([img.decode(), new Promise((_, rej) => setTimeout(() => rej(Error("decode timeout")), 8000))]); ok = img.naturalWidth > 0 && img.naturalHeight > 0; }
        catch (e) { why = String(e && e.message || e); }
        let vec = null;
        if (ok) {
          const cv = document.createElement("canvas"); cv.width = 32; cv.height = 32; const cx = cv.getContext("2d", { willReadFrequently: true });
          // face region: x 18%-82%, y 8%-72% of the 640x800 source
          cx.drawImage(img, img.naturalWidth * 0.18, img.naturalHeight * 0.08, img.naturalWidth * 0.64, img.naturalHeight * 0.64, 0, 0, 32, 32);
          const d = cx.getImageData(0, 0, 32, 32).data, v = new Float32Array(1024);
          for (let i = 0; i < 1024; i++) v[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
          vec = Array.from(v);
        }
        out.push({ f: x.f, ok, why, w: img.naturalWidth, h: img.naturalHeight, vec });
      }
      return out;
    }, list);
    decode = res.map(x => ({ f: x.f, ok: x.ok, why: x.why, w: x.w, h: x.h }));
    for (const x of res) if (x.vec) thumbs.set(x.f, x.vec);
  } finally { await b.close(); }
  for (const x of decode) {
    if (!x.ok) issues.push(`decode failed ${x.f} ${x.why}`);
    // Expected source framing is 640x800 (5:4 portrait); record exceptions instead of failing.
  }
  const dims = {}; for (const x of decode) { const k = x.w + "x" + x.h; dims[k] = (dims[k] || 0) + 1; }
  // Pairwise face-region correlation (all identity stages); largest correlations between different identities indicate repeated faces.
  const vecs = [], meta = [];
  for (const x of files) { const v = thumbs.get(x.f); if (!v) continue; let m = 0; for (let i = 0; i < 1024; i++) m += v[i]; m /= 1024; let nv = 0; const z = new Float32Array(1024); for (let i = 0; i < 1024; i++) { z[i] = v[i] - m; nv += z[i] * z[i]; } nv = Math.sqrt(nv) || 1; for (let i = 0; i < 1024; i++) z[i] /= nv; vecs.push(z); meta.push(x); }
  const top = [], selfMin = [];
  const corr = (a, b) => { let s = 0; for (let i = 0; i < 1024; i++) s += a[i] * b[i]; return s; };
  for (let i = 0; i < vecs.length; i++) for (let j = i + 1; j < vecs.length; j++) {
    if (meta[i].id === meta[j].id) continue;
    const c = corr(vecs[i], vecs[j]);
    if (c >= corrThreshold) top.push({ a: meta[i].f, b: meta[j].f, corr: +c.toFixed(4) });
  }
  top.sort((x, y) => y.corr - x.corr);
  // Self age continuity: consecutive stage correlation for each identity.
  for (const e of catalog) {
    const v = e.b.map(k => vecs[meta.findIndex(m => m.f === `${e.i}${STAGES[k]}.webp`)]).filter(Boolean);
    if (v.length > 1) { let mn = 1; for (let k = 1; k < v.length; k++) mn = Math.min(mn, corr(v[k - 1], v[k])); selfMin.push({ i: e.i, minConsecutive: +mn.toFixed(4) }); }
  }
  selfMin.sort((x, y) => x.minConsecutive - y.minConsecutive);
  // Metadata coverage by presentation and skin tone.
  const coverage = {};
  for (const e of catalog) for (const sk of e.sk) { const k = `${e.g}:${sk}`; coverage[k] = (coverage[k] || 0) + 1; }
  const report = {
    schema: "republic.portrait.audit/1", created: new Date().toISOString(),
    catalog: { identities: catalog.length, files: files.length, bytes: files.reduce((a, x) => a + x.bytes, 0), uniquePayloads: seenSha.size, duplicatePayloads: duplicatePayloads.length, orphanFiles: orphans.length },
    decode: { ok: decode.filter(x => x.ok).length, total: decode.length, dimensions: dims },
    issues, duplicatedPayloadFiles: duplicatePayloads, orphanFiles: orphans,
    coverageByPresentationSkin: coverage,
    repeatedFaceScreen: { method: "32x32 grayscale face-region Pearson correlation across all catalog stages; screen only, not biometric or identity certification", threshold: corrThreshold, pairs: top.slice(0, 40) },
    ageContinuityScreen: { method: "consecutive-stage face-region correlation within each identity; low values need visual review", lowest: selfMin.slice(0, 15) }
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true }); fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ catalog: report.catalog, decode: report.decode, issues: issues.slice(0, 10), repeatedPairs: top.length, topCorr: top.slice(0, 5), lowestSelf: selfMin.slice(0, 5) }, null, 2));
  if (issues.length) process.exitCode = 1;
}
main().catch(e => { console.error(e); process.exitCode = 1; });
