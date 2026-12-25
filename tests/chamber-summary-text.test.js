"use strict";
// The Office chamber summary names the majority first and counts calendar bills truthfully (a first-hour playtest found
// "Republican majority, 38–61" and "2 of these are on the calendar" while both bills were still in committee).
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const game = (seed, pt) => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt, sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`); return run; };
test("the majority's seats come first, whichever party holds the chamber", () => {
  const run = game(5, "D");
  const t = run("officeChamberH()").replace(/<[^>]+>/g, " ");
  const m = /(Democratic|Republican) majority, (\d+)\u2013(\d+)\./.exec(t);
  assert.ok(m, "the summary line is present: " + t.slice(0, 300));
  assert.ok(+m[2] > +m[3], "the majority's count is the larger one: " + m[0]);
  run(`(()=>{for(const m of G.leg)m.p=m.p=="D"?"R":"D";G.ld.SH.maj=G.ld.SH.maj=="D"?"R":"D"})()`);
  const u = run("officeChamberH()").replace(/<[^>]+>/g, " ");
  const n = /(Democratic|Republican) majority, (\d+)\u2013(\d+)\./.exec(u);
  assert.ok(n && +n[2] > +n[3], "also after the parties swap: " + (n && n[0]));
});
test("bills still in committee are not reported as on the calendar", () => {
  const run = game(5, "D");
  run(`(()=>{const b=mkB("Probe Act",[{t:"sp",k:"inf",d:44,o:1}],G.me,h0(),G.bid++);fileBill(b,pch(),false);for(const z of G.bills)if(z.st=="calendar"||z.st=="floor")z.st="committee"})()`);
  const t = run("officeChamberH()").replace(/<[^>]+>/g, " ");
  assert.doesNotMatch(t, /of these (is|are) on the calendar/);
  assert.match(t, /None of the \d+ open bills are on the calendar yet|The open bill is on the calendar yet/);
  run(`(()=>{const b=G.bills.find(x=>x.t=="Probe Act");b.st="calendar"})()`);
  assert.match(run("officeChamberH()").replace(/<[^>]+>/g, " "), /1 of the \d+ open bills? is on the calendar now/);
});
