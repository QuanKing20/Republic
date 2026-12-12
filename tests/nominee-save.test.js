// An executive or court nominee is a person, and a confirmed one also lives in G.pool. A save names them in both places,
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
