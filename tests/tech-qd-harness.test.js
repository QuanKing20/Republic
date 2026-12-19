"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const json = p => JSON.parse(read(p));
const sha = s => crypto.createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
const { checkObservations } = require("../tools/qa/tech-qd/controls.cjs");

test("TECH-QD frozen panel has same-budget baseline/exploration arms and discovery/holdout seeds", () => {
  const p = json("docs/tech-qd/panel.json");
  assert.equal(p.schema, "republic-tech-qd-panel/1");
  assert.equal(p.dispatch, "TECH-1219-v1");
  assert.equal(p.base, "ea0d60056811ea9ac4f2a88b359e5a74eb70ae2d");
  assert.equal(p.artifact.pr, 368);
  assert.match(p.artifact.selection, /CH91 comparison artifact.*not locally available/);
  assert.equal(p.artifact.index_sha256, "d4ddbc53f37f11ef0afe5c4c3b976aeda0be20bf9c6292f65ece4d39433ccb69");
  assert.equal(p.budget.quarters, 12);
  assert.equal(p.budget.slots_per_quarter, 4);
  assert.equal(p.cases.length, 8);
  assert.deepEqual([...new Set(p.cases.map(c => c.arm))].sort(), ["baseline", "exploration"]);
  assert.deepEqual([...new Set(p.cases.map(c => c.panel))].sort(), ["discovery", "holdout"]);
  for (const panel of ["discovery", "holdout"]) {
    const cs = p.cases.filter(c => c.panel === panel);
    const byArm = cs.reduce((m, c) => { (m[c.arm] = m[c.arm] || []).push(c.seed); return m; }, {});
    assert.deepEqual((byArm.baseline || []).sort(), (byArm.exploration || []).sort(), panel + " paired same seeds/budget");
  }
  assert.ok(p.cases.some(c => c.id.includes("explore")));
  assert.match(p.policy.no_state_writes !== undefined ? "no_state_writes" : "", /no_state_writes/);
});

