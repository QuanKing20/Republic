"use strict";
// Chamber 16: national intelligence screens (src/natview.js). The redesign must only read the model.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const SCREENS = ["nvNation", "nvEco", "nvEnergy", "nvJust", "nvHist"];
const mk = (role, seed = 21) => {
  const g = newGame("OH", "D", seed);
  g.run("render=function(){};");
  if (role === "gov") g.run("G.off=1;syncSeat();setExec('gov',G.me)");
  g.run("for(let i=0;i<5;i++)nq(1)");
  return g;
};
const state = g => g.run("JSON.stringify([G,R,DR])");

test("natOn is false by default and only for the five screens", () => {
  const g = mk("leg");
  assert.equal(g.run("natOn('State')"), false);
  g.run("ST.nat=1");
  for (const t of ["State", "Economy", "Energy", "Justice", "History"]) assert.equal(g.run(`natOn('${t}')`), true, t);
  for (const t of ["Office", "Courts", "News"]) assert.equal(g.run(`natOn('${t}')`), false, t);
  g.run("ST.nat=0");
  assert.equal(g.run("nvPick('State',vO)===vO"), true);
  g.run("ST.nat=1");
  assert.equal(g.run("nvPick('State',vO)===nvNation"), true);
});

for (const role of ["leg", "gov"]) for (const v of [1, 2]) test(`every screen renders, reads only, and is deterministic (${role}, variant ${v})`, () => {
  const g = mk(role);
  g.run(`ST.nat=${v}`);
  const before = state(g);
  for (const f of SCREENS) {
    const h = g.run(`${f}()`);
    assert.ok(h.startsWith("<section"), f + " opens a section");
    assert.ok(h.length > 1500, f + " has substance: " + h.length);
    assert.ok(!/undefined|NaN|\[object/.test(h), f + " leaks undefined/NaN/object: " + (h.match(/.{30}(undefined|NaN|\[object).{30}/) || [""])[0]);
    assert.equal(g.run(`${f}()`), h, f + " is a pure function of state");
  }
  assert.equal(state(g), before, "rendering must not change G or consume rnd()");
});

test("Nation: metric, ranks and tile map follow real data", () => {
  const g = mk("leg");
  g.run("ST.nat=2;MET='pov';SSEL='MS'");
  const h = g.run("nvNation()");
  assert.match(h, /nv-tilemap/);
  assert.equal((h.match(/class="nv-tile[ "]/g) || []).length, 50, "one tile per state");
  const r = g.run("nvRank('pov','MS')");
  assert.equal(r.n, 50);
  assert.ok(r.hi >= 1 && r.hi <= 50);
  const top = g.run("Object.keys(G.S).map(id=>[id,G.S[id].pov]).sort((a,b)=>b[1]-a[1])[0][0]");
  assert.equal(g.run(`nvRank('pov','${top}').hi`), 1);
  g.run("ST.nat=1");
  assert.doesNotMatch(g.run("nvNation()"), /nv-tilemap/);
  assert.match(g.run("nvNation()"), /usmap/);
});

test("Nation: governor line uses the real governor, never the player by default", () => {
  const g = mk("leg");
  g.run("ST.nat=1;SSEL='OH'");
  const h = g.run("nvNation()");
  assert.doesNotMatch(h, /You are governor/);
  assert.match(h, new RegExp("Governor " + g.run("G.gov.nm").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  const gg = mk("gov");
  gg.run("ST.nat=1;SSEL='OH'");
  assert.match(gg.run("nvNation()"), /You are governor/);
});

test("Economy: contractions are shaded from negative growth only, bars start at zero", () => {
  const g = mk("leg");
  g.run("ST.nat=1");
  assert.doesNotMatch(g.run("nvEco()"), /class="nv-band"/, "no contraction in a growing economy");
  g.run("G.n.hist[G.n.hist.length-2][2]=-1.5");
  assert.equal((g.run("nvEco()").match(/class="nv-band"/g) || []).length, 1);
  for (const s of ["ov", "st", "fed"]) {
    g.run(`ESUB='${s}'`);
    assert.match(g.run("nvEco()"), /nv-instr/, s);
  }
  g.run("ESUB='fed'");
  const fed = g.run("nvEco()");
  assert.match(fed, /One year of federal money/);
  assert.equal((fed.match(/Where the money comes from/g) || []).length, 0, "the shipped duplicate lists are not repeated");
});

test("Energy: skyline is drawn from installed capacity and projects", () => {
  const g = mk("leg");
  g.run("ST.nat=1;ENSUB='st'");
  const sky = n => (g.run("nvSky(G.S.OH.en)").match(/class="nv-sk"/g) || []).length;
  const base = sky();
  assert.ok(base >= 6, "at least one icon per source: " + base);
  g.run("G.S.OH.en.c.coal=0;G.S.OH.en.c.win=30");
  assert.ok(g.run("nvSky(G.S.OH.en)").includes('data-src="win"'));
  assert.ok(!g.run("nvSky(G.S.OH.en)").includes('data-src="coal"'), "no coal plants when there is no coal capacity");
  assert.match(g.run("nvEnergy()"), /Plants coming/);
});

test("Energy: before the first quarter the inherited grid is computed on a copy", () => {
  const g = newGame("OH", "D", 21);
  g.run("render=function(){};ST.nat=1;ENSUB='st'");
  const before = state(g), noEn = g.run("!G.S.OH.en");
  const h = g.run("nvEnergy()");
  assert.match(h, /inherit/);
  assert.equal(state(g), before);
  assert.ok(noEn === g.run("!G.S.OH.en"));
});

test("Justice: the flow is built from the model's own counts", () => {
  const g = mk("leg");
  g.run("ST.nat=1;JSUB='st'");
  const h = g.run("nvJust()");
  const v = g.run("Math.round(G.S.OH.jx.O.v*G.S.OH.pop*10).toLocaleString('en-US')");
  assert.ok(h.includes(v), "violent offense count " + v + " appears");
  const rr = g.run("Math.round(G.S.OH.jx.rr*100)");
  assert.equal((h.match(/<i class="r"><\/i>/g) || []).length, rr, "one red dot per re-offender in 100");
  g.run("JSUB='cmp'");
  assert.match(g.run("nvJust()"), /Comparing states/);
});

test("History: timeline places events by quarter, escapes text, selects without changing the record", () => {
  const g = mk("leg");
  g.run("ST.nat=1;HSUB='world'");
  g.run("alog('law','<img src=x onerror=alert(1)> Act',{w:3,ids:[0]})");
  const evs = g.run("G.al.ev.length");
  const h = g.run("nvHist()");
  assert.doesNotMatch(h, /<img src=x/, "event text is escaped");
  assert.match(h, /&lt;img/);
  assert.match(h, /nv-ev you/, "events with the player are ringed");
  const n = (h.match(/class="nv-ev/g) || []).length;
  assert.ok(n >= 3, "events plotted: " + n);
  g.run(`NVEV=G.al.ev[G.al.ev.length-1].i`);
  assert.match(g.run("nvEvCard()"), /nv-evc/);
  assert.equal(g.run("G.al.ev.length"), evs);
  g.run("HSUB='me'");
  const me = g.run("nvHist()");
  assert.match(me, /Your road so far/);
  assert.match(me, /Voting record/, "the personal record is kept");
});

test("setting is registered and the module is in load order", () => {
  const fs = require("node:fs"), html = fs.readFileSync(__dirname + "/../index.html", "utf8");
  assert.ok(html.includes("src/natview.js") && html.includes("src/natview.css"));
  assert.ok(html.indexOf("src/almanac.js") < html.indexOf("src/natview.js"));
  assert.match(fs.readFileSync(__dirname + "/../src/menu.js", "utf8"), /nat:0/);
});
