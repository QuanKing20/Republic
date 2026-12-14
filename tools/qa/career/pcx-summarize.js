"use strict";
// Summarises pcx-study.js output (one or more JSON files): per arm and seat type, incumbent cycles, contested nominations, primary losses and general
// losses, plus the dose-response of the experiment's own chance (terciles of p) and a per-term table.   node tools/qa/career/pcx-summarize.js a.json b.json [--md]
const fs = require("node:fs"), files = process.argv.slice(2).filter(x => !x.startsWith("--")), md = process.argv.includes("--md");
const runs = files.flatMap(f => JSON.parse(fs.readFileSync(f, "utf8")));
const pct = (n, d) => d ? (100 * n / d).toFixed(1) + "%" : "-", ci = (n, d) => { if (!d) return ""; const p = n / d, z = 1.96, c = (p + z * z / (2 * d)) / (1 + z * z / d), h = z * Math.sqrt(p * (1 - p) / d + z * z / (4 * d * d)) / (1 + z * z / d); return `[${(100 * Math.max(0, c - h)).toFixed(1)}-${(100 * Math.min(1, c + h)).toFixed(1)}]`; };
function cycles(r) { const ys = Object.keys(r.seen).map(Number).sort((a, b) => a - b), o = []; for (const y of ys) { const c = r.seen[y]; if (!c.inc) continue; const nx = r.seen[y + 2]; o.push({ ...c, ch: c.n > 1, pl: c.out === "primary" || c.pw === 0, gl: !(c.out === "primary" || c.pw === 0) && !!nx && !nx.inc }); } return o; }
const arms = {};
for (const r of runs) { const k = `${r.sn} | PCX ${r.px} | ${r.se}`, A = arms[k] = arms[k] || { careers: 0, errs: 0, cy: [] }; A.careers++; A.errs += r.errors; A.cy.push(...cycles(r)); }
const rows = [["arm", "careers", "incumbent cycles", "contested nomination", "primary lost (of cycles)", "primary lost (of contested)", "general lost (of won nominations)", "errors"]];
for (const k of Object.keys(arms).sort()) { const A = arms[k], n = A.cy.length, ch = A.cy.filter(c => c.ch).length, pl = A.cy.filter(c => c.pl).length, gl = A.cy.filter(c => c.gl).length, nom = n - pl;
  rows.push([k, A.careers, n, `${pct(ch, n)} ${ci(ch, n)}`, `${pct(pl, n)} ${ci(pl, n)}`, pct(A.cy.filter(c => c.pl && c.ch).length, ch), `${pct(gl, nom)} ${ci(gl, nom)}`, A.errs]); }
const T = rows.map(r => md ? "| " + r.join(" | ") + " |" : r.join("\t")); if (md) T.splice(1, 0, "|" + rows[0].map(() => "---").join("|") + "|"); console.log(T.join("\n"));
// dose-response on the experiment arm: the chance p shown by the model against what happened
const ex = Object.entries(arms).filter(([k]) => k.includes("PCX 1")).flatMap(([, A]) => A.cy).filter(c => c.pcx).sort((a, b) => a.pcx.p - b.pcx.p);
if (ex.length >= 6) { console.log("\nDose-response (PCX 1, cycles sorted by the shown chance p):"); const m = Math.floor(ex.length / 3);
  [ex.slice(0, m), ex.slice(m, 2 * m), ex.slice(2 * m)].forEach((g, i) => { const mp = g.reduce((a, c) => a + c.pcx.p, 0) / g.length; console.log(`  ${["lowest", "middle", "highest"][i]} third: n=${g.length} mean p=${mp.toFixed(3)} contested=${pct(g.filter(c => c.ch).length, g.length)} primary lost=${pct(g.filter(c => c.pl).length, g.length)} approval=${(g.reduce((a, c) => a + c.appr, 0) / g.length).toFixed(0)} broken=${(g.reduce((a, c) => a + c.brk, 0) / g.length).toFixed(1)}`); }); }
const tm = {}; for (const c of ex) for (const [l, v] of c.pcx.terms) { const t = tm[l] = tm[l] || { n: 0, s: 0, mn: 9, mx: -9 }; t.n++; t.s += v; t.mn = Math.min(t.mn, v); t.mx = Math.max(t.mx, v); }
if (ex.length) { console.log("\nTerm contributions (PCX 1): label, cycles present, mean, min, max"); for (const [l, t] of Object.entries(tm)) console.log(`  ${l}: ${t.n}, ${(t.s / t.n).toFixed(3)}, ${t.mn.toFixed(3)}, ${t.mx.toFixed(3)}`); }
