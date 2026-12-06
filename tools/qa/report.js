"use strict";
// Structured reports: report.json (machine), REPORT.md (people and agents), report.html (browsable, filterable).
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const SEV = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
const sid = f => "QA-" + crypto.createHash("sha1").update(f.check + "|" + String(f.key).replace(/\d+/g, "#")).digest("hex").slice(0, 6);
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** repro command for a finding */
function reproCmd(f) {
  const c = f.cfg || (f.examples && f.examples[0] && f.examples[0].cfg), q = f.q != null ? f.q : (f.examples && f.examples[0] && f.examples[0].q);
  if (f.check.startsWith("prop.") && f.repro) return f.repro;
  if (f.check.startsWith("static.")) return "node tools/qa/qa.js static";
  if (f.check.startsWith("gui.")) return f.repro || "node tools/qa/qa.js gui --quick";
  if (f.check.startsWith("obs.")) return "node tools/qa/qa.js full --only-balance";
  if (f.check.startsWith("det.") || f.check.startsWith("save.migrate")) return "node tools/qa/qa.js determinism";
  if (!c || !c.strategy) return "node tools/qa/qa.js quick";
  return `node tools/qa/qa.js repro --strategy=${c.strategy} --st=${c.st} --pt=${c.pt} --sd=${c.sd}${q != null ? " --q=" + q : ""} --check=${f.check}`;
}

function annotate(findings, known) {
  return findings.map(f => {
    const mergeKey = String(f.key), k = (known || []).find(x => (x.check === f.check || (x.check.endsWith("*") && f.check.startsWith(x.check.slice(0, -1)))) && (!x.key || mergeKey.startsWith(x.key)));
    const root = (() => { try { const r = require("./diag/roots").rootOf(f); return r ? { id: r.id, title: r.title, status: r.status } : null; } catch (e) { return null; } })();
    return { ...f, root, id: sid(f), repro: f.repro || reproCmd(f), known: k ? { id: k.id, status: k.status || "open", note: k.note || "" } : null };
  });
}

/** For every triaged backlog entry: does this run still reproduce it? An entry with no hits is a candidate for removal, but only after a larger confirmation run (qa.js verify). */
function knownStatus(findings, known) {
  return (known || []).map(k => { const hits = findings.filter(f => f.known && f.known.id === k.id && f.check.startsWith(k.check.replace(/\*$/, "")) && (!k.key || String(f.key).startsWith(k.key))); const n = hits.reduce((a, f) => a + (f.count || 1), 0);
    return { id: k.id, check: k.check, key: k.key || "", findings: hits.length, occurrences: n, status: hits.length ? "reproduces" : "not seen in this run" }; });
}

function summarize(findings) {
  const s = { total: findings.length, new: 0, known: 0, bySeverity: {}, bySystem: {} };
  for (const f of findings) { s.bySeverity[f.sev] = (s.bySeverity[f.sev] || 0) + 1; s.bySystem[f.system] = (s.bySystem[f.system] || 0) + 1; if (f.known) s.known++; else s.new++; }
  return s;
}

/** "3 high, 5 medium": every severity that has findings, including an unranked one, which is named as such and never dropped from the line. */
function sevText(S) { return [...Object.keys(SEV), ...Object.keys(S.bySeverity).filter(k => !Object.prototype.hasOwnProperty.call(SEV, k))].filter(k => S.bySeverity[k]).map(k => `${S.bySeverity[k]} ${Object.prototype.hasOwnProperty.call(SEV, k) ? k : "unranked (" + k + ")"}`).join(", "); }

