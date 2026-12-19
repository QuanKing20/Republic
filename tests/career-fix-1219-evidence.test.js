"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const readBuf = p => fs.readFileSync(path.join(root, p));
const readText = p => readBuf(p).toString("utf8");
const json = p => JSON.parse(readText(p));
const digest = x => crypto.createHash("sha256").update(x).digest("hex");
const lf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"));
const textSha = s => digest(Buffer.from(String(s).replace(/\r\n/g, "\n")));
const treeOf = files => digest(files.map(f => f.name + ":" + f.lf).join("\n"));
const sourceTree = () => {
  const dir = path.join(root, "src"), names = fs.readdirSync(dir).filter(f => f.endsWith(".js")).sort();
  const files = names.map(name => { const b = fs.readFileSync(path.join(dir, name)); return { name, raw: digest(b), lf: digest(lf(b)) }; });
  return { tree: treeOf(files), raw: digest(files.map(f => f.name + ":" + f.raw).join("\n")), files };
};
const PANEL = "docs/career-fix-1219/panel.json";
const PANEL_SHA = "510ebb023147ce6c25cbbf2610f14b565dc5b6d8ad213e8258f4fe7c6ad114bf";
const HIST_RAW = "930b348134589a4c61d47d80fd2b6a49ec97ea34ac4c8fea604a735007ee403a";
const HIST_LF = "4324f67762e7b853e791ea190963284679664b488d6fdcbb9a4e955fc54ca560";
const CORR = "docs/career-fix-1219/correction";

