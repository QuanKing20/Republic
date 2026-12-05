"use strict";
// Hybrid playtesting scorecard. A local vision model driving the real page produces a sanitized report (schema 1, tools/qa/local-vision-report.js, published on the
// qa-local-reports branch as latest.json). One number cannot say whether that run was good, because five different things are mixed in it. This reads the report and
// separates them, and sets the gameplay result against deterministic reference runs measured on the same engine (idle, the existing scripted grassroots player, and the
// advisor-guided agent of lab/advisor-agent.js), so that "still a private citizen after 38 quarters" can be read as what it is.
//   1. autonomous model decisions   what the model chose on its own, and whether the choices did anything
//   2. scripted assistance          what the harness chose for it (assisted and recovery actions; the advisor, when a report says it was used)
//   3. gameplay outcomes            the career the run produced, against the references
//   4. interface coverage           which game handlers the run exercised, and which it never touched
//   5. visual defects               browser errors in the run, and the latest graphical audit, which the model run does not replace
const fs = require("fs"), path = require("path"), cp = require("child_process");
const HANDLER_AREAS = { career: ["cdAsk", "cdFile", "cdCancel", "cdSel", "balDrive"], campaign: ["fund", "outreach", "prepDebate", "appear", "fieldBuy"], decisions: ["sxDo", "inboxAct"], world: ["openPro", "platToggle", "platSet"], time: ["nq"], navigation: ["tab"] };

function load(spec) {
  if (spec && fs.existsSync(spec)) return JSON.parse(fs.readFileSync(spec, "utf8"));
  const out = cp.execFileSync("git", ["show", "origin/qa-local-reports:latest.json"], { encoding: "utf8", cwd: path.join(__dirname, "..", "..", "..") }); return JSON.parse(out);
}
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;

function score(r, refs, gui) {
  const acts = r.actions || 0, assisted = r.assistedActions || 0, rec = r.recoveryActions || 0, auto = Math.max(0, acts - assisted - rec), fails = {};
  for (const f of r.recentFailures || []) fails[f.category] = (fails[f.category] || 0) + 1;
  const src = {}; for (const a of r.recentActions || []) { const k = a.source || "?"; (src[k] = src[k] || { n: 0, changed: 0 }); src[k].n++; if (a.changed) src[k].changed++; }
  const used = Object.entries(r.handlerCounts || {}), hit = used.filter(([, n]) => n > 0).map(([k]) => k), miss = used.filter(([, n]) => !n).map(([k]) => k);
  const area = Object.fromEntries(Object.entries(HANDLER_AREAS).map(([k, hs]) => { const have = hs.filter(h => h in (r.handlerCounts || {})), n = have.filter(h => r.handlerCounts[h] > 0).length; return [k, { used: n, of: have.length, never: have.filter(h => !r.handlerCounts[h]) }]; }));
  const c = r.career || {}, ref = refs && refs.citizen;
  const out = {
    revision: r.revision, model: r.model, state: r.state, quarters: c.quarter, actions: acts,
    autonomous: { actions: auto, changedRate: pct(r.changedActions, acts), novelRate: pct(r.novelActions, acts), distinctStates: r.distinctObservedStates, modelErrors: r.modelErrors, actionFailures: r.actionFailures, failureKinds: fails, medianInferenceMs: r.medianInferenceMs, bySource: src },
    assistance: { assisted, recovery: rec, sharePct: pct(assisted + rec, acts), advisor: r.advisor ? r.advisor : null },
    outcome: { office: c.office, quarter: c.quarter, campaign: c.campaign, filing: c.filing, home: c.home, quarterAdvances: r.quarterAdvances, actionsPerQuarter: c.quarter ? +(acts / c.quarter).toFixed(1) : null },
    coverage: { handlersUsed: hit.length, handlersKnown: used.length, never: miss, areas: area, scroll: r.scrollActions },
    visual: { browserErrors: r.browserErrors, graphicalAudit: gui || null } };
  if (ref && c.office === "Private citizen") out.outcome.vsReference = { idleCareers: ref.idle.length, idleInOffice: ref.idle.filter(x => x != null).length, advisorFirstOfficeQuarter: ref.advisor, grassrootsFirstOfficeQuarter: ref.grassroots, behind: ref.advisor.filter(x => x != null).length ? c.quarter >= Math.min(...ref.advisor.filter(x => x != null)) : null };
  else if (ref) out.outcome.vsReference = { note: "the run holds an office; compare its office and quarter with the reference careers", advisorFirstOfficeQuarter: ref.advisor };
  return out;
}

