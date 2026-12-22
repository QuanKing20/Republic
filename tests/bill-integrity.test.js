// QA-59ac08 (#113 run 47690706694): two identical live bills from the same sponsor. Each test fails on 1fb4e13 and passes with the fix.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const CH = ["SH", "SS", "USH", "USS"];

// ---- legislative proposals: a live twin is refused, a dead or enacted bill may be filed again ----
const TXT = "Title: Roads and Bridges Act\nSpend $50 million on roads.";
const fresh = (seed = 21) => { const g = newGame("OH", "D", seed); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.cap=9;G.bud=99999"); return g };
const mine = g => g.run("G.bills.filter(b=>b.sp.id==0).length");
const file = (g, t = TXT) => { const n = mine(g); g.run(`TXT=${JSON.stringify(t)};ICH='';an();DR.acc=1;G.cap=9;G.fl=0;intro()`); return mine(g) - n };

test("a bill that has passed both chambers and waits for the executive blocks an identical filing (QA-59ac08)", () => {
  const g = fresh(); assert.equal(file(g), 1);
  g.run("G.bills[0].st='exec'");
  assert.equal(file(g), 0, "an identical bill is still live while the governor has it");
  assert.match(g.run("msg"), /already have “Roads and Bridges Act”.*on the executive's desk/);
});
test("a bill amended into the text of a new filing blocks it, whatever its title (QA-59ac08)", () => {
  const g = fresh(); assert.equal(file(g), 1);
  // the first bill was amended in committee to double its spending; filing that amended text again is a twin of the live version
  g.run("{const b=G.bills[0];b.ver[b.ch]=b.p.map(p=>({...p}));b.p=b.p.map(p=>({...p,a:(p.a||1)*2}))}");
  assert.equal(file(g), 0);
  assert.match(g.run("msg"), /already have/);
});
test("a bill another member sponsors blocks an identical filing and is named with its number", () => {
  const g = fresh(); assert.equal(file(g), 1);
  g.run("{const b=G.bills[0],m=members(b.ch).find(x=>!x.P);b.sp={id:m.id,p:m.p}}");
  assert.equal(file(g), 0);
  assert.match(g.run("msg"), /“Roads and Bridges Act” \(bill \d+\) already does exactly this/);
});
test("a bill that died, failed or became law may be reintroduced; every live state refuses it", () => {
  for (const how of ["dead", "law"]) {
    const g = fresh(); assert.equal(file(g), 1);
    g.run(`G.bills[0].st='${how}'`);
    assert.equal(file(g), 1, `an identical bill is welcome again once the first is ${how}`);
  }
  for (const st of ["committee", "calendar", "conference", "exec"]) {
    const g = fresh(); assert.equal(file(g), 1); g.run(`G.bills[0].st='${st}'`);
    assert.equal(file(g), 0, `an identical filing is refused while the first is in state ${st}`);
  }
});

// ---- chambers consolidate bills that become identical by amendment ----
test("two of the player's own bills that negotiation makes identical are consolidated: the older is kept (QA-59ac08)", () => {
  const g = newGame("OH", "D", 98); g.run("render=function(){};lbills=function(){}");
  const r = g.run(`(()=>{const P=()=>[{t:'sp',k:'inf',d:77,o:1}],mk=t=>{const b=mkB(t,[{t:'sp',k:'inf',d:99,o:1}],G.me,h0(),G.bid++);fileBill(b,'SH',false);return b};
   const a=mkB('Roads Act',P(),G.me,h0(),G.bid++);fileBill(a,'SH',false);const b=mk('Roads Act');b.ver.SH=P();const before=[a.st,b.st];mergeTwins();return{before,a:a.st,b:b.st,why:b.why}})()`);
  assert.equal(r.before.join(), "committee,committee"); assert.equal(r.a, "committee"); assert.equal(r.b, "dead");
  assert.match(r.why, /Set aside: it became identical to your bill “Roads Act”/);
});
test("the player's bill is never the one set aside for another sponsor's: the twin of it is", () => {
  const g = newGame("OH", "D", 98); g.run("render=function(){};lbills=function(){}");
  const r = g.run(`(()=>{const m=members('SH').find(x=>!x.P),P=()=>[{t:'sp',k:'inf',d:77,o:1}];
   const a=mkB('Roads Act',P(),{id:m.id,p:m.p},h0(),G.bid++),b=mkB('My Roads Act',P(),G.me,h0(),G.bid++);fileBill(a,'SH',false);fileBill(b,'SH',false);mergeTwins();return{a:a.st,b:b.st,why:a.why}})()`);
  assert.equal(r.b, "committee", "the player's own bill stays"); assert.equal(r.a, "dead", "the other sponsor's identical bill is set aside"); assert.match(r.why, /Set aside/);
});
test("a bill already in conference or on the executive's desk is the one kept; two such bills are left alone; different bills are never merged", () => {
  const g = newGame("OH", "D", 98); g.run("render=function(){};lbills=function(){}");
  const r = g.run(`(()=>{const P=()=>[{t:'sp',k:'inf',d:77,o:1}],mk=(t,d)=>{const b=mkB(t,[{t:'sp',k:'inf',d,o:1}],G.me,h0(),G.bid++);fileBill(b,'SH',false);return b};
   const a=mk('A',77),b=mk('B',77),c=mk('C',77),d=mk('D',78);a.st='committee';b.st='exec';c.st='conference';mergeTwins();const x={a:a.st,b:b.st,c:c.st,d:d.st};
   return x})()`);
  assert.equal(r.a, "dead", "the committee bill gives way to the bill already past the floor"); assert.equal(r.b, "exec"); assert.equal(r.c, "conference", "two bills past the floor are not touched");
  assert.equal(r.d, "committee", "a different provision is a different bill");
});

// ---- the QA's own originals, replayed on the exact configurations ----
const replay = (strategy, st, pt, sd, quarters, checks) => {
  const D = require("../tools/qa/diag"), { STRATEGIES } = require("../tools/qa/play/strategies"), { Bot } = require("../tools/qa/play/bot"), S = STRATEGIES[strategy];
  const bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "seat-bill", controlled: S.controlled }); if (S.setup) S.setup(bot);
  const found = [];
  for (let i = 0; i < quarters && !bot.crashed; i++) { try { S.quarter(bot, i) } catch (e) { bot.exception("strategy", e) } bot.tick(); for (const f of D.sweep(bot.g, { cfg: bot.repro({ strategy }), q: bot.q, only: checks })) found.push(`q${bot.q} ${f.check}: ${String(f.actual).slice(0, 160)}`) }
  return { bot, found };
};
test("QA-59ac08 original: strategist, Vermont, Democrat, seed 163 never has two identical live bills in a chamber", () => {
  const { found } = replay("strategist", "VT", "D", 163, 32, ["leg.duplicate-bills"]); assert.deepEqual(found, []);
});
