"use strict";
// What can be attributed to one law, and what the record says when nothing can be: a federal statute binds the
// comparison states too and cannot explain this state's difference from them; every competing law in the window is
// counted, not only the four that fit in the record; and an inconclusive review is written down as an inconclusive
// review — with no standing change, no judgement of the player's vote, and no claim that the law failed.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

function begin(seed = 831) { const g = newGame("OH", "D", seed); g.run("render=function(){}"); return g; }
// a colleague's bill carried to enactment through the real lawOf path
function carry(g, over) {
  return JSON.parse(g.run(`(()=>{const sp=members("SH").find(m=>!m.P);
   const b=Object.assign({id:93001,t:"Fair Wages Act",sp:{id:sp.id,p:sp.p},ch:"SH",lvl:"S",org:"SH",
    p:[{t:"mw",d:1.25}],fin:[{t:"mw",d:1.25}],hist:[{q:"Q1 2027",ev:"passage",t:"Passed the House"}],qn:G.n.q},__qaData);
   lawOf(b,false);const r=(G.nlaws||[]).find(x=>x.id==(__qaData.id||93001));
   return JSON.stringify({id:r&&r.id,t:r&&r.t,ref:r&&r.lawRef})})()`, over || {}));
}
test("a federal law is not counted as a competing state law: it binds the comparison states too", () => {
  const g = begin(); carry(g);
  const out = JSON.parse(g.run(`(()=>{const h=G.S[G.home],q=G.nlaws[0].q;
   h.laws.push({id:99001,title:"[Federal] Trade Enforcement Act",q,fed:1,st:"active",items:[{p:{t:"tariff"},st:"active"}]});
   const a=lgContext(G.nlaws[0],6);
   h.laws.push({id:99002,title:"Local Labor Act",q,fed:0,st:"active",items:[{p:{t:"mw",d:1},st:"active"}]});
   const b=lgContext(G.nlaws[0],6);
   return JSON.stringify({a:{ovn:a.ovn,ov:a.ov},b:{ovn:b.ovn,ov:b.ov}})})()`));
  assert.equal(out.a.ovn, 0, "a federal statute does not compete with a state law in a comparison with other states");
  assert.ok(!out.a.ov.some(x => /Federal/.test(x)), "and it is not named: " + JSON.stringify(out.a.ov));
  assert.equal(out.b.ovn, 1, "a state law in the same window is counted");
  assert.deepEqual(out.b.ov, ["Local Labor Act"]);
});

test("a federal law alone leaves the evidence of a state law whole; a crowded state window does not", () => {
  const g = begin(832); carry(g);
  const ev = JSON.parse(g.run(`(()=>{const h=G.S[G.home],q=G.nlaws[0].q;
   G.n.q=q+6;h.laws.push({id:99101,title:"[Federal] Legal Immigration Act",q,fed:1,st:"active",items:[{p:{t:"immig"},st:"active"}]});
   const a=lawLedger(G.nlaws[0],6);
   for(let i=0;i<6;i++)h.laws.push({id:99200+i,title:"State Measure "+(i+1),q,fed:0,st:"active",items:[{p:{t:"mw",d:1},st:"active"}]});
   const b=lawLedger(G.nlaws[0],6),cx=b.cx;
   return JSON.stringify({a:{n:a.ev.n,why:a.ev.why},b:{n:b.ev.n,why:b.ev.why,ovn:cx.ovn,ov:cx.ov}})})()`));
  assert.equal(ev.a.n, 2, "the only limit left is the missing pre-law trend of a new game: " + JSON.stringify(ev.a.why));
  assert.ok(!/other laws/.test(ev.a.why.join(" ")), "and no competing law is claimed");
  assert.equal(ev.b.n, 0, "six competing state laws leave no usable evidence");
  assert.equal(ev.b.ovn, 6, "the whole window is counted");
  assert.equal(ev.b.ov.length, 4, "the record names four of them");
  assert.match(ev.b.why.join(" "), /6 other laws took effect in the same period/, "and says how many");
});

// the ledger is covered elsewhere; these tests isolate what the review does with an inconclusive result
const stub = (g, n, over) => g.run(`(({n,over})=>{lawLedger=(s,k)=>{s.lg=s.lg||{};s.lg[k]=Object.assign({q:k,du:-.6,dp:-.7,dh:-.5,hq:[0,0,0,0,0],se:[],ev:{n,why:[]},
 cx:{matched:true,impl:1,court:0,ov:["A Law","B Law","C Law","D Law"],ovn:6}},over);return s.lg[k]}})(__qaData)`, {n, over:over||{}});

