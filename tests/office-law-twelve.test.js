"use strict";
// The record promises that a law is checked again at twelve quarters. This is that check: an early result holds,
// reverses, or fades into the normal swing; the sponsor answers at half weight when it holds or reverses, nothing moves
// when it fades, and the second reading is written down either way. Nothing here is recomputed from a random stream.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

function begin(seed = 841) { const g = newGame("OH", "D", seed); g.run("render=function(){}"); return g; }
function carry(g) {
  return g.run(`(()=>{const sp=members("SH").find(m=>!m.P);
   lawOf({id:94001,t:"Fair Wages Act",sp:{id:sp.id,p:sp.p},ch:"SH",lvl:"S",org:"SH",p:[{t:"mw",d:1.25}],fin:[{t:"mw",d:1.25}],
    hist:[{q:"Q1 2027",ev:"passage",t:"Passed the House"}],qn:G.n.q},false);
   return who(sp.id).id})()`);
}
const E = (q, du, dp, dh, n, ovn = 0) => ({ q, du, dp, dh, hq: [0, 0, 0, 0, 0], se: [], ev: { n, why: [] }, cx: { matched: true, impl: 1, court: 0, ov: [], ovn } });
function twelve(g, six, now, at) {
  g.run(`(()=>{const r=G.nlaws[0];r.done=1;r.lg={6:__qaData.six,12:__qaData.now};
   G.n.q=r.q+__qaData.at})()`, {six,now,at:at??12});
}
const read = g => JSON.parse(g.run(`JSON.stringify({ap:who(G.nlaws[0].sp.id).ap||50,done12:G.nlaws[0].done12,
 car:(who(G.nlaws[0].sp.id).car||[]).map(c=>c.t).join(" | "),hist:(G.al.ev.filter(e=>e.k=="state").slice(-1)[0]||{}).t,
 news:G.news[0]||{},dig:(G.dig||[]).map(d=>d.t).join(" | ")})`));

test("a result that holds is confirmed at twelve quarters and the sponsor keeps the credit", () => {
  const g = begin(); carry(g);
  twelve(g, E(6, -.6, -.7, -.5, 3), E(12, -.5, -.6, -.4, 3));
  const before = g.run("who(G.nlaws[0].sp.id).ap||50");
  g.run("npcLawTwelve()");
  const a = read(g);
  assert.equal(a.done12, 1, "the second reading is recorded once");
  assert.ok(a.ap > before, "the sponsor gains again at half weight: " + [before, a.ap]);
  assert.match(a.car, /The Fair Wages Act held at twelve quarters/);
  assert.match(a.hist, /twelve quarters on, the Fair Wages Act still looks to be working/);
  assert.match(a.hist, /Its sponsor/);
  assert.equal(a.news.h, "Fair Wages Act twelve quarters on");
  assert.match(a.news.b, /still looks to be working/);
  const n = a.dig.split(" | ").length; g.run("npcLawTwelve()"); assert.equal(read(g).dig.split(" | ").length, n, "it is not read twice");
});

test("a result that reverses costs the sponsor at twelve quarters, in plain words", () => {
  const g = begin(842); carry(g);
  twelve(g, E(6, -.6, -.7, -.5, 3), E(12, .6, .7, .5, 3));
  const before = g.run("who(G.nlaws[0].sp.id).ap||50");
  g.run("npcLawTwelve()");
  const a = read(g);
  assert.ok(a.ap < before, "the turn costs standing: " + [before, a.ap]);
  assert.match(a.car, /did not hold at twelve quarters/);
  assert.match(a.hist, /turned the other way/);
  assert.match(a.news.b, /turned the other way/);
  assert.doesNotMatch(a.news.b, /still looks to be/, "the early verdict is not repeated as if nothing changed");
});

test("a result that fades moves nothing and claims neither success nor failure", () => {
  const g = begin(843); carry(g);
  twelve(g, E(6, -.6, -.7, -.5, 3), E(12, .02, -.05, 0, 3));
  const before = g.run("who(G.nlaws[0].sp.id).ap||50");
  g.run("npcLawTwelve()");
  const a = read(g);
  assert.equal(a.ap, before, "nothing is credited or blamed for a result inside the normal swing");
  assert.match(a.car, /did not hold at twelve quarters/);
  assert.match(a.news.b, /did not hold/);
  assert.match(a.news.b, /nothing can be confirmed or denied/);
  assert.doesNotMatch(a.news.b, /it failed|backfired/i);
  assert.match(a.hist, /faded into the normal swing/);
});

