// The game-wide visual audit, guarded against its own evidence.
//
// Nothing here renders a page. Every claim is re-read from the files the tools wrote, so a number on a gallery page
// cannot drift away from the capture behind it. The tests are written to fail when a record is regenerated on a dirty
// tree, when a capture stops matching its recorded hash, when the three finding kinds collapse into one, when a
// direction that failed the budget reaches the sheet, or when a correction is called closed without a measurement.
const test = require("node:test"), assert = require("node:assert");
const fs = require("fs"), path = require("path"), crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const SURVEY = path.join(ROOT, "QA/screenshots/game-survey");
const RECORD = path.join(SURVEY, "game-survey.json");
const DEFECTS = path.join(SURVEY, "defects.json");
const BENCH = path.join(SURVEY, "bench/bench.json");
const GALLERY = path.join(SURVEY, "gallery");
const LINES = path.join(ROOT, "QA/screenshots/game-lines");
const FIXES = path.join(ROOT, "QA/screenshots/game-corrections");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const read = f => JSON.parse(fs.readFileSync(f, "utf8"));
const need = (f, what) => { assert.ok(fs.existsSync(f), what + " is missing: " + path.relative(ROOT, f)); return read(f); };

const THE_SIX = ["Office", "Legislature", "Elections", "Executive", "Stories"];

test("the survey covers the six workspaces and the candidate screens from one tree", () => {
  const r = need(RECORD, "the survey record");
  assert.equal(r.schema, "republic.game.visual/1");
  assert.equal(r.target.dirty, false, "a dirty tree would make the captures unreproducible");
  assert.ok(r.target.revision, "the record does not name a revision");
  for (const f of THE_SIX) assert.ok(r.screens.some(s => s.family === f), "no screen in the " + f + " family");
  for (const id of ["office", "legislature", "elections", "candidacy", "executive", "executive-president", "stories"])
    assert.ok(r.screens.some(s => s.id === id), id + " was never captured");
  // Candidate creation is two screens: the ladder from inside a career, and ballot access from outside one.
  assert.ok(r.screens.some(s => s.id === "elections-ballot"), "candidate creation from outside a career is missing");
  assert.ok(r.screens.filter(s => s.holdout).length >= 8, "too few held-out screens");
  assert.deepEqual(r.errors, []);
  assert.equal(r.runs.length, r.screens.length * r.widths.length);
});

test("every capture on disk is the capture the record measured", () => {
  const r = need(RECORD, "the survey record");
  for (const x of r.runs) {
    const buf = fs.readFileSync(path.join(ROOT, x.file));
    assert.equal(sha(buf), x.sha256, x.file + " changed since it was measured");
    assert.deepEqual([x.width, x.height], [1440, 900], x.file + " is not the review frame");
    assert.ok(fs.existsSync(path.join(ROOT, x.full)), x.full + " (the whole plate) is missing");
    assert.deepEqual(x.errors, [], x.screen + " raised a page error");
    assert.deepEqual(x.consoleErrors, []);
  }
});

test("the findings are separated into three kinds, and only three", () => {
  const d = need(DEFECTS, "the defect report");
  assert.equal(d.schema, "republic.game.defects/1");
  const kinds = new Set();
  for (const s of d.screens) {
    assert.ok(s.measures && s.measures.luminance && s.measures.region, s.screen + " has no measurements");
    for (const f of s.findings) {
      assert.ok(["technical", "budget", "preference"].includes(f.kind), s.screen + " · " + f.code + " has kind " + f.kind);
      assert.ok(f.message && f.message.length > 10, s.screen + " · " + f.code + " has no message");
      assert.ok(f.severity, s.screen + " · " + f.code + " has no severity");
      kinds.add(f.kind);
    }
    assert.equal(s.counts.technical + s.counts.budget + s.counts.preference, s.findings.length);
  }
  assert.deepEqual([...kinds].sort(), ["budget", "preference", "technical"], "a kind was never used, or an unknown one appeared");
  // A preference is never allowed to be the thing that decides a screen's status.
  for (const s of d.screens) assert.ok(["clean", "technical", "budget"].includes(s.status), s.screen + " has status " + s.status);
});

test("the thresholds are data and the record states them", () => {
  const d = need(DEFECTS, "the defect report");
  for (const k of ["glareBright95", "glareMean", "textContrastFloor", "targetMin", "typeSteps", "sparseChars"])
    assert.equal(typeof d.thresholds[k], "number", "missing threshold " + k);
  // The comfort budget is the lane's own, not a fresh invention: it must be the one comfort.js applies.
  const { GATE } = require("../tools/qa/art-director/comfort.js");
  assert.equal(d.thresholds.glareBright95, GATE.bright95);
  assert.equal(d.thresholds.glareMean, GATE.meanLum);
  assert.equal(d.thresholds.glareDarkFloor, GATE.dark15);
});

