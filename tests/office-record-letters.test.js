"use strict";
// Constituent letters must answer the record: once the player's own law on a resident's concern has a six-quarter
// verdict, the letter is about that law and what it actually did, and a law judged to be failing offers a real
// amendment path. The wording is pure (no rnd(), nothing saved beyond the optional lawId).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

function begin(seed = 701) { const g = newGame("OH", "D", seed); g.run("render=function(){}"); return g; }
function closeCon(g) { g.run("G.inbox.forEach(i=>{if(i.k=='con'&&i.st=='open'){i.st='done';i.end=G.n.q}});G.dl=G.dl.filter(d=>d.k!='pledge')"); }
function snap(g, verdict, extra) {
  g.run(`(()=>{const c=G.con[0];c.iss="hou";c.last=undefined;G.snap=G.snap.filter(s=>s.id!=4242);G.snap.push(Object.assign({id:4242,q:G.n.q-6,t:"Tenant Relief Act",iss:["hou"],lg:{6:Object.assign({q:6,ev:{n:3,why:[]}},__qaData.verdict)}} ,__qaData.extra))})()`, {verdict,extra:extra||{}});
}

test("a resident names the law that worked, with its measured result", () => {
  const g = begin();
  snap(g, { du: -0.1, dp: -0.5, dh: -0.6, hq: [2, 2, 0, 0, 0] });
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const c=G.con[0],L=conLaw(c);return{got:!!L,k:L&&L.st.v.k,t:L?conLawQ(c,L):null}})())`));
  assert.equal(r.got, true, "the law with a six-quarter verdict is found");
  assert.equal(r.k, "good");
  assert.match(r.t, /Tenant Relief Act/);
  assert.match(r.t, /housing costs eased/);
  assert.match(r.t, /I did not expect to say that/);
});

test("a law that backfired is named as a failure and offers an amendment", () => {
  const g = begin();
  snap(g, { du: 0.6, dp: 0.7, dh: 0.5, hq: [-2, -2, 0, 0, 0] });
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const c=G.con[0],L=conLaw(c);return{k:L.st.v.k,t:conLawQ(c,L)}})())`));
  assert.equal(r.k, "bad");
  assert.match(r.t, /Tenant Relief Act/);
  assert.match(r.t, /Instead housing costs climbed/);
  // the generated letter carries the law and the amendment option
  let it = null;
  for (let i = 0; i < 40 && !it; i++) {
    g.run(`G.n.q+=1;G.con=[G.con[0]];genCon()`);
    it = g.run("(()=>{const x=G.inbox.find(i=>i.k=='con'&&i.st=='open');return x&&{id:x.id,lawId:x.lawId,label:x.opts.find(o=>o.id=='pledge').l,why:x.why}})()");
    if (it) break;
    closeCon(g);
  }
  assert.ok(it, "a letter is generated");
  assert.equal(it.lawId, 4242);
  assert.match(it.label, /Pledge to amend the Tenant Relief Act/);
  assert.match(it.why, /measured result of your own law/);
});

test("pledging to amend a failing law opens the drafting desk and records the promise", () => {
  const g = begin();
  snap(g, { du: 0.6, dp: 0.7, dh: 0.5, hq: [-2, -2, 0, 0, 0] });
  g.run(`post("con",{key:"lawletter",cid:G.con[0].id,lawId:4242,t:"Letter",body:"x",why:"y",dl:3,opts:[{id:"pledge",l:"Pledge"},{id:"help",l:"Help"},{id:"ign",l:"No"}]})`);
  const id = g.run("G.inbox.find(i=>i.key=='lawletter').id");
  g.run(`inboxAct(__qaData,"pledge")`, id);
  assert.match(g.run("G.dl.find(d=>d.k=='pledge'&&d.st=='open').t"), /^amend the Tenant Relief Act for /);
  assert.equal(g.run("tab"), "Draft");
  assert.equal(g.run("TTL"), "Tenant Relief Act Amendments");
  assert.match(g.run("TXT"), /^Amend the Tenant Relief Act: /);
  assert.equal(g.run(`G.inbox.find(i=>i.id==__qaData).st`, id), "done");
});

test("a letter about conditions is used when the law has no verdict yet", () => {
  const g = begin();
  g.run(`(()=>{const c=G.con[0];c.iss="hou";G.snap=G.snap.filter(s=>s.id!=4242);G.snap.push({id:4242,q:G.n.q-2,t:"New Act",iss:["hou"],lg:{2:{q:2,du:0,dp:0,dh:0,ev:{n:2,why:[]}}}})})()`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const c=G.con[0],L=conLaw(c);return{nullLaw:L===null,h:typeof conLawQ}})())`));
  assert.equal(r.nullLaw, true, "an early verdict is not a verdict");
  assert.equal(r.h, "function");
});

test("the letter's wording consumes no random numbers", () => {
  const g = begin();
  snap(g, { du: 0.6, dp: 0.7, dh: 0.5, hq: [-2, -2, 0, 0, 0] });
  const before = g.run("R"), text = g.run("(()=>{const c=G.con[0],L=conLaw(c);return conLawQ(c,L)})()");
  assert.equal(g.run("R"), before, "reading the record and writing the words never draws from the seeded stream");
  assert.ok(text.length > 40);
});
