"use strict";
// Measures what the advisor would have told a language model across real (natural, scripted-climber) careers, without changing any game.
// For every sampled quarter: how many offices are closed / far / waiting / needing work / ready, how often a model that always tries the highest office
// (or the first inbox option) would have been wrong, and whether the advisor agrees with the game's own filing check every time (it must: 0 disagreements).
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies"), A = require("./advisor");
const GRID = [["OH", "D", 1], ["PA", "R", 2], ["TX", "R", 9], ["CA", "D", 3], ["NY", "D", 4], ["OH", "R", 5]];

function career(c, q, every, strategy) {
  const S = STRATEGIES[strategy], b = new Bot({ st: c[0], pt: c[1], sd: c[2], start: S.start, se: S.se || "comp" }, { label: "advisor-bench", controlled: false }); if (S.setup) S.setup(b);
  const m = { career: c.join("/"), samples: 0, states: { closed: 0, far: 0, wait: 0, work: 0, ready: 0, held: 0 }, topTry: 0, topRefused: 0, topGameRefused: 0, disagree: 0, items: 0, firstBinding: 0, optsBinding: 0, opts: 0, renderChars: 0, peak: -1 };
  for (let i = 0; i < q && !b.crashed; i++) { try { S.quarter(b, i); } catch (e) { b.exception("strategy", e); } b.tick();
    if (i % every) continue; const a = A.adviseWith(e => b.g.run(e)); m.samples++; m.renderChars += A.render(a).length;
    for (const x of a.offices) m.states[x.state]++;
    // a model that always reaches for the top rung it has not got (President, then Governor ...)
    const top = [...A.OFFICES].reverse().find(k => a.offices.find(x => x.k === k).state !== "held"); const v = A.vet(a, { kind: "declare", k: top });
    const game = b.g.run(`(()=>{try{return !!(avail(${JSON.stringify(top)},NEXTY()).ok&&legal(${JSON.stringify(top)}).ok&&!eligP(${JSON.stringify(top)})&&filingOpen())}catch(e){return false}})()`);
    m.topTry++; if (!v.ok) m.topRefused++; if (!game) m.topGameRefused++; if (v.ok !== game) m.disagree++;
    for (const it of a.inbox) { m.items++; if (it.options[0] && it.options[0].binds) m.firstBinding++; for (const o of it.options) { m.opts++; if (o.binds) m.optsBinding++; } } }
  m.peak = b.lastOff; return m;
}
function run(opts = {}) {
  const q = opts.q || 80, every = opts.every || 2, strategy = opts.strategy || "climber", grid = opts.grid || GRID, rows = grid.map(c => career(c, q, every, strategy));
  const sum = k => rows.reduce((a, r) => a + r[k], 0), st = {}; for (const k of Object.keys(rows[0].states)) st[k] = rows.reduce((a, r) => a + r.states[k], 0);
  return { strategy, q, every, rows, samples: sum("samples"), states: st, topTry: sum("topTry"), topRefused: sum("topRefused"), topGameRefused: sum("topGameRefused"), disagree: sum("disagree"), items: sum("items"), firstBinding: sum("firstBinding"), opts: sum("opts"), optsBinding: sum("optsBinding"), avgChars: Math.round(sum("renderChars") / Math.max(1, sum("samples"))) };
}
function table(r) {
  const pct = (a, b) => b ? (100 * a / b).toFixed(0) + "%" : "n/a", n = r.samples * 6, L = [`Advisor bench: ${r.rows.length} natural "${r.strategy}" careers x ${r.q} quarters, one sample every ${r.every} (${r.samples} samples, ${n} office readouts)`];
  L.push("office states: " + Object.entries(r.states).map(([k, v]) => `${k} ${pct(v, n)}`).join(", "));
  L.push(`a model that always tries the highest office it does not hold: the game refuses it in ${pct(r.topGameRefused, r.topTry)} of samples; the advisor refuses it in ${pct(r.topRefused, r.topTry)}; disagreements with the game: ${r.disagree}`);
  L.push(`inbox: ${r.items} open items, ${r.opts} options; ${pct(r.optsBinding, r.opts)} of options bind a promise; a model that takes the first option would be bound in ${pct(r.firstBinding, r.items)} of items`);
  L.push(`prompt block: ${r.avgChars} characters on average`); for (const x of r.rows) L.push(`  ${x.career.padEnd(10)} samples ${x.samples}  closed ${x.states.closed} far ${x.states.far} wait ${x.states.wait} work ${x.states.work} ready ${x.states.ready}  top refused ${x.topRefused}/${x.topTry}  disagreements ${x.disagree}`);
  return L.join("\n");
}
module.exports = { run, table, GRID };
