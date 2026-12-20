"use strict";
// Capacity check: can the newly added identities give a distinct compatible face to every visible
// gap in the #420/CH111 Texas Q0/Q1 demand samples? Uses exact pfCompatible rules and maximum bipartite matching.
// Usage: node tools/qa/portraits/capacity.cjs [--out docs/portrait-quality-1220/capacity.json]
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../../..");
function arg(name, def) { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : def; }
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8").match(/\[.*\]/s)[0]);
const before = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/portrait-quality-1220/catalog-before.json"), "utf8"));
const beforeIds = new Set(before.map(e => e.i));
const additions = catalog.filter(e => !beforeIds.has(e.i));
const demandFile = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/portrait-quality-1220/demand-observed.json"), "utf8"));
const compatible = (e, gap) => e.g === gap.g && e.sk.some(x => Math.abs(x - gap.sk) <= 1);
function maxMatching(gaps, pool) {
  const adj = gaps.map(g => pool.map((e, j) => compatible(e, g) ? j : -1).filter(j => j >= 0));
  const owner = new Array(pool.length).fill(-1);
  function dfs(i, seen) {
    for (const j of adj[i]) {
      if (seen[j]) continue; seen[j] = true;
      if (owner[j] === -1 || dfs(owner[j], seen)) { owner[j] = i; return true; }
    }
    return false;
  }
  let n = 0;
  for (let i = 0; i < gaps.length; i++) if (dfs(i, new Array(pool.length).fill(false))) n++;
  const used = owner.map((i, j) => i >= 0 ? pool[j].i : null).filter(Boolean);
  return { matched: n, total: gaps.length, used };
}
const coverage = {};
for (const e of catalog) for (const sk of e.sk) { const k = `${e.g}:${sk}`; coverage[k] = (coverage[k] || 0) + 1; }
const rows = demandFile.rows.map(r => {
  const gaps = r.visibleGapDemand;
  // #420 receipt shows the baseline 148-identity library fully consumed at Texas Q0: 147 assigned + 1 reserved player = 0 spare identities.
  const baselineLibrary = r.library || 148, baselineAssigned = baselineLibrary - 1, baselineSpare = baselineLibrary - baselineAssigned - 1;
  const afterMatch = maxMatching(gaps, catalog);
  // Before: no spare identities exist at all, so none of the 26 gaps can receive an unused face.
  const beforeCovered = Math.min(gaps.length, baselineSpare);
  const additionsOnly = maxMatching(gaps, additions);
  return {
    st: r.st, pt: r.pt, sd: r.sd, libraryBefore: baselineLibrary, assignedBefore: baselineAssigned, spareBefore: baselineSpare,
    libraryAfter: baselineLibrary + additions.length, gaps: gaps.length,
    beforeCovered, afterCoveredByCatalog: afterMatch.matched, coveredByNewAdditions: additionsOnly.matched,
    additionsAssigned: additionsOnly.used, demandByPresentationSkin: gaps.reduce((a, g) => { const k = `${g.g}:${g.sk}`; a[k] = (a[k] || 0) + 1; return a; }, {})
  };
});
const rowsMatch = rows.every(r => r.coveredByNewAdditions === r.gaps);
const report = {
  schema: "republic.portrait.capacity/1", created: new Date().toISOString(),
  method: "Maximum bipartite matching of #420 observed visible gaps to distinct identities using pfCompatible (same presentation; skin array within one tone). Each sample is an independent career, so identities may be reused across samples, never within one. Baseline spare identities are 0 because #420 reports 147 assigned + 1 reserved player in the 148-identity V8 package library.",
  baselineIdentities: before.length, catalogIdentities: catalog.length, additions: additions.length, additionFiles: additions.length * 5,
  rowsMatchAllGapsWithNewAdditions: rowsMatch,
  beforeGaps: rows.reduce((a, r) => a + r.gaps - r.beforeCovered, 0),
  afterGaps: rows.reduce((a, r) => a + r.gaps - r.afterCoveredByCatalog, 0),
  coverageByPresentationSkin: coverage, rows
};
const outPath = path.resolve(ROOT, arg("out", "docs/portrait-quality-1220/capacity.json"));
fs.mkdirSync(path.dirname(outPath), { recursive: true }); fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
if (!rowsMatch) process.exitCode = 1;