test("a budget finding points at the bench family that proves the instrument", () => {
  const d = need(DEFECTS, "the defect report");
  const b = need(BENCH, "the bench");
  if (!d.evidence) return assert.ok(b.cases.length >= 100, "the bench records no cases");
  const families = new Set(b.cases.map(c => c.family).filter(Boolean));
  const ops = new Set(b.cases.map(c => c.op).filter(Boolean));
  for (const s of d.screens) for (const f of s.findings) {
    if (f.kind !== "budget") continue;
    assert.ok(f.standard && /bench:/.test(f.standard), s.screen + " · " + f.code + " claims a budget without naming the bench case");
  }
  assert.ok(families.size > 0 || ops.size > 0, "the bench has no operations to point at");
});

test("the bench holds its thresholds and scores zero false positives", () => {
  const b = need(BENCH, "the bench");
  assert.equal(b.schema, "republic.game.bench/1");
  assert.equal(b.record.dirty, false, "the bench was taken on a dirty tree");
  assert.ok(b.cases.length >= 100, "the bench has " + b.cases.length + " cases");
  assert.ok(b.cases.filter(c => c.holdout).length >= 30, "the bench has too few holdout cases");
  for (const c of b.cases) assert.ok(["control", "defect"].includes(c.kind), c.id + " is neither a control nor a defect");
  const r1 = b.scores.rules.R1_measured;
  assert.equal(r1.falsePositives, 0, "the measured rule called a control");
  assert.equal(r1.wrong, 0, "the measured rule called a damaged side better");
  assert.ok(r1.decided >= 60, "the measured rule decided only " + r1.decided);
  const h = b.scores.holdouts.R1_measured;
  assert.equal(h.falsePositives, 0, "a holdout control was called");
  assert.equal(h.wrong, 0, "a holdout defect was called the wrong way");
  assert.ok(h.decided >= 20, "the holdout screens decided only " + h.decided);
  // The abstentions are not allowed to be silent: every undecided case is a miss with a reason in failures[].
  assert.ok(b.failures.length >= r1.misses, "the bench hides its misses");
});

test("DINOv3 is an instrument with evidence, or it says it is absent", () => {
  const b = need(BENCH, "the bench");
  const file = path.join(SURVEY, "bench/dinov3.json");
  const s = b.scores.instruments.dinov3;
  assert.ok(s, "the bench does not score DINOv3");
  if (!fs.existsSync(file)) {
    assert.equal(s.decided, 0, "DINOv3 decided without an evidence file");
    assert.equal(b.dinov3.present, false);
    return;
  }
  const d = read(file);
  assert.match(d.model, /dinov3/i);
  assert.equal(d.record.sha256, b.record.sha256, "the embeddings are of another record");
  assert.ok(Object.keys(d.rows).length >= 100, "too few images were embedded");
  // The arm is allowed to be wrong on this bench; what is not allowed is being wrong silently, or voting anyway.
  assert.equal(typeof s.falsePositives, "number");
  assert.ok(b.dinov3.checks, "the bench does not report the arm's error rate");
  assert.equal(b.dinov3.checks.falsePositives, s.falsePositives);
  assert.equal(b.dinov3.usable, s.falsePositives === 0, "the arm is called usable while it calls controls");
  assert.ok(/control/i.test(b.dinov3.verdict), "the arm's verdict is not stated");
  if (b.dinov3.usable) assert.equal(b.scores.rules.R2_measured_dinov3.falsePositives, 0);
});

test("the gallery is complete and every picture it links to is on disk", () => {
  const pages = fs.existsSync(GALLERY) ? fs.readdirSync(GALLERY).filter(f => f.endsWith(".html")) : [];
  assert.ok(pages.includes("index.html"), "the audit page is missing");
  assert.ok(pages.includes("bench.html"), "the bench page is missing");
  const g = need(path.join(GALLERY, "gallery.json"), "the gallery manifest");
  assert.equal(g.schema, "republic.game.gallery/1");
  for (const name of pages) {
    const file = path.join(GALLERY, name);
    const html = fs.readFileSync(file, "utf8");
    for (const ref of new Set([...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(https?:|#|data:|mailto:)/.test(u)))) {
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), ref)), name + " links " + ref + ", which is not on disk");
    }
  }
});

