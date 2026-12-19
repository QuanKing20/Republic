"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const json = p => JSON.parse(read(p));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const RUNG_OFF = { ss: 3, gov: 1, uss: 5, pres: 2 };

test("CH90 frozen panel hash, base, artifact fallback label and six seeds are locked", () => {
  const panelText = read("docs/ch90/panel.json"), p = JSON.parse(panelText);
  assert.equal(sha(panelText), "b7bdc79cb69c7a536658133d57ba2a3d78d9701884cb5745435694e1b7441525");
  assert.equal(p.schema, "republic-ch90-panel/1");
  assert.equal(p.dispatch, "CH82-1219-v3");
  assert.equal(p.assignment_comment, 7871101681);
  assert.equal(p.base, "2a368bfd337c9ccfda7200bc7e44286a367b02a6");
  assert.match(p.artifact.selection, /not locally available/);
  assert.equal(p.artifact.pr, 368);
  assert.equal(p.artifact.head, "8ab5ce3eaed8ce81fb5a3a187956b23f7c9f1d7c");
  assert.equal(p.artifact.workflow_run, 50509001366);
  assert.equal(p.artifact.index_sha256, "d4ddbc53f37f11ef0afe5c4c3b976aeda0be20bf9c6292f65ece4d39433ccb69");
  assert.equal(p.cases.length, 6);
  assert.deepEqual(p.cases.map(c => c.seed), [9101, 9102, 9103, 9104, 9105, 9106]);
  assert.deepEqual([...new Set(p.cases.map(c => c.state))].sort(), ["CA", "FL", "MA", "NC", "TX", "VT"]);
  assert.deepEqual([...new Set(p.cases.map(c => c.target))].sort(), ["gov", "pres", "ss", "uss"]);
  for (const c of p.cases) {
    assert.ok(!c.route.includes("ush"), c.id + " must not substitute U.S. House");
    assert.equal(c.route[c.route.length - 1], c.target, c.id + " route ends at target");
  }
});

