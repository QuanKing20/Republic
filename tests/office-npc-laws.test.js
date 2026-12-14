"use strict";
// Laws the legislature passes without the player: they get the same measured record as the player's own, their
// sponsor answers for the result, the player's recorded Yea or Nay on the bill is judged by what the law did, a
// failure keeps the issue salient, and a constituent letter can name such a law and open the drafting desk on it.
// Nothing in this path draws from the seeded random stream.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

function begin(seed = 811) { const g = newGame("OH", "D", seed); g.run("render=function(){}"); return g; }
// an ordinary member carries a state bill to enactment: the real lawOf path, then the new record is read back
function carry(g, over) {
  return JSON.parse(g.run(`(()=>{const sp=members("SH").find(m=>!m.P);
   if(!sp)return JSON.stringify({err:"no member"});
   const b=Object.assign({id:91001,t:"Fair Wages Act",sp:{id:sp.id,p:sp.p},ch:"SH",lvl:"S",org:"SH",
    p:[{t:"mw",d:1.25}],fin:[{t:"mw",d:1.25}],hist:[{q:"Q1 2027",ev:"passage",t:"Passed the House"}],qn:G.n.q},__qaData);
   lawOf(b,false);const r=(G.nlaws||[]).find(x=>x.id==(__qaData.id||91001));
   return JSON.stringify({n:(G.nlaws||[]).length,
    r:r?{t:r.t,ref:r.lawRef,iss:r.iss,sp:r.sp.id,mine:r.mine,gs:Object.keys(r.gs||{}).length}:null,
    titles:G.S[G.home].laws.map(l=>l.title)})})()`, over || {}));
}

test("a bill another member carries becomes a law with its own measured record", () => {
  const g = begin();
  const r = carry(g);
  assert.ok(r.titles.includes("Fair Wages Act"), "the law is real in the state's lawbook");
  assert.equal(r.n, 1, "one law the player did not sponsor is recorded");
  assert.ok(r.r, "the record exists");
  assert.equal(typeof r.r.ref, "number", "the record points at the enacted law, so implementation and courts can be read");
  assert.ok(r.r.iss.includes("wel"), "the record knows what the law was for (a wage floor is a welfare issue)");
  assert.equal(r.r.mine, 0, "the player cast no recorded vote on it");
  assert.ok(r.r.gs > 0, "interest-group stances on the text are kept for the six-quarter judgement");
});

test("the player's own bill is not recorded as someone else's law", () => {
  const g = begin();
  const own = carry(g, { sp: { id: 0, p: "D" }, t: "My Own Wage Act", id: 91002 });
  assert.ok(own.titles.includes("My Own Wage Act"), "the player's bill still becomes law");
  assert.equal(own.n, 0, "and it is not filed among laws the player did not carry");
  const other = carry(g, { id: 91003, t: "Their Wage Act" });
  assert.equal(other.n, 1, "a colleague's law is recorded");
  assert.equal(other.r.t, "Their Wage Act", "the record names the law the player did not carry");
});

test("a clear verdict moves the sponsor, the record and the issue", () => {
  const g = begin();
  carry(g);
  // the ledger itself is covered elsewhere; this isolates what the review does with a verdict
  g.run("lawLedger=(s,k)=>{s.lg=s.lg||{};s.lg[k]={q:k,du:.6,dp:.7,dh:.5,ev:{n:3,why:[]},cx:{matched:true,impl:1,court:0,ov:[]}};return s.lg[k]}");
  const before = JSON.parse(g.run(`JSON.stringify({ap:who(G.nlaws[0].sp.id).ap||50,sal:G.sal.wel||0})`));
  g.run("G.n.q=G.nlaws[0].q+6;npcLawReview()");
  const a = JSON.parse(g.run(`JSON.stringify({ap:who(G.nlaws[0].sp.id).ap||50,done:G.nlaws[0].done,sal:G.sal.wel||0,
   news:(G.news[0]||{}).h,hist:(G.al.ev.filter(e=>e.k=="state").slice(-1)[0]||{}).t,timeline:(who(G.nlaws[0].sp.id).car||[]).map(c=>c.t).join(" | ")})`));
  assert.equal(a.done, 1, "the record is reviewed once");
  assert.ok(a.ap < before.ap, "the sponsor loses standing when their law backfires");
  assert.ok(a.sal > before.sal, "the failed issue stays on the public's mind");
  assert.match(a.news, /Fair Wages Act six quarters on/);
  assert.match(a.hist, /looks to be backfiring/);
  assert.match(a.hist, /Its sponsor/);
  assert.match(a.timeline, /The Fair Wages Act backfired/, "the verdict is on the sponsor's career record");
});

test("a recorded vote on another member's bill is judged by what the law did", () => {
  const yea = begin(812); carry(yea, { rcl: { ch: "SH", kind: "passage", y: [0, 1], n: [2], p: [], nv: [] } });
  yea.run("lawLedger=(s,k)=>{s.lg=s.lg||{};s.lg[k]={q:k,du:.6,dp:.7,dh:.5,ev:{n:3,why:[]},cx:{matched:true,impl:1,court:0,ov:[]}};return s.lg[k]}");
  yea.run("G.n.q=G.nlaws[0].q+6;npcLawReview()");
  const y = JSON.parse(yea.run(`JSON.stringify({mine:G.nlaws[0].mine,pub:(G.pub.find(p=>p.k=="review")||{}),dig:(G.dig||[]).map(d=>d.t).join(" | ")})`));
  assert.equal(y.mine, 1, "the recorded Yea is kept with the law");
  assert.ok(y.pub.w < 0, "a law the player voted for that backfired costs them with voters");
  assert.match(y.dig, /Your Yea on the Fair Wages Act/);

  const nay = begin(813); carry(nay, { rcl: { ch: "SH", kind: "passage", y: [1], n: [0, 2], p: [], nv: [] } });
  nay.run("lawLedger=(s,k)=>{s.lg=s.lg||{};s.lg[k]={q:k,du:.6,dp:.7,dh:.5,ev:{n:3,why:[]},cx:{matched:true,impl:1,court:0,ov:[]}};return s.lg[k]}");
  nay.run("G.n.q=G.nlaws[0].q+6;npcLawReview()");
  const n = JSON.parse(nay.run(`JSON.stringify({mine:G.nlaws[0].mine,pub:(G.pub.find(p=>p.k=="review")||{}),dig:(G.dig||[]).map(d=>d.t).join(" | ")})`));
  assert.equal(n.mine, -1, "the recorded Nay is kept");
  assert.ok(n.pub.w > 0, "voting against a law that failed works in the player's favor");
  assert.match(n.dig, /Your Nay on the Fair Wages Act/);
});

