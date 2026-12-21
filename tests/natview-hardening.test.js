"use strict";
// Chamber 19: hardening of the national intelligence screens (chart layout, Justice flow semantics, History purity, tile contrast).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const mk = (seed = 21, quarters = 5) => { const g = newGame("OH", "D", seed); g.run("render=function(){};ST.nat=1"); if (quarters) g.run(`for(let i=0;i<${quarters};i++)nq(1)`); return g; };
const state = g => g.run("JSON.stringify([G,R,DR])");

test("nvNice returns round ticks that cover the range", () => {
  const g = mk();
  for (const [a, b] of [[3.3, 3.9], [0, 2.6], [-1.5, 2.3], [33971, 35679], [11.9, 12.2]]) {
    const t = g.run(`nvNice(${a},${b},3)`);
    assert.ok(t[0] <= a && t[t.length - 1] >= b, `ticks ${t} cover ${a}..${b}`);
    assert.ok(t.length >= 2 && t.length <= 8, "tick count " + t.length);
    const st = t[1] - t[0]; for (let i = 2; i < t.length; i++) assert.ok(Math.abs(t[i] - t[i - 1] - st) < 1e-6 * Math.max(1, Math.abs(st)), "even steps");
  }
});

test("nvSpread keeps end labels apart without reordering them", () => {
  const g = mk();
  const r = g.run("nvSpread([100,101,102,140],13)");
  for (let i = 1; i < 3; i++) assert.ok(r[i] - r[i - 1] >= 13 - 1e-9);
  assert.ok(r[0] >= 100 && r[3] >= 140);
});

test("nvStack: ticks and titles never share a line, bars stay narrow, the numbers are available as a table", () => {
  const g = mk();
  const h = g.run("nvEco()");
  assert.match(h, /Show the numbers/);
  const rows = (h.match(/<tr><th scope="row">/g) || []).length;
  assert.equal(rows, g.run("Math.min(60,G.n.hist.length)"), "one table row per quarter");
  for (const m of h.matchAll(/<rect x="[\d.]+" y="[\d.]+" width="([\d.]+)" height="[\d.]+" rx="1.5"/g)) assert.ok(+m[1] <= 18, "bar width " + m[1]);
  // each panel title sits on its own row above the plot: no tick label shares its y
  const svg = h.match(/<svg class="nv-stack"[\s\S]*?<\/svg>/)[0];
  const titles = [...svg.matchAll(/<text class="nv-pl" x="[\d.]+" y="([\d.]+)"/g)].map(m => +m[1]);
  const ticks = [...svg.matchAll(/<text class="nv-ax" x="[\d.]+" y="([\d.]+)" text-anchor="end"/g)].map(m => +m[1]);
  assert.ok(titles.length === 4 && ticks.length >= 8, "titles " + titles.length + " ticks " + ticks.length);
  for (const t of titles) for (const k of ticks) assert.ok(Math.abs(t - k) > 8, `title y ${t} too close to tick y ${k}`);
});

test("Justice flow: every stage is a yearly count and the totals are the model's own", () => {
  const g = mk();
  const h = g.run("nvFlow(G.S.OH,G.S.OH.jx)");
  assert.doesNotMatch(h, /In prison now/, "the prison stock is not a stage of the annual flow");
  assert.match(h, /Prison admissions/);
  const q = e => g.run(e);
  const off = q("(()=>{const s=G.S.OH,J=s.jx;return ['v','p','d'].reduce((a,k)=>a+J.O[k]*s.pop*10,0)})()"), cv = q("(()=>{const r=nvFlowRows(G.S.OH,G.S.OH.jx).rows;return r.reduce((a,x)=>a+x.cv,0)})()"), ad = q("nvFlowRows(G.S.OH,G.S.OH.jx).rows.reduce((a,x)=>a+x.ad,0)");
  const ar = q("['v','p','d'].reduce((a,k)=>a+G.S.OH.jx.A[k],0)");
  assert.ok(Math.abs(cv - q("G.S.OH.jx.cvA")) / q("G.S.OH.jx.cvA") < 0.01, "convictions sum to the model's cvA");
  assert.ok(Math.abs(ad - q("G.S.OH.jx.adm")) / q("G.S.OH.jx.adm") < 1e-6, "admissions sum to the model's total");
  assert.ok(cv <= ar && ar <= off, "each stage is no larger than the one before");
  const s = g.run("nvStock(G.S.OH,G.S.OH.jx)");
  assert.ok(s.includes(g.run("Math.round(jsum(G.S.OH.jx.inm)).toLocaleString('en-US')")), "the stock shows people held today");
  assert.match(s, /beds/);
});

