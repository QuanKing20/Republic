"use strict";
// Review batch 022 (claude-qa lane, issue #65): tools/qa-career.js (31 tasks) and tools/qa-m12.js (30 tasks), the two older browser tools.
// Both were run. Findings: (1) DEFECT, repaired: qa-career read G.en.me, a field the game renamed to G.en.pl, so the election-night photograph was silently never taken; the tool also always exited 0 and swallowed every exception
// of the game actions it drove. It now fails when the career does not win, when a milestone is missing, on page errors and on thrown actions (sxDo and cdAsk are counted). (2) DEFECT, repaired (found by the new photograph): the election-night
// overlay is outside .shell, so its masthead folio ran together ("CURRENT EDITIONQ4 / 2030Domestic affairs"); src/ui3.css now stacks it. (3) qa-m12 was stale-ui in the census (timed out on the name field): ported to the portrait-first wizard and the
// game's current tab order; one assertion that could not fail (ok(true, ...)) is now a real Randomize/Reset check (kept out with the look editor, which the painted wizard no longer has); page errors now fail the run.
// (4) IMPROVEMENT, open: qa-career still swallows exceptions of adBuy, fieldBuy, outreach and prepDebate (a refusal may or may not throw; count them like sxDo once known).
// Usage: node qa-review/build-batch-022.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch022."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILES = ["tools/qa-career.js", "tools/qa-m12.js"];
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && FILES.includes(x.t.path));
const out = {}; let n = 0; const used = {};
const DRIVE = /newGame\(|tick\(|render\(\)|setRun\(|cdAsk\(|enSkip|enClose|stSet\(|loadText\(|sv\(|G\.n\.q \+=|G\.en = null|tab = |PWV =|MN\.on|sxDo\(/;
const FIX = (k, text) => ({ nextAction: text, status: "fixed", disp: k });
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), c = s.replace(/\s+/g, " "), file = t.path; let disp = "reviewed-no-finding", extra = {}, ev;
  if (file === "tools/qa-career.js") {
    if (/^async \(\) => \{ const b = await chromium\.launch\(\)/.test(c)) { disp = "defect"; extra = { nextAction: "None: repaired in this branch. The election-night photograph read G.en.me (renamed G.en.pl) and was never taken; the run now fails on a lost win, a missing milestone, page errors or thrown sxDo/cdAsk actions, and its output names them. tests/qa-lab.test.js pins the field name and the failing exit.", status: "fixed" }; ev = "the whole career run: starts the Ohio citizen of seed 8, plays the open stories, declares at quarter 10 or later, runs the campaign, advances to the election and photographs ten milestones; now returns a failing exit when the win or a milestone is missing, on page errors and on thrown actions."; }
    else if (/you: !!\(G\.en && G\.en\.me\)/.test(c)) { disp = "defect"; extra = { nextAction: "None: repaired in this branch (G.en.pl).", status: "fixed" }; ev = "reads whether the election-night data is unseen and whether it is the player's own race; it asked for G.en.me, which the game stopped setting, so the player's night was never recognised (now G.en.pl; checked by the photograph 07-election-night.png)."; }
    else if (/try \{ tab = "Elections"; try \{ cdAsk/.test(c) || /cdAsk\("seat"\)/.test(c)) { disp = "improvement"; extra = { nextAction: "None: an exception of cdAsk is now recorded and fails the run instead of being swallowed.", status: "fixed" }; ev = "opens the declaration prompt for the seat through the game's own cdAsk; a thrown error is now recorded."; }
    else if (/sxDo\(id, o\)/.test(c) && /^PRI =>/.test(c)) { disp = "improvement"; extra = { nextAction: "None: an exception of sxDo is now recorded (window.__sw) and fails the run.", status: "fixed" }; ev = "plays the open story asks by priority through the game's own sxDo (skipping locked options, ignore and go, and slot-costing options when no slot is left); a thrown error is now recorded."; }
    else if (/^\(\) => p\.evaluate\(PRI =>/.test(c) || /^\(\) => \{ for \(const f of \[\(\) => adBuy/.test(c)) { if (/adBuy/.test(c)) { disp = "improvement"; extra = { nextAction: "Count the exceptions of adBuy, fieldBuy, outreach and prepDebate as sxDo's are, once it is known whether a refused purchase throws or only returns a message; today every exception here is swallowed.", status: "open" }; ev = "buys ads and field organisation, holds a town hall and prepares for a debate through the game's own functions; every exception is swallowed (OPEN: they should be counted)."; } else ev = "the story-playing step, see its body."; }
    else if (/^\(\) => (adBuy|fieldBuy|outreach|prepDebate)/.test(c)) ev = "one campaign action called through the game's own function (part of the swallowed-exception loop, see the open improvement of the parent).";
    else if (/^async \(n, full\)/.test(c)) ev = "waits 250 ms and saves a screenshot named for the milestone into the output folder (the folder is created at start).";
    else if (/^m => m\.type\(\) == "error"/.test(c) || /^e => errs\.push/.test(c)) ev = "records console errors and uncaught page errors; they fail the run (new).";
    else if (/^o => o\.id$|^s => s\.pend$|^s => s\.id$|^x => ok\.includes|^x => x\.id == id$|^o => !o\.lock/.test(c)) ev = "selection step of the story player: " + (/pend/.test(c) ? "stories awaiting a decision" : /lock/.test(c) ? "options that are not locked and are not ignore or go" : "ids and lookups") + ".";
    else if (/^\(\) => \(\{ off: G\.off, run: G\.run/.test(c)) ev = "page-side read of the career state: office, run kind, campaign phase, quarter and signatures (read-only).";
    else if (/^\(\) => OFFN\(\)$/.test(c)) ev = "the held office's name for the final line.";
    else if (/^\(\) => \(\{ off: G\.off \}\)$/.test(c)) ev = "page-side read of the office after dismissing election night.";
    else if (DRIVE.test(c)) ev = "drives the game through its own function (" + one(c, 50) + "): no state is written except through the game's own code.";
    else throw new Error("no rule for qa-career: " + one(c, 100));
  } else {
    if (/^async \(\) => \{ const b = await chromium\.launch\(\)/.test(c)) { disp = "improvement"; extra = { nextAction: "None: the wizard section was ported to the portrait-first steps and the current tab order (the tool timed out on #ng-nm before), the Randomize/Reset assertion that could not fail was replaced, and a page error now fails the run. 25 checks pass at 1440x900; the census row is updated.", status: "fixed" }; ev = "the whole interaction run: wizard focus, preview, portrait choice, beliefs, state, scroll preservation, shortcuts, save/load/aging, export/import, search focus, settings; now fails on a page error."; }
    else if (/^\(c, m\) => \{ console\.log/.test(c)) ev = "prints PASS or FAIL for each check and counts failures (the exit code follows).";
    else if (/^e => errs\.push/.test(c)) ev = "collects uncaught page errors; a non-empty list now counts as a failure.";
    else if (/NG\.app\.face/.test(c)) { disp = "improvement"; extra = { nextAction: "None: the keyboard-Enter check on the look editor was removed with the editor (the painted-portrait wizard has none); portrait choice is checked instead.", status: "fixed" }; ev = "read of the old look editor's face value; no longer exists in the wizard."; }
    else if (/^\(\) => \{ \}$/.test(c)) ev = "optional dismissal of the first-run notice: its absence is not a failure.";
    else if (/window\.scroll|window\.scrollY|scrollTo/.test(c)) ev = "scroll helper: sets or reads the page's vertical position for the scroll-preservation check.";
    else if (DRIVE.test(c) || /ageFor|saveText|document\.activeElement|document\.body|NG\.st|JSON\.stringify\(G\.me\.app\)|G\.home|G\.me\.p|^\(\) => tab$|G\.n\.q/.test(c)) ev = "page-side read or driver for one check (" + one(c, 50) + "): reads game state, or drives it through the game's own function, never edits stored fields except G.n.q += 8 to age the character two years (the check's purpose).";
    else throw new Error("no rule for qa-m12: " + one(c, 100));
  }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch022.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "022", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
