// Save interface (BL-040 hardening). A real browser check found that empty slots offered no "Save here" button, so
// the load screen could not create a save at all; a failed save also had to be proven not to destroy the old one.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");

test("an empty or damaged slot still offers the save button, so a career can be saved from the load screen", () => {
  const g = newGame("OH", "D", 71);
  g.run("render=function(){}");
  const btn = '<button class="s">Save here</button>';
  const empty = g.run(`slotC('2',${JSON.stringify(btn)})`);
  assert.match(empty, /Save here/, "an empty slot can be saved into");
  assert.match(empty, /Empty/);
  // a damaged slot must be replaceable: it cannot be loaded, but the player must be able to overwrite it
  g.run("localStorage.setItem('rps3','RPP1:damaged')");
  const bad = g.run(`slotC('3',${JSON.stringify(btn)})`);
  assert.match(bad, /could not be read/);
  assert.match(bad, /Saving here replaces it/);
  assert.match(bad, /Save here/, "a damaged slot can be replaced");
  // a full load screen offers one save button per slot while a career is running
  const screen = g.run("loadH()");
  assert.equal((screen.match(/Save here/g) || []).length, 4, "all four slots offer Save here");
  assert.match(screen, /Saves use |No saves in this browser yet/, "the screen reports how much storage saves use");
});

test("a slot lists its stored size, which is what fills the browser quota", () => {
  const g = newGame("OH", "D", 72);
  g.run("render=function(){}");
  g.run("tick(1)");
  g.run("sv('1')");
  const html = g.run("slotC('1','')");
  const raw = g.run("localStorage.getItem('rps1').length");
  assert.ok(raw > 1000, "the slot really holds a save: " + raw);
  assert.match(html, new RegExp(g.run("svSize(localStorage.getItem('rps1').length)").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), "the size shown is the stored size");
  assert.match(html, /Slot 1/);
});

test("a save that fails at the quota leaves the earlier save in that slot untouched", () => {
  const g = newGame("OH", "D", 73);
  g.run("render=function(){}");
  g.run("tick(1);tick(1)");
  g.run("sv('2')");
  const oldText = g.run("slotText('2')");
  assert.ok(oldText && oldText.length > 1000);
  const oldRaw = g.run("localStorage.getItem('rps2')");
  g.run("tick(1);tick(1)");
  assert.notEqual(g.run("saveText()"), oldText, "the game has moved on since the save");
  // a browser that refuses every further save
  g.run("const _set=localStorage.setItem;localStorage.setItem=function(k,v){if(/^rps/.test(k)){const e=new Error('quota exceeded');e.name='QuotaExceededError';throw e}return _set.call(localStorage,k,v)}");
  g.run("SVWARN=0;sv('2')");
  assert.equal(g.run("localStorage.getItem('rps2')"), oldRaw, "the stored save was not touched");
  assert.equal(g.run("slotText('2')"), oldText, "and it still reads back as the old game");
  assert.match(g.run("msg"), /slot 2/);
  assert.match(g.run("msg"), /storage is full/);
  assert.match(g.run("msg"), /unchanged/, "the player is told the earlier save survives");
  assert.ok(g.run("G.svq") != null, "the game marks that saving is blocked");
  // the untouched old save still loads
  assert.equal(g.run("loadText(slotText('2'))"), true);
  assert.equal(g.run("saveText()"), oldText);
});

test("the blocked-autosave chip stays until a save succeeds again", () => {
  const g = newGame("OH", "D", 74);
  g.run("render=function(){}");
  g.run("tick(1)");
  g.run("__set0=localStorage.setItem;localStorage.setItem=function(k,v){if(/^rps/.test(k)){const e=new Error('quota');e.name='QuotaExceededError';throw e}return __set0.call(localStorage,k,v)}");
  g.run("SVWARN=0;sv('A',1)");
  assert.ok(g.run("G.svq") != null);
  g.run("localStorage.setItem=__set0;sv('A',1)");
  assert.ok(g.run("G.svq==null"), "a later good save clears the warning");
});
