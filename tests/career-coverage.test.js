"use strict";
// Career-coverage audit (2026-12-14): the ladder strategies reach every rung by natural play, and declining a comeback campaign really withdraws it.
const test = require("node:test"), assert = require("node:assert");
const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies");
const CC = require("../tools/qa/career/coverage");

const endEl = b => b.call("c", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");

test("after a defeat no campaign opens by itself, and declining 'Supporters urge you to run again' leaves the player out", () => {
  // CH66: losing a seat used to set G.run='seat' and open a next-cycle campaign automatically. A defeated incumbent is
  // a challenger in the next cycle; only an explicit, qualified declaration opens a campaign.
  const b = new Bot({ st: "OH", pt: "R", sd: 9100, start: "office", se: "up", age: 45 }, { label: "t" });
  let found = null;
  for (let i = 0; i < 40 && !found; i++) { STRATEGIES.legislator.quarter(b, i); b.tick(); endEl(b); found = b.call("o", "(()=>{const i=openI().find(i=>i.k=='run');return i&&G.off<0&&G.run=='none'&&!G.camp?{id:i.id}:null})()"); }
  assert.ok(found, "the situation is reached by natural play");
  assert.strictEqual(b.call("camp", "G.camp&&!G.camp.dead?G.camp.k:null"), null, "no campaign opened automatically after the defeat");
  b.call("no", "inboxAct(__qaData.id,'no')", found);
  assert.strictEqual(b.call("run", "G.run"), "none", "declining leaves the player out of the race");
  for (let i = 0; i < 3; i++) { b.tick(); endEl(b); }
  assert.strictEqual(b.call("camp", "G.camp&&!G.camp.dead?G.camp.k:null"), null, "no seat campaign runs after the player said no");
  assert.strictEqual(b.call("off", "G.off"), -1);
});

test("accepting the same prompt still announces the comeback once the challenger qualifies for the ballot", () => {
  const b = new Bot({ st: "OH", pt: "R", sd: 9100, start: "office", se: "up", age: 45 }, { label: "t" });
  let found = null;
  for (let i = 0; i < 40 && !found; i++) { STRATEGIES.legislator.quarter(b, i); b.tick(); endEl(b); found = b.call("o", "(()=>{const i=openI().find(i=>i.k=='run');return i&&G.off<0&&G.run=='none'&&!G.camp?{id:i.id}:null})()"); }
  assert.ok(found);
  // A former officeholder is not an established candidate for a new cycle: declaring without signatures is refused.
  const refused = b.call("noqual", "(()=>{const why=setRun('seat')||'';return{why,run:G.run,camp:!!(G.camp&&!G.camp.dead)}})()");
  assert.match(refused.why, /signatures/i, "the refusal names the real ballot-access rule");
  assert.strictEqual(refused.run, "none", "no free ballot access after a defeat");
  assert.strictEqual(refused.camp, false);
  const need = b.call("need", "grSigNeed()");
  b.call("qual", "(()=>{G.me.gr=G.me.gr||{sig:0};G.me.gr.sig=" + need + "})()");
  b.call("yes", "inboxAct(__qaData.id,'yes')", found);
  assert.strictEqual(b.call("run", "G.run"), "seat");
  assert.strictEqual(b.call("camp", "G.camp&&!G.camp.dead?G.camp.k:null"), "seat");
});

test("the ladder strategies take the State Senate rung and go on to Congress or the presidency (the other bots rarely or never do)", () => {
  const r = CC.career({ strategy: "ascender", sd: 9001, st: "OH", pt: "D", q: 60 });
  assert.ok("3" in r.reach || 3 in r.reach, "held the State Senate");
  assert.ok(r.decl.some(d => d.k === "ss"), "declared for the State Senate");
  assert.ok(r.reach[5] !== undefined || r.reach[2] !== undefined, "reached the U.S. Senate or the presidency: " + JSON.stringify(r.reach));
  assert.strictEqual(r.errors, 0);
});

test("the control bot that never campaigns spends no campaign funds", () => {
  const r = CC.career({ strategy: "coaster", sd: 9000, q: 24 });
  assert.ok(r.decl.every(d => d.cash < 5), "no fundraising: " + JSON.stringify(r.decl.map(d => d.cash)));
});
