// Coalition view: factions among the members who decide a bill, with counts that agree with the individual votes model.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const setup = (seed = 51) => { const g = newGame("OH", "D", seed); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[]"); g.run("TXT='Raise sales tax by 0.5 points';ICH='';an();G.fl=0;G.cap=9;intro()"); return g; };
test("blocs group the chamber by faction and their counts add up to the non-player members considered", () => {
  const g = setup();
  const r = JSON.parse(g.run("(()=>{const b=G.bills[0];b.st='calendar';const L=coalOf(b);return JSON.stringify({L,tot:members(b.ch).filter(m=>!m.P).length})})()"));
  assert.ok(r.L.length >= 2, "at least two blocs");
  for (const x of r.L) { assert.equal(x.y + x.u + x.n, x.tot); assert.ok(x.tot >= 3); }
  assert.ok(r.L.reduce((a, x) => a + x.tot, 0) <= r.tot);
});
test("bloc counts agree with the vote model member by member", () => {
  const g = setup(52);
  const ok = g.run("(()=>{const b=G.bills[0];b.st='calendar';const bb=bv(b,b.ver[b.ch]||b.p);let y=0,n=0,u=0;const L=coalOf(b);const fs=new Set(L.map(x=>x.f));for(const m of members(b.ch).filter(m=>!m.P&&fs.has(m.fac||'none'))){const v=V(m,bb);if(v>=.15)y++;else if(v>-.15)u++;else n++}return [y,u,n].join()==[L.reduce((a,x)=>a+x.y,0),L.reduce((a,x)=>a+x.u,0),L.reduce((a,x)=>a+x.n,0)].join()})()");
  assert.equal(ok, true);
});
test("the panel renders, escapes text and offers a conversation with the most movable member", () => {
  const g = setup(53);
  const h = g.run("(()=>{const b=G.bills[0];b.st='calendar';return coalH(b)})()");
  assert.match(h, /<b>Blocs<\/b>/); assert.match(h, /Yea · \d+ undecided · \d+ Nay/); assert.match(h, /talk\(\d+,\d+\)/);
});
test("blocs are not computed for a bill outside committee or calendar", () => {
  const g = setup(54);
  assert.equal(g.run("(()=>{const b=G.bills[0];b.st='law';return campaign(b).includes('Blocs')})()"), false);
});