test("an inconclusive review is written down, and moves nothing", () => {
  const g = begin(833);
  carry(g, { rcl: { ch: "SH", kind: "passage", y: [0, 1], n: [2], p: [], nv: [] } });
  stub(g, 1);
  const before = JSON.parse(g.run(`JSON.stringify({ap:who(G.nlaws[0].sp.id).ap||50,sal:G.sal.wel||0,pub:G.pub.length,
   car:(who(G.nlaws[0].sp.id).car||[]).length})`));
  g.run("G.n.q=G.nlaws[0].q+6;npcLawReview()");
  const a = JSON.parse(g.run(`JSON.stringify({done:G.nlaws[0].done,ap:who(G.nlaws[0].sp.id).ap||50,sal:G.sal.wel||0,
   pub:G.pub.filter(p=>p.k=="review").length,car:(who(G.nlaws[0].sp.id).car||[]).length,
   hist:(G.al.ev.filter(e=>e.k=="state").slice(-1)[0]||{}).t,
   news:G.news[0]||{},mem:(who(G.nlaws[0].sp.id).mem||[]).map(x=>x.t).join(" | "),
   dig:(G.dig||[]).map(d=>d.t).join(" | ")})`));
  assert.equal(a.done, 1, "the record is reviewed once");
  assert.equal(a.ap, before.ap, "an inconclusive result does not change the sponsor's standing");
  assert.equal(a.sal, before.sal, "and does not blame the issue");
  assert.equal(a.car, before.car, "and puts no verdict on the sponsor's career record");
  assert.equal(a.pub, 0, "the player's recorded vote is not judged either");
  assert.match(a.hist, /the record cannot yet say what the Fair Wages Act did/, "the world history says so: " + a.hist);
  assert.match(a.hist, /6 other state laws took effect in the same period/);
  assert.match(a.hist, /Its sponsor is /);
  assert.match(a.news.h, /Fair Wages Act six quarters on/);
  assert.match(a.news.b, /cannot separate this law from them/);
  assert.match(a.news.b, /Nothing here shows the law failed/, "the record never claims a failure it did not measure");
  assert.doesNotMatch(a.news.b, /backfired|it worked/i);
  assert.match(a.mem, /the record could not show what their Fair Wages Act did/, "the sponsor's dossier keeps it");
  assert.match(a.dig, /The Fair Wages Act: six quarters on, the first sign is favorable, but 6 other state laws/);
});

test("a law that moved nothing is also written down as no visible effect, without blame", () => {
  const g = begin(834); carry(g);
  stub(g, 3, { du: 0.02, dp: -0.05, dh: 0.01, hq: [0, 0, 0, 0, 0], se: [], cx: { matched: true, impl: 1, court: 0, ov: ["A Law"], ovn: 1 } });
  const before = g.run("who(G.nlaws[0].sp.id).ap||50");
  g.run("G.n.q=G.nlaws[0].q+6;npcLawReview()");
  const a = JSON.parse(g.run(`JSON.stringify({ap:who(G.nlaws[0].sp.id).ap||50,k:lgStory(G.nlaws[0]).v.k,
   hist:(G.al.ev.filter(e=>e.k=="state").slice(-1)[0]||{}).t,news:G.news[0]||{},mem:(who(G.nlaws[0].sp.id).mem||[]).map(x=>x.t).join(" | ")})`));
  assert.equal(a.k, "flat");
  assert.equal(a.ap, before, "no standing change for a law that moved nothing measurable");
  assert.match(a.hist, /no measure moved beyond the normal swing/);
  assert.match(a.news.b, /No measure moved beyond the normal swing/);
  assert.match(a.mem, /the record could not show what their Fair Wages Act did/);
});

test("a first sign with no usable evidence is named as a first sign and moves nothing", () => {
  const g = begin(836); carry(g);
  // one favorable signal, and no baseline to attribute it with: the browser scenario that had no record at all
  stub(g, 0, { du: -0.4, dp: 0.1, dh: 0.02, cx: { matched: true, impl: 1, court: 0, ov: ["A Law", "B Law"], ovn: 2 } });
   const before = g.run("who(G.nlaws[0].sp.id).ap||50");
  g.run("G.n.q=G.nlaws[0].q+6;npcLawReview()");
  const a = JSON.parse(g.run(`JSON.stringify({ap:who(G.nlaws[0].sp.id).ap||50,k:lgStory(G.nlaws[0]).v.k,
   hist:(G.al.ev.filter(e=>e.k=="state").slice(-1)[0]||{}).t,news:G.news[0]||{},mem:(who(G.nlaws[0].sp.id).mem||[]).map(x=>x.t).join(" | "),
   car:(who(G.nlaws[0].sp.id).car||[]).length})`));
  assert.equal(a.k, "hint", "one favorable signal is not a verdict");
  assert.equal(a.ap, before, "and moves no standing");
  assert.equal(a.car, 0, "and puts nothing on the sponsor's career record");
  assert.match(a.hist, /the record cannot yet say what the Fair Wages Act did/);
  assert.match(a.hist, /2 other state laws took effect in the same period/);
  assert.doesNotMatch(a.hist, /first sign/, "with no baseline the direction is not claimed either");
  assert.match(a.news.b, /cannot separate this law from them/);
  assert.match(a.mem, /the record could not show what their Fair Wages Act did/);
});

test("the inconclusive record draws no random numbers", () => {
  const g = begin(835); carry(g);
  stub(g, 1);
  const before = g.run("R");
  g.run("G.n.q=G.nlaws[0].q+6;npcLawReview()");
  assert.equal(g.run("R"), before, "writing the inconclusive record never draws from the seeded stream");
});

test("an inconclusive review whose only trouble is thin history does not call the record 'mixed'", () => {
  const src = require("node:fs").readFileSync(__dirname + "/../desktop-preview/src/office.js", "utf8");
  assert.match(src, /kk=="mixed"\?"the record is mixed":"the record is too thin to judge"/);
});
