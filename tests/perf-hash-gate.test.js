// The determinism gate must fail closed: an optimization cannot "match" a career that never finished, a checkpoint
// that was skipped, or a simulation error that was swallowed.
const test = require("node:test"), assert = require("node:assert");
const { spawnSync } = require("node:child_process"), path = require("node:path");
const { expectedQuarters, verifyRows, runGate } = require("../tools/hash-gate.js");

// a stub game with the same run() interface: only the strings the gate sends
function stub({ failTickAt = null, failActionAt = null, noAdvanceAt = null, skipAt = null } = {}) {
  const s = { q: 0 };
  return {
    s,
    run(code) {
      if (/^G\.inbox/.test(code)) return s.q === failActionAt ? [{ id: 1, opt: "ok" }] : [];
      if (/^inboxAct/.test(code)) { if (s.q === failActionAt) throw new Error("option handler exploded"); return; }
      if (code === "G.n.q") return s.q;
      if (/^tick/.test(code)) { if (s.q + 1 === failTickAt) throw new Error("tick exploded"); if(s.q+1===noAdvanceAt)return; s.q+=s.q+1===skipAt?2:1; return; }
      if (code === "saveText()") return JSON.stringify({ q: s.q });
      if (/^\(/.test(code)) return { people: 1, laws: 1, bills: 1, inbox: 0, news: 1 };
      throw new Error("unexpected code: " + code);
    },
  };
}

test("the terminal quarter is always a checkpoint, even when it is not one of the fixed marks", () => {
  assert.deepEqual(expectedQuarters(0, 120), [20, 60, 100, 120]);
  assert.deepEqual(expectedQuarters(0, 200), [20, 60, 100, 140, 200]);
  assert.deepEqual(expectedQuarters(0, 25), [20, 25]);
  assert.deepEqual(expectedQuarters(0, 60), [20, 60]);
  assert.deepEqual(expectedQuarters(140, 60), [160, 200], "a snapshot run compares its own end");
});

test("a missing, duplicate or unexpected checkpoint is a failure", () => {
  const ok = [{ q: 20, md5: "a".repeat(32) }, { q: 60, md5: "b".repeat(32) }];
  assert.deepEqual(verifyRows(ok, [20, 60]), []);
  assert.match(verifyRows([ok[0]], [20, 60])[0], /missing checkpoint: quarter 60/);
  assert.match(verifyRows([...ok, ok[1]], [20, 60]).join("\n"), /duplicate checkpoint/);
  assert.match(verifyRows([...ok, { q: 999, md5: "c".repeat(32) }], [20, 60]).join("\n"), /unexpected checkpoint: quarter 999/);
  assert.match(verifyRows([{ q: 20, md5: "short" }, ok[1]], [20, 60]).join("\n"), /invalid hash/);
  assert.match(verifyRows([], [20]).join("\n"), /no checkpoints/);
});

test("a clean stub career passes and records its terminal quarter", () => {
  const res = runGate({ g: stub(), quarters: 25 });
  assert.equal(res.ok, true, JSON.stringify(res.problems));
  assert.deepEqual(res.rows.map(r => r.q), [20, 25]);
  assert.equal(res.rows[1].chars, JSON.stringify({ q: 25 }).length);
});

test("a tick that throws fails the gate instead of producing a short, passing run", () => {
  const res = runGate({ g: stub({ failTickAt: 3 }), quarters: 25 });
  assert.equal(res.ok, false, "a failed simulation must not pass");
  assert.ok(res.tickError, "the tick error is reported");
  assert.match(res.problems.join("\n"), /simulation failed at quarter 3/);
  assert.match(res.problems.join("\n"), /incomplete career: 2 of 25/);
  assert.match(res.problems.join("\n"), /missing checkpoint: quarter 20/);
});

test("an inbox action that throws fails the gate", () => {
  const res = runGate({ g: stub({ failActionAt: 5 }), quarters: 25 });
  assert.equal(res.ok, false, "a failed action must not pass");
  assert.equal(res.actionErrors.length, 1);
  assert.match(res.problems.join("\n"), /inbox action failed at quarter 6/);
});

test("the CLI always prints the requested terminal quarter and exits zero on a clean short run", () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, "..", "tools", "perf-hash.js"), "6", "OH", "D", "42"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.ok, true, JSON.stringify(out.problems));
  assert.deepEqual(out.rows.map(x => x.q), [6], "a 6-quarter run still compares its last quarter");
  assert.match(out.rows[0].md5, /^[0-9a-f]{32}$/);
});


test("a no-op or double-advance tick fails the deterministic gate",()=>{
 for(const opts of [{noAdvanceAt:3},{skipAt:3}]){
  const r=runGate({g:stub(opts),quarters:5});assert.equal(r.ok,false);assert.match(r.tickError.message,/without advancing exactly one quarter/);assert.match(r.problems.join("\n"),/incomplete career: 2 of 5/);
 }
});
