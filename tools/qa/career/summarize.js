"use strict";
// Summarize coverage.js output: node tools/qa/career/summarize.js file.jsonl [more.jsonl ...]  (prints Markdown)
const fs = require("node:fs");
const OFF = { seat: "State seat", ss: "State Senate", ush: "U.S. House", uss: "U.S. Senate", gov: "Governor", pres: "President" }, LV = { 0: "State House", 3: "State Senate", 4: "U.S. House", 5: "U.S. Senate", 1: "Governor", 2: "President" };
const wilson = (k, n) => { if (!n) return [0, 0]; const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - m) / d, (c + m) / d]; };
const pc = (k, n) => n ? `${Math.round(100 * k / n)}% (${k}/${n}; ${wilson(k, n).map(x => Math.round(100 * x)).join("–")})` : "–";
function load(files) { return files.flatMap(f => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l))).filter(r => !r.error); }
function by(rs, f) { const o = {}; for (const r of rs) (o[f(r)] = o[f(r)] || []).push(r); return o; }
function reachTable(rs) {
  const rows = ["| Strategy | Careers | State Senate | U.S. House | U.S. Senate | Governor | President | Median quarter out of office |", "|---|---|---|---|---|---|---|---|"];
  for (const [s, g] of Object.entries(by(rs, r => r.strategy))) { const has = l => g.filter(r => l in r.reach).length; rows.push(`| ${s} | ${g.length} | ${[3, 4, 5, 1, 2].map(l => pc(has(l), g.length)).join(" | ")} | ${g.map(r => r.endQ).length ? "" : ""} |`); }
  return rows.join("\n");
}
function winTable(rs, keyf, label) {
  const rows = [`| ${label} | Races | Won |`, "|---|---|---|"], g = by(rs.flatMap(r => r.races.map(x => ({ ...x, r }))), keyf);
  for (const k of Object.keys(g).sort()) { const w = g[k].filter(x => x.won).length; rows.push(`| ${k} | ${g[k].length} | ${pc(w, g[k].length)} |`); }
  return rows.join("\n");
}
function margins(rs) {
  const all = rs.flatMap(r => r.races.map(x => ({ ...x, s: r.strategy })));
  const sh = all.map(x => x.sh).sort((a, b) => a - b), q = p => sh[Math.floor(p * (sh.length - 1))];
  const loss = all.filter(x => !x.won), close = all.filter(x => Math.abs(x.sh - 50) < 3).length;
  return `shares: n=${sh.length}, p10 ${q(.1)}, median ${q(.5)}, p90 ${q(.9)}; races within 3 points of 50%: ${close}; wins ${all.length - loss.length}, losses ${loss.length}`;
}
/** does a defeat cost anything later? win rate in a race after a win against the race after a defeat, and how often a defeat ends a career in office */
function afterLoss(rs) {
  const o = { afterWin: [0, 0], afterLoss: [0, 0], losses: 0, lostThenNeverBack: 0, careersWithLoss: 0 };
  for (const r of rs) { let lost = false, backAfter = false;
    r.races.forEach((x, i) => { if (i > 0) { const p = r.races[i - 1], t = p.won ? o.afterWin : o.afterLoss; t[1]++; if (x.won) t[0]++; } if (!x.won) { o.losses++; lost = true; } else if (lost) backAfter = true; });
    if (lost) { o.careersWithLoss++; if (!backAfter) o.lostThenNeverBack++; } }
  return `race after a win: ${pc(...o.afterWin)}; race after a defeat: ${pc(...o.afterLoss)}; careers with a defeat: ${o.careersWithLoss}/${rs.length}; of those, never won again within the horizon: ${o.lostThenNeverBack}`;
}
if (require.main === module) {
  const rs = load(process.argv.slice(2));
  console.log(`careers: ${rs.length}, quarters per career: ${[...new Set(rs.map(r => r.q))].join("/")}\n`);
  console.log("## Offices reached (share of careers)\n" + reachTable(rs) + "\n");
  console.log("## Win rate by strategy\n" + winTable(rs, x => x.r.strategy, "Strategy") + "\n");
  console.log("## Win rate by office (all strategies)\n" + winTable(rs, x => OFF[x.k] || x.k, "Office") + "\n");
  console.log("## Ascender: win rate by office\n" + winTable(rs.filter(r => r.strategy === "ascender"), x => OFF[x.k] || x.k, "Office") + "\n");
  console.log("## Win rate by seat type chosen at the start\n" + winTable(rs.filter(r => r.strategy === "ascender"), x => x.r.se, "Seat") + "\n");
  console.log("## Win rate by incumbency\n" + winTable(rs, x => x.inc == null ? "unknown" : x.inc ? "incumbent" : "challenger", "Status") + "\n");
  console.log("## Win rate by the viability the game showed\n" + winTable(rs, x => x.v == null ? "n/a" : x.v >= .9 ? "strong ≥0.9" : x.v >= .65 ? "competitive" : x.v >= .4 ? "underdog" : "long shot", "Viability") + "\n");
  console.log("## Margins\n" + margins(rs) + "\n");
  console.log("## Cost of a defeat\n" + afterLoss(rs));
}
module.exports = { load, by, wilson, pc, winTable, reachTable, margins, afterLoss };
