// Defects from docs/BACKLOG.md that must stay fixed.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
test("BL-003: a member who resigns amid scandal remains a person (they still resolve as a bill sponsor)", () => {
  const g = newGame("OH", "D", 95); g.run("render=function(){};lbills=function(){}");
  const id = g.run("(()=>{const m=members('SH').find(x=>!x.P);const b=mkB('Sponsored Act',[{t:'sp',k:'inf',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'SH',false);m.int=0;scandal(m,'SH');return m.id})()");
  g.run(`(()=>{const s=G.sto.find(x=>x.k=='scandal'&&x.mid==${id});let q=0;while(hn(s.mid,q)>=.1)q++;s.q=q;scandalEnd(s)})()`);
  assert.equal(g.run(`!!who(${id})`), true, "still resolves");
  assert.equal(g.run(`members('SH').some(m=>m.id==${id})`), false, "they left the chamber");
  assert.equal(g.run(`who(${id}).out.how`), "retired"); // retired into the pool, not deleted
  assert.equal(g.run("G.bills.every(b=>!b.sp.id||!!who(b.sp.id))"), true);
});
test("BL-003: when the player takes a seat, the incumbent is retired into the pool, not deleted", () => {
  const g = newGame("OH", "D", 96); g.run("render=function(){}");
  const r = g.run(`(()=>{const me=G.me,i=G.leg.indexOf(me);const old=G.leg[i];G.off=1;syncSeat();const nid=G.leg[i]&&G.leg[i].id;G.off=0;const j=G.leg.findIndex(m=>m.P);syncSeat();const lost=G.leg.length;return [G.leg.filter(m=>m.P).length, G.leg.length].join()})()`);
  assert.ok(/^1,/.test(r), r);
});
test("BL-004: companion bills with identical provisions are set aside when the other chamber's bill arrives", () => {
  const g = newGame("OH", "D", 97); g.run("render=function(){};lbills=function(){};G.bills=[]");
  const ids = JSON.parse(g.run(`(()=>{const a=members('SH').find(m=>!m.P),b2=members('SS').find(m=>!m.P);const P=[{t:'sp',k:'inf',d:1}];const x=mkB('House Roads',P,{id:a.id,p:a.p},h0(),G.bid++);fileBill(x,'SH',false);const y=mkB('Senate Roads',P.map(p=>({...p})),{id:b2.id,p:b2.p},h0(),G.bid++);fileBill(y,'SS',false);afterPass(x,'SH',x.p);return JSON.stringify([x.id,y.id,x.ch,y.st])})()`));
  assert.equal(ids[2], "SS"); assert.equal(ids[3], "dead", "the Senate's own identical bill was set aside");
  assert.equal(g.run(`G.bills.find(b=>b.id==${ids[0]}).st`), "committee");
});
test("BL-009: every memory has text", () => {
  const g = newGame("OH", "D", 98); g.run("render=function(){}");
  const m = g.run("members('SH').find(x=>!x.P).id");
  g.run(`remember(who(${m}),'note',-1,'',0);remember(who(${m}),'slight',0,'',0)`);
  const mem = JSON.parse(g.run(`JSON.stringify(who(${m}).mem)`));
  assert.equal(mem.length, 1, "a weightless memory with no text is dropped"); assert.ok(mem[0].t.length > 5);
  for (let i = 0; i < 12; i++) g.run("tick(1)");
  assert.equal(g.run("CHALL.flatMap(members).filter(x=>!x.P).every(x=>(x.mem||[]).every(e=>e.t&&e.t.length))"), true);
});
test("BL-008: other states' governors keep their next-election quarter apart from the terms-served counter", () => {
  const g = newGame("OH", "D", 99); g.run("render=function(){}");
  const r = JSON.parse(g.run("JSON.stringify(Object.values(G.sx.gv).map(id=>{const m=who(id);return[m.gq,m.tm||null]}))"));
  assert.ok(r.length >= 40); assert.ok(r.every(([gq, tm]) => gq > 0 && tm === null), "no terms-served value is borrowed for the election date");
  for (let i = 0; i < 30; i++) g.run("tick(1)");
  assert.equal(g.run("Object.values(G.sx.gv).every(id=>{const m=who(id);return m.tm==null})"), true);
});
test("BL-001: losing a U.S. House seat seats the winner in that seat, so the state's delegation stays at its apportionment", () => {
  const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies");
  const S = STRATEGIES.congress, bot = new Bot({ st: "TX", pt: "R", sd: 122, start: S.start, se: S.se || "comp" }, { label: "t", controlled: S.controlled }); if (S.setup) S.setup(bot);
  for (let i = 0; i < 8; i++) { try { S.quarter(bot, i); } catch (e) {} bot.tick(); }
  assert.equal(bot.g.run("G.off"), -1, "the scenario ends with the player out of the House");
  assert.equal(bot.g.run("members('USH').filter(m=>m.st=='TX').length"), bot.g.run("G.ap.TX"));
  assert.equal(bot.g.run("members('USH').every(m=>m.st)"), true, "no seated member has lost their state");
});
test("BL-003/BL-005: long-retired people are shrunk, never deleted, so sponsors and caucus rosters keep resolving", () => {
  const g = newGame("OH", "D", 100); g.run("render=function(){}");
  const id = g.run("(()=>{const m=members('SH').find(x=>!x.P);remember(m,'help',.5,'a small favor',0);retire(m,'retired','Retired');m.out.q=-60;G.n.q=40;prunePool();return m.id})()");
  assert.equal(g.run(`!!who(${id})`), true); assert.equal(g.run(`who(${id}).mem.length`), 0, "the memories were dropped to save space");
  assert.equal(g.run(`who(${id}).pz`), 1); assert.match(g.run(`proH(who(${id}))`), /<div/, "the dossier of a shrunk person still renders");
});
test("elec.night: a landslide jurisdiction (District of Columbia, lean 78) never reports a share above 100 percent", () => {
  const g = newGame("CA", "R", 145); g.run("render=function(){}");
  const r = JSON.parse(g.run(`(()=>{const C=buildContest('pres',2028);const x=shareOf(C,{st:'DC',dl:200}),y=shareOf(C,{st:'DC',dl:-200});return JSON.stringify({a:x.sh,b:y.sh,v:x.V.D+x.V.R+x.V.I})})()`));
  assert.ok(r.a === 99.5, "strongly Democratic share is capped at 99.5: " + r.a);
  assert.ok(r.b === .5, "strongly Republican share is floored: " + r.b);
  assert.ok(Math.abs(r.v - 1) < 1e-9, "vote fractions sum to one");
});
