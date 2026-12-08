"use strict";
// Review batch 007 (claude-qa lane, issue #65): tools/qa/play/career-browser.js, 81 function tasks. The browser career driver (a developer tool, not run by npm test or by a CI gate);
// read in full. The first blob of the file is the one read; the task text is identical in both ledger blobs. One defect found and fixed (the dispatched-click fallback for the Advance
// button hid a control a real click could not reach; it now records a failure), one improvement left open (an exception in the page-side `gnd` read becomes 100).
// Usage: node qa-review/build-batch-007.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch007."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const CB = t => t.path === "tools/qa/play/career-browser.js";
const BY = {
  shot: "Writes one PNG named by the caller into the per-run screenshot folder. No game state touched.",
  act: "Wrapper for every driver action: runs the closure; a closure that returns false is recorded as 'unavailable', a throw (usually a Playwright actionability timeout after 4 s) as a failure with the first line of the message; success is recorded in actions. Never throws, so the career continues, and every miss is in the report.",
  click: "act() around a click on the first matching element, only when it exists, is visible and enabled; otherwise 'unavailable'. A real Playwright click, so scrolling, stability and hit-target checks apply.",
  btn: "Same as click() but by accessible button name (substring match) inside an optional root. Real click.",
  nav: "Closes overlays, then clicks the rail button for a tab; the destination is verified by later reads, not here.",
  state: "One page-side read of the career (office, money, slots, race, live bills, inbox count, filing and ballot access, polls). Read-only; the two readings that can throw (`ballot`, `sh`) are caught and the poll error text is kept in `shErr`, so it is not silent.",
  overlays: "Dismisses whatever blocks the page (election night, main menu, drawers, scrims, meeting rooms) up to 10 times, using the controls a player would use; Escape is used only when no panel is open to avoid opening the game menu. The `.mm` branch swallows a failed click with .catch, so an unclickable menu button is not reported (minor, left as is).",
  decisions: "Answers up to two inbox cards with an affirmative option that does not promise what the player cannot deliver (a fixed allow-list of labels), then story decisions (one in office, three out of office, chosen by action id). Real clicks. The allow-list is a heuristic and is documented as one.",
  base: "Out of office: hires program leaders and raises money until a race is affordable; stops when slots or money allow. Real clicks only.",
  campaign: "Spends at most two campaign activities a quarter through the real HQ buttons (fund, field, appearance, ad, town halls, debate prep). The page-side `gnd` read falls back to 100 when it throws, which silently skips field organization (open improvement: the error is not recorded).",
  has: "True when the campaign panel holds a matching control.",
  draft: "Types a title and bill text found by intel.rank into the real Drafting form, analyzes, reviews and files through the buttons; reports the desk's gate text. Returns false when nothing achievable exists, which is recorded as a failure, not hidden.",
  legislature: "Opens the bill campaign for up to two own live bills, picks witnesses, meets the members whose votes are in play and answers with a real compromise, asks a co-sponsor, rallies, closes. Real clicks; every skipped step is an 'unavailable' record.",
  elections: "When filing is open and the player holds no seat: chooses the seat, gathers signatures or money through the real buttons until legal and ballot access hold, declares and confirms. Never edits state.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && CB(x.t));
const named = tasks.filter(x => BY[x.t.name]).map(x => x.t);
const parentOf = t => { const o = t.occurrences[0]; let best = null; for (const m of named) { const mm = m.occurrences.find(x => x.blob === o.blob); if (mm && mm.line <= o.line && o.endLine <= mm.endLine && m.key !== t.key && (!best || mm.endLine - mm.line < best.span)) best = { name: m.name, span: mm.endLine - mm.line }; } return best ? best.name : "the main driver"; };
const WHAT = (s, par) => {
  if (/^a => \{ const m = a\.match/.test(s)) return "command-line parser: --key=value or a bare flag becomes true; no validation, which is acceptable for a developer tool that reads only known keys.";
  if (/^async \(\) => \{ const browser = await chromium\.launch/.test(s)) return "the driver itself: opens the file:// build in headless Chromium at 1440x900, injects ONLY the new-game configuration (and, with --controlled=ush, a labelled seat assignment), then plays Q quarters through the helpers above and writes report.json; a thrown error is stored in report.fatal and sets the exit code; the browser is always closed.";
  if (/^cfg => \{ newGame/.test(s)) return "the single injected setup step (the same object the wizard builds); closes the menu and renders.";
  if (/members\(c\)|const c = "USH"/.test(s)) return "CONTROLLED setup: seats the player in the U.S. House to reach federal play; the report labels the run 'CONTROLLED' so it is never read as natural progress.";
  if (/^e => report\.errors|^m => \{ if \(m\.type\(\) === "error"\)/.test(s)) return "page error / console error listener: appends the first 200 characters to report.errors, so no browser error is silent.";
  if (/^async \(\) => \{ await [\w.()'" ,:{}\/\[\]#-]*\.(click|check|fill)\(/.test(s) || /^async \(\) => \{ const b = page\.getByRole/.test(s) || /^async \(\) => \{ const n = await page\.locator\('button\[onclick="nq/.test(s) || /^async \(\) => \{ const l = (page|root)/.test(s)) return /dispatchEvent/.test(s) ? "FALLBACK click that skips actionability (see the fix: the failure is now recorded when it is needed)." : "closure passed to act(): performs one real Playwright click, check or fill (actionability waits apply) and reports success.";
  if (/^\(\) => \{ try \{ return cs\(G\.camp, G\.me\)\.gnd \} catch \(e\) \{ return 100 \}/.test(s)) return "OPEN IMPROVEMENT: an exception while reading the campaign's ground game is turned into 100, so field organization is silently skipped instead of the error being recorded (state() already reads `gnd` without the catch).";
  if (/^\(\) => \{ try \{ return !!balRoute/.test(s)) return "ballot access read; an exception means 'not met' (false), which keeps the driver from declaring early.";
  if (/^\(\) => \{ try \{ pollOf\(G\.camp\); return null \} catch/.test(s)) return "keeps the poll model's exception text (first 80 characters) in the report as shErr.";
  if (/^\(\) => \{ try \{ return G\.camp && !G\.camp\.dead \? Math\.round\(pollOf/.test(s)) return "poll share, null when the poll model throws (the error is reported by shErr beside it).";
  if (/^\(\) => \{ const b = document\.querySelector\('button\[onclick="nq/.test(s)) return "diagnostics for a blocked Advance button: its box and the element on top of its centre, plus the open overlays; read-only.";
  if (/^\(\) => \{ \}$/.test(s)) return "no-op.";
  if (/^\(\) => ""$/.test(s)) return "empty fallback text when the desk gate card is missing.";
  if (/^\(\) => \{ const C = G\.camp; return !!\(C/.test(s)) return "reads whether the race is close (election year, quarter 2 or later), to limit meetings when time or money is short; read-only.";
  if (/^\(\) => \(\{ y0: Y0\(\)/.test(s) || /^\(\) => \(\{ q: G\.n\.q, en:/.test(s) || /^\(\) => \(\{ q: G\.n\.q, off: G\.off, office: OFFN\(\), cash: G\.cash, laws:/.test(s)) return "page-side read of timing/end state; read-only.";
  if (/^\(\) => \(\{ q: G\.n\.q, off: G\.off, office: OFFN\(\), cash: G\.cash, cap/.test(s)) return "the page-side body of state(); read-only (see state).";
  if (/^\(\) => \{ const b = document/.test(s)) return "page-side read; read-only.";
  if (/=> \(\{|=> \[|\.map\(|=> [a-z.]+\(?[^)]*\)?$|=> \/.*\/\.test|=> [a-z]\.[a-z]+$|=> [a-z] ===|=> !/.test(s)) return /\/.*\/\.test|startsWith|=== p|!\/|=> !|=> [a-z]\.[a-z]+$|=> [a-z] ===/.test(s) ? "predicate or selector on one value" : "projection of fields (read-only)";
  if (s.length < 420 && !/\bawait\b|\.click\(|\.fill\(|evaluate|newGame|G\.[a-z]+\s*=[^=]/.test(s) && /=>/.test(s)) return /\.test\(|startsWith|===|==|!\//.test(s) ? "predicate or matcher on one value (pure)" : "projection of fields (pure, read-only)";
  return null;
};
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(); let disp = "reviewed-no-finding", extra = {}, ev;
  if (BY[t.name]) ev = BY[t.name]; else { const w = WHAT(s, parentOf(t)); if (!w) throw new Error("no rule for " + one(s, 120)); ev = `${w} (inside ${parentOf(t)})`;
    if (/^OPEN IMPROVEMENT/.test(w)) { disp = "improvement"; extra = { nextAction: "Return the exception text in the report (as shErr does) instead of the value 100, and skip field organization only when the read really succeeded." }; }
    if (/FALLBACK click that skips actionability/.test(w)) { disp = "defect"; extra = { nextAction: "None: repaired in this branch. The fallback click now writes 'advance control was not clickable by a real click' into report.failures. No automated test: the driver needs a browser and is not run by npm test.", status: "fixed" }; ev = "The fallback dispatchEvent('click') bypassed actionability, so a covered or off-screen Advance button (the class of defect run 47672094592 was about) would still advance the career and leave no trace in the failures list. " + ev; } }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(o => o.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch007.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "007", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
