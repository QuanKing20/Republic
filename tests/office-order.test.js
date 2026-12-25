"use strict";
// The Office decision queue puts what closes this quarter first, and drops whip stories about bills nobody can vote on.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const game = () => { const g = load(); g.run('newGame({st:"OH",pt:"D",sd:33,nm:"Order QA",start:"office",age:41,se:"comp"});G.intro=0;MN.on=0;render=function(){}'); return g; };
test("ranks: a Senate appointment, a vote and a signature outrank a request, a story and a constituent letter", () => {
  const g = game();
  const r = J(g, `(()=>{const q=G.n.q,mk=(k,o)=>({k,q,due:q+3,st:"open",...o});
   const R=x=>deskRank(x);return {sen:R(mk("ask",{sub:"senapp"})),vote:R(mk("vote",{})),ask:R(mk("ask",{})),sto:R(mk("sto",{})),con:R(mk("con",{})),late:R(mk("con",{due:q+1})),pri:R(mk("ask",{pri:2})),
    sorted:[mk("con",{id:1}),mk("sto",{id:2}),mk("ask",{id:3}),mk("vote",{id:4}),mk("ask",{id:5,sub:"senapp"})].sort(inboxOrder).map(i=>i.id)}})()`);
  assert.ok(r.sen > r.vote && r.vote > r.ask && r.ask > r.sto && r.sto > r.con, JSON.stringify(r));
  assert.ok(r.late > r.con + 20, "a letter due before advancing outranks one with time");
  assert.ok(r.pri > r.ask, "a flagged item outranks its kind");
  assert.deepEqual(r.sorted, [5, 4, 3, 2, 1]);
});
test("the desk queue shows a bill awaiting your signature before constituent letters", () => {
  const g = game();
  const r = J(g, `(()=>{const q=G.n.q;G.off=1;G.gov=G.me;G.inbox=[{id:901,k:"con",q,due:q+3,st:"open",t:"Letter A",body:"b",opts:[{id:"ok",l:"ok"}],cid:1,mid:null},{id:902,k:"ask",q,due:q+3,st:"open",t:"A request",body:"b",opts:[{id:"ok",l:"ok"}]}];
   const b=mkB("Signing Act",[{t:"mw",d:1}],{id:members("SH").find(m=>!m.P&&m.id).id,p:"R"},h0(),G.bid++);fileBill(b,"SH",false);b.st="exec";
   const Q=dkQueue(officeWork());return Q.map(x=>x.k)})()`);
  const iB = r.findIndex(k => k[0] == "b"), iA = r.indexOf("i902"), iC = r.indexOf("i901");
  assert.ok(iB >= 0 && iA >= 0 && iC >= 0, JSON.stringify(r));
  assert.ok(iB < iA && iA < iC, "signature, then request, then letter: " + JSON.stringify(r));
});
test("a whip story is dropped once the chair has declined the bill, and is not posted for it", () => {
  const g = game();
  const r = J(g, `(()=>{const q=G.n.q;for(const z of G.bills)z.st="dead";const P=parse("Spend $120 million on schools.",G.S[G.home],false).P;
   const b=mkB("Whip Act",P,{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,pch(),false);
   const it={id:950,k:"sto",key:"wh"+b.id,bill:b.id,q,due:q+3,st:"open",t:"whip",body:"b",opts:[{id:"ok",l:"ok"}]};G.inbox=[it];
   const live=officeInboxItem(it);b.hs=2;const declined=officeInboxItem(it);b.hs=0;b.hn=1;const heard=officeInboxItem(it);b.st="dead";const dead=officeInboxItem(it);
   return {live,declined,heard,dead,dead2:whipDead({k:"sto",key:"wh999",bill:999})}})()`);
  assert.equal(r.live, true); assert.equal(r.declined, false, "declined bill: whip story hidden"); assert.equal(r.heard, true, "once heard, a whip story matters again"); assert.equal(r.dead, false); assert.equal(r.dead2, true);
});
test("the Office desk markup lists the signature before the request and the letter", () => {
  const g = game();
  const html = g.run(`(()=>{const q=G.n.q;G.off=1;G.gov=G.me;G.inbox=[{id:901,k:"con",q,due:q+3,st:"open",t:"LETTERMARK",body:"b",opts:[{id:"ok",l:"ok"}],cid:1,mid:null},{id:902,k:"ask",q,due:q+3,st:"open",t:"REQUESTMARK",body:"b",opts:[{id:"ok",l:"ok"}]}];
   const b=mkB("SIGNMARK Act",[{t:"mw",d:1}],{id:members("SH").find(m=>!m.P&&m.id).id,p:"R"},h0(),G.bid++);fileBill(b,"SH",false);b.st="exec";return officeDeskH(officeWork())})()`);
  const a = html.indexOf("SIGNMARK"), r = html.indexOf("REQUESTMARK"), l = html.indexOf("LETTERMARK");
  assert.ok(a > 0 && r > 0 && l > 0, "all three rows present");
  assert.ok(a < r && r < l, `order: signature ${a}, request ${r}, letter ${l}`);
});

test("a follow-up to the player's own choice outranks another executive item that is due sooner", () => {
  const g = previewLoader()(); g.run('newGame({st:"OH",pt:"D",sd:33,nm:"Rank QA",start:"office",age:41,se:"safe"});G.intro=0;MN.on=0;render=function(){}');
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const q=G.n.q,rec={k:"exec",pri:9,due:q+3,fu:1},bud={k:"exec",pri:4,due:q+1};return{rec:deskRank(rec),bud:deskRank(bud),first:[bud,rec].sort(inboxOrder)[0]===rec}})())`));
  assert.ok(r.rec > r.bud, JSON.stringify(r)); assert.equal(r.first, true);
});
