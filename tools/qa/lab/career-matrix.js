#!/usr/bin/env node
"use strict";
// Matched natural-career matrix for before/after verification of career-progression changes.
//   node tools/qa/lab/career-matrix.js --root=CHECKOUT [--strategies=climber,networker] [--quarters=64] [--seeds=3] [--out=FILE] [--jobs=3]
// `--root` is any checkout of the game (it uses THAT checkout's own bot, strategies and src), so the same protocol can be run on a base and a candidate and the two tables compared.
// Protocol (pre-registered): states OH PA TX CA x parties D R x seeds 1..N, natural strategies only (no CONTROLLED scenario), the same seed list for both trees.
// Outcome per career: peak rung (0 State House, 1 State Senate, 2 U.S. House, 3 U.S. Senate, 4 Governor, 5 President), quarter each rung was first held, and the outcomes that matter for "career progression": governor reached, president reached.
// Chaos note: any changed decision changes every later random draw, so single careers move both ways; judge the distribution, not a single seed.
const path = require("node:path"), cp = require("node:child_process"), fs = require("node:fs");
const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
const root = path.resolve(opt.root || path.join(__dirname, "../../.."));
if (process.argv.includes("--child")) {
  const spec = JSON.parse(process.env.SPEC), { playthrough } = require(path.join(root, "tools/qa/play/run.js")), r = playthrough(spec), reach = r.metrics.reach || {};
  const RANK = { 0: 0, 3: 1, 4: 2, 5: 3, 1: 4, 2: 5 }, levels = Object.keys(reach).map(k => RANK[k]).filter(x => x !== undefined); process.stdout.write(JSON.stringify({ spec, peak: levels.length ? Math.max(...levels) : -1, reach, offices: (r.metrics.office || []).map(o => o.name), elections: (r.metrics.elections || []).length, won: (r.metrics.elections || []).filter(e => e.won).length, findings: r.findings.length, ms: r.ms }));
  process.exit(0);
}
const strategies = String(opt.strategies || "climber,networker").split(","), Q = +opt.quarters || 64, seeds = +opt.seeds || 3, jobsN = +opt.jobs || 3;
const specs = []; for (const strategy of strategies) for (const st of ["OH", "PA", "TX", "CA"]) for (const pt of ["D", "R"]) for (let sd = 1; sd <= seeds; sd++) specs.push({ strategy, st, pt, sd, quarters: Q, every: 16, heavyEvery: 64 });
const head = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(), res = []; let next = 0, live = 0;
function pump(done) {
  while (live < jobsN && next < specs.length) { const spec = specs[next++]; live++;
    cp.execFile(process.execPath, [__filename, "--child", "--root=" + root], { env: { ...process.env, SPEC: JSON.stringify(spec) }, maxBuffer: 64 << 20, timeout: 600000 }, (err, so) => { live--; try { res.push(JSON.parse(so)); } catch (e) { res.push({ spec, error: String(err || e).slice(0, 200) }); } if (next >= specs.length && live === 0) done(); else pump(done); }); }
}
pump(() => {
  const by = {}; for (const r of res) { const s = (by[r.spec.strategy] = by[r.spec.strategy] || { careers: 0, errors: 0, peaks: [0, 0, 0, 0, 0, 0], governor: 0, president: 0, sumPeak: 0, firstGov: [], firstPres: [], findings: 0 }); s.careers++; if (r.error) { s.errors++; continue; } s.peaks[Math.max(0, r.peak)]++; s.sumPeak += Math.max(0, r.peak); if (r.reach[1] != null) { s.governor++; s.firstGov.push(r.reach[1]); } if (r.reach[2] != null) { s.president++; s.firstPres.push(r.reach[2]); } s.findings += r.findings; }
  const med = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : null;
  const out = { schema: 1, root, commit: head, quarters: Q, seeds, matrix: by, careers: res.sort((a, b) => JSON.stringify(a.spec) < JSON.stringify(b.spec) ? -1 : 1) };
  for (const [k, s] of Object.entries(by)) { s.meanPeak = +(s.sumPeak / Math.max(1, s.careers - s.errors)).toFixed(2); s.medianFirstGovernorQ = med(s.firstGov); s.medianFirstPresidentQ = med(s.firstPres); delete s.firstGov; delete s.firstPres; console.log(`${k.padEnd(10)} careers ${s.careers} errors ${s.errors}  peak histogram [seat..pres] ${s.peaks.join("/")}  mean peak ${s.meanPeak}  governor+ ${s.governor}  president ${s.president}  first governor q${s.medianFirstGovernorQ}  findings ${s.findings}`); }
  if (opt.out) fs.writeFileSync(opt.out, JSON.stringify(out, null, 1));
  console.log(`commit ${head.slice(0, 12)}${opt.out ? "  -> " + opt.out : ""}`);
});
