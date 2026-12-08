"use strict";
// Issue #65 (claude-qa lane), found by reconciling freebuff/development (BL-040): a slot whose stored save cannot be read offered no "Save here"
// button on the load screen, so the player could not replace it from there. Restored for browser localStorage slots only: when saves live in
// IndexedDB an unreadable store is a read failure, and overwriting it could destroy data that a later read would recover (save-browser.js says so).
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
const BTN = '<button class="s">Save here</button>';

test("a damaged localStorage slot can be replaced from the load screen and says so", () => {
  const g = newGame("OH", "D", 71); g.run("render=function(){}");
  g.run("localStorage.setItem('rps3','RPP1:damaged')");
  const bad = g.run(`slotC('3',${JSON.stringify(BTN)})`);
  assert.match(bad, /could not be read/); assert.match(bad, /Saving here replaces it/); assert.match(bad, /Save here/);
  assert.equal((g.run("loadH()").match(/Save here/g) || []).length, 4, "all four slots offer Save here while a career is running");
});
test("with no career running a damaged slot offers no save button", () => {
  const g = newGame("OH", "D", 72); g.run("render=function(){}");
  g.run("localStorage.setItem('rps3','RPP1:damaged')");
  g.run("G=null");
  const bad = g.run(`slotC('3',${JSON.stringify(BTN)})`);
  assert.match(bad, /could not be read/); assert.doesNotMatch(bad, /Save here|replaces/);
});
test("a damaged slot is actually replaced by saving into it", () => {
  const g = newGame("OH", "D", 73); g.run("render=function(){}");
  g.run("localStorage.setItem('rps3','RPP1:damaged')"); assert.ok(g.run("slotMeta('3').bad"));
  g.run("tick(1);sv('3')");
  assert.ok(!g.run("slotMeta('3').bad"), "the slot now holds a readable save");
  assert.equal(g.run("loadText(slotText('3'))"), true);
});
test("in IndexedDB mode an unreadable slot is not offered for overwrite", () => {
  const g = newGame("OH", "D", 74); g.run("render=function(){}");
  g.run("SB.enabled=true;SB.metas={'3':{bad:1}};slotMeta=function(k){return SB.metas[k]||null}");
  const bad = g.run(`slotC('3',${JSON.stringify(BTN)})`);
  assert.match(bad, /could not be read/); assert.doesNotMatch(bad, /Save here|replaces/);
});
