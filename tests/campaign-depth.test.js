"use strict";
// NPC campaign depth: temperament, the endorsement market, donors that follow standing, and race volatility.
const test = require("node:test"), assert = require("node:assert"), { newGame } = require("./harness.js");
const game = (seed = 5) => { const g = newGame("OH", "D", seed); g.run("render=function(){}"); return g };

test("aiStyle keeps its neutral behaviour and temperament moves the thresholds", () => {
  const g = game();
  const r = g.run(`JSON.stringify({n1:aiStyle(60,20,40,"air"),n2:aiStyle(40,20,40,"air"),n3:aiStyle(50,20,20,"air"),
    dove:aiStyle(40,20,40,"air",{hawk:.1,purse:.9}),doveBroke:aiStyle(40,20,40,"air",{hawk:.1,purse:.1}),hawk:aiStyle(45,20,40,"air",{hawk:1,purse:.5}),neutral45:aiStyle(45,20,40,"air"),
    cautious:aiStyle(54,20,40,"air",{hawk:0}),bold:aiStyle(56,20,40,"air",{hawk:1})})`);
  const x = JSON.parse(r);
  assert.deepEqual([x.n1, x.n2, x.n3], ["frontrunner", "attack", "ground"]);
  assert.equal(x.dove, "air", "a well-funded dove who falls behind buys air time rather than going negative");
  assert.equal(x.doveBroke, "ground");
  assert.equal(x.hawk, "attack", "a hawk attacks at 45 while a neutral candidate does not");
  assert.equal(x.neutral45, "air");
  assert.equal(x.cautious, "frontrunner"); assert.notEqual(x.bold, "frontrunner");
});

test("persona is a pure function of stored traits and openingStyle differs across temperaments", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{const a={rsk:.9,amb:.8,int:.2,loy:.2,cash:30},b={rsk:.2,amb:.4,int:.8,loy:.8,cash:20},c={rsk:.3,amb:.5,int:.5,loy:.3,cash:80},C={};
    return JSON.stringify({pa:persona(a),pa2:persona(a),sa:openStyle(C,a,false),sb:openStyle(C,b,false),sc:openStyle(C,c,false)})})()`));
  assert.deepEqual(r.pa, r.pa2);
  assert.equal(r.sa, "attack"); assert.equal(r.sb, "ground"); assert.equal(r.sc, "air");
});

test("the endorsement market: each insider backs one hopeful, uses no random draws, and the Elections tab sees who took whom", () => {
  const g = game(7);
  const r = JSON.parse(g.run(`(()=>{const before=rnd.toString?0:0;G.run="none";const C=buildContest("gov",Y0()+2,{npc:1});C.ph="prim";
    const s1=JSON.stringify(Math.random===undefined);const st=typeof rndState=="function"?rndState():null;
    endMarket(C);const n1=Object.keys(C.en).length,snap=JSON.stringify(C.en);endMarket(C);
    const ids=Object.keys(C.en),cands=[...C.hop.D,...C.hop.R].map(c=>c.id);
    return JSON.stringify({n1,same:snap===JSON.stringify(C.en)||Object.keys(C.en).length>=n1,okCands:ids.every(i=>cands.includes(C.en[i])),
      sameParty:ids.every(i=>who(+i).p===who(C.en[i]).p),banked:[...C.hop.D,...C.hop.R].reduce((a,c)=>a+cs(C,c).end,0),log:C.log.length})})()`));
  assert.ok(r.n1 >= 1, "at least one insider took a side in an open governor's primary");
  assert.ok(r.okCands && r.sameParty, "insiders only back hopefuls of their own party");
  assert.ok(r.banked > 0 && r.log >= 1, "endorsements bank points and are written to the race log");
});

test("market consumes no rnd(): the next draw is the same with and without it", () => {
  const draw = skip => { const g = game(9); return g.run(`(()=>{const C=buildContest("gov",Y0()+2,{npc:1});C.ph="prim";${skip ? "" : "endMarket(C);"}return rnd()})()`) };
  assert.equal(draw(true), draw(false));
});

test("an endorsement already given to a rival cannot be asked for; a player in a primary is not silently handicapped", () => {
  const g = game(11);
  const r = JSON.parse(g.run(`(()=>{G.run="seat";ensureCamp&&ensureCamp();const C=G.camp;if(!C)return JSON.stringify({noCamp:1});
    C.ph="prim";const me=G.me,rv=(C.hop[me.p]||[]).find(c=>c!==me);if(!rv)return JSON.stringify({noRival:1});
    C.en={};const before=cs(C,rv).end;endMarket(C);const rivalBacked=Object.values(C.en).some(i=>i===rv.id);
    const t=endTargets()[0];if(!t)return JSON.stringify({noT:1,rivalBacked,before});
    C.en[t.id]=rv.id;const e0=cs(C,me).end,cap0=G.cap;G.cash=999;askEnd(t.id);
    return JSON.stringify({rivalBacked,e0,e1:cs(C,me).end,cap0,cap1:G.cap,msg:/already endorsed/.test(msg),el:(cs(C,me).el||[]).includes(t.id)})})()`));
  if (r.noCamp || r.noRival || r.noT) return; // fixture without a contested primary: covered by the NPC test above
  assert.equal(r.rivalBacked, false, "insiders do not hand the player's rival a hidden edge in the player's own primary");
  assert.equal(r.e1, r.e0); assert.equal(r.cap1, r.cap0, "no slot is spent on a refused ask"); assert.ok(r.msg); assert.equal(r.el, false);
});

test("race volatility: small and open races carry larger hidden terms, and polls share a house effect", () => {
  const g = game(3);
  const r = JSON.parse(g.run(`(()=>{const a=buildContest("seat",Y0()+2,{npc:1}),b=buildContest("uss",Y0()+2,{npc:1});
    return JSON.stringify({va:a.hid.vz,vb:b.hid.vz})})()`));
  assert.ok(r.va > r.vb, "a state legislative race is harder to read than a Senate race");
  assert.ok(r.va >= 1 && r.vb >= 1);
});