function md(rep) {
  const L = [], S = rep.summary;
  L.push(`# Republic QA report`, ``, `Mode **${rep.mode}** · ${rep.when} · ${rep.durationSec}s · commit \`${rep.commit}\` · ${rep.jobs} parallel jobs`, ``);
  L.push(`> Automated checks find contradictions, crashes and implausible numbers. They are **not** evidence that the game is enjoyable, balanced, fair or visually polished; those judgements need a human playtest (see docs/QA.md, "What this does not prove").`, ``);
  L.push(`**${S.total} findings**: ${S.new} new, ${S.known} already in the backlog. ` + sevText(S), ``);
  if (rep.coverage) { L.push(`## Coverage`, ``, rep.coverage.map(c => `- ${c}`).join("\n"), ``); }
  { const by = new Map(); for (const f of rep.findings) if (f.root) { const e = by.get(f.root.id) || { root: f.root, n: 0, ids: [] }; e.n += f.count || 1; e.ids.push(f.id); by.set(f.root.id, e); }
    if (by.size) { const RT = require("./diag/roots").ROOTS; L.push(`## Root causes`, ``, `Findings that share one defect. Fix the cause once; the symptoms disappear together.`, ``); for (const e of by.values()) { const r = RT.find(x => x.id === e.root.id); L.push(`### ${r.id} · ${r.title} (${r.status}; ${e.n} occurrences, ${e.ids.length} findings: ${e.ids.join(", ")})`, ``, r.cause, ``, `- **Where:** ${r.where.map(x => "`" + x + "`").join(", ")}`, `- **Evidence:** ${r.evidence}`, `- **Fix:** ${r.fix}`, `- **Backlog:** ${r.backlog.join(", ")}`, ``); } } }
  const sec = (title, list) => { if (!list.length) return; L.push(`## ${title}`, ``); for (const f of list) { L.push(`### ${f.id} · ${f.sev.toUpperCase()} · ${f.system} · ${f.title}`, ``, `- **Check:** \`${f.check}\`${f.count > 1 ? ` (seen ${f.count} times)` : ""}${f.known ? ` · **Known:** ${f.known.id} (${f.known.status})` : ""}`, `- **Expected:** ${f.expect}`, `- **Actual:** ${String(f.actual).slice(0, 600)}`);
      if (f.src && f.src.length) L.push(`- **Source:** ${f.src.map(s => "`" + s + "`").join(", ")}`);
      L.push(`- **Reproduce:** \`${f.repro}\``); if (f.examples && f.examples.length > 1) L.push(`- **Other occurrences:** ${f.examples.slice(1).map(e => (e.cfg ? [e.cfg.strategy, e.cfg.st, e.cfg.pt, e.cfg.sd].filter(Boolean).join("/") : "") + (e.q != null ? " q" + e.q : "")).join("; ")}`);
      if (f.screenshot) L.push(`- **Screenshot:** ${f.screenshot}`); if (f.fix) L.push(`- **Suggested remediation:** ${f.fix}`); if (f.controlled) L.push(`- **Scenario:** controlled (state was edited to reach a rare situation); confirm by natural play before treating as a player-visible defect.`); L.push(``); } };
  const real = rep.findings.filter(f => !f.extra || !f.extra.observation), obs = rep.findings.filter(f => f.extra && f.extra.observation);
  sec("New findings (not yet in the backlog)", real.filter(f => !f.known)); sec("Known findings (tracked in docs/BACKLOG.md)", real.filter(f => f.known)); sec("Gameplay observations (signals for human review, not defects)", obs);
  if (rep.table && rep.table.length) { L.push(`## Strategy comparison`, ``, `| Strategy | Runs | Quarters | Races won | Win % | Bills filed | Enacted | Decisions/yr (multi-option) | Slot use | Distinct text |`, `|---|---|---|---|---|---|---|---|---|---|`); for (const t of rep.table) L.push(`| ${t.strategy}${t.controlled ? " (controlled)" : ""} | ${t.runs} | ${t.quarters} | ${t.won}/${t.elections} | ${t.winRate} | ${t.billsFiled} | ${t.billsEnacted} | ${t.decisionsPerYear} (${t.multiPerYear}) | ${Math.round(t.slotUse * 100)}% | ${Math.round(t.uniqueText * 100)}% |`); L.push(``); }
  if (rep.backlog && rep.backlog.length) { L.push(`## Backlog items against this run`, ``, `| Item | Check | Key | Status | Occurrences |`, `|---|---|---|---|---|`, ...rep.backlog.map(b => `| ${b.id} | \`${b.check}\` | ${b.key ? "`" + b.key + "`" : ""} | ${b.status} | ${b.occurrences} |`), ``, `"Not seen" is not proof of a fix: it is a candidate for removal from tools/qa/known-issues.json once \`node tools/qa/qa.js verify\` confirms it on the wider matrix and the cause has been read in the source.`, ``); }
  if (rep.fixes && rep.fixes.length) { L.push(`## Verification of fixes`, ``, `Verdicts only say VERIFIED when the run played enough natural careers of the kinds that triggered the defect.`, ``, `| Item | Verdict | Evidence |`, `|---|---|---|`, ...rep.fixes.map(v => `| ${v.id} | **${v.verdict}** | ${v.detail} |`), ``); }
  if (rep.funnel) { L.push(`## Career bottlenecks`, ``, `Measured over ${rep.funnel.careers} natural careers (no state edits). Each rung-quarter is classified by the one obstacle that stood between the player and declaring for that office.`, ``, ...rep.funnel.lines.map(x => `- ${x}`), ``, rep.funnel.table, ``); }
  if (rep.perf) { const p = rep.perf; L.push(`## Performance`, ``, `${p.qps} quarters/s (${p.norm} normalized to a fixed CPU benchmark) · slowest 95th-percentile quarter ${p.p95} ms · heap ${p.heapMB} MB · rss ${p.rssMB} MB · compared with ${p.baselineRuns || 0} earlier runs on this machine.`, ``, `| Scenario | Quarters/s | p95 ms | Save KB | Late/early tick |`, `|---|---|---|---|---|`, ...(p.scenarios || []).map(x => `| ${x.s} | ${x.qps} | ${x.p95} | ${x.stateKB} | ${x.growth}× |`), ``); if (p.top && p.top.length) L.push(`Where the time goes (self time): ` + p.top.slice(0, 6).map(t => `\`${t.fn}\` ${t.ms} ms`).join(", "), ``); }
  if (rep.provenance) { const v = rep.provenance; L.push(`## Provenance`, ``, `Tested commit \`${v.short || rep.commit}\`${v.dirty ? " (working tree had uncommitted changes)" : ""} · game hash \`${v.gameHash}\` · QA-tool hash \`${v.qaHash}\` · machine ${v.machine ? v.machine.cpu + ", " + v.machine.cores + " cores, " + v.machine.ramGB + " GB, " + v.machine.os : "unknown"} · finished ${rep.finishedAt || rep.when}.`, ``); }
  if (rep.timings) { L.push(`## Time per stage`, ``, Object.entries(rep.timings).map(([k, v]) => `- ${k}: ${v}s`).join("\n"), ``); }
  L.push(`## Limits of this run`, ``, ...(rep.limits || []).map(x => `- ${x}`), ``);
  return L.join("\n");
}

