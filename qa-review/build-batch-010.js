"use strict";
// Review batch 010 (claude-qa lane, issue #65): tools/qa/lab/planner.js, 43 function tasks (the adaptive career planner: observation, utility, goal search, what-if trials, tactics, decisions).
// Read in full at the alpha head (first blob); the task text is identical in the other ledger blobs. The planner touches the game only through the interface functions a player uses (the
// determinism test in tests/qa-lab.test.js drives six real quarters through quarter/decide/spend/invest and compares two saves).
// Finding: windowWait (the wait for a filing window) had no test, and parses the game's sentence; a sentence without a year (U.S. Senate: "Neither of your state's Senate seats is up this cycle.")
// falls back to a flat 8 quarters. Tests now pin every branch; the exact calendar function remains the better source (open improvement).
// Usage: node qa-review/build-batch-010.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch010."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/lab/planner.js";
const BY = {
  j: "JSON.stringify shorthand for values put into page-side source.",
  OBS: "one page-side read of everything the agent plans with: quarter, office, slots, money, year and next election year, filing window, approval, favorability, name recognition, enacted laws, the open campaign, own live bills and, for each candidate rung, availability, legality, eligibility, viability and the readiness checklist; every read that can throw is wrapped so a missing function reads as empty, not as a crash. Read-only.",
  UTIL: "the utility of a state, used only to compare what-if futures: office rank, viability of the goal, own live bills by stage, favorability, name recognition, log of campaign funds, enacted laws, approval and the poll lead. No randomness; a throwing read contributes nothing.",
  windowWait: "quarters until a filing window opens: 0 when open and filing is open, 1 when open but not filing, else the latest year named in the game's sentence that is not in the past, in quarters; a sentence with no such year (U.S. Senate) falls back to 8. TESTED this batch (tests/qa-lab.test.js). OPEN IMPROVEMENT: read the calendar functions instead of the prose, so the Senate wait is exact.",
  plan: "GOAP: breadth-first by cheapest cost over the facts elig, window, ballot, viable, declared with five actions (build, gather, wait, declare, campaign); cycle-safe through a best-cost map; returns the ordered steps and the quarter cost, or an infinite cost when no plan exists. Pure; two tests assert its plans.",
  constructor: "creates the planner for one bot with default learning rates, rollouts on and fresh metrics (goals, steps, trials, decisions, replans, quarters).",
  obs: "page-side observation through the bot (so a failure is logged); empty object when it returns nothing.",
  trial: "what-if: runs the action, plays one quarter, reads the utility, then ALWAYS restores the snapshot and the bot's counters (finally); an exception anywhere scores -1e9, so a failing option is never preferred. The restore is verified by F.selfTest in quarter().",
  chooseGoal: "chooses the next office: keeps a campaign already running; skips rungs blocked by age, term limit, eligibility or residency (effort cannot fix them); scores value over (plan quarters + 3) with a small bonus for the current goal, so switching needs a clearly better target.",
  facts: "turns one rung's observed state into the planner's facts; `declared` follows the real campaign (tested), and re-election for the seat already held is not a declaration.",
  cost: "quarter costs of the plan actions from the rung's gap: build from viability shortfall over the learned rate, gather from the number of unmet items, wait from windowWait.",
  candidates: "the actions a player could take this quarter: fund, outreach, campaign activities (ad, field, debate prep), negotiate, file a bill (federal text in Congress; fewer than three live bills), and gather toward the goal. All real interface calls.",
  spend: "each round: trial every candidate against a do-nothing baseline, do the best if it beats the baseline by more than 0.02, stop when nothing helps, when an action cost no slot (no looping on it), or after two rounds. Snapshots are always dropped (finally).",
  invest: "long-horizon preparation: when the goal's checklist lacks laws, colleagues or leaders, one slot a quarter goes to talking with colleagues about live bills, the action a player takes; nothing is edited.",
  decide: "answers open inbox and story questions by the same trial; promise discipline removes options that promise what the player cannot deliver (a pledge to constituents or groups; a vote when they hold no vote) unless nothing else is open; locked options are never chosen; at most five inbox items and three story rounds per quarter.",
  binding: "predicate: the option is a promise the player may not be able to keep.",
  quarter: "one planned quarter: self-test of the rewind once (rollouts are switched off and an exception recorded when it is not exact), observe, choose a goal and count replans, decide, declare when the rung is open, ready and viable, otherwise gather, then spend the slots.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(); let disp = "reviewed-no-finding", extra = {}, ev;
  if (BY[t.name]) ev = BY[t.name];
  else if (/^x => \+x\[1\]$/.test(s)) ev = "year text to number, inside windowWait.";
  else if (/^y => y >= o\.yr$/.test(s)) ev = "drops years in the past, inside windowWait (tested).";
  else if (/^s => \[\.\.\.s\]\.sort\(\)\.join/.test(s)) ev = "canonical key of a fact set, inside plan().";
  else if (/^k => facts\[k\]$/.test(s)) ev = "keeps the facts that hold, inside plan().";
  else if (/^\(a, b\) => a\.g - b\.g$/.test(s)) ev = "cheapest-first ordering of the open plans, inside plan() (a stable sort, so ties keep their order and the plan is deterministic).";
  else if (/^p => x\.s\.has\(p\)$/.test(s)) ev = "an action applies when all its preconditions hold, inside plan().";
  else if (/^i => \/age\|resident\|citizen/.test(s)) ev = "an unmet item that is about age, residency or citizenship cannot be fixed by effort, inside facts().";
  else if (/^i => \/signature\|fee/.test(s)) ev = "an unmet item that is about signatures or the fee blocks ballot access, inside facts().";
  else if (/^i => !i\.ok$/.test(s)) ev = "the unmet checklist items, inside facts() and cost().";
  else if (/^\(\) => b\.act\(|^\(\) => b\.negotiate\(1\)$|^\(\) => b\.prepare\(goal\)$/.test(s)) ev = "the action of one candidate: a real interface call through the bot, inside candidates().";
  else if (/^\(\) => \{ const \[t, x\] = BILLS/.test(s)) ev = "files the next bill of the shared list (federal text and a [Federal] title in Congress), inside candidates(); the list index is deterministic (filed count plus seed).";
  else if (/^c => c\.n !== "gather" \|\| goal$/.test(s)) ev = "drops the gather candidate when there is no goal, inside spend().";
  else if (/^\(\) => \{ \}$/.test(s)) ev = "the do-nothing baseline of the trial, inside spend().";
  else if (/^\(a, z\) => z\.u - a\.u$/.test(s)) ev = "best candidate first, inside spend().";
  else if (/^i => !i\.ok && \/laws/.test(s)) ev = "the unmet long-horizon items (laws, colleagues, leaders), inside invest().";
  else if (/^i => i\.t\.split/.test(s)) ev = "short label of an unmet item with its have/need for the report, inside invest().";
  else if (/^o => !it\.lk\.includes\(o\)$/.test(s)) ev = "removes locked options, inside decide().";
  else if (/^o => !binding\(o\)$/.test(s)) ev = "removes binding promises, inside decide().";
  else if (/^\(\) => b\.g\.run\(`(inboxAct|sxDo)\(/.test(s)) ev = "the trial action of one option: the same call the interface makes, inside decide().";
  else throw new Error("no rule for " + one(s, 120));
  if (t.name === "windowWait") { disp = "improvement"; extra = { nextAction: "Read the game's calendar functions (campaign.js / calendar.js) instead of parsing the sentence, so the U.S. Senate wait is exact instead of a flat 8 quarters. Every branch of the present behaviour is now pinned by tests/qa-lab.test.js.", status: "open" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch010.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "010", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
