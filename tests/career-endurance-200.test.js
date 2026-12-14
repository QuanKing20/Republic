"use strict";
// CAREER ENDURANCE — 200 quarters.
// The accepted horizon for a long career is 200 quarters (50 years). This gate plays one real career through the
// game's own scripted player, then checks the invariants a long career must keep and the cost of keeping it:
// the live bill list, the archive and the news stay bounded; the people pool grows only with retirements (never leaks);
// the stored career saves and reloads byte-identically at quarter 200, quickly enough for the Save & Load drawer.
// Baseline for the bounds (statesman/OH/D/seed 407 and published profiles): ~9-35 live bills, 60 finished bills,
// archive <= 800, news <= 120, ~2,800 people and ~6 MB of save text after 200 quarters.
const test = require("node:test"), assert = require("node:assert/strict");
const { one } = require("../tools/career-bench.js");

const JOB = { strategy: "statesman", st: "OH", pt: "D", sd: 407, q: 200, saveAt: true };

test("a 200-quarter career keeps the world bounded and still saves and reloads exactly", { timeout: 600000 }, () => {
  const r = one(JOB);
  const who = `${JOB.strategy}/${JOB.st}/${JOB.pt}/${JOB.sd}`;
  assert.equal(r.crashed, false, `${who}: the career threw`);
  assert.deepEqual(r.errors, [], `${who}: no unhandled exception`);
  const s = r.snaps[200];
  assert.ok(s, `${who}: the career did not reach quarter 200`);
  assert.ok(s.held <= 1, `${who}: never holds two offices at once (held ${s.held})`);
  assert.ok(s.cash >= 0, `${who}: campaign funds stay non-negative (${s.cash})`);
  assert.equal(s.won + s.lost, s.elections, `${who}: every election is a win or a loss`);
  // The statesman starts at 45; 200 quarters is 50 years, so 95 is the expected age, not a drift.
  assert.ok(s.age >= 94 && s.age <= 96, `${who}: aging stays steady over 50 years (${s.age})`);
  assert.ok(s.funnel && Object.keys(s.funnel).length, `${who}: the ladder was measured`);
  const st = s.store;
  assert.ok(st.bills <= 80, `${who}: live bills are bounded (${st.bills})`);
  assert.ok(st.done <= 60, `${who}: the finished list is capped (${st.done})`);
  assert.ok(st.arch <= 800, `${who}: the bill archive is capped (${st.arch})`);
  assert.ok(st.news <= 120, `${who}: the news list is bounded (${st.news})`);
  assert.ok(st.people > 0 && st.people < 6000, `${who}: the people pool grows with retirements only (${st.people})`);
  assert.ok(st.kb < 9000, `${who}: the stored career stays within a reasonable size (${st.kb} KB)`);
  assert.ok(r.roundTrip, `${who}: no save round trip was measured`);
  assert.equal(r.roundTrip.ok, true, `${who}: the quarter-200 save did not load`);
  assert.equal(r.roundTrip.same, true, `${who}: loading the quarter-200 save changed it`);
  assert.ok(r.roundTrip.ms < 5000, `${who}: loading a long career took ${r.roundTrip.ms} ms`);
});
