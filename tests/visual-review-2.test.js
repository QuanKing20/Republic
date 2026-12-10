// Second independent visual review: the confirmed data-visualisation defect, the coherence of the
// Nation controls, the single Press masthead, the signature desk, and the composition order of the
// Economy and Energy reports. These are behaviour and markup contracts the review named directly.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

const pres = (seed) => {
  const g = newGame("OH", "D", seed);
  g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=2;syncSeat();setExec('pres',G.me);tab='Executive'");
  return g;
};

test("each home measure draws its own recorded series, not the selected one", () => {
  const g = newGame("OH", "D", 91);
  g.run("render=function(){};for(let i=0;i<4;i++)tick(1)");
  const h = g.run("vO()");
  const idx = [0, 1, 3, 4, 2, 5], names = ["u", "w", "pov", "h", "pop", "res"];
  const hist = g.run("G.S[G.home].hist");
  const live = JSON.parse(g.run("JSON.stringify([G.S[G.home].u,G.S[G.home].w,G.S[G.home].pov,G.S[G.home].h,G.S[G.home].pop,G.S[G.home].res])"));
  const pts = d => { const mn = Math.min(...d), mx = Math.max(...d), r = mx - mn || 1; return d.map((v, i) => `${i / (d.length - 1) * 100},${22 - (v - mn) / r * 20}`).join(" "); };
  const strip = h.slice(0, h.indexOf("nation-atlas"));
  const got = [...strip.matchAll(/<polyline[^>]*points="([^"]*)"/g)].map(m => m[1]);
  assert.equal(got.length, 6, "one sparkline per measure");
  names.forEach((k, i) => {
    const series = hist.map(x => x[idx[i]]);
    series[series.length - 1] = live[i];
    assert.equal(got[i], pts(series), "the " + k + " tile draws its own series, ending at its printed value");
  });
  assert.ok(new Set(got).size > 3, "the tiles are not six copies of one line");
});

test("a measure key sets both the atlas and the trend, and the atlas reports when it cannot", () => {
  const g = newGame("OH", "D", 92);
  g.run("render=function(){};kp='u';MET='u';pickMeasure('pov')");
  assert.equal(g.run("kp"), "pov", "the trend follows the key");
  assert.equal(g.run("MET"), "pov", "so does the atlas");
  g.run("pickMeasure('b')");
  assert.equal(g.run("MET"), "res", "the rainy-day fund is a real atlas measure");
  g.run("pickMap('hd')");
  assert.equal(g.run("MET"), "hd", "the atlas can show hardship");
  assert.equal(g.run("kp"), "b", "and leaves the trend where it was");
  const h = g.run("vO()");
  assert.match(h, /The atlas reads financial hardship; the trend keeps rainy-day fund in Ohio/,
    "the screen says the two controls disagree instead of implying they agree");
  g.run("pickMap('res')");
  assert.equal(g.run("kp"), "b", "a measure the trend carries brings the keys back with it");
  assert.match(g.run("vO()"), /The atlas and the trend both read rainy-day fund/, "and the screen says so");
});

test("the Press screen carries one masthead, not a plate, a tab row and a newspaper flag", () => {
  const g = newGame("OH", "D", 93);
  g.run("render=function(){};G.buzz=[]");
  const h = g.run("vN()");
  assert.doesNotMatch(h, /class="rp-mast"/, "the generic gallery plate is gone");
  assert.match(h, /class="paper press-edition press-front"/);
  assert.match(h, /press-front-head/);
  assert.equal((h.match(/<h2>/g) || []).length, 1, "one heading names the edition");
  assert.equal((h.match(/class="press-mast-kicker"/g) || []).length, 1, "one issue line");
  assert.equal((h.match(/data-outlet=/g) || []).length, 1, "one edition");
  assert.match(h, /onclick="NWS='dis';render\(\)"/, "the edition switch still works");
  assert.match(h, /onclick="PWV=1;render\(\)"/, "Poll Watch is still reachable");
});

test("a bill awaiting signature is the first thing on the Executive desk, with its real controls", () => {
  const g = pres(94);
  g.run("(function(){const m=who(members('USH').find(x=>!x.P).id);const b=mkB('Signature Desk Act',[{t:'sp',k:'inf',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'USH',false);b.st='exec';b.fin=b.p;b.ver.USH=b.p})()");
  const h = g.run("vX()");
  assert.match(h, /class="sig-desk"/);
  assert.ok(h.indexOf('class="sig-desk"') > h.indexOf('id="exec-decisions"'), "the signature block sits inside the decision ledger");
  assert.match(h, /Signature Desk Act/, "the bill is named on the desk");
  assert.match(h, /setAct\('x\d+',1\)/, "the real sign handler is reachable");
  assert.match(h, /setAct\('x\d+',0\)/, "so is the veto handler");
});

