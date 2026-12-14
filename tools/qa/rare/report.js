"use strict";
// node tools/qa/rare/report.js --audit=qa-report/rare/audit-probe [--out=file.json]
// Reads the audit careers (audit.js) and reports: dominant strategies, election realism, inert decisions, progression, repetition and diagnostic findings.
const fs = require("node:fs"), path = require("node:path");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const GENES = require("./persona").GENES;
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, r2 = x => x == null ? null : Math.round(x * 100) / 100;
const corr = (x, y) => { const n = x.length; if (n < 5) return null; const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return b && c ? a / Math.sqrt(b * c) : 0; };
function report(dir) {
  const isl = fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
  const C = isl.flatMap(i => i.careers.map(c => ({ ...c, st: i.spec.st }))), R = {};
  const outcome = c => { const last = c.tl[c.tl.length - 1] || []; const offs = c.tl.map(t => t[0]); return { top: Math.max(-1, ...offs.map(o => ({ "-1": -1, 0: 1, 3: 2, 4: 3, 5: 4, 1: 4.6, 2: 6 })[o] ?? 0)), laws: last[2] || 0, ap: last[1] || 0, out: offs.filter(o => o < 0).length, ends: last[0], won: c.el.filter(e => e.w).length, races: c.el.length }; };
  const O = C.map(outcome); R.careers = C.length; R.kinds = { persona: C.filter(c => c.kind === "persona").length, bot: C.filter(c => c.kind === "bot").length };
  // 1. dominant strategies: how strongly does one persona gene predict outcomes
  const P = C.map((c, i) => ({ c, o: O[i] })).filter(x => x.c.genes);
  R.geneEffects = GENES.map((g, gi) => ({ gene: g, top: r2(corr(P.map(x => x.c.genes[gi]), P.map(x => x.o.top))), laws: r2(corr(P.map(x => x.c.genes[gi]), P.map(x => x.o.laws))), ap: r2(corr(P.map(x => x.c.genes[gi]), P.map(x => x.o.ap))), winRate: r2(corr(P.filter(x => x.o.races).map(x => x.c.genes[gi]), P.filter(x => x.o.races).map(x => x.o.won / x.o.races))) }));
  const byWho = {}; C.filter(c => c.kind === "bot").forEach((c, i) => { const o = outcome(c), w = byWho[c.who] = byWho[c.who] || { n: 0, top: [], laws: [], ap: [], won: 0, races: 0 }; w.n++; w.top.push(o.top); w.laws.push(o.laws); w.ap.push(o.ap); w.won += o.won; w.races += o.races; });
  R.bots = Object.fromEntries(Object.entries(byWho).map(([k, v]) => [k, { n: v.n, top: r2(mean(v.top)), laws: r2(mean(v.laws)), approval: r2(mean(v.ap)), winRate: v.races ? r2(100 * v.won / v.races) : null }]));
  // 2. election realism
  const E = C.flatMap(c => c.el.map(e => ({ ...e, kind: c.kind, who: c.who, genes: c.genes })));
  const byK = {}; for (const e of E) { const k = e.k, x = byK[k] = byK[k] || { n: 0, w: 0, sh: [], big: 0 }; x.n++; x.w += e.w; x.sh.push(e.sh); if (e.sh >= 70) x.big++; }
  R.elections = Object.fromEntries(Object.entries(byK).map(([k, v]) => [k, { races: v.n, winPct: r2(100 * v.w / v.n), meanShare: r2(mean(v.sh.filter(s => s != null))), landslidePct: r2(100 * v.big / v.n) }]));
  const lowEffort = P.filter(x => x.c.genes[GENES.indexOf("camp")] < .25 && x.c.genes[GENES.indexOf("fund")] < .3 && x.o.races), hiEffort = P.filter(x => x.c.genes[GENES.indexOf("camp")] > .6 && x.o.races);
  const wr = a => a.length ? r2(100 * a.reduce((s, x) => s + x.o.won, 0) / a.reduce((s, x) => s + x.o.races, 0)) : null;
  R.effort = { lowEffortCareers: lowEffort.length, lowEffortWinPct: wr(lowEffort), highEffortCareers: hiEffort.length, highEffortWinPct: wr(hiEffort) };
  const idle = C.filter(c => c.who === "idle"); R.idle = { careers: idle.length, winPct: wr(idle.map(c => ({ o: outcome(c) }))) };
  // 3. inert decisions
  const D = isl.flatMap(i => i.decisions), dk = {};
  for (const d of D) { const x = dk[d.k] = dk[d.k] || { n: 0, inert1: 0, inert4: 0, opts: 0 }; x.n++; x.inert1 += d.inert1 ? 1 : 0; x.inert4 += d.inert4 ? 1 : 0; x.opts += d.n; }
  R.decisions = { total: D.length, inert4Pct: r2(100 * D.filter(d => d.inert4).length / Math.max(1, D.length)), inert1Pct: r2(100 * D.filter(d => d.inert1).length / Math.max(1, D.length)), byKind: Object.fromEntries(Object.entries(dk).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => [k, { n: v.n, inert4: v.inert4, inert1: v.inert1 }])) };
  // 4. progression
  R.progress = { careers: C.length, neverInOffice: C.filter(c => c.tl.every(t => t[0] < 0)).length, endOutOfOffice: C.filter(c => (c.tl[c.tl.length - 1] || [0])[0] < 0).length, outQuartersMean: r2(mean(O.map(o => o.out))), noLaws: O.filter(o => o.laws === 0).length, reachedFederal: O.filter(o => o.top >= 3).length, topHist: O.reduce((a, o) => (a[o.top] = (a[o.top] || 0) + 1, a), {}) };
  // 5. repetition and findings
  R.repetition = { meanUniqueRatio: r2(mean(C.map(c => c.repeat && c.repeat.ratio).filter(x => x != null))), worst: C.map(c => ({ who: c.who, r: c.repeat && c.repeat.ratio })).sort((a, b) => a.r - b.r).slice(0, 3) };
  const F = {}; for (const f of isl.flatMap(i => i.findings)) { const k = f.check + "|" + f.key.replace(/\d+/g, "#"); (F[k] = F[k] || { ...f, count: 0 }).count += f.count; }
  R.findings = Object.values(F).sort((a, b) => b.count - a.count); R.crashes = C.filter(c => c.crashed).map(c => ({ who: c.who, errors: c.errors.slice(0, 2) }));
  return R;
}
if (require.main === module) { const R = report(arg("audit", "qa-report/rare/audit-probe")); if (arg("out", "")) fs.writeFileSync(arg("out", ""), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1)); }
module.exports = { report };
