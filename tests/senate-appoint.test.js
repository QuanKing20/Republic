"use strict";
// A player governor names a U.S. Senate successor from a shortlist that follows the state's vacancy rule (Pew 2024; Wikipedia 2025).
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const game = (st, pt) => { const g = load(); g.run(`newGame({st:"${st}",pt:"${pt}",sd:21,nm:"Appoint QA",start:"office",age:45});G.intro=0;MN.on=0;render=function(){}`); g.run("for(let i=0;i<2;i++)tick()"); return g; };
const SETUP = `G.off=1;G.gov=G.me;G.inbox=[];const sen=members("USS").find(x=>!x.P&&x.st==G.home&&x.p!=G.me.p)||members("USS").find(x=>!x.P&&x.st==G.home);`;
test("a free-appointment state opens a desk with a shortlist, and the resigning senator stays until the governor decides", () => {
  const g = game("OH", "R");
  const r = J(g, `(()=>{${SETUP}const ok=senAppOpen(sen);const it=G.inbox.find(i=>i.sub=="senapp");return {ok,n:it&&it.opts.length,stay:members("USS").includes(sen),ps:it.cands.map(c=>who(c.id).p),sp:sen.p,gp:G.me.p,cross:it.cands.filter(c=>c.x).length}})()`);
  assert.equal(r.ok, true);
  assert.ok(r.n >= 2 && r.n <= 5, "two to five names");
  assert.equal(r.stay, true, "the senator serves until a successor is named");
  assert.ok(r.cross <= 1, "at most one name from the other party");
  assert.equal(r.ps.filter((p, i) => i < r.n - r.cross).every(p => p == r.gp), true, "free choice: the governor's own party fills the list");
});
test("choosing a name seats that person, rewards them, and costs goodwill with those passed over", () => {
  const g = game("OH", "R");
  const r = J(g, `(()=>{${SETUP}senAppOpen(sen);const it=G.inbox.find(i=>i.sub=="senapp");const ids=it.cands.map(c=>c.id);const before=ids.map(id=>relPeek(who(id)));inboxAct(it.id,"c0");
   const seat=members("USS").filter(x=>x.id==ids[0]).length,old=members("USS").includes(sen);const after=ids.map(id=>relPeek(who(id)));
   return {seat,old,st:G.inbox.find(i=>i.id==it.id).st,d:after.map((a,i)=>a-before[i]),appt:who(ids[0]).appt,res:it.res}})()`);
  assert.equal(r.seat, 1, "the appointee sits in the Senate");
  assert.equal(r.old, false, "the resigned senator is gone");
  assert.equal(r.st, "done");
  assert.ok(r.d[0] > 0, "the appointee warms to the governor");
  assert.ok(r.d.slice(1).every(x => x < 0), "everyone passed over remembers it");
  assert.equal(r.appt, 1);
});
test("an unanswered desk is settled by the staff with the first name", () => {
  const g = game("OH", "R");
  const r = J(g, `(()=>{${SETUP}senAppOpen(sen);const it=G.inbox.find(i=>i.sub=="senapp");const id0=it.cands[0].id;G.n.q+=5;expireInbox();return {st:it.st,seat:members("USS").some(x=>x.id==id0),old:members("USS").includes(sen)}})()`);
  assert.equal(r.st, "expired");
  assert.equal(r.seat, true);
  assert.equal(r.old, false);
});
test("a same-party state offers only the departed senator's party; a special-election state offers no desk", () => {
  const g = game("OH", "R");
  const r = J(g, `(()=>{${SETUP}G.home="OH";G.me.st="OH";sen.st="OH";const s0=SVAC.OH;SVAC.OH="P";const L=senAppList(sen);const ps=L.map(o=>o.w.p);SVAC.OH="S";const none=senAppList(sen).length;SVAC.OH=s0;return {ps,sp:sen.p,none}})()`);
  assert.ok(r.ps.length >= 2);
  assert.ok(r.ps.every(p => p == r.sp), "party rule: every name is of the senator's party");
  assert.equal(r.none, 0, "special election only: no appointment");
});
test("a guilty ethics finding for a Senate seat opens the desk for a player governor", () => {
  const g = game("OH", "R");
  const r = J(g, `(()=>{${SETUP}let s=null;for(let q=0;q<400&&!s;q++){const t={id:G.iid++,k:"scandal",mid:sen.id,ch:"USS",q:G.n.q+q,st:"open",lines:[]};if(hn(sen.id,t.q)<(1-sen.int)*.7+.1)s=t}
   if(!s)return {none:1};G.sto.push(s);scandalEnd(s);const it=G.inbox.find(i=>i.sub=="senapp");return {open:!!it,stay:members("USS").includes(sen)}})()`);
  assert.equal(r.none, undefined, "fixture found a guilty draw");
  assert.equal(r.open, true);
  assert.equal(r.stay, true);
});

test("a senator who agreed to resign does not stay seated forever when the governor leaves office before deciding", () => {
  const g = game("OH", "R");
  const r = J(g, `(()=>{${SETUP}senAppOpen(sen);const it=G.inbox.find(i=>i.sub=="senapp");G.off=-1;G.gov=Object.assign({},G.gov,{P:0});expireInbox();
   return {st:it.st,old:members("USS").includes(sen),n:members("USS").length,res:it.res}})()`);
  assert.equal(r.old, false, "the departing senator no longer holds the seat");
  assert.equal(r.st, "expired");
  assert.match(r.res, /successor filled the seat/);
});
