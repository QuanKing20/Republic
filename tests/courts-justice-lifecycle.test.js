"use strict";
// The Courts and Justice screens after the schema change: a long career, an older save and state vacancies. Each check
// reads the live model in the same run; a plausible constant or a screenshot is not enough.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const stage = (seed = 21, office = "pres") => {
  const g = newGame("OH", "D", seed);
  g.run(`render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];
    for(let i=0;i<16;i++)tick(1);
    G.en=null;PRO=null;HLP=0;MNU=0;G.off=${office==='gov'?1:2};syncSeat();setExec('${office}',G.me);
    CTV='F';CTC=null;JSUB='st'`);
  return g;
};
const js = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const count = (h, re) => (h.match(re) || []).length;

test("a forty-year career keeps the conviction measure and its series honest", () => {
  const g = stage(81);
  g.run("for(let i=0;i<144;i++)tick(1)");
  const m = js(g, `(()=>{const J=G.S[G.home].jx,H=J.h,cf=J.cf!=null?J.cf:J.cr,last=H[H.length-1];
    return {q:G.n.q,rows:H.length,width:H.every(r=>r.length>=10),cf,cr:J.cr,last:last[9],shown:(vJust().match(/<small>Convictions<\\/small><b>([^<]+)<\\/b>/)||[])[1]}})()`);
  assert.ok(m.q >= 150, "the career is long: " + m.q + " quarters");
  assert.ok(m.rows <= 60, "history stays capped: " + m.rows);
  assert.ok(m.width, "every recent row records the conviction rate");
  assert.ok(Number.isFinite(m.cf) && m.cf >= 0 && m.cf <= 1, "the filed conviction rate is a fraction: " + m.cf);
  assert.equal(m.shown, Math.round(m.cf * 100) + "%", "the card prints the live filed rate");
  assert.equal(Math.round(m.last * 100), Math.round(m.cf * 100), "the series ends at the quarter's closing rate");
  const h = g.run("vJust()");
  assert.ok(!/undefined|NaN/.test(h), "no undefined or NaN reaches the screen");
  assert.equal(count(h, /class="kp-spark"/g), 6, "all six trends survive a long career");
});

test("an older save with nine-field history rows opens, then records the new field", () => {
  const g = stage(82);
  g.run("G.S[G.home].jx.h=G.S[G.home].jx.h.map(r=>r.slice(0,9));delete G.S[G.home].jx.cf");
  const txt = g.run("saveText()");
  const h = newGame("OH", "D", 82);
  h.run("render=function(){}");
  h.run(`loadText(${JSON.stringify(txt)})`);
  const screen = h.run("vJust()");
  assert.ok(!/undefined|NaN/.test(screen), "the old save renders without gaps");
  assert.equal(count(screen, /class="kp-spark"/g), 5, "the five recorded series still draw");
  const fallback = js(h, "Math.round((G.S[G.home].jx.cf!=null?G.S[G.home].jx.cf:G.S[G.home].jx.cr)*100)+'%'");
  assert.match(screen, new RegExp("<small>Convictions<\\/small><b>" + fallback + "</b>"), "the measure falls back to the recorded chance, not a blank");
  h.run("tick(1)");
  const row = js(h, "G.S[G.home].jx.h[G.S[G.home].jx.h.length-1]");
  assert.ok(row.length >= 10, "the next quarter writes the new field");
  assert.ok(Number.isFinite(row[9]) && row[9] >= 0 && row[9] <= 1, "the new value is a fraction: " + row[9]);
});

test("a state vacancy names the state senate and is filled on the state bench", () => {
  const g = stage(83, "gov");
  g.run("G.ct.vac=[];G.ct.sc.S[2]=null;G.ct.vac=[{lv:'S',i:2,q:G.n.q-9}];ctBench();CTV='S';CTC=null");
  const n = js(g, "G.ex.nom.filter(x=>x.jud&&x.l==='S'&&x.st==='pick').map(x=>x.id)[0]");
  assert.ok(n, "a state vacancy produced a nomination");
  const h = g.run("vCt()");
  assert.match(h, /6 of 7 seats confirmed, 1 vacant/, "the strip counts the state bench");
  assert.match(h, /Vacant/, "the empty seat is drawn");
  assert.match(h, /State Senate has \d+ members/, "the state chamber is named, not the U.S. Senate");
  assert.match(h, /has \d+ members and \d+ votes confirm/, "the card states the votes the nominee needs");
  const before = js(g, "G.ct.sc.S.filter(Boolean).length");
  g.run(`xNom(${n},0)`);
  assert.equal(js(g, `G.ex.nom.find(x=>x.id===${n}).st`), "done", "nominating acts through the game's handler");
  assert.ok(js(g, "G.ct.sc.S.filter(Boolean).length") >= before, "the state bench is never left shorter by a nomination");
  const filled = js(g, "!!G.ct.sc.S[2]");
  assert.equal(js(g, "G.ct.vac").length, filled ? 0 : 1, "a vacancy record exists exactly when the seat is empty");
});

test("a federal confirmation card states the votes it needs", () => {
  const g = stage(85);
  g.run("G.ct.vac=[];G.ct.sc.F[3]=null;G.ct.vac=[{lv:'F',i:3,q:G.n.q-9}];ctBench();CTV='F';CTC=null");
  assert.ok(js(g, "G.ex.nom.some(n=>n.l==='F'&&n.st==='pick')"), "a federal vacancy produced a nomination");
  const h = g.run("vCt()");
  assert.match(h, /has 100 members and 51 votes confirm/, "Senate size and threshold are on the card");
  assert.match(h, /Nominate /, "the card offers a choice of nominees");
});

test("a staff appointment by a non-player chief leaves no phantom vacancy", () => {
  const g = stage(83);
  g.run("G.ct.vac=[];G.ct.sc.S[2]=null;G.ct.vac=[{lv:'S',i:2,q:G.n.q-9}];ctBench();CTV='S';CTC=null");
  assert.ok(js(g, "G.ct.sc.S[2]"), "the governor's staff filled the seat");
  assert.deepEqual(js(g, "G.ct.vac"), [], "the filled seat is not still called vacant");
  const h = g.run("vCt()");
  assert.match(h, /7 of 7 seats confirmed/, "the strip counts every seat");
  assert.ok(!/seat vacant|1 vacant/.test(h), "no screen text claims a vacancy that the bench does not have");
});

