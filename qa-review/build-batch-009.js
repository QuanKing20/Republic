"use strict";
// Review batch 009 (claude-qa lane, issue #65): tools/qa/diag/checks-systems.js, 54 function tasks (19 diagnostic checks: legislative procedure, memories, references, interface against state, polls, saves, integration, and their helpers).
// Read in full against the file at the alpha head (first blob); the task text is identical in the other ledger blobs. Every body is attributed to its check by line range of that blob.
// Findings: three checks repaired or extended (leg.rollcall kept its own copy of the game's PASSP table; int.player's name-recognition test had an always-false clause and let NaN through; disp.header was tested on one of four metrics),
// one improvement left open (mem.premature cannot fire for anyone who ever held office).
// Usage: node qa-review/build-batch-009.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch009."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/diag/checks-systems.js";
const head = cp.execFileSync("git", ["show", "HEAD:" + FILE], { encoding: "utf8" }).split("\n");
const defs = []; head.forEach((l, i) => { const m = /^define\(\{ id: "([^"]+)"/.exec(l); if (m) defs.push({ id: m[1], line: i + 1 }); });
const checkAt = line => { let c = null; for (const d of defs) if (d.line <= line) c = d.id; return line === 29 ? "leg.duplicate-bills" : c; };
const CHECK = {
  "leg.bill-state": ["every bill, live or archived, has a known stage, a real chamber, the right shelf (live bills are not law or dead; archived ones are), a sponsor who resolves, a committee that exists with a chair who resolves, a passage in its originating chamber when it became law, provisions, a level of S or F, and an id used once", "a bill in stage 'frozen'; a sponsor who vanished; a committee chair who does not exist"],
  "leg.duplicate-bills": ["two live bills in one chamber whose provisions are identical once bookkeeping fields (o, id) are removed and the text a chamber now carries (committee amendments) is used", "an injected duplicate; quiet on the unmodified game (BL-004)"],
  "leg.credit": ["the player's record matches the enacted laws: every own bill is credited, no executive-requested bill is credited as an own achievement, a phantom entry is reported at low severity, nothing is credited twice in a quarter", "an own bill missing from the record; a requested law counted as own"],
  "mem.premature": ["no more 'opening' memories exist across all people than projects the player opened (out-of-office record); anyone who has held office is exempt (+99). OPEN: that exemption means the check cannot fire for a career that ever held a seat", "an opening remembered when no project opened"],
  "leg.rollcall": ["roll-call counts are non-negative integers and fit the chamber; a recorded passage satisfies the chamber's rule (federal quorum and Yeas over Nays, the Senate tie going to the Vice President; state majority of members elected, or of members present in the PASSP states); vote codes are 0..3", "a passed bill whose recorded vote lost; a vote code of 7; (batch 009) a PASSP state"],
  "leg.committees": ["every committee's chair is in the chamber and on the committee; members are in the chamber and listed once", "a committee chair outside the chamber"],
  "mem.entries": ["each person's stored relationship is finite and within -100..100, memory lists stay at or under 120, each memory has an integer quarter not after now, a finite bounded weight, a kind and text", "NaN weight; a future memory; no text; a relationship of 500"],
  "mem.rel-stale": ["the stored relationship of up to 200 House members with memories is within 3 of relOf over those memories", "60 members given a memory and a wrong stored value"],
  "ref.inbox": ["every open inbox item has actions, a title, a due date not more than a quarter past, references that resolve (member; bill, story items excepted), and no placeholder text", "no actions; a missing member; text saying NaN"],
  "ref.people": ["ids in caucuses (leader, members), members' friends, justices and order signers resolve through who() or the story-person table", "a caucus member who does not exist"],
  "disp.header": ["the dossier (top bar) shows the player's real name recognition or approval, schedule slots, office budget, staff and campaign funds; the bottom bar shows the right quarter; no placeholder text on the screen", "wrong funds (before batch 009); (batch 009) wrong slots, budget and staff"],
  "disp.render-pure": ["rendering every tab changes neither the saved state nor the random stream (the CLAUDE.md rule)", "a render that mutates G (key mutate:Office)"],
  "disp.tokens": ["no tab shows undefined, NaN, Infinity or [object after scripts, styles and svg are removed", "an injected placeholder"],
  "disp.seats": ["the Democrats/Republicans seat split on the Legislature tab matches some chamber", "an injected wrong split"],
  "poll.sums": ["poll fields are percentages; you + opponent + undecided is 100 within 2.5 for a head-to-head; favorable + unfavorable does not exceed recognition by more than 3; the margin of error is in 0..25", "a poll whose shares sum to 140"],
  "save.roundtrip": ["a save is under 4.9 MB, loads again, and saving the loaded game gives identical state (a bounded diff of three keys is reported)", "a lossy load; an unloadable save (critical)"],
  "save.corrupt": ["six kinds of damaged text (garbage, truncated, empty, wrong shape, null game, a future version) are refused and leave the running game unchanged", "a load that clobbers the game"],
  "int.player": ["schedule slots are between 0 and slotMax, cash, budget and staff are finite, staff is not negative, debt is not below -500, name recognition is finite and within 0..100 (favorability is a signed score, deliberately not bounded here), approval is within 0..100", "more slots than the maximum; NaN cash; (batch 009) name recognition of 140 and NaN"],
  "int.federal-split": ["federal income, payroll, corporate and excise revenue are within 12% of the states' per-capita federal tax base times population (taxes counted once)", "a federal revenue line doubled"],
};
const HELP = {
  isNum: "type test for a number.", fedCh: "predicate: the chamber is a U.S. chamber.",
  sigOf: "the provision signature of a bill: the live version in its chamber (committees amend it) or the filed text, bookkeeping fields (o, id) removed, keys and provisions sorted, so equal signatures mean equal effects.",
  ok: "an id resolves when it is the player (0), a member or governor, a story person (the sx.pr table in either shape) or a story cast entry.",
  txt: "strips tags and the common entities to compare the screen's words; read-only.", m: "first capture group of a regex over the screen text, or null.",
  keyDiff: "bounded structural diff of two saves (depth 5, at most three differences reported); returns the first differing paths.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), o = t.occurrences[0], id = checkAt(o.line) || "the file";
  if (id === "the file" && o.line > 8) throw new Error("no check for line " + o.line);
  let disp = "reviewed-no-finding", extra = {}, ev; const [what, scen] = CHECK[id] || ["", ""], inCk = id === "the file" ? "" : ` (inside ${id})`;
  if (t.name === "run") ev = `check ${id}: ${what}. Fires in tests/qa-diag.test.js on: ${scen}.`;
  else if (t.name === "when") ev = `applicability guard${t.occurrences.length > 5 ? " shared by several interface checks (first use: " + id + ")" : " of " + id}: the check runs only when the state or live game it reads exists.`;
  else if (HELP[t.name]) ev = HELP[t.name] + inCk;
  else if (/^b => \[b, "(live|done)"\]$/.test(s)) ev = `tags a bill with the shelf it was found on${inCk}.`;
  else if (/^k => \[k, q\[k\]\]$/.test(s)) ev = `key/value pair of one provision field${inCk}.`;
  else if (/^p => \{ const q = \{ \.\.\.p \}/.test(s)) ev = `normalises one provision: a copy without bookkeeping fields, as a sorted key list${inCk}.`;
  else if (/^b => b\.st === "law"$|^b => b\.req$|^b => b\.sp && b\.sp\.id === 0 && !b\.req$|^a => a\.t === b\.t$|^m => m\.t === b\.t$|^b => b\.t === a\.t && b\.st === "law"$|^b => b\.t$/.test(s)) ev = `selector over bills or the player's record by state, request flag or title${inCk}.`;
  else if (/^r => r\.ch === ch/.test(s)) ev = `the passage roll calls of one chamber; the last one is judged${inCk}.`;
  else if (/^m => m\.id$|^x => x\.p === "[DR]"$|^x => x\.join|^ch => \{ const M = P\.members\(ch\)|^\(\[d, r\]\) =>|^p => p && p\.id === id$/.test(s)) ev = `selector or formatter over members and their party counts${inCk}.`;
  else if (/^id => P\.G\.S\[id\]\.ec && P\.G\.S\[id\]\.ec\.ft$|^\(a, id\) => a \+ P\.G\.S\[id\]\.ec\.ft/.test(s)) ev = `per-state federal-tax base: presence test and the sum of per-capita federal tax times population${inCk}.`;
  else throw new Error("no rule for " + one(s, 120) + " (" + id + " line " + o.line + ")");
  if (t.name === "run" && id === "leg.rollcall") { disp = "improvement"; extra = { nextAction: "None: repaired in this branch. The check kept its own copy of the PASSP table ({NM, WI}); it now asks the game for it, so a state added to src/data.js is judged by the right rule. tests/qa-diag.test.js pins both outcomes and fails without the repair.", status: "fixed" }; ev = "A duplicated constant would drift from src/data.js and report false 'passed without votes' findings for a new PASSP state. " + ev; }
  else if (t.name === "run" && id === "int.player") { disp = "improvement"; extra = { nextAction: "None: repaired in this branch. The name-recognition clause read `nid > 1.0001 && nid > 100` (the first half was dead) and a NaN passed it; it is now finite and within 0..100, and the stated expectation no longer claims favorability is checked (it is a signed score). Tested.", status: "fixed" }; ev = "Dead clause and a NaN hole in the name-recognition test. " + ev; }
  else if (t.name === "run" && id === "disp.header") { disp = "improvement"; extra = { nextAction: "None: tests/qa-diag.test.js now damages the slots, budget and staff metrics one at a time and requires each to be reported under its own key (before, only funds was exercised).", status: "fixed" }; ev = "Coverage gap closed: three of four metrics had no failing test. " + ev; }
  else if (t.name === "run" && id === "mem.premature") { disp = "improvement"; extra = { nextAction: "Replace the +99 exemption for anyone who has held office with the real count of projects opened in office (the projects module keeps one), so the check can fire in a career that held a seat.", status: "open" }; ev = "The exemption `(P.G.me.held ? 99 : 0)` switches the check off for every career that has ever held a seat. " + ev; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch009.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "009", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
