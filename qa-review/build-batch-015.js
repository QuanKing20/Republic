"use strict";
// Review batch 015 (claude-qa lane, issue #65): tools/qa/play/strategies.js, 32 function tasks (the scripted players: eighteen strategies and their option pickers).
// Read in full at the alpha head, strategy by strategy. The question for each was the one the owner's rules ask of an automated player: does it act only through the interface (natural), is every controlled
// strategy labelled as such, does it use the same functions as the screen (setRun is what cdFile calls), and does an error surface instead of being swallowed. No defect found in this file; the duplicated
// promise rule (see batch 011, `binding`) is the one open item and is recorded there.
// Usage: node qa-review/build-batch-015.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch015."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/play/strategies.js";
const head = cp.execFileSync("git", ["show", "HEAD:" + FILE], { encoding: "utf8" }).split("\n");
const strat = []; head.forEach((l, i) => { const m = /^  ("?)([\w-]+)\1: \{ label:/.exec(l); if (m) strat.push({ id: m[2], line: i + 1 }); });
const stratAt = line => { let c = null; for (const d of strat) if (d.line <= line) c = d.id; return c; };
const WHAT = {
  idle: "advances time only: the baseline for world stability and the cost of doing nothing (an empty quarter()).",
  legislator: "natural: answers every inbox item with an affirmative option and every story by priority, files a varied bill every second quarter, raises money when a slot is free.",
  climber: "natural: the legislator who also files, raises money, buys ads, field work, outreach and debate preparation in a campaign, and calls climb() on one quarter in four.",
  networker: "natural: the climber that also works relationships: co-sponsor requests (including one across the aisle), joining a colleague's bill, a mentor and mentor meetings, the call round; climbs only when the game's own checklist rates the rung reachable (viability at least 0.6), highest first. QA_NO_RELATIONS turns the relationship block off for comparison.",
  grassroots: "natural: a private citizen who builds a base through the out-of-office arc (hires the crew leader offered), declares for the State House when legal, available and filing is open (setRun is the function cdFile calls, so the fee and ballot rules apply), and campaigns with the real buttons.",
  organizer: "natural: starts as an organizer and plays the grassroots routine.",
  cautious: "natural: declines asks and trades (the cautious option list), ignores stories, files one bill a year, never runs for higher office: tests that passivity is punished or ignored.",
  chaos: "natural: random LEGAL choices from a seeded hash of (seed, quarter, key), never a locked option, never Math.random, so a chaotic career is reproducible.",
  statesman: "natural: experienced (45) in a competitive seat; campaigns when an election is near, keeps two bills alive and negotiates with chairs and swing members, builds ballot access and runs only when the game rates viability at least 0.65.",
  strategist: "natural: the political-intelligence brain (lab/intel.js): observe, decide, campaign, finance, file what can move, work the persuadable members, climb. Reviewed with batch 011.",
  "strategist-citizen": "natural: the strategist from a citizen start: builds ballot access and a base, wins the State House, then analyses the chamber and climbs.",
  planner: "natural: the adaptive planner (lab/planner.js): GOAP plus what-if trials on a rewound copy; edits no state. Reviewed with batch 010.",
  "planner-citizen": "natural: the adaptive planner from a citizen start.", "planner-organizer": "natural: the adaptive planner from an organizer start.",
  governor: "CONTROLLED (labelled so in its id and label, and flagged controlled:true so reports never count it as natural): the setup promotes the player to governor once through setExec, then plays executive decisions and orders through the interface.",
  president: "CONTROLLED: promotes to President once, then answers decisions through the interface.",
  congress: "CONTROLLED: seats the player in the U.S. House once, then files federal bills and climbs.",
  comeback: "CONTROLLED: removes the player from office once, then plays the grassroots routine to win a comeback.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), o = t.occurrences[0], id = stratAt(o.line); let ev;
  if (/^\(item, pref\) => \{ const ok/.test(s)) ev = "picks the first preferred option that is not locked, else the first unlocked option, else null (so no locked option is ever chosen).";
  else if (/^o => !\(item\.lk \|\| \[\]\)\.includes\(o\)$/.test(s)) ev = "removes locked options (inside pickOpt).";
  else if (/^pref => it => \{/.test(s)) ev = "story chooser from a priority list: the first listed option present, else the first option that is not \"ign\" (ignore), else the first.";
  else if (/^it => \{ for \(const p of pref\)/.test(s)) ev = "the chooser returned by storyPick.";
  else if (/^o => o !== "ign"$/.test(s)) ev = "skips the ignore option unless it is the only one (inside storyPick).";
  else if (/^it => pickOpt\(it, AFFIRM\)$/.test(s)) ev = "inbox chooser: the affirmative list (yes, go, accept, mend, reach, call, ok, swap), never a locked option; shared by 8 strategies.";
  else if (/^it => pickOpt\(it, CAUTIOUS\)$/.test(s)) ev = "inbox chooser for the cautious player: no, quiet, defend, ignore.";
  else if (/^it => it\.opts\.includes\("ign"\)/.test(s)) ev = "story chooser for the cautious player: ignore when offered.";
  else if (/^\(k\) => hash\(b\.cfg\.sd, i, k\)$/.test(s)) ev = "seeded draw in [0,1) from the career seed, the quarter and a key (FNV-1a), so chaos is reproducible.";
  else if (/^o => !\(it\.lk \|\| \[\]\)\.includes\(o\)$/.test(s)) ev = "removes locked options (inside chaos).";
  else if (/^it => \{ const ok = it\.opts\.filter/.test(s)) ev = "chaos inbox chooser: a seeded pick among the unlocked options, null when none.";
  else if (/^it => it\.opts\[Math\.floor\(r\(it\.id \+ 7\)/.test(s)) ev = "chaos story chooser: a seeded pick among the options.";
  else if (/^\(b\) \{ \}$/.test(s)) ev = WHAT.idle;
  else if (/^\(b, i\) \{ STRATEGIES\.grassroots\.quarter\(b, i\); \}$/.test(s)) ev = "delegates to the grassroots routine (one body shared by the organizer and the comeback strategy).";
  else if (/^\(b, i\) \{ const \{ Planner \}/.test(s)) ev = "one planner per bot, created on first use, one planned quarter per call (shared by the three planner strategies).";
  else if (/^\(b\) \{ b\.call\("(promote|lose)"/.test(s)) ev = "controlled setup, performed once through the page's own functions: " + (WHAT[id] || "");
  else if (WHAT[id] && /^\(b, i\) \{/.test(s)) ev = WHAT[id];
  else throw new Error("no rule for " + one(s, 120) + " (" + id + ")");
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: "reviewed-no-finding", evidence: `${one(s)} - ${id ? "[" + id + "] " : ""}${ev}` };
  (out[pid] = out[pid] || []).push(d); n++; used["reviewed-no-finding"] = (used["reviewed-no-finding"] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch015.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "015", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
