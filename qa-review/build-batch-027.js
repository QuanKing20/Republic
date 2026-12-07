"use strict";
// Review batch 027 (claude-qa lane, issue #65): tests/backlog.test.js (33 function tasks, one of them an earlier form of the BL-001 test) and tests/qa-advisor.test.js (37), each read in full.
// The question for every test: can it fail when the behaviour it names is broken? Two could not:
//   backlog.test.js    - BL-003 'the incumbent is retired into the pool, not deleted' asserted only that one player seat exists. Now it asserts the displaced incumbent still resolves, is 'retired' and is in the pool
//                        (mutation: retire() as a no-op fails the new test; the old assertion passed it).
//   qa-advisor.test.js - 'agreement with the game' ended in assert.ok(closedSeen > 0 || approved >= 0), a tautology, and in its three careers the advisor approved 0 and closed 0 offices, so the guarded
//                        assertions never ran. Replaced by tests that must produce evidence (approvals >= 3, closed >= 20). They found a real advisor defect: vet() approved a declaration after this
//                        year's filing deadline, which the game refuses (setRun). Fixed in tools/qa/lab/advisor.js (late()); the new tests fail on the old advisor.
// Open (low): BL-001 swallows exceptions from the strategy quarter (try/catch with no record).
// Correction to batch 006: it read vet() in full and recorded no finding; the missing filing-window check is recorded here.
// Usage: node qa-review/build-batch-027.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch027."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILES = ["tests/backlog.test.js", "tests/qa-advisor.test.js"], OK = "reviewed-no-finding";
// per key prefix: [disposition, severity, status, evidence, nextAction]
const R = {
 "0c11a4ed": [
  "reviewed-no-finding",
  0,
  0,
  "BL-003 scandal: a sponsor who resigns amid scandal still resolves through who(), left the chamber, has out.how 'retired', and every bill sponsor still resolves. Four assertions, each of which fails if the member were deleted."
 ],
 "cae92d65": [
  "improvement",
  "high",
  "fixed",
  "BL-003 'the incumbent is retired into the pool, not deleted': the title promised the displaced incumbent is kept, but the only assertion was /^1,/ on the count of player seats, so deleting the incumbent instead of retiring them passed (the unused variables old, nid, lost and j show the check was never finished). Now the test records who left the chamber and asserts exactly one left, still resolves through who(), has out.how 'retired' and is in the pool, and the chamber keeps its size 99. Mutation: retire() made a no-op fails it ('the displaced incumbent is still a person'); the old assertion passed the same mutation.",
  "None: repaired in this branch."
 ],
 "8963be2f": [
  "reviewed-no-finding",
  0,
  0,
  "BL-004 companion bills: asserts the Senate's own identical bill is 'dead' and the House bill stays in committee; both must hold, a missing set-aside fails it."
 ],
 "0649982a": [
  "reviewed-no-finding",
  0,
  0,
  "BL-009 memories have text: a weightless memory without text is dropped (length 1), the kept one has text, and after 12 ticks no NPC memory is empty. Fails if either rule breaks."
 ],
 "cb6c8b96": [
  "reviewed-no-finding",
  0,
  0,
  "BL-008 governors' election quarter vs terms served: more than 39 governors checked, all gq > 0 and tm null, again after 30 ticks."
 ],
 "e71e045e": [
  "reviewed-no-finding",
  0,
  0,
  "predicate of the BL-008 check (gq positive and tm null)."
 ],
 "194e8639": [
  "improvement",
  "low",
  "open",
  "BL-001 House seat on a lost election: loops over eight seeds until the player is out of the House, then asserts the delegation equals the apportionment and every member has a state; fails if no seed loses (assert on G.off). The quarter call is wrapped in try { } catch (e) { } with no record, so an exception thrown by the strategy is invisible and can leave the scenario half-played; the final asserts would still fail only if the state is wrong.",
  "Count the caught exceptions and assert there are none (or name the allowed one)."
 ],
 "9e2cc0fc": [
  "improvement",
  "low",
  "open",
  "earlier form of the BL-001 test (fixed seed 122, same swallowed quarter exceptions); the current file uses the seed search. See the decision for 194e8639.",
  "Covered by the 194e8639 follow-up."
 ],
 "e8535b78": [
  "reviewed-no-finding",
  0,
  0,
  "BL-003/005 long-retired people are shrunk, not deleted: still resolves, memories dropped, pz is 1, dossier still renders (<div)."
 ],
 "abfeb46a": [
  "reviewed-no-finding",
  0,
  0,
  "landslide share: asserts the exact caps 99.5 and 0.5 and that the vote fractions sum to one within 1e-9; fails on any drift."
 ],
 "bf7cdd07": [
  "reviewed-no-finding",
  0,
  0,
  "BL-022 special-election candidacy lapses: player seat count stays 1, run flag reset, one seat by id. The unused meSeats value is harmless."
 ],
 "881caefd": [
  "reviewed-no-finding",
  0,
  0,
  "BL-024 justices never candidates: eligible() false for four offices and hopefuls() excludes the justice; the 'no justice' branch is an assertion (err undefined), not a skip."
 ],
 "2ce49899": [
  "reviewed-no-finding",
  0,
  0,
  "BL-028 House district survives save and load: asserts the scenario seated the player (G.off 4), then equality of G.me.dst before and after loadText(saveText())."
 ],
 "508e71dd": [
  "reviewed-no-finding",
  0,
  0,
  "BL-029 building a story cast list does not change saved state: relationship values compared before and after; the memories use weight 3 so a decay or write would show."
 ],
 "89357007": [
  "reviewed-no-finding",
  0,
  0,
  "BL-028b seat record and delegation count survive load, and a second save is identical to the first."
 ],
 "4d6ed9f3": [
  "reviewed-no-finding",
  0,
  0,
  "local helper of a test in this file (reads state through the page; no assertion of its own)."
 ],
 "7db02062": [
  "reviewed-no-finding",
  0,
  0,
  "local helper of a test in this file (reads state through the page; no assertion of its own)."
 ],
 "b939d19f": [
  "reviewed-no-finding",
  0,
  0,
  "local helper of a test in this file (reads state through the page; no assertion of its own)."
 ],
 "0338b361": [
  "reviewed-no-finding",
  0,
  0,
  "local helper of a test in this file (reads state through the page; no assertion of its own)."
 ],
 "f7db8ddb": [
  "reviewed-no-finding",
  0,
  0,
  "BL-032 bills that lose their sponsor leave the live calendar: asserts the bill was live first (was), then not live, archived, and dead."
 ],
 "5e129676": [
  "reviewed-no-finding",
  0,
  0,
  "BL-031 a person who becomes President leaves their seat even when the winner is a copy: both the presidency and the absence of any seat are asserted."
 ],
 "f334c78f": [
  "reviewed-no-finding",
  0,
  0,
  "BL-025 pruning: inactive laws referenced by open or queued proceedings survive, then are pruned once the proceedings close; two explicit lists compared."
 ],
 "3049c947": [
  "reviewed-no-finding",
  0,
  0,
  "BL-025 an appeal can restore a struck provision: law, item and block counts compared as one object."
 ],
 "542d7b5a": [
  "reviewed-no-finding",
  0,
  0,
  "save round trip for four offices: seat record equal after load and a second save identical, per office."
 ],
 "2d4ab22b": [
  "reviewed-no-finding",
  0,
  0,
  "no two live bills in one chamber carry identical provisions over 45 quarters; the duplicate list must be empty and the message names the first three."
 ],
 "86db35b2": [
  "reviewed-no-finding",
  0,
  0,
  "BL-026 election prompts: states before, after eight quarters and after regaining office are all asserted with their resolution texts."
 ],
 "f78468d0": [
  "reviewed-no-finding",
  0,
  0,
  "determinism of a saved and loaded game over 12 quarters (no findings) and no undefined keys in a promoted record."
 ],
 "3245e5ff": [
  "reviewed-no-finding",
  0,
  0,
  "nobody is both President and governor; another state's governor is not eligible; both installed offices asserted."
 ],
 "3593804b": [
  "reviewed-no-finding",
  0,
  0,
  "BL-031b two NPC bills amended into the same text are merged: before, after and the reason text asserted."
 ],
 "a4dc2f98": [
  "reviewed-no-finding",
  0,
  0,
  "BL-031b the player's own bill is never merged: both bills stay in committee."
 ],
 "f5c08984": [
  "reviewed-no-finding",
  0,
  0,
  "BL-033 reintroducing a failed bill: prompt closed, filed once, never again, identical twin refused with its reason, amended text accepted; ten assertions."
 ],
 "fc5b1f25": [
  "reviewed-no-finding",
  0,
  0,
  "BL-033 with no room in the schedule the prompt stays open and nothing is filed."
 ],
 "0d12b7df": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "025a4088": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "0fab179e": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "e3c48af6": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "06416c8b": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "79ec87be": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "a849ed6d": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "f2b7f742": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "24c97caf": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "7f946b59": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "5d79d8e1": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "0bac0cb3": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "25ea80ba": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "b075975d": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "b2ad971c": [
  "reviewed-no-finding",
  0,
  0,
  "fixture builder or small selector used by the tests in this file; no assertion of its own."
 ],
 "03b7f85b": [
  "reviewed-no-finding",
  0,
  0,
  "the advisor reads the game without changing it: whole saved state and the random stream are compared before and after."
 ],
 "e15e9711": [
  "reviewed-no-finding",
  0,
  0,
  "a changed game changes the advice: the advice object and its rendering both differ after eight ticks."
 ],
 "050309f4": [
  "reviewed-no-finding",
  0,
  0,
  "office states: held, wait, work, closed, closed, far asserted as one object, the blockers AGE and TERM_LIMIT, the wait in quarters, and a legal open office is ready and vettable."
 ],
 "3f876575": [
  "reviewed-no-finding",
  0,
  0,
  "vet refuses every blocked office with the game's reason and an alternative; an unknown office and an already running campaign are refused."
 ],
 "4df466d2": [
  "reviewed-no-finding",
  0,
  0,
  "promise discipline: pledges and unkeepable vote promises are named and avoided, locked options are never recommended, a legislator may promise a vote; recommendations and vet results asserted."
 ],
 "e06fc31a": [
  "reviewed-no-finding",
  0,
  0,
  "ineffective repeats are flagged after two unchanged tries and cleared by a change; the render text names the skip."
 ],
 "3f836477": [
  "improvement",
  "high",
  "fixed",
  "'agreement with the game': the test ended with assert.ok(closedSeen > 0 || approved >= 0), which cannot fail, and over its three scripted careers (252 checks) the advisor approved 0 declarations and reported 0 offices closed, so neither guarded assertion ever ran: the claim 'the advisor never approves a declaration the game refuses' was untested. Measured: 48 of the 252 were allowed by the game and all 252 vetoed. Replaced by two tests that must produce evidence: guided citizen careers (3 x 40 quarters, 7 approvals measured, at least 3 required, none refused by the game) and a 22-year-old career (44 closed offices measured, at least 20 required, none allowed by the game). The first one found a real defect: vet() approved a declaration after this year's filing deadline (5 times in 3 careers) while setRun refuses it with 'The filing deadline for this year's election has passed'. Fixed in tools/qa/lab/advisor.js (late()), with a direct test of open window, closed window, a sitting member's own seat and a citizen. Both new tests and the vet test fail on the previous advisor.js.",
  "None: repaired in this branch. Note: batch 006 read vet() in full and did not notice that the filing window was not checked."
 ],
 "98ea0e38": [
  "reviewed-no-finding",
  0,
  0,
  "selector inside the replaced agreement test (office lookup by key)."
 ],
 "33b0879e": [
  "reviewed-no-finding",
  0,
  0,
  "render stays short enough for a vision prompt (under 1800 characters), names the quarter and 'Useful now'."
 ],
 "b0101a11": [
  "reviewed-no-finding",
  0,
  0,
  "a private citizen's requirements, filing window and story choices: unmet requirement fractions, lever mapping, filing steps, usable control matchers, open decisions first."
 ],
 "097c1d40": [
  "reviewed-no-finding",
  0,
  0,
  "predicate or matcher used inside the citizen test."
 ],
 "530e66e9": [
  "reviewed-no-finding",
  0,
  0,
  "predicate or matcher used inside the citizen test."
 ],
 "a0f50edc": [
  "reviewed-no-finding",
  0,
  0,
  "predicate or matcher used inside the citizen test."
 ],
 "d4fd2a2f": [
  "reviewed-no-finding",
  0,
  0,
  "predicate or matcher used inside the citizen test."
 ],
 "5dbf7be9": [
  "reviewed-no-finding",
  0,
  0,
  "predicate or matcher used inside the citizen test."
 ],
 "9ea4be96": [
  "reviewed-no-finding",
  0,
  0,
  "a viable but unfinished run may be declared with a warning and a long shot may not."
 ],
 "22d7812d": [
  "reviewed-no-finding",
  0,
  0,
  "following the recommendations is actionable: the guided citizen holds a seat by quarter 24 and the idle one does not; no vetoes and no exceptions."
 ],
 "a294e945": [
  "reviewed-no-finding",
  0,
  0,
  "stored reference careers are current: re-measures one career and compares the first-office quarter, and requires idle citizens never reach office."
 ],
 "8ce505b5": [
  "reviewed-no-finding",
  0,
  0,
  "predicate (non-null) in the reference-career check."
 ],
 "d562aa86": [
  "reviewed-no-finding",
  0,
  0,
  "scorecard separates autonomous decisions, assistance, outcome, coverage and visual defects; numbers asserted exactly."
 ],
 "23ee4537": [
  "reviewed-no-finding",
  0,
  0,
  "recommendations map onto observer controls, skipping covered and stale ones; the binding pledge is never suggested."
 ],
 "7cb2f809": [
  "reviewed-no-finding",
  0,
  0,
  "predicate in the suggestion check (controls that must never be suggested)."
 ]
};
const out = {}; let n = 0; const used = {}; const seen = new Set();
for (const p of plan.packets.filter(p => p.owner === "claude-qa")) for (const t of p.tasks) {
  if (t.kind !== "function" || !FILES.includes(t.path) || done.has(t.key)) continue;
  const rule = R[t.key.slice(0, 8)]; if (!rule) throw new Error("no decision for " + t.path + " " + t.name + " " + t.key.slice(0, 8));
  seen.add(t.key.slice(0, 8)); const [disposition, severity, status, ev, next] = rule, s = sourceOf(t), head = s ? one(s.text.trim()) : "(source unavailable)";
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition, evidence: `${head} - ${ev}` };
  if (disposition !== OK) { d.severity = severity; if (status === "fixed") d.status = "fixed"; d.nextAction = next; }
  (out[p.id] = out[p.id] || []).push(d); n++; used[disposition] = (used[disposition] || 0) + 1;
}
const missing = Object.keys(R).filter(k => !seen.has(k)); if (missing.length) throw new Error("decisions for tasks that are not in the plan: " + missing.join(","));
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch027.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "027", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