test("a resident judges a law the player did not carry, without claiming it as the player's", () => {
  const g = begin(814);
  g.run(`(()=>{const c=G.con[0];c.iss="hou";G.snap=[];G.nlaws=[{q:G.n.q-6,t:"Tenant Relief Act",id:4242,iss:["hou"],sp:{id:1,p:"R"},state:G.home,
   lg:{6:{q:6,du:.6,dp:.7,dh:.5,ev:{n:3,why:[]}}}}]})()`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const c=G.con[0],L=conLaw(c);return{mine:L.mine,k:L.st.v.k,t:conLawQ(c,L)}})())`));
  assert.equal(r.mine, 0, "the letter says the law was not the player's");
  assert.equal(r.k, "bad");
  assert.match(r.t, /Tenant Relief Act/);
  assert.match(r.t, /housing costs climbed/);
  assert.match(r.t, /Whoever wrote it should answer for it/);
  let it = null;
  for (let i = 0; i < 40 && !it; i++) {
    g.run("G.n.q+=1;G.con=[G.con[0]];genCon()");
    it = g.run("(()=>{const x=G.inbox.find(i=>i.k=='con'&&i.st=='open');return x&&{id:x.id,lawId:x.lawId,label:x.opts.find(o=>o.id=='pledge').l,why:x.why}})()");
    if (it) break;
    g.run("G.inbox.forEach(i=>{if(i.k=='con'&&i.st=='open'){i.st='done';i.end=G.n.q}});G.dl=G.dl.filter(d=>d.k!='pledge')");
  }
  assert.ok(it, "a letter is generated");
  assert.equal(it.lawId, 4242);
  assert.match(it.label, /Pledge to amend the Tenant Relief Act/);
  assert.match(it.why, /another member carried/);
});

test("a law still being measured is described by what the resident sees, not as a cause", () => {
  const g = begin(817);
  g.run(`(()=>{const c=G.con[0];c.iss="hou";G.snap=[];G.nlaws=[{q:G.n.q-6,t:"Tenant Relief Act",id:4244,iss:["hou"],sp:{id:1,p:"R"},state:G.home,
   lg:{6:{q:6,du:.1,dp:.1,dh:.05,ev:{n:3,why:[]},cx:{matched:true,impl:1,court:0,ov:[]}}}}]})()`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const c=G.con[0],L=conLaw(c);return{k:L.st.v.k,t:conLawQ(c,L)}})())`));
  assert.equal(r.k, "flat", "no verdict is claimed");
  assert.match(r.t, /Tenant Relief Act/);
  assert.match(r.t, /housing costs here are \d\.\d\d times the median income/i, "the resident reports what they can see");
  assert.match(r.t, /connected|nobody has explained why|ask me what changed/, "and says plainly that the link is not known");
  assert.doesNotMatch(r.t, /because|thanks to|caused by/i, "the letter never asserts that the law caused the conditions");
});

test("pledging to change a law the player did not carry opens the desk on it", () => {
  const g = begin(815);
  g.run(`(()=>{G.nlaws=[{q:G.n.q-6,t:"Tenant Relief Act",id:4242,iss:["hou"],sp:{id:1,p:"R"},state:G.home}];
   post("con",{key:"npcl",cid:G.con[0].id,lawId:4242,t:"Letter",body:"x",why:"y",dl:3,opts:[{id:"pledge",l:"Pledge"},{id:"help",l:"Help"},{id:"ign",l:"No"}]})})()`);
  const id = g.run("G.inbox.find(i=>i.key=='npcl').id");
  g.run(`inboxAct(${id},"pledge")`);
  assert.match(g.run("G.dl.find(d=>d.k=='pledge'&&d.st=='open').t"), /^amend the Tenant Relief Act for /);
  assert.equal(g.run("tab"), "Draft");
  assert.equal(g.run("TTL"), "Tenant Relief Act Amendments");
  assert.match(g.run("TXT"), /^Amend the Tenant Relief Act: /);
});

test("the new record and its wording consume no random numbers", () => {
  const g = begin(816);
  carry(g);
  g.run(`(()=>{const c=G.con[0];c.iss="hou";G.nlaws.push({q:G.n.q-6,t:"Tenant Relief Act",id:4243,iss:["hou"],sp:{id:1,p:"R"},state:G.home,
   lg:{6:{q:6,du:.6,dp:.7,dh:.5,ev:{n:3,why:[]}}}})})()`);
  const before = g.run("R");
  g.run("(()=>{const c=G.con[0],L=conLaw(c);conLawQ(c,L);G.nlaws.forEach(r=>lgStory(r))})()");
  assert.equal(g.run("R"), before, "reading and writing the record never draws from the seeded stream");
});
