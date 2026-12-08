"use strict";
// Electoral competition: who a first-time candidate is recruited to run against, what a primary is worth to an incumbent,
// and the national tide. Every test here is about a real game built by newGame and the game's own contest model.
const test = require("node:test"), assert = require("node:assert"), { load } = require("./harness.js");

// a private citizen in a given state, party and seed (the path the setup wizard's citizen start takes)
function citizen(st, pt, sd) {
  const g = load();
  g.el("st").value = st; g.el("pt").value = pt; g.el("sd").value = String(sd);
  g.el("nm").value = "Tester"; g.el("ix").value = pt === "D" ? "-45" : "45";
  g.run(`newGame(${JSON.stringify({ st, pt, sd, start: "citizen", se: "comp", nm: "Tester", ix: pt === "D" ? -45 : 45, pri: ["edu", "hlt"] })})`);
  g.run("render=function(){}");
  return g;
}

test("a first-time candidate is recruited onto an open seat, never handed a primary against a sitting member", () => {
  for (const [st, pt, sd] of [["OH", "D", 3], ["OH", "D", 8], ["TX", "R", 3], ["TX", "R", 12]]) {
    const g = citizen(st, pt, sd);
    const r = g.run(`(()=>{const me=G.me,yr=2028,p=me.p,M=G.leg.filter(m=>!m.P),
      openOwn=M.filter(m=>m.p==p&&!willRun(m,"seat",yr,G.home)),s=recruitSeat(me,yr);
      return{n:openOwn.length,isOpen:s&&!willRun(s,"seat",yr,G.home),sameParty:!!(s&&s.p===p),id:s&&s.id}})()`);
    assert.ok(r.id, `${st}/${pt}/${sd}: there is a seat to contest`);
    assert.equal(r.sameParty, true, `${st}/${pt}/${sd}: the party recruits on its own side of the ballot`);
    assert.ok(r.n > 0, `${st}/${pt}/${sd}: the party has at least one opening in this chamber (${r.n})`);
    assert.equal(r.isOpen, true, `${st}/${pt}/${sd}: with an opening available the recruit goes to an open seat`);
  }
});

test("the candidacy screen and the race agree: the seat shown is the seat that will be contested", () => {
  const g = citizen("OH", "D", 8);
  const r = g.run(`(()=>{const inc=incOf("seat",2028),C=buildContest("seat",2028,{});
    return{same:!!(inc&&C.seat&&inc.id===C.seat.id),runs:!!C.runs,incInPrimary:!!(C.seat&&C.hop[G.me.p].includes(C.seat)),
      willRun:inc?willRun(inc,"seat",2028,G.home):null}})()`);
  assert.equal(r.same, true, "the card names the holder of the seat buildContest will use");
  assert.equal(r.runs, r.willRun, "willRun and the contest's own runs flag are the same test");
  assert.equal(r.incInPrimary, false, "an open seat does not put its retiring member into the primary");
});

test("an open seat draws a contested primary instead of handing the player the nomination", () => {
  for (const [st, pt, sd] of [["OH", "D", 3], ["OH", "D", 8], ["TX", "R", 3]]) {
    const g = citizen(st, pt, sd);
    const r = g.run(`(()=>{const C=buildContest("seat",2028,{}),me=G.me,L=C.hop[me.p]||[],
      sh=primShares(C,L,me.p);
      return{runs:!!C.runs,n:L.length,meShare:+(sh[me.id]||0).toFixed(1),
        rivals:L.filter(x=>x!==me).length,sum:+Object.values(sh).reduce((a,b)=>a+b,0).toFixed(1)}})()`);
    assert.equal(r.runs, false, `${st}/${pt}/${sd}: the seat is open`);
    assert.ok(r.rivals >= 1, `${st}/${pt}/${sd}: an open seat puts a rival on the same primary ballot`);
    assert.ok(r.meShare < 100 && r.meShare > 0, `${st}/${pt}/${sd}: the nomination is not automatic (${r.meShare}%)`);
    assert.ok(Math.abs(r.sum - 100) < 0.6, `${st}/${pt}/${sd}: the primary shares add up`);
  }
});

