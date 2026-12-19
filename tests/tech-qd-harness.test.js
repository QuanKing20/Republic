"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const json = p => JSON.parse(read(p));
const shaNorm = s => crypto.createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
const { checkObservations } = require("../tools/qa/tech-qd/controls.cjs");
const policy = require("../tools/qa/tech-qd/policy.cjs");

test("TECH-QD v2 frozen panel keeps paired seeds, same budget, holdout panel and labeled fallback artifact", () => {
  const p = json("docs/tech-qd/panel.json");
  assert.equal(p.schema, "republic-tech-qd-panel/2");
  assert.equal(p.policy_version, 2);
  assert.equal(p.dispatch, "TECH-1219-v1");
  assert.equal(p.base, "ea0d60056811ea9ac4f2a88b359e5a74eb70ae2d");
  assert.equal(p.artifact.pr, 368);
  assert.match(p.artifact.selection, /CH91 comparison artifact.*not locally available/);
  assert.equal(p.artifact.index_sha256, "d4ddbc53f37f11ef0afe5c4c3b976aeda0be20bf9c6292f65ece4d39433ccb69");
  assert.equal(p.budget.quarters, 12);
  assert.equal(p.budget.slots_per_quarter, 4);
  assert.equal(p.budget.same_budget_both_arms, true);
  assert.equal(p.cases.length, 8);
  assert.deepEqual([...new Set(p.cases.map(c => c.arm))].sort(), ["baseline", "exploration"]);
  assert.deepEqual([...new Set(p.cases.map(c => c.panel))].sort(), ["discovery", "holdout"]);
  for (const panel of ["discovery", "holdout"]) {
    const cs = p.cases.filter(c => c.panel === panel);
    const byArm = cs.reduce((m, c) => { (m[c.arm] = m[c.arm] || []).push(c.seed); return m; }, {});
    assert.deepEqual((byArm.baseline || []).sort(), (byArm.exploration || []).sort(), panel + " paired same seeds/budget");
  }
  assert.ok(p.policy.exploration.includes("unseen expected behavior cells"));
  assert.ok(p.policy.tools_excluded_from_behavior_cells.includes("nav:*"));
  assert.equal(p.policy.legal_only, true);
  assert.equal(p.policy.no_seed_shopping, true);
  assert.equal(p.policy.no_forced_wins, true);
  assert.ok(p.supersedes && p.supersedes.path === "docs/tech-qd/attempts/policy-v1/panel.json");
});

test("TECH-QD adaptive policy favours unseen cells, multi-cell actions, least-used ties and deterministic order", () => {
  assert.equal(policy.POLICY_VERSION, 2);
  assert.equal(policy.meaningfulKind("inbox:ask:yes"), true);
  assert.equal(policy.meaningfulKind("story:1:meet"), true);
  assert.equal(policy.meaningfulKind("campaign:fund"), true);
  for (const tool of ["nav:Office", "advance", "overlay", "tool:fill", "tool:campaign-open"]) assert.equal(policy.meaningfulKind(tool), false, tool);
  const stage = { office: "0:State Representative", camp: "seat/prim/in" };
  const seen = new Set([policy.actionCell("campaign:fund", stage)]);
  const cands = [
    { cat: "campaign:fund", cells: ["campaign:fund"], prio: 3 },
    { cat: "network:call-round", cells: ["network:call-round"], prio: 2 },
    { cat: "bill:draft", cells: ["bill:analyze", "bill:review", "bill:file"], prio: 4 },
    { cat: "campaign:appear", cells: ["campaign:appear"], prio: 3 }
  ];
  const ranked = policy.rankAdaptive(cands, { seen, used: { "campaign:appear": 2, "network:call-round": 0 }, stage });
  assert.equal(ranked[0].cat, "bill:draft", "three unseen expected cells outrank single unseen cells");
  assert.equal(ranked[1].cat, "network:call-round", "least-used unseen category beats used unseen category");
  assert.equal(ranked[2].cat, "campaign:appear");
  assert.equal(ranked[3].cat, "campaign:fund", "seen cell ranks last");
  assert.deepEqual(policy.rankAdaptive(cands, { seen, used: { "campaign:appear": 2, "network:call-round": 0 }, stage }).map(x => x.cat), ranked.map(x => x.cat), "deterministic");
  const opts = [{ id: "yes" }, { id: "no" }, { id: "swap" }];
  const seenOpts = new Set([policy.inboxCell("ask", "yes", stage), policy.inboxCell("ask", "no", stage)]);
  assert.equal(policy.chooseInboxOption(opts, "ask", { arm: "baseline", seen: seenOpts, used: {}, stage }).id, "yes");
  assert.equal(policy.chooseInboxOption(opts, "ask", { arm: "exploration", seen: seenOpts, used: {}, stage }).id, "swap");
  const buttons = [{ actionId: "1", choice: "meet" }, { actionId: "1", choice: "call" }];
  const seenStory = new Set([policy.storyCell("1", "meet", stage)]);
  assert.equal(policy.chooseStoryButton(buttons, { arm: "baseline", seen: seenStory, used: {}, stage }).choice, "meet");
  assert.equal(policy.chooseStoryButton(buttons, { arm: "exploration", seen: seenStory, used: {}, stage }).choice, "call");
  assert.deepEqual(policy.BASELINE_ORDER, ["bill:draft", "campaign:fund", "network:call-round", "election", "office:fundraise"]);
});

