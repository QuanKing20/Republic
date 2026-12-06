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

// BL-034 follow-up: proj() caches the no-bill baseline for a state and quarter. It must never return a baseline that
// predates a law, ruling or budget change, and must not consume the simulation's random stream.
test("a projection baseline is reused when the state is unchanged and recomputed when it changes", () => {
  const g = newGame("OH", "D", 26);
  for (let i = 0; i < 16; i++) g.run("tick(1)");
  const r = g.run(`(()=>{
    const s=G.S[G.home],P=parse('Spend $150 per person on schools',s,false).P;
    const first=proj(s,P,0,'x').A;
    const copy=JSON.parse(JSON.stringify(s)); // a state object the baseline cache has never seen
    const fresh=proj(copy,P,0,'x').A;
    const cached=proj(s,P,0,'x').A;
    s.sp.edu+=400; // a budget change between two projections of the same state
    const after=proj(s,P,0,'x').A, afterFresh=proj(JSON.parse(JSON.stringify(s)),P,0,'x').A;
    return {sameAsFresh:JSON.stringify(fresh)===JSON.stringify(cached),changed:after.sp.edu!==cached.sp.edu,
            afterIsFresh:JSON.stringify(after)===JSON.stringify(afterFresh),first:!!first.sp};
  })()`);
  assert.equal(r.first, true, "the projection returned a simulated state");
  assert.equal(r.sameAsFresh, true, "a cached baseline equals a freshly computed one");
  assert.equal(r.changed, true, "the projection reflects a budget change made between calls");
  assert.equal(r.afterIsFresh, true, "a changed state is recomputed, not served from the cache");
  // projecting must not advance the seeded random stream, or analysing a bill would change the game
  const rndCalls = g.run("(()=>{var c=0,r=rnd;rnd=function(){c++;return r.apply(null,arguments)};try{proj(G.S[G.home],[],0,'x')}finally{rnd=r}return c})()");
  assert.equal(rndCalls, 0, "projection consumes no rnd()");
});

test("no performance cache is written into a save", () => {
  const g = newGame("OH", "D", 24);
  for (let i = 0; i < 6; i++) g.run("tick(1)");
  const text = g.run("saveText()");
  for (const mark of ["BXP", "CBCM", "CBCQ", "PJB"]) assert.ok(!text.includes(mark), mark + " is not in the saved game");
});

test("numeric vote-only belief path matches explained votes exactly and preserves explanations",()=>{
 const g=newGame("OH","D",23);g.run("render=function(){}");for(let i=0;i<12;i++)g.run("tick(1)");
 const r=g.run(`(()=>{let count=0,terms=0;const errors=[];for(const b of G.bills){const bill=bv(b,b.ver?.[b.ch]||b.p),x=bx(bill);for(const m of members(b.ch)){const plain=beliefValue(m,x.pv),detailed=beliefTerm(m,x.pv),out=[];const a=V(m,bill),z=V(m,bill,out);count++;if(detailed[0])terms++;if(!Object.is(plain,detailed[0])||!Object.is(a,z)||(detailed[0]&&!out.some(t=>t[0]==="beliefs"&&t[1]===detailed[0]&&typeof t[2]==="string"&&t[2].length)))errors.push([m.id,b.id])}}return {count,terms,errors}})()`);
 assert.ok(r.count>0&&r.terms>0);assert.equal(r.errors.length,0,JSON.stringify(r.errors));
});