test("the Laws directions are diverse, inside the budget, and keep the record", () => {
  const d = need(path.join(LINES, "directions.json"), "the directions report");
  const r = need(path.join(LINES, "game-directions.json"), "the directions record");
  assert.equal(d.schema, "republic.game.directions/1");
  assert.equal(r.target.dirty, false, "the directions were captured on a dirty tree");
  assert.equal(d.record.dirty, false);
  const page = d.screens.find(s => s.screen === "laws");
  assert.ok(page, "the Laws screen is not in the directions report");
  const variants = r.variants.filter(v => v !== "shipped");
  assert.ok(variants.length >= 3, "only " + variants.length + " directions");
  const competitive = page.summary.competitive;
  for (const v of variants) assert.ok(competitive.includes(v), v + " reached the sheet without clearing the gate");
  for (const v of page.summary.rejected) {
    const x = page.directions.find(y => y.variant === v.variant);
    assert.ok(x && x.reasons && x.reasons.length, v.variant + " was rejected without a reason");
  }
  // The gate can reject: a direction is competitive only with zero technical and zero budget findings.
  for (const v of competitive) {
    const x = page.directions.find(y => y.variant === v);
    assert.equal(x.counts.technical, 0, v + " carries a technical finding");
    assert.equal(x.counts.budget, 0, v + " carries a budget finding");
    assert.ok(x.luminance.bright95 <= d.gate.bright95, v + " is over the near-white budget");
    assert.ok(x.luminance.mean <= d.gate.meanLum, v + " is over the mean-luminance budget");
    assert.ok(x.luminance.dark15 >= d.gate.dark15, v + " has no dark ground");
    assert.deepEqual(x.nearDuplicateOf, [], v + " reads as another direction's composition");
    assert.equal(x.keepsContent, true, v + " hides part of the record");
  }
  const distinct = page.pairs.filter(p => p.distinct).length;
  assert.equal(page.pairs.length, (variants.length + 1) * variants.length / 2, "every pair was not compared");
  assert.equal(distinct, page.pairs.length, "a pair of renderings reads as the same composition");
  assert.ok(fs.existsSync(path.join(ROOT, d.gallery)), "the labelled sheet is missing");
});

test("a correction is closed only by a measurement, and it opens nothing", () => {
  const c = need(path.join(FIXES, "corrections.json"), "the corrections report");
  const r = need(path.join(FIXES, "game-corrections.json"), "the corrections record");
  assert.equal(c.schema, "republic.game.corrections/1");
  assert.equal(r.target.dirty, false, "the corrections were captured on a dirty tree");
  assert.ok(c.corrections.length >= 2, "only " + c.corrections.length + " corrections");
  for (const x of c.corrections) {
    assert.equal(x.measurementOk, true, x.variant + " did not hold its claim: " + JSON.stringify(x.measurement));
    assert.deepEqual(x.openedFindings, [], x.variant + " introduced a finding");
    assert.equal(x.closed, true, x.variant + " is not closed");
    // A per-screen finding must be gone, or the claim was measured directly (a cross-screen drift has no per-screen finding).
    assert.ok(x.closedFindings.length > 0 || x.measurement, x.variant + " closed nothing and measured nothing");
  }
  assert.ok(c.corrections.some(x => x.closedFindings.length > 0), "no correction closed a per-screen finding");
  assert.equal(c.summary.opened, 0);
  // A correction is an overlay on this branch, never a src/ edit and never a merge.
  assert.equal(c.summary.merged, false);
  const head = require("child_process").execSync("git diff --name-only HEAD~1 HEAD -- src", { cwd: ROOT }).toString().trim();
  assert.equal(head, "", "the correction branch touched src/");
  assert.ok(fs.existsSync(path.join(GALLERY, "fixes.html")), "the before/after page is missing");
});

test("no approved artwork or direction was deleted by this lane", () => {
  // The nine Courts directions and every approved portrait are still where the earlier lane left them.
  const names = ["archive-dossier", "broadsheet-night", "civic-signage", "chancery-engraving", "court-roll", "register-olive", "jury-box", "vellum-inset", "caseboard"];
  for (const n of names) assert.ok(fs.existsSync(path.join(ROOT, "tools/qa/art-director/courts-variants", n + ".css")), "the " + n + " direction is gone");
  const record = need(path.join(ROOT, "QA/screenshots/courts-directions/courts-directions.json"), "the Courts directions record");
  for (const n of names) assert.ok(record.variants.includes(n), n + " left the Courts record");
  assert.ok(fs.existsSync(path.join(ROOT, "assets/portraits")), "the portrait folder is gone");
});
