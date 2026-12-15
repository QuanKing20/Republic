"use strict";
// Career-coverage audit (2026-12-14): the ladder strategies reach every rung by natural play, and declining a comeback campaign really withdraws it.
const test = require("node:test"), assert = require("node:assert");
const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies");
const CC = require("../tools/qa/career/coverage");

const endEl = b => b.call("c", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");

test("declining 'Supporters urge you to run again' withdraws the campaign that opened automatically after a defeat", () => {
  // found in natural play: Ohio, Republican, an 'up' seat, the legislator strategy; lost the seat, the prompt arrives while G.run is still 'seat'
  const b = new Bot({ st: "OH", pt: "R", sd: 9100, start: "office", se: "up", age: 45 }, { label: "t" });
  let found = null;
  for (let i = 0; i < 40 && !found; i++) { STRATEGIES.legislator.quarter(b, i); b.tick(); endEl(b); found = b.call("o", "(()=>{const i=openI().find(i=>i.k=='run');return i&&G.off<0&&G.run=='seat'?{id:i.id}:null})()"); }
  assert.ok(found, "the situation is reached by natural play");
  b.call("no", "inboxAct(__qaData.id,'no')", found);
  assert.strictEqual(b.call("run", "G.run"), "none", "declining takes the player out of the race");
  for (let i = 0; i < 3; i++) { b.tick(); endEl(b); }
  assert.strictEqual(b.call("camp", "G.camp&&!G.camp.dead?G.camp.k:null"), null, "no seat campaign runs after the player said no");
  assert.strictEqual(b.call("off", "G.off"), -1);
});

test("accepting the same prompt still announces the comeback", () => {
  const b = new Bot({ st: "OH", pt: "R", sd: 9100, start: "office", se: "up", age: 45 }, { label: "t" });
  let found = null;
  for (let i = 0; i < 40 && !found; i++) { STRATEGIES.legislator.quarter(b, i); b.tick(); endEl(b); found = b.call("o", "(()=>{const i=openI().find(i=>i.k=='run');return i&&G.off<0&&G.run=='seat'?{id:i.id}:null})()"); }
  assert.ok(found);
  b.call("yes", "inboxAct(__qaData.id,'yes')", found);
  assert.strictEqual(b.call("run", "G.run"), "seat");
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
