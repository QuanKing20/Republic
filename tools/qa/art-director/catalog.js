"use strict";
// Whole-catalog artwork examination for the Art Director (#169).
//
// The visual review only ever looked at a sample of the art. The catalog is 500 painted portraits, 18
// work-in-progress portraits and 14 painted scenes, all WebP, and the measurement code in features.js
// reads PNG. Rather than write a second, divergent set of measurements, this normalises each asset to a
// small PNG once (Chromium decodes WebP; the bytes are handed to a canvas as a data URL so nothing is
// fetched over the network) and then measures every asset with the same `features()` the reviewer uses.
//
// What the report is for:
//   * coverage — how much of the active catalog was actually examined, not how much exists;
//   * outliers — assets far from the centroid of their own kind, which are where an inconsistent
//     technique or a wrong-crop shows up;
//   * duplicates — assets whose measurements are indistinguishable, which usually means a painted file
//     was reused where a distinct face or setting was intended;
//   * stability — a digest manifest, so a later run can prove that approved artwork was not modified.
//
// None of it is a taste judgement. A distance is a measurement; whether the picture is good is not in it.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { features, VECTOR_KEYS } = require("./features");

const ROOT = path.join(__dirname, "..", "..", "..");
const sha = buf => crypto.createHash("sha256").update(buf).digest("hex");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")), f = process.argv.find(x => x === "--" + n); if (a) return a.slice(n.length + 3); return f ? true : null; };
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;

/** Every asset the game can actually show, by kind. WIP portraits are listed separately: they ship nothing. */
function catalog(root = ROOT) {
  const kinds = { portrait: "assets/portraits", scene: "assets/scenes", "portrait-wip": "assets/portraits_wip" };
  const out = [];
  for (const [kind, dir] of Object.entries(kinds)) {
    const abs = path.join(root, dir);
    if (!fs.existsSync(abs)) continue;
    for (const f of fs.readdirSync(abs).sort()) {
      if (!/\.(webp|png|jpe?g)$/i.test(f)) continue;
      const file = path.join(abs, f);
      out.push({ kind, name: f, file: rel(file), bytes: fs.statSync(file).size, sha: sha(fs.readFileSync(file)) });
    }
  }
  return out;
}

/** Decode in the browser and re-encode as PNG at a fixed width, so measurement is one code path. */
async function normalise(assets, out, maxWidth = 320) {
  const { chromium } = require("playwright");
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent("<canvas id=c></canvas>");
  const index = [];
  for (const a of assets) {
    const b64 = fs.readFileSync(path.join(ROOT, a.file)).toString("base64");
    const mime = /\.png$/i.test(a.file) ? "image/png" : /\.jpe?g$/i.test(a.file) ? "image/jpeg" : "image/webp";
    const got = await page.evaluate(async ({ b64, mime, maxWidth }) => {
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("decode failed")); img.src = "data:" + mime + ";base64," + b64; });
      const scale = Math.min(1, maxWidth / img.naturalWidth);
      const c = document.getElementById("c");
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, c.width, c.height);
      return { png: c.toDataURL("image/png"), width: c.width, height: c.height, natural: [img.naturalWidth, img.naturalHeight] };
    }, { b64, mime, maxWidth });
    const png = Buffer.from(got.png.split(",")[1], "base64");
    const file = path.join(out, a.file.replace(/[\\/]/g, "_").replace(/\.(webp|jpe?g|png)$/i, "") + ".png");
    fs.writeFileSync(file, png);
    index.push({ ...a, png: rel(file), width: got.width, height: got.height, natural: got.natural });
  }
  await browser.close();
  fs.writeFileSync(path.join(out, "index.json"), JSON.stringify({ schema: "republic.art.catalog/1", normalised_at: new Date().toISOString(), maxWidth, assets: index }, null, 1) + "\n");
  return { out: rel(out), assets: index.length, kinds: countBy(index) };
}

const countBy = list => list.reduce((m, a) => (m[a.kind] = (m[a.kind] || 0) + 1, m), {});

const dist = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
function centroid(vectors) {
  if (!vectors.length) return null;
  const dim = vectors[0].length, c = new Array(dim).fill(0);
  for (const v of vectors) for (let i = 0; i < dim; i++) c[i] += v[i] / vectors.length;
  return c;
}

/**
 * Per-kind statistics. Pure, so it can be tested without a browser:
 * {kind: [{id, vector}]} -> centroids, distance spread, outliers and indistinguishable pairs.
 */
