"use strict";
// CH78 read-only comparative summary and parity analysis from raw JSON receipts.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
const rawDir = path.resolve(ROOT, arg.raw || "docs/ch78/raw"), outDir = path.resolve(ROOT, arg.out || "docs/ch78");
const STAGES = ["q64", "q160", "q450"];
const REVS = ["b355", "ch69", "ch74"], RUNTIMES = ["node22", "node26"];
const round = (x, n = 4) => x == null || !Number.isFinite(+x) ? null : +(+x).toFixed(n);
const median = a => { a = a.filter(x => Number.isFinite(+x)).map(Number).sort((x, y) => x - y); if (!a.length) return null; const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const range = a => { a = a.filter(x => Number.isFinite(+x)).map(Number); return a.length ? { min: round(Math.min(...a)), median: round(median(a)), max: round(Math.max(...a)), n: a.length } : null; };
const mean = a => { a = a.filter(x => Number.isFinite(+x)).map(Number); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
const pct = (a, f) => a.length ? +(100 * a.filter(f).length / a.length).toFixed(1) : null;

function loadStage(stage) {
  const p = path.join(rawDir, stage + "-runs.json");
  if (!fs.existsSync(p)) return null;
  const d = JSON.parse(fs.readFileSync(p, "utf8"));
  if (!d.panelSha256) throw Error("missing panelSha256 in " + p);
  return d;
}

function snapDiff(a, b) {
  if (!a || !b) return { same: false, q: null, keys: ["missing"] };
  const keys = a.snapKeys || Object.keys((a.snaps && a.snaps[0]) || {});
  const n = Math.min((a.snaps || []).length, (b.snaps || []).length);
  for (let i = 0; i < n; i++) {
    const x = a.snaps[i], y = b.snaps[i], diff = [];
    for (const k of keys) { const xv = x[k], yv = y[k]; if (JSON.stringify(xv) !== JSON.stringify(yv)) diff.push(k); }
    if (diff.length) return { same: false, q: x.q != null ? x.q : i + 1, keys: diff, left: Object.fromEntries(diff.map(k => [k, x[k]])), right: Object.fromEntries(diff.map(k => [k, y[k]])) };
  }
  if ((a.snaps || []).length !== (b.snaps || []).length) return { same: false, q: n + 1, keys: ["length"], left: (a.snaps || []).length, right: (b.snaps || []).length };
  return { same: true, q: null, keys: [] };
}

function rowMetrics(r, stage) {
  const f = r.final || {}, last = (r.snaps || [])[(r.snaps || []).length - 1] || {};
  const tail = (r.snaps || []).slice(-Math.min(100, (r.snaps || []).length));
  const ladder = f.ladder || {};
  const ladderLegal = Object.values(ladder).reduce((a, l) => a + (l.legal || 0), 0), ladderOpen = Object.values(ladder).reduce((a, l) => a + (l.open || 0), 0);
  const anyReady = Object.values(ladder).some(l => l.ready != null);
  const maxV = Math.max(0, ...Object.values(ladder).map(l => +l.vmax || 0));
  const high = Object.entries(ladder).filter(([, l]) => l.ready != null).map(([k, l]) => ({ rung: k, ready: l.ready }));
  const nonfinite = (r.errors || []).filter(e => /nonfinite/.test(e));
  const offs = (r.snaps || []).map(s => s.off); let seenOffice = false, outNow = false, reentryTrue = 0;
  for (const o of offs) { if (o >= 0) { if (seenOffice && outNow) reentryTrue++; seenOffice = true; outNow = false; } else outNow = true; }
  const funnelDeclared = Object.values(f.funnel || {}).filter(v => v && v.declared != null).length;
  const campKeys = [...new Set((r.snaps || []).map(s => s.camp).filter(Boolean))];
  return {
    reentryTrue, funnelDeclared, campNonSeat: campKeys.filter(k => k !== "seat").length, campKeys,
    crashed: !!r.crashed || !!r.dead, errors: (r.errors || []).length, nonfinite: nonfinite.length,
    heldFinal: last.held, heldMax: f.heldMax != null ? f.heldMax : Math.max(0, ...(r.snaps || []).map(s => s.held || 0)),
    cashFinal: f.cash != null ? f.cash : last.cash, ageFinal: f.age, offFinal: f.off != null ? f.off : last.off, top: f.top,
    won: f.won || 0, lost: f.lost || 0, elections: f.elections != null ? f.elections : (f.won || 0) + (f.lost || 0),
    declared: (f.declared || []).length, reentries: f.reentries || 0, offices: f.offices || [], wonOffices: f.wonOffices || [], lostOffices: f.lostOffices || [],
    ladderLegal, ladderOpen, anyReady, maxV: round(maxV, 3), readyRungs: high,
    billsFiled: f.bills && f.bills.filed, billsEnacted: f.bills && f.bills.enacted,
    prodFinal: last.prod, consRFinal: last.consR, uFinal: last.u, infFinal: last.inf, debtFinal: last.debt, defFinal: last.def, gdpFinal: last.gdp,
    uTailMean: mean(tail.map(s => s.u)), infTailMean: mean(tail.map(s => s.inf)), prodTailMean: mean(tail.map(s => s.prod)),
    repeatRatio: f.repeat && f.repeat.ratio, storyKinds: f.story && f.story.storyKinds, storyActed: f.story && f.story.storyActed, newsUnique: f.story && f.story.newsUnique,
    ms: r.ms, rssKb: r.mem && r.mem.rssKb, heapUsedKb: r.mem && r.mem.heapUsedKb, saveKb: r.save && r.save.kb,
    roundTripOk: !!(r.roundTrip && r.roundTrip.ok), roundTripSame: !!(r.roundTrip && r.roundTrip.same),
    invalidBounds: (last.held > 1) || (last.cash != null && last.cash < 0) || (last.age != null && (last.age <= 0 || last.age >= 95)) || nonfinite.length > 0,
  };
}

function groupStats(rows, stage) {
  const m = rows.map(r => rowMetrics(r, stage));
  const dist = key => range(m.map(x => x[key]));
  return {
    n: rows.length, crashed: m.filter(x => x.crashed).length, errors: m.reduce((a, x) => a + x.errors, 0), nonfinite: m.reduce((a, x) => a + x.nonfinite, 0),
    invalidBounds: m.filter(x => x.invalidBounds).length,
    heldFinalCount: pct(m, x => x.heldFinal === 1), heldAnyCount: m.filter(x => (x.offices || []).length > 0).length,
    heldMax: dist("heldMax"), winTotal: m.reduce((a, x) => a + x.won, 0), lossTotal: m.reduce((a, x) => a + x.lost, 0), electionTotal: m.reduce((a, x) => a + x.elections, 0),
    filedAny: m.filter(x => x.declared > 0 || x.funnelDeclared > 0).length, declaredTotal: m.reduce((a, x) => a + x.declared + x.funnelDeclared, 0), funnelDeclaredTotal: m.reduce((a, x) => a + x.funnelDeclared, 0), reentryAny: m.filter(x => x.reentryTrue > 0).length, campNonSeatAny: m.filter(x => x.campNonSeat > 0).length,
    ladderLegalTotal: m.reduce((a, x) => a + x.ladderLegal, 0), ladderOpenTotal: m.reduce((a, x) => a + x.ladderOpen, 0), readyAny: m.filter(x => x.anyReady).length,
    billsFiled: dist("billsFiled"), billsEnacted: dist("billsEnacted"), billsFiledTotal: m.reduce((a, x) => a + (x.billsFiled || 0), 0), billsEnactedTotal: m.reduce((a, x) => a + (x.billsEnacted || 0), 0),
    prod: dist("prodFinal"), consR: dist("consRFinal"), u: dist("uFinal"), inf: dist("infFinal"), debt: dist("debtFinal"), def: dist("defFinal"), gdp: dist("gdpFinal"),
    uTailMean: dist("uTailMean"), infTailMean: dist("infTailMean"),
    repeatRatio: dist("repeatRatio"), storyKinds: dist("storyKinds"), storyActed: dist("storyActed"), newsUnique: dist("newsUnique"),
    ms: dist("ms"), rssKb: dist("rssKb"), heapUsedKb: dist("heapUsedKb"), saveKb: dist("saveKb"),
    roundTripOk: m.filter(x => x.roundTripOk).length, roundTripSame: m.filter(x => x.roundTripSame).length,
  };
}

function paired(rowsA, rowsB, field) {
  const mapB = new Map(rowsB.map(r => [`${r.rev}|${r.runtime}|${r.job.id}`, r]));
  // rowsA and rowsB are keyed by runtime+job; compare same runtime/job for two revisions outside this function
  return mapB;
}

function analyze(stages) {
  const out = { schema: "republic-ch78-summary/1", method: "Read-only median/range/paired distributions across frozen panel; no pass/fail threshold invented.", stages: {}, parity: { sameRevisionRuntime: [], crossRevisionSameRuntime: [], crossRevision601: [] }, revisions: {}, drift: {} };
  const all = {};
  for (const stage of STAGES) {
    const d = stages[stage]; if (!d) continue;
    all[stage] = d;
    const rows = d.rows, fresh = rows.filter(r => r.job.kind === "fresh"), controls = rows.filter(r => r.job.kind !== "fresh");
    const S = { panelSha256: d.panelSha256, revisions: d.revisions, runtimes: d.runtimes, totalRows: rows.length, freshRows: fresh.length, controlRows: controls.length, groups: {}, pairedDeltas: {}, parity: {} };
    for (const rev of REVS) for (const runtime of RUNTIMES) {
      S.groups[`${rev}/${runtime}/fresh`] = groupStats(fresh.filter(r => r.rev === rev && r.runtime === runtime), stage);
      S.groups[`${rev}/${runtime}/controls`] = groupStats(controls.filter(r => r.rev === rev && r.runtime === runtime), stage);
    }
    // Paired deltas by revision pair on same runtime + job id (fresh only, plus 601 separately).
    const pairs = [["b355", "ch69"], ["b355", "ch74"], ["ch69", "ch74"]];
    for (const [a, b] of pairs) for (const runtime of RUNTIMES) {
      const A = rows.filter(r => r.rev === a && r.runtime === runtime), B = rows.filter(r => r.rev === b && r.runtime === runtime);
      const bm = new Map(B.map(r => [r.job.id, r]));
      const fs = A.filter(r => r.job.kind === "fresh" && bm.has(r.job.id)).map(r => {
        const x = rowMetrics(r, stage), y = rowMetrics(bm.get(r.job.id), stage);
        return { id: r.job.id, prod: y.prodFinal - x.prodFinal, u: y.uFinal - x.uFinal, debt: y.debtFinal - x.debtFinal, won: y.won - x.won, lost: y.lost - x.lost, declared: y.declared - x.declared, enacted: (y.billsEnacted || 0) - (x.billsEnacted || 0), held: (y.heldFinal || 0) - (x.heldFinal || 0) };
      });
      const sum = k => ({ median: round(median(fs.map(z => z[k]))), min: round(Math.min(...fs.map(z => z[k]))), max: round(Math.max(...fs.map(z => z[k]))), nonzero: fs.filter(z => Math.abs(z[k]) > 1e-12).length, n: fs.length });
      S.pairedDeltas[`${a}->${b}/${runtime}`] = { prod: sum("prod"), u: sum("u"), debt: sum("debt"), won: sum("won"), lost: sum("lost"), declared: sum("declared"), enacted: sum("enacted"), held: sum("held") };
    }
    // Parity: same revision, node22 vs node26, every job (fresh + controls).
    for (const rev of REVS) {
      const rowsRev = rows.filter(r => r.rev === rev), byJob = new Map(); for (const r of rowsRev) { if (!byJob.has(r.job.id)) byJob.set(r.job.id, {}); byJob.get(r.job.id)[r.runtime] = r; }
      const diffs = [];
      for (const [id, pair] of byJob) {
        if (!pair.node22 || !pair.node26) { diffs.push({ id, missing: true }); continue; }
        const d = snapDiff(pair.node22, pair.node26);
        if (!d.same) diffs.push({ id, kind: pair.node22.job.kind, q: d.q, keys: d.keys, left: d.left, right: d.right });
      }
      S.parity[`${rev}/node22-vs-node26`] = { jobs: byJob.size, differingJobs: diffs.length, diffs };
      out.parity.sameRevisionRuntime.push({ stage, rev, jobs: byJob.size, differingJobs: diffs.length, diffs });
    }
    // Cross revision same runtime (first difference), fresh + 601; compare each pair.
    for (const runtime of RUNTIMES) for (const [a, b] of pairs) {
      const A = rows.filter(r => r.rev === a && r.runtime === runtime), B = rows.filter(r => r.rev === b && r.runtime === runtime), bm = new Map(B.map(r => [r.job.id, r]));
      let same = 0; const diffs = [];
      for (const r of A) { const rb = bm.get(r.job.id); if (!rb) continue; const d = snapDiff(r, rb); if (d.same) same++; else diffs.push({ id: r.job.id, kind: r.job.kind, q: d.q, keys: d.keys }); }
      const rec = { stage, runtime, pair: `${a}->${b}`, compared: A.length, identical: same, differingJobs: diffs.length, firstDiffs: diffs.slice(0, 8) };
      out.parity.crossRevisionSameRuntime.push(rec);
      if (stage === "q450" || stage === "q64") {
        const c = diffs.find(x => x.id === "c601"); if (c) out.parity.crossRevision601.push({ stage, runtime, pair: `${a}->${b}`, ...c });
      }
    }
    out.stages[stage] = S;
  }
  // Collapse revision-level distribution across runtimes for fresh rows (Node22 and Node26 separately already in groups).
  for (const rev of REVS) {
    const pieces = {};
    for (const stage of Object.keys(out.stages)) {
      const rows = all[stage].rows.filter(r => r.rev === rev && r.runtime === "node26" && r.job.kind === "fresh");
      pieces[stage] = groupStats(rows, stage);
    }
    out.revisions[rev] = pieces;
  }
  return out;
}

if (require.main === module) {
  const stages = {}; for (const s of STAGES) stages[s] = loadStage(s);
  const result = analyze(stages);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify(result, null, 1));
  const csv = ["stage,rev,runtime,group,n,crashed,errors,nonfinite,invalidBounds,heldAny,filedAny,declaredTotal,funnelDeclaredTotal,reentryAny,campNonSeatAny,readyAny,winTotal,lossTotal,billsFiledTotal,billsEnactedTotal,prodMedian,uMedian,infMedian,debtMax,saveKbMedian,msMedian,roundTripSame"];
  for (const stage of STAGES) { if (!result.stages[stage]) continue; for (const [g, s] of Object.entries(result.stages[stage].groups)) { const [rev, rt, grp] = g.split("/"); csv.push([stage, rev, rt, grp, s.n, s.crashed, s.errors, s.nonfinite, s.invalidBounds, s.heldAnyCount, s.filedAny, s.declaredTotal, s.funnelDeclaredTotal, s.reentryAny, s.campNonSeatAny, s.readyAny, s.winTotal, s.lossTotal, s.billsFiledTotal, s.billsEnactedTotal, s.prod && s.prod.median, s.u && s.u.median, s.inf && s.inf.median, s.debt && s.debt.max, s.saveKb && s.saveKb.median, s.ms && s.ms.median, s.roundTripSame].join(",")); } }
  fs.writeFileSync(path.join(outDir, "summary.csv"), csv.join("\n") + "\n");
  console.log("wrote", path.join(outDir, "summary.json"), "and summary.csv from stages", Object.keys(stages).filter(s => stages[s]));
}
module.exports = { snapDiff, analyze, groupStats, rowMetrics, median, range, loadStage };
