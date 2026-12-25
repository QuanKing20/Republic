"use strict";
// A player's committee bill that is stalling gets a last-chance inbox notice with three quarters left, whatever stalls it.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function run(extra) {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Stall QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  for (let i = 0; i < 2; i++) g.run("tick()");
  return JSON.parse(g.run(`JSON.stringify((()=>{const ch=pch();const C=G.cm[ch][0];const chair=who(C.chair);if(chair.P)return {skip:1};
   const b={id:7771,t:"Stall Act",sp:{id:0,p:G.me.p},ch,org:ch,st:"committee",cm:C.id,age:6,pass:{},ver:{},p:[],att:0};${extra}
   const n0=G.inbox.length;dyingNote(b,chair,C);const it=G.inbox.slice(n0).find(i=>i.bill==7771);return {txt:it&&it.body,t:it&&it.t,n:G.inbox.length-n0,dn:b.dn===G.n.q,again:(dyingNote(b,chair,C),G.inbox.filter(i=>i.bill==7771&&/will die/.test(i.t)).length)}})())`));
}
test("no hearing: names the chair, the countdown and the way out", () => {
  const r = run("b.hs=2;");
  assert.equal(r.n, 1);
  assert.equal(r.dn, true, "the bill records that it was warned");
  assert.match(r.t, /will die in committee/);
  assert.match(r.txt, /declined to schedule a hearing/);
  assert.match(r.txt, /dies in 3 quarters when the legislative session ends/);
});
test("hearing held but no markup says so", () => {
  const r = run("b.hn=1;");
  assert.match(r.txt, /held its hearing, but Chair .* has not called a markup/);
});
test("the notice is not posted twice", () => {
  const r = run("b.hs=1;");
  assert.equal(r.again, 1);
});

// Session clock: bills die when the Congress or session ends, not a fixed number of quarters after filing.
const SC = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
test("federal bills die at the end of the two-year Congress; the quarters left count down to it", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Session QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  const r = SC(g, `(()=>{const b={lvl:"F",qn:1,age:0,st:"committee"};const out=[];for(const q of [1,6,7,8]){G.n.q=q;out.push([sessLeft(b),sessEnded(b)])}return out})()`);
  assert.deepEqual(r, [[7, false], [2, false], [1, false], [8, true]]);
});
test("a state that does not carry bills over loses them each year; one that does keeps them two years", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Session QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  const run = (qn, qs) => SC(g, `(()=>{const out={};for(const st of ["OH","AZ","NJ","TX"]){G.home=st;const b={lvl:"S",qn:${qn}};out[st]=${JSON.stringify(qs)}.map(q=>{G.n.q=q;return sessEnded(b)?1:0})}return out})()`);
  const a = run(1, [3, 4, 7, 8]), b = run(5, [7, 8, 11, 12]);
  assert.deepEqual(a.OH, [0, 0, 0, 1], "Ohio carries bills over: filed in January 2027 it lives to the end of the two-year session");
  assert.deepEqual(a.AZ, [0, 1, 1, 1], "Arizona does not: they die at the end of the year");
  assert.deepEqual(a.NJ, [0, 1, 1, 1], "New Jersey's two-year session starts in an even year, so a bill filed in 2027 dies in January 2028");
  assert.deepEqual(a.TX, [0, 0, 0, 1], "Texas meets in odd years only");
  assert.deepEqual(b.NJ, [0, 0, 0, 1], "filed in 2028, a New Jersey bill lives to January 2030");
  assert.deepEqual(b.OH, [0, 1, 1, 1], "filed in 2028, an Ohio bill dies with the Congress in January 2029");
});

test("a bill with no filing quarter (older save) keeps the nine-quarter rule", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Session QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  const r = SC(g, `(()=>{const b={lvl:"F",age:6};return [sessEnded(b),sessLeft(b)]})()`);
  assert.deepEqual(r, [false, 3]);
});

const SESS = hn => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Session QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  return SC(g, `(()=>{const ch=pch(),src=G.bills.find(x=>x.p&&x.p.length&&x.lvl=="S");const b=mkB("Unheard Act",JSON.parse(JSON.stringify(src.p)),{id:members(ch).find(m=>!m.P&&m.id).id,p:"D"},h0(),G.bid++);fileBill(b,ch,false);
    G.home="OH";b.lvl="S";b.qn=G.n.q;b.hn=${hn};b.hd=0;
    // two Januaries later, with nothing moving since
    for(const x of G.bills)if(x!==b)x.st="dead";G.n.q+=9;b.lm=G.n.q-3;procTick();return {st:b.st,why:b.why||""}})()`);
};
test("the session clock kills a bill that never had a hearing", () => {
  const r = SESS(0);
  assert.equal(r.st, "dead");
  assert.match(r.why, /session ended with the bill still in the .* Committee without a hearing/);
});
test("a bill that already had its hearing is carried through the end-of-session rush", () => {
  assert.notEqual(SESS(1).st, "dead");
});