function analyse(entries, opts = {}) {
  const byKind = new Map();
  for (const e of entries) {
    if (!byKind.has(e.kind)) byKind.set(e.kind, []);
    byKind.get(e.kind).push(e);
  }
  const kinds = {};
  for (const [kind, list] of byKind) {
    const c = centroid(list.map(e => e.vector));
    const scored = list.map(e => ({ id: e.id, distance: dist(e.vector, c) })).sort((a, b) => b.distance - a.distance);
    const ds = scored.map(s => s.distance), mean = ds.reduce((a, b) => a + b, 0) / (ds.length || 1);
    const sd = Math.sqrt(ds.reduce((s, d) => s + (d - mean) ** 2, 0) / (ds.length || 1));
    // indistinguishable pairs: below DUPLICATE_EPS on every component, not merely "close"
    const pairs = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      if (dist(list[i].vector, list[j].vector) <= (opts.duplicateEps ?? 0.004)) pairs.push({ a: list[i].id, b: list[j].id, distance: round(dist(list[i].vector, list[j].vector), 5) });
    }
    kinds[kind] = {
      examined: list.length,
      centroid: c.map(v => round(v)),
      distance: { mean: round(mean), sd: round(sd), max: round(ds[0] || 0) },
      outliers: scored.slice(0, opts.outliers ?? 5).map(s => ({ id: s.id, distance: round(s.distance) })),
      indistinguishable: pairs.slice(0, opts.duplicates ?? 10),
      indistinguishable_total: pairs.length,
    };
  }
  return { schema: "republic.art.catalog.report/1", advisory: true, note: "Distances are measurements of the picture, not judgements about it.", kinds };
}

function report(indexFile, opts = {}) {
  const index = JSON.parse(fs.readFileSync(indexFile, "utf8"));
  const entries = index.assets.map(a => {
    const f = features(fs.readFileSync(path.resolve(ROOT, a.png)));
    return { id: a.file, kind: a.kind, sha: a.sha, vector: f.vector, measured: f.measured, natural: a.natural };
  });
  const get = n => entries.find(e => e.id === n);
  const file = opts.manifest ? path.resolve(ROOT, opts.manifest) : null;
  let stability = null;
  if (file) {
    const prev = JSON.parse(fs.readFileSync(file, "utf8"));
    const now = new Map(entries.map(e => [e.id, e.sha]));
    const changed = prev.assets.filter(a => now.has(a.file) && now.get(a.file) !== a.sha).map(a => a.file);
    const gone = prev.assets.filter(a => !now.has(a.file)).map(a => a.file);
    stability = { compared: prev.assets.length, changed, removed: gone, added: entries.filter(e => !prev.assets.some(a => a.file === e.id)).map(e => e.id) };
  }
  return { ...analyse(entries, opts), coverage: { assets: entries.length, kinds: countBy(entries), vector: VECTOR_KEYS.length }, stability, entries: entries.map(e => ({ id: e.id, kind: e.kind, sha: e.sha, natural: e.natural, measured: e.measured })) };
}

/** The digest manifest a later run compares against: approved artwork must not change under a design pass. */
function manifest(entriesOrIndex) { return { schema: "republic.art.catalog.manifest/1", at: new Date().toISOString(), assets: entriesOrIndex }; }

async function main() {
  const out = path.resolve(ROOT, arg("out") || path.join("qa-report", "art-director", "catalog"));
  if (flag("catalog")) return console.log(JSON.stringify({ assets: catalog().length, kinds: countBy(catalog()) }, null, 1));
  if (flag("normalise") || flag("normalize")) return console.log(JSON.stringify(await normalise(catalog(), out, Number(arg("width") || 320)), null, 1));
  const idx = path.join(out, "index.json");
  if (!fs.existsSync(idx)) throw new Error("no normalised catalog at " + rel(idx) + "; run with --normalise first");
  const r = report(idx, { manifest: arg("manifest") || null });
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(r, null, 1) + "\n");
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest(r.entries.map(e => ({ file: e.id, sha: e.sha }))), null, 1) + "\n");
  console.log(JSON.stringify({ coverage: r.coverage, kinds: Object.fromEntries(Object.entries(r.kinds).map(([k, v]) => [k, { examined: v.examined, max: v.distance.max, outliers: v.outliers.slice(0, 3), indistinguishable_total: v.indistinguishable_total }])), stability: r.stability }, null, 1));
}
function flag(n) { return process.argv.includes("--" + n); }

module.exports = { catalog, normalise, analyse, report, manifest, centroid, dist, countBy };
if (require.main === module) main().catch(e => { console.error(e.message); process.exitCode = 1; });
