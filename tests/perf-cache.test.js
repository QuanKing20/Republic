// BL-034 performance work: the comeback index and the vote-model bill-summary cache must not change what the
// simulation decides, and must not keep wrong people in a list when office changes during a quarter.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

// a former state legislator of the home state who lost the seat well before this quarter
const oldDefeated = (g, prop = {}) => g.run(`(()=>{const m=nmem(20,'D');m.amb=.9;m.hi=1;m.out={q:G.n.q-8,how:'defeated'};m.lv='SH';m.st=G.home;Object.assign(m,${JSON.stringify(prop)});pool()[m.id]=m;return m.id})()`);

test("the comeback index holds a quarter's list while the pool grows, and drops anyone seated again", () => {
  const g = newGame("OH", "D", 21);
  const a = oldDefeated(g), b = oldDefeated(g);
  const first = g.run("comebacks('D','SH',G.home).map(m=>m.id)");
  assert.ok(first.includes(a) && first.includes(b), "both former members are eligible");

  // people retire all through an election quarter; the list a race already read must not change under it
  oldDefeated(g); oldDefeated(g);
  assert.deepEqual(g.run("comebacks('D','SH',G.home).map(m=>m.id)"), first);
  // somebody who left office this quarter is not eligible yet (the real estate is still warm)
  assert.ok(!g.run("comebacks('D','SH',G.home).some(m=>m.out.q==G.n.q)"));

  // once a listed person is taken back into office, they must disappear from the cached list
  g.run(`(()=>{const m=who(${a}),M=members('SH'),i=M.findIndex(x=>!x.P);seatIn(M,i,{w:reinstate(m),back:1},{dl:m.dl},'SH')})()`);
  const after = g.run("comebacks('D','SH',G.home).map(m=>m.id)");
  assert.ok(!after.includes(a), "a person who now holds a seat is not a comeback candidate");
  assert.ok(after.includes(b), "the rest of the list survives");

  // a new quarter starts a fresh index: one scan plus the requested state list
  g.run("G.n.q+=1");
  g.run("comebacks('D','SH',G.home)");
  assert.equal(g.run("CBCM.size"), 2, "the index was rebuilt for the new quarter");
  assert.equal(g.run("CBCQ"), g.run("G.n.q"));
});

test("the comeback index is keyed by race and state, and one quarter costs one scan per key", () => {
  const g = newGame("OH", "D", 22);
  const a = oldDefeated(g);
  assert.ok(g.run(`comebacks('D','SH',G.home).some(m=>m.id==${a})`), "the former member is on his home state's list");
  // a federal race keeps its own state's list, and asking again in the same quarter costs nothing
  g.run("comebacks('D','USH','OH');comebacks('D','USH','TX')");
  const before = g.run("CBCM.size");
  assert.ok(before > 0);
  g.run("comebacks('D','USH','OH');comebacks('D','USH','OH');comebacks('D','SH',G.home)");
  assert.equal(g.run("CBCM.size"), before, "repeat calls reuse the quarter's index");
});

test("the vote model's bill-summary cache returns exactly what a fresh computation would", () => {
  const g = newGame("OH", "D", 23);
  for (let i = 0; i < 14; i++) g.run("tick(1)");
  // compare every sitting member's vote on every live bill against a computation with a copy of the provisions,
  // which cannot hit the cache (a different array object)
  const diff = g.run(`(()=>{const out=[];for(const b of G.bills){const P=b.ver[b.ch]||b.p;for(const m of members(b.ch)){if(m.P)continue;const cached=V(m,bv(b,P)),fresh=V(m,bv(b,P.map(p=>({...p}))));if(cached!==fresh)out.push([b.id,m.id,cached,fresh])}}return out})()`);
  assert.deepEqual(diff, [], "cached and fresh vote values agree" + (diff.length ? ": " + JSON.stringify(diff.slice(0, 3)) : ""));

  // after a quarter the cached summary must be recomputed against the new state, not reused
  g.run("tick(1)");
  const diff2 = g.run(`(()=>{const out=[];for(const b of G.bills){const P=b.ver[b.ch]||b.p;for(const m of members(b.ch)){if(m.P)continue;const cached=V(m,bv(b,P)),fresh=V(m,bv(b,P.map(p=>({...p}))));if(cached!==fresh)out.push([b.id,m.id,cached,fresh])}}return out})()`);
  assert.deepEqual(diff2, [], "cached and fresh vote values agree in a later quarter");
  assert.ok(g.run("G.bills.length") > 0, "the career had bills to vote on");
});

test("no performance cache is written into a save", () => {
  const g = newGame("OH", "D", 24);
  for (let i = 0; i < 6; i++) g.run("tick(1)");
  const text = g.run("saveText()");
  for (const mark of ["BXP", "CBCM", "CBCQ"]) assert.ok(!text.includes(mark), mark + " is not in the saved game");
});
