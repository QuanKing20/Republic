"use strict";
// LEGISLATURE-INSTITUTIONAL-PILOT. Two compositions of the shipped Legislature workspace must preserve every
// gameplay interaction, act on the real model, and pass PR #187's common gates at both desktop resolutions —
// judged by the contract itself. The prototype is QA: production source must be untouched.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto"), { execSync, spawnSync } = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const { COMMON_GATES, DESKTOP, L_REFERENCE, workspaceSpec, functionalGate } = require("../tools/qa/institutional-design/contract.js");
const SRC = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/legislature.js"), "utf8");
const FLOOR = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/legislature-floor.css"), "utf8");
const PAPER = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/legislature-paper.css"), "utf8");
const RUNNER = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/legislature-parity.js"), "utf8");
const OUT = path.join(ROOT, "QA/screenshots/art-legislature");
const EVIDENCE = path.join(OUT, "evidence.json");
const BASE = "8cb41169fa3bb423eb9b19ce9fc25141bdf724cd";
const ev = () => JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

test("the contract describes a Legislature: deliberation, a chamber and procedural papers", () => {
  const spec = workspaceSpec("Legislature");
  assert.equal(spec.family, "parliamentary");
  assert.equal(spec.purpose, "deliberation and negotiation");
  assert.match(spec.materials, /chamber and procedural papers/);
  assert.equal(spec.composition, "agenda, coalitions and roll calls");
  assert.equal(L_REFERENCE, "19174101fe83857dac30255a86d7ffe95a994fb4", "the approved Executive L is unchanged");
  assert.deepEqual([...DESKTOP], ["1440x900", "1920x1080"]);
  assert.equal(COMMON_GATES.length, 12);
});

