"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const d = require("../tools/qa/institutional-design/contract.js");

test("every actual navigation ID has a distinct, declared institutional brief", () => {
  const ui = fs.readFileSync(path.join(__dirname, "../src/ui.js"), "utf8");
  const match = ui.match(/const TABS\s*=\s*\[(.*?)\]\s*,\s*NAVG/s);
  assert.ok(match, "cannot locate navigation registry; update source adapter explicitly");
  const tabs = [...match[1].matchAll(/\[\s*"([^"]+)"\s*,/g)].map(m => m[1]);
  assert.equal(tabs.length, new Set(tabs).size);
  assert.deepEqual(Object.keys(d.WORKSPACES).sort(), tabs.sort());
  const specs = tabs.map(d.workspaceSpec);
  assert.equal(new Set(specs.map(s => s.family)).size, tabs.length);
  assert.ok(specs.every(s => s.purpose && s.materials && s.composition));
});
test("L is Executive-only, never a universal similarity target", () => {
  assert.equal(d.workspaceSpec("Executive").reference, d.L_REFERENCE);
  for (const tab of Object.keys(d.WORKSPACES).filter(t => t !== "Executive")) {
    assert.equal(d.workspaceSpec(tab).reference, null);
  }
  assert.equal(d.workspaceSpec("toString"), null);
  assert.equal(d.workspaceSpec("Unknown"), null);
});
test("pilot IDs correspond to actual tabs, not display aliases", () => {
  assert.deepEqual(d.PILOT, ["Executive", "Legislature", "Courts", "News"]);
  assert.ok(d.PILOT.every(d.workspaceSpec));
});
function evidence() {
  return Object.fromEntries(d.DESKTOP.map(v => [v, Object.fromEntries(
    d.COMMON_GATES.map(g => [g, {status:"pass", evidence:"fixture-only:" + v + ":" + g}])
  )]));
}
test("missing receipts abstain, not pass", () => {
  assert.equal(d.functionalGate().status, "abstain");
  const e = evidence(); delete e["1920x1080"].handlerParity;
  assert.deepEqual(d.functionalGate(e).missing, ["1920x1080:handlerParity"]);
  assert.equal(d.functionalGate(e).status, "abstain");
});
test("failure overrides missing and a positive artistic result cannot bypass a hard gate", () => {
  const e = evidence(); delete e["1440x900"].imagesDecode;
  e["1920x1080"].focusUnobscured = {status:"fail"};
  e.artisticApproval = true;
  assert.equal(d.functionalGate(e).status, "fail");
  assert.deepEqual(d.functionalGate(e).failed, ["1920x1080:focusUnobscured"]);
});
test("both desktop viewports require evidence references", () => {
  const e = evidence(); assert.equal(d.functionalGate(e).status, "pass");
  e["1440x900"].textContrast.evidence = " ";
  assert.equal(d.functionalGate(e).status, "abstain");
});
test("owner feedback is scoped to workspace and role/state; no global scoring", () => {
  const record = {tab:"Executive", role:"president", state:"normal", revision:d.L_REFERENCE, feedback:"looks great"};
  const records = [record, {...record, revision:"bad"}, {...record, feedback:" "}];
  assert.deepEqual(d.scopedFeedback(records, record), [record]);
  assert.deepEqual(d.scopedFeedback(records, {...record, tab:"Courts"}), []);
  assert.deepEqual(d.scopedFeedback(records, {...record, role:"governor"}), []);
  assert.deepEqual(d.scopedFeedback(records, {...record, state:"crisis"}), []);
  assert.deepEqual(d.scopedFeedback(records, {tab:"Executive"}), []);
});