test("the Economic report opens on the trend and the briefing, with each measure's yearly change in its own band", () => {
  const g = newGame("OH", "D", 95);
  g.run("render=function(){};for(let i=0;i<6;i++)tick(1)");
  const h = g.run("vEc()");
  assert.ok(h.indexOf("econ-lead") > -1 && h.indexOf("econ-lead") < h.indexOf('class="kpis"'), "the trend and briefing come first");
  assert.match(h, /pts on a year/, "the measures carry their twelve-month change");
  assert.ok(h.indexOf("economic-year") > h.indexOf('class="kpis"'), "the year strip follows the measures rather than framing them");
});

test("Energy names capacity and dispatch and groups repeated projects without losing them", () => {
  const g = newGame("OH", "D", 96);
  g.run("render=function(){};for(let i=0;i<3;i++)tick(1)");
  g.run(`(function(){const s=G.S[G.home],E=s.en;E.pj=E.pj.filter(j=>j.st==="dead");for(let i=0;i<3;i++)E.pj.push({id:910+i,src:"gas",gw:.8,own:"util",st:"build",tp:0,tb:6,tb0:8,cost:950,opp:.3,lit:0,nm:"Grouped Site "+i+" Gas Plant",q:G.n.q,why:"the utility needs firm capacity",spent:0,fd:0,ov:0})})()`);
  const h = g.run("vEnergy()");
  assert.match(h, /Capacity <small>nameplate, GW<\/small>/, "capacity is labelled as capacity");
  assert.match(h, /Dispatch <small>actual generation, TWh a year<\/small>/, "generation is labelled as generation");
  assert.equal((h.match(/3 projects · 2\.4 GW/g) || []).length, 1, "one group header for three identical projects");
  assert.equal((h.match(/Grouped Site \d Gas Plant/g) || []).length, 3, "each project keeps its own row");
});

test("the trend ends at the value the tile prints, even when a later system moves the reserve", () => {
  const g = newGame("OH", "D", 97);
  g.run("render=function(){};for(let i=0;i<5;i++)tick(1)");
  const last = JSON.parse(g.run("JSON.stringify(G.S[G.home].hist.at(-1))"));
  const live = JSON.parse(g.run("JSON.stringify([G.S[G.home].u,G.S[G.home].w,G.S[G.home].pov,G.S[G.home].h,G.S[G.home].pop,G.S[G.home].res])"));
  const idx = [0, 1, 3, 4, 2, 5], names = ["u", "w", "pov", "h", "pop", "res"];
  [0, 1, 2, 3, 4].forEach(n => assert.ok(Math.abs(last[idx[n]] - live[n]) < 1e-9, "history index " + idx[n] + " is the live " + names[n]));
  assert.notEqual(last[5], live[5], "on this seed the reserve moves again after the history row is written");
  const end = JSON.parse(g.run("JSON.stringify(hSeriesLive(G.S[G.home].hist,5,G.S[G.home].res).at(-1))"));
  assert.equal(end, live[5], "the drawn endpoint is the printed number");
  assert.equal(new Set(idx).size, 6, "the six measures read six different history columns");
});

test("every atlas metric has one honest formatter, including the signed mood index", () => {
  const g = newGame("OH", "D", 98);
  g.run("render=function(){};for(let i=0;i<3;i++)tick(1)");
  assert.equal(g.run("metTxt('mood',0.53)"), "+0.5", "mood is a signed index, not a rounded whole number");
  assert.equal(g.run("metTxt('mood',-1.4)"), "-1.4");
  assert.equal(g.run("metTxt('res',-12.4)"), "-$12 each", "a fund in debt prints as dollars");
  assert.equal(g.run("metTxt('res',253.9)"), "$254 each");
  assert.equal(g.run("metTxt('lean',-8)"), "R+8");
  g.run("MET='mood'");
  assert.match(g.run("vO()"), /Mood is an index from -3 \(sour\) to \+3 \(buoyant\)/, "the legend explains the scale it is colouring");
});