test("CH90 harness uses the real wizard/elections/office controls and does not write game state", () => {
  const h = read("tools/qa/ch90/higher-office.cjs");
  assert.match(h, /actual character wizard clicks and typing only/);
  assert.match(h, /#ng-nm/); assert.match(h, /#ng-sd/); assert.match(h, /#wnext/);
  assert.match(h, /cdAsk|cdFile/);
  assert.match(h, /Save and load/);
  assert.doesNotMatch(h, /newGame\s*\(/);
  assert.doesNotMatch(h, /page\.evaluate\(\s*\([^)]*\)\s*=>\s*\{[^}]*\bG\.[A-Za-z0-9_]+\s*=/s);
  assert.doesNotMatch(h, /\bR\s*=\s*(?:Math\.random|\d)/);
  assert.match(h, /--case=/);
});

test("CH90 six frozen higher-office runs completed cleanly with retained outcomes and save/load parity", () => {
  const p = json("docs/ch90/panel.json"), panelSha = sha(read("docs/ch90/panel.json"));
  for (const c of p.cases) {
    const r = json("docs/ch90/raw/" + c.id + ".json");
    assert.equal(r.status, "completed", c.id);
    assert.equal(r.setup, "actual character wizard clicks and typing only");
    assert.equal(r.frozenPanelSha256, panelSha, c.id + " frozen panel hash pin");
    assert.equal(r.panelBase, p.base, c.id + " frozen panel base pin");
    assert.equal(r.panelFrozenAt, p.frozen_at, c.id + " frozen panel timestamp pin");
    assert.match(r.entry, /Republic-CH76-Qualified-Combined-1219[\\/]Game[\\/]index\.html$/, c.id + " pinned #368 artifact fallback labeled");
    assert.match(r.entry, /ch81-art/, c.id + " extracted qualified #368 package");
    const qs = new Set(r.quarters.map(x => x.q));
    assert.ok(Math.max(...qs) >= c.max_quarters, c.id + " reached " + c.max_quarters + " quarters");
    for (let q = 1; q <= c.max_quarters; q++) assert.ok(qs.has(q), c.id + " quarter " + q);
    assert.deepEqual(r.pageErrors, [], c.id + " page errors");
    assert.deepEqual(r.consoleErrors, [], c.id + " console errors");
    assert.equal((r.labelMismatches || []).length, 0, c.id + " label mismatches");
    assert.equal((r.failures || []).length, 0, c.id + " harness/control failures");
    for (const sl of r.saveLoad) {
      assert.equal(sl.sameText, true, c.id + " exact saveText parity " + sl.kind);
      assert.equal(sl.sameFields, true, c.id + " key fields parity " + sl.kind);
      assert.equal(sl.beforeHash, sl.afterHash, c.id + " hash parity " + sl.kind);
      assert.equal(sl.loadedQ, sl.q, c.id + " load returns to saved quarter");
      assert.ok(sl.advancedQ > sl.q, c.id + " advanced before load");
      assert.equal(sl.before.q, sl.after.q);
    }
    assert.ok(r.saveLoad.some(s => s.kind === "midcampaign"), c.id + " midcampaign save/load executed");
    for (const t of r.transitions || []) {
      if (t.kind === "office-transition" && RUNG_OFF[c.target] === t.offAfter) {
        assert.ok(r.saveLoad.some(s => s.kind === "after-office-change" && s.q >= t.q), c.id + " post-transition save/load");
      }
    }
    for (const f of r.filings || []) {
      assert.ok(f.k === "seat" || c.route.includes(f.k), c.id + " filing follows frozen route");
      assert.ok(f.kind !== "target" || (Array.isArray(f.readyMissing) && f.readyMissing.length === 0), c.id + " target filing recorded only when ready(k) met");
    }
  }
});

test("CH90 summary reports denominators for all four higher offices and isolates blockers from defects", () => {
  const s = json("docs/ch90/summary.json"), p = json("docs/ch90/panel.json");
  assert.equal(s.runs.length, 6);
  assert.equal(s.denominators.wizard_start.achieved, 6);
  assert.equal(s.denominators.save_load_midcampaign_exact.achievedCases, 6);
  for (const k of ["target_state_senate", "target_governor", "target_us_senate", "target_president"]) {
    const d = s.denominators[k];
    assert.ok(d.casesAttempted >= 1, k + " cases attempted");
    for (const f of ["targetChecks", "availableChecks", "availableAndReadyChecks", "filingsAllKinds", "targetFilings", "ballotPrepActions", "electionEventsMine", "wins", "losses", "officeTransitionsToRung"]) {
      assert.equal(typeof d[f], "number", k + "." + f);
    }
  }
  assert.equal(s.denominators.hard_reproducible_defects.confirmed, 0);
  const rawFailures = s.runs.reduce((a, r) => a + r.counts.failures + r.counts.pageErrors + r.counts.consoleErrors + r.counts.labelMismatches, 0);
  assert.equal(rawFailures, 0);
  assert.ok(s.runs.every(r => fs.existsSync(path.join(root, "docs/ch90/shots", r.id))), "each case has screenshots");
  assert.ok(fs.existsSync(path.join(root, "docs/ch90/summary.csv")));
  assert.ok(fs.existsSync(path.join(root, "docs/ch90/receipts.json")));
});

test("CH90 harness self-test demonstrated natural losses are retained and re-entry/defense logic exists", () => {
  const s = json("docs/ch90/summary.json");
  // Natural losses must be reported honestly; zero is allowed only if raw contests have no losses.
  const losses = s.runs.reduce((a, r) => a + Object.values(r.rungElections).flat().filter(e => !e.won).length + r.seatElections.filter(e => !e.won).length, 0);
  assert.equal(s.denominators.natural_election_losses, losses);
  const h = read("tools/qa/ch90/higher-office.cjs");
  assert.match(h, /reentry/);
  assert.match(h, /seat-defense/);
  assert.match(h, /executive order|executive-orders|xOrder/);
  assert.match(h, /promises/);
});
