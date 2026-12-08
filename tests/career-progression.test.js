"use strict";
// Career progression (governor and presidency): age is a public electoral factor for every candidate, institutional leadership counts for advancement,
// and natural careers (no state edits) reach higher office on a fixed matched matrix. See docs/research/career-progression.md.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

const game = () => { const g = newGame("OH", "D", 41); g.run("render=function(){}"); return g; };

test("age doubt is zero up to 72, grows by about 0.12 points a year and is capped at 3", () => {
  const g = game();
  const d = (age) => g.run(`ageDoubt({P:1,age0:${age - Math.floor(0)},id:0})`);
  // the player's age is age0 + quarters/4; the game starts at quarter 0
  assert.equal(d(40), 0);
  assert.equal(d(72), 0);
  assert.ok(Math.abs(d(82) - 1.2) < 1e-9, `82 → ${d(82)}`);
  assert.equal(d(120), 3);
  assert.ok(d(80) < d(90), "older candidates are doubted more");
});

test("age gap favours the younger nominee and is symmetric", () => {
  const g = game();
  const gap = (a, b) => g.run(`ageGap({P:1,age0:${a},id:0},{P:1,age0:${b},id:0})`);
  assert.ok(gap(85, 55) < 0, "an 85-year-old Democrat against a 55-year-old Republican loses points");
  assert.ok(gap(55, 85) > 0, "…and the mirror image gains them");
  assert.equal(gap(55, 85), -gap(85, 55));
  assert.equal(gap(80, 80), 0, "two equally old nominees cancel");
  assert.equal(gap(60, 70), 0, "nobody under 72 is penalised");
});

test("the age term is a public term of the general election and moves the result", () => {
  const g = game();
  g.run(`G.camp=null;G.run="gov";`);
  const out = JSON.parse(g.run(`(()=>{
    const C=buildContest("gov",NEXTY()+ (NEXTY()%4?0:0),{npc:1});const D=cand(C,"D"),R=cand(C,"R");
    const age=(m,a)=>{m.yrs=a};
    D.P=0;R.P=0;
    const one=y=>{D.yrs=y;const T=termsOf(C,{poll:1});const t=T.x.P.find(p=>p[0]=="Age and stamina");return {t:t?t[1]:0,sh:shareOf(C,{poll:1}).sh}};
    const young=one(2),old=one(60);
    return JSON.stringify({young,old,ageD:ageOf(D)});
  })()`));
  assert.equal(out.young.t, 0, "a candidate in the first years of service carries no age term");
  assert.ok(out.ageD > 72, `the old Democrat is ${out.ageD}`);
  assert.ok(out.old.t < 0, `the Democrat's age costs points: ${out.old.t}`);
  assert.ok(out.old.sh < out.young.sh, `Democratic share falls with age: ${out.young.sh} → ${out.old.sh}`);
});

// ---------- institutional leadership
const withRole = (role) => {
  const g = newGame("OH", "D", 77); g.run("render=function(){}");
  g.run(`(()=>{G.off=0;const pl=pch();G.cap=9;if(${JSON.stringify(role)}=="chair"){const c=G.cm[pl][0];c.chair=0;if(!c.mem.includes(0))c.mem.push(0)}
    if(${JSON.stringify(role)}=="leader"){G.ld[pl].lead=0}})()`);
  return g;
};
test("a committee chair and a chamber leader hold institutional standing, a backbencher does not", () => {
  const none = JSON.parse(withRole("none").run("JSON.stringify(instLead())")),
    chair = JSON.parse(withRole("chair").run("JSON.stringify(instLead())")),
    lead = JSON.parse(withRole("leader").run("JSON.stringify(instLead())"));
  assert.equal(none.pts, 0);
  assert.equal(chair.chair, 1); assert.equal(chair.pts, 3);
  assert.equal(lead.lead, 1); assert.equal(lead.pts, 6);
});
test("leadership raises name recognition, standing with party leaders and fundraising", () => {
  const f = (role) => { const g = withRole(role); return JSON.parse(g.run("JSON.stringify({fame:fame(),par:standing().par,cash:(()=>{const c=G.cash;const a=fundRaise();return a})()})")); };
  const base = f("none"), chair = f("chair"), lead = f("leader");
  assert.ok(chair.fame - base.fame >= 2.9 && chair.fame - base.fame <= 3.1, `chair fame +${chair.fame - base.fame}`);
  assert.ok(lead.fame - base.fame >= 5.9 && lead.fame - base.fame <= 6.1, `leader fame +${lead.fame - base.fame}`);
  assert.ok(Math.abs(chair.par - base.par - 3) < 1e-9 && Math.abs(lead.par - base.par - 6) < 1e-9);
  // same seed, same random draw, so the only difference is the multiplier (1 + 0.025 per point)
  assert.ok(chair.cash > base.cash, `chair raises more: ${base.cash} → ${chair.cash}`);
  assert.ok(lead.cash > chair.cash, `a chamber leader raises more than a chair: ${chair.cash} → ${lead.cash}`);
});
test("an executive holds no chamber post, so leadership adds nothing there", () => {
  const g = game(); g.run("G.off=1");
  assert.equal(g.run("instLead().pts"), 0);
});

