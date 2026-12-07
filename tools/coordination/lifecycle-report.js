#!/usr/bin/env node
"use strict";
// Completion reporting that cannot be fooled by a quiet AI. `node tools/coordination/lifecycle-report.js <actor> <pilot-root> --registry=<registry.json> [--now=ISO]`
//
// Two different kinds of fact are kept apart:
//   ACTIVITY   what the local hooks saw: a session started, an AI turn ended (Stop), a turn failed (StopFailure), a session ended. A turn ends whenever the model stops talking,
//              whether the work is done, stuck, abandoned or waiting for a person. This is never evidence about a task.
//   COMPLETION what the registry can prove about a task the actor holds: exact-revision evidence of the kinds a machine must produce, read from GitHub (a typed result does not count),
//              independent review, no blocker. The same `testingGate` / `acceptGate` rules the registry itself uses.
// A task is reported as "completed" only when it is accepted AND the accept gate passes now; as "tested" only when its required evidence passes on its current revision.
// Everything else is "not complete", with the reason, and a turn that ended while a task is still open is called out as exactly that. Read-only; no network; advisory.
const fs = require("node:fs"), path = require("node:path");
const G = require("./gates"), P = require("./session-pilot");
const STATEMENT = "An ended AI turn or session is not a completed assignment. Completion is reported only from exact-revision evidence in the registry.";

function classify(reg, t) {
  const typed = G.evidenceStatus(t, reg), machine = G.evidenceStatus(t, reg, { githubOnly: G.AUTOMATED });
  if (t.status === "accepted") { const g = G.acceptGate(reg, t); return g.ok ? { class: "completed", why: ["accepted; accept gate passes on revision " + String(t.revision).slice(0, 12)] } : { class: "not-complete", why: ["marked accepted but the accept gate fails now: " + g.problems[0]] }; }
  if (t.revision && machine.ok && !machine.failing.length) return { class: "tested", why: ["required evidence passes on revision " + String(t.revision).slice(0, 12) + "; independent review and acceptance still pending"] };
  const why = [];
  if (!t.revision) why.push("no revision recorded"); else why.push(`status ${t.status}`);
  for (const k of machine.failing) why.push(k + " evidence failed"); for (const k of machine.pending) why.push(k + " evidence still pending");
  for (const k of machine.missing) why.push(typed.missing.includes(k) ? `no ${k} evidence for the current revision` : `${k} evidence was typed by a person, not read from GitHub`);
  return { class: machine.failing.length ? "tests-failing" : "not-complete", why: why.slice(0, 5) };
}

function build({ actor, lane, registry, now = new Date().toISOString() }) {
  const n = Date.parse(now), tasks = [], warnings = [], turnEnds = (lane.records || []).filter(r => r.event === "Stop" || r.event === "SessionEnd" || r.event === "StopFailure").map(r => ({ at: r.at, event: r.event }));
  if (lane.invalid) warnings.push(`${lane.invalid} unreadable activity record(s) ignored`);
  for (const t of Object.values(registry.tasks || {})) {
    if (t.owner !== actor || t.status === "queued") continue;
    const c = classify(registry, t), since = t.lease && Date.parse(t.lease.since || t.lease.at || 0) || 0;
    const ended = turnEnds.filter(e => Date.parse(e.at) >= since).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0] || null;
    const row = { id: t.id, status: t.status, revision: t.revision ? String(t.revision).slice(0, 12) : null, completion: c.class, why: c.why, lastActivityEnd: ended };
    if (ended && c.class !== "completed") row.note = `The AI ${ended.event === "SessionEnd" ? "session" : "turn"} ended ${ended.at} but this task is ${c.class === "tested" ? "tested, not accepted" : "not complete"}: do not report it as done.`;
    if (t.lease && Date.parse(t.lease.expires) < n && c.class !== "completed") row.warn = "lease expired";
    tasks.push(row);
  }
  const sessions = (lane.sessions || []).map(s => ({ ...s, state: s.ended ? "session-ended" : s.failedTurnAt && (!s.lastTurnEnded || s.failedTurnAt > s.lastTurnEnded) ? "last-turn-failed" : s.lastTurnEnded ? "between-turns-or-open" : s.started ? "started" : "unknown" }));
  const counts = { completed: 0, tested: 0, "not-complete": 0, "tests-failing": 0 }; for (const t of tasks) counts[t.completion]++;
  return { schema: "republic.coordination.lifecycle/1", actor, generatedAt: new Date(n).toISOString(), advisory: true, authorizes: false, assurance: "self-asserted", statement: STATEMENT, sessions, tasks, counts, warnings };
}
function main() {
  const a = process.argv.slice(2), pos = a.filter(x => !x.startsWith("--")), opt = Object.fromEntries(a.filter(x => x.startsWith("--")).map(x => { const [k, ...v] = x.slice(2).split("="); return [k, v.join("=") || true]; }));
  if (pos.length < 2 || !opt.registry) { console.error("usage: lifecycle-report.js <actor> <absolute pilot root> --registry=<registry.json> [--now=ISO]"); process.exit(2); }
  const lane = P.readRecords(path.resolve(pos[1]), pos[0]), registry = JSON.parse(fs.readFileSync(path.resolve(opt.registry), "utf8"));
  console.log(JSON.stringify(build({ actor: pos[0], lane, registry, now: opt.now && opt.now !== true ? opt.now : undefined }), null, 2));
}
if (require.main === module) try { main(); } catch (e) { console.error(e.message); process.exit(1); }
module.exports = { build, classify, STATEMENT };
