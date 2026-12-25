"use strict";
// "Who decides your next bill": every step not yet taken is worded as a likelihood, the chair step is the same estimate the drafting
// desk shows, and drawing it changes nothing. Real games on the shipped runtime.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(seed) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  run(`window.__b=(()=>{const P=[{t:"sp",k:"inf",d:44,o:1}];const b=mkB("Road Safety Act",P,G.me,h0(),G.bid++);fileBill(b,pch(),false);G.bills.push(b);return b})()`);
  return run;
}
test("a filed bill in committee shows chair, committee vote and floor, each as a likelihood", () => {
  const run = game(5);
  const steps = JSON.parse(run(`JSON.stringify(LGX.billPath(__b))`));
  assert.ok(steps.length >= 3, "chair, committee vote, floor (got " + steps.length + ")");
  assert.equal(steps[0].who, "Committee chair");
  assert.match(steps[1].head, /^\d+ of \d+ likely Yea/);
  assert.match(steps[1].line, /^Likely, not counted/);
  assert.match(steps[2].head, /^\d+ of \d+ likely Yea/);
  for (const s of steps.slice(1)) assert.doesNotMatch(s.head + s.line, /\b(will pass|will fail|guaranteed|certain)\b/i);
});
test("the chair step is the drafting desk's own estimate, not a second one", () => {
  const run = game(5);
  const same = run(`(()=>{const b=__b,o=chairOutlook(b.ver[b.ch]||b.p,b.ch,b.t);const s=LGX.billPath(b)[0];return o?s.line.length>20&&esc(o.line).startsWith(s.line.slice(0,40)):s.head==="Committee chair"})()`);
  assert.equal(same, true);
});
test("drawing the path changes no state and consumes no random numbers", () => {
  const withDraw = game(7), without = game(7);
  const before = withDraw(`JSON.stringify(G)`);
  withDraw(`LGX.billPathH(__b);LGX.billPathH(__b)`);
  assert.equal(withDraw(`JSON.stringify(G)`), before, "state unchanged");
  assert.equal(withDraw(`rnd()`), without(`rnd()`), "the next random number is the same with and without drawing");
});
test("a bill that is law or dead has no path, and the markup is escaped", () => {
  const run = game(5);
  assert.equal(run(`(__b.st="law",LGX.billPath(__b))`), null);
  run(`__b.st="committee";__b.t="<img src=x onerror=1>"`);
  const html = run(`LGX.billPathH(__b)`);
  assert.doesNotMatch(html, /<img src=x onerror/);
  assert.match(html, /lgx-path/);
});
test("a Senate bill projected at 51 to 59 Yeas is a risk and says 60 are needed, unless it can go through reconciliation", () => {
  const run = game(5);
  const g = (b, y) => JSON.parse(run(`JSON.stringify(LGX.senateGate(Object.assign({}, __b, ${b}), "USS", {y:${y},need:51,tot:100}))`));
  const plain = g(`{p:[{t:"sp",k:"inf",d:44,o:1}],clo:0}`, 55);
  assert.equal(plain.state, "risk");
  assert.match(plain.line, /60 are needed to end a filibuster/);
  assert.match(plain.line, /51 would pass it/);
  assert.equal(g(`{p:[{t:"sp",k:"inf",d:44,o:1}],clo:0}`, 51).state, "risk");
  const edge = g(`{p:[{t:"sp",k:"inf",d:44,o:1}],clo:0}`, 61);
  assert.equal(edge.state, "risk", "60 to 63 projected Yeas is right at the line");
  assert.match(edge.line, /Right at the 60-vote line/);
  assert.equal(g(`{p:[{t:"sp",k:"inf",d:44,o:1}],clo:0}`, 60).state, "risk");
  assert.equal(g(`{p:[{t:"sp",k:"inf",d:44,o:1}],clo:0}`, 64).state, "next");
  assert.equal(g(`{p:[{t:"sp",k:"inf",d:44,o:1}],clo:1}`, 55).state, "next");
  const rec = g(`{p:[{t:"tax",k:"inc",d:-1,o:1}],clo:0,sp:{id:9,p:G.ld.USS.maj}}`, 55);
  assert.equal(rec.state, "next");
  assert.match(rec.line, /reconciliation/);
  const minority = g(`{p:[{t:"tax",k:"inc",d:-1,o:1}],clo:0,sp:{id:9,p:G.ld.USS.maj=="D"?"R":"D"}}`, 55);
  assert.equal(minority.state, "risk", "the minority party cannot use reconciliation");
  assert.equal(run(`LGX.senateGate(__b,"SS",{y:55,need:50})`), null, "state senates have no filibuster rule here");
});