test("holding a seat is worth less in a primary when the incumbent is vulnerable, and that is what the terms show", () => {
  const g = citizen("OH", "D", 8);
  const r = g.run(`(()=>{const C=buildContest("seat",2028,{}),inc=C.seat;if(!inc||inc.P)return null;
    inc.sc=0;inc.yrs=2;const clean=incHold(inc),tClean=pTerms(C,inc,inc.p).inc;
    inc.sc=1;inc.yrs=20;const weak=incHold(inc);
    return{clean,weak,tClean,range:clean>=.05&&weak<=.95,capped:clean<=.95&&weak>=.05}})()`);
  assert.ok(r, "the sample race has a sitting member holding the seat");
  assert.ok(r.clean > r.weak, `a scandal-hit, long-serving incumbent is easier to challenge (${r.clean} vs ${r.weak})`);
  assert.equal(r.tClean, r.clean, "the primary's stated incumbency term is the one the score uses");
  assert.ok(r.range && r.capped, "the term stays inside the model's bounds");
});

test("a national tide moves every race, midterms more than other years, and it is measured against the White House party", () => {
  const g = citizen("OH", "D", 8);
  const r = g.run(`(()=>{const n=G.n,q=n.q,u=n.u,mo=n.mood,was=n.pp;
    n.u=4.4;n.mood=0;n.q=0;const a=natTide();n.q=12;const b=natTide();
    n.u=6.4;const bad=natTide();
    const C=buildContest("seat",2028,{});
    n.u=4.4;n.pp="D";const asD=termsOf(C,{poll:1}).x.P.find(p=>p[0]==="National tide");
    n.pp="R";const asR=termsOf(C,{poll:1}).x.P.find(p=>p[0]==="National tide");
    n.q=q;n.u=u;n.mood=mo;n.pp=was;
    return{a:a.s,b:b.s,bad:bad.s,mid:[a.mid,b.mid],dTerm:asD&&asD[1],rTerm:asR&&asR[1]}})()`);
  assert.equal(r.mid[0], 0, "2027 is not a midterm year for this calendar");
  assert.equal(r.mid[1], 1, "2030 is a midterm year");
  assert.ok(r.b > r.a, `the midterm tide is larger than the off-year tide (${r.a} vs ${r.b})`);
  assert.ok(r.bad > r.b, `a worse economy swings more against the president's party (${r.b} vs ${r.bad})`);
  assert.ok(r.dTerm < 0, "a Democratic White House makes the tide a headwind for a Democratic candidate");
  assert.ok(r.rTerm > 0, "and a tailwind for the Republican");
});

test("a challenger's standing with their own party grows from the record they actually build", () => {
  const g = citizen("OH", "D", 8);
  const before = g.run("primScore(G.me,G.me.p)");
  const after = g.run(`(()=>{G.me.acc=G.me.acc||[];for(let i=0;i<3;i++)G.me.acc.push({q:0,t:"Test law "+i,iss:["edu"]});G.yrs=8;return primScore(G.me,G.me.p)})()`);
  assert.ok(after > before + 0.2, `three laws and eight years of service raise party standing (${before.toFixed(2)} to ${after.toFixed(2)})`);
  const fresh = citizen("OH", "D", 8).run("primScore(G.me,G.me.p)");
  assert.ok(Math.abs(fresh - before) < 1e-9, "and a new career starts from the same place every time");
});

test("an incumbent's general-election record term penalises the damaged candidate and not the clean one", () => {
  const g = citizen("OH", "D", 8);
  // a U.S. House race with its sitting member on the November ballot (the seat a candidate from below would face)
  const r = g.run(`(()=>{const C=buildContest("ush",2028,{}),inc=C.seat;if(!inc||inc.P)return null;
    C.ph="gen";C.nom[inc.p]=inc;C.hop[inc.p]=[inc];C.nom[inc.p==="D"?"R":"D"]=C.hop[inc.p==="D"?"R":"D"][0];
    const row=()=>{const t=termsOf(C,{poll:1}).x.P.find(p=>p[0]==="Incumbent’s record");return t?t[1]:null};
    inc.sc=0;inc.yrs=2;const clean=row();
    inc.sc=1;inc.yrs=20;const damaged=row();
    inc.sc=0;inc.yrs=2;
    return{clean,damaged,party:inc.p}})()`);
  assert.ok(r, "the sample race has a sitting member on the ballot");
  assert.notEqual(r.clean, null, "the general election explains what the incumbent's record is worth");
  // the term is expressed in the Democratic candidate's share, so it moves the incumbent's own party down when damaged
  const side = r.party === "D" ? 1 : -1;
  assert.ok((r.damaged - r.clean) * side < 0, `a damaged incumbent costs their own party votes (${r.clean} vs ${r.damaged}, incumbent ${r.party})`);
});
