"use strict";
// The judicial vacancy item printed a random age (48 + floor(rnd()*14)) for each nominee instead of the
// nominee's real age, so a player choosing by age saw a number that did not match the seated justice.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, pt, sd) => {
  const g = load();
  g.run(`newGame(${JSON.stringify({ st, pt, sd, nm: "QA", start: "office", age: 50 })});G.intro=0;MN.on=0;`);
  g.run(`lbills=function(){};scandal=function(){};G.bills=[];render=function(){};`);
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`);
  return g;
};
test("the judicial vacancy item prints each nominee's real age, not a random number", () => {
  for (const [st, pt, sd] of [["OH", "D", 24], ["TX", "R", 31], ["NJ", "R", 44], ["GA", "D", 57]]) {
    const g = mk(st, pt, sd);
    g.run(`const v={lv:'S',i:0,q:G.n.q,f:0};G.ct.vac=[];G.ct.sc.S[0]=null;G.ct.vac.push(v);ctNom('S',v)`);
    const r = JSON.parse(g.run(`JSON.stringify((()=>{const it=openI().find(i=>i.sub=='nom'&&/Supreme/.test(i.t));const n=G.ex.nom.find(n=>n.jud&&n.st=='pick');
      return {t:it&&it.t,body:it&&it.body,names:n.cands.map(m=>m.nm),ages:n.cands.map(m=>ageOf(m)),printed:(it&&it.body.match(/age (\\d+)/g)||[]).map(x=>+x.slice(4))}})())`));
    assert.ok(r.body, st + ": the vacancy item was posted");
    assert.equal(r.printed.length, r.names.length, st + ": one printed age per nominee");
    r.ages.forEach((age, i) => {
      assert.ok(Number.isInteger(age) && age > 20 && age < 90, st + ": nominee age is plausible: " + age);
      assert.equal(r.printed[i], age, `${st}: ${r.names[i]} is ${age}, the item says ${r.printed[i]}`);
    });
  }
});