test("CAREER-FIX-1219 frozen panel and historical evidence are retained with the CRLF/LF cause", () => {
  const text = readText(PANEL), p = JSON.parse(text);
  assert.equal(textSha(text), PANEL_SHA);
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

  // Original historical evidence is preserved, not replaced.
  const oldSummary = json("docs/career-fix-1219/summary.json");
  assert.equal(oldSummary.exactSource.srcTreeSha256, HIST_RAW);
  assert.equal(oldSummary.frozenPanel.sha256, PANEL_SHA);
  let historicalContradictions = 0;
  for (const c of p.cases) {
    const r = json("docs/career-fix-1219/raw/" + c.id + ".json");
    assert.equal(r.status, "completed", c.id + " historical status");
    assert.equal(r.panelSha256, PANEL_SHA, c.id + " historical panel pin");
    assert.equal(r.artifact.srcTreeSha256, HIST_RAW, c.id + " historical raw Windows pin");
    for (const e of (r.outcome && r.outcome.elections) || []) if (/You keep your current office\./.test(e.cons || "")) historicalContradictions++;
  }
  assert.equal(historicalContradictions, 4, "historical evidence retains the four logged contradictions as provenance");

  const pv = json(CORR + "/provenance.json");
  assert.equal(pv.cause.historicalRawWindowsSrcTreeSha256, HIST_RAW);
  assert.equal(pv.cause.historicalLfNormalizedSrcTreeSha256, HIST_LF);
  assert.equal(pv.cause.ciFailureObservedSrcTreeSha256, HIST_LF);
  assert.equal(pv.cause.ciMergeCommit, "9c6404306842621e84a1f71db50d01b0eccb2b2a");
  assert.deepEqual(pv.cause.ciMergeParents, ["c42c7868c9008968498d17ef0e697bd3565adfd9", "6eb923d95767e19cb0cb2c3b489c706ae08683e0"]);
  assert.equal(pv.cause.ciMergeSrcEqualsBranchHead, true);
  assert.deepEqual(pv.cause.ciMergeSrcDiffFiles, []);
  assert.equal(pv.cause.all63HistoricalJsLfHashesEqualGitBlobs, true);
  assert.equal(pv.inventory.srcJsFiles, 63);
  assert.equal(pv.inventory.srcCssFiles, 10);
  assert.equal(pv.inventory.srcTrackedEntries, 73);
  assert.deepEqual(pv.inventory.untrackedFilesAtInspection, []);
  assert.equal(pv.historical.commit, "6eb923d95767e19cb0cb2c3b489c706ae08683e0");
  assert.equal(pv.historical.rawTreeSha256, HIST_RAW);
  assert.equal(pv.historical.lfTreeSha256, HIST_LF);
  assert.equal(pv.historical.files.length, 63);
  assert.equal(treeOf(pv.historical.files.map(f => ({ name: f.path.replace(/^src\//, ""), lf: f.lfSha256 }))), HIST_LF);
  assert.equal(digest(pv.historical.files.map(f => f.path.replace(/^src\//, "") + ":" + f.rawSha256).join("\n")), HIST_RAW);
  for (const f of pv.historical.files) {
    assert.match(f.path, /^src\/.*\.js$/);
    assert.equal(f.lfSha256, f.gitBlobSha256, f.path + " LF equals Git blob");
    assert.equal(String(f.gitBlobSha1).length, 40);
  }
  assert.equal(pv.historicalEvidence.preservedNotReplaced, true);
  assert.equal(pv.historicalEvidence.originalPanelSha256, PANEL_SHA);
  assert.equal(pv.historicalEvidence.originalSummary.lfSha256, digest(lf(readBuf("docs/career-fix-1219/summary.json"))));
  assert.equal(pv.historicalEvidence.originalReceipts.lfSha256, digest(lf(readBuf("docs/career-fix-1219/receipts.json"))));
});

test("CAREER-FIX-1219 correction uses LF-normalized source identity and preserves distinct base pins", () => {
  const st = sourceTree(), p = json(PANEL), pv = json(CORR + "/provenance.json"), s = json(CORR + "/summary.json");
  assert.equal(s.schema, "republic-career-fix-1219-correction-summary/1");
  assert.equal(s.base, p.base);
  assert.equal(s.frozenPanel.sha256, PANEL_SHA);
  assert.equal(s.exactSource.srcTreeSha256, st.tree, "correction summary equals current LF-normalized src tree");
  assert.equal(s.exactSource.srcTreeSha256, pv.current.srcTreeSha256);
  assert.equal(s.exactSource.srcTreeRawSha256, pv.current.srcTreeRawSha256);
  assert.match(s.exactSource.srcTreeNormalization, /LF/);
  assert.equal(pv.current.files.length, 63);
  assert.equal(treeOf(pv.current.files.map(f => ({ name: f.path.replace(/^src\//, ""), lf: f.lfSha256 }))), st.tree);
  for (const f of pv.current.files) {
    const cur = st.files.find(x => x.name === f.path.replace(/^src\//, ""));
    assert.ok(cur, f.path);
    assert.equal(f.lfSha256, cur.lf, f.path + " current LF identity");
  }
  assert.equal(s.parentObserved.head, "8e74eee5bbdb0724d6b9d1da9e50d03e669fe145");
  assert.equal(s.parentObserved.compareInspected, true);
  assert.equal(s.parentObserved.srcChanged, false);
  assert.equal(pv.parentAdvance.from, p.base);
  assert.equal(pv.parentAdvance.to, "8e74eee5bbdb0724d6b9d1da9e50d03e669fe145");
  assert.equal(pv.parentAdvance.srcChanged, false);
  assert.equal(s.historicalEvidence.rawWindowsSrcTreeSha256, HIST_RAW);
  assert.equal(s.historicalEvidence.lfNormalizedSrcTreeSha256, HIST_LF);

  const r = json(CORR + "/receipts.json");
  assert.equal(r.schema, "republic-career-fix-1219-correction-receipts/1");
  assert.deepEqual(r.repairDiff.files, ["src/career.js", "src/sim.js"]);
  assert.equal(r.sourcePackage.careerJs.lfSha256, st.files.find(f => f.name === "career.js").lf);
  assert.equal(r.sourcePackage.simJs.lfSha256, st.files.find(f => f.name === "sim.js").lf);
  assert.equal(r.sourcePackage.tests.lfSha256, digest(lf(readBuf("tests/career-fix-1219.test.js"))));
  assert.equal(r.sourcePackage.evidenceTests.lfSha256, digest(lf(readBuf("tests/career-fix-1219-evidence.test.js"))));
  assert.equal(r.evidence.provenance.lfSha256, digest(lf(readBuf(CORR + "/provenance.json"))));
  assert.equal(r.evidence.summaryJson.lfSha256, digest(lf(readBuf(CORR + "/summary.json"))));
  assert.equal(r.evidence.readme.lfSha256, digest(lf(readBuf(CORR + "/README.md"))));
  assert.equal(r.rawFinal.length, 6);
  assert.equal(r.constraints.forcedWins, false);
  assert.equal(r.constraints.electionRulesChanged, false);
  assert.equal(r.constraints.saveSchemaChanged, false);
  const sm = json(CORR + "/screenshot-manifest.json");
  assert.equal(sm.finalCount, 36);
  assert.equal(sm.attemptCount, 0);
  assert.equal(sm.files.length, 36);
  for (const f of sm.files) assert.equal(f.sha256, digest(readBuf(f.path)), f.path + " screenshot hash");
});

test("CAREER-FIX-1219 correction real-UI runs use exact current source and preserve registrations, refusals and save parity", () => {
  const p = json(PANEL), st = sourceTree(), tree = st.tree, accepted = [];
  for (const c of p.cases) {
    const r = json(CORR + "/raw/" + c.id + ".json");
    assert.equal(r.schema, "republic-career-fix-1219-run/2");
    assert.equal(r.status, "completed", c.id);
    assert.equal(r.setup, "actual character wizard clicks and typing only");
    assert.equal(r.panelSha256, PANEL_SHA, c.id + " frozen panel pin");
    assert.equal(r.artifact.kind, "exact repository source package");
    assert.match(r.artifact.entry, /Republic-career-fix[\\/]index\.html$/);
    assert.equal(r.artifact.srcTreeSha256, tree, c.id + " exact current LF-normalized source");
    assert.match(r.artifact.srcTreeNormalization, /LF/);
    assert.equal(r.artifact.srcJsFiles, 63);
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
    if (c.kind === "trigger") {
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
  }
  assert.deepEqual(accepted, ["fl-r-9103", "oh-r-9105", "mn-d-9105", "nv-d-9105"]);
  const tx = json(CORR + "/raw/tx-d-9105.json");
  assert.equal(tx.registration.accepted, false);
  assert.equal(tx.registration.naturalBlocked, true);
  assert.equal(tx.registration.petSS, 852, "TX collected 852 of 1000 signatures before the real deadline");
  assert.match(tx.registration.reason, /1000 valid petition signatures or a \$1,250 filing fee/);
  assert.equal(tx.outcome.outcomeDomain, "not-filed-natural-blocked");
  assert.equal(tx.outcome.offAfter, 0);
  const ne = json(CORR + "/raw/ne-d-9105.json"), ctl = ne.noSeatControl;
  assert.equal(ctl.detail.availSS.ok, 0);
  assert.match(ctl.detail.availSS.why, /no separate Senate seat/);
  assert.equal(ctl.detail.hasDeclare, false);
  assert.equal(ctl.declarePresent, false);
  assert.equal(ctl.detail.senCount, 0);
  assert.equal(ctl.detail.kind, "seat");
  assert.equal(ctl.sameText, true);
  assert.equal(ctl.sameFields, true);
  assert.equal(ctl.ssVisible, true);
  assert.match(ctl.stateText, /no separate Senate seat/i);
});

test("CAREER-FIX-1219 correction election-night consequence and rendered UI are accurate for all four losses", () => {
  const p = json(PANEL), accepted = [];
  for (const c of p.cases.filter(c => c.kind === "trigger")) {
    const r = json(CORR + "/raw/" + c.id + ".json");
    if (!r.registration.accepted) continue;
    accepted.push(c.id);
    assert.equal(r.outcome.primary.out, "primary", c.id + " natural primary loss");
    assert.equal(r.outcome.elections.length, 1);
    assert.equal(r.outcome.wonCount, 0);
    assert.equal(r.outcome.lostCount, 1);
    assert.equal(r.outcome.offAfter, -1);
    assert.equal(r.outcome.officeAfter, "Former official");
    assert.equal(r.outcome.outcomeDomain, "left-office-loss");
    const e = r.outcome.elections[0];
    assert.equal(e.yr, 2034);
    assert.equal(e.k, "ss");
    assert.equal(e.mine, true);
    assert.equal(e.playerWon, false);
    assert.match(e.cons, /You were eliminated before November\./);
    assert.match(e.cons, /Your current office was also on the ballot in this election, so your term ends and you leave office\./, c.id + " state term-expiration consequence");
    assert.doesNotMatch(e.cons, /You keep your current office\./, c.id + " state contradiction");
    assert.equal(typeof e.uiText, "string", c.id + " rendered election-night UI text captured");
    assert.ok(e.uiText.length > 40, c.id + " rendered UI text nonempty");
    assert.match(e.uiText, /OFFICIAL RESULT/i, c.id + " rendered UI has result header");
    assert.match(e.uiText, /wins/i, c.id + " rendered UI has winner");
    assert.match(e.uiText, /Your current office was also on the ballot in this election, so your term ends and you leave office\./, c.id + " rendered UI term-expiration consequence");
    assert.doesNotMatch(e.uiText, /You keep your current office\./, c.id + " rendered UI contradiction");
    assert.equal(e.uiTextHash, digest(Buffer.from(e.uiText)), c.id + " rendered UI text hash");
    assert.deepEqual(r.outcome.consequence, { playerElections: 1, termEndedExplicit: 1, uiTextObserved: 1, uiTermEndedExplicit: 1, contradictions: 0 }, c.id + " consequence counters");
  }
  assert.deepEqual(accepted, ["fl-r-9103", "oh-r-9105", "mn-d-9105", "nv-d-9105"]);

  const s = json(CORR + "/summary.json"), d = s.denominators;
  assert.equal(s.exactSource.srcTreeSha256, sourceTree().tree);
  assert.equal(d.panel_cases_frozen, 6);
  assert.equal(d.wizard_started, 6);
  assert.equal(d.target_q23_reached, 6);
  assert.equal(d.trigger_cases, 5);
  assert.equal(d.old_trigger_observed, 5);
  assert.equal(d.registrations_accepted, 4);
  assert.equal(d.registrations_natural_blocked, 1);
  assert.equal(d.no_seat_controls, 1);
  assert.equal(d.filers_with_target_seat_match, 4);
  assert.equal(d.mismatch_observed_in_final_runs, 0);
  assert.equal(d.save_load_pairs, 10);
  assert.equal(d.save_load_exact_all, 10);
  assert.equal(d.save_load_post_registration_exact, 4);
  assert.equal(d.save_load_post_outcome_exact, 4);
  assert.equal(d.registered_elections_attempted, 4);
  assert.equal(d.election_nights_observed, 4);
  assert.equal(d.primary_losses, 4);
  assert.equal(d.higher_office_wins, 0);
  assert.equal(d.election_losses, 4);
  assert.equal(d.left_office_after_loss, 4);
  assert.equal(d.natural_blocked_filings, 1);
  assert.equal(d.consequence_player_elections, 4);
  assert.equal(d.consequence_term_expiration_explicit, 4);
  assert.equal(d.consequence_contradictions, 0);
  assert.equal(d.election_night_ui_text_observed, 4);
  assert.equal(d.election_night_ui_term_expiration_explicit, 4);
  assert.equal(d.election_night_ui_contradictions, 0);
  assert.equal(d.no_seat_refusals_observed, 1);
  assert.equal(d.final_failures + d.final_pageErrors + d.final_consoleErrors, 0);
  for (const f of ["summary.json", "summary.csv", "receipts.json", "screenshot-manifest.json", "README.md", "provenance.json"]) assert.ok(fs.existsSync(path.join(root, CORR, f)), f + " exists");
});
