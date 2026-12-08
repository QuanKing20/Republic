"use strict";
// Issue #65 (batch 005): the replay command printed for a property failure used to be unusable for exactly the inputs the generator produces.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path"), { spawnSync } = require("node:child_process");
const P = require("../tools/qa/lab/props.js"), QA = path.join(__dirname, "..", "tools", "qa", "qa.js");
const run = (...a) => spawnSync(process.execPath, [QA, ...a], { encoding: "utf8", timeout: 60000 });
const decode = cmd => JSON.parse(Buffer.from(cmd.split("--replay-b64=")[1], "base64url").toString("utf8"));
test("the replay command round-trips awkward counterexamples exactly (apostrophes, quotes, '=', markup, unicode)", () => {
  for (const t of ["O'Brien-Smith III", "<img src=x onerror=alert(1)>", "\"quoted\" & 'single'", "a=b=c", "漢字名", "x\ny", ""]) {
    const cmd = P.replayCmd("esc-safe", { t });
    assert.match(cmd, /^node tools\/qa\/qa\.js props --replay-b64=[A-Za-z0-9_-]*$/, "nothing a shell would treat specially");
    assert.deepEqual(decode(cmd), { prop: "esc-safe", value: { t } });
  }
});
test("qa.js props replays a counterexample that contains '=' and an apostrophe", () => {
  const cmd = P.replayCmd("esc-safe", { t: "x=y<'" }), r = run("props", "--replay-b64=" + cmd.split("--replay-b64=")[1]);
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /holds/);
});
test("the old --replay form also accepts a value that contains '=' (the option parser splits on the first '=' only)", () => {
  const r = run("props", "--replay=" + JSON.stringify({ prop: "esc-safe", value: { t: "x=y<" } }));
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /holds/);
});
test("a replay that is not JSON is refused with a message, not a stack trace", () => {
  const r = run("props", "--replay={nope");
  assert.equal(r.status, 2); assert.match(r.stdout, /not valid JSON/); assert.ok(!/at Module|node:internal/.test(r.stdout + r.stderr));
});
test("a failing property's finding carries the exact-replay command for its shrunk counterexample", () => {
  const prop = { id: "tmp-replay", system: "x", sev: "high", title: "t", expect: "e", gen: () => ({ nm: "O'Brien=\"x\"" }), shrinks: () => [], test: v => (v.nm.includes("'") ? "boom: has an apostrophe" : null) };
  P.PROPS.push(prop);
  try {
    const r = P.runAll({ runs: 3, only: ["tmp-replay"] });
    assert.equal(r.findings.length, 1); const f = r.findings[0];
    assert.equal(f.check, "prop.tmp-replay");
    assert.deepEqual(decode(f.repro), { prop: "tmp-replay", value: { nm: "O'Brien=\"x\"" } }, "the printed command carries the counterexample unchanged");
    assert.ok(f.fix.includes(f.repro), "the fix text names the same command");
  } finally { P.PROPS.splice(P.PROPS.indexOf(prop), 1); }
});

test("shrinking stays on the failure that was found: a smaller input that throws a DIFFERENT exception is not accepted", () => {
  const prop = { gen: () => 50, shrinks: n => (n > 0 ? [0, Math.trunc(n / 2), n - 1] : []), test: n => { if (n > 10) throw new Error("A: broken at " + n); if (n > 0) throw new Error("B: something else"); return null; } };
  const r = P.check(prop, { runs: 1, seed: 3 });
  assert.equal(r.ok, false);
  assert.equal(r.counterexample, 11, "the smallest input that still fails with exception A (not 1, which fails with B)");
  assert.match(r.why, /A: broken at 11/);
  // non-exception messages still compare by their leading word, so a message that embeds the shrinking input does not stop shrinking
  const named = { gen: () => "abcdef", shrinks: P.shrinkStr, test: s => (s.length ? "unescaped name: " + s : null) };
  assert.equal(P.check(named, { runs: 1 }).counterexample.length, 1);
});
