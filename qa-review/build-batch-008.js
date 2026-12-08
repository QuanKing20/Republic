"use strict";
// Review batch 008 (claude-qa lane, issue #65): tools/qa/diag/checks-world.js, 59 function tasks (18 diagnostic checks of the economy, fiscal ledger, elections, people in offices and institutional authority, and their helpers).
// Read in full against the file's text at the alpha head (first blob); the task text is identical in the other ledger blobs. Every `run` and `when` body is attributed to its check by line range.
// Findings: one defect repaired (pos.eligible never tested NPC ages: it read m.age0/m.age, which only the player has, so its claim about presidents, governors and every NPC legislator was untested),
// and four coverage gaps closed by tests (pos.player-seat, elec.chambers, auth.exec); one improvement left open (auth.exec promises more than it checks).
// Usage: node qa-review/build-batch-008.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch008."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/diag/checks-world.js";
// the defines of the file at the alpha head (the blob the line numbers belong to)
const head = cp.execFileSync("git", ["show", "HEAD:" + FILE], { encoding: "utf8" }).split("\n");
const defs = []; head.forEach((l, i) => { const m = /^define\(\{ id: "([^"]+)"/.exec(l); if (m) defs.push({ id: m[1], line: i + 1 }); });
const checkAt = line => { let c = null; for (const d of defs) if (d.line <= line) c = d.id; return c; };
const CHECK = {
  "eco.finite": ["walks every number under state economies, national aggregates, the federal ledger, the Fed, fuels, executive budget, cash and office budget (depth 6, 400 array items) and reports the first NaN/Infinity per generalised path (state codes and indexes folded so one defect is one finding)", "NaN unemployment in a state; Infinity in the federal ledger"],
  "eco.ranges": ["bounds per-state unemployment, poverty, population, minimum wage, wage, each tax rate and reserves, and national inflation, rate, unemployment and GDP; non-finite values are left to eco.finite", "unemployment of 80%; negative population"],
  "fed.ledger": ["revenue and outlay totals equal the sum of their components (relative tolerance 1e-6 plus 0.01) and debt is not negative", "revenue total off by 100; outlay total off by 20%; negative debt"],
  "fed.debt-bounded": ["debt over GDP stays at or below 260% (the M17 rule)", "debt at 300% of GDP"],
  "eco.sectors": ["each state's sector shares sum to 1 within 0.02 and its employment index lies in 0.2..1.5", "sector shares doubled"],
  "elec.apportion": ["435 House seats, at least one per state, 538 electoral votes (states plus 3 for D.C.), and each state's electors equal its seats plus two", "an extra House seat; electoral votes that disagree with seats"],
  "elec.chambers": ["435 U.S. House members, 100 senators, two senators per state, a party on every House member, House counts equal to the apportionment, state chamber sizes equal to state law (Nebraska's unicameral legislature excepted), no empty seat and no two members in one district", "a missing House member; a senator removed; two members in one district; (batch 008) a House member without a party; a state house a seat short"],
  "elec.leaders": ["the leadership table's party seat counts equal the members' real parties, and both leaders are members, the majority leader of the majority party", "a leadership table that disagrees; a majority leader who left"],
  "elec.night": ["a presidential election night: 538 electoral votes, the winner holds the most, nobody short of 270 unless flagged close, every state has a winner in D/R/I and a share in 0..100, the last live frame equals the final total, 50 or 51 results", "540 electoral votes; wrong winner; share over 100; no majority"],
  "elec.night-seats": ["a candidate race's final shares sum to 100% within 0.6", "shares of 70 + 45"],
  "pos.unique": ["nobody sits in two chambers or is both a legislator and the governor or President; a governor who is also President is reported", "a person in two chambers; a legislator who is also governor"],
  "pos.pool": ["a retired pool member with an `out` record holds no seat; Governor/President flags in the pool belong to the real holders; each pool key equals the person's id", "a defeated member still holding a seat; a stale 'President' flag"],
  "pos.eligible": ["constitutional qualifications: the player's Senate age, a President elected at most twice, consecutive governor terms within the state's limit (asked of the game's govCap, for the sitting governor and the story engine's governors in the pool), a party of D, R or I for every member and executive; since this batch also the age of every NPC legislator, governor and President against campaign.js MINAGE", "a president elected three times; a third consecutive governor term; party X; (batch 008) a President below 35; a Representative below 25"],
  "pos.player-seat": ["G.off agrees with where the player sits: a chamber seat for 0/3/4/5, G.gov for 1, G.prs for 2, nothing for -1, and the player's id is 0", "a Senate seat while in the House; (batch 008) office Governor with G.gov elsewhere; no office while seated"],
  "auth.bill-level": ["a bill's level agrees with its chamber (U.S. chambers F, state chambers S); a state bill carries no tariff, immigration or defense provision; a federal bill carries no plant or retail-rate provision", "a federal bill in a state chamber; a state bill with a tariff"],
  "auth.laws": ["a law titled [Federal] is flagged fed (orders excepted); a state law enacts no federal-only provision; an active law has at least one provision that is not void", "a [Federal] law not flagged; a state law that sets immigration"],
  "auth.exec": ["every agency head resolves to a person who is not a sitting legislator; staffing is finite and not negative; performance lies in 0..100 (OPEN: the stated expectation also names orders and federal-level agencies, which this check does not read)", "an agency whose head does not exist; (batch 008) negative staffing; a performance of 150"],
  "law.ledger-null": ["an experiment, once per process: six fresh worlds with a law that has no provisions, 14 quarters, the verdict must be quiet in at least 80% of them; reports the verdicts, the memories colleagues formed and the vulnerability change", "tests/qa-diag.test.js stubs the experiment (`ledgerNull(stub)`), so both the failing and the passing verdict are asserted"],
};
const HELP = {
  isNum: "type test for a number (NaN counts as a number, on purpose: callers add Number.isFinite where finiteness matters).",
  walk: "bounded recursive walk over every number below an object: depth 6, 400 array items, cycle-safe through a seen set; calls f(path, value). Read-only.",
  stripIdx: "folds [12] to [] so one defect on many items becomes one finding key.",
  lim: "range check: reports a finite number outside lo..hi; skips non-finite (eco.finite owns those).",
  near: "tolerant equality: relative 1e-6 plus 0.01 absolute, enough for floating sums of a quarterly ledger, and no looser.",
  sum: "sum of the numeric fields of an object except the named skipped ones (totals and the GDP memo).",
  put: "records where a person id was found, ignoring missing ids but allowing id 0 (the player).",
  c: "count of the chamber's members of one party.",
  cap: "asks the game for the state's governor term limit (govCap) instead of assuming two; falls back to 2 only without a live game.",
  fed: "predicate: the chamber is a U.S. chamber.",
  age: "age of a person from the fields the player has (age0 or age); NPCs have neither, which is why this helper alone could never test them (see the defect on pos.eligible).",
  ledgerNull: "the experiment itself: builds six worlds, plays 12 quarters, signs an empty law, plays 14 more and tallies the ledger's verdicts; returns the finding text or null; keeps its last tallies on ledgerNull.last. Uses the harness newGame (seeded), never the real rnd outside the game it runs.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), o = t.occurrences[0], id = checkAt(o.line) || "the file"; if (id === "the file" && o.line > 12) throw new Error("no check for line " + o.line);
  let disp = "reviewed-no-finding", extra = {}, ev;
  const [what, scen] = CHECK[id] || ["", ""], isRun = t.name === "run", isWhen = t.name === "when";
  if (isRun) ev = `check ${id}: ${what}. Fires in tests/qa-diag.test.js on: ${scen}.`;
  else if (isWhen) ev = `applicability guard of ${id}: the check runs only when the state it reads exists, so a minimal world never throws.`;
  else if (HELP[t.name]) ev = `${HELP[t.name]} (${id === "the file" ? "file-level helper shared by the checks" : "helper of " + id})`;
  else if (/^\(a, b\) => a \+ b$|^\(a, k\) => a \+ o\[k\]$|^\(a, x\) => a \+ \(x\.(sh|e) \|\| 0\)$/.test(s)) ev = `reducer that adds one term; the (x.sh || 0) form tolerates a sector without the field (inside ${id}).`;
  else if (/^v => v < 1$/.test(s)) ev = `predicate: a state has no House seat (inside ${id}).`;
  else if (/^m => "d" \+ m\.dist$|^m => m\.st \+ "\/" \+ m\.dist$|^m => m\.st \+ "\/" \+ m\.cls \+ "\/" \+ m\.id$/.test(s)) ev = `district key: state chamber by district number, House by state and district, Senate by state, class and id, so a duplicate means two members for one seat (inside ${id}).`;
  else if (/^\(p, v\) => \{ if \(!Number\.isFinite/.test(s)) ev = `the callback of walk(): reports a non-finite number once per generalised path (inside ${id}).`;
  else if (/^k => !skip\.includes/.test(s)) ev = `filter: numeric component fields not skipped (inside ${id}).`;
  else if (/^m => m\.p === p$/.test(s)) ev = `filter: members of one party (inside ${id}).`;
  else if (/^m => m\.id === L\.(lead|min)$/.test(s)) ev = `lookup of the leader among the chamber's members; a miss is reported by the caller (inside ${id}).`;
  else if (/^\(a, b\) => b\[1\] - a\[1\]$/.test(s)) ev = `sort of the electoral totals, largest first (inside ${id}).`;
  else if (/^c => P\.members\(c\)\.some|^m => m\.P \|\| m === P\.G\.me$/.test(s)) ev = `finds the chambers in which the player sits, by flag or by identity (inside ${id}).`;
  else if (/^it => it\.st === "void"$/.test(s)) ev = `predicate: a provision is void (inside ${id}).`;
  else if (/^\(\[k, v\]\) =>/.test(s)) ev = `formats one verdict tally entry as "verdict count" for the finding text (inside ${id}).`;
  else if (/^P => P\._g && P\._g\.run/.test(s)) ev = `applicability guard of ${id}: only builds that have the ledger verdict (lgStory, hhNow) can run it.`;
  else throw new Error("no rule for " + one(s, 120) + " (" + id + " line " + o.line + ")");
  if (id === "pos.eligible" && isRun) { disp = "defect"; extra = { nextAction: "None: repaired in this branch. The check now asks the game for the age of every NPC legislator, the governor and the President (ageOf against MINAGE) and reports below-minimum ages; tests/qa-diag.test.js fires on a President below 35 and a Representative below 25 and fails without the repair.", status: "fixed" }; ev = "DEFECT: the original body read m.age0 / m.age, which only the player has, so its stated expectation (presidents 35, governors 30, senators 30, representatives 25) was never tested for any NPC. " + ev; }
  else if (id === "pos.eligible" && t.name === "age") { disp = "defect"; extra = { nextAction: "None: part of the pos.eligible repair; the helper is kept for the player-only Senate rule, and NPC ages now come from the game's ageOf.", status: "fixed" }; ev = "Only reads fields the player has; NPCs never matched, so every NPC age claim was silently untested. " + ev; }
  else if (id === "auth.exec" && isRun) { disp = "improvement"; extra = { nextAction: "Either read the orders' authority and the agencies' government level in this check, or narrow the `expect` text to what the body checks (heads, staffing, performance). The staffing and performance branches now have tests; the order and level claims still have none.", status: "open" }; ev = "The check's expectation promises more than its body reads (orders referencing real authority; federal agencies at level F). " + ev; }
  else if ((id === "pos.player-seat" || id === "elec.chambers") && isRun) { disp = "improvement"; extra = { nextAction: "None: the branches that no test fired (office Governor / no office while seated; a party-less House member and a short state house) now have tests in tests/qa-diag.test.js.", status: "fixed" }; ev = "Coverage gap closed: before this batch the test file fired one scenario only. " + ev; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch008.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "008", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
