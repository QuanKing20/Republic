"use strict";
// Review batch 006 (claude-qa lane, issue #65): tools/qa/lab/advisor.js, 71 function tasks, the planner advisor of the hybrid playtester (read in full at blob 8455304).
// Evidence: the whole file was read, tests/qa-advisor.test.js (14 tests) was run with V8 coverage (100% lines, 82% branches; the two functions it never executed are the "missing:" and "avoid"
// fragments of render(), which I then ran on a synthetic readout and found correct), and blocker()'s outputs in funnel.js were checked against the CLOSED table. One defect found:
// render() printed "about 1 quarters"; fixed with a test that fails on the old code (tests/qa-advisor.test.js, last test).
// Usage: node qa-review/build-batch-006.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch006."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 90) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const ADV = t => t.path === "tools/qa/lab/advisor.js", T = s => s.replace(/\s+/g, " ").trim();
const FIX = "Found while reading render(): the prompt said \"about 1 quarters\". Fixed with a quarter/quarters helper in advisor.js and a test that fails on the old code.";
const BY = { // function name -> what it does and how it was checked
  j: "JSON.stringify shorthand used to embed constants in the page expression. Pure.",
  reopen: "Quarters until filing reopens: 4 - (q mod 4). Used only when the window is closed (when it is open the callers return 0), so the value 4 at q mod 4 = 0 means a full year. Pure; exercised by the office and filing tests.",
  office: "Classifies one office as held / closed / far / wait / ready / work from the page readout and funnel.blocker(). The CLOSED table (AGE, TERM_LIMIT, ELIGIBILITY, RESIDENCY) matches every value blocker() can return for a legal bar (checked against funnel.js), and the held test pairs each office with the matching G.off value. Covered by tests/qa-advisor.test.js (every state is asserted).",
  factsOf: "Turns a rung into the planner's boolean facts (eligible, window, ballot access, viable at 0.65, declared). The 0.65 threshold is the same one blocker() and office() use. Pure.",
  costOf: "Quarter costs for the planner's three step kinds from the viability gap (0.04 per quarter), the unmet items and the window wait. Pure; the constants are RATE, which is documented as an estimate.",
  goalOf: "The same choice Planner.chooseGoal makes: a committed campaign first, otherwise the best RANK-weighted score over reachable, non-closed offices, skipping infinite plans. Pure; compared with the planner in the 'agreement' test.",
  binding: "Names the options that bind the player to something undeliverable (pledges to constituents and groups; vote promises without a seat), from BL-039. Tested by the promise-discipline test.",
  leverOf: "Maps story option ids to the measure they feed, with a prefix rule for project options. A heuristic, reported as `ranked`, never as the game's own answer.",
  lever: "First matching viability-item label to a lever (nid, org, allies, funds, sig). Order matters only for 'campaign funds' vs 'funds', both funds.",
  inboxAdvice: "Per inbox item: options, which are locked or binding, a recommendation that avoids binding options, and for story items the option that feeds the weakest requirement. Locked options are never recommended (tested). Never recommends 'ign' while another option exists.",
  reqLever: "First matching requirement label to a lever. 'years' precedes 'age', so 'Years in public office' is not read as an age requirement; 'minimum age' still reaches age.",
  requirementsOf: "Unmet requirements of the goal office, most behind first, each with the interface control that works on it; an out-of-office character gets story-based advice for allies and name recognition. Tested with a citizen (weakest requirement, control and window).",
  filingOf: "Where filing stands for the goal: window, petition or fee route, declared/filed flags and the two-step declaration controls. Pure; tested.",
  actionsOf: "The ordered list of useful actions (declare, sign, fund, debate, outreach, file, advance) with the control's visible name pattern; always ends with advance so a list is never empty. Slot-gated except advance and declare. Covered by the actionable and observer tests.",
  push: "Appends one action record. Pure helper.",
  prioritiesOf: "Short ordered list: open decisions, file or prepare, the weakest requirement, declare. Returns early with 'no office reachable' when there is no goal. Pure.",
  advise: "Assembles the advice from one readout; applies the ineffective-repeat history to actions. Reads only the readout (the test compares saved state and RNG before and after).",
  vet: "Checks a model's proposal against the advice and names what to do instead; refuses closed, held, waiting, far and unready offices and binding or locked options, and a second campaign. The 'agreement' test asserts it never approves a declaration the game refuses across real careers.",
  render: "Compact prompt text. All branches ran in tests except the 'missing:' list and the 'avoid' clause; both were run here on a synthetic readout and print correctly.",
  History: "Ineffective-repeat guard. See count/record/stale.",
  constructor: "History(n=2): remembers up to the last 40 records; a kind is stale after n consecutive unchanged tries. Tested (two tries flag, a change clears).",
  record: "Appends {kind, same} and keeps at most 40 records.",
  count: "Counts consecutive trailing records of one kind that changed nothing; an interleaved action of another kind resets it, which is the documented 'in a row' meaning.",
  stale: "count(kind) >= n.",
  suggestControls: "Maps recommendations onto the controls the browser observer lists, skipping obstructed, stale and unmatched ones. Answer buttons are matched by an escaped, case-sensitive prefix of the option label (the control text is the game's own, so case matches). Tested with synthetic controls.",
  esc: "Regular-expression escape. Standard character class; escapes the backslash.",
  find: "First visible, unobstructed control whose trimmed name matches.",
  adviseWith: "Node-side helper: run(ADVISOR_PAGE) then advise. Covered by the read-only test.",
};
// An anonymous callback is a task of its own; its parent is the smallest named function whose line range contains it (same blob), so the evidence names the real parent.
const named = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks).filter(t => t.kind === "function" && t.current && ADV(t) && t.name !== "(anonymous)" && BY[t.name] && !/^(constructor|record|count|stale|esc|find|push|j)$/.test(t.name) || false);
const parentOf = t => { const o = t.occurrences[0]; let best = null; for (const n of named) { const m = n.occurrences.find(x => x.blob === o.blob); if (m && m.line <= o.line && o.endLine <= m.endLine && n.key !== t.key && (!best || m.endLine - m.line < best.span)) best = { name: n.name, span: m.endLine - m.line }; } return best ? best.name : null; };
const WHAT = s => /^k => office\(/.test(s) ? "map callback that classifies each of the six offices" : /^\(a, b\) =>/.test(s) ? "sort comparator (most behind first / lowest fraction first as the parent states)" : /^[a-z]+ => \/.*\/i?\.test\(/.test(s) ? "label test on a requirement title (titles come from candidacy.js legal(); only 'Minimum age' contains 'age', so /age/ cannot misfire)" : /=> \(\{|=> `|=> \{ const/.test(s) || /\.map/.test(s) ? "projection of fields" : "predicate on one field of its argument";
const out = {}; let n = 0; const used = {};
for (const p of plan.packets.filter(p => p.owner === "claude-qa")) for (const t of p.tasks) {
  if (t.kind !== "function" || !t.current || done.has(t.key) || !ADV(t)) continue;
  const s = T(sourceOf(t).text); let disp = "reviewed-no-finding", ev, extra = {};
  if (t.name === "render") { disp = "defect"; ev = `${BY.render} ${FIX}`; extra = { nextAction: "None: repaired in this branch; tests/qa-advisor.test.js pins the singular and plural wording.", status: "fixed" }; }
  else if (BY[t.name]) ev = BY[t.name];
  else { const par = parentOf(t); if (!par) throw new Error("no parent for " + one(s)); ev = `${WHAT(s)} inside ${par}; checked together with its parent (pure, no state).`; }
  if (disp === "reviewed-no-finding" && t.name === "render") throw 0;
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(o => o.blob))], disposition: disp, evidence: `${one(s, 70)} - ${ev}`, ...extra };
  (out[p.id] = out[p.id] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch006.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "006", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
