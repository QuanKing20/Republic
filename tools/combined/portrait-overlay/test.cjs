"use strict";
// Static and package-level tests for the staged portrait overlay.
// Usage: node --test tools/combined/portrait-overlay/test.cjs
// Optional: PORTRAIT_OVERLAY_PACKAGE=<overlay package> for launcher/snapshot checks.
const { test } = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process"), os = require("os");
const HERE = __dirname, REPO = path.resolve(HERE, "../../..");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const readJson = p => JSON.parse(fs.readFileSync(p, "utf8"));
const baseline = readJson(path.join(HERE, "baseline.json"));
const manifest = readJson(path.join(HERE, "overlay/manifest.json"));
const catalog = readJson(path.join(HERE, "overlay/catalog.json"));
const hashes = new Map(fs.readFileSync(path.join(HERE, "baseline-assets.sha256"), "utf8").trim().split(/\r?\n/).map(l => { const [h, f] = l.split(/\s+/); return [f, h]; }));
function webpSize(buf) {
  if (buf.length < 30 || buf.slice(0, 4).toString() !== "RIFF" || buf.slice(8, 12).toString() !== "WEBP") return null;
  const tag = buf.slice(12, 16).toString();
  if (tag === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (tag === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (tag === "VP8L") { const b = buf.readUIntLE(21, 4); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
  return null;
}
test("historical catalog and 500 baseline payloads in the source tree are unchanged", () => {
  const idx = fs.readFileSync(path.join(REPO, "assets/portraits/index.js"));
  const lf = idx.toString("utf8").replace(/\r\n/g, "\n");
  assert.equal(sha(Buffer.from(lf, "utf8")), baseline.catalog.sha256, "historical catalog hash changed");
  assert.equal(baseline.catalog.identities, 100);
  assert.equal(hashes.size, 500);
  for (const [f, h] of hashes) {
    const p = path.join(REPO, "assets/portraits", f);
    assert.ok(fs.existsSync(p), "baseline asset missing: " + f);
    assert.equal(sha(fs.readFileSync(p)), h, "baseline asset changed: " + f);
  }
});
test("overlay stages exactly the 36 reviewed additions from commit 0fce9ba4", () => {
  assert.equal(manifest.sourceCommit, "0fce9ba41420795d7f984d53f694dadbc2a2d598");
  assert.equal(catalog.length, 36);
  assert.equal(manifest.count, 36);
  assert.equal(manifest.files, 180);
  assert.equal(new Set(catalog.map(e => e.i)).size, 36);
  assert.equal(new Set(manifest.ids).size, 36);
  assert.deepEqual([...manifest.ids].sort(), catalog.map(e => e.i).sort());
  assert.equal(Object.keys(manifest.assetSha256).length, 180);
  const assets = path.join(HERE, "overlay/assets/portraits");
  const actual = fs.readdirSync(assets).filter(f => f.endsWith(".webp")).sort();
  assert.equal(actual.length, 180);
  const seen = new Set();
  let bytes = 0;
  for (const e of catalog) {
    assert.ok([0, 2].includes(e.g), "presentation");
    assert.ok(Array.isArray(e.sk) && e.sk.length && e.sk.every(x => Number.isInteger(x) && x >= 0 && x <= 7));
    assert.ok(Number.isInteger(e.hc) && e.hc >= 0 && e.hc <= 4);
    assert.ok([0, 1].includes(e.fh) && [0, 1].includes(e.gl));
    assert.deepEqual(e.b, [0, 1, 2, 3, 4]);
    assert.equal(e.n, 5);
    for (const st of "abcde") {
      const f = e.i + st + ".webp", buf = fs.readFileSync(path.join(assets, f)), meta = manifest.assetSha256[f];
      assert.ok(meta && meta.sha256 === sha(buf) && meta.bytes === buf.length, "manifest mismatch " + f);
      assert.deepEqual(webpSize(buf), { w: 640, h: 800 }, "size " + f);
      assert.ok(!seen.has(meta.sha256), "duplicate payload " + f);
      seen.add(meta.sha256); bytes += buf.length;
    }
  }
  assert.equal(bytes, manifest.bytes);
  assert.equal(sha(fs.readFileSync(path.join(HERE, "overlay/catalog.json"))), manifest.overlayCatalogSha256);
  assert.equal(baseline.libraryWhenActive, 148);
  assert.equal(baseline.existingExtraOverlays.ch57Catalog.identities, 12);
  assert.equal(baseline.existingExtraOverlays.ch102Catalog.identities, 36);
});
test("overlay ids and filenames cannot collide with the V11 historical/extended catalogs", () => {
  const idx = fs.readFileSync(path.join(REPO, "assets/portraits/index.js"), "utf8");
  const baseIds = JSON.parse(idx.match(/\[.*\]/s)[0]).map(e => e.i);
  const existing = new Set(baseIds);
  for (const e of catalog) assert.equal(existing.has(e.i), false, "overlay id collides with baseline: " + e.i);
  assert.equal(baseIds.length, 100);
  const pkg = process.env.PORTRAIT_OVERLAY_PACKAGE;
  if (pkg) {
    const root = path.resolve(pkg);
    const ch57 = [...fs.readFileSync(path.join(root, "src/chamber-ch57-catalog.js"), "utf8").matchAll(/"i"\s*:\s*"([^"]+)"/g)].map(m => m[1]);
    const ch102 = [...fs.readFileSync(path.join(root, "src/ch102-art-catalog.js"), "utf8").matchAll(/"i"\s*:\s*"([^"]+)"/g)].map(m => m[1]);
    for (const e of catalog) { assert.equal(ch57.includes(e.i), false, "overlay id collides with CH57: " + e.i); assert.equal(ch102.includes(e.i), false, "overlay id collides with CH102: " + e.i); }
    assert.equal(ch57.length, 12);
    assert.equal(ch102.length, 36);
  }
});
test("applier refuses a modified catalog or replay and preserves baseline bytes", () => {
  const pkg = process.env.PORTRAIT_OVERLAY_PACKAGE;
  if (!pkg) return; // static checks above still run everywhere; package test runs when V11 copy is supplied
  const root = path.resolve(pkg);
  const { snapshot } = require(path.join(root, "tools/runtime-profile/launch.cjs"));
  const receipt = snapshot(root, path.join(root, "tools/runtime-profile")).receipt;
  const applied = readJson(path.join(HERE, "evidence/apply-receipt.json"));
  assert.equal(receipt.files, 1034);
  assert.equal(receipt.hash, applied.package.inventorySha256);
  assert.equal(sha(fs.readFileSync(path.join(root, "assets/portraits/index.js"))), baseline.catalog.sha256);
  for (const [f, h] of hashes) assert.equal(sha(fs.readFileSync(path.join(root, "assets/portraits", f))), h, f);
  assert.equal(fs.readFileSync(path.join(root, "assets/portraits/overlay-catalog.js"), "utf8").includes("PF_OVERLAY_CATALOG"), true);
  // Replay on the already-applied copy must fail closed.
  const replay = cp.spawnSync(process.env.PYTHON || "python", [path.join(HERE, "apply.py"), root], { encoding: "utf8" });
  assert.notEqual(replay.status, 0, "replay must be rejected");
  // A changed historical catalog must be rejected too.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "republic-overlay-negative-"));
  try {
    fs.cpSync(root, tmp, { recursive: true });
    fs.appendFileSync(path.join(tmp, "assets/portraits/index.js"), "\n");
    const bad = cp.spawnSync(process.env.PYTHON || "python", [path.join(HERE, "apply.py"), tmp], { encoding: "utf8" });
    assert.notEqual(bad.status, 0, "changed catalog must be rejected");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