test("History is a pure read: opening it, choosing any state and selecting an event change nothing", () => {
  for (const quarters of [0, 5]) {
    const g = mk(21, quarters);
    for (const code of ["HSUB='world';ALS_='';nvHist()", "ALS_='AL';nvHist()", "ALS_='OH';nvHist()", "ALS_='';HSUB='me';nvHist()", "HSUB='world';NVEV=G.al?G.al.ev[0].i:1;nvHist()"]) {
      const before = state(g);
      g.run(code);
      assert.equal(state(g), before, `quarters ${quarters}: ${code} must not change G, R or the random stream`);
    }
  }
  const g = mk(21, 0);
  assert.equal(g.run("!G.al"), true, "a game that has logged nothing has no record yet");
  assert.match(g.run("HSUB='world';nvHist()"), /Nothing has been written yet/);
});

test("Tile map: every tile's text reaches 4.5:1 with its better ink", () => {
  const g = mk();
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  for (let t = 0; t <= 1.0001; t += 1 / 40) {
    const f = g.run(`nvTileFill(atlasMetricColor(${t}))`), c = f.match(/\d+/g).map(Number), L = lum(c);
    const best = Math.max((L + .05) / .05, (lum([241, 238, 229]) + .05) / (L + .05));
    assert.ok(best >= 4.5, `fill ${f} best ink ratio ${best.toFixed(2)}`);
  }
});

test("Justice: the attrition table is computed from the same yearly counts", () => {
  const g = mk();
  const h = g.run("nvFlow(G.S.OH,G.S.OH.jx)");
  assert.match(h, /Of every 100 offenses/);
  const rows = (h.match(/<tr><th scope="row"><i style/g) || []).length;
  assert.equal(rows, 4, "three kinds and the total");
  const pct = g.run("(()=>{const r=nvFlowRows(G.S.OH,G.S.OH.jx).rows;const o=r.reduce((a,x)=>a+x.off,0),a=r.reduce((a,x)=>a+x.ar,0);return Math.round(a/o*100)})()");
  assert.ok(h.includes(`<b>${pct}</b>`), "the total arrest share " + pct + " is printed");
});

test("History: timeline keeps one tab stop and steps through events in time order", () => {
  const g = mk();
  g.run("HSUB='world';ALF='all';ALW=1");
  const h = g.run("nvHist()");
  assert.equal((h.match(/class="nv-ev[ "][^>]*tabindex="0"/g) || []).length, 1, "roving tabindex: exactly one dot is a tab stop");
  const L = g.run("NVLIST");
  assert.ok(L.length >= 3, "events listed " + L.length);
  const times = g.run("NVLIST.map(i=>G.al.ev.find(e=>e.i===i).q)");
  assert.deepEqual(times, times.slice().sort((a, b) => a - b), "time order");
  g.run(`NVEV=${L[0]}`);
  g.run("nvStepEv(1)");
  assert.equal(g.run("NVEV"), L[1]);
  g.run("nvStepEv('last')");
  assert.equal(g.run("NVEV"), L[L.length - 1]);
  g.run("nvStepEv(1)");
  assert.equal(g.run("NVEV"), L[L.length - 1], "stays at the end");
  const before = state(g);
  g.run("nvStepEv(-1);nvHist()");
  assert.equal(state(g), before, "stepping changes only UI state");
});

test("Economy: bar values leave headroom under the panel title", () => {
  const g = mk();
  const svg = g.run("nvEco()").match(/<svg class="nv-stack"[\s\S]*?<\/svg>/)[0];
  const title = +svg.match(/<text class="nv-pl" x="[\d.]+" y="([\d.]+)"/)[1];
  const ys = [...svg.matchAll(/<text class="nv-bv" x="[\d.]+" y="([\d.]+)"/g)].map(m => +m[1]);
  assert.ok(ys.length >= 3, "bar values printed: " + ys.length);
  for (const y of ys) assert.ok(y - title > 10, `value label y ${y} clears the title at ${title}`);
});
