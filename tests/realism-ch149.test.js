"use strict";
// CH149 political realism: broken promises, rivalries, losing and returning. Each test fails on the pre-CH149 code (see the PR for the measured before/after).
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const game = (seed = 11, st = "OH", pt = "D") => { const g = load(); g.run("newGame(" + JSON.stringify({ st, pt, sd: seed, nm: "Realism QA", start: "office", age: 40 }) + ");G.intro=0;MN.on=0"); return g; };
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));

test("a broken record is forgiven once it is old: word() counts only the last six years, like the colleagues who judge it", () => {
  const g = game();
  const r = J(g, `(()=>{
    for(let i=0;i<6;i++)G.dl.push({id:900+i,k:"trade",by:"me",st:"broken",end:G.n.q,q:G.n.q,t:"x"});G.rep={k:0,b:6};
    const fresh=word();G.n.q+=30;const later=word();
    for(let i=0;i<4;i++)G.dl.push({id:950+i,k:"trade",by:"me",st:"kept",end:G.n.q,q:G.n.q,t:"y"});
    return {fresh,later,repaired:word()}})()`);
  assert.ok(r.fresh < .2, "six fresh breaches wreck the standing: " + r.fresh);
  assert.equal(r.later, .5, "after thirty quarters with nothing on the record the standing is neutral, not the lifetime tally");
  assert.ok(r.repaired > .7, "keeping your word afterwards repairs it: " + r.repaired);
});

test("a private broken vote trade costs less public approval than a broken public pledge", () => {
  const g = game();
  const r = J(g, `(()=>{
    const m=G.leg.find(x=>!x.P&&x.id);const a0=appr();
    const t=mkDeal({k:"trade",by:"me",mid:m.id,bill:0,t:"vote for A"});closeDeal(t,false);const a1=appr();
    const p=mkDeal({k:"pledge",by:"me",mid:0,cid:1,t:"act on B"});closeDeal(p,false);const a2=appr();
    return {trade:a0-a1,pledge:a1-a2,mem:(m.mem||[]).some(e=>e.k=="betray")}})()`);
  assert.ok(r.mem, "the colleague still remembers the betrayal in full");
  assert.ok(r.trade >= 0 && r.trade < r.pledge, `private ${r.trade} < public ${r.pledge}`);
});

test("a campaign rivalry cools with the relationship and lapses after two years; a real grudge stays", () => {
  const g = game();
  const r = J(g, `(()=>{
    const [a,b]=G.leg.filter(x=>!x.P&&x.id).slice(0,2);a.rv=1;a.rvq=G.n.q;b.rv=1;b.rvq=G.n.q;a.mem=[];b.mem=[];
    for(let i=0;i<4;i++)remember(b,"slight",-8,"you broke a promise",0);relOf(b);
    rivalLapse();const early=[a.rv,b.rv];G.n.q+=8;rivalLapse();
    return {early,late:[a.rv,b.rv],heatCool:rivalHeat({rel:0}),heatHot:rivalHeat({rel:-40})}})()`);
  assert.deepEqual(r.early, [1, 1], "two years have not passed");
  assert.equal(r.late[0], 0, "a campaign opponent with no hostile memory is no longer a rival");
  assert.equal(r.late[1], 1, "a colleague with a real grudge remains a rival");
  assert.ok(r.heatCool < r.heatHot && r.heatHot <= 1);
});

test("the vote model charges the rival term in proportion to the grudge, and says why", () => {
  const g = game();
  const r = J(g, `(()=>{
    const m=G.leg.find(x=>!x.P&&x.id);m.mem=[];m.rv=1;relOf(m);const b={id:99990,t:"Test Act",sp:G.me,p:[],ch:"SH",st:"committee",hist:[],lvl:"S"};
    const term=()=>{const o=[];V(m,b,o);const t=o.find(x=>x[0]=="rival");return t?{a:t[1],t:t[2]}:null};
    const cool=term();for(let i=0;i<5;i++)remember(m,"slight",-8,"x",0);relOf(m);const hot=term();return {cool,hot}})()`);
  assert.ok(r.cool && r.hot);
  assert.ok(Math.abs(r.cool.a) < Math.abs(r.hot.a), "a cooled rival hurts less");
  assert.match(r.cool.t, /lingering rivalry from the campaign/);
  assert.match(r.hot.t, /their rivalry with you/);
});

