"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", ".."), PANEL_DIR = path.join(ROOT, "docs", "career-fix-1219"), DIR = path.join(PANEL_DIR, "correction");
const p = JSON.parse(fs.readFileSync(path.join(PANEL_DIR, "panel.json"), "utf8"));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const rows = p.cases.map(c => {
  const r = JSON.parse(fs.readFileSync(path.join(DIR, "raw", c.id + ".json"), "utf8"));
  const reg = r.registration || null;
  return { id: c.id, state: c.state, party: c.party, seed: c.seed, kind: c.kind, status: r.status, q: r.outcome ? r.outcome.q : (r.noSeatControl && r.noSeatControl.q), target: r.targetQuarter ? { q: r.targetQuarter.q, nextY: r.targetQuarter.nextY, availSS: !!r.targetQuarter.availSS.ok, legalSS: r.targetQuarter.legalSS.ok, targetId: r.targetQuarter.targetId, targetCls: r.targetQuarter.targetCls, seatUpTarget: r.targetQuarter.seatUpTarget, seatUpMeOld: r.targetQuarter.seatUpMe } : null, registration: reg, outcome: r.outcome || null, primary: r.primary || null, noSeatControl: r.noSeatControl || null, saveLoad: r.saveLoad.map(s => ({ label: s.label, q: s.q, advancedQ: s.advancedQ, loadedQ: s.loadedQ, sameText: s.sameText, sameFields: s.sameFields, sameRegistration: s.sameRegistration, beforeHash: s.beforeHash, afterHash: s.afterHash })), failures: r.failures, pageErrors: r.pageErrors, consoleErrors: r.consoleErrors, actions: r.actions.length, browserMs: r.browserMs, panelSha256: r.panelSha256, artifact: r.artifact, sourceText: r.noSeatControl ? r.noSeatControl.stateText : undefined };
});
const accepted = rows.filter(r => r.registration && r.registration.accepted);
const blocked = rows.filter(r => r.registration && r.registration.naturalBlocked);
const controls = rows.filter(r => r.kind === "no_seat_control");
const elections = accepted.flatMap(r => r.outcome && r.outcome.elections ? r.outcome.elections : []);
const playerElections = elections.filter(e => e.mine);
const savePairs = rows.flatMap(r => r.saveLoad);
const allChecks = accepted.every(r => Object.entries(r.registration.checks).every(([k, v]) => {
  if (["targetMatchesCampSeat", "runIsSS", "campIsSS", "campChSS", "ragistered", "registered", "kindForIsSS", "seatUpTarget"].includes(k)) return v === true;
  if (k === "mismatch") return v === false;
  if (k === "campYr") return v === 2034;
  if (k === "fl") return v === 1;
  if (k === "phase") return v === "prim";
  if (k === "targetCls") return v === 1;
  if (k === "seatUpMeOld") return v === false;
  return true;
}));
const summary = {
  schema: "republic-career-fix-1219-correction-summary/1", mission: "CAREER-FIX-1219", dispatch: "CAREER-FIX correction comment 7873186055",
  assignmentComments: p.assignment_comments, correctionAssignmentComment: 7873186055, reviewComment: 7873124049, generatedAt: new Date().toISOString(), owner: p.owner, branch: p.branch, base: p.base,
  parentObserved: { head: "8e74eee5bbdb0724d6b9d1da9e50d03e669fe145", compareInspected: true, srcChanged: false, note: "Parent #386 advanced with docs/tech-qd, tools/qa/tech-qd and tech-qd harness/tests only; no src/ or index.html changes. Distinct base pin c42c7868 is preserved for the frozen panel; no integration/rebase performed." },
  historicalEvidence: { path: "docs/career-fix-1219/summary.json", preservedNotReplaced: true, rawWindowsSrcTreeSha256: "930b348134589a4c61d47d80fd2b6a49ec97ea34ac4c8fea604a735007ee403a", lfNormalizedSrcTreeSha256: "4324f67762e7b853e791ea190963284679664b488d6fdcbb9a4e955fc54ca560", ciMerge: "9c6404306842621e84a1f71db50d01b0eccb2b2a", note: "Original Windows worktree hashed raw CRLF bytes (930b...); Linux CI checkout hashes the same files as LF (4324...). CI merge src tree equals branch 6eb923d9 src tree. Original raw runs and receipts remain in place as historical provenance; correction runs use new exact source and LF-normalized identity." },
  frozenPanel: { path: "docs/career-fix-1219/panel.json", sha256: sha(fs.readFileSync(path.join(PANEL_DIR, "panel.json"))) },
  exactSource: { entry: "index.html", entrySha256: rows[0].artifact.entrySha256, srcTreeSha256: rows[0].artifact.srcTreeSha256, srcTreeRawSha256: rows[0].artifact.srcTreeRawSha256, srcTreeNormalization: rows[0].artifact.srcTreeNormalization, careerJsSha256: rows[0].artifact.careerJsSha256, candidacyJsSha256: rows[0].artifact.candidacyJsSha256, contestJsSha256: rows[0].artifact.contestJsSha256, congressJsSha256: rows[0].artifact.congressJsSha256, note: "Real UI opened this worktree index.html and loaded src/*.js directly. Older #368 artifact was not used. srcTreeSha256 is sha256 of sorted 'name:sha256(LF bytes)' for src/*.js." },
  repair: {
    files: ["src/career.js", "src/sim.js"],
    kindForBefore: 'if(k=="ss"&&!seatUpC(G.home,"SS",yr,G.me))k="seat";',
    kindForAfter: 'if(k=="ss"&&(!G.sen.length||!seatUpC(G.home,"SS",yr,calSeatM("ss",yr))))k="seat";',
    setRun: "Refusals now validate OFC/availability/deadline/legality and held-nomination lock before writing G.me.nr, G.run, G.cst or G.camp. A same-race repeat remains a no-op; other blocked switches do not mutate the sit-out marker.",
    consequence: "After final held-seat resolution and before run reset, elect() recomputes G.en.cons from the existing C0/C0.res when the player's race is on the night. A loss with simultaneous held-seat expiration now says the current office was also on the ballot, the term ends and the player leaves office; unexpired seats still say You keep your current office. Election result, RNG, thresholds, seat rules and save schema are unchanged.",
    preserved: "Target seat selection remains raceSeat('ss', yr) / calSeatM('ss', yr) and buildContest target; no RNG, threshold, calendar or election-result changes."
  },
  denominators: {
    panel_cases_frozen: rows.length, wizard_started: rows.filter(r => r.status === "completed").length, target_q23_reached: rows.filter(r => r.target || r.kind === "no_seat_control").length,
    trigger_cases: rows.filter(r => r.kind === "trigger").length, old_trigger_observed: rows.filter(r => r.target && r.target.availSS && r.target.seatUpTarget && r.target.seatUpMeOld === false).length,
    registrations_accepted: accepted.length, registrations_natural_blocked: blocked.length, no_seat_controls: controls.length,
    accepted_registration_checks_all_true: accepted.filter(r => Object.entries(r.registration.checks).every(([k, v]) => (["runIsSS", "campIsSS", "campChSS", "targetMatchesCampSeat", "seatUpTarget", "registered", "kindForIsSS"].includes(k) ? v === true : k === "mismatch" ? v === false : true))).length,
    filers_with_target_seat_match: accepted.filter(r => r.registration.checks.targetMatchesCampSeat).length,
    mismatch_observed_in_final_runs: accepted.filter(r => r.registration.checks.mismatch || r.outcome.offAfter === 3 && false).length,
    save_load_pairs: savePairs.length, save_load_exact_all: savePairs.filter(s => s.sameText && s.sameFields && s.sameRegistration).length,
    save_load_post_registration_exact: savePairs.filter(s => s.label === "post-registration" && s.sameText && s.sameFields && s.sameRegistration).length,
    save_load_post_outcome_exact: savePairs.filter(s => s.label === "post-outcome" && s.sameText && s.sameFields && s.sameRegistration).length,
    registered_elections_attempted: accepted.length, election_nights_observed: elections.length, primary_losses: rows.filter(r => r.primary && r.primary.out === "primary").length,
    higher_office_wins: rows.filter(r => r.outcome && r.outcome.higherOfficeWin).length, election_losses: rows.filter(r => r.outcome && r.outcome.lostCount > 0).length,
    left_office_after_loss: rows.filter(r => r.outcome && r.outcome.offAfter === -1).length, natural_blocked_filings: blocked.length,
    consequence_player_elections: playerElections.length,
    consequence_term_expiration_explicit: playerElections.filter(e => /Your current office was also on the ballot in this election, so your term ends and you leave office\./.test(e.cons || "")).length,
    consequence_contradictions: playerElections.filter(e => /You keep your current office\./.test(e.cons || "")).length,
    election_night_ui_text_observed: playerElections.filter(e => !!e.uiText).length,
    election_night_ui_term_expiration_explicit: playerElections.filter(e => /Your current office was also on the ballot in this election, so your term ends and you leave office\./.test(e.uiText || "")).length,
    election_night_ui_contradictions: playerElections.filter(e => /You keep your current office\./.test(e.uiText || "")).length,
    no_seat_refusals_observed: controls.filter(r => r.noSeatControl && r.noSeatControl.detail.availSS.ok === 0 && !r.noSeatControl.declarePresent && r.noSeatControl.sameText && r.noSeatControl.sameFields).length,
    final_failures: rows.reduce((a, r) => a + r.failures.length, 0), final_pageErrors: rows.reduce((a, r) => a + r.pageErrors.length, 0), final_consoleErrors: rows.reduce((a, r) => a + r.consoleErrors.length, 0)
  },
  runs: rows,
  limits: [
    "Trigger cases were selected because the old code had avail(ss)=true and seatUpC(G.me)=false at q23 in the repaired source; selection used no outcomes. FL uses fixed seed 9103 because FL 9105 no longer reaches that trigger at q23; the failed FL 9105 attempt is retained under raw/attempts-panel-v1/.",
    "All four filers lost the 2034 primary under the fixed campaign policy (fundraise only) and left their House seat because it was on the same ballot. The corrected election-night consequence states the simultaneous term expiration in all four outcomes; rendered UI text was also captured and checked. No natural higher-office win was observed in the real-UI panel; the State Senator transition and unexpired/expiring general losses are verified by focused unit fixtures using the real election resolver, not by a forced RNG result.",
    "TX D reached 852 of 1,000 required signatures before the real filing deadline with the frozen 4-slot budget; it is reported as a natural blocked filing, not a failure.",
    "NE has no separate state Senate (G.sen=0); no Declare candidacy control appears and state is unchanged.",
    "Refusal atomicity for deadline, unqualified/no-funds and held-nomination switches is verified in tests/career-fix-1219.test.js; real UI witnesses no-seat refusal, natural blocked filing, legitimate registrations, save parity and natural outcomes.",
    "#368 artifact was not used. Entry is this worktree's exact index.html + src/*.js; hashes are in each raw run and summary.exactSource. Original docs/career-fix-1219 evidence is retained as historical provenance; this correction directory is a new exact-source rerun after the consequence fix."
  ]
};
fs.writeFileSync(path.join(DIR, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
const csv = ["case,state,party,seed,kind,status,q,registration,outcome_domain,off_after,save_pairs,save_exact,failures,pageErrors,consoleErrors,actions,browserMs",
  ...rows.map(r => [r.id, r.state, r.party, r.seed, r.kind, r.status, r.outcome ? r.outcome.q : r.target && r.target.q, r.registration ? (r.registration.accepted ? "accepted" : "natural-blocked") : "no-seat-control", r.outcome ? r.outcome.outcomeDomain : "", r.outcome ? r.outcome.offAfter : "", r.saveLoad.length, r.saveLoad.filter(s => s.sameText && s.sameFields && s.sameRegistration).length, r.failures.length, r.pageErrors.length, r.consoleErrors.length, r.actions, r.browserMs].join(","))].join("\n") + "\n";
fs.writeFileSync(path.join(DIR, "summary.csv"), csv);
console.log(JSON.stringify({ denominators: summary.denominators, panelSha256: summary.frozenPanel.sha256, srcTreeSha256: summary.exactSource.srcTreeSha256 }, null, 2));
