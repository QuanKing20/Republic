// An executive nominee or a court justice is a person, and a confirmed one also lives in G.pool. A save names them in both places,
// so a loaded game used to keep a frozen copy inside G.ex.nom while later bookkeeping went to the pool record: after one
// reload the two described the same person differently (PR #192, G.ex.nom…out/now/car/mem). These tests pin the repair.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame, load } = require("./harness.js");
const j = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const governor = (seed = 1) => { const g = newGame("OH", "D", seed); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=1;syncSeat();setExec('gov',G.me);G.cap=9;G.plat=['edu']"); return g; };
// a real confirmation through the game's own path: a vacancy, a shortlist, the governor picks the staff's choice
const confirmFirst = g => { g.run("vacate('S',agOf('S','edu'),'resigned')"); const msg = g.run("appoint(G.ex.nom.find(n=>n.st=='pick'&&!n.jud).id,null)"); assert.match(msg, /confirmed/); return msg };
const nominee = g => j(g, `(()=>{const n=G.ex.nom.find(n=>n.st=='done'&&!n.jud),c=n.cands[n.pick],p=G.pool[c.id];return{id:c.id,shared:c===p,now:c.now||null,out:c.out||null,car:(c.car||[]).length,nm:c.nm}})()`);

test("a confirmed nominee is one record after a load, and stays one when they leave office", () => {
  const g = governor(); confirmFirst(g);
  assert.equal(nominee(g).shared, true, "live play shares the nominee with the pool");
  const saved = g.run("saveText()"), h = load();
  assert.equal(h.run(`loadText(${JSON.stringify(saved)})`), true);
  assert.equal(nominee(h).shared, true, "the loaded nominee is the pool record, not a copy");
  assert.equal(h.run("saveText()"), saved, "a save with a confirmed nominee reloads byte-identically");
  // the same act in both futures: the head resigns
  g.run("vacate('S',agOf('S','edu'),'resigned','test')"); h.run("vacate('S',agOf('S','edu'),'resigned','test')");
  assert.equal(nominee(h).out.how, "resigned");
  assert.equal(nominee(h).now, null);
  assert.equal(h.run("saveText()"), g.run("saveText()"), "a reloaded game writes the same save after the resignation");
});

test("repeated save and load cycles change nothing: same text, same people, same nominee ids", () => {
  const g = governor(); confirmFirst(g);
  let text = g.run("saveText()");
  const before = j(g, `({pool:Object.keys(G.pool).length,nom:G.ex.nom.length,nid:G.ex.nid,ids:G.ex.nom.map(n=>n.id),R})`);
  for (let i = 0; i < 8; i++) {
    const h = load(); assert.equal(h.run(`loadText(${JSON.stringify(text)})`), true, "cycle " + (i + 1) + " must load");
    const after = h.run("saveText()");
    assert.equal(after, text, "cycle " + (i + 1) + " must write back the exact same save");
    assert.deepEqual(j(h, `({pool:Object.keys(G.pool).length,nom:G.ex.nom.length,nid:G.ex.nid,ids:G.ex.nom.map(n=>n.id),R})`), before, "cycle " + (i + 1) + " must not add a person or a nomination");
    text = after;
  }
});

test("a save written while the copies had already split loads with the pool record as the person", () => {
  // A save like the one PR #192 reported: the pool says the head resigned, the nominee record still says they are in post.
  const g = governor(); confirmFirst(g);
  g.run("vacate('S',agOf('S','edu'),'resigned','test')");
  const split = JSON.parse(g.run("saveText()"));
  const n = split.G.ex.nom.find(x => x.st == "done" && !x.jud), pid = n.cands[n.pick].id;
  n.cands[n.pick].now = "Education Director"; delete n.cands[n.pick].out; n.cands[n.pick].car = n.cands[n.pick].car.slice(0, 1);
  const before = { pool: Object.keys(split.G.pool).length, R: split.R, q: split.G.n.q };
  const h = load();
  assert.equal(h.run(`loadText(${JSON.stringify(JSON.stringify(split))})`), true, "an older, split save must still load");
  const r = nominee(h);
  assert.equal(r.shared, true, "the nominee record is re-pointed at the pool record");
  assert.equal(r.now, null); assert.equal(r.out.how, "resigned"); assert.equal(r.car, 2, "the pool record's later bookkeeping wins");
  assert.equal(h.run(`G.ex.nom.find(x=>x.st=='done'&&!x.jud).cands[${n.pick}] === G.pool[${pid}]`), true, "the chosen candidate is the pool record");
  assert.equal(h.run(`G.ex.nom.find(x=>x.st=='done'&&!x.jud).cands.filter(c=>c.id!==${pid}).every(c=>G.pool[c.id]===undefined)`), true, "the other shortlist names are still not pool records");
  assert.deepEqual(j(h, `({pool:Object.keys(G.pool).length,R,q:G.n.q})`), before, "loading invents no person and draws no random number");
  const t = h.run("saveText()"); assert.equal(h.run(`loadText(${JSON.stringify(t)})`) && h.run("saveText()"), t, "the repaired save is stable from then on");
});

test("a pending nominee's shortlist is left alone: its candidates are in no pool and are not invented into one", () => {
  const g = governor(); g.run("vacate('S',agOf('S','edu'),'resigned')");
  const ids = j(g, "G.ex.nom.find(n=>n.st=='pick'&&!n.jud).cands.map(c=>c.id)");
  const text = g.run("saveText()"), h = load(); assert.equal(h.run(`loadText(${JSON.stringify(text)})`), true);
  assert.deepEqual(j(h, "G.ex.nom.find(n=>n.st=='pick'&&!n.jud).cands.map(c=>c.id)"), ids);
  for (const id of ids) assert.equal(h.run(`G.pool[${id}]===undefined`), true, "a candidate who was never confirmed stays outside the pool");
  assert.equal(h.run("saveText()"), text);
});

// The invariant behind the fix, without naming nominees: after a load, a person is one object. The next shared
// reference (a court seat, an agency head, a cache) fails here before it can split a save. Confirmed on `f4b89223`:
// 0 duplicates in 6 careers; on `b52bbe90` the same 6 careers report 6 duplicates (the pool and the nominee record).
const DUPLICATE_PEOPLE = `(()=>{const by=new Map(),seen=new Set();const walk=(o,p,d)=>{if(!o||typeof o!="object"||d>14||seen.has(o))return;seen.add(o);
  if(!Array.isArray(o)&&typeof o.id=="number"&&o.id>0&&typeof o.nm=="string"&&o.ideo!=null){const a=by.get(o.id)||[];a.push(p);by.set(o.id,a)}
  if(Array.isArray(o))o.forEach((v,i)=>walk(v,p+"."+i,d+1));else for(const k in o)walk(o[k],p+"."+k,d+1)};walk(G,"G",0);
  return [...by.entries()].filter(([id,a])=>a.length>1).map(([id,a])=>id+": "+a.slice(0,3).join(" | "))})()`;
// The predicate below is pool people: id, name and ideology. It is not "every id-bearing record" (state energy plants
// and world legislators reuse small ids without ideo), so the invariant is named for what it covers.
test("after a load no pool person (id+nm+ideo) exists as two records", () => {
  const roles = ["G.off=1;syncSeat();setExec('gov',G.me)", "G.off=2;syncSeat();setExec('pres',G.me)"];
  for (const role of roles) for (const sd of [1, 2, 3]) {
    const g = newGame("OH", "D", sd);
    g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.plat=['edu'];" + role);
    for (let i = 0; i < 40; i++) g.run("tick(1);G.inbox=[];G.en=null");
    const dups = () => j(g, DUPLICATE_PEOPLE);
    assert.deepEqual(dups(), [], "live game, seed " + sd);
    assert.equal(g.run("loadText(saveText())"), true);
    assert.deepEqual(dups(), [], "loaded game, seed " + sd + ": a person is stored as two records");
  }
});

// Judicial nominees use the same G.ex.nom record with jud:1. The executive tests above never create one, so this
// test confirms a real state Supreme Court justice through the game's own nomination path and then loads.
test("a confirmed judicial nominee is the pool record after a load, even from a split save", () => {
  const g = newGame("CA", "D", 1);
  g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=1;syncSeat();setExec('gov',G.me);G.cap=9;G.plat=['edu']");
  g.run("ctNom('S',{lv:'S',i:0})");
  const nid = g.run("G.ex.nom.find(x=>x.jud).id");
  const msg = g.run(`appoint(${nid},0)`);
  assert.match(msg, /confirmed|appointed/, "the court nomination must be confirmed for this test to mean anything");
  const judge = j(g, `(()=>{const n=G.ex.nom.find(x=>x.jud),c=n.cands[n.pick];return {id:c.id,shared:c===G.pool[c.id],named:n.nm==null}})()`);
  assert.equal(judge.shared, true, "live play puts the confirmed justice in the pool and shares the record");
  assert.equal(judge.named, true, "a judicial nomination names the justice only through cands[], not n.nm");
  const saved = g.run("saveText()"), h = load();
  assert.equal(h.run(`loadText(${JSON.stringify(saved)})`), true);
  const after = j(h, `(()=>{const n=G.ex.nom.find(x=>x.jud),c=n.cands[n.pick];return {shared:c===G.pool[${judge.id}],st:n.st}})()`);
  assert.equal(after.shared, true, "the loaded justice is the pool record");
  assert.equal(h.run("saveText()"), saved, "a save with a confirmed justice round-trips identically");
  assert.deepEqual(j(h, DUPLICATE_PEOPLE), []);

  // the legacy shape: the nominee copy was written before the copies split, so it still says the old seat
  const split = JSON.parse(saved), n = split.G.ex.nom.find(x => x.jud);
  n.cands[n.pick].now = "Justice, CA Supreme Court"; delete n.cands[n.pick].out; n.cands[n.pick].car = [];
  const h2 = load();
  assert.equal(h2.run(`loadText(${JSON.stringify(JSON.stringify(split))})`), true, "a split judicial save must still load");
  const repair = j(h2, `(()=>{const n=G.ex.nom.find(x=>x.jud),c=n.cands[n.pick];return {shared:c===G.pool[${judge.id}],now:c.now,car:(c.car||[]).length}})()`);
  assert.equal(repair.shared, true, "the split justice is re-pointed at the pool record");
  assert.equal(repair.now, "Justice, CA Supreme Court", "the pool record's later bookkeeping wins");
  assert.deepEqual(j(h2, DUPLICATE_PEOPLE), []);
});

test("a save one format version behind still loads, repairs and then stays stable", () => {
  const g = governor(); confirmFirst(g);
  g.run("vacate('S',agOf('S','edu'),'resigned','legacy')");
  const raw = JSON.parse(g.run("saveText()"));
  raw.v = 10; delete raw.G.cau;              // what a save from the previous format looks like
  const h = load();
  assert.equal(h.run(`loadText(${JSON.stringify(JSON.stringify(raw))})`), true, "a version 10 save must load");
  assert.deepEqual(j(h, "G.cau"), [], "the version 10 migration still runs");
  assert.equal(nominee(h).shared, true, "the older save is repaired to one nominee record");
  assert.equal(nominee(h).out.how, "resigned");
  assert.deepEqual(j(h, DUPLICATE_PEOPLE), []);
  const t = h.run("saveText()");
  assert.equal(h.run(`loadText(${JSON.stringify(t)})`) && h.run("saveText()"), t, "the migrated save is stable");
});