// ---------- qualifications in party nominations
test("the readiness checklist counts in presidential and statewide primaries, never as a lock", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{
    const out={};G.me.hi=0;G.yrs=3;G.me.acc=[];
    out.pres=stdTerm({k:"pres"});out.gov=stdTerm({k:"gov"});out.seat=stdTerm({k:"seat"});out.ush=stdTerm({k:"ush"});
    G.me.hi=2;out.heldPres=stdTerm({k:"pres"});
    return JSON.stringify(out)})()`));
  assert.ok(r.pres <= -1.5, `an unready State House member is clearly behind for the presidential nomination: ${r.pres}`);
  assert.ok(r.gov <= -1.5, `…and for governor: ${r.gov}`);
  assert.ok(r.pres >= -4 && r.gov >= -4, "the penalty is bounded: it is never a lock");
  assert.equal(r.seat, 0, "the State House seat has no checklist, so no term");
  assert.ok(r.ush > r.pres, "a House seat weighs it less than the presidency");
  assert.ok(r.heldPres >= 0, `a governor, senator or president who has held office is a recognised figure: ${r.heldPres}`);
});
test("the player's primary score and the explained primary terms both carry the qualifications term", () => {
  const g = game();
  const r = JSON.parse(g.run(`(()=>{
    G.me.hi=0;G.yrs=3;G.me.acc=[];G.run="pres";const C=buildContest("pres",NEXTY()%4?NEXTY()+(4-NEXTY()%4):NEXTY(),{npc:0});
    const p=G.me.p,weak=pScore(C,G.me,p),tw=pTerms(C,G.me,p).std;
    const npc=C.hop[p].find(x=>x!==G.me&&!x.P);
    G.me.hi=2;G.yrs=14;G.me.acc=[{iss:["edu"],t:"a",q:0},{iss:["hlt"],t:"b",q:0},{iss:["inf"],t:"c",q:0}];
    const strong=pScore(C,G.me,p),ts=pTerms(C,G.me,p).std;
    return JSON.stringify({weak,strong,tw,ts,npcStd:npc?pTerms(C,npc,p).std:null,hasLabel:!!PTERM.std})})()`));
  assert.ok(r.hasLabel, "the term has a plain-language label");
  assert.ok(r.tw < 0 && r.ts >= 0, `weak ${r.tw}, strong ${r.ts}`);
  assert.ok(r.strong > r.weak, `the same player scores higher once qualified: ${r.weak} → ${r.strong}`);
  assert.equal(r.npcStd, 0, "NPC hopefuls carry their stature in hi/primScore, not in this term");
});

// ---------- natural careers (no state edits) on a fixed matched matrix
test("natural careers are reproducible and reach higher office without any state edit", { timeout: 280000 }, () => {
  const { one, MATRIX } = require("../tools/career-bench.js");
  const jobs = MATRIX.slice(0, 6).map(([st, pt], i) => ({ strategy: "networker", st, pt, sd: 100 + i * 13 + 9, q: 64 }));
  const a = jobs.map(one);
  const again = jobs.slice(0, 2).map(one);
  assert.deepEqual(again.map(r => r.snaps[64].first), a.slice(0, 2).map(r => r.snaps[64].first), "the same seeds replay the same career");
  assert.ok(a.every(r => !r.crashed && r.snaps[64].errors === 0), "no exceptions while playing");
  const higher = a.filter(r => r.snaps[64].top >= 2).length;
  assert.ok(higher >= 4, `at least four of six natural careers hold the State Senate or higher within 16 years: ${JSON.stringify(a.map(r => r.snaps[64].first))}`);
  assert.ok(a.some(r => r.snaps[64].top >= 5), "at least one natural career reaches the governorship or the presidency within 16 years");
});
