"use strict";
// `qa.js full --only-balance` is the reproduction every obs.* finding prints; it must exist and must never be mistaken for a full run.
const test = require("node:test"), assert = require("node:assert/strict"), cp = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const QA = path.join(__dirname, "..", "tools", "qa", "qa.js"), run = a => cp.spawnSync(process.execPath, [QA, ...a], { encoding: "utf8", timeout: 240000 });
test("the printed reproduction names an option that the command understands", () => {
  const R = require("../tools/qa/report.js"), cmd = R.reproCmd({ check: "obs.nolaw-legislator", key: "obs.nolaw-legislator" });
  assert.match(cmd, /qa\.js full --only-balance$/);
  assert.match(fs.readFileSync(QA, "utf8"), /opt\["only-balance"\]/, "qa.js reads the option");
});
test("--only-balance needs a multi-quarter mode", () => {
  const r = run(["quick", "--only-balance"]); assert.notEqual(r.status, 0); assert.match(r.stdout + r.stderr, /only-balance compares strategies over many quarters/);
});
test("a balance-only run plays careers and records that it skipped every other stage", () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "ob-")), r = run(["full", "--only-balance", "--strategies=idle,legislator", "--seeds=1", "--quarters=6", "--quiet", "--out=" + out]);
  try {
    const rep = JSON.parse(fs.readFileSync(path.join(out, "report.json"), "utf8"));
    assert.equal(rep.scope, "balance-only"); assert.ok(Object.keys(rep.metrics).length >= 2, "careers were simulated");
    assert.ok(rep.limits.some(x => /Balance-only run/.test(x)), "the report says what it did not run");
    assert.ok(!rep.coverage.some(x => /tabs audited|new-career wizard/.test(x)), "no graphical coverage is claimed");
    assert.equal(rep.timings["graphical checks"], undefined); assert.equal(rep.timings["performance"], undefined);
    assert.ok(r.stdout.includes("balance-only run"), "the console says so too");
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});
