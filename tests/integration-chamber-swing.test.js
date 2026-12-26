"use strict";
// CH153: when a legislative election hands a chamber to the other party, the news and the player's election-night
// summary said nothing about it: the player found out from a bill that would not move. Now both say so.
// The scenario needs a state House that one party loses at an election. Which seed does that depends on how the world is
// generated, so the tests look for one in a range instead of trusting a fixed seed (the old fixed seeds stopped qualifying, and the old
// version needed a browser, so CI skipped it). They run on the plain test loader.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const STEP = "{const beforeQ=G.n.q;G.mm=[];if(G.en)enClose();tick(1);if(G.n.q!==beforeQ+1)throw Error('quarter did not advance');G.mm=[];if(G.en)enClose()}";
const start = (st, sd) => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt: "D", sd, nm: "Dana Whitfield", start: "office", age: 45, se: "comp" })});MN.on=0;G.intro=0`); return run; };
const J = (run, c) => JSON.parse(run(`JSON.stringify(${c})`));
// four quarters in, the player's seat is made safe and the mood set, then three more quarters pass (the first November election)
const play = (run, mood) => { for (let i = 0; i < 4; i++) run(STEP);
  // Michigan starts 63–47. Mirror the real browser scenario without
  // assigning seats or forcing a result. The separate WI test uses natural districts.
  if (mood > 0) {
    const majority = run("G.ld.SH.maj");
    run('G.leg.filter(m=>m.p==="D"&&!m.P).sort((a,b)=>a.dl-b.dl).slice(0,12).forEach(m=>{m.dl=-12})');
    assert.equal(run("G.ld.SH.maj"), majority, "setup must leave control untouched");
  }
  run(`G.me.dl=30;if(G.me.dst)G.me.dst.dl=30;if(G.camp)G.camp.dl=30;const h=G.S[G.home];h.mood=${mood};G.n.mood=${mood}`); const before = run("G.ld.SH.maj"); for (let i = 0; i < 3; i++) run(STEP); return { before, after: run("G.ld.SH.maj"), held: run("G.off>=0"), cons: run("G.en&&G.en.cons||''"), news: J(run, "G.news.map(n=>n.h)") }; };
test("a chamber that changes hands is announced and explained to the player", () => {
  let swing = null, still = null;
  for (let sd = 60; sd < 140 && !(swing && still); sd++) {
    if (!swing) { const r = play(start("MI", sd), 1); if (r.before === "D" && r.after === "R") swing = { sd, ...r }; }
    if (!still) { const r = play(start("OH", sd), -1); if (r.before === r.after) still = { sd, ...r }; }
  }
  assert.ok(swing, "no seed from 60 to 139 gives Michigan a House that Democrats lose at the first election; widen the range or fix the generator");
  assert.ok(swing.held, "the player kept the seat");
  assert.ok(swing.news.includes("Republicans take control of the State House"), "news: " + swing.news.slice(0, 8).join(" | "));
  assert.match(swing.cons, /The State House has changed hands: Republicans now hold the majority under .+, so your bills move only if their leader schedules them/);
  assert.ok(still, "no seed from 60 to 139 leaves Ohio's House with the same majority");
  assert.ok(!still.news.some(t => /take control of the State House/.test(t)) && !/changed hands: .*State House|State House has changed hands/.test(still.cons), "no swing, no announcement");
});
test("a governor is told what a chamber change means for the budget and appointments", () => {
  let item = null, sd0 = null;
  for (let sd = 60; sd < 140 && !item; sd++) {
    const run = start("MI", sd); if (run("G.ld.SH.maj") !== "D") continue;
    run("G.off=1;syncSeat();setExec('gov',G.me)"); for (let i = 0; i < 3; i++) run(STEP);
    if (run("G.ld.SH.maj") !== "D") continue;
    run('G.leg.filter(m=>m.p=="D"&&!m.P).sort((a,b)=>a.dl-b.dl).slice(0,12).forEach(m=>{m.dl=-12})');
    for (let i = 0; i < 6 && run("G.ld.SH.maj") === "D"; i++) run(STEP);
    if (run("G.ld.SH.maj") !== "R" || +run("G.off") !== 1) continue;
    const it = J(run, 'G.inbox.find(x=>x.sub=="swing")||null'); if (it) { item = { it, seats: J(run, "G.ld.SH.seats"), n: +run("members('SH').length") }; sd0 = sd; }
  }
  assert.ok(item, "no seed from 60 to 139 gives a governor a House that flips from Democratic to Republican");
  assert.equal(item.it.t, "Republicans take control of the State House");
  assert.match(item.it.body, new RegExp(`now has a Republican majority under .+, ${item.seats.D} Democrats to ${item.seats.R} Republicans`));
  assert.ok(item.seats.R > item.seats.D, "the numbers in the item are the real new split (seed " + sd0 + ")");
  assert.match(item.it.body, /your bills, budget and appointments now depend on winning over that caucus/);
  assert.match(item.it.body, new RegExp(`Your open budget draft stands at \\d+ of ${item.n} Yeas there \\(short of a majority\\)`));
});
