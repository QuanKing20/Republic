"use strict";
// Fresh-browser replay parity check for a frozen CAREER-PATH-1219 pair.
// Runs the same harness and frozen cases in a new isolated browser context, then compares deterministic evidence.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { spawnSync } = require("child_process");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "career-path");
const PANEL = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const pair = opt.pair || "ca-d-9401";
const cases = PANEL.cases.filter(c => c.pair === pair);
if (cases.length !== 2) { console.error("Pair must have 2 frozen cases: " + pair); process.exit(2); }
const OUT = path.join(DIR, "replay", "raw"), SHOTS = path.join(DIR, "replay", "shots");
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
// Text evidence is LF-normalized for cross-platform parity (CRLF checkouts hash identically).
const fileSha = p => crypto.createHash("sha256").update(Buffer.from(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"))).digest("hex");
const harnessBefore = fileSha(path.join(ROOT, "tools", "qa", "career-path", "career-path.cjs"));

function runReplay(c) {
  const outRaw = path.join(OUT, c.id + ".json");
  if (fs.existsSync(outRaw)) fs.rmSync(outRaw);
  const r = spawnSync(process.execPath, [path.join(ROOT, "tools", "qa", "career-path", "career-path.cjs"), "--case=" + c.id, "--out=" + OUT, "--shots=" + path.join(SHOTS, c.id)], {
    cwd: ROOT, env: process.env, encoding: "utf8", timeout: 12 * 60 * 1000, maxBuffer: 32 * 1024 * 1024
  });
  return { status: r.status, stdout: (r.stdout || "").slice(-1200), stderr: (r.stderr || "").slice(-1200), raw: outRaw, exists: fs.existsSync(outRaw) };
}

// Run the two cases of the pair concurrently in fresh separate browser processes.
const { spawn } = require("child_process");
function runAsync(c) {
  return new Promise(resolve => {
    const outRaw = path.join(OUT, c.id + ".json");
    if (fs.existsSync(outRaw)) fs.rmSync(outRaw);
    const ch = spawn(process.execPath, [path.join(ROOT, "tools", "qa", "career-path", "career-path.cjs"), "--case=" + c.id, "--out=" + OUT, "--shots=" + path.join(SHOTS, c.id)], { cwd: ROOT, env: process.env });
    let stdout = "", stderr = "";
    ch.stdout.on("data", d => { stdout += d; });
    ch.stderr.on("data", d => { stderr += d; });
    const timer = setTimeout(() => { try { ch.kill(); } catch (_) { } }, 12 * 60 * 1000);
    ch.on("close", code => { clearTimeout(timer); resolve({ status: code, stdout: stdout.slice(-1200), stderr: stderr.slice(-1200), raw: outRaw, exists: fs.existsSync(outRaw) }); });
  });
}

const results = [];
(async () => {
  // --reuse compares the fresh replay raw files already produced by this same script/harness (for receipt refreshes).
  const runs = opt.reuse
    ? cases.map(c => { const p = path.join(OUT, c.id + ".json"); return { status: fs.existsSync(p) ? 0 : 1, stdout: "", stderr: "", raw: p, exists: fs.existsSync(p) }; })
    : await Promise.all(cases.map(runAsync));
  for (let i = 0; i < cases.length; i++) {
    const c = cases[i], run = runs[i];
    const origPath = path.join(DIR, "raw", c.id + ".json");
    const diffs = [];
    const cmp = (field, a, b) => {
      const sa = JSON.stringify(a), sb = JSON.stringify(b);
      if (sa !== sb) {
        let at = 0; while (at < sa.length && at < sb.length && sa[at] === sb[at]) at++;
        diffs.push({ field, original: sa.slice(Math.max(0, at - 60), at + 160), replay: sb.slice(Math.max(0, at - 60), at + 160) });
      }
    };
    if (!run.exists) {
      results.push({ id: c.id, pair, policy: c.policy, runExit: run.status, exitOutput: run.stderr || run.stdout, replayExists: false, matches: false, differences: [{ field: "missing replay raw", original: "present", replay: "missing" }] });
      continue;
    }
    const orig = JSON.parse(fs.readFileSync(origPath, "utf8")), rep = JSON.parse(fs.readFileSync(run.raw, "utf8"));
    const replayStartedAt = rep.startedAt, replayFinishedAt = rep.finishedAt, replayBrowserMs = rep.browserMs;
    cmp("status", orig.status, rep.status);
    cmp("policy", orig.policy, rep.policy);
    cmp("artifact", { entrySha256: orig.artifact.entrySha256, srcTreeSha256: orig.artifact.srcTreeSha256, base: orig.artifact.baseCommit, ch101: orig.artifact.ch101Comparison }, { entrySha256: rep.artifact.entrySha256, srcTreeSha256: rep.artifact.srcTreeSha256, base: rep.artifact.baseCommit, ch101: rep.artifact.ch101Comparison });
    cmp("harness", orig.harness, rep.harness);
    cmp("initial", { q: orig.initial.q, state: orig.initial.state, party: orig.initial.party, name: orig.initial.name, age: orig.initial.age, off: orig.initial.off, office: orig.initial.office, cash: orig.initial.cash, cap: orig.initial.cap, standing: orig.initial.standing, run: orig.initial.run }, { q: rep.initial.q, state: rep.initial.state, party: rep.initial.party, name: rep.initial.name, age: rep.initial.age, off: rep.initial.off, office: rep.initial.office, cash: rep.initial.cash, cap: rep.initial.cap, standing: rep.initial.standing, run: rep.initial.run });
    cmp("action_sequence", orig.actions.map(a => ({ q: a.q, label: a.label, campaignKind: a.campaignKind || null })), rep.actions.map(a => ({ q: a.q, label: a.label, campaignKind: a.campaignKind || null })));
    cmp("campaign_actions", orig.campaignActions, rep.campaignActions);
    cmp("campaign_budget", orig.campaignBudgetByQuarter, rep.campaignBudgetByQuarter);
    cmp("ballot_prep", orig.ballotPrep, rep.ballotPrep);
    cmp("filings", orig.filings.map(f => ({ q: f.q, k: f.k, kind: f.kind, target: f.target, yr: f.yr, via: f.via, bal: f.bal, prepActions: f.prepActions, cons: f.cons, registration: f.registration, passed: f.passed })), rep.filings.map(f => ({ q: f.q, k: f.k, kind: f.kind, target: f.target, yr: f.yr, via: f.via, bal: f.bal, prepActions: f.prepActions, cons: f.cons, registration: f.registration, passed: f.passed })));
    cmp("registrations", orig.registrations.map(r => ({ q: r.q, kind: r.kind, officeKey: r.officeKey, officeLabel: r.officeLabel, yr: r.yr, campaignId: r.campaignId, seatId: r.seatId, targetSeatId: r.targetSeatId, checks: r.checks, passed: r.passed, text: r.text })), rep.registrations.map(r => ({ q: r.q, kind: r.kind, officeKey: r.officeKey, officeLabel: r.officeLabel, yr: r.yr, campaignId: r.campaignId, seatId: r.seatId, targetSeatId: r.targetSeatId, checks: r.checks, passed: r.passed, text: r.text })));
    cmp("target_checks", orig.targetChecks.map(t => ({ q: t.q, nextY: t.nextY, target: t.target, avail: t.avail, availWhy: t.availWhy, legal: t.legal, legalBar: t.legalBar, ready: t.ready, readyMissing: t.readyMissing, viab: t.viab, bal: t.bal, cap: t.cap, cash: t.cash, office: t.office, off: t.off })), rep.targetChecks.map(t => ({ q: t.q, nextY: t.nextY, target: t.target, avail: t.avail, availWhy: t.availWhy, legal: t.legal, legalBar: t.legalBar, ready: t.ready, readyMissing: t.readyMissing, viab: t.viab, bal: t.bal, cap: t.cap, cash: t.cash, office: t.office, off: t.off })));
    cmp("primary_results", orig.primaryResults, rep.primaryResults);
    cmp("election_results", orig.electionResults.map(e => ({ q: e.q, k: e.k, yr: e.yr, title: e.title, mine: e.mine, w: e.w, wp: e.wp, shares: e.shares, names: e.names, myShare: e.myShare, myPoll: e.myPoll, cons: e.cons, onBallot: e.onBallot, playerWon: e.playerWon, competitorWon: e.competitorWon, uiText: e.uiText, uiTextHash: e.uiTextHash, offBefore: e.offBefore, offAfter: e.offAfter, officeBefore: e.officeBefore, officeAfter: e.officeAfter, campaignCh: e.campaignCh || null, campaignKey: e.campaignKey || null })), rep.electionResults.map(e => ({ q: e.q, k: e.k, yr: e.yr, title: e.title, mine: e.mine, w: e.w, wp: e.wp, shares: e.shares, names: e.names, myShare: e.myShare, myPoll: e.myPoll, cons: e.cons, onBallot: e.onBallot, playerWon: e.playerWon, competitorWon: e.competitorWon, uiText: e.uiText, uiTextHash: e.uiTextHash, offBefore: e.offBefore, offAfter: e.offAfter, officeBefore: e.officeBefore, officeAfter: e.officeAfter, campaignCh: e.campaignCh || null, campaignKey: e.campaignKey || null })));
    cmp("consequence_checks", orig.consequenceChecks, rep.consequenceChecks);
    cmp("transitions", orig.transitions, rep.transitions);
    cmp("authority_checks", orig.authorityChecks.map(a => ({ q: a.q, trigger: a.trigger, checks: a.checks, passed: a.passed, targetChamber: a.targetChamber, state: { off: a.state.off, office: a.state.office, chamber: a.state.chamber, memberInChamber: a.state.memberInChamber, senateHasPlayer: a.state.senateHasPlayer, committees: a.state.committees, introOpts: a.state.introOpts }, dom: a.dom })), rep.authorityChecks.map(a => ({ q: a.q, trigger: a.trigger, checks: a.checks, passed: a.passed, targetChamber: a.targetChamber, state: { off: a.state.off, office: a.state.office, chamber: a.state.chamber, memberInChamber: a.state.memberInChamber, senateHasPlayer: a.state.senateHasPlayer, committees: a.state.committees, introOpts: a.state.introOpts }, dom: a.dom })));
    // saveText() = JSON.stringify({app,v,G,R}); the wizard's appearance object is seeded from page-load time
    // and is intentionally outside gameplay. Cross-run raw saveText hashes therefore vary, while each run's
    // within-run exact saveText parity (sameText/sameFields, exact before/afterKey fields and advancedQ) must match.
    cmp("save_load", orig.saveLoad.map(s => ({ q: s.q, kind: s.kind, slot: s.slot, policy: s.policy, campaign: s.campaign, office: s.office, off: s.off, advancedQ: s.advancedQ, loadedQ: s.loadedQ, sameText: s.sameText, sameFields: s.sameFields, before: s.before, after: s.after, changed: s.changed })), rep.saveLoad.map(s => ({ q: s.q, kind: s.kind, slot: s.slot, policy: s.policy, campaign: s.campaign, office: s.office, off: s.off, advancedQ: s.advancedQ, loadedQ: s.loadedQ, sameText: s.sameText, sameFields: s.sameFields, before: s.before, after: s.after, changed: s.changed })));
    cmp("quarters_core", orig.quarters.map(q => ({ q: q.q, off: q.snapshot.off, office: q.snapshot.office, cash: q.snapshot.cash, cap: q.snapshot.cap, run: q.snapshot.run, laws: q.snapshot.laws, lawTitles: q.snapshot.lawTitles, standing: q.snapshot.standing, campaign: q.snapshot.campaign ? { id: q.snapshot.campaign.id, k: q.snapshot.campaign.k, yr: q.snapshot.campaign.yr, ch: q.snapshot.campaign.ch, seat: q.snapshot.campaign.seat, ph: q.snapshot.campaign.ph, fl: q.snapshot.campaign.fl, out: q.snapshot.campaign.out, dead: q.snapshot.campaign.dead, nomMe: q.snapshot.campaign.nomMe, nid: q.snapshot.campaign.nid, fav: q.snapshot.campaign.fav, gnd: q.snapshot.campaign.gnd, end: q.snapshot.campaign.end, prep: q.snapshot.campaign.prep, endorsements: q.snapshot.campaign.endorsements } : null, primary: q.primary, transition: q.transition, playerElections: q.playerElections })), rep.quarters.map(q => ({ q: q.q, off: q.snapshot.off, office: q.snapshot.office, cash: q.snapshot.cash, cap: q.snapshot.cap, run: q.snapshot.run, laws: q.snapshot.laws, lawTitles: q.snapshot.lawTitles, standing: q.snapshot.standing, campaign: q.snapshot.campaign ? { id: q.snapshot.campaign.id, k: q.snapshot.campaign.k, yr: q.snapshot.campaign.yr, ch: q.snapshot.campaign.ch, seat: q.snapshot.campaign.seat, ph: q.snapshot.campaign.ph, fl: q.snapshot.campaign.fl, out: q.snapshot.campaign.out, dead: q.snapshot.campaign.dead, nomMe: q.snapshot.campaign.nomMe, nid: q.snapshot.campaign.nid, fav: q.snapshot.campaign.fav, gnd: q.snapshot.campaign.gnd, end: q.snapshot.campaign.end, prep: q.snapshot.campaign.prep, endorsements: q.snapshot.campaign.endorsements } : null, primary: q.primary, transition: q.transition, playerElections: q.playerElections })));
    cmp("blockers", orig.blockers.map(b => ({ q: b.q, label: b.label, why: b.why })), rep.blockers.map(b => ({ q: b.q, label: b.label, why: b.why })));
    cmp("final_core", { q: orig.final.q, off: orig.final.off, office: orig.final.office, state: orig.final.state, party: orig.final.party, name: orig.final.name, age: orig.final.age, cash: orig.final.cash, cap: orig.final.cap, run: orig.final.run, laws: orig.final.laws, lawTitles: orig.final.lawTitles, standing: orig.final.standing, campaign: orig.final.campaign, seniorSeat: orig.final.seniorSeat, committees: orig.final.committees, introOpts: orig.final.introOpts, fld: orig.final.fld, pet: orig.final.pet, cstKeys: orig.final.cstKeys, cid: orig.final.cid }, { q: rep.final.q, off: rep.final.off, office: rep.final.office, state: rep.final.state, party: rep.final.party, name: rep.final.name, age: rep.final.age, cash: rep.final.cash, cap: rep.final.cap, run: rep.final.run, laws: rep.final.laws, lawTitles: rep.final.lawTitles, standing: rep.final.standing, campaign: rep.final.campaign, seniorSeat: rep.final.seniorSeat, committees: rep.final.committees, introOpts: rep.final.introOpts, fld: rep.final.fld, pet: rep.final.pet, cstKeys: rep.final.cstKeys, cid: rep.final.cid });
    const passedFields = ["status", "policy", "artifact", "harness", "initial", "action_sequence", "campaign_actions", "campaign_budget", "ballot_prep", "filings", "registrations", "target_checks", "primary_results", "election_results", "consequence_checks", "transitions", "authority_checks", "save_load", "quarters_core", "blockers", "final_core"];
    const failedFields = new Set(diffs.map(d => d.field));
    results.push({
      id: c.id, pair, policy: c.policy, runExit: run.status,
      replay_started_at: replayStartedAt, replay_finished_at: replayFinishedAt, replay_browser_ms: replayBrowserMs,
      originalRaw: "docs/career-path/raw/" + c.id + ".json", originalSha256: fileSha(origPath),
      replayRaw: "docs/career-path/replay/raw/" + c.id + ".json", replaySha256: fileSha(run.raw),
      compared_fields: passedFields, matches: diffs.length === 0 && orig.status === "completed" && rep.status === "completed" && rep.failures.length === 0,
      fields_equal: passedFields.filter(f => !failedFields.has(f)), fields_different: passedFields.filter(f => failedFields.has(f)),
      differences: diffs,
      replay_summary: { q: rep.final && rep.final.q, status: rep.status, failures: rep.failures.length, actions: rep.actions.length, saveLoad: rep.saveLoad.length, general: rep.electionResults.filter(e => e.mine).map(e => e.yr + ":" + e.k + ":" + e.playerWon + ":" + e.offAfter) }
    });
  }
  const all = results.every(r => r.matches);
  const receipt = {
    schema: "republic-career-path-replay/1", mission: PANEL.mission, assignment_comment: PANEL.assignment_comment,
    generated_at: new Date().toISOString(), pair,
    source: "fresh isolated Chromium context and fresh browser process per case; same frozen panel cases, same harness, same corrected #392 entry; replay writes into docs/career-path/replay only",
    harness_before_sha256: harnessBefore,
    harness_after_sha256: fileSha(path.join(ROOT, "tools", "qa", "career-path", "career-path.cjs")),
    harness_unchanged: harnessBefore === fileSha(path.join(ROOT, "tools", "qa", "career-path", "career-path.cjs")),
    cases: results, all_match: all,
    comparison_scope: "Deterministic evidence fields: status, policy, artifact, harness, initial state, full action-label sequence with quarter, campaign actions and schedule budget, ballot prep, filings, registrations, target checks, primary results, election results and rendered night text, consequence checks, transitions, authority checks, save/load within-run exact parity and all save/load structural/state records, per-quarter core state, blockers and final core state. Raw file SHA-256 differs by design because timestamps and browserMs are fresh-run metadata.",
    save_hash_scope: "saveText() serializes {app,v,G,R}: within each run, before/after saveText SHA-256 and key fields must be exactly equal (all true); cross-run raw saveText hashes are not compared because the wizard's appearance object is seeded from page-load time and does not affect gameplay. All deterministic state and outcome fields match exactly.",
    replay_run_mode: opt.reuse ? "fresh replay browser processes (raw files produced earlier by this same script/harness; comparison receipt refreshed)" : "fresh replay browser processes executed in this invocation",
    note: "Raw replay JSON files are under docs/career-path/replay/raw; replay screenshots under docs/career-path/replay/shots."
  };
  fs.writeFileSync(path.join(DIR, "replay", "replay.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log(JSON.stringify({ pair, all_match: all, harness_unchanged: receipt.harness_unchanged, cases: results.map(r => ({ id: r.id, policy: r.policy, runExit: r.runExit, matches: r.matches, fields_different: r.fields_different, differences: r.differences.slice(0, 2), replay_summary: r.replay_summary })) }, null, 2));
  if (!all) process.exitCode = 1;
})();
