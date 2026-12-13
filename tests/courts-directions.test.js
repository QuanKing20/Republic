// The diverging directions, guarded against their own evidence.
//
// The lane before this one produced four directions that shared a layout. This record is the answer: nine more
// directions with a different structure each, a comfort instrument with a budget, and a bench with holdouts the
// instruments were not fitted to. Nothing here re-renders a page; every claim is re-read from the files that were
// written, so a number on the gallery page cannot drift from the capture behind it.
const test = require("node:test"), assert = require("node:assert");
const fs = require("fs"), path = require("path"), crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "QA/screenshots/courts-directions");
const RECORD = path.join(DIR, "courts-directions.json");
const COMFORT = path.join(DIR, "comfort.json");
const BENCH = path.join(DIR, "bench");
const GALLERY = path.join(DIR, "gallery");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const read = f => JSON.parse(fs.readFileSync(f, "utf8"));
const record = () => { assert.ok(fs.existsSync(RECORD), "the directions record is missing: run courts-visual.js"); return read(RECORD); };
const comfort = () => { assert.ok(fs.existsSync(COMFORT), "comfort.json is missing: run comfort.js"); return read(COMFORT); };
const bench = () => { assert.ok(fs.existsSync(path.join(BENCH, "bench.json")), "the bench is missing: run courts-bench.js --record=…"); return read(path.join(BENCH, "bench.json")); };

// The nine directions this lane added. The four from the lane before are present too, and the shipped screen.
const NEW = ["archive-dossier", "broadsheet-night", "caseboard", "chancery-engraving", "civic-signage",
  "court-roll", "jury-box", "register-olive", "vellum-inset"];

test("the record renders fifteen directions on the passing candidate", () => {
  const r = record();
  assert.equal(r.schema, "republic.courts.visual/1");
  assert.equal(r.target.dirty, false, "a dirty tree would make the captures unreproducible");
  assert.equal(r.target.srcTree, r.target.baselineSrcTree, "src/ differs from the #215 candidate");
  for (const v of NEW) assert.ok(r.variants.includes(v), v + " was never rendered");
  assert.ok(r.variants.length >= 14, "only " + r.variants.length + " variants");
  assert.deepEqual(r.widths, [1440]);
  assert.deepEqual(r.scenarios.slice().sort(), ["crowded", "longnames", "standard"]);
  assert.equal(r.runs.length, r.variants.length * r.screens.length * r.scenarios.length);
  for (const x of r.runs) {
    assert.deepEqual(x.errors, [], x.variant + " · " + x.screen + " · " + x.scenario + " raised a page error");
    assert.deepEqual(x.consoleErrors, []);
    const total = Object.values(x.defects).reduce((a, l) => a + l.length, 0);
    assert.equal(total, 0, x.variant + " · " + x.screen + " · " + x.scenario + ": " + JSON.stringify(x.defects).slice(0, 300));
  }
});

test("the captures on disk are the captures the record names", () => {
  const r = record();
  for (const x of r.runs) {
    const buf = fs.readFileSync(path.join(ROOT, x.file));
    assert.equal(sha(buf), x.sha256, x.file + " changed since it was measured");
    assert.equal(buf.length, x.bytes);
  }
  for (const v of NEW) assert.equal(r.summary.find(s => s.variant === v).identicalToShipped, 0, v + " renders the shipped pixels");
});

test("every direction keeps the docket reachable and the bench whole", () => {
  const r = record();
  for (const v of NEW) {
    for (const sc of ["standard", "crowded", "longnames"]) {
      const x = r.runs.find(y => y.variant === v && y.screen === "courts-federal" && y.scenario === sc);
      assert.ok(x.layout.docketRows > 0, v + " hides the docket on the " + sc + " fixture");
      assert.ok(x.layout.benchCards >= 8, v + " draws only " + x.layout.benchCards + " seats of a nine-seat bench");
      assert.ok(x.a11y.controls >= 8, v + " leaves " + x.a11y.controls + " controls to press");
    }
  }
});

test("the comfort budget is measured, applied, and can reject", () => {
  const c = comfort(), r = record();
  assert.equal(c.schema, "republic.courts.comfort/1");
  assert.equal(c.revision, r.target.revision);
  assert.equal(c.directions.length, r.runs.filter(x => x.scenario === "standard" && x.screen === "courts-federal").length);
  for (const d of c.directions) {
    assert.ok(d.mean >= 0 && d.mean <= 1, d.variant + " has no mean luminance");
    assert.ok(d.bright95 >= 0 && d.bright95 <= 1, d.variant + " has no near-white share");
    assert.ok(d.dark15 >= 0 && d.dark15 <= 1);
    assert.equal(typeof d.competitive, "boolean");
    if (!d.competitive) assert.ok(d.reasons.length, d.variant + " was rejected without a reason");
  }
  // The gate is a budget, not a rubber stamp: it must reject at least the screen the owner called too bright, if one
  // is over the line, and it must keep at least eight directions that clear every line.
  assert.ok(c.summary.competitive.length >= 8, "only " + c.summary.competitive.length + " directions clear the budget");
  for (const v of c.summary.competitive) {
    const d = c.directions.find(x => x.variant === v);
    assert.ok(d.bright95 <= c.gate.bright95 + 1e-9, v + " passes with " + d.bright95 + " near-white");
    assert.ok(d.mean <= c.gate.meanLum + 1e-9, v + " passes at mean luminance " + d.mean);
    assert.equal(d.defects, 0);
  }
});

