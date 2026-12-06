"use strict";
// Review batch 011 (claude-qa lane, issue #65): tools/qa/lab/intel.js, 44 function tasks (the political-intelligence brain of the automated player: bill scan and ranking, whip targets, campaign prices, decisions, filing, meetings, money, network, climbing).
// Read in full at the alpha head (the ledger holds one blob of this file; the working file is two lines longer after the repair). The page-side strings (SCAN, BILLS, TARGETS, COSTS) are read as the game code they are.
// Findings: one DEFECT repaired (COSTS asked adAmt for the tier "rec", a word, and got NaN: the campaign price list was NaN, so the reserve in finance() was NaN, `s.cash < NaN` was never true, and
// campaign() treated every advertisement as costing 1); one improvement left open (the promise rule `binding` is a second copy of the rule in lab/planner.js).
// Usage: node qa-review/build-batch-011.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch011."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/lab/intel.js";
const BY = {
  j: "JSON.stringify shorthand for values put into page-side source.", num: "rounds to d decimals as a number, for report values.",
  SCAN: "one page-side read of every candidate bill text against the real model: parse (a candidate with a parse error or a rejected provision is skipped, never forced), the committee (chair, members, the engine's own compromise when the committee would fail), the floor (whip, majority-party support, leader), the other chamber, the executive's veto test, salience, platform and district fit, and the belief term. Read-only: it builds a throwaway bill object (id -1) and never files it.",
  rank: "orders candidates by whether they can become law: passes every gate in both chambers weighs 120, passes the first chamber 40, closeness 30, then chair, committee, schedule, salience, platform, district and belief terms, minus the deficit, the veto and the learned penalty for that exact text. Deterministic: ties break by text. Tested by tests/political-intelligence.test.js.",
  BILLS: "page-side read of the player's own live bills: stage, committee, chair, leader, whip count, co-sponsors, witnesses and attention. Read-only.",
  TARGETS: "page-side read of the members whose vote is genuinely in play on one bill (between -0.92 and 0.4 on the vote model, not met this quarter), with the objection the game would show and the game's own fix offers; at most six, those with an actionable offer first. Read-only.",
  COSTS: "page-side read of campaign prices: the office, the phase, cash, slots and the price of an advertisement and of a field operation. DEFECT (repaired): the original asked adAmt(race, \"rec\"), but the second argument is the spending tier (0, 1, 2) the same way adBuy and fieldBuy take it; \"rec\" made TIERS[\"rec\"] undefined and the price NaN.",
  constructor: "creates the brain for one bot: learned penalties by bill text, a bounded lessons list, the failed bills already read, the quarter and the meetings already held this quarter.",
  scan: "ranked candidates from a fresh scan and the learned penalties.", bills: "the player's live bills from a fresh read.",
  observe: "reads each failed own bill once (seen set), names the cause from the game's recorded reason (stall, committee, filibuster, veto, floor, other) and adds a penalty to that exact text (90 for a stall, 40 committee, 25 floor, 15 other) so the same mistake is not filed again; the last eight lessons go to the report. Read-only on the game.",
  decide: "answers open inbox questions with an affirmative option that is not a promise the member cannot keep, never a locked option, then story questions through the shared allow-list; at most `max` inbox items. Real interface calls.",
  binding: "predicate: the option is a binding promise (a pledge to a constituent or group, a vote the player does not hold). OPEN IMPROVEMENT: lab/planner.js carries a second copy of the same rule (BL-039), which can drift.",
  file: "files the most achievable bill: keeps one bill on the member's own ground (platform or district concern) and one that can become law, skips a text that would duplicate a live bill (liveTwin), federal text and title in Congress; counts filings and records the last choice. Never files above the live-bill cap.",
  work: "the next best action on the player's own bills, in the order a player would take: witnesses before a hearing, the chair's gavel, committee swing votes, floor swing votes, a co-sponsor while there is room, and a rally when attention fades and cash allows. Each action needs a schedule slot and is a real interface call.",
  targets: "the whip targets of one bill from a fresh read.",
  meet: "one conversation with a member: takes the game's fix offer first, then ask, trade, thanks, leave; closes the conversation if no option exists; counts meetings and new open deals; never talks to the same member twice in a quarter (blocked map).",
  finance: "money discipline: raises funds when cash is under a reserve (a campaign's reserve is 1.4 advertisements, never under 20; otherwise 45). Needs a slot.",
  campaign: "spends a campaign's slots only when it can matter: raises money first (reserve 1.5 advertisements in the election year, else 1.2), buys an advertisement only with 1.2 advertisements in cash, outreach, and a field operation when name recognition is under 45; out of season it prepares for the debate and does outreach.",
  network: "when no bill is achievable: a call round (every other quarter), then a mentor, a mentor meeting, a caucus whose leader likes the player; every page-side call is guarded by typeof, and an exception returns nothing.",
  climb: "runs for the next office the game's own checklist says is reachable (available, eligible, filing open, ready, viability at least 0.6), ballot access first, then declares through the bot's climb.",
  of: "the single brain of a bot, created on first use.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(); let disp = "reviewed-no-finding", extra = {}, ev;
  if (BY[t.name]) ev = BY[t.name];
  else if (/^c => \{\s*const floorPass/.test(s)) ev = "the scoring of one candidate (see rank): gates, closeness and weights; pure.";
  else if (/^\(a, b\) => b\.score - a\.score/.test(s)) ev = "best score first; ties by text, so the order is deterministic (inside rank).";
  else if (/^o => !\(it\.lk \|\| \[\]\)\.includes\(o\)$|^o => !binding\(o\)$/.test(s)) ev = "removes locked options / binding promises (inside decide).";
  else if (/^x => list\.includes\(x\)$|^x => it\.opts\.includes\(x\)$|^o => o !== "ign"$/.test(s)) ev = "option selection against the allow-list or the first non-ignore option (inside decide).";
  else if (/^it => \["speak"/.test(s)) ev = "the story-option allow-list (speak, coalition, press, walk, volunteer, party, adviser, project ... ) with a non-ignore fallback; a choice of action, never a flat bonus (inside decide).";
  else if (/^x => \(x\.iss \|\| \[\]\)\.some|^k => plat\.includes\(k\) \|\| k === cat$/.test(s)) ev = "a live bill is on the member's own ground when one of its issues is a platform promise or the district concern (inside file).";
  else if (/^c => c\.pass$|^c => c\.feasible/.test(s)) ev = "candidate selection by gate in the order: own ground and feasible, passable, feasible (inside file).";
  else if (/^\(x, y\) => \(y\.st === "calendar"/.test(s)) ev = "bills on the calendar first, then by Yeas (inside work).";
  else if (/^\(\) => b\.call\("cap"/.test(s)) ev = "reads the remaining schedule slots (inside work / campaign).";
  else if (/^x => x\.act$|^x => x\.id === bill\.chairId$|^f => f\.ok$|^x => x\.id !== bill\.chairId|^x => x\.fixes\.some/.test(s)) ev = "selects whip targets: actionable ones, the chair, those with an offer that works, other than the chair (inside work).";
  else if (/^o => o\.startsWith\("fix:"\)$/.test(s)) ev = "the game's own fix offers are taken first (inside meet).";
  else throw new Error("no rule for " + one(s, 120));
  if (t.name === "COSTS") { disp = "defect"; extra = { nextAction: "None: repaired in this branch. COSTS now asks adAmt for tier 0, the tier adBuy and fieldBuy are called with by campaign(). tests/political-intelligence.test.js asserts the quoted price equals the game's own price and fails without the repair (it was NaN, so finance() never raised funds in a campaign and campaign() priced every advertisement at 1).", status: "fixed" }; ev = "DEFECT: " + ev; }
  if (t.name === "binding") { disp = "improvement"; extra = { nextAction: "Export one `binding` rule (for example from lab/intel.js) and use it in lab/planner.js decide(), so the promise discipline of BL-039 cannot diverge between the two decision makers.", status: "open" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch011.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "011", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
