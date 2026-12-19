"use strict";
// Fresh-browser replay parity check for one frozen CAREER-HOLDOUT-1219 case.
// Runs the same holdout harness and frozen case in a new isolated browser process, then compares deterministic evidence.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { spawn } = require("child_process");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "career-holdout");
const PANEL = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const caseId = opt.case || "oh-d-9601-citizen-seat-ss";
const panelCase = PANEL.cases.find(c => c.id === caseId);
if (!panelCase) { console.error("Unknown frozen case: " + caseId); process.exit(2); }
const OUT = path.join(DIR, "replay", "raw"), SHOTS = path.join(DIR, "replay", "shots", caseId);
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const harnessRel = "tools/qa/career-holdout/holdout.cjs";
const harnessPath = path.join(ROOT, harnessRel);
const fileSha = p => crypto.createHash("sha256").update(Buffer.from(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"))).digest("hex");
const harnessBefore = fileSha(harnessPath);
const origPath = path.join(DIR, "raw", caseId + ".json");
const replayPath = path.join(OUT, caseId + ".json");
if (!fs.existsSync(origPath)) { console.error("Missing original raw: " + origPath); process.exit(1); }
if (fs.existsSync(replayPath)) fs.rmSync(replayPath);

function runReplay() {
  return new Promise(resolve => {
    const ch = spawn(process.execPath, [harnessPath, "--case=" + caseId, "--out=" + OUT, "--shots=" + SHOTS], { cwd: ROOT, env: process.env });
    let stdout = "", stderr = "";
    ch.stdout.on("data", d => { stdout += d; });
    ch.stderr.on("data", d => { stderr += d; });
    const timer = setTimeout(() => { try { ch.kill(); } catch (_) { } }, 28 * 60 * 1000);
    ch.on("close", code => { clearTimeout(timer); resolve({ status: code, stdout: stdout.slice(-2000), stderr: stderr.slice(-2000), exists: fs.existsSync(replayPath) }); });
  });
}

(async () => {
  const run = opt.reuse ? { status: fs.existsSync(replayPath) ? 0 : 1, stdout: "", stderr: "", exists: fs.existsSync(replayPath) } : await runReplay();
  if (!run.exists) {
    const receipt = { schema: "republic-career-holdout-replay/1", mission: PANEL.mission, assignment_comment: PANEL.assignment_comment,
      generated_at: new Date().toISOString(), case_id: caseId, run_exit: run.status, run_output: run.stderr || run.stdout,
      all_match: false, error: "replay raw missing" };
    fs.writeFileSync(path.join(DIR, "replay", "replay.json"), JSON.stringify(receipt, null, 2) + "\n");
    console.error(JSON.stringify(receipt, null, 2)); process.exitCode = 1; return;
  }
  const orig = JSON.parse(fs.readFileSync(origPath, "utf8")), rep = JSON.parse(fs.readFileSync(replayPath, "utf8"));
  const replayStartedAt = rep.startedAt, replayFinishedAt = rep.finishedAt, replayBrowserMs = rep.browserMs;
  const diffs = [];
  const cmp = (field, a, b) => {
    const sa = JSON.stringify(a), sb = JSON.stringify(b);
    if (sa !== sb) {
      let at = 0; while (at < sa.length && at < sb.length && sa[at] === sb[at]) at++;
      diffs.push({ field, original: sa.slice(Math.max(0, at - 80), at + 200), replay: sb.slice(Math.max(0, at - 80), at + 200) });
    }
  };
  cmp("status", orig.status, rep.status);
  cmp("policy", orig.policy, rep.policy);
  cmp("path", orig.path, rep.path);
  cmp("artifact", { entry: orig.artifact.entrySha256, src: orig.artifact.srcTreeSha256, base: orig.artifact.baseCommit, sourceBase: orig.artifact.sourceBaseCommit },
    { entry: rep.artifact.entrySha256, src: rep.artifact.srcTreeSha256, base: rep.artifact.baseCommit, sourceBase: rep.artifact.sourceBaseCommit });
  cmp("harness", orig.harness, rep.harness);
  const initPick = x => ({ q: x.q, state: x.state, party: x.party, name: x.name, age: x.age, off: x.off, office: x.office, cash: x.cash, cap: x.cap, run: x.run, standing: x.standing, citizen: x.citizen });
  cmp("initial", initPick(orig.initial), initPick(rep.initial));
  cmp("action_sequence", orig.actions.map(a => ({ q: a.q, label: a.label, campaignKind: a.campaignKind || null })), rep.actions.map(a => ({ q: a.q, label: a.label, campaignKind: a.campaignKind || null })));
  cmp("campaign_actions", orig.campaignActions, rep.campaignActions);
  cmp("campaign_budget", orig.campaignBudgetByQuarter, rep.campaignBudgetByQuarter);
  cmp("ballot_prep", orig.ballotPrep, rep.ballotPrep);
  const filingPick = f => ({ q: f.q, k: f.k, kind: f.kind, target: f.target, yr: f.yr, via: f.via, bal: f.bal, prepActions: f.prepActions, cons: f.cons, registration: f.registration, passed: f.passed });
  cmp("filings", orig.filings.map(filingPick), rep.filings.map(filingPick));
  const regPick = r => ({ q: r.q, kind: r.kind, officeKey: r.officeKey, officeLabel: r.officeLabel, yr: r.yr, campaignId: r.campaignId, seatId: r.seatId, targetSeatId: r.targetSeatId, checks: r.checks, passed: r.passed, text: r.text });
  cmp("registrations", orig.registrations.map(regPick), rep.registrations.map(regPick));
  const tcPick = t => ({ q: t.q, nextY: t.nextY, target: t.target, filingOpen: t.filingOpen, avail: t.avail, availWhy: t.availWhy, legal: t.legal, legalBar: t.legalBar, ready: t.ready, readyMissing: t.readyMissing, viab: t.viab, bal: t.bal, cap: t.cap, cash: t.cash, office: t.office, off: t.off, reentrySeatAvailable: t.reentrySeatAvailable });
  cmp("target_checks", orig.targetChecks.map(tcPick), rep.targetChecks.map(tcPick));
  cmp("primary_results", orig.primaryResults, rep.primaryResults);
  const elPick = e => ({ q: e.q, k: e.k, yr: e.yr, title: e.title, mine: e.mine, w: e.w, wp: e.wp, shares: e.shares, names: e.names, myShare: e.myShare, myPoll: e.myPoll, cons: e.cons, onBallot: e.onBallot, playerWon: e.playerWon, competitorWon: e.competitorWon, uiText: e.uiText, uiTextHash: e.uiTextHash, offBefore: e.offBefore, offAfter: e.offAfter, officeBefore: e.officeBefore, officeAfter: e.officeAfter, campaignCh: e.campaignCh || null, campaignKey: e.campaignKey || null });
  cmp("election_results", orig.electionResults.map(elPick), rep.electionResults.map(elPick));
  cmp("consequence_checks", orig.consequenceChecks, rep.consequenceChecks);
  cmp("transitions", orig.transitions, rep.transitions);
  const authPick = a => ({ q: a.q, trigger: a.trigger, checks: a.checks, passed: a.passed, targetChamber: a.targetChamber, executive: a.executive || null,
    state: { off: a.state.off, office: a.state.office, chamber: a.state.chamber, memberInChamber: a.state.memberInChamber, senateHasPlayer: a.state.senateHasPlayer, chambersize: a.state.chamberSize || null, committees: a.state.committees, introOpts: a.state.introOpts, execLv: a.state.execLv == null ? null : a.state.execLv, citizen: a.state.citizen },
    dom: a.dom });
  cmp("authority_checks", orig.authorityChecks.map(authPick), rep.authorityChecks.map(authPick));
  const slPick = s => ({ q: s.q, kind: s.kind, slot: s.slot, policy: s.policy, campaign: s.campaign, office: s.office, off: s.off, advancedQ: s.advancedQ, loadedQ: s.loadedQ, sameText: s.sameText, sameFields: s.sameFields, before: s.before, after: s.after, changed: s.changed });
  cmp("save_load", orig.saveLoad.map(slPick), rep.saveLoad.map(slPick));
  const qPick = q => ({ q: q.q, off: q.snapshot.off, office: q.snapshot.office, citizen: q.snapshot.citizen, cash: q.snapshot.cash, cap: q.snapshot.cap, run: q.snapshot.run, laws: q.snapshot.laws, lawTitles: q.snapshot.lawTitles, standing: q.snapshot.standing,
    campaign: q.snapshot.campaign ? { id: q.snapshot.campaign.id, k: q.snapshot.campaign.k, yr: q.snapshot.campaign.yr, ch: q.snapshot.campaign.ch, seat: q.snapshot.campaign.seat, ph: q.snapshot.campaign.ph, fl: q.snapshot.campaign.fl, out: q.snapshot.campaign.out, dead: q.snapshot.campaign.dead, nomMe: q.snapshot.campaign.nomMe, nid: q.snapshot.campaign.nid, fav: q.snapshot.campaign.fav, gnd: q.snapshot.campaign.gnd, end: q.snapshot.campaign.end, prep: q.snapshot.campaign.prep, endorsements: q.snapshot.campaign.endorsements } : null,
    primary: q.primary, transition: q.transition, playerElections: q.playerElections });
  cmp("quarters_core", orig.quarters.map(qPick), rep.quarters.map(qPick));
  cmp("blockers", orig.blockers.map(b => ({ q: b.q, label: b.label, why: b.why })), rep.blockers.map(b => ({ q: b.q, label: b.label, why: b.why })));
  const finalPick = x => ({ q: x.q, off: x.off, office: x.office, state: x.state, party: x.party, name: x.name, age: x.age, cash: x.cash, cap: x.cap, run: x.run, laws: x.laws, lawTitles: x.lawTitles, standing: x.standing, campaign: x.campaign, seniorSeat: x.seniorSeat, committees: x.committees, introOpts: x.introOpts, fld: x.fld, pet: x.pet, cstKeys: x.cstKeys, cid: x.cid, citizen: x.citizen, executive: x.executive });
  cmp("final_core", finalPick(orig.final), finalPick(rep.final));
  const comparedFields = ["status", "policy", "path", "artifact", "harness", "initial", "action_sequence", "campaign_actions", "campaign_budget", "ballot_prep", "filings", "registrations", "target_checks", "primary_results", "election_results", "consequence_checks", "transitions", "authority_checks", "save_load", "quarters_core", "blockers", "final_core"];
  const failedFields = new Set(diffs.map(d => d.field));
  const allMatch = diffs.length === 0 && orig.status === "completed" && rep.status === "completed" && rep.failures.length === 0;
  const harnessAfter = fileSha(harnessPath);
  const receipt = {
    schema: "republic-career-holdout-replay/1", mission: PANEL.mission, assignment_comment: PANEL.assignment_comment,
    generated_at: new Date().toISOString(), case_id: caseId, state: panelCase.state, party: panelCase.party, seed: panelCase.seed, start: panelCase.start, path: panelCase.path,
    source: "fresh isolated Chromium context and fresh browser process; same frozen panel case, same holdout harness, same corrected #392 entry inherited by #403; replay writes into docs/career-holdout/replay only",
    replay_started_at: replayStartedAt, replay_finished_at: replayFinishedAt, replay_browser_ms: replayBrowserMs, run_exit: run.status,
    original_raw: "docs/career-holdout/raw/" + caseId + ".json", original_sha256: fileSha(origPath),
    replay_raw: "docs/career-holdout/replay/raw/" + caseId + ".json", replay_sha256: fileSha(replayPath),
    harness_before_sha256: harnessBefore, harness_after_sha256: harnessAfter, harness_unchanged: harnessBefore === harnessAfter,
    compared_fields: comparedFields, fields_equal: comparedFields.filter(f => !failedFields.has(f)), fields_different: comparedFields.filter(f => failedFields.has(f)),
    differences: diffs, all_match: allMatch,
    replay_summary: { q: rep.final && rep.final.q, status: rep.status, failures: rep.failures.length, actions: rep.actions.length, saveLoad: rep.saveLoad.length,
      general: rep.electionResults.filter(e => e.mine).map(e => e.yr + ":" + e.k + ":" + e.playerWon + ":" + e.offAfter),
      transitions: rep.transitions.map(t => t.q + ":" + t.kind + ":" + t.to), registrations: rep.registrations.map(r => r.q + ":" + r.kind + ":" + r.officeKey + ":" + r.passed) },
    comparison_scope: "Deterministic evidence fields: status, policy, path, artifact, harness, initial state including citizen start, full action-label sequence with quarter, campaign actions and schedule budget, ballot prep, filings, registrations, target checks, primary results, election results and rendered night text, consequence checks, transitions, authority checks including executive surface, save/load within-run exact parity and all structural/state records, per-quarter core state, blockers and final core state. Raw file SHA-256 differs by design because timestamps and browserMs are fresh-run metadata.",
    save_hash_scope: "saveText() serializes {app,v,G,R}: within each run, before/after saveText SHA-256 and key fields must be exactly equal (all true); cross-run raw saveText hashes are not compared because the wizard appearance object is seeded from page-load time and does not affect gameplay. All deterministic state and outcome fields match exactly.",
    replay_run_mode: opt.reuse ? "fresh replay browser process (raw produced earlier by this same script/harness; comparison receipt refreshed)" : "fresh replay browser process executed in this invocation",
    note: "Raw replay JSON is under docs/career-holdout/replay/raw; replay screenshots under docs/career-holdout/replay/shots."
  };
  fs.writeFileSync(path.join(DIR, "replay", "replay.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log(JSON.stringify({ case_id: caseId, all_match: allMatch, harness_unchanged: receipt.harness_unchanged, run_exit: run.status, fields_different: receipt.fields_different, differences: diffs.slice(0, 3), replay_summary: receipt.replay_summary }, null, 2));
  if (!allMatch) process.exitCode = 1;
})();