test("a defeated member is not a newcomer: the comeback standing reads recognition, service, allies, word and funds", () => {
  const g = game(14);
  const r = J(g, `(()=>{
    const i=G.leg.indexOf(G.me);G.leg[i]=Object.assign(nmem(G.me.dl,G.me.p),{yrs:3});G.off=-1;G.run='none';IX=null;G.me.held=true;G.me.lost=1;syncSeat();
    G.yrs=8;G.me.nid=60;G.cash=40;
    const own=CHALL.flatMap(members).filter(m=>!m.P&&m.p==G.me.p);own.slice(0,4).forEach(m=>{m.mem=[];remember(m,"help",30,"you helped",0)});
    const strong=viab("seat");
    for(let k=0;k<8;k++)G.dl.push({id:700+k,k:"trade",by:"me",st:"broken",end:G.n.q,q:G.n.q,t:"x"});
    const broken=viab("seat");G.yrs=0.25;G.me.nid=10;G.cash=0;own.forEach(m=>{m.mem=[]});const weak=viab("seat");
    return {strong:{s:strong.s,l:strong.lbl,n:strong.items.length},broken:{s:broken.s,l:broken.lbl},weak:{s:weak.s,l:weak.lbl}}})()`);
  assert.equal(r.strong.n, 5, "five measured items");
  assert.notEqual(r.strong.l, "Newcomer");
  assert.ok(r.strong.s >= .9, "a long-serving, known, well-liked member is a strong comeback: " + r.strong.s);
  assert.ok(r.broken.s < r.strong.s, "a record of broken promises lowers the comeback standing");
  assert.ok(r.weak.s < .4, "a short-serving, unknown member with no money is a long shot: " + r.weak.s);
});

test("colleagues who were promised and not delivered make the incumbent look vulnerable to a challenger", () => {
  const g = game();
  const r = J(g, `(()=>{const v0=mdVuln(G.me);for(let i=0;i<6;i++)G.dl.push({id:800+i,k:"pledge",by:"me",st:"broken",end:G.n.q,q:G.n.q,t:"x"});return {v0,v1:mdVuln(G.me)}})()`);
  assert.ok(r.v1 > r.v0, `${r.v0} -> ${r.v1}`);
});

test("the same career replays byte for byte and a mid-career save continues identically", () => {
  const run = (seed) => { const g = game(seed, "TX", "R"); const tick = n => { for (let i = 0; i < n; i++) g.run("G.inbox=[];tick(1)"); }; tick(6); const mid = g.run("saveText()"); tick(6); return { mid, end: g.run("saveText()"), g }; };
  const a = run(21), b = run(21);
  assert.equal(a.end, b.end, "two runs of the same seed are identical");
  const g = load(); assert.ok(g.run(`loadText(${JSON.stringify(a.mid)})`)); for (let i = 0; i < 6; i++) g.run("G.inbox=[];tick(1)");
  assert.equal(g.run("saveText()"), a.end, "load then continue equals playing straight through");
});

test("the nominee remembers being chosen and the people passed over remember it too", () => {
  const g = game(31);
  const r = J(g, `(()=>{
    G.off=1;setExec('gov',G.me);G.me.P=1;syncSeat();refreshDist();CHALL.forEach(organize);G.cap=slotMax();
    const ag0=agOf("S","edu");
    openNom("S",ag0);const n=G.ex.nom.find(x=>x.st=="pick"&&x.l=="S");const names=n.cands.map(c=>c.id);
    const mem=i=>(n.cands[i].mem||[]).map(e=>e.k+":"+e.w);const b0=[0,1,2].map(mem);
    appoint(n.id,1);return {b0,after:[0,1,2].map(i=>(n.cands[i]&&n.cands[i].mem||[]).map(e=>e.k+":"+e.w)),st:n.st}})()`);
  assert.ok(r.after[1].some(x => x.startsWith("help:")), "the chosen nominee remembers the nomination: " + JSON.stringify(r.after));
  assert.ok(r.after[0].some(x => x.startsWith("slight:")) && r.after[2].some(x => x.startsWith("slight:")), "passed-over candidates remember too");
});
