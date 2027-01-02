"use strict";
// The climb to President: momentum ends with its race, and a rival for high office has backers, a record and town halls of their own.
// Evidence, sizes and measured odds: docs/research/road-to-the-presidency.md
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
// a sitting senator who may run for President, or a state senator who may run for the U.S. Senate
function setup(off, sd = 11, pt = "D") {
  const g = load();
  g.run("var __in=__qaData", { st: "OH", pt, sd });
  g.run('newGame({st:__in.st,pt:__in.pt,sd:__in.sd,nm:"Road QA",start:"office",age:50});G.intro=0;MN.on=0;render=function(){}');
  g.run(`G.yrs=14;G.me.hi=${off === 5 ? 2 : 1};G.me.nid=80;G.me.acc=[1,2,3,4].map(i=>({t:"Act "+i,iss:["edu"],q:G.n.q}))`);
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));

test("a primary won years ago gives no momentum in a new race", () => {
  const g = setup(5);
  const r = J(g, `(()=>{const C=buildContest("pres",2032);C.hop[G.me.p].forEach(c=>cs(C,c));const a=pTerms(C,G.me,G.me.p).mo;
    for(const c of C.hop[G.me.p])if(c!==G.me)cs(C,c).end=0;cs(C,G.me).end=30;primStage(C);const after=pTerms(C,G.me,G.me.p).mo;
    const C2=buildContest("pres",2036);return{a,won:C.nom[G.me.p]===G.me,after,next:pTerms(C2,G.me,G.me.p).mo,riv:C2.hop[G.me.p].filter(c=>c!==G.me).map(c=>pTerms(C2,c,G.me.p).mo)}})()`);
  assert.equal(r.a, 0); assert.equal(r.won, true);
  assert.ok(r.after > 1.3, "momentum still builds inside one nomination: " + r.after);
  assert.equal(r.next, 0, "a new race starts level");
  for (const m of r.riv) assert.ok(m <= .3, "rivals do not carry old wins either: " + m);
});

test("every rival for the presidential nomination arrives with supporters of their own", () => {
  const g = setup(5), r = J(g, `(()=>{const C=buildContest("pres",2032);return C.hop[G.me.p].filter(c=>c!==G.me&&c!==C.seat).map(c=>cs(C,c).end)})()`);
  assert.ok(r.length >= 1);
  for (const e of r) assert.ok(e >= 1.2 && e <= 2.8, "backing " + e);
});

test("the other party unites behind its nominee, and the nominee's own record counts", () => {
  for (const k of ["pres", "uss", "gov"]) {
    const g = setup(5), r = J(g, `(()=>{const C=buildContest("${k}",2032);primStage(C);C.nom[G.me.p]=G.me;const o=C.nom[G.me.p=="D"?"R":"D"];C.seat=null;o.yrs=10;const T=termsOf(C,{}).x.P,a=T.find(x=>x[0]==="Opponent’s record");o.yrs=0;const b=termsOf(C,{}).x.P.find(x=>x[0]==="Opponent’s record");return{end:cs(C,o).end,mine:cs(C,G.me).end,rec:a&&a[1],novice:b||null}})()`);
    assert.ok(r.end >= 1.8, k + " nominee backing " + r.end);
    assert.ok(r.rec < -1, k + " an experienced opponent costs a Democrat points: " + r.rec);
    assert.equal(r.novice, null, k + " a newcomer has no record to run on");
  }
});

test("a race between two other people is not touched", () => {
  const g = setup(5), r = J(g, `(()=>{const C=buildContest("pres",2032,{npc:1});primStage(C);return{rec:termsOf(C,{}).x.P.some(x=>x[0]==="Opponent’s record"),end:[C.nom.D,C.nom.R].map(c=>cs(C,c).end)}})()`);
  assert.equal(r.rec, false); assert.deepEqual(r.end, [0, 0]);
});