test("a crowded second window does not deny a well-measured early result: persistence is read from the figures", () => {
  const g = begin(848); carry(g);
  const thin = E(12, -.5, -.6, -.4, 1, 6); thin.ev.why = ["6 other laws took effect in the same period (A, B, C)"];
  twelve(g, E(6, -.6, -.7, -.5, 3), thin);
  const before = g.run("who(G.nlaws[0].sp.id).ap||50");
  g.run("npcLawTwelve()");
  const a = read(g);
  assert.ok(a.ap > before, "the measured difference persisted, so the early result is confirmed: " + [before, a.ap]);
  assert.ok(Math.abs(a.ap - before - 1.2) < 0.01, "and the weight is the six-quarter evidence, not the crowded second window: " + (a.ap - before));
  assert.match(a.hist, /still looks to be working/);
  assert.match(a.car, /held at twelve quarters/);
  assert.doesNotMatch(a.dig, /could not/);
});

test("a review that ended without a verdict is not reopened at twelve quarters", () => {
  const g = begin(844); carry(g);
  twelve(g, E(6, -.6, -.7, -.5, 1, 6), E(12, -.5, -.6, -.4, 3));
  const before = g.run("who(G.nlaws[0].sp.id).ap||50");
  g.run("npcLawTwelve()");
  const a = read(g);
  assert.equal(a.done12, 1);
  assert.equal(a.ap, before, "only an early result can be confirmed or fade");
  assert.equal(a.car, "", "nothing is put on the sponsor's career record");
  assert.doesNotMatch(String(a.hist || ""), /twelve quarters on/);
  assert.notEqual(a.news.h, "Fair Wages Act twelve quarters on");
});

test("an old save does not replay second readings it slept through", () => {
  const g = begin(845); carry(g);
  twelve(g, E(6, -.6, -.7, -.5, 3), E(12, -.5, -.6, -.4, 3), 30);
  g.run("npcLawTwelve()");
  const a = read(g);
  assert.equal(a.done12, 1, "the check is marked as passed");
  assert.equal(a.car, "", "but no record is invented for a quarter long gone");
  assert.doesNotMatch(a.dig, /Twelve quarters on/);
});

test("the player's own law gets the same second reading in the diary, without a second approval move", () => {
  const g = begin(846);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const h=h0();G.snap.push({q:G.n.q-12,t:"My Own Act",iss:[],u:h.u,pov:h.pov,h:h.h,nu:G.n.u,id:9,gs:{},done:1,
   lg:{6:{q:6,du:-.6,dp:-.7,dh:-.5,ev:{n:3,why:[]},cx:{matched:true,impl:1,court:0,ov:[],ovn:0}},
       12:{q:12,du:-.5,dp:-.6,dh:-.4,ev:{n:3,why:[]},cx:{matched:true,impl:1,court:0,ov:[],ovn:0}}}});
   const pub0=(G.pub||[]).length;lawReview();return{done12:G.snap.find(x=>x.id==9).done12,pub:(G.pub||[]).length-pub0,dig:G.dig[0].t}})())`));
  assert.equal(r.done12, 1);
  assert.match(r.dig, /^Twelve quarters on, /, "the second reading is reported in the diary: " + r.dig);
  assert.match(r.dig, /still looks to be working/);
  assert.equal(r.pub, 0, "approval was already moved by the six-quarter judgement and is not moved twice");
});

test("the second reading draws no random numbers", () => {
  const g = begin(847); carry(g);
  twelve(g, E(6, -.6, -.7, -.5, 3), E(12, .6, .7, .5, 3));
  const before = g.run("R");
  g.run("npcLawTwelve()");
  assert.equal(g.run("R"), before);
});

test("an older career cannot receive a retroactive sponsor bonus one quarter late",()=>{
 const g=begin(848);carry(g);
 twelve(g,E(6,-.6,-.7,-.5,3),E(12,-.5,-.6,-.4,3),13);
 const before=read(g);
 g.run("npcLawTwelve()");
 const after=read(g);
 assert.equal(after.ap,before.ap);
 assert.equal(after.dig,before.dig);
 assert.equal(after.done12,1);
});
test("a second reading does not cross state lines",()=>{
 const g=begin(849);carry(g);
 twelve(g,E(6,-.6,-.7,-.5,3),E(12,-.5,-.6,-.4,3));
 g.run('G.nlaws[0].state="TX"');
 const before=read(g);
 g.run("npcLawTwelve()");
 assert.deepEqual(read(g),before);
});

test("a player loading an older reviewed law gets no backdated twelve-quarter news",()=>{
 const g=begin(850);
 const result=g.run(`(()=>{const h=h0(),row={q:G.n.q-13,t:"Archive Act",iss:[],u:h.u,pov:h.pov,h:h.h,nu:G.n.u,id:919,gs:{},done:1,lg:__qaData};
   G.snap.push(row);const count=G.news.length;lawReview();
   return [row.done12,G.news.length-count,G.dig.some(x=>x.t.includes("Archive Act"))]})()`,
   {6:E(6,-.6,-.7,-.5,3),12:E(12,.6,.7,.5,3)});
 assert.deepEqual([...result],[1,0,false]);
});
