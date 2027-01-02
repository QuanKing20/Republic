"use strict";
// Save protection ported from main's save-safety work (commits d4fd81db, 7bcf6c7a, ecb51ba3), checked on the shipped desktop runtime:
// a damaged or foreign file must never replace the career in progress, zero is a valid random-stream value, and a current save with
// missing institutions is refused instead of having them silently rebuilt.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const career = (st = "OH", extra = "") => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"${st}",pt:"D",sd:7,nm:"In progress",start:"office",age:40});MN.on=0;${extra}`); return run; };

test("zero random-stream state round trips; foreign, wrongly versioned or damaged envelopes cannot replace live play", () => {
  const run = career();
  run("R=0;globalThis.zero=saveText();R=123");
  assert.equal(run("loadText(zero)"), true);
  assert.equal(run("R"), 0);
  run("globalThis.game=G");
  for (const bad of [{ app: "other" }, { v: -1 }, { v: 2.5 }, { R: null }, { R: "17" }]) {
    assert.equal(run("loadText(JSON.stringify({...JSON.parse(zero),...__qaData}))".replace("__qaData", JSON.stringify(bad))), false, JSON.stringify(bad));
    assert.ok(run("G===game&&R===0"), "live career untouched after " + JSON.stringify(bad));
  }
});

test("a current save with missing institutions is refused and the live career is untouched", () => {
  const run = career("OH", "render=()=>{};tick(1)");
  run("globalThis.current=G;globalThis.original=saveText()");
  for (const field of ["inst", "of", "pool", "hq", "ct", "ex", "sx", "act", "cm", "ld", "ap", "floor"]) {
    assert.equal(run(`(()=>{const obj=JSON.parse(original);delete obj.G["${field}"];return loadText(JSON.stringify(obj))})()`), false, field);
    assert.ok(run("G===current&&saveText()===original"), field + " left the live career intact");
  }
});

test("a bicameral state save without its Senate is refused, a unicameral save loads and re-saves identically", () => {
  const run = career();
  assert.equal(run("loadText(JSON.stringify({app:'federalis',v:SAVE_VER,G:{...G,sen:[]},R}))"), false);
  for (const start of ["office", "citizen", "organizer"]) {
    const u = runtime(ROOT);
    u(`render=()=>{};startFresh();newGame({st:"NE",pt:"D",sd:42,nm:"Nebraska",start:"${start}",age:40});MN.on=0;globalThis.saved=saveText()`);
    assert.equal(u("G.sen.length"), 0);
    assert.ok(u("loadText(saved)&&saveText()===saved"), start);
  }
});

test("the original unwrapped {G,R} snapshot of a current game keeps its retired people", () => {
  const run = career();
  run("G.pool[99999]={id:99999,nm:'Retired'};globalThis.plain=JSON.stringify({G,R})");
  assert.ok(run("loadText(plain)"));
  assert.equal(run("G.pool[99999].nm"), "Retired");
});

test("a save without its news, laws or desk records is refused before it replaces the career, and the message says the current game is safe", () => {
  const run = career("OH", "tick(1)");
  run("globalThis.current=G;globalThis.original=saveText()");
  for (const field of ["news", "laws", "sto", "arch", "ms", "con", "sal"]) for (const bad of ["missing", "null", "text"]) {
    assert.equal(run(`(()=>{const o=JSON.parse(original);if("${bad}"==="missing")delete o.G["${field}"];else o.G["${field}"]="${bad}"==="null"?null:"x";return loadText(JSON.stringify(o))})()`), false, `${field} ${bad}`);
    assert.ok(run("G===current&&saveText()===original"), `${field} ${bad} left the live career intact`);
    assert.match(run("msg"), /current game is (safe|untouched)/, `${field} ${bad}`);
  }
  for (const bad of ["{}", "[]", '{"app":"other"}', '{"app":"federalis","v":99,"G":{}}', "not json"]) { assert.equal(run(`loadText(${JSON.stringify(bad)})`), false, bad); assert.match(run("msg"), /current game is (safe|untouched)/, bad); }
  assert.match(run("(loadText(JSON.stringify({...JSON.parse(original),v:SAVE_VER+1})),msg)"), /newer version.*current game is safe/);
  run("tick(1)"); assert.ok(run("G===current"), "the career plays on");
});

test("saves from before the office, or from its first versions, still open with empty records and play on", () => {
  const run = career("OH", "tick(1)");
  run("globalThis.original=saveText()");
  // version 1 had no news, laws or office at all; version 5 is the first with the office
  assert.equal(run('(()=>{const o=JSON.parse(original);o.v=1;for(const k of ["news","laws","sto","arch","ms","con","sal","of"])delete o.G[k];return loadText(JSON.stringify(o))})()'), true, run("msg"));
  assert.ok(run("Array.isArray(G.news)&&Array.isArray(G.laws)&&Array.isArray(G.sto)&&Array.isArray(G.arch)&&G.con.length>0"));
  run("tick(1)");
  assert.equal(run("(()=>{const o=JSON.parse(original);o.v=5;return loadText(JSON.stringify(o))})()"), true, run("msg"));
  run("tick(1)");
});

test("careers marked with either name open, and every new save keeps the mark older copies look for", () => {
  const run = career();
  const save = JSON.parse(run("saveText()"));
  assert.equal(save.app, "republic"); // the last copies sent before the rename open nothing else
  assert.equal(run("loadText(JSON.stringify(__qaData))", {...save, app: "federalis"}), true);
  assert.deepEqual(JSON.parse(run("saveText()")), save);
});
