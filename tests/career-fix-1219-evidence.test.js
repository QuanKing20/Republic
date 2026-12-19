"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const json = p => JSON.parse(read(p));
const sha = s => crypto.createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
const srcTree = () => { const dir = path.join(root, "src"); return crypto.createHash("sha256").update(fs.readdirSync(dir).filter(f => f.endsWith(".js")).sort().map(f => f + ":" + crypto.createHash("sha256").update(fs.readFileSync(path.join(dir, f))).digest("hex")).join("\n")).digest("hex"); };

test("CAREER-FIX-1219 frozen panel, base and exact source pins are fixed", () => {
  const text = read("docs/career-fix-1219/panel.json"), p = JSON.parse(text);
  assert.equal(sha(text), "510ebb023147ce6c25cbbf2610f14b565dc5b6d8ad213e8258f4fe7c6ad114bf");
  assert.equal(p.base, "c42c7868c9008968498d17ef0e697bd3565adfd9");
  assert.equal(p.owner, "fb2-career-fix-1219");
  assert.equal(p.branch, "freebuff/career-filing-fix-1219");
  assert.equal(p.artifact.entry, "index.html");
  assert.match(p.artifact.note, /#368 artifact is NOT used/i);
  assert.deepEqual(p.cases.map(c => c.id), ["fl-r-9103", "oh-r-9105", "tx-d-9105", "mn-d-9105", "nv-d-9105", "ne-d-9105"]);
  assert.equal(p.cases.filter(c => c.kind === "trigger").length, 5);
  assert.equal(p.cases.filter(c => c.kind === "no_seat_control").length, 1);
  assert.deepEqual([...new Set(p.cases.map(c => c.party))].sort(), ["D", "R"]);
  assert.ok(p.cases.every(c => c.age === 40 && c.background === "teacher" && c.start === "office"));
});

test("CAREER-FIX-1219 final real-UI runs use repaired exact source and are clean", () => {
  const p = json("docs/career-fix-1219/panel.json"), tree = srcTree();
  const s = json("docs/career-fix-1219/summary.json");
  assert.equal(s.exactSource.srcTreeSha256, tree, "evidence source tree equals current repaired src/*.js");
  assert.equal(s.frozenPanel.sha256, sha(read("docs/career-fix-1219/panel.json")));
  for (const c of p.cases) {
    const r = json("docs/career-fix-1219/raw/" + c.id + ".json");
    assert.equal(r.status, "completed", c.id);
    assert.equal(r.setup, "actual character wizard clicks and typing only");
    assert.equal(r.panelSha256, s.frozenPanel.sha256, c.id + " frozen panel pin");
    assert.equal(r.artifact.kind, "exact repository source package");
    assert.match(r.artifact.entry, /Republic-career-fix[\\/]index\.html$/);
    assert.equal(r.artifact.srcTreeSha256, tree, c.id + " exact repaired source");
    assert.deepEqual(r.failures, [], c.id + " failures");
    assert.deepEqual(r.pageErrors, [], c.id + " page errors");
    assert.deepEqual(r.consoleErrors, [], c.id + " console errors");
    assert.ok(r.actions.length > 20, c.id + " recorded real UI actions");
    assert.ok(r.saveLoad.length >= 1, c.id + " real Save & Load UI pairs");
    for (const sl of r.saveLoad) {
      assert.equal(sl.sameText, true, c.id + " " + sl.label + " exact saveText");
      assert.equal(sl.sameFields, true, c.id + " " + sl.label + " exact fields");
      assert.equal(sl.sameRegistration, true, c.id + " " + sl.label + " same registration");
      assert.equal(sl.advancedQ, sl.q + 1, c.id + " advanced one real quarter before load");
      assert.equal(sl.loadedQ, sl.q, c.id + " loaded saved quarter");
      assert.equal(sl.beforeHash, sl.afterHash);
    }
  }
});

test("CAREER-FIX-1219 verifies legitimate target-seat registration and no false mismatch", () => {
  const p = json("docs/career-fix-1219/panel.json");
  const accepted = [];
  for (const c of p.cases.filter(c => c.kind === "trigger")) {
    const r = json("docs/career-fix-1219/raw/" + c.id + ".json");
    assert.equal(r.targetQuarter.availSS.ok, 1, c.id + " old availability true");
    assert.equal(r.targetQuarter.seatUpTarget, true, c.id + " target class on 2034 ballot");
    assert.equal(r.targetQuarter.seatUpMe, false, c.id + " old player-class check false");
    if (r.registration.accepted) {
      accepted.push(c.id);
      const k = r.registration.checks;
      assert.equal(k.runIsSS, true, c.id + " run ss");
      assert.equal(k.campIsSS, true, c.id + " campaign kind ss");
      assert.equal(k.campChSS, true, c.id + " campaign chamber SS");
      assert.equal(k.campYr, 2034);
      assert.equal(k.targetMatchesCampSeat, true, c.id + " target raceSeat matches campaign seat");
      assert.equal(k.targetCls, 1);
      assert.equal(k.seatUpTarget, true);
      assert.equal(k.seatUpMeOld, false);
      assert.equal(k.fl, 1, c.id + " filed flag");
      assert.equal(k.registered, true, c.id + " genuine registration");
      assert.equal(k.mismatch, false, c.id + " no filing mismatch");
      assert.equal(k.kindForIsSS, true, c.id + " kindFor preserves ss");
      assert.equal(k.phase, "prim");
      assert.equal(r.registration.after.run, "ss");
      assert.equal(r.registration.after.camp.k, "ss");
      assert.equal(r.outcome.registeredAtFiling, true);
    }
  }
  assert.deepEqual(accepted, ["fl-r-9103", "oh-r-9105", "mn-d-9105", "nv-d-9105"]);
  const tx = json("docs/career-fix-1219/raw/tx-d-9105.json");
  assert.equal(tx.registration.accepted, false);
  assert.equal(tx.registration.naturalBlocked, true);
  assert.equal(tx.registration.petSS, 852, "TX collected 852 of 1000 signatures before the real deadline");
  assert.match(tx.registration.reason, /1000 valid petition signatures or a \$1,250 filing fee/);
  assert.equal(tx.outcome.outcomeDomain, "not-filed-natural-blocked");
  assert.equal(tx.outcome.offAfter, 0);
  assert.equal(tx.outcome.offAfter, 0);
  for (const id of accepted) {
    const r = json("docs/career-fix-1219/raw/" + id + ".json");
    assert.equal(r.outcome.primary.out, "primary", id + " natural primary loss");
    assert.equal(r.outcome.elections.length, 1);
    assert.equal(r.outcome.wonCount, 0);
    assert.equal(r.outcome.lostCount, 1);
    assert.equal(r.outcome.offAfter, -1);
    assert.equal(r.outcome.officeAfter, "Former official");
    assert.equal(r.outcome.outcomeDomain, "left-office-loss");
  }
});

test("CAREER-FIX-1219 no-seat control refuses without state writes and summary denominators are exact", () => {
  const ne = json("docs/career-fix-1219/raw/ne-d-9105.json"), c = ne.noSeatControl;
  assert.equal(c.detail.availSS.ok, 0);
  assert.match(c.detail.availSS.why, /no separate Senate seat/);
  assert.equal(c.detail.hasDeclare, false);
  assert.equal(c.declarePresent, false);
  assert.equal(c.detail.senCount, 0);
  assert.equal(c.detail.kind, "seat");
  assert.equal(c.sameText, true);
  assert.equal(c.sameFields, true);
  assert.equal(c.ssVisible, true);
  assert.match(c.stateText, /no separate Senate seat/i);
  const s = json("docs/career-fix-1219/summary.json"), d = s.denominators;
  assert.equal(d.panel_cases_frozen, 6);
  assert.equal(d.wizard_started, 6);
  assert.equal(d.old_trigger_observed, 5);
  assert.equal(d.registrations_accepted, 4);
  assert.equal(d.registrations_natural_blocked, 1);
  assert.equal(d.no_seat_controls, 1);
  assert.equal(d.filers_with_target_seat_match, 4);
  assert.equal(d.mismatch_observed_in_final_runs, 0);
  assert.equal(d.save_load_pairs, 10);
  assert.equal(d.save_load_exact_all, 10);
  assert.equal(d.registered_elections_attempted, 4);
  assert.equal(d.election_nights_observed, 4);
  assert.equal(d.primary_losses, 4);
  assert.equal(d.higher_office_wins, 0);
  assert.equal(d.election_losses, 4);
  assert.equal(d.left_office_after_loss, 4);
  assert.equal(d.no_seat_refusals_observed, 1);
  assert.equal(d.final_failures + d.final_pageErrors + d.final_consoleErrors, 0);
  assert.ok(fs.existsSync(path.join(root, "docs/career-fix-1219/summary.csv")));
  assert.ok(fs.existsSync(path.join(root, "docs/career-fix-1219/receipts.json")));
  assert.ok(fs.existsSync(path.join(root, "docs/career-fix-1219/screenshot-manifest.json")));
});
