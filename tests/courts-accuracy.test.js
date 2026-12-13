const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

test("Courts: a nominee's stated age is the age the justice then holds", () => {
  const g = newGame("OH", "D", 3);
  g.run("ctInit();const c=chief('F');const v={lv:'F',i:0,q:G.n.q};G.ct.sc.F[0]=null;ctNom('F',v)");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const n=G.ex.nom.find(x=>x.jud&&x.l=='F');return n?{ages:n.cands.map(m=>m.age0),qj:n.cands.map(m=>m.qj),q:G.n.q}:null})())`));
  assert.ok(r, "a nomination exists");
  r.ages.forEach(a => assert.ok(a >= 48 && a < 62, "age set at nomination: " + a));
  r.qj.forEach(x => assert.equal(x, r.q));
  const a0 = JSON.parse(g.run(`JSON.stringify(G.ex.nom.find(x=>x.jud&&x.l=='F').cands.map(m=>m.age0))`));
  g.run(`const n=G.ex.nom.find(x=>x.jud&&x.l=='F'),m=n.cands[1];ctSeat(n,m);G.__id=m.id`);
  assert.equal(g.run(`who(G.__id).age0`), a0[1], "seating keeps the age that was announced");
});

test("Courts: federal justices leave the bench at realistic ages (late 70s, not early 70s)", () => {
  const g = newGame("OH", "D", 2);
  g.run("for(let i=0;i<160;i++)tick()");
  const a = JSON.parse(g.run(`JSON.stringify(Object.values(pool()).filter(m=>m.jlv=="F"&&m.out).map(m=>Math.round(m.age0+(m.out.q-m.qj)/4)))`));
  assert.ok(a.length >= 6, "enough exits: " + a.length);
  const mean = a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(mean >= 74 && mean <= 86, "mean exit age " + mean);
});