test("a U.S. Senate nomination without a sitting senator of the party is contested by at least two others", () => {
  let seen = 0;
  for (const [sd, pt] of [[11, "D"], [12, "R"], [13, "D"], [14, "R"]]) {
    const g = setup(3, sd, pt), r = J(g, `(()=>{const C=buildContest("uss",2028);const L=C.hop[G.me.p],inc=C.seat&&C.runs&&C.seat.p===G.me.p;return{inc:!!inc,n:L.length,riv:L.filter(c=>c!==G.me).map(c=>({hi:c.hi||0,house:G.USH.includes(c),yrs:c.yrs||0}))}})()`);
    if (r.inc) { assert.ok(r.n >= 2); continue; }
    seen++; assert.equal(r.n, 3, JSON.stringify(r));
    assert.ok(r.riv.some(x => x.house || x.hi >= 1), "one rival is a known figure: " + JSON.stringify(r.riv));
  }
  assert.ok(seen >= 1, "no open nomination was tried");
});

test("meeting the party's checklist is expected of a nominee and is not a bonus over rivals", () => {
  const g = setup(5), r = J(g, `(()=>{const v=viab;viab=()=>({s:1});const a=stdTerm({k:"pres"}),b=stdTerm({k:"uss"});viab=()=>({s:.5});G.me.hi=0;const c=stdTerm({k:"pres"});viab=v;return{a,b,c}})()`);
  assert.equal(r.a, 0); assert.equal(r.b, 0); assert.ok(r.c < -1);
});

test("a lost November race says what hurt most and what to do better, and never lists a hidden term", () => {
  const g = setup(5), f = P => J(g, `lossWhy({},{P:${JSON.stringify(P)}},false)`);
  const a = f([["Partisan lean", -4], ["Opponent’s record", -1.8], ["Advertising", -.9], ["Endorsements", 1], ["Local factors", -9], ["Late deciders", -8], ["Turnout", -7]]);
  assert.match(a[0][1], /^Voters who lean to the other party and the opponent’s own record and allies\.$/);
  assert.match(a[1][1], /^Raise more money early/);
  assert.deepEqual(J(g, `CAMP_TERMS.concat("Local presence").filter(k=>!LOSS_WORD[k]||!LOSS_FIX[k])`), [], "every part a campaign controls has its own advice");
  const b = f([["Economic mood", -3], ["Debate", .5]]);
  assert.match(b[1][1], /not clearly behind on anything a campaign controls/);
  assert.equal(f([["Debate", 2]]).length, 0);
});

test("a lost primary gives its reasons on the card too", () => {
  const g = setup(5), r = J(g, `(()=>{const C=buildContest("pres",2032),p=G.me.p;const w=C.hop[p].find(c=>c!==G.me);cs(C,w).end=3;cs(C,w).gnd=100;cs(C,G.me).end=0;C.nom[p]=w;C.out="primary";return lossWhy(C,{P:[]},true)})()`);
  assert.equal(r.length, 1); assert.match(r[0][1], /measures that separated you were .*endorsements/);
});

test("the party stays with its own sitting President: challengers start without supporters, and an idle President is usually renominated", () => {
  let n = 0, kept = 0;
  for (const sd of [21, 22, 23, 24, 25, 26, 27, 28]) { const g = setup(5, sd);
    const r = J(g, `(()=>{setExec("pres",G.me,"x");G.me.tm=1;G.off=2;if(typeof syncSeat==="function")syncSeat();let C=null,start=null;for(let i=0;i<12;i++){if(G.en)enClose();G.mm=[];tick(1);if(G.camp&&G.camp.k==="pres"){C=G.camp;if(!start)start=C.hop[G.me.p].filter(c=>c!==G.me).map(c=>cs(C,c).end);if(C.nom[G.me.p])return{start,won:C.nom[G.me.p]===G.me}}}return null})()`);
    if (!r) continue; n++; if (r.won) kept++; assert.ok(r.start.length && r.start.every(e => e < 1), "challengers' supporters: " + r.start); }
  assert.ok(n >= 6, "presidents who ran again: " + n); assert.ok(kept / n >= .6, `${kept} of ${n} renominated`);
});

