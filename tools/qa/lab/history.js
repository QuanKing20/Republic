"use strict";
// History of QA results by tested commit. Every run leaves a small summary (a few KB, never the screenshots) in qa-report/history/ (git-ignored)
// and publish.js copies it to history/ on the qa-results branch, so any machine can compare any two commits.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../../..");
const dirLocal = () => path.join(ROOT, "qa-report", "history");

/** compact, comparable summary of a report */
function summarize(rep) {
  const real = (rep.findings || []).filter(f => !(f.extra && f.extra.observation));
  const by = {}; for (const f of real) { const k = f.check + "|" + String(f.key || "").replace(/\d+/g, "#").slice(0, 60); by[k] = { sev: f.sev, known: f.known ? f.known.id : null, n: f.count || 1, id: f.id }; }
  const strat = {}; for (const t of rep.table || []) strat[t.strategy] = { runs: t.runs, winPct: t.winPct, enacted: t.enacted, filed: t.filed };
  return { v: 1, mode: rep.mode, when: rep.when, durationSec: rep.durationSec, jobs: rep.jobs, prov: rep.provenance || null, summary: rep.summary || null, findings: by,
    perf: rep.perf ? { score: rep.perf.score, qps: rep.perf.qps, p95: rep.perf.p95, heapMB: rep.perf.heapMB, norm: rep.perf.norm } : null,
    strategies: strat, funnel: rep.funnel ? { careers: rep.funnel.careers, dominant: rep.funnel.dominant && rep.funnel.dominant[0] ? rep.funnel.dominant[0].blocker : null, lines: (rep.funnel.lines || []).slice(0, 3) } : null, coverage: (rep.coverage || []).slice(0, 3) };
}
const fileName = s => `${(s.prov && s.prov.startedAt || new Date().toISOString()).replace(/[:.]/g, "-").slice(0, 19)}_${(s.prov && s.prov.short) || "unknown"}_${s.mode}.json`;
function saveLocal(rep) { const s = summarize(rep); fs.mkdirSync(dirLocal(), { recursive: true }); const f = path.join(dirLocal(), fileName(s)); fs.writeFileSync(f, JSON.stringify(s)); return { file: f, name: path.basename(f), summary: s }; }
function readDir(dir) { const out = []; try { for (const f of fs.readdirSync(dir)) if (/\.json$/.test(f)) { try { out.push({ name: f, ...JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) }); } catch (e) { } } } catch (e) { } return out; }
/** local history plus (when asked) what is on origin/qa-results; entries are sorted oldest first */
function loadAll({ remote = false, remoteName = "origin", branch = "qa-results" } = {}) {
  const all = new Map(); for (const e of readDir(dirLocal())) all.set(e.name, e);
  if (remote) { try {
    cp.execFileSync("git", ["fetch", "--quiet", remoteName, branch], { cwd: ROOT, stdio: "ignore" });
    const names = cp.execFileSync("git", ["ls-tree", "--name-only", `${remoteName}/${branch}`, "history/"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(x => /\.json$/.test(x));
    for (const n of names) { const b = path.basename(n); if (all.has(b)) continue; try { all.set(b, { name: b, remote: true, ...JSON.parse(cp.execFileSync("git", ["show", `${remoteName}/${branch}:${n}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 25 })) }); } catch (e) { } }
  } catch (e) { } }
  return [...all.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
}
/** what changed between two summaries: findings that appeared/disappeared/changed count, and performance */
function diff(a, b) {
  const A = a.findings || {}, B = b.findings || {}, d = { appeared: [], resolved: [], changed: [], unchanged: 0 };
  for (const k of Object.keys(B)) if (!A[k]) d.appeared.push({ k, ...B[k] }); else if (A[k].n !== B[k].n && Math.abs(A[k].n - B[k].n) > Math.max(2, A[k].n * 0.5)) d.changed.push({ k, from: A[k].n, to: B[k].n, known: B[k].known }); else d.unchanged++;
  for (const k of Object.keys(A)) if (!B[k]) d.resolved.push({ k, ...A[k] });
  d.perf = a.perf && b.perf ? { qpsFrom: a.perf.qps, qpsTo: b.perf.qps, normFrom: a.perf.norm, normTo: b.perf.norm, change: a.perf.norm && b.perf.norm ? +((b.perf.norm / a.perf.norm - 1) * 100).toFixed(1) : null } : null;
  d.strategies = {}; for (const s of Object.keys(b.strategies || {})) if (a.strategies && a.strategies[s]) d.strategies[s] = { win: [a.strategies[s].winPct, b.strategies[s].winPct], enacted: [a.strategies[s].enacted, b.strategies[s].enacted] };
  return d;
}
function pick(all, ref, mode) { // ref: commit prefix, file name fragment, or "latest"/"previous"
  const L = all.filter(e => !mode || e.mode === mode); if (!L.length) return null;
  if (!ref || ref === "latest") return L[L.length - 1]; if (ref === "previous") return L[L.length - 2] || null;
  const m = L.filter(e => (e.prov && (e.prov.commit || "").startsWith(ref)) || e.name.includes(ref)); return m[m.length - 1] || null;
}
const show = e => e ? `${e.prov ? e.prov.short + (e.prov.dirty ? "+" : "") : "?"} ${e.when || ""} ${e.mode}` : "(none)";
function trend(all, mode, n = 12) { return all.filter(e => e.mode === mode).slice(-n).map(e => ({ commit: e.prov ? e.prov.short + (e.prov.dirty ? "+" : "") : "?", when: e.when, total: e.summary && e.summary.total, new: e.summary && e.summary.new, known: e.summary && e.summary.known, qps: e.perf && e.perf.qps, norm: e.perf && e.perf.norm, machine: e.prov && e.prov.machine && e.prov.machine.id })); }
module.exports = { summarize, saveLocal, loadAll, diff, pick, show, trend, dirLocal, readDir };
