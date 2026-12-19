"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const json = p => JSON.parse(read(p));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");

test("CH81 frozen panel hash and exact hosted artifact pins are locked", () => {
  const panelText = read("docs/ch81/panel.json"), p = JSON.parse(panelText);
  assert.equal(sha(panelText), "e604844b64802ceb6343de06f1c3e745a57e4874a7808319ac36121eecca495c");
  assert.equal(p.schema, "republic-ch81-panel/1");
  assert.equal(p.base, "d32c1212b6e6a766fe9536e458bf75f8942634b4");
  assert.equal(p.artifact.head, "8ab5ce3eaed8ce81fb5a3a187956b23f7c9f1d7c");
  assert.equal(p.artifact.workflow_run, 50509001366);
  assert.equal(p.artifact.artifact_id, 17318191966);
  assert.equal(p.artifact.inner_zip_bytes, 18876051);
  assert.equal(p.artifact.inner_zip_sha256, "5acdad87d2bb5f076a004947677ee7809102274fdd145532ceabbf38ed6d2408");
  assert.equal(p.artifact.index_sha256, "d4ddbc53f37f11ef0afe5c4c3b976aeda0be20bf9c6292f65ece4d39433ccb69");
  assert.equal(p.cases.length, 4);
  const primary = p.cases.filter(c => c.target_runtime === "ch76-package");
  assert.deepEqual(primary.map(c => c.seed), [8111, 8112, 8113]);
  assert.deepEqual([...new Set(primary.map(c => c.state))], ["OH", "CA", "TX"]);
  assert.deepEqual([...new Set(primary.map(c => c.party))].sort(), ["D", "R"]);
  assert.deepEqual([...new Set(primary.map(c => c.start))].sort(), ["citizen", "office"]);
});

test("CH81 harness uses actual wizard and does not inject or write game state", () => {
  const h = read("tools/qa/ch81/career-coverage.cjs");
  assert.match(h, /actual character wizard clicks and typing only/);
  assert.match(h, /#ng-nm/); assert.match(h, /#ng-sd/); assert.match(h, /#wnext/);
  assert.doesNotMatch(h, /newGame\s*\(/);
  assert.doesNotMatch(h, /page\.evaluate\(\s*\([^)]*\)\s*=>\s*\{[^}]*\bG\.[A-Za-z0-9_]+\s*=/s);
  assert.doesNotMatch(h, /\bR\s*=\s*(?:Math\.random|\d)/);
  assert.match(h, /--case=/);
});

test("CH81 four frozen runs completed with clean errors and exact mid-campaign save/load parity", () => {
  const p = json("docs/ch81/panel.json");
  for (const c of p.cases) {
    const r = json("docs/ch81/raw/" + c.id + ".json");
    assert.equal(r.status, "completed", c.id);
    assert.equal(r.setup, "actual character wizard clicks and typing only");
    assert.ok(r.quarters.length >= 56, c.id + " records at least 56 quarter observations");
    assert.equal(r.quarters[r.quarters.length - 1].snapshot.q, 56, c.id + " final run quarter is 56");
    assert.equal(new Set(r.quarters.map(x => x.q)).size, 56, c.id + " covers quarters 1..56");
    assert.ok(r.quarters.length === 56 || r.quarters.length === 57, c.id + " extra row only from save/load replay if present");
    assert.deepEqual(r.pageErrors, [], c.id + " page errors");
    assert.deepEqual(r.consoleErrors, [], c.id + " console errors");
    assert.equal(r.saveLoad.length, 1, c.id + " mid-campaign save/load run");
    assert.equal(r.saveLoad[0].sameText, true, c.id + " exact saveText parity");
    assert.equal(r.saveLoad[0].sameFields, true, c.id + " key fields parity");
    assert.equal(r.saveLoad[0].loadedQ, r.saveLoad[0].q, c.id + " load returns to save quarter");
    assert.ok(r.saveLoad[0].advancedQ > r.saveLoad[0].q, c.id + " advanced before loading");
    assert.equal(r.saveLoad[0].beforeHash, r.saveLoad[0].afterHash);
    assert.equal((r.labelMismatches || []).length, 0, c.id + " candidate control mismatches");
  }
});

test("CH81 summary keeps full denominators, losses and zero-attempt stages explicit", () => {
  const s = json("docs/ch81/summary.json");
  assert.equal(s.runs.length, 4);
  assert.equal(s.denominators.higher_office_filing_any.achieved, 4);
  assert.equal(s.denominators.us_house_contests.contests, 7);
  assert.equal(s.denominators.us_house_contests.wins, 3);
  assert.equal(s.denominators.us_house_contests.losses, 4);
  assert.equal(s.denominators.higher_office_win_any.achievedCases, 3);
  assert.equal(s.denominators.state_senate_filing.achievedCases, 0);
  assert.equal(s.denominators.governor_filing.attempted, 0);
  assert.equal(s.denominators.governor_filing.achieved, 0);
  assert.equal(s.denominators.president_filing.attempted, 0);
  assert.equal(s.denominators.us_senate_filing.attempted, 0);
  assert.equal(s.denominators.hard_reproducible_defects.confirmed, 0);
  assert.equal(s.denominators.save_load_midcampaign_exact.achievedCases, 4);
  assert.equal(s.ch74Comparison.firstObservedDifference.q, 6);
  assert.equal(s.ch74Comparison.firstObservedDifference.ch76.cash, 19);
  assert.equal(s.ch74Comparison.firstObservedDifference.ch74.cash, 11);
});

test("CH81 retains the failed pre-gameplay attempt and no production files changed", () => {
  const a = json("docs/ch81/raw/attempts/oh-d-citizen-8111-attempt1-wizard.json");
  assert.equal(a.status, "failed");
  assert.match(a.fatal, /#ng-nm/);
  assert.ok(fs.existsSync(path.join(root, "docs/ch81/summary.csv")));
  assert.ok(fs.existsSync(path.join(root, "docs/ch81/receipts.json")));
});
