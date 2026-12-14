"use strict";
// node tools/qa/rare/analyze.js --calib=dir --holdout=dir [--rare=0.05] [--out=file.json]
// Rare catalog: tokens (see situations.js) seen in calibration, whose frequency under the EXISTING bots was below --rare (share of bot careers; 0 counts as rare).
// Score: distinct rare tokens each arm reached on the holdout islands, per island and pooled, with a paired bootstrap over islands. Also all-token coverage, tokens
// new to the catalog and outcome measures. Nothing here reads the engine's own archive, so the ruler is the same for every arm.
const fs = require("node:fs"), path = require("node:path");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const load = (dir, arm) => fs.readdirSync(dir).filter(f => f.startsWith(arm + "-")).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).sort((a, b) => a.spec.ix - b.spec.ix);
const ARMS = ["bots", "personas", "qd", "engine"];
function catalog(calibDir, rare) {
  const cal = {}; for (const a of ARMS) { try { cal[a] = load(calibDir, a); } catch (e) { cal[a] = []; } }
  const botCareers = cal.bots.reduce((n, i) => n + i.careers.length, 0), freq = {}, universe = new Set();
  for (const a of ARMS) for (const i of cal[a]) for (const t of Object.keys(i.tokens)) universe.add(t);
  for (const i of cal.bots) for (const [t, n] of Object.entries(i.tokens)) freq[t] = (freq[t] || 0) + n;
  const rareSet = new Set([...universe].filter(t => (freq[t] || 0) / Math.max(1, botCareers) < rare));
  const isRare = t => (freq[t] || 0) / Math.max(1, botCareers) < rare; // also true for tokens calibration never saw
  return { universe, rareSet, isRare, freq, botCareers, weights: Object.fromEntries([...universe].map(t => [t, +Math.min(25, 1 / ((freq[t] || 0) / Math.max(1, botCareers) + 0.04)).toFixed(2)])) };
}
function boot(xs, ys, B = 2000) { // ratio of means with a paired bootstrap interval
  let s = 12345; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296, n = xs.length, r = [];
  for (let b = 0; b < B; b++) { let a = 0, c = 0; for (let i = 0; i < n; i++) { const j = Math.floor(rnd() * n); a += xs[j]; c += ys[j]; } r.push(c ? a / c : NaN); }
  r.sort((p, q) => p - q); const ok = r.filter(x => !isNaN(x)); return [ok[Math.floor(ok.length * .025)], ok[Math.floor(ok.length * .975)]];
}
function score(holdDir, cat) {
  const by = {}, n = (a) => by[a] = load(holdDir, a); for (const a of ARMS) try { n(a); } catch (e) { by[a] = []; }
  const res = { arms: {}, islands: Math.max(...ARMS.map(a => by[a].length)) };
  for (const a of ARMS) {
    const I = by[a], pooled = new Set(), perIsland = [], allTok = new Set(), newTok = new Set(), allPer = [];
    for (const i of I) { const t = Object.keys(i.tokens), r = t.filter(x => cat.isRare(x)); perIsland.push(r.length); allPer.push(t.length); r.forEach(x => pooled.add(x)); t.forEach(x => allTok.add(x)); t.filter(x => !cat.universe.has(x)).forEach(x => newTok.add(x)); }
    const el = I.flatMap(i => i.elections), won = el.filter(e => e.w).length, ticks = I.reduce((s, i) => s + i.ticks, 0), ms = I.reduce((s, i) => s + i.ms, 0);
    res.arms[a] = { islands: I.length, ticks, wallSeconds: Math.round(ms / 1000), rarePooled: pooled.size, rarePerIsland: +(perIsland.reduce((x, y) => x + y, 0) / Math.max(1, I.length)).toFixed(2), allPooled: allTok.size, allPerIsland: +(allPer.reduce((x, y) => x + y, 0) / Math.max(1, I.length)).toFixed(1), newToCatalog: newTok.size, races: el.length, winRate: el.length ? +(100 * won / el.length).toFixed(1) : null, findings: new Set(I.flatMap(i => i.findings.map(f => f.key))).size, perIsland, rareSet: [...pooled] };
  }
  const E = res.arms.engine, B = res.arms.bots;
  if (E && B && E.perIsland.length === B.perIsland.length && B.perIsland.length) {
    res.ratioPerIsland = +(E.rarePerIsland / B.rarePerIsland).toFixed(2); res.ratioCI = boot(E.perIsland, B.perIsland).map(x => +x.toFixed(2));
    res.ratioPooled = +(E.rarePooled / B.rarePooled).toFixed(2); res.ratioAll = +(E.allPerIsland / B.allPerIsland).toFixed(2);
    const P = res.arms.personas; if (P && P.perIsland.length === B.perIsland.length) { res.personaRatioPerIsland = +(P.rarePerIsland / B.rarePerIsland).toFixed(2); res.engineVsPersona = +(E.rarePerIsland / P.rarePerIsland).toFixed(2); res.engineVsPersonaCI = boot(E.perIsland, P.perIsland).map(x => +x.toFixed(2)); }
  }
  for (const a of ["personas", "qd", "engine"]) { const X = res.arms[a], B2 = res.arms.bots; if (X && B2 && X.perIsland.length === B2.perIsland.length && B2.perIsland.length) res.vsBots = { ...(res.vsBots || {}), [a]: { ratio: +(X.rarePerIsland / B2.rarePerIsland).toFixed(2), ci95: boot(X.perIsland, B2.perIsland).map(x => +x.toFixed(2)), pooledRatio: +(X.rarePooled / B2.rarePooled).toFixed(2), winsIslands: X.perIsland.filter((v, i) => v > B2.perIsland[i]).length } }; }
  return res;
}
if (require.main === module) {
  const rare = +arg("rare", 0.05), cat = catalog(arg("calib", "qa-report/rare/calib"), rare);
  const r = score(arg("holdout", "qa-report/rare/holdout"), cat);
  const out = { rareThreshold: rare, catalogSize: cat.universe.size, rareCatalog: cat.rareSet.size, botCareersCalibration: cat.botCareers, ...r };
  for (const a of Object.values(out.arms)) { delete a.perIsland; }
  if (arg("out", "")) fs.writeFileSync(arg("out", ""), JSON.stringify({ ...out, rareReached: Object.fromEntries(Object.entries(r.arms).map(([a, v]) => [a, v.rareSet])) }, null, 1));
  for (const a of Object.values(out.arms)) delete a.rareSet;
  console.log(JSON.stringify(out, null, 1));
  if (arg("weights", "")) fs.writeFileSync(arg("weights", ""), JSON.stringify(cat.weights));
}
module.exports = { catalog, score, load, boot };