function html(rep) {
  const S = rep.summary, col = { critical: "#ff6b6b", high: "#ff9f5a", medium: "#e8c14d", low: "#7fb0e8", info: "#9aa" };
  const card = f => `<details class="f ${f.known ? "known" : "new"}" data-sev="${f.sev}" data-sys="${esc(f.system)}"><summary><span class="sev" style="background:${col[f.sev]}">${f.sev}</span> <b>${esc(f.id)}</b> <span class="sys">${esc(f.system)}</span> ${esc(f.title)}${f.count > 1 ? ` <i>×${f.count}</i>` : ""}${f.known ? ` <span class="kn">known ${esc(f.known.id)}</span>` : ""}</summary>
<dl><dt>Check</dt><dd><code>${esc(f.check)}</code></dd><dt>Expected</dt><dd>${esc(f.expect)}</dd><dt>Actual</dt><dd>${esc(String(f.actual).slice(0, 800))}</dd>${f.src && f.src.length ? `<dt>Source</dt><dd>${f.src.map(s => `<code>${esc(s)}</code>`).join(" ")}</dd>` : ""}<dt>Reproduce</dt><dd><code>${esc(f.repro)}</code></dd>${f.fix ? `<dt>Remediation</dt><dd>${esc(f.fix)}</dd>` : ""}${f.controlled ? `<dt>Scenario</dt><dd>Controlled: state was edited to reach a rare situation; confirm by natural play.</dd>` : ""}${f.screenshot ? `<dt>Screenshot</dt><dd><a href="${esc(f.screenshot)}"><img src="${esc(f.screenshot)}" style="max-width:420px;border:1px solid #444"></a></dd>` : ""}</dl></details>`;
  const real = rep.findings.filter(f => !f.extra || !f.extra.observation), obs = rep.findings.filter(f => f.extra && f.extra.observation);
  return `<!doctype html><meta charset="utf-8"><title>Republic QA report</title><style>body{font:14px/1.45 system-ui,sans-serif;background:#10131a;color:#dde;margin:0;padding:24px 32px;max-width:1100px}h1,h2{font-weight:600}code{background:#1b2030;padding:1px 5px;border-radius:3px;font-size:12.5px}details.f{background:#171c28;border:1px solid #2a3145;border-radius:6px;margin:8px 0;padding:8px 12px}details.known{opacity:.78}summary{cursor:pointer}.sev{color:#111;border-radius:3px;padding:1px 7px;font-size:12px;font-weight:700;text-transform:uppercase}.sys{color:#9ab;font-size:12px;margin:0 6px}.kn{color:#9c9;font-size:12px}dl{display:grid;grid-template-columns:110px 1fr;gap:4px 12px;margin:10px 0 2px}dt{color:#89a}dd{margin:0}.warn{background:#2a2410;border:1px solid #6b5a1e;padding:10px 14px;border-radius:6px}table{border-collapse:collapse}td,th{border:1px solid #2a3145;padding:3px 9px;text-align:right}td:first-child,th:first-child{text-align:left}.bar button{margin-right:6px;background:#202637;color:#dde;border:1px solid #39425c;border-radius:4px;padding:3px 10px;cursor:pointer}</style>
<h1>Republic QA report</h1><p>Mode <b>${esc(rep.mode)}</b> · ${esc(rep.when)} · ${rep.durationSec}s · commit <code>${esc(rep.commit)}</code> · ${rep.jobs} parallel jobs</p>
<p class="warn">Automated checks find contradictions, crashes and implausible numbers. They are <b>not</b> evidence that the game is enjoyable, balanced, fair or visually polished; that needs a human playtest (docs/QA.md).</p>
<p><b>${S.total}</b> findings: ${S.new} new, ${S.known} known. ${sevText(S)}</p>
<div class="bar">Show: <button onclick="f('all')">all</button><button onclick="f('new')">new only</button><button onclick="f('critical')">critical</button><button onclick="f('high')">high</button></div>
${rep.coverage ? `<h2>Coverage</h2><ul>${rep.coverage.map(c => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
<h2>Findings</h2>${real.map(card).join("") || "<p>None.</p>"}<h2>Gameplay observations (signals, not defects)</h2>${obs.map(card).join("") || "<p>None.</p>"}
${rep.table && rep.table.length ? `<h2>Strategy comparison</h2><table><tr><th>Strategy</th><th>Runs</th><th>Quarters</th><th>Won</th><th>Win %</th><th>Filed</th><th>Enacted</th><th>Decisions/yr</th><th>Slot use</th><th>Distinct text</th></tr>${rep.table.map(t => `<tr><td>${esc(t.strategy)}${t.controlled ? " (controlled)" : ""}</td><td>${t.runs}</td><td>${t.quarters}</td><td>${t.won}/${t.elections}</td><td>${t.winRate}</td><td>${t.billsFiled}</td><td>${t.billsEnacted}</td><td>${t.decisionsPerYear} (${t.multiPerYear})</td><td>${Math.round(t.slotUse * 100)}%</td><td>${Math.round(t.uniqueText * 100)}%</td></tr>`).join("")}</table>` : ""}
${rep.backlog && rep.backlog.length ? `<h2>Backlog items against this run</h2><table><tr><th>Item</th><th>Check</th><th>Key</th><th>Status</th><th>Occurrences</th></tr>${rep.backlog.map(b => `<tr><td>${esc(b.id)}</td><td><code>${esc(b.check)}</code></td><td>${esc(b.key)}</td><td>${esc(b.status)}</td><td>${b.occurrences}</td></tr>`).join("")}</table>` : ""}
${rep.funnel ? `<h2>Career bottlenecks</h2><p>${rep.funnel.careers} natural careers. ${esc(rep.funnel.lines[1] || rep.funnel.lines[0] || "")}</p><ul>${rep.funnel.lines.map(x => `<li>${esc(x)}</li>`).join("")}</ul><pre>${esc(rep.funnel.table)}</pre>` : ""}
${rep.perf ? `<h2>Performance</h2><p>${rep.perf.qps} quarters/s (${rep.perf.norm} normalized) · p95 ${rep.perf.p95} ms · heap ${rep.perf.heapMB} MB</p><table><tr><th>Scenario</th><th>Quarters/s</th><th>p95 ms</th><th>Save KB</th><th>Late/early</th></tr>${(rep.perf.scenarios || []).map(x => `<tr><td>${esc(x.s)}</td><td>${x.qps}</td><td>${x.p95}</td><td>${x.stateKB}</td><td>${x.growth}×</td></tr>`).join("")}</table>` : ""}
${rep.provenance ? `<h2>Provenance</h2><p>commit <code>${esc(rep.provenance.short || rep.commit)}</code>${rep.provenance.dirty ? " (uncommitted changes)" : ""} · game hash <code>${esc(rep.provenance.gameHash)}</code> · QA hash <code>${esc(rep.provenance.qaHash)}</code> · ${esc(rep.provenance.machine ? rep.provenance.machine.cpu + ", " + rep.provenance.machine.cores + " cores" : "")}</p>` : ""}
<h2>Limits of this run</h2><ul>${(rep.limits || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
<script>function f(m){document.querySelectorAll('details.f').forEach(d=>{d.style.display=(m=='all'||(m=='new'&&d.classList.contains('new'))||d.dataset.sev==m)?'':'none'})}</script>`;
}

function write(dir, rep) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "report.json"), JSON.stringify(rep, null, 1));
  fs.writeFileSync(path.join(dir, "REPORT.md"), md(rep));
  fs.writeFileSync(path.join(dir, "report.html"), html(rep));
}
/** The finding for "the graphical stage could not run". A run that was asked for graphics (--gui) and silently got none used to pass with an info note;
 *  when graphics were explicitly required it is a high finding, so the gate cannot be green without having looked at the game. */
function guiUnavailable(message, required) {
  const m = String(message || "unknown error");
  return { check: "gui.runner", key: "runner", system: "harness", sev: required ? "high" : "info", title: "Graphical checks could not run", expect: "Playwright and Chromium are installed.", actual: m.slice(0, 300), src: [], fix: "Install Playwright (see docs/QA.md, 'Graphical checks').", cfg: null, q: null, label: "gui", extra: null };
}
/** does this list of findings fail a gate whose worst allowed severity rank is `lim` (0 critical … 3 low)? Known issues and observations never do. */
function failsGate(findings, lim) { return findings.some(f => !f.known && !(f.extra && f.extra.observation) && (!Object.prototype.hasOwnProperty.call(SEV, f.sev) || SEV[f.sev] <= lim)); }
// A finding whose severity is not one of SEV (a typo such as "hihg", or a missing field) used to compare as `undefined <= lim`, which is false, so it could never fail the gate.
// An unrankable finding now fails every gate: a broken finding is never a clean pass (tests/qa-fail-on.test.js).
module.exports = { sevText, failsGate, knownStatus, annotate, summarize, write, md, html, sid, reproCmd, SEV, guiUnavailable };
