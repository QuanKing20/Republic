"use strict";
// Rule XXII practice: a Senate leader short of 60 can win the last votes by accepting an amendment the holdouts want.
// The player's own bill is their text, so the trade is offered to them as a decision; NPC bills are negotiated by the
// majority leader. Nothing may pass on fewer than 60 Yeas.
const test = require("node:test"), assert = require("node:assert"), { newGame } = require("./harness.js");

function seat(seed = 41) {
  const g = newGame("OH", "D", seed); g.run("render=function(){};G.bills=[];G.off=1;syncSeat()");
  const bid = g.run(`(function(){const b=mkB('Senate Transit Act',[{t:'sp',k:'inf',d:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,'USS',false);b.ch='USS';b.st='calendar';G.bills.push(b);return b.id})()`);
  g.run(`(function(){const b=G.bills.find(x=>x.id==${bid});
    b.cdoffer={P:b.p.map(p=>({...p,o:2})),names:['Sen. Adeyemi (D, Labor) offered an amendment: cut the program to 60% of its size']};
    G.inbox.push({id:9001,k:'floor',sub:'clot',bill:${bid},q:G.n.q,due:G.n.q+3,st:'open',opts:[{id:'take',l:'Accept the amendment'},{id:'hold',l:'Hold the text'}],why:'Cloture failed, Yeas 52, Nays 44.'})})()`);
  return { g, bid };
}

test("accepting the amendment changes the Senate text and records the negotiation", () => {
  const { g, bid } = seat();
  const before = g.run(`JSON.stringify(G.bills.find(x=>x.id==${bid}).p)`);
  g.run("inboxAct(9001,'take')");
  const r = JSON.parse(g.run(`JSON.stringify({ver:G.bills.find(x=>x.id==${bid}).ver.USS,p:G.bills.find(x=>x.id==${bid}).p,cdeal:G.bills.find(x=>x.id==${bid}).cdeal,hist:G.bills.find(x=>x.id==${bid}).hist.map(h=>h.ev),inbox:G.inbox.find(i=>i.id==9001).st,res:G.inbox.find(i=>i.id==9001).res})`));
  assert.equal(r.cdeal, 1, "the bill records that the trade was taken");
  assert.ok(r.ver, "the Senate text was set");
  assert.equal(JSON.stringify(r.p), before, "the filed text is untouched; the amendment is the Senate's version");
  assert.ok(JSON.stringify(r.ver) !== before, "the Senate version differs from the filed text");
  assert.ok(r.hist.includes("cloture"), "the negotiation is in the bill's record");
  assert.equal(r.inbox, "done");
  assert.match(r.res, /accepted the amendment/i);
});

test("holding the text refuses the trade and leaves the bill as filed", () => {
  const { g, bid } = seat(42);
  const before = g.run(`JSON.stringify(G.bills.find(x=>x.id==${bid}).ver)`);
  g.run("inboxAct(9001,'hold')");
  const r = JSON.parse(g.run(`JSON.stringify({ver:G.bills.find(x=>x.id==${bid}).ver,cdeal:G.bills.find(x=>x.id==${bid}).cdeal,res:G.inbox.find(i=>i.id==9001).res})`));
  assert.equal(r.cdeal, -1);
  assert.equal(JSON.stringify(r.ver), before, "nothing was amended");
  assert.match(r.res, /held your text/i);
});

test("no Senate bill passes on fewer than 60 Yeas", () => {
  const g = newGame("OH", "D", 43); g.run("render=function(){}");
  for (let i = 0; i < 28; i++) g.run("tick(1)");
  const rows = JSON.parse(g.run(`JSON.stringify((G.done||[]).filter(b=>b.pass&&b.pass.USS).map(b=>({t:b.t,y:((b.rc||[]).find(r=>r.kind=='passage'&&r.ch=='USS')||{}).y,clo:!!b.clo})))`));
  for (const r of rows) assert.ok(r.y >= 60, `"${r.t}" passed the Senate with ${r.y} Yeas`);
});