function lines(s) {
  const L = [`Hybrid playtest scorecard: ${s.model || "model ?"} on revision ${String(s.revision || "?").slice(0, 7)}, ${s.actions} actions, quarter ${s.quarters}, run state ${s.state}`];
  const a = s.autonomous; L.push(`1 AUTONOMOUS DECISIONS  ${a.actions} actions chosen by the model; ${a.changedRate}% changed what the screen showed, ${a.novelRate}% were new; ${a.distinctStates} distinct states seen; model errors ${a.modelErrors}, failed actions ${a.actionFailures}${Object.keys(a.failureKinds).length ? " (" + Object.entries(a.failureKinds).map(([k, v]) => k + " x" + v).join(", ") + ")" : ""}; median reply ${a.medianInferenceMs} ms`);
  const srcs = Object.entries(a.bySource); if (srcs.length) L.push("                        recent actions by source: " + srcs.map(([k, v]) => `${k} ${v.n} (${pct(v.changed, v.n)}% changed)`).join(", "));
  const b = s.assistance; L.push(`2 SCRIPTED ASSISTANCE   ${b.assisted} assisted + ${b.recovery} recovery actions = ${b.sharePct}% of the run; advisor: ${b.advisor ? JSON.stringify(b.advisor) : "not used (report carries no advisor block)"}`);
  const o = s.outcome; L.push(`3 GAMEPLAY OUTCOME      ${o.office} after ${o.quarter} quarters (${o.quarterAdvances} advances, ${o.actionsPerQuarter} actions per quarter)${o.campaign ? ", campaign: " + o.campaign : ", no campaign"}`);
  if (o.vsReference) { const v = o.vsReference; L.push("                        " + (v.note || `reference careers on this engine: idle ${v.idleInOffice} of ${v.idleCareers} ever held office; advisor-guided citizens first held a seat at quarter ${v.advisorFirstOfficeQuarter.join(", ")}; the scripted grassroots player at ${v.grassrootsFirstOfficeQuarter.join(", ")}${v.behind ? "; THIS RUN IS BEHIND the fastest reference" : ""}`)); }
  const c = s.coverage; L.push(`4 INTERFACE COVERAGE    ${c.handlersUsed} of ${c.handlersKnown} game handlers exercised; by area: ${Object.entries(c.areas).map(([k, v]) => `${k} ${v.used}/${v.of}`).join(", ")}; never used: ${c.never.join(", ") || "none"}`);
  const v = s.visual; L.push(`5 VISUAL DEFECTS        browser errors in the run: ${v.browserErrors}; graphical audit: ${v.graphicalAudit ? `${v.graphicalAudit.findings} finding(s) in ${v.graphicalAudit.file}` : "not attached (run qa.js gui; a model run does not replace it)"}`);
  return L;
}

/** deterministic reference careers on THIS engine: how long a citizen takes to reach a seat when nothing is chosen (idle), with the existing grassroots script, and following the advisor */
function reference(opts = {}) {
  const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies"), { AdvisorAgent } = require("./advisor-agent"), Q = opts.q || 60, grid = opts.grid || [["OH", "R", 314], ["OH", "D", 1], ["TX", "R", 2], ["PA", "D", 3], ["CA", "D", 4], ["NY", "R", 5]];
  const run = (mode) => grid.map(c => { const S = STRATEGIES.grassroots, b = new Bot({ st: c[0], pt: c[1], sd: c[2], start: "citizen", se: "comp" }, { label: "ref-" + mode }); if (mode === "grassroots" && S.setup) S.setup(b); const ag = mode === "advisor" ? new AdvisorAgent(b) : null; let first = null;
    for (let i = 0; i < Q && !b.crashed; i++) { try { if (mode === "grassroots") S.quarter(b, i); else if (ag) ag.quarter(i); } catch (e) { b.exception("ref", e); } b.tick(); if (first === null && b.g.run("G.off") >= 0) first = i + 1; } return first; });
  return { engine: opts.engine || null, quarters: Q, careers: grid.map(c => c.join("/")), citizen: { idle: run("idle"), grassroots: run("grassroots"), advisor: run("advisor") } };
}
module.exports = { load, score, lines, reference, HANDLER_AREAS };
