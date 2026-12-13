// The Courts and Justice visual alternatives, guarded against their own evidence.
//
// The record is the only thing a reader has to trust, so every claim this lane makes is re-read here: the revision,
// the matrix, the defect counts, the files with their digests, the gallery's blindness, and the promise that no
// overlay can touch a screen it does not name. Nothing here re-renders a page; the live run is
// `node tools/qa/art-director/courts-visual.js`, and this file proves the record it wrote.
const test = require("node:test"), assert = require("node:assert");
const fs = require("fs"), path = require("path"), crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const RECORD = path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json");
const GALLERY = path.join(ROOT, "QA/screenshots/courts-visual/gallery/gallery.json");
const BASELINE = "c73cde1e2a3ac2284d4fab1498f1b845867e702c";
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const read = f => JSON.parse(fs.readFileSync(f, "utf8"));

const record = () => {
  assert.ok(fs.existsSync(RECORD), "the Courts visual record is missing: run tools/qa/art-director/courts-visual.js");
  return read(RECORD);
};

test("the record is the passing #215 candidate, measured on a clean tree", () => {
  const r = record();
  assert.equal(r.schema, "republic.courts.visual/1");
  assert.equal(r.target.base, BASELINE, "the branch must descend from the #215 head");
  assert.equal(r.target.dirty, false, "a dirty tree would make the captures unreproducible");
  assert.ok(r.target.revision, "the measured revision is recorded");
  // The strongest claim available: the tree that was drawn has the candidate's game code, byte for byte.
  assert.equal(r.target.srcTree, r.target.baselineSrcTree, "src/ differs from the #215 candidate");
  assert.match(r.target.baseline, /#215/);
  assert.equal(r.overlayBytes.shipped, 0, "the shipped capture carries no overlay");
  for (const v of r.variants) if (v !== "shipped") assert.ok(r.overlayBytes[v] > 2000, v + " has no real overlay");
});

test("every screen is measured at every desktop width, in every direction, and every stress fixture at 1440", () => {
  const r = record();
  assert.deepEqual(r.screens, ["courts-federal", "courts-state", "justice-state", "justice-compare"]);
  assert.deepEqual(r.widths, [1280, 1440, 1920, 2560]);
  assert.deepEqual(r.variants, ["shipped", "bench-ledger", "chamber-console", "chamber-marble", "docket-console"]);
  assert.deepEqual(r.scenarios.slice().sort(), ["crowded", "divided", "largebench", "longnames", "standard", "vacancies"]);
  const stress = r.scenarios.filter(s => s !== "standard");
  // the full width matrix belongs to the review fixture; a stress fixture is a layout question, so it is one width
  assert.equal(r.runs.length, r.variants.length * r.screens.length * (r.widths.length + stress.length));
  const seen = new Set(r.runs.map(x => [x.screen, x.width, x.variant, x.scenario].join("|")));
  assert.equal(seen.size, r.runs.length, "a capture is listed twice");
  for (const x of r.runs) {
    assert.ok(x.width >= 1280, "a desktop review does not claim a smaller width");
    assert.equal(x.height, { 1280: 800, 1440: 900, 1920: 1080, 2560: 1440 }[x.width]);
    if (x.scenario !== "standard") assert.equal(x.width, 1440, "a stress fixture is measured at the review width");
    assert.deepEqual(x.errors, [], x.screen + " · " + x.scenario + " @" + x.width + " raised a page error");
    assert.deepEqual(x.consoleErrors, [], x.screen + " · " + x.scenario + " @" + x.width + " logged a console error");
  }
});

test("every stress fixture is the state it claims to be", () => {
  const r = record();
  const at = (sc, screen) => r.runs.find(x => x.scenario === sc && x.screen === screen && x.variant === "chamber-console").state;
  const crowded = at("crowded", "courts-federal");
  assert.ok(crowded.open >= 20, "the crowded docket holds 22 open cases, not " + crowded.open);
  assert.ok(crowded.nominations >= 1, "the crowded docket carries a nomination");
  const vac = at("vacancies", "courts-federal");
  assert.ok(vac.vacancies >= 3, "the vacancy fixture leaves " + vac.vacancies + " seats empty");
  assert.equal(vac.benchF, 6, "three of the nine federal seats are empty");
  assert.equal(at("largebench", "courts-federal").benchF, 13, "the large bench is thirteen seats");
  const long = r.runs.filter(x => x.scenario === "longnames" && x.screen === "courts-federal" && x.variant === "chamber-console");
  assert.ok(long.length, "the long-name fixture was rendered");
  assert.ok(at("divided", "courts-federal").cases >= 10, "the divided court has a full docket");
  for (const x of r.runs) assert.ok(x.state && x.state.scenario === x.scenario, "a capture lost its fixture");
});

test("every direction is a different picture, and none of them is the shipped screen", () => {
  const r = record();
  for (const s of r.summary) {
    if (s.variant === "shipped") continue;
    assert.equal(s.identicalToShipped, 0, s.variant + " renders the shipped pixels on at least one screen");
  }
});

test("no direction introduces a layout defect at any width", () => {
  const r = record();
  for (const x of r.runs) {
    if (x.variant === "shipped") continue;
    const total = Object.values(x.defects).reduce((a, l) => a + l.length, 0);
    assert.equal(total, 0, x.variant + " · " + x.screen + " · " + x.scenario + " @" + x.width + ": " + JSON.stringify(x.defects).slice(0, 240));
  }
});

test("the one baseline defect is recorded as the finding it is", () => {
  const r = record();
  const shipped = r.runs.filter(x => x.variant === "shipped").flatMap(x => Object.entries(x.defects).map(([k, l]) => ({ k, l, x })));
  assert.ok(shipped.length >= 2, "the shipped screen's 2560 captures carry the finding");
  for (const { k, l, x } of shipped) {
    assert.equal(k, "upscaledArt");
    assert.equal(x.width, 2560, "the banner is drawn at twice its pixels only at the widest canvas");
    assert.ok(l[0].scale >= 2 && l[0].scale < 2.2, "the measured scale is recorded");
    assert.deepEqual(l[0].natural, [1024, 576], "the asset's own size is recorded");
  }
  // and the directions fix it
  for (const v of r.variants.filter(v => v !== "shipped")) {
    const arts = r.runs.filter(x => x.variant === v && x.screen === "courts-federal").flatMap(x => x.defects.upscaledArt || []);
    assert.equal(arts.length, 0, v + " still stretches the painted chamber");
  }
});

test("the picture the review promises is on disk, byte for byte", () => {
  const r = record();
  for (const x of r.runs) {
    const file = path.join(ROOT, x.file);
    assert.ok(fs.existsSync(file), x.file + " is missing");
    const buf = fs.readFileSync(file);
    assert.equal(sha(buf), x.sha256, x.file + " changed since it was measured");
    assert.equal(buf.length, x.bytes);
  }
});

test("the rubric's channels are present, not invented", () => {
  const r = record();
  for (const x of r.runs) {
    assert.equal(x.typography.measured, true, x.screen + " @" + x.width + " has no typography specimen");
    const steps = x.typography.basis.find(b => b.key === "typeSteps").value;
    assert.ok(steps >= 4 && steps <= 12, "a type scale of " + steps + " steps is not a scale");
    assert.equal(x.relevance.measured, true);
    assert.notEqual(x.relevance.verdict, "off subject", x.screen + " says nothing about its own subject");
    assert.ok(x.features.materials.tokenCoverage > 0.2, "the screen is not built from the declared materials");
    assert.equal(x.features.vector.length, 18, "the frozen vector is 18 numbers");
  }
  // the two directions that keep the dark ground share it; the paper one is measurably lighter
  const meanLum = v => r.runs.filter(x => x.variant === v).reduce((a, x) => a + x.features.measured.meanLum, 0) / r.runs.filter(x => x.variant === v).length;
  assert.ok(meanLum("bench-ledger") > meanLum("docket-console") + 0.02, "paper is brighter than the console");
});

test("the gallery is built from the record and stays blind", () => {
  assert.ok(fs.existsSync(GALLERY), "the gallery is missing: run tools/qa/art-director/courts-gallery.js");
  const g = read(GALLERY), r = record();
  assert.equal(g.revision, r.target.revision);
  assert.equal(g.studio.comparisons, 16, "four screens against four directions");
  // the stress fixtures are published beside the blinded pairs, on the labelled page only
  const sheetStress = fs.readFileSync(path.join(ROOT, g.compare), "utf8");
  for (const sc of ["crowded", "vacancies", "largebench", "longnames", "divided"]) assert.ok(sheetStress.includes(sc), "the contact sheet omits the " + sc + " fixture");
  assert.equal(g.blinded, true);
  const page = fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/gallery/index.html"), "utf8");
  for (const v of r.variants) assert.ok(!page.includes(v), "the studio page names " + v);
  assert.equal(sha(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/gallery/index.html"))), g.studioSha);
  assert.equal(sha(fs.readFileSync(path.join(ROOT, g.compare))), g.compareSha);
  const manifest = read(path.join(ROOT, "QA/screenshots/courts-visual/gallery/manifest.json"));
  for (const c of manifest.comparisons) {
    for (const side of [c.a, c.b]) assert.ok(fs.existsSync(path.join(ROOT, side)), side + " is missing from the studio");
  }
  // the contact sheet is the labelled one, and it names every direction
  const sheet = fs.readFileSync(path.join(ROOT, g.compare), "utf8");
  for (const v of r.variants) assert.ok(sheet.includes(v), "the contact sheet omits " + v);
});

test("the local vision critique is about this record, and every score is a score", () => {
  const file = path.join(ROOT, "QA/screenshots/courts-visual/critique.json");
  assert.ok(fs.existsSync(file), "the critique is missing: run tools/qa/art-director/courts-critique.js");
  const c = read(file), r = record();
  assert.equal(c.schema, "republic.courts.critique/1");
  // a critique of another revision is another document, so it is pinned to the record's bytes
  assert.equal(c.record.revision, r.target.revision);
  assert.equal(c.record.sha256, sha(fs.readFileSync(RECORD)));
  assert.ok(c.models.length >= 1, "no model is named");
  for (const call of c.calls) {
    assert.ok(r.variants.includes(call.variant), "the critique judged a direction the record does not have");
    assert.ok(r.runs.some(x => x.file === call.file && x.sha256 === call.imageSha), "the critique judged an image the record does not have");
    if (call.answer.ok) {
      for (const k of ["identity", "hierarchy", "immersion", "artwork", "usability"])
        assert.ok(call.answer.scores[k] >= 1 && call.answer.scores[k] <= 5, k + " is not a 1–5 score");
      assert.equal(call.answer.faults.length >= 2, true, "a call names its two faults");
    } else {
      assert.ok(call.raw && call.raw.length, "an abstention keeps what the model actually said");
    }
  }
  for (const v of r.variants) assert.ok(c.calls.filter(x => x.variant === v).length >= 2, v + " was judged fewer than twice");
  // the small model cannot read a whole tall page, so the published read is of the first screen; the crop each call
  // used is recorded, and a crop of another record cannot be shown beside these images
  assert.equal(c.images, "first screen at 1440 × 900, JPEG");
  const crops = read(path.join(ROOT, "QA/screenshots/courts-visual/crops/crops.json"));
  assert.equal(crops.record.sha256, sha(fs.readFileSync(RECORD)), "the crops are of another record");
  for (const crop of crops.crops) {
    assert.ok(fs.existsSync(path.join(ROOT, crop.file)), crop.file + " is missing");
    assert.equal(sha(fs.readFileSync(path.join(ROOT, crop.file))), crop.sha256, crop.file + " changed since it was cropped");
    assert.ok(fs.existsSync(path.join(ROOT, crop.from)), crop.from + " is not in the record");
  }
  for (const call of c.calls) if (call.crop) assert.ok(crops.crops.some(x => x.file === call.crop), "a call used a crop that is not in the manifest");
});

test("the pairwise read is asked twice and abstains when the orders disagree", () => {
  const file = path.join(ROOT, "QA/screenshots/courts-visual/pairwise.json");
  assert.ok(fs.existsSync(file), "the pairwise read is missing: run courts-pairwise.js --crops=1");
  const p = read(file), r = record();
  assert.equal(p.schema, "republic.courts.pairwise/1");
  assert.equal(p.record.sha256, sha(fs.readFileSync(RECORD)), "the pairwise read is of another record");
  assert.equal(p.images, "first screen at 1440 × 900, JPEG");
  // every pair, every model, both orders: a verdict needs the same screen to win twice
  for (const res of p.results) {
    const calls = p.calls.filter(c => c.model === res.model && c.pair === res.pair);
    assert.equal(calls.length, 2, "a pair was asked once");
    assert.notDeepEqual(calls[0].order, calls[1].order, "both orders were the same order");
    const winners = calls.map(c => (c.answer.ok && c.answer.winner !== "tie" ? (c.answer.winner === "A" ? c.first : c.second) : null));
    if (res.verdict === "no verdict") assert.ok(!(winners[0] && winners[0] === winners[1]), "a verdict was withheld from a consistent pair");
    else { assert.ok(r.variants.includes(res.verdict)); assert.deepEqual(winners, [res.verdict, res.verdict]); }
  }
  // the three questions this pass is about are all asked
  for (const pair of ["chamber-console|chamber-marble", "chamber-console|docket-console", "chamber-console|shipped"])
    assert.ok(p.results.some(x => x.pair === pair), "the pairwise read skips " + pair);
});

test("an overlay can only reach the two workspaces it names", () => {
  const dir = path.join(ROOT, "tools/qa/art-director/courts-variants");
  const files = fs.readdirSync(dir).filter(f => f.endsWith(".css")).sort();
  // The four directions this record was rendered with are still here; later directions are added beside them, and each
  // one is held to the same scoping rule below.
  for (const f of ["bench-ledger.css", "chamber-console.css", "chamber-marble.css", "docket-console.css"])
    assert.ok(files.includes(f), f + " is missing");
  assert.ok(files.length >= 4, "the variant folder is empty");
  for (const f of files) {
    const css = fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    // every selector that opens a block, in order, ignoring at-rule preludes
    const lists = [...css.matchAll(/([^{}]+)\{/g)].map(m => m[1].trim()).filter(s => !s.startsWith("@"));
    assert.ok(lists.length > 40, f + " is too small to be a direction");
    // a comma inside :is(...) is not a separator; split only at the top level, or every argument of every
    // :is() would be read as a whole selector and fail a check it never touched
    const split = s => { const out = []; let depth = 0, cur = ""; for (const ch of s) { if (ch === "(") depth++; else if (ch === ")") depth--; if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out.map(x => x.trim()).filter(Boolean); };
    for (const list of lists) for (const sel of split(list)) {
      assert.match(sel, /^\.shell \.view\[data-screen="(Courts|Justice)"\]/, f + ' leaks outside the two workspaces: "' + sel + '"');
    }
    // and it may not carry a game or an asset with it
    assert.doesNotMatch(css, /@import|url\(/, f + " pulls in another resource");
  }
});

// ---- the reliability bench --------------------------------------------------------------------------------------
// Version 2 benches four instruments on twenty-four cases. These guards keep it a bench: every truth comes from how a
// case was built, every call keeps the order it was shown in, the published numbers are the calls added up, and no
// agreement between instruments is ever promoted to evidence.
const BENCH = path.join(ROOT, "QA/screenshots/courts-visual/bench");
const bench = () => {
  assert.ok(fs.existsSync(path.join(BENCH, "bench.json")), "the bench is missing: run courts-bench.js");
  return read(path.join(BENCH, "bench.json"));
};
test("every bench case carries a truth that comes from how it was built", () => {
  const b = bench();
  assert.match(b.schema, /^republic\.courts\.bench\/[23]$/);
  assert.equal(b.record.sha256, sha(fs.readFileSync(RECORD)), "the bench is about another record");
  assert.ok(b.suite.cases.length >= 20, "a bench of " + b.suite.cases.length + " cases cannot measure a rate");
  assert.ok(b.suite.families.length >= 6, "the cases fall into " + b.suite.families.length + " families");
  for (const c of b.suite.cases) {
    if (c.kind === "control") {
      assert.equal(c.truth, "tie", c.id + " is a control, so its truth is a tie");
      // an identical control is the same bytes twice; a resample control is the same design and different pixels
      if (c.op === "roundTrip") assert.notEqual(c.sides.a.sha256, c.sides.b.sha256, c.id + " resamples nothing");
      else assert.equal(c.sides.a.sha256, c.sides.b.sha256, c.id + " calls two different pictures the same picture");
    } else {
      assert.equal(c.kind, "defect");
      assert.equal(c.truth, "a", c.id + " is a defect, so the approved side is the answer");
      assert.ok(c.op, c.id + " has no named damage");
      assert.notEqual(c.sides.a.sha256, c.sides.b.sha256, c.id + " damages nothing");
    }
    for (const side of [c.sides.a, c.sides.b]) {
      assert.ok(fs.existsSync(path.join(ROOT, side.file)), side.file + " is missing");
      assert.equal(sha(fs.readFileSync(path.join(ROOT, side.file))), side.sha256, side.file + " changed since it was made");
      assert.equal(sha(fs.readFileSync(path.join(ROOT, side.pngFile))), side.pngSha256, side.pngFile + " changed since it was made");
    }
    assert.ok(c.measured, c.id + " was never measured");
  }
  // the families the mission names are all present, by name
  const need = ["identical", "resolution", "geometry", "colour", "focus", "text", "placement", "artwork", "hierarchy"];
  for (const f of need) assert.ok(b.suite.families.includes(f), "no case in the " + f + " family");
});

test("every call keeps the order it was shown in, and the improved read shows both", () => {
  const b = bench();
  const calls = read(path.join(BENCH, "calls.json")).calls;
  const after = calls.filter(c => c.arm === "after"), before = calls.filter(c => c.arm === "before");
  assert.equal(before.length, b.suite.cases.length * b.models.length, "the old read was asked once per case and model");
  assert.equal(after.length, b.suite.cases.length * b.models.length * 2 * b.suite.permutations, "the new read was not asked in full");
  const orders = new Set();
  for (const call of after) {
    assert.equal(call.order.length, 2);
    assert.notEqual(call.order[0], call.order[1], "a pair showed one side twice");
    orders.add(call.order.join(""));
    assert.ok(["upper", "lower"].includes(call.region), "a call has no region");
    assert.ok(call.perm >= 0 && call.perm < b.suite.permutations, "a call has no permutation index");
    if (call.answer.ok) assert.ok(["a", "b", null].includes(call.winnerSide));
    else assert.ok(call.raw && call.raw.length, "an abstention keeps what the model said");
  }
  assert.deepEqual([...orders].sort(), ["ab", "ba"], "the new read did not show both orders");
  for (const call of before) { assert.equal(call.region, undefined); assert.equal(call.perm, undefined); }
});

test("the bench's numbers are its calls added up, and agreement is never called truth", () => {
  const b = bench();
  const calls = read(path.join(BENCH, "calls.json")).calls;
  const n = b.suite.cases.length;
  assert.equal(b.cost.before.calls, calls.filter(c => c.arm === "before").length);
  assert.equal(b.cost.after.calls, calls.filter(c => c.arm === "after").length);
  for (const model of b.models) {
    for (const arm of ["before", "after"]) {
      const s = b.scores.models[model][arm];
      assert.equal(s.cases, n, model + "/" + arm + " scored another suite");
      assert.equal(s.correct + s.wrong, s.decided);
      assert.equal(s.decided + s.abstained, n);
      assert.ok(s.falsePositives <= s.controlCount, "more false positives than controls");
    }
  }
  for (const k of ["perceptual", "regions", "semantic", "dinov3"]) {
    const s = b.scores.measured[k];
    assert.equal(s.cases, n, k + " scored another suite");
    assert.equal(s.correct + s.wrong, s.decided);
    assert.ok(s.falsePositives <= s.controlCount);
  }
  // R3 may never keep a verdict a model vetoed
  for (const d of b.decisions.R3) if (d.vetoed) assert.equal(d.verdict, null, d.case + " kept a vetoed verdict");
  // R2 has at most three votes, and needs a strict majority of those that decided
  for (const d of b.decisions.R2) {
    assert.ok(d.votes.length <= 3);
    if (d.verdict) assert.ok(d.votes.filter(v => v === d.verdict).length * 2 > d.votes.length, d.case + " decided without a majority");
    else assert.ok(d.votes.filter(v => v === "a").length === d.votes.filter(v => v === "b").length || !d.votes.length);
  }
  assert.match(b.agreement.note, /never as (truth|a confirmation)|diagnostic/i, "agreement is presented as evidence");
  assert.match(b.note, /No direction is selected/);
});

test("the measurements are measurements: identical is identical, damage is not", () => {
  const P = require("../tools/qa/art-director/perceptual.js");
  const S = require("../tools/qa/art-director/semantic.js");
  const R = require("../tools/qa/art-director/regions.js");
  const b = bench();
  const png = id => fs.readFileSync(path.join(ROOT, b.suite.cases.find(c => c.id === id).sides.a.pngFile));
  const both = id => { const c = b.suite.cases.find(x => x.id === id); return [fs.readFileSync(path.join(ROOT, c.sides.a.pngFile)), fs.readFileSync(path.join(ROOT, c.sides.b.pngFile))]; };
  // an image against itself is a perfect match, and the instrument says so rather than "very close"
  const same = P.compare(png("ctrl-shipped"), png("ctrl-shipped"));
  assert.equal(same.ssim, 1); assert.equal(same.dhash, 0); assert.equal(same.nearDuplicate, true);
  // a squeeze is not a near duplicate, and the region score drops with it
  const [sa, sb] = both("geo-squash");
  assert.equal(P.compare(sa, sb).nearDuplicate, false, "a quarter-squeezed screen read as the same picture");
  assert.equal(R.compare(R.analyse(sa), R.analyse(sb)).winner, "a", "the regions instrument did not see the squeeze");
  assert.equal(R.compare(R.analyse(sa), R.analyse(sa)).winner, null, "an identical pair was decided");
  // the band writer round-trips: a crop decoded is the crop encoded
  const band = S.band(sa);
  const back = require("../tools/qa/visual/png.js").decode(S.encode(band));
  assert.deepEqual([back.w, back.h], [band.w, band.h]);
  assert.deepEqual([...back.data.slice(0, 4)], [...band.data.slice(0, 4)]);
  // subject fidelity: the approved painting is found on the approved screen and not on the substituted one. Both sides
  // of the substituted case share a layout, so the only thing that differs is the painting.
  const [subA, subB] = both("art-substitute-map"), ref = png("ctrl-hybrid");
  assert.equal(S.fidelity(subA, ref).sameSubject, true, "the approved painting was not found on the approved screen");
  assert.equal(S.fidelity(subB, ref).sameSubject, false, "a substituted painting was accepted as the approved one");
});

test("the gallery publishes the bench it was built from, and the page can be reached again", () => {
  const g = read(GALLERY), b = read(path.join(ROOT, "QA/screenshots/courts-visual/bench/bench.json"));
  assert.ok(g.bench, "the gallery does not carry the bench");
  assert.equal(g.bench.page, "QA/screenshots/courts-visual/gallery/bench.html");
  assert.equal(sha(fs.readFileSync(path.join(ROOT, g.bench.page))), g.bench.pageSha, "the bench page changed after the gallery was built");
  assert.equal(g.bench.cases, b.suite.cases.length);
  assert.equal(g.bench.rules.R2_measured.correct, b.rules.R2_measured.correct, "the sheet and the report disagree");
  assert.equal(g.bench.measured.semantic.decided, b.scores.measured.semantic.decided);
  const page = fs.readFileSync(path.join(ROOT, g.bench.page), "utf8");
  for (const c of b.suite.cases) assert.ok(page.includes(c.id), "the bench page omits " + c.id);
  for (const c of b.suite.cases) assert.ok(page.includes(c.sides.a.file.split("/").pop()), "the bench page omits the " + c.id + " images");
  // the studio is still blind: the bench names directions, its page is not the page the owner answers on
  const studio = fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/gallery/index.html"), "utf8");
  for (const v of record().variants) assert.ok(!studio.includes(v), "the studio page names " + v);
  // and the serving tool that keeps it reachable is in the repository, with the gallery as its default
  const serve = path.join(ROOT, "tools/qa/art-director/serve.js");
  assert.ok(fs.existsSync(serve), "no way to serve the gallery was committed");
  const { TYPES } = require(serve);
  assert.equal(TYPES[".html"], "text/html; charset=utf-8");
  assert.match(fs.readFileSync(serve, "utf8"), /127\.0\.0\.1/, "the server does not bind to the loopback address");
});

// A page that is served is not the same as a page whose pictures are there: the contact sheet once linked every capture
// one folder too high, and every image was a 404 behind a 200. So each reference is resolved from the page that makes it.
test("every picture a gallery page links to is where the page says it is", () => {
  const dir = path.join(ROOT, "QA/screenshots/courts-visual/gallery");
  for (const name of ["index.html", "compare.html", "bench.html"]) {
    const file = path.join(dir, name);
    assert.ok(fs.existsSync(file), name + " is missing");
    const html = fs.readFileSync(file, "utf8");
    const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(https?:|#|data:)/.test(u));
    // the studio builds its two images in script from `assets/`, so only the server-rendered pages must carry refs
    if (name !== "index.html") assert.ok(refs.length > 0, name + " links to no picture");
    for (const ref of new Set(refs)) {
      const target = path.resolve(path.dirname(file), ref);
      assert.ok(fs.existsSync(target), name + " links " + ref + ", which is not on disk");
      // and it must be reachable through the folder the server is told to serve
      assert.ok(target.startsWith(path.join(ROOT, "QA/screenshots/courts-visual") + path.sep), name + " links " + ref + " from outside the served folder");
    }
  }
});