test("the pilot is QA-only: it is not in the shipped renderer and writes no game state", () => {
  for (const f of ["src/screens.js", "src/ui.js", "src/govui.js", "src/congress.js"]) {
    const src = fs.readFileSync(path.join(ROOT, f), "utf8");
    assert.doesNotMatch(src, /LGPROTO|LGRESET|lgs-M1|lgs-M2|lg1-|lg2-/, f + " carries no pilot code");
  }
  // The prototype reads the model and never writes it. Comments are stripped first: prose about `rnd()` in a header
  // is not a call, and a check that cannot tell them apart would be measuring the comment, not the code.
  const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(CODE, /G\.[A-Za-z_$][\w$]*\s*=(?!=)/, "the prototype writes no game state");
  assert.doesNotMatch(CODE, /Math\.random/, "no Math.random in a seeded game");
  assert.doesNotMatch(CODE, /\brnd\s*\(/, "rendering consumes no random numbers");
  assert.match(CODE, /hemi\(ch,/, "the seating plan is the game's own");
  assert.match(CODE, /bCard\(b\)/, "bill actions are the game's own card");
  assert.match(CODE, /convoH\(\)/, "a live meeting is the game's own screen");
  assert.match(CODE, /X\.M1 = function/, "candidate M1 exists");
  assert.match(CODE, /X\.M2 = function/, "candidate M2 exists");
  assert.match(FLOOR, /\.lgs\.lgs-M1/, "M1 owns its surface");
  assert.match(PAPER, /\.lgs\.lgs-M2/, "M2 owns its surface");
  // Shared component selectors are scoped to a composition, so the two sheets can coexist without recolouring
  // each other's documents.
  for (const [name, css, scope] of [["floor", FLOOR, ".lgs-M1"], ["paper", PAPER, ".lgs-M2"]]) {
    const scoped = css.match(new RegExp(scope.replace(".", "\\.") + " \\.lg-(btn|note|tile|table|order|figures)", "g")) || [];
    assert.ok(scoped.length >= 6, name + " scopes its shared components (" + scoped.length + " found)");
    assert.doesNotMatch(css, /\.lgs-M1\s*\{\s*display:\s*flex/, name + " is not a flex row");
  }
});

test("the shipped screen's gameplay handlers are all present in both candidates", () => {
  const e = ev();
  assert.deepEqual(e.rejects, [], "the runner finished with no rejects");
  assert.ok(Object.keys(e.parity).length >= 12, "both candidates were measured in every fixture");
  for (const [key, p] of Object.entries(e.parity)) {
    assert.deepEqual(p.missing, [], key + " carries every gameplay handler the shipped screen offers");
    assert.ok(p.productionFamilies > 0, key + " was measured against a non-empty shipped screen");
  }
  assert.ok(e.parity["rep-M1"].relocated.some(x => /lgCh/.test(x)), "the chamber tabs are a named in-place relocation");
  assert.ok(e.parity["rep-M2"].relocated.some(x => /lgFocus/.test(x)), "the bill row is a named in-place relocation");
});

test("every clicked control acts on the model, in both compositions", () => {
  const e = ev();
  const ids = Object.keys(e.interactions);
  assert.ok(ids.length >= 16, "at least eight interactions per candidate");
  for (const [id, r] of Object.entries(e.interactions)) assert.equal(r.pass, true, id + " acted on the model: " + JSON.stringify(r));
  for (const dir of ["M1", "M2"]) for (const name of ["chamber", "filter", "openBill", "vote", "profile", "committee", "caucus", "hearing", "meeting"]) {
    assert.ok(e.interactions[dir + ":" + name], dir + " exercised " + name);
  }
});

test("both candidates pass PR #187's twelve common gates at both desktop resolutions", () => {
  const e = ev();
  for (const dir of ["M1", "M2"]) {
    assert.deepEqual(Object.keys(e.receipts[dir]).sort(), [...DESKTOP].sort(), dir + " measured both viewports");
    for (const vp of DESKTOP) {
      assert.deepEqual(Object.keys(e.receipts[dir][vp]).sort(), [...COMMON_GATES].sort(), dir + "@" + vp + " has every gate");
      for (const g of COMMON_GATES) {
        const r = e.receipts[dir][vp][g];
        assert.equal(r.status, "pass", dir + "@" + vp + ":" + g + " — " + r.evidence);
        assert.ok(r.evidence.trim().length > 8, g + " names its evidence");
      }
    }
    assert.equal(functionalGate(e.receipts[dir]).status, "pass", "the contract's own gate function passes " + dir);
    assert.deepEqual(e.verdicts[dir], { status: "pass", failed: [], missing: [] });
  }
});

test("the page's numbers are the model's numbers", () => {
  const e = ev();
  const f = e.fidelity;
  assert.equal(f.chamber, "SH");
  assert.ok(f.members > 0);
  for (const dir of ["M1", "M2"]) {
    const o = f.out[dir];
    assert.equal(o.seatsText, true, dir + " states the chamber's seat count");
    assert.equal(o.majority, Math.floor(f.members / 2) + 1, dir + " states the majority needed");
    assert.equal(o.record.y, o.tiles[0].n, dir + " draws the recorded Yeas");
    assert.equal(o.record.n, o.tiles[1].n, dir + " draws the recorded Nays");
    assert.ok(o.record.p === o.tiles[2].n && o.record.nv === o.tiles[3].n, dir + " draws Present and Not Voting");
    assert.ok(o.figures.includes(String(o.majority)), dir + " prints the majority figure");
  }
  assert.ok(/USS/.test(e.fixtures.uss.model.chamber), "a Senate fixture was measured for cloture arithmetic");
});

test("the two compositions are genuinely different, and neither is Executive L", () => {
  const e = ev();
  assert.equal(e.distinctness.headingsDiffer, true);
  assert.ok(e.differencesPercent["rep@1440"] >= 40, "M1 and M2 differ over 40% of the 1440 capture");
  assert.equal(e.distinctness.m1Surface, "floor");
  assert.equal(e.distinctness.m2Surface, "paper");
  assert.ok(e.distinctness.productionBlocks < e.distinctness.m1Blocks, "M1 is not the shipped screen");
  assert.ok(e.distinctness.productionBlocks < e.distinctness.m2Blocks, "M2 is not the shipped screen");
  assert.ok(!/decision desk|cabinet/i.test(e.distinctness.m1Head.join(" ")), "M1 is not the Executive desk");
  assert.ok(!/decision desk|cabinet/i.test(e.distinctness.m2Head.join(" ")), "M2 is not the Executive desk");
});

test("out of office the chamber is a public gallery with no pen", () => {
  const e = ev();
  for (const dir of ["M1", "M2"]) {
    assert.deepEqual(e.authorization[dir].forbidden, [], dir + " offers no member-only control out of office");
    assert.equal(e.authorization[dir].gallery, true, dir + " says it is a public gallery");
  }
});

test("production, saves and the approved Executive candidates are untouched", () => {
  const e = ev();
  assert.equal(e.baseRevision, BASE);
  assert.deepEqual(e.source.productionUntouched, [], "no production file changed on this branch");
  // The shipped game and the approved Executive candidates are compared as committed trees, not by diffing the base
  // commit: CI clones are shallow, and a hash comparison answers the same question from HEAD alone.
  assert.ok(Object.keys(e.source.protected).length > 50, "the evidence names every protected file's blob");
  assert.deepEqual(treeAt("HEAD"), e.source.protected, "the shipped game and the Executive candidates match the base revision");
  for (const k of Object.keys(e.measurements)) {
    assert.equal(e.measurements[k].save.roundTrip, true, k + " save round-trips");
    assert.equal(e.measurements[k].save.version, 11, k + " save version is unchanged");
    assert.equal(e.measurements[k].pure.same, true, k + " rendering changed no saved state");
    assert.equal(e.measurements[k].pure.people, true, k + " rendering created no person");
  }
});

const PROTECTED = ["src", "assets", "index.html", "tools/qa/art-director/prototypes/executive.js", "tools/qa/art-director/prototypes/executive-l2.css"];

function treeAt(rev) {
  const out = execSync("git ls-tree -r " + rev + " -- " + PROTECTED.join(" "), { cwd: ROOT }).toString();
  return Object.fromEntries(out.split("\n").filter(Boolean).map(l => { const [meta, p] = l.split("\t"); return [p, meta.split(/\s+/)[2]]; }));
}

test("the committed captures are the ones this evidence describes", () => {
  const e = ev();
  const files = Object.entries(e.shots);
  assert.ok(files.length >= 20, "fixtures and candidates captured at desktop widths");
  for (const [key, s] of files) {
    const p = path.join(ROOT, s.file);
    assert.ok(fs.existsSync(p), key + " capture exists");
    const b = fs.readFileSync(p);
    assert.equal(sha(b), s.sha256, key + " hash matches the evidence");
    assert.equal(b.length, s.bytes, key + " size matches the evidence");
  }
  for (const w of [1440, 1920]) {
    for (const dir of ["M1", "M2"]) assert.ok(e.shots["rep-" + dir + "@" + w], "the state representative is captured in " + dir + " at " + w);
    assert.ok(e.shots["production-rep@" + w], "the shipped screen is captured at " + w);
  }
});

// ---- the polish pass: measured against the accepted candidates, not asserted
const ACCEPTED = "1ebde8320d69b0f9a232e5fb174948ad8271f074";
const BEFORE_EV = path.join(OUT, "evidence-before.json");
const POLISH = path.join(OUT, "polish.json");
const beforeEv = () => JSON.parse(fs.readFileSync(BEFORE_EV, "utf8"));
const polishEv = () => JSON.parse(fs.readFileSync(POLISH, "utf8"));
const first = (e, k) => e.measurements[k].firstScreen;

test("the polish pass is measured against the accepted candidates, not asserted", () => {
  const b = beforeEv(), a = ev(), p = polishEv();
  assert.equal(b.role, "baseline", "the before run is the baseline instrument");
  assert.equal(a.role, "polish", "the after run is the polish instrument");
  assert.equal(b.source.head, ACCEPTED, "the baseline is the accepted PR #189 revision");
  assert.deepEqual(b.rejects, [], "the accepted candidates passed their own gates");
  assert.notEqual(b.source.directions.gitBlob, a.source.directions.gitBlob, "the candidates themselves changed");
  assert.equal(p.sameInstrument, true, "both runs used one measurement path");
  assert.deepEqual(p.failed, [], "every stated polish goal is met: " + p.failed.join(", "));
  // The comparison is recomputed from the two evidence files, not copied from the producer's prose.
  const row = id => p.rows.find(r => r.id === id);
  assert.equal(row("agenda-M1@1440").before, first(b, "rep-M1@1440").sections.docket.top);
  assert.equal(row("agenda-M1@1440").after, first(a, "rep-M1@1440").sections.docket.top);
  assert.equal(row("type-M2@1440").before, first(b, "rep-M2@1440").minType);
  assert.equal(row("type-M2@1440").after, first(a, "rep-M2@1440").minType);
  // The improvements are large enough to be the point of the pass, not a nudge.
  assert.ok(first(a, "rep-M1@1440").sections.docket.top < first(b, "rep-M1@1440").sections.docket.top - 400, "M1's agenda moved up the page by more than 400px");
  assert.ok(first(a, "rep-M1@1920").sections.docket.top < first(b, "rep-M1@1920").sections.docket.top - 700, "and by more than 700px at 1920");
  assert.ok(first(b, "rep-M2@1440").minType < 9.5 && first(a, "rep-M2@1440").minType >= 9.5, "M2's furniture was raised to the 9.5px floor");
  assert.ok(first(b, "rep-M2@1440").columns.orders.share < .6 && first(a, "rep-M2@1440").columns.orders.share >= .7, "M2's orders column is finished");
  assert.equal(first(b, "obs-M1@1440").gallery, false, "the gallery was the member page minus controls");
  assert.equal(first(a, "obs-M1@1440").gallery, true, "the gallery is its own composition now");
  assert.equal(first(b, "meeting-M1@1440").meetingCaption, "", "a meeting was uncaptioned");
  assert.ok(first(a, "meeting-M1@1440").meetingCaption.length > 8, "a meeting is captioned now");
  // The picture changed substantially at both widths: a recolour would not pass this.
  for (const k of ["rep-M1@1440", "rep-M2@1440", "rep-M1@1920", "rep-M2@1920"]) {
    assert.ok(p.changedPercent[k] >= 10, k + " changed " + p.changedPercent[k] + "%");
  }
  // Every capture the comparison names is on disk and hashes as recorded.
  for (const [k, s] of Object.entries({ ...p.captures.before, ...p.captures.after })) {
    const f = path.join(ROOT, s.file);
    assert.ok(fs.existsSync(f), k + " capture exists");
    assert.equal(sha(fs.readFileSync(f)), s.sha256, k + " hash matches the comparison");
  }
  assert.ok(Object.keys(p.captures.before).length >= 20, "the accepted candidates were captured at both widths");
  assert.match(RUNNER, /LEG_BASELINE/, "the runner can produce the baseline");
  assert.match(RUNNER, /below the " \+ f\.fold/, "the agenda gate is a real comparison against the fold");
  assert.match(RUNNER, /9\.5px is the floor/, "the type gate names its floor");
});

test("the comparison gate fails when the candidate gets worse", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "leg-polish-"));
  const worse = ev();
  worse.measurements["rep-M2@1440"].firstScreen.minType = 8.5;
  worse.measurements["rep-M1@1440"].firstScreen.sections.docket.top = 1014;
  const file = path.join(tmp, "after.json");
  fs.writeFileSync(file, JSON.stringify(worse));
  const r = spawnSync(process.execPath, [path.join(ROOT, "tools/qa/art-director/legislature-polish.js")], {
    env: { ...process.env, LEG_EV_AFTER: file, LEG_POLISH_OUT: tmp }, encoding: "utf8",
  });
  assert.equal(r.status, 1, "a worse candidate must fail the comparison: " + r.stdout + r.stderr);
  const p = JSON.parse(fs.readFileSync(path.join(tmp, "polish.json"), "utf8"));
  assert.ok(p.failed.includes("type-M2@1440"), "the type regression is named");
  assert.ok(p.failed.includes("agenda-M1@1440"), "the agenda regression is named");
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("the runner judges with the contract and cannot pass on a stale image", () => {
  assert.match(RUNNER, /functionalGate\(receipts\[dir\]\)/, "the verdict is the contract's");
  assert.match(RUNNER, /naturalWidth > 0/, "images are judged by intrinsic size, not a hanging decode");
  assert.match(RUNNER, /execSync\("git diff --name-only " \+ BASE/, "production is diffed against the base revision");
  assert.doesNotMatch(RUNNER, /naturalWidth > 0 \|\| true/, "no tautology in the image gate");
  assert.doesNotMatch(RUNNER, />= 0\) rejects\.push/, "no non-falsifiable length check");
});
