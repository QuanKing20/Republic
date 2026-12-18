"use strict";
// Long-career budget (desktop readiness, 2026-12-14). The runtime profile showed that CPU per quarter and every
// screen stay flat over 50 years while the saved state grows with the world. These are the deterministic limits that
// growth has to stay inside: one career, one seed, 15 years of natural play, measured against fixed budgets with
// room for ordinary feature work but far below a leak. Time is checked only as a coarse ceiling (this machine takes
// about 3 s for the 60 quarters), so the test does not fail on a slow runner.
const test = require("node:test"), assert = require("node:assert/strict");
const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies");

test("a 15-year career stays inside its state, collection and time budgets", () => {
  const b = new Bot({ st: "OH", pt: "D", sd: 9001, start: "office", se: "comp", age: 45 }, { label: "budget" });
  const end = () => b.call("en", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
  const t0 = Date.now();
  for (let i = 0; i < 60; i++) { STRATEGIES.ascender.quarter(b, i); b.tick(); end(); }
  const wall = Date.now() - t0;
  const m = b.g.run(`(()=>({saveKB:Math.round(saveText().length/1024),packedKB:Math.round(saveStored().length/1024),
    people:Object.keys(G.pool).length,mem:Object.values(G.pool).reduce((a,p)=>a+((p.mem||[]).length),0),
    inbox:G.inbox.length,news:G.news.length,dig:(G.dig||[]).length,ob:(G.ob||[]).length,
    bills:G.bills.length,done:G.done.length,arch:(G.arch||[]).length,sx:(((G.sx||{}).st)||[]).length,
    hist:Math.max(...Object.values(G.S).map(s=>(s.hist||[]).length))}))()`);
  assert.equal(b.errors.length, 0, "no quarter or action threw: " + JSON.stringify(b.errors.slice(0, 2)));
  assert.ok(m.saveKB > 2000 && m.saveKB < 4800, "the saved state of 15 years is 2-4.8 MB: " + m.saveKB + " KB");
  assert.ok(m.packedKB < 1100, "the packed autosave stays under 1.1 MB: " + m.packedKB + " KB");
  assert.ok(m.people > 300 && m.people < 900, "the pool holds the politicians of 15 years, not more: " + m.people);
  assert.ok(m.mem < 650, "memories stay bounded across the whole roster: " + m.mem);
  // the queues the game trims itself: a leak here shows up as a number above its documented bound
  assert.ok(m.inbox <= 60, "inbox: " + m.inbox);
  assert.ok(m.news <= 70, "news: " + m.news);
  assert.ok(m.dig <= 40, "digest: " + m.dig);
  assert.ok(m.ob <= 80, "obligations: " + m.ob);
  assert.ok(m.hist <= 60, "state history per state: " + m.hist);
  assert.ok(m.done <= 80, "finished bills: " + m.done);
  assert.ok(m.arch < 400, "archived bills: " + m.arch);
  assert.ok(m.sx < 80, "story instances: " + m.sx);
  assert.ok(wall < 60000, "60 quarters of natural play finish inside a minute: " + wall + " ms");
});
