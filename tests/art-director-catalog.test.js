"use strict";
// Whole-catalog examination: the pure statistics must be able to fail, and the digest manifest must
// notice a changed approved asset.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), os = require("os"), path = require("path");
const C = require("../tools/qa/art-director/catalog");

const v = (...xs) => xs;

test("the catalog lists every visible asset by kind and keeps work-in-progress apart", () => {
  const list = C.catalog();
  const kinds = C.countBy(list);
  assert.ok(kinds.portrait > 0 && kinds.scene > 0, "the catalog must find the painted library");
  assert.ok(list.every(a => /^[a-f0-9]{64}$/.test(a.sha)), "every asset carries a digest");
  // WIP is its own kind: it ships nothing, so it must not be averaged into the shipping portrait set
  assert.ok(!list.some(a => a.kind === "portrait-wip" && !a.file.startsWith("assets/portraits_wip/")));
});

test("an outlier is measured against its own kind, not against the whole catalog", () => {
  const entries = [
    ...Array.from({ length: 9 }, (_, i) => ({ id: "p" + i, kind: "portrait", vector: v(0.5, 0.5, 0.5) })),
    { id: "odd", kind: "portrait", vector: v(0.9, 0.1, 0.5) },
    { id: "s0", kind: "scene", vector: v(0.1, 0.9, 0.2) },
  ];
  const r = C.analyse(entries);
  assert.strictEqual(r.kinds.portrait.outliers[0].id, "odd");
  assert.ok(r.kinds.portrait.outliers[0].distance > 0.1);
  // the scene is wildly different from the portraits, but it is not a portrait outlier
  assert.strictEqual(r.kinds.scene.examined, 1);
  assert.deepStrictEqual(r.kinds.scene.outliers.map(o => o.id), ["s0"]);
});

test("indistinguishable assets are reported as pairs, and merely similar ones are not", () => {
  const entries = [
    { id: "a", kind: "portrait", vector: v(0.4, 0.6) },
    { id: "b", kind: "portrait", vector: v(0.4, 0.6) },
    { id: "c", kind: "portrait", vector: v(0.45, 0.62) },
  ];
  const r = C.analyse(entries, { duplicateEps: 0.004 });
  assert.deepStrictEqual(r.kinds.portrait.indistinguishable.map(p => [p.a, p.b]), [["a", "b"]]);
  assert.strictEqual(r.kinds.portrait.indistinguishable_total, 1);
  // and with a wider tolerance the similar one joins, so the threshold is doing the work
  assert.strictEqual(C.analyse(entries, { duplicateEps: 0.08 }).kinds.portrait.indistinguishable_total, 3);
});

test("the distance spread is measured, so a flat catalog and a scattered one look different", () => {
  const flat = C.analyse([{ id: "a", kind: "k", vector: v(0.5, 0.5) }, { id: "b", kind: "k", vector: v(0.5, 0.5) }]);
  const scattered = C.analyse([{ id: "a", kind: "k", vector: v(0.1, 0.1) }, { id: "b", kind: "k", vector: v(0.9, 0.9) }, { id: "c", kind: "k", vector: v(0.1, 0.85) }]);
  assert.strictEqual(flat.kinds.k.distance.max, 0);
  assert.ok(scattered.kinds.k.distance.max > 0.3);
  assert.ok(scattered.kinds.k.distance.sd > flat.kinds.k.distance.sd);
});

test("a changed approved asset is caught by the manifest, and an untouched catalog reports nothing", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-catalog-"));
  const list = C.catalog().slice(0, 1);
  const { encode, solid } = require("../tools/qa/visual/png.js");
  const png = path.join(dir, "x.png");
  fs.writeFileSync(png, encode(solid(8, 8, [30, 40, 50])));
  const idx = path.join(dir, "index.json");
  fs.writeFileSync(idx, JSON.stringify({ schema: "republic.art.catalog/1", assets: [{ ...list[0], png }] }));
  const man = path.join(dir, "m.json");
  // the manifest agrees on one asset, disagrees on this one, and remembers one that is gone
  fs.writeFileSync(man, JSON.stringify({ schema: "republic.art.catalog.manifest/1", assets: [
    { file: list[0].file, sha: "a".repeat(64) },
    { file: "assets/scenes/removed.webp", sha: "b".repeat(64) },
  ] }));
  const r = C.report(idx, { manifest: path.relative(path.join(__dirname, ".."), man) });
  assert.strictEqual(r.coverage.assets, 1);
  assert.deepStrictEqual(r.stability.changed, [list[0].file], "a digest that no longer matches must be reported");
  assert.deepStrictEqual(r.stability.removed, ["assets/scenes/removed.webp"]);
  assert.deepStrictEqual(r.stability.added, []);
  // and a manifest that matches reports nothing changed: the check can pass, not only fail
  fs.writeFileSync(man, JSON.stringify({ schema: "republic.art.catalog.manifest/1", assets: [{ file: list[0].file, sha: list[0].sha }] }));
  const clean = C.report(idx, { manifest: path.relative(path.join(__dirname, ".."), man) });
  assert.deepStrictEqual(clean.stability, { compared: 1, changed: [], removed: [], added: [] });
});
