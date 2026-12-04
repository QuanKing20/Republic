// A rejected Supreme Court nominee changes what happens next: a different, more moderate nominee, a longer wait and distinct headlines.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
const setup = () => { const g = newGame("OH", "D", 41); g.run("render=function(){}"); g.run("G.ct.sc.F[0]=null;G.ct.vac=[{lv:'F',i:0,q:G.n.q}];G.ex.nom=G.ex.nom.filter(n=>!n.jud);cfV=()=>({ok:false,y:10,n:80})"); return g; };
test("repeated rejections vary the story and slow the next nomination", () => {
  const g = setup(), heads = [], waits = [];
  g.run("(()=>{const c=chief('F');if(c.P)throw new Error('player is chief')})()");
  for (let k = 0; k < 4; k++) {
    g.run("G.news.length=0;ctNom('F',G.ct.vac[0])");
    heads.push(g.run("G.news[0].h||G.news[0].t")); waits.push(g.run("G.ct.vac[0].f"));
  }
  assert.deepEqual(waits, [1, 2, 3, 4]);
  assert.equal(new Set(heads).size, 4, "every rejection reads differently: " + heads.join(" | "));
  assert.match(heads[1], /second nominee/); assert.match(heads[2], /drags on after 3 rejections/);
});
test("after a rejection the vacancy waits longer before the next nomination", () => {
  const g = setup(); g.run("G.ct.vac[0].f=3;G.ct.vac[0].q=G.n.q-2");
  g.run("ctBench()"); assert.equal(g.run("G.ex.nom.filter(n=>n.jud).length"), 0, "two quarters after the third rejection is too soon");
  g.run("G.ct.vac[0].q=G.n.q-4;ctBench()"); assert.equal(g.run("G.ct.vac[0].f"), 4, "a fresh nomination is made (and rejected here) once the wait has passed"); assert.equal(g.run("G.ex.nom.filter(n=>n.jud).length"), 1);
});
test("nominees grow more moderate with each rejection", () => {
  const g = setup(); g.run("G.ct.vac[0].f=0;chief('F').ideo=.9");
  const a = JSON.parse(g.run("JSON.stringify((()=>{G.ex.nom=[];ctNom('F',G.ct.vac[0]);const n=G.ex.nom[0];return n?n.cands.map(c=>c.ph):[]})())"));
  g.run("G.ex.nom=[];G.ct.vac[0].f=3;ctNom('F',G.ct.vac[0])");
  const b = JSON.parse(g.run("JSON.stringify(G.ex.nom[0]?G.ex.nom[0].cands.map(c=>c.ph):[])"));
  assert.equal(a.length, 3); assert.equal(b.length, 3);
  assert.ok(Math.max(...b.map(Math.abs)) < Math.max(...a.map(Math.abs)) * .6, `moderated: ${a.map(x=>x.toFixed(2))} -> ${b.map(x=>x.toFixed(2))}`);
});
test("a long budget shortfall is reported at its start, at every fourth quarter and when it ends, not every quarter", () => {
  const g = newGame("OH", "D", 41); g.run("render=function(){}");
  const heads = [];
  for (let k = 0; k < 9; k++) { g.run("G.news.length=0;G.S[G.home].cutq=.05;G.S[G.home].res=-1e9;tick()"); heads.push(g.run("G.news.filter(n=>/budget (shortfall|cuts)/.test(n.h||n.t)).length")); }
  assert.deepEqual(heads, [1, 0, 0, 1, 0, 0, 0, 1, 0]);
});
test("the out-of-office decision opens differently from year to year but keeps the facts", () => {
  const g = newGame("OH", "D", 41); g.run("render=function(){};lbills=function(){}");
  g.run("G.me.lost=2;G.me.cit=0;G.off=-1;G.run='none'");
  const out = [];
  for (let y = 0; y < 5; y++) { g.run("(()=>{const e=sxOpen().find(x=>x.k=='out');if(e)sxEnd(e,'x');const t=STY.out.mk();t.t0=G.n.q})()"); out.push(g.run("STY.out.ask(sxOpen().find(x=>x.k=='out')).body.split('\\n')[0]")); }
  assert.ok(new Set(out).size >= 4, "five consecutive years read differently: " + JSON.stringify(out));
  assert.match(out[0], /holds? no office|You hold no office/, "the first year keeps the full explanation");
  assert.ok(out.slice(1).some(x => /2 lost races|lost 2 races/.test(x)), "later years cite the record");
});
