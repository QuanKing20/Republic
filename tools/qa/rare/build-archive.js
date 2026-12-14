"use strict";
// node tools/qa/rare/build-archive.js --from=qa-report/rare/calib --arm=personas --weights=weights.json --out=archive.json
// Quality-diversity archive of persona genomes: one elite per behaviour cell (highest office reached, elections lost, laws, climbs), scored by the rarity weight
// of the situations the career met. A genome plus a world seed replays the same career exactly, so an entry is a few dozen numbers, not a saved game.
const fs = require("node:fs"), path = require("node:path");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
function build(dir, arm, W, keep = 3) {
  const cells = new Map();
  for (const f of fs.readdirSync(dir).filter(f => f.startsWith(arm + "-"))) {
    const isl = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    for (const c of isl.careers) { if (!c.genes || !c.toks) continue;
      const score = c.toks.reduce((a, t) => a + (W[t] == null ? 1 : W[t]), 0), key = [c.top, c.laws < 1 ? 0 : c.laws < 4 ? 1 : 2, c.ap == null ? 1 : c.ap < 40 ? 0 : c.ap < 60 ? 1 : 2].join("|");
      const arr = cells.get(key) || []; arr.push({ id: c.who, g: c.genes, score, key, world: { st: c.st, sd: c.sd } }); arr.sort((a, b) => b.score - a.score); cells.set(key, arr.slice(0, keep)); } }
  return [...cells.values()].flat();
}
if (require.main === module) { const W = JSON.parse(fs.readFileSync(arg("weights", "qa-report/rare/weights.json"), "utf8")), a = build(arg("from", "qa-report/rare/calib"), arg("arm", "personas"), W); fs.writeFileSync(arg("out", "qa-report/rare/archive.json"), JSON.stringify(a)); console.log(a.length, "elites in", new Set(a.map(e => e.key)).size, "cells"); }
module.exports = { build };
