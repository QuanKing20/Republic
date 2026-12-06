"use strict";
// Issue #65: --fail-on with an unknown value used to mean "never fail" (R.SEV[v] was undefined and every comparison was false).
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path"), { spawnSync } = require("node:child_process");
const QA = path.join(__dirname, "..", "tools", "qa", "qa.js");
const run = (...a) => spawnSync(process.execPath, [QA, ...a], { encoding: "utf8", timeout: 20000 });
for (const bad of ["--fail-on=hgih", "--fail-on", "--fail-on=info", "--fail-on=toString"]) {
  test(`qa.js refuses ${bad} before running anything`, () => {
    const r = run("static", bad);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, /--fail-on must be one of critical, high, medium, low or never/);
    assert.equal(r.stdout, "", "no stage started");
  });
}

test("an explicitly requested graphical stage that cannot run is a high finding, otherwise an info note", () => {
  const R = require("../tools/qa/report.js");
  assert.equal(R.guiUnavailable("Cannot find module 'playwright'", true).sev, "high");
  assert.equal(R.guiUnavailable("Cannot find module 'playwright'", false).sev, "info");
  assert.ok(R.SEV[R.guiUnavailable("x", true).sev] <= R.SEV.high, "it trips the default --fail-on=high gate");
  assert.equal(R.guiUnavailable(undefined, true).actual, "unknown error");
});
test("qa.js hands the gui failure to guiUnavailable on both paths (module missing, run threw)", () => {
  const src = require("node:fs").readFileSync(QA, "utf8");
  assert.equal((src.match(/R\.guiUnavailable\(/g) || []).length, 2);
  assert.ok(!/sev: "info", title: "Graphical checks could not run"/.test(src), "no hand-written info finding is left");
});

for (const bad of ["--quarters=abc", "--seeds", "--jobs=-1", "--prop-runs=NaN"]) {
  test(`qa.js refuses the numeric option ${bad} instead of running its default size`, () => {
    const r = run("static", bad);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, /must be a non-negative number/);
    assert.equal(r.stdout, "");
  });
}
test("valid numeric options and --fail-on values still reach the command", () => {
  const r = run("static", "--quarters=12", "--seeds=2", "--jobs=0", "--fail-on=never", "--out=" + require("node:os").tmpdir() + "/qa-fail-on-ok");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /static checks/);
});

test("failsGate: the threshold decides, known issues and observations never fail", () => {
  const R = require("../tools/qa/report.js"), f = sev => ({ sev });
  assert.equal(R.failsGate([f("critical")], R.SEV.high), true);
  assert.equal(R.failsGate([f("high")], R.SEV.high), true);
  assert.equal(R.failsGate([f("medium")], R.SEV.high), false);
  assert.equal(R.failsGate([f("medium")], R.SEV.medium), true, "--fail-on=medium catches medium");
  assert.equal(R.failsGate([f("low")], R.SEV.medium), false);
  assert.equal(R.failsGate([{ sev: "critical", known: { id: "BL-1" } }], R.SEV.low), false, "a triaged known issue does not fail");
  assert.equal(R.failsGate([{ sev: "critical", extra: { observation: true } }], R.SEV.low), false);
  assert.equal(R.failsGate([], R.SEV.low), false);
});
test("failsGate: a finding whose severity cannot be ranked fails the gate instead of passing silently", () => {
  const R = require("../tools/qa/report.js");
  for (const bad of ["hihg", undefined, "toString", "", null]) assert.equal(R.failsGate([{ sev: bad }], R.SEV.high), true, "severity " + JSON.stringify(bad));
  assert.equal(R.failsGate([{ sev: "hihg", known: { id: "BL-1" } }], R.SEV.high), false, "a triaged known issue is still exempt");
  assert.equal(R.failsGate([{ sev: "hihg", extra: { observation: true } }], R.SEV.high), false, "an observation is still exempt");
  assert.equal(R.failsGate([{ sev: "info" }], R.SEV.high), false, "info is a real, ranked severity below the gate");
});
test("static, gui and perf obey --fail-on instead of a hard-coded 'high'", () => {
  const src = require("node:fs").readFileSync(QA, "utf8");
  assert.ok(!/R\.SEV\[[a-z]+\.sev\] <= 1/.test(src), "no command hard-codes the severity threshold");
  assert.equal((src.match(/failing\(/g) || []).length, 4, "exitCode and the three single-stage commands call it");
});

for (const bad of ["--q=abc", "--sd=x", "--seed=1.5e999x"]) {
  test(`the single-career commands refuse ${bad} too`, () => {
    const r = run("static", bad);
    assert.equal(r.status, 2, r.stdout + r.stderr);
  });
}
