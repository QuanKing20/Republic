"use strict";
// Review batch 018 (claude-qa lane, issue #65): tools/qa/gui/gui.js, 120 function tasks (the graphical audit: image decoding, the audit self-tests, the screen audit, keyboard reach, the wizard, the real-player flows,
// the generic explorer and the dialogs). Read in full: the ledger holds the file in three blobs; the working file is the alpha head plus the repairs of run 47672094592 (the actionability probe, the scroll-aware
// reachability rule) and this batch. Task text is read from the ledger blob; where a body differs in the working file the difference is one of those repairs and is named.
// Findings: (1) DEFECT, repaired: the explorer's state reading fell back to a random string when JSON.stringify(G) threw, so no control could ever be called inert after that: a state that cannot be read is now
// counted as such (sameView returns null; the coverage line says how many) and tested. (2) IMPROVEMENT, repaired: the explorer's skip list and the 200-control and six-finding caps were not in the report's limits; they are now.
// (3) IMPROVEMENT, open: keyboard() starts with a dead loop (one synthetic Tab keydown, then break) and computes a `sig` the caller never reads.
// Usage: node qa-review/build-batch-018.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch018."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/gui/gui.js";
const TOP = ["auditImages", "auditSelfTest", "commandBarSelfTest", "run", "keyboard", "wizard", "flows", "dialogs"];
const BY = {
  auditImages: "forces the lazy images that have layout to load (eager), waits for each to decode with one five-second bound for the whole batch (the timers run in parallel), and returns a high finding for every image that cannot decode or has no pixels, with its source; restores the loading attribute on surviving nodes. Images that are hidden or have no box are not judged (documented in the code). Self-tested with a valid lazy image and a corrupt one.",
  auditSelfTest: "the diagnostic self-test: a fixture page that must produce exactly the expected faults (an advance control cut off by the window edge, a covered control, a clipped control) and no false alarm on reachable, scrollable-pane or below-the-fold controls; a control beneath an open modal is inert by design while one covered inside the modal is a fault; identical shared SVG ids are low, different definitions medium; the actionability probe agrees with the audit; lazy and corrupt images. A failed expectation throws and stops the audit: a broken instrument never reports a clean game.",
  commandBarSelfTest: "opens the real game at five phone-to-desktop widths and requires the two advance actions to be inside the window, each passing Playwright's trial click (actionability without acting).",
  run: "the graphical audit: fixture self-tests first, then per window size the main menu, the real new-career wizard (first and narrow sizes), every tab (images, the page audit, the top-bar-versus-state audit, three tooltips, keyboard reach), dialogs, real-player flows and the explorer; each finding is recorded once per check, selector and view with a screenshot (60 at most) and a reproduction line; console errors, failed requests and HTTP errors become findings; an exception aborts the run with a finding, never silently. Returns findings, coverage lines and the limits (extended this batch).",
  keyboard: "Tab through the screen with real key presses: every stop must be visible and change appearance when focused, and the page must offer at least min(controls, 6) reachable stops; reports up to three controls without a focus indicator. OPEN IMPROVEMENT: the first page.evaluate dispatches one synthetic Tab and breaks (a dead loop) and computes `sig`, which no caller reads.",
  sig: "style signature of an element (outline, box-shadow, colours, decoration, transform) used to tell whether focus changes how it looks; its result `sigHelp` is returned but never read (part of the open keyboard() improvement).",
  wizard: "walks the real new-career wizard by clicking: the first step must not allow proceeding without a name, a portrait click must select the identity, Continue must enable after a name, Back must return to the previous step, the typed name must survive going back, sampled choice groups must show their selection, and finishing must create the career with the typed name; any click that cannot be made is a finding.",
  flows: "real-player flows: typing in the drafting desk keeps focus and the text (the 'typing must never re-render the page' rule), a negotiation conversation is opened and answered by clicking (the reply must change the conversation), then the generic explorer at the first scenario and as a controlled governor; native dialogs are accepted and counted.",
  explore: "the generic explorer: clicks every distinct onclick control of each tab once (skipping new-career, delete, erase, reset, load, import, export, download, save, quit, exit, retire, resign and menu controls), compares the game state hash and size, the screen, the message, the tab and the scroll position before and after, and reports a control that changes none of them. REPAIRED this batch: a game state that cannot be read is now counted as unreadable (it was compared as always different, which hid every inert control after one failed read), and the skip list and caps are in the report's limits.",
  st: "reads the state for the explorer: a 32-bit hash over every seventh character of the saved state, its length, the screen size and drawer count, the message, the tab and the scroll position. DEFECT (repaired): when JSON.stringify(G) threw, the fallback was a random string, so the two readings always differed and no control after that point could be called inert; the reading now carries bad:true and sameView() answers null.",
  dialogs: "opens the guide, the save/load dialog and a person dossier and checks each: it opens, has a role and an accessible name, no stacked overlays, stays inside the window, has a close button, takes focus and keeps it (forty Tab presses, at most three escapes), closes on Escape; nested dialogs leave one drawer and one scrim and one Escape returns to the page; the H shortcut; and the election-night overlay is not wider than the window and has a Skip or Close button.",
  open: "opens one named dialog by the game's own code, records its faults and closes it with Escape (a dialog that does not close is a high finding).",
  readTip: "reads the floating tooltip: whether it is shown, its text, its box and what covers it.",
  onDlg: "accepts every native confirm or alert and counts it, so the explorer is never blocked and the number is in the coverage line.",
  record: "records one finding: the key is the check, the selector and (for global checks) the first 30 characters of the text or (otherwise) the tab, so the same fault on many screens is one finding with a count, samples and the other widths; a screenshot with the element outlined for the first 60.",
  log: "console line unless quiet.", phase: "elapsed-time log line for each phase.", repro: "the reproduction sentence of a finding: window width, the start-of-career shortcut with the seed, the tab and the command that re-runs only that tab and width.",
  addSimple: "builds a simple finding record (check, severity, message, selector).", flush: "turns the page's collected console and network errors into findings (page errors high, the rest medium).",
  audit: "one audit pass of a screen: images, the page audit (a failure of the audit itself is a gui.runner info finding), the top-bar state audit, then the collected errors.",
  svg: "builds a small SVG with a shared gradient id and a colour, to test the duplicate-id rule.",
  step: "reads the wizard: heading, whether Continue exists, is the final step or is disabled, and the typed name.", back: "clicks Back when it exists and reports whether it did.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
const all = tasks.map(x => x.t);
const parentOf = t => { const o = t.occurrences[0]; let best = null; for (const m of all) { if (!TOP.includes(m.name) || m.key === t.key) continue; const mm = m.occurrences.find(x => x.blob === o.blob); if (mm && mm.line <= o.line && o.endLine <= mm.endLine && (!best || mm.endLine - mm.line < best.span)) best = { name: m.name, span: mm.endLine - mm.line }; } return best ? best.name : "the file"; };
const SHAPE = s => {
  const c = s.replace(/\s+/g, " ");
  if (/^\(\) => \{ ?\}$/.test(c)) return "empty handler on a best-effort step: its failure is deliberately not an error (the step is optional, and the real failures of the same flow are recorded elsewhere)";
  if (/errs\.push/.test(c)) return "listener that records the page's own errors for the next flush (a page error is high, the rest medium)";
  if (/^\(\) => \[\]$|^\(\) => false$|^\(\) => "none"$|^\(\) => null$|^e => null$|^\(\) => \(\{ sel: "\[data-t\]"/.test(c)) return "fallback value when a page-side step fails: it leaves the step unjudged, and what failed is reported by the caller";
  if (/G\.(cap|off|me\.P)\s*=[^=]|setExec\(/.test(c)) return "test setup that EDITS game state on purpose (schedule slots raised so a conversation can open, or the controlled governor promotion of the explorer's second run, which the report labels controlled)";
  if (/\.open = true/.test(c) && !/tab ?=/.test(c)) return "opens every collapsed section so controls inside are explored (DOM only)";
  if (/window\.__tx =/.test(c)) return "stores a reference to the text area so a later read can tell whether typing re-rendered it (DOM only)";
  if (/blur\(\)/.test(c) && /scrollTo/.test(c)) return "resets focus and scroll before the Tab walk (DOM only)";
  if (/newGame\(|tab ?= ?|closeDw\(|render\(\)|cvAct\(|enSkip|tick\(/.test(c) && !/getComputedStyle/.test(c)) return "page-side setup through the game's own functions (tab, render, newGame, close, tick); it invents no state";
  if (/document\.|getComputedStyle|getBoundingClientRect|elementFromPoint|G\.|members\(/.test(c)) return "page-side read of the screen or the game; read-only";
  if (c.length < 320 && !/await/.test(c)) return "predicate, projection or formatter on one value";
  return null;
};
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), par = parentOf(t); let disp = "reviewed-no-finding", extra = {}, ev;
  if (BY[t.name]) ev = BY[t.name];
  else if (/^async \(scn\) => \{\s*const SKIP/.test(s)) ev = BY.explore;
  else if (/^async \(tab, extra\) => \{ while \(errs\.length\)/.test(s)) ev = BY.flush;
  else if (/^async \(tab, extra\) => \{ for \(const d of await auditImages/.test(s)) ev = par === "dialogs" ? "the dialog's audit pass: images and the page audit, without the clipped and truncated checks (a drawer scrolls by design)." : BY.audit;
  else if (/^\(\) => page\.evaluate\(\(\) => \{ let g = \"\"/.test(s)) ev = BY.st;
  else if (/^\(\) => page\.evaluate\(\(\) => \{ const e = document\.getElementById\("tip"\)/.test(s)) ev = BY.readTip;
  else if (/^\(\) => page\.evaluate\(\(\) => \(\{ h:/.test(s)) ev = BY.step;
  else if (/^async \(\) => \{ const b = await page\.\$\("button:text-is/.test(s)) ev = BY.back;
  else if (/^async \(name, code, closer\) =>/.test(s)) ev = BY.open;
  else if (/^d => \{ dlgs\+\+/.test(s)) ev = BY.onDlg;
  else if (/^async function record|^async function record\(/.test(s)) ev = BY.record;
  else if (/^\(\.\.\.a\) => \{ if \(!quiet\)/.test(s)) ev = BY.log;
  else if (/^\(s\)=>log\(/.test(s)) ev = BY.phase;
  else if (/^\(tab, w, extra\) => `Open index\.html/.test(s)) ev = BY.repro;
  else if (/^\(check, sev, msg, ctx, sel\) =>/.test(s)) ev = BY.addSimple;
  else if (/^\(c, t\) => `<svg/.test(s)) ev = BY.svg;
  else if (/^\(a, b\) => a - b$/.test(s)) ev = "ascending order of the window widths in a finding.";
  else if (/^x => x !== f\.views\.values\(\)\.next\(\)\.value$/.test(s)) ev = "the other widths a finding was seen at, besides the first.";
  else if (/^f => \{ const v = \[\.\.\.f\.views\]/.test(s)) ev = "final form of a finding: the count and sample texts and the other widths are appended to the message; the internal sets are dropped.";
  else if (/^\(\[s\]\) => \{ try \{ const e = document\.querySelector/.test(s)) ev = "outlines the offending element and scrolls it to the centre before its screenshot (page-side, cosmetic, errors swallowed because the screenshot is evidence, not a verdict).";
  else if (/^e => \[\{ check: "gui\.runner"/.test(s)) ev = "a failing page audit becomes a gui.runner info finding, never a silent pass.";
  else if (/^t => audit\(t\)$|^async t => \{ await audit\(t\)/.test(s)) ev = "the wizard's audit hook: " + (/actionable/.test(s) ? "the screen audit and the actionability probe" : "the screen audit") + " on each wizard step.";
  else if (/^async \(\) => \{\s*const imgs/.test(s)) ev = "page-side body of auditImages: collects the visible images, forces the unloaded ones to decode and returns the failures.";
  else if (/^i => \{\s*const r=i\.getBoundingClientRect/.test(s)) ev = "an image is judged only when it has a box over 1x1 pixel and is neither display:none nor hidden (inside auditImages).";
  else if (/^i=>!i\.complete\|\|!i\.naturalWidth$/.test(s)) ev = "the images that have not loaded or decoded to pixels (inside auditImages).";
  else if (/^async i=>\{\s*const src=/.test(s)) ev = "one image: switch to eager loading, race decode() against the shared five-second timer, require decoded pixels; return a high gui.image finding with the source on failure; always clear the timer and restore the loading attribute on a connected node (inside auditImages).";
  else if (/^\(\)=>reject\(Error\("decode timeout"\)\)$|^\(_,reject\)=>\{timer=/.test(s)) ev = "the five-second decode bound: rejects with 'decode timeout', so a stuck image is a finding, not a hang (inside auditImages).";
  else { const sh = SHAPE(s); if (!sh) throw new Error("no rule for " + one(s, 120) + " (in " + par + ")"); ev = `closure in ${par}: ${sh}.`; }
  if (t.name === "st") { disp = "defect"; extra = { nextAction: "None: repaired in this branch. An unreadable game state is reported as bad:true and sameView() answers null, so it is counted (and said in the coverage line) instead of being compared as always different. tests/qa-lab.test.js pins sameView.", status: "fixed" }; }
  else if (/^async \(scn\) => \{\s*const SKIP/.test(s)) { disp = "improvement"; extra = { nextAction: "None: the explorer's skip list, the 200-control cap and the six-finding cap of the reachability probe are now listed in the report's limits, and a state that could not be read is counted.", status: "fixed" }; }
  else if (t.name === "keyboard" || t.name === "sig") { disp = "improvement"; extra = { nextAction: "Delete the dead loop (one synthetic Tab keydown, then break) and the unused `sig` and `sigHelp` from keyboard(); the real focus walk below them does the work. No behaviour changes, so a regression test is the existing keyboard-reach audit.", status: "open" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch018.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "018", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