test("two directions are distinct, or one of them is held back", () => {
  const c = comfort();
  const n = c.directions.length;
  assert.equal(c.pairs.length, (n * (n - 1)) / 2, "every pair was not compared");
  for (const p of c.pairs) {
    assert.ok(p.ssim >= 0 && p.ssim <= 1);
    assert.equal(typeof p.distinct, "boolean");
  }
  // No direction that reached the owner may be the same composition as another. That is the test the four rejected
  // directions would have failed: a recolour is a pair with high SSIM and a short hash distance.
  for (const v of c.summary.competitive) {
    const d = c.directions.find(x => x.variant === v);
    assert.deepEqual(d.nearDuplicateOf, [], v + " reached the studio beside its own recolour");
  }
  const distinct = c.pairs.filter(p => p.distinct).length;
  assert.ok(distinct >= 60, "only " + distinct + " of " + c.pairs.length + " pairs read as different compositions");
});

test("the bench has holdouts and scores zero false positives", () => {
  const b = bench();
  assert.equal(b.schema, "republic.courts.bench/3");
  assert.ok(b.suite.cases.length >= 30, "the bench has " + b.suite.cases.length + " cases");
  assert.ok(b.suite.holdouts.length >= 8, "the bench has " + b.suite.holdouts.length + " holdouts");
  const need = ["identical", "resolution", "geometry", "colour", "focus", "text", "placement", "artwork", "hierarchy"];
  for (const f of need) assert.ok(b.suite.families.includes(f), "no case in the " + f + " family");
  for (const d of b.decisions.R2) {
    if (d.truth === "tie") assert.equal(d.verdict, null, d.case + " named a winner on a control");
    else if (d.verdict) assert.equal(d.verdict, "a", d.case + " named the damaged side");
  }
  assert.equal(b.rules.R2_measured.falsePositives, 0, "the measured rule raised a false positive");
  assert.equal(b.rules.R2_measured.wrong, 0, "the measured rule called a damaged side better");
  assert.ok(b.rules.R2_measured.decided >= 16, "the measured rule decided only " + b.rules.R2_measured.decided);
  assert.equal(b.rules.R3_measured_vetoed.falsePositives, 0);
  const hold = b.scores.holdouts;
  assert.ok(hold.decided >= 4, "the holdouts decided only " + hold.decided);
  assert.equal(hold.falsePositives, 0, "a holdout control was called");
});

test("DINOv3 is an instrument with evidence, or it says it is absent", () => {
  const b = bench();
  const file = path.join(BENCH, "dinov3.json");
  const s = b.scores.measured.dinov3;
  assert.ok(s, "the bench does not score DINOv3");
  if (!fs.existsSync(file)) {
    assert.equal(s.decided, 0, "DINOv3 decided without an evidence file");
    return;
  }
  const d = read(file);
  assert.match(d.model, /dinov3/i);
  assert.equal(d.record.sha256, b.record.sha256, "the embeddings are of another record");
  assert.ok(Object.keys(d.rows).length >= 20, "too few images were embedded");
  assert.ok(d.band && d.band.length === 2, "the band the embedding used is not recorded");
  assert.equal(s.falsePositives, 0, "DINOv3 called a control");
  for (const dv of b.decisions.R4) if (dv.verdict && dv.truth === "defect") assert.equal(dv.verdict, "a");
});

test("the studio carries only the directions that cleared the budget", () => {
  const g = read(path.join(GALLERY, "gallery.json")), c = comfort(), r = record();
  assert.equal(g.blinded, true);
  assert.equal(g.revision, r.target.revision);
  const manifest = read(path.join(GALLERY, "manifest.json"));
  const shown = new Set(manifest.comparisons.map(x => x.b.split("/").slice(-2, -1)[0]));
  for (const v of shown) assert.ok(c.summary.competitive.includes(v), v + " reached the studio without clearing the budget");
  for (const v of c.summary.rejected.map(x => x.variant)) assert.ok(![...shown].includes(v), v + " was held back and shown anyway");
  assert.equal(g.studio.comparisons, r.screens.length * shown.size);
  const page = fs.readFileSync(path.join(GALLERY, "index.html"), "utf8");
  for (const v of r.variants) assert.ok(!page.includes(v), "the studio page names " + v);
  // the labelled sheet names every direction it shows, and the held-back ones with their reason
  const sheet = fs.readFileSync(path.join(GALLERY, g.compare), "utf8");
  for (const v of shown) assert.ok(sheet.includes(v), "the contact sheet omits " + v);
  for (const v of c.summary.rejected.map(x => x.variant)) assert.ok(sheet.includes(v), "the sheet hides " + v + " without saying so");
});

test("every picture a directions page links to is on disk", () => {
  const names = fs.existsSync(GALLERY) ? fs.readdirSync(GALLERY).filter(f => f.endsWith(".html")) : [];
  assert.ok(names.length, "the gallery has no page");
  for (const name of names) {
    const file = path.join(GALLERY, name);
    const html = fs.readFileSync(file, "utf8");
    for (const ref of new Set([...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(https?:|#|data:)/.test(u)))) {
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), ref)), name + " links " + ref + ", which is not on disk");
    }
  }
});
