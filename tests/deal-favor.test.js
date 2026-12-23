"use strict";
// Favors owed to the player: visible (who, what, outcome, reason), collectable in conversation, and lapsing with a stated reason.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Deal QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 6; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
test("the Your word panel lists colleagues' promises to the player with who, what, outcome and reason", () => {
  const g = setup();
  const html = g.run(`(()=>{const [a,b,c]=members(pch()).filter(m=>!m.P&&m.id);G.dl=[];
    mkDeal({k:"favor",by:"them",mid:a.id,t:"return the favor for backing them in the Finance chair race"});
    const k=mkDeal({k:"vote",by:"them",mid:b.id,bill:1,t:"Clean Water Act"});closeDeal(k,true);
    const x=mkDeal({k:"vote",by:"them",mid:c.id,bill:2,t:"Rail Act"});closeDeal(x,false,"voted Nay on the floor");
    G.__n=[a.nm,b.nm,c.nm].join("|");return careerWordH()})()`);
  const names = g.run("G.__n").split("|");
  assert.match(html, /Owed to you/);
  assert.ok(html.includes(names[0] + " owes you a favor"), "the favor names the debtor");
  assert.ok(html.includes(names[1] + " promised a vote on Clean Water Act"));
  assert.match(html, /Kept/);
  assert.match(html, /Broken/);
  assert.match(html, /voted Nay on the floor/);
});
test("a favor owed to the player can be called in during a conversation: it closes as kept and becomes a vote commitment", () => {
  const g = setup();
  const r = J(g, `(()=>{const c=pch();const b=G.bills.find(x=>x.ch==c);if(!b)return null;G.dl=[];
    for(const m of members(c).filter(x=>!x.P&&x.id)){if(V(m,bv(b,b.ver[b.ch]||b.p))<=-.9)continue;
      const f=mkDeal({k:"favor",by:"them",mid:m.id,t:"return the favor for backing them in the Finance chair race"});
      G.met={};G.cap=9;m.rel=0;G.cv=null;talk(m.id,b.id);
      const has=!!G.cv&&G.cv.opts.some(o=>o.id=="callfav");if(!has){f.st="void";continue}
      cvAct("callfav");
      return {st:f.st,why:f.why,commit:G.dl.some(d=>d.k=="vote"&&d.by=="them"&&d.mid==m.id&&d.bill==b.id&&d.st=="open"),cmt:!!(b.cmt&&b.cmt[m.id])}}
    return {none:1}})()`);
  assert.ok(r && !r.none, "some colleague who can support the bill owes a favor in this seed");
  assert.equal(r.st, "kept");
  assert.match(r.why, /repaid it with a commitment/);
  assert.equal(r.commit, true);
  assert.equal(r.cmt, true);
});
test("an uncollected favor lapses after four years with a reason", () => {
  const g = setup();
  const r = J(g, `(()=>{G.dl=[];const m=members(pch()).find(x=>!x.P&&x.id);const f=mkDeal({k:"favor",by:"them",mid:m.id,t:"x"});
    voidDeals();const early=f.st;G.n.q+=16;voidDeals();return {early,st:f.st,why:f.why}})()`);
  assert.equal(r.early, "open");
  assert.equal(r.st, "void");
  assert.match(r.why, /never called the favor in/);
});
test("a member who could never vote for the bill does not offer the favor call, and says why", () => {
  const g = setup();
  const r = J(g, `(()=>{G.dl=[];for(const b of G.bills){const c=b.ch;for(const m of members(c).filter(x=>!x.P&&x.id)){
      if(V(m,bv(b,b.ver[b.ch]||b.p))>-.9||m.rv&&m.rel<-30)continue;
      mkDeal({k:"favor",by:"them",mid:m.id,t:"return the favor for backing them"});G.met={};G.cap=9;m.rel=0;G.cv=null;talk(m.id,b.id);
      return {found:1,has:!!G.cv&&G.cv.opts.some(o=>o.id=="callfav"),said:G.cv&&G.cv.lines.some(l=>/could not vote for this bill even to settle it/.test(l))}}}
    return {found:0}})()`);
  assert.equal(r.found, 1, "the seed has a bitter opponent of some bill");
  assert.equal(r.has, false);
  assert.equal(r.said, true);
});