test("the November card keeps the reasons of primary night, however the numbers move afterwards", () => {
  const r = J(setup(5), `(()=>{const C=buildContest("pres",2032),p=G.me.p,w=C.hop[p].find(c=>c!==G.me);cs(C,w).end=3;cs(C,w).gnd=100;cs(C,G.me).end=0;C.nom[p]=w;C.out="primary";C.outWhy=primLoss(C,p,w).trim();const a=C.outWhy;cs(C,w).end=0;cs(C,w).gnd=0;cs(C,G.me).end=3;cs(C,w).ad=900;return{a,now:primLoss(C,p,w).trim(),card:lossWhy(C,{P:[]},true)[0][1]}})()`);
  assert.notEqual(r.now, r.a, "the numbers did move"); assert.equal(r.card, r.a);
  let n = 0; for (let sd = 21; sd < 33 && n < 3; sd++) { const g = setup(5, sd);
    const o = J(g, `(()=>{G.cash=900;cdFile("pres");let why=null;for(let i=0;i<28;i++){if(G.en)enClose();G.mm=[];tick(1);const C=G.camp;if(C&&C.k==="pres"&&C.out==="primary"&&why===null)why=C.outWhy;const m=G.mm.find(x=>/^lose\\d+pres/.test(x.k));if(m)return{why,card:(m.lines.find(l=>/^Why you lost the primary/.test(l[0]))||[])[1]||""}}return null})()`);
    if (!o || o.why === null) continue; n++; assert.equal(o.card, o.why); }
  assert.ok(n >= 1, "a played career lost its primary");
});

test("an independent is never given the two parties' reasons", () => {
  const g = setup(5), r = J(g, `(()=>{const C={ind:G.me,cs:{},nom:{}};C.cs[G.me.id]={nid:30,gnd:90};const P=[["Partisan lean",-6],["Endorsements",5]];const a=lossWhy(C,{P},false);C.cs[G.me.id]={nid:98,gnd:98};return[a,lossWhy(C,{P},false)]})()`);
  assert.match(r[0][0][1], /^Most voters stayed with the two parties, and too few voters knew your name\.$/); assert.match(r[0][1][1], /Make yourself known/);
  assert.match(r[1][0][1], /^Most voters stayed with the two parties\.$/); assert.doesNotMatch(JSON.stringify(r), /lean|endorse/i);
});

test("every published reason has plain words, and none claims a comparison with the opponent that the game does not make", () => {
  const g = setup(5), src = fs.readFileSync(path.join(__dirname, "../desktop-preview/src/contest.js"), "utf8");
  const keys = J(g, `(()=>{const K=new Set(Object.keys(RKFORCE));for(const k of["pres","uss"]){const C=buildContest(k,2032);for(const p of["D","R"])C.nom[p]=C.nom[p]||C.hop[p][0];C.nom[G.me.p]=G.me;for(const x of shareOf(C,{}).P)K.add(x[0])}return[...K]})()`).concat([...src.matchAll(/ex\.push\(\["([A-Z][^"]+)"/g)].map(m => m[1]));
  assert.ok(keys.length >= 25, "reasons read: " + keys.length);
  assert.deepEqual(J(g, `${JSON.stringify(keys)}.filter(k=>!RW_WORD[k]&&!LOSS_WORD[k]&&!["Late deciders","Turnout","Local factors"].includes(k)&&!/^Campaign message/.test(k))`), []);
  assert.doesNotMatch(g.run(`LOSS_WORD["Experience"]`), /opponent/);
  assert.doesNotMatch(g.run(`RKFORCE["Opponent’s record"]`), /[Ss]cout/);
});

test("a senator whose own seat was up is told that the term ends, not that they remain senator", () => {
  const seen = [];
  for (const sd of [21, 22, 23, 24, 25, 26]) { const g = setup(5, sd);
    const r = J(g, `(()=>{const i=G.USS.findIndex(m=>m.st===G.home);G.leg=G.leg.filter(m=>m!==G.me);if(!G.USS.includes(G.me)){const o=G.USS[i];seatIn(G.USS,i,{w:G.me},o,"USS")}G.off=5;G.me.hi=2;const m=G.USS.find(x=>x.P);m.cls=clsOf(2028);G.cash=900;cdFile("pres");for(let i=0;i<12;i++){if(G.en)enClose();G.mm=[];tick(1);const x=G.mm.find(x=>/^lose2028pres/.test(x.k));if(x)return x.lines.find(l=>/^Your position/.test(l[0]))[1]}return null})()`);
    if (r) seen.push(r); }
  assert.ok(seen.length >= 1, "a senator lost the race for President"); for (const t of seen) assert.match(t, /^Your seat was on this year’s ballot too|term ends/, t);
});
