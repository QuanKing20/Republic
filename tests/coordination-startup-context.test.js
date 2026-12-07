"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { make, rec, at } = require("./coordination-helpers"), Hk = require("../tools/coordination/hooks");
test("a blocked integration task is named in the startup context even though the graph does not count it as pending work", () => {
  const r = make(rec("INT-001", { kind: "integration", priority: "P0" }), rec("QAA-001", { kind: "qa" }));
  r.transition("INT-001", "ready", "dev-a", at(0)); r.transition("QAA-001", "ready", "dev-a", at(0)); r.claim("INT-001", "boss", at(1)); r.block("INT-001", "waiting for hosted evidence", "boss", at(2));
  const c = Hk.sessionStart(r, "dev-b", at(3)); assert.match(c, /Integration hold: INT-001 \(owner boss\) blocked/); assert.match(c, /Suggested: QAA-001/);
  assert.doesNotMatch(Hk.sessionStart(make(rec("QAA-001", { kind: "qa" })), "dev-b", at(3)), /Integration hold/, "no hold line when nothing is blocked");
});
test("the hold line carries only plain registry words", () => {
  const r = make(rec("INT-001", { kind: "integration" })); r.transition("INT-001", "ready", "dev-a", at(0)); r.claim("INT-001", "boss", at(1)); r.block("INT-001", "x", "boss", at(2));
  assert.ok(Buffer.byteLength(Hk.sessionStart(r, "dev-b", at(3))) <= 1200);
});
