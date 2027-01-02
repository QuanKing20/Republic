"use strict";
// CH61: consolidated desktop comparison package provenance, default-off isolation, frozen base and conflict gates.
// Task contract tests; they run without a built dist/ tree and fail if pins, overlays, freeze or package metadata drift.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(ROOT, p));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const lf = p => read(p).toString("utf8").replace(/\r\n/g, "\n");
const BASE = "a78f29c4c2ed89e3c5971a58f9f09607d7660eee";
const CH57 = "c2f810becc3d8142402f7413c86572185c69d190";
const CH56 = "1c0d01e1789a5eb2562f35c735d6646f57ecf005";
const CH51 = "4be6ae7b6ee295b6a850dc3d3d3dc9652393edfa";

test("frozen overlay copies match their exact source pins", () => {
  const expected = {
    "tools/qa/ch61/ch57/chamber-ch57-people.js": "2e9c9126fe5fd3f58f7882e1950cd3303ea2cce2c384578a07e4e7853fe83032",
    "tools/qa/ch61/ch57/chamber-ch57-people.css": "298577931507ea29d031cd6974c928557413742113da6d93a7d5e43bcc7205ac",
    "tools/qa/ch61/ch57/catalog-v2.json": "b79b56fef0ec6245cef8f88b90d46f4e4348c96cd8010586b608c45c0b4e7a81",
    "tools/qa/ch61/ch56/raceview.js": "bd570db8d13bb6f8bce00632fe28b74485c57f78700ba3db29016e31bcbedc32",
    "tools/qa/ch61/ch56/deskview.js": "95203221a5871381b1deb0dd33f445d186ecd1760b137944a24cfab75f14d7a9",
    "tools/qa/ch61/ch56/ch56.css": "c908b7200e9e0e44d878e40a717e65773ba9698c298ab17afaa860c27b8820c5"
  };
  for (const [f, h] of Object.entries(expected)) assert.equal(sha(read(f)), h, f);
  const build = fs.readFileSync(path.join(ROOT, "tools/qa/ch61/build.js"), "utf8");
  assert.match(build, new RegExp(BASE)); assert.match(build, new RegExp(CH57)); assert.match(build, new RegExp(CH56)); assert.match(build, new RegExp(CH51));
});

test("production source, index, gates and approved assets remain untouched on this branch", () => {
  for (const f of ["src/chamber-ch57-people.js", "src/chamber-ch57-people.css", "src/raceview.js", "src/deskview.js", "src/ch56.css"]) assert.equal(fs.existsSync(path.join(ROOT, f)), false, "production must not contain overlay " + f);
  const index = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.doesNotMatch(index, /chamber-ch57|raceview|deskview|ch56\.css/);
  const menu = fs.readFileSync(path.join(ROOT, "src/menu.js"), "utf8");
  assert.doesNotMatch(menu, /elx-view|ofx-view/);
  assert.match(menu, /localStorage\.getItem\("rpsSet"\)/); // production keeps its own key; the package copy uses comparisonStorage instead
  const ui = fs.readFileSync(path.join(ROOT, "src/ui.js"), "utf8");
  assert.doesNotMatch(ui, /dkPick|rkPick/);
});

test("base portrait catalog v1 stays frozen and catalog v2 is append-only 12 x 5 stages", () => {
  assert.equal(sha(Buffer.from(lf("assets/portraits/index.js"), "utf8")), "c723279d0314da7d3743e4a611382a5bc788c2844d160b34a317020074d33d72");
  const base = lf("assets/portraits/index.js");
  const cat = JSON.parse(read("tools/qa/ch61/ch57/catalog-v2.json"));
  assert.equal(cat.version, 2); assert.equal(cat.baseVersion, 1); assert.equal(cat.baseCount, 100);
  assert.equal(cat.added.length, 12);
  const ids = cat.added.map(e => e.i);
  assert.equal(new Set(ids).size, 12);
  const all = [];
  for (const e of cat.added) {
    assert.equal(e.n, 5); assert.deepEqual(e.b, [0, 1, 2, 3, 4]);
    assert.equal(base.includes('"i":"' + e.i + '"'), false, "v2 identity collides with frozen v1: " + e.i);
    for (const s of "abcde") {
      const f = "tools/qa/ch61/ch57/portraits/" + e.i + s + ".webp";
      assert.equal(fs.existsSync(path.join(ROOT, f)), true, f);
      all.push(sha(read(f)));
    }
  }
  assert.equal(all.length, 60); assert.equal(new Set(all).size, 60, "portrait stage files must be distinct");
});