test("TECH-QD harness uses real UI controls, read-only reads and no state writes", () => {
  const h = read("tools/qa/tech-qd/discover.cjs");
  assert.match(h, /actual character wizard clicks and typing only/);
  for (const s of ["#ng-nm", "#ng-age", "#ng-sd", "cdAsk", "cdFile", "inboxAct", "balDrive", "Save and load", "nq\\(1\\)"]) assert.ok(h.includes(s.replace(/\\\\/g, "")) || new RegExp(s).test(h), "uses " + s);
  assert.doesNotMatch(h, /newGame\s*\(/);
  assert.doesNotMatch(h, /page\.evaluate\(\s*\([^)]*\)\s*=>\s*\{[^}]*\bG\.[A-Za-z0-9_]+\s*=/s);
  assert.doesNotMatch(h, /\bR\s*=\s*(?:Math\.random|\d)/);
  assert.match(h, /replayPrefix|replay-prefix|replay/);
});

test("TECH-QD all eight frozen runs completed cleanly and measured behavior cells honestly", () => {
  const p = json("docs/tech-qd/panel.json");
  for (const c of p.cases) {
    const r = json("docs/tech-qd/raw/" + c.id + ".json");
    assert.equal(r.status, "completed", c.id);
    assert.equal(r.arm, c.arm, c.id);
    assert.equal(r.setup, "actual character wizard clicks and typing only");
    assert.equal(r.final.q, c.quarter_budget, c.id + " quarter budget");
    assert.deepEqual(r.failures, [], c.id + " failures");
    assert.deepEqual(r.pageErrors, [], c.id + " page errors");
    assert.deepEqual(r.consoleErrors, [], c.id + " console errors");
    assert.ok(r.saveLoad.length === 1 && r.saveLoad[0].sameText && r.saveLoad[0].sameFields, c.id + " save boundary exact");
    assert.ok(r.cells.length >= 15, c.id + " observed cells");
    assert.ok(r.replayPrefix && r.replayPrefix.nMoves >= 1, c.id + " saved exact replay prefix");
    assert.ok(r.moveKinds === undefined); // raw keeps moves with q/kind; no fabricated summary in raw
  }
});

test("TECH-QD distinguishes actual registration from G.run intent and detects false cells", () => {
  const iso = json("docs/tech-qd/raw/ch90-isolation-oh.json");
  assert.equal(iso.result.status, "observed");
  assert.equal(iso.result.mismatch, true, "OH q23 reproduces G.run=ss with seat campaign");
  assert.equal(iso.result.registered, false);
  assert.equal(iso.result.afterRun, "ss");
  assert.equal(iso.result.afterCampaign.k, "seat");
  assert.equal(iso.result.seatUpMe, false);
  const fl = json("docs/ch90/raw/fl-r-uss-9105.json");
  const bad = fl.quarters.filter(q => q.q >= 24 && q.q <= 28).map(q => ({ run: q.snapshot.run, camp: q.snapshot.campaign && q.snapshot.campaign.k }));
  assert.ok(bad.length >= 4 && bad.every(x => x.run === "ss" && x.camp === "seat"), "CH90 FL trace q24-28 run=ss camp=seat");
  const s = json("docs/tech-qd/summary.json");
  assert.equal(s.controls.realPass, true);
  assert.equal(s.controls.syntheticDetected, true, "fabricated false cells must make detector fail");
  const real = s.runs.map(r => ({ office: (r.final && r.final.office) || "", mismatch: !!(r.final && r.final.mismatch), registered: !!(r.final && r.final.registered), cells: r.actionCells }));
  for (const c of checkObservations(real, { expectNoUnreached: true })) assert.equal(c.pass, true, c.control + " real observations");
  const fake = checkObservations([{ office: "State Representative", mismatch: true, registered: true, cells: ["act|inbox:sign:sign|office=0:State Representative|camp=seat/prim/in"] }, { office: "State Representative", mismatch: false, registered: false, cells: ["act|inbox:exec:x|office=0:State Representative|camp=seat/prim/in"] }], { expectNoUnreached: true });
  assert.ok(fake.some(c => !c.pass), "synthetic false registration/executive authority must be caught");
});

test("TECH-QD coverage metrics compare arms without claiming a guaranteed 2x and preserve missing executive coverage", () => {
  const s = json("docs/tech-qd/summary.json");
  assert.equal(s.runs.length, 8);
  assert.deepEqual(s.missingRuns, []);
  for (const panel of ["discovery", "holdout"]) {
    const b = s.metrics[panel].baseline, e = s.metrics[panel].exploration;
    assert.ok(b.meanUniqueCells > 0 && e.meanUniqueCells > 0);
    assert.ok(Math.abs(s.metrics.ratioVsBaseline[panel].meanCellsPerBrowserMinute - e.meanCellsPerBrowserMinute / b.meanCellsPerBrowserMinute) < 0.02);
    assert.equal(s.metrics.twoXTarget.reached[panel + "CellsPerMin"], e.meanCellsPerBrowserMinute >= 2 * b.meanCellsPerBrowserMinute);
  }
  assert.equal(s.metrics.twoXTarget.guaranteed, false);
  assert.equal(s.metrics.twoXTarget.target, 2);
  assert.equal(s.metrics.twoXTarget.reached.discoveryCellsPerMin, false, "measured exploration did not reach 2x on discovery");
  assert.equal(s.metrics.twoXTarget.reached.holdoutCellsPerMin, false, "measured exploration did not reach 2x on holdout");
  assert.ok(s.runs.every(r => !/Governor|President|U\.S\. Senator/.test((r.final && r.final.office) || "")), "no fake executive coverage in 12q panel");
  assert.ok(s.controls.realObservations.some(c => c.control === "missing_cells_no_fake_office" && c.pass));
});

test("TECH-QD exact prefix replay validates observed outcome and artifacts are hashed", () => {
  const rp = json("docs/tech-qd/replay.json");
  assert.equal(rp.result, true, "prefix replay pass");
  assert.ok(rp.nMoves >= 1);
  assert.equal(rp.sameState, true);
  assert.equal(rp.sameCells, true);
  assert.ok(fs.existsSync(path.join(root, "docs/tech-qd/summary.csv")));
  assert.ok(fs.existsSync(path.join(root, "docs/tech-qd/receipts.json")));
  const rc = json("docs/tech-qd/receipts.json");
  assert.equal(rc.results.isolationObserved, true);
  assert.equal(rc.replay.pass, true);
});