test("TECH-QD harness uses real UI controls, tools are not progress, and replay executes stored steps", () => {
  const h = read("tools/qa/tech-qd/discover.cjs");
  for (const s of ["#ng-nm", "#ng-age", "#ng-sd", "cdAsk", "cdFile", "inboxAct", "balDrive", "Save and load", "nq\\\\(1\\\\)"]) assert.ok(h.includes(s.replace(/\\\\/g, "")) || new RegExp(s).test(h), "uses " + s);
  assert.match(h, /require\("\.\/policy\.cjs"\)/);
  assert.match(h, /policy\.rankAdaptive/);
  assert.match(h, /policy\.chooseInboxOption/);
  assert.match(h, /policy\.chooseStoryButton/);
  assert.doesNotMatch(h, /newGame\s*\(/);
  assert.doesNotMatch(h, /page\.evaluate\(\s*\([^)]*\)\s*=>\s*\{[^}]*\bG\.[A-Za-z0-9_]+\s*=/s);
  assert.doesNotMatch(h, /\bR\s*=\s*(?:Math\.random|\d)/);
  assert.match(h, /STOP\.replayPrefix\.moves/);
  assert.match(h, /tool:fill/);
  assert.match(h, /report\.failures\.length === 0/);
  assert.match(h, /targetObserved/);
  assert.match(h, /policy\.meaningfulKind\(category\)/);
});

test("TECH-QD all eight v2 runs are clean, save-exact and use only meaningful behavior cells", () => {
  const p = json("docs/tech-qd/panel.json");
  const panelSha = shaNorm(read("docs/tech-qd/panel.json"));
  for (const c of p.cases) {
    const r = json("docs/tech-qd/raw/" + c.id + ".json");
    assert.equal(r.schema, "republic-tech-qd-run/2", c.id);
    assert.equal(r.policyVersion, 2, c.id);
    assert.equal(r.frozenPanelSha256, panelSha, c.id + " frozen panel hash");
    assert.equal(r.status, "completed", c.id);
    assert.equal(r.arm, c.arm, c.id);
    assert.equal(r.setup, "actual character wizard clicks and typing only");
    assert.equal(r.final.q, c.quarter_budget, c.id + " quarter budget");
    assert.deepEqual(r.failures, [], c.id + " failures");
    assert.deepEqual(r.pageErrors, [], c.id + " page errors");
    assert.deepEqual(r.consoleErrors, [], c.id + " console errors");
    assert.ok(r.saveLoad.length === 1 && r.saveLoad[0].sameText && r.saveLoad[0].sameFields, c.id + " save boundary exact");
    assert.ok(r.cells.length >= 20, c.id + " observed cells");
    assert.equal(r.cells.length, new Set(r.cells).size, c.id + " unique cells");
    assert.deepEqual(r.cells, [...r.stateCells, ...r.actionCells, ...r.eventCells], c.id + " cell groups");
    for (const cell of r.actionCells) {
      assert.match(cell, /^act\/(inbox|story|bill|campaign|network|election|office|save)/.test(cell) ? /^act/ : /^act/, "meaningful action cell only");
      assert.doesNotMatch(cell, /^act\/(nav:|advance|overlay|tool:)/, c.id + " tool cell excluded: " + cell);
    }
    for (const kind of ["nav:Office", "advance"]) {
      assert.ok(r.moves.some(m => m.kind === kind), c.id + " keeps real UI " + kind + " steps in sequence");
    }
    assert.ok(!r.moves.some(m => m.kind === "overlay"), c.id + " overlay closing is a tool, not a behavior move");
    assert.ok(r.replayPrefix && r.replayPrefix.nMoves >= 1 && r.replayPrefix.moves.length === r.replayPrefix.nMoves, c.id + " exact prefix steps");
    assert.ok(r.replayPrefix.moves.every(m => m.sel), c.id + " every prefix step has selector");
  }
});

test("TECH-QD distinguishes actual registration from G.run intent and rejects false/missing cells", () => {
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
  assert.equal(s.controls.syntheticAllExpectedFail, true, "every synthetic false control must fail");
  const real = s.runs.map(r => ({ office: (r.final && r.final.office) || "", mismatch: !!(r.final && r.final.mismatch), registered: !!(r.final && r.final.registered), cells: r.actionCells }));
  for (const c of checkObservations(real, { expectNoUnreached: true })) assert.equal(c.pass, true, c.control + " real observations");
  const by = s.controls.syntheticFalseByControl;
  assert.equal(by.false_registered_mismatch.pass, false);
  assert.ok(by.false_registered_mismatch.found >= 1);
  assert.equal(by.false_executive_authority_in_legislature.pass, false);
  assert.ok(by.false_executive_authority_in_legislature.found >= 1);
  assert.equal(by.missing_cells_no_fake_office.pass, false);
  assert.ok(by.missing_cells_no_fake_office.unexpected.includes("Governor"));
  assert.ok(s.controls.missingOffices.includes("Governor") && s.controls.missingOffices.includes("President") && s.controls.missingOffices.includes("U.S. Senator"));
  assert.deepEqual(s.controls.observedOffices, ["State Representative"]);
});

test("TECH-QD reports coverage ratios honestly without claiming a guaranteed 2x or fake executive coverage", () => {
  const s = json("docs/tech-qd/summary.json");
  assert.equal(s.schema, "republic-tech-qd-summary/2");
  assert.equal(s.runs.length, 8);
  assert.deepEqual(s.missingRuns, []);
  for (const panel of ["discovery", "holdout"]) {
    const b = s.metrics[panel].baseline, e = s.metrics[panel].exploration;
    assert.ok(b.meanUniqueCells > 0 && e.meanUniqueCells > 0);
    assert.ok(e.meanUniqueCells > b.meanUniqueCells, panel + " v2 exploration found more unique cells per run");
    const expectedCellsRatio = +(e.meanCellsPerBrowserMinute / b.meanCellsPerBrowserMinute).toFixed(2);
    assert.ok(Math.abs(s.metrics.ratioVsBaseline[panel].meanCellsPerBrowserMinute - expectedCellsRatio) < 0.02);
    assert.equal(s.metrics.twoXTarget.reached[panel + "CellsPerMin"], expectedCellsRatio >= 2);
    assert.ok(s.metrics.additionalDistinctMeaningfulActions[panel].explorationOnlyCount > 0, panel + " additional distinct meaningful actions");
    assert.ok(s.metrics.additionalDistinctMeaningfulActions[panel].meanDistinctRatio > 1);
  }
  assert.equal(s.metrics.twoXTarget.guaranteed, false);
  assert.equal(s.metrics.twoXTarget.target, 2);
  assert.equal(s.metrics.twoXTarget.reached.discoveryCellsPerMin, false, "measured v2 exploration did not reach 2x cells/browser-minute on discovery");
  assert.equal(s.metrics.twoXTarget.reached.holdoutCellsPerMin, false, "measured v2 exploration did not reach 2x cells/browser-minute on holdout");
  assert.ok(s.runs.every(r => !/Governor|President|U\.S\. Senator/.test((r.final && r.final.office) || "")), "no fake executive coverage in 12q panel");
  assert.ok(s.controls.realObservations.some(c => c.control === "missing_cells_no_fake_office" && c.pass));
});

test("TECH-QD exact stored-step prefix replays validate observed outcome and artifacts are hashed", () => {
  for (const f of ["replay.json", "replay-holdout.json"]) {
    const rp = json("docs/tech-qd/" + f);
    assert.equal(rp.schema, "republic-tech-qd-replay/2");
    assert.equal(rp.result, true, f + " prefix replay pass");
    assert.equal(rp.sameState, true);
    assert.equal(rp.sameCells, true);
    assert.equal(rp.targetObserved, true);
    assert.ok(rp.nMoves >= 1 && rp.nMoves > 0);
    const prefix = json(rp.prefixFile);
    assert.equal(prefix.replayPrefix.moves.length, rp.nMoves);
    assert.ok(prefix.replayPrefix.moves.every(m => m.sel));
    assert.ok(prefix.replayPrefix.expect && prefix.replayPrefix.expect.cells === rp.observed.cells);
    if (f === "replay.json") assert.ok(prefix.replayPrefix.moves.some(m => m.kind === "tool:fill"), "stored drafting fill steps are in the exact prefix");
    const validate = json(rp.validateRaw);
    assert.equal(validate.status, "replay-pass");
    assert.deepEqual(validate.failures, []);
    assert.equal(validate.replay.targetObserved, true);
    assert.equal(validate.replay.pass, true);
    assert.equal(validate.replay.sameState, true);
    assert.equal(validate.replay.sameCells, true);
  }
  assert.ok(fs.existsSync(path.join(root, "docs/tech-qd/summary.csv")));
  assert.ok(fs.existsSync(path.join(root, "docs/tech-qd/receipts.json")));
  const rc = json("docs/tech-qd/receipts.json");
  assert.equal(rc.schema, "republic-tech-qd-receipts/2");
  assert.equal(rc.results.isolationObserved, true);
  assert.equal(rc.replay.pass, true);
  assert.equal(rc.replayHoldout.pass, true);
  assert.equal(rc.results.controlsRealPass, true);
  assert.equal(rc.results.syntheticAllExpectedFail, true);
  assert.ok(rc.oldAttempts.policyV1.length >= 10, "v1 raw runs and old replay raw retained");
  assert.ok(rc.oldAttempts.policyV1.some(x => /replay-record/.test(x.path)) && rc.oldAttempts.policyV1.some(x => /replay-validate/.test(x.path)));
  assert.equal(rc.oldAttempts.policyV1Meta.length, 6, "v1 panel/summary/receipts/prefix/replay retained");
  assert.ok(rc.oldAttempts.remoteAdaptive.length >= 18, "remote adaptive meta/raw attempt retained");
  assert.equal(rc.oldAttempts.negativeV1.length, 8, "remote adaptive negative raw retained");
  assert.ok(rc.oldAttempts.remoteReplayRecord3.length >= 1 && rc.oldAttempts.remoteReplayValidate3.length >= 1);
  assert.equal(rc.panel.sha256.length, 64);
  for (const r of rc.raw) assert.equal(r.sha256.length, 64, r.case);
  for (const t of rc.tools) assert.equal(t.sha256.length, 64, t.path);
});