test("CH57 People overlay is default-off, read-only and keeps saves and legacy v1 frozen", () => {
  const js = lf("tools/qa/ch61/ch57/chamber-ch57-people.js");
  assert.match(js, /set\(q \|\| "off"\)/);
  assert.match(js, /params\.get\("ch57"\) \|\| params\.get\("ch53"\)/);
  assert.match(js, /G\.catV = 2/);
  const code = js.replace(/\/\/[^\n]*/g, "");
  assert.doesNotMatch(code, /Math\.random|localStorage/);
  assert.doesNotMatch(code, /PFL\.push\(/); // never appends to the catalog at runtime except the fixed v1/v2 pool swap
  const css = lf("tools/qa/ch61/ch57/chamber-ch57-people.css");
  assert.match(css, /html\[data-ch57/); // scoped to explicit variant attributes
  assert.match(css, /html\[data-ch57cat\]/);
});

test("CH56 Elections/Office overlays are default-off and keep the real handlers", () => {
  const race = lf("tools/qa/ch61/ch56/raceview.js"), desk = lf("tools/qa/ch61/ch56/deskview.js"), css = lf("tools/qa/ch61/ch56/ch56.css");
  assert.match(race, /const rkOn=\(\)=>/); assert.match(race, /ST\.elx>0&&ST\.elx<=3\?ST\.elx\|0:0/);
  assert.match(desk, /const dkOn=\(\)=>/); assert.match(desk, /ST\.ofx>0&&ST\.ofx<=3\?ST\.ofx\|0:0/);
  assert.match(race, /rkPick\(orig\)\{const v=rkOn\(\);return v\?\(\)=>rkRoot\(v\):orig\}/);
  assert.match(desk, /dkPick\(orig\)\{const v=dkOn\(\);return v&&G&&G\.me&&!dkCit\(\)\?\(\)=>dkRoot\(v\):orig\}/);
  for (const h of ["fund()", "adBuy(", "outreach()", "prepDebate()", "askEnd("]) assert.ok(race.includes(h), "Elections handler preserved: " + h);
  for (const h of ["hire()", "rally(", "discharge(", "openPro("]) assert.ok(desk.includes(h), "Office handler preserved: " + h);
  assert.doesNotMatch(race + desk, /Math\.random/);
  assert.match(css, /\.rkv/); assert.match(css, /\.dkv/);
  const build = fs.readFileSync(path.join(ROOT, "tools/qa/ch61/build.js"), "utf8");
  assert.match(build, /electionsPreviewActive\(\) \{ if \(typeof rkOn/); // explicit precedence disclosed
  assert.match(build, /No automatic best-of/);
});

test("CH58 overlay remains default-off and scoped to its own attribute", () => {
  const css = lf("tools/qa/comparison-v8_4_2/chamber-ch58.css"), js = lf("tools/qa/comparison-v8_4_2/chamber-ch58.js");
  for (const line of css.split("\n").filter(l => /\{[^}]*$/.test(l) || l.includes("{"))) if (line.trim().startsWith("html")) assert.ok(line.includes('html[data-ch58="on"]'));
  assert.match(js, /set\(q === "on"\)/);
  const code = js.replace(/\/\/[^\n]*/g, "");
  assert.doesNotMatch(code, /Math\.random|G\.[A-Za-z]+\s*=/);
});

test("build script freezes production and rejects conflicts, missing anchors and overwrites", () => {
  const b = fs.readFileSync(path.join(ROOT, "tools/qa/ch61/build.js"), "utf8");
  for (const s of ["production file differs from exact #345 base", "refusing to overwrite existing portrait in candidate", "CH57 catalog id collides with frozen base PLIB", "candidate already contains CH57 overlay", "expected 1 match", "Move the previous dist/ChamberV84Consolidated aside first", "Build V8.4.2 first", "compatibility rule failed", "INTERNAL COMPARISON"]) assert.ok(b.includes(s), "build gate missing: " + s);
});

test("committed CH61 evidence manifests are present, labeled internal and match frozen overlay hashes", () => {
  const mf = path.join(ROOT, "docs/ch61/manifest.json");
  assert.equal(fs.existsSync(mf), true, "docs/ch61/manifest.json missing");
  const m = JSON.parse(fs.readFileSync(mf, "utf8"));
  assert.equal(m.schema, "federalis-ch61-consolidated-comparison/1");
  assert.equal(m.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE");
  assert.equal(m.base.head, BASE);
  assert.equal(m.sourcePins.ch57R1.pin, CH57); assert.equal(m.sourcePins.ch56.pin, CH56); assert.equal(m.sourcePins.ch51V841.pin, CH51);
  assert.equal(m.layers.ch57.catalog.added.length, 12);
  assert.equal(Object.keys(m.layers.ch57.assets).length, 60);
  assert.equal(m.layers.ch56.overlays.length, 3);
  assert.ok(m.priorities.some(p => /CH19/.test(p.conflict) && p.disclosed === true));
  assert.equal(m.defaultOff.switches.ch57.includes("Alt+Shift+P"), true);
  assert.equal(m.files["src/chamber-ch57-people.js"], "2e9c9126fe5fd3f58f7882e1950cd3303ea2cce2c384578a07e4e7853fe83032");
  assert.equal(m.files["src/ch56.css"], "c908b7200e9e0e44d878e40a717e65773ba9698c298ab17afaa860c27b8820c5");
});

test("CH61 package metadata records one extraction ZIP, checksum and internal-only label", () => {
  const f = path.join(ROOT, "docs/ch61/package.json");
  assert.equal(fs.existsSync(f), true, "docs/ch61/package.json missing");
  const p = JSON.parse(fs.readFileSync(f, "utf8"));
  assert.equal(p.schema, "federalis-ch61-package/1");
  assert.equal(p.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE");
  assert.match(p.sha256, /^[0-9a-f]{64}$/);
  assert.ok(p.bytes > 1000000); assert.ok(p.entries > 500);
  assert.equal(p.badFiles, 0); assert.equal(p.verifiedExtractionFiles, p.files);
  assert.equal(p.sha256, "ed80b0a65a6678c987531e4ff96be0c5a46eafa93eeddef71958bf47cead3aef");
  assert.equal(p.bytes, 16526391); assert.equal(p.entries, 707); assert.equal(p.files, 704);
  assert.ok(p.contains.some(x => /INTERNAL-COMPARISON-NOT-FOR-RELEASE/.test(x)));
  const r = fs.readFileSync(path.join(ROOT, "tools/qa/ch61/PACKAGE-README.txt"), "utf8");
  assert.match(r, /INTERNAL COMPARISON PACKAGE — NOT AN APPROVED RELEASE/);
  assert.match(r, /Freebuff 1 authored CH57 and does not certify its own artwork/);
  assert.match(r, /45% initials coverage in People is unresolved/);
  assert.match(r, /CH61-R1 corrective overlay/);
});

test("CH61 audit evidence records all tabs, four sizes, sparse/dense/citizen, journeys, parity and axe", () => {
  const a = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch61/audit.json"), "utf8"));
  const inv = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch61/inventory.json"), "utf8"));
  assert.equal(inv.tabs.length, 15);
  for (const st of ["dense", "sparse", "citizen"]) assert.equal(Object.keys(inv.states[st]).filter(k => !k.startsWith("var_")).length, 15);
  assert.equal(a.overview.parityPairs >= 30, true, "default-off parity pairs missing");
  assert.equal(a.overview.parityFailures, 0, "default-off parity failed");
  assert.equal(a.overview.pageErrors, 0, "page errors recorded");
  assert.equal(a.journeys.wizard.pass, true); assert.equal(a.journeys.navigation.pass, true);
  assert.equal(a.journeys.keyboard_people.pass, true); assert.equal(a.journeys.elections_clicks.pass, true);
  assert.equal(a.journeys.office_clicks.pass, true); assert.equal(a.journeys.save_export_import.pass, true);
  assert.equal(a.catalog.pass, true);
  const caps = a.overview.captures;
  const files = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch61/captures.json"), "utf8")).captures;
  assert.equal(files.length, caps); assert.ok(caps >= 100);
  assert.ok(files.some(c => c.name === "off-dense-people-1280x720") && files.some(c => c.name === "off-dense-people-2560x1600"));
  assert.ok(files.some(c => c.name === "ch57-A-sparse-people-1440x900") && files.some(c => c.name === "ch57-B-citizen-people-1440x900"));
  assert.ok(files.some(c => c.name === "ch56elx-3-dense-ballot-2560x1600") && files.some(c => c.name === "ch56ofx-2-dense-office-1280x720"));
  for (const s of ["contact-tabs-1440.jpg", "contact-variants-1440.jpg", "contact-sizes.jpg", "contact-states-sparse-citizen.jpg", "contact-ch58-creator.jpg"]) assert.equal(fs.existsSync(path.join(ROOT, "docs/ch61", s)), true, s);
});

test("CH61-R1 corrective overlay is scoped, default-off, view-only and recorded in the manifest", () => {
  const css = lf("tools/qa/ch61/r1.css"), js = lf("tools/qa/ch61/r1.js");
  assert.match(css, /html \.view \.rkv \.rk-switch button/);
  assert.match(css, /html \.view \.dkv \.dk-switch button/);
  assert.match(css, /html \.view \.dkv \.dk-q/);
  assert.match(css, /html\[data-ch57="A"\] \.view\[data-screen="People"\] > header\.scene/);
  assert.match(css, /height: auto !important/);
  assert.match(css, /\.rk-ballot h2 \{ color: var\(--pi\) !important; \}/);
  const code = js.replace(/\/\/[^\n]*/g, "");
  assert.doesNotMatch(code, /Math\.random|localStorage|rnd\(|G\.[A-Za-z]+\s*=/);
  assert.match(js, /let compact = false/);
  assert.match(js, /const PER = 24/);
  assert.match(js, /data-ch61-compact-toggle/);
  for (const f of ["src/ch61-r1.css", "src/ch61-r1.js"]) assert.equal(fs.existsSync(path.join(ROOT, f)), false, "production must not contain CH61-R1 overlay " + f);
  const index = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.doesNotMatch(index, /ch61-r1/);
  const build = fs.readFileSync(path.join(ROOT, "tools/qa/ch61/build.js"), "utf8");
  for (const s of ["CH61-R1 Elections switch type=button", "CH61-R1 Office Original aria-pressed", "CH61-R1 Nation metric accessible name", "src/ch61-r1.css", "src/ch61-r1.js"]) assert.ok(build.includes(s), "R1 build hook missing: " + s);
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch61/manifest.json"), "utf8"));
  assert.equal(m.schema, "federalis-ch61-consolidated-comparison/1");
  assert.equal(m.ch61R1.files["src/ch61-r1.css"].sha256, sha(read("tools/qa/ch61/r1.css")));
  assert.equal(m.ch61R1.files["src/ch61-r1.js"].sha256, sha(read("tools/qa/ch61/r1.js")));
  assert.ok(m.ch61R1.corrections.some(c => c.id === "ch56-switch"));
  assert.ok(m.ch61R1.corrections.some(c => c.id === "ch56-contrast"));
  assert.ok(m.ch61R1.corrections.some(c => c.id === "people-header-clip"));
  assert.ok(m.ch61R1.corrections.some(c => c.id === "nation-map-a11y"));
  assert.ok(m.ch61R1.corrections.some(c => c.id === "people-compact"));
  assert.equal(m.files["src/ch61-r1.css"], sha(read("tools/qa/ch61/r1.css")));
  assert.equal(m.files["src/ch61-r1.js"], sha(read("tools/qa/ch61/r1.js")));
});

test("CH61-R1 checks record passing contrast states, axe, keyboard, compact paging, geometry, zoom and save parity", () => {
  const r = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch61/r1-checks.json"), "utf8"));
  assert.equal(r.pass, true);
  assert.equal(r.contrast.failures.length, 0);
  assert.equal(r.contrast.rows.length, 36);
  assert.equal(r.axe.failures.length, 0);
  assert.ok(r.axe.rows.length >= 40);
  assert.equal(r.geometry.failures.length, 0);
  assert.equal(r.geometry.rows.length, 84);
  assert.equal(r.keyboard.pass, true);
  assert.equal(r.compact.pass, true);
  assert.equal(r.compact.facesStable, true);
  assert.equal(r.compact.duplicatePortraits, 0);
  assert.equal(r.compact.saveRoundtrip.stateEqual, true);
  assert.equal(r.compact.baseSaveLoadsInCandidate.exactState, true);
  const themes = new Set(r.contrast.rows.map(x => x.theme));
  for (const t of ["original", "foundation", "chamber-a", "chamber-b"]) assert.ok(themes.has(t), "theme missing: " + t);
  const z = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch61/zoom.json"), "utf8"));
  assert.equal(z.rows.length, 16); assert.equal(z.failures, 0); assert.equal(z.errors.length, 0);
  for (const s of ["People-A", "People-B", "Elections-A", "Elections-B", "Office-A", "Office-C", "Nation-default"]) assert.ok(z.rows.some(x => x.screen === s && x.zoom === 2), "zoom screen missing: " + s);
  const sh = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch61/r1-shots.json"), "utf8"));
  assert.equal(sh.rows.length, 8); assert.equal(fs.existsSync(path.join(ROOT, "docs/ch61", sh.sheet)), true);
  for (const row of sh.rows) assert.equal(fs.existsSync(path.join(ROOT, "docs/ch61", row.file)), true, row.file);
  const a = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch61/audit.json"), "utf8"));
  assert.equal(a.overview.axeTabViolations.length, 0, "default tab axe violations remain");
  assert.equal(a.overview.axeVariantViolations.length, 0, "variant axe violations remain");
  assert.equal(a.overview.parityFailures, 0);
  assert.equal(a.overview.pageErrors, 0);
});
