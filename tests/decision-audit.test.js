"use strict";
const test = require("node:test"), assert = require("node:assert");
const { auditDecisions, auditReach } = require("../tools/qa/art-critic/decision-audit");

const expected = [{
  id: 14, title: "Environmental rule",
  body: "The department proposes a rule that changes how the state reviews building permits near transit.",
  why: "The rule binds the agencies that carry it out and the groups it affects.",
  opts: [{ id: "a", l: "Approve the rule" }, { id: "b", l: "Negotiate a milder version" }, { id: "c", l: "Shelve it" }],
}];
const text = "Environmental rule " + expected[0].body + " Why it matters: " + expected[0].why;
const buttons = [
  { id: 14, opt: "a", label: "Approve the rule" },
  { id: 14, opt: "b", label: "Negotiate a milder version" },
  { id: 14, opt: "c", label: "Shelve it" },
];

test("all expected rows, options, labels and context pass", () => {
  const a = auditDecisions({ applicable: true, expected, buttons, text });
  assert.equal(a.ok, true);
  assert.equal(a.expected, 1);
  assert.equal(a.rows[0].rendered, 3);
  assert.deepEqual(a.missingRows, []);
  assert.deepEqual(a.staleRows, []);
});

test("a wholly omitted decision is missing, not not-applicable", () => {
  const a = auditDecisions({ applicable: true, expected, buttons: [], text: "" });
  assert.equal(a.applicable, true);
  assert.equal(a.missingRows.length, 1);
  assert.equal(a.rows[0].titleOnly, true);
  assert.equal(a.ok, false);
});

test("stale or wrong options and labels fail", () => {
  const stale = auditDecisions({ applicable: true, expected, buttons: [...buttons, { id: 14, opt: "z", label: "Decide" }], text });
  assert.equal(stale.rows[0].staleOptions, true);
  assert.equal(stale.ok, false);
  const renamed = auditDecisions({ applicable: true, expected, buttons: [{ ...buttons[0], label: "Decide" }, buttons[1], buttons[2]], text });
  assert.equal(renamed.rows[0].labelMismatch, true);
  assert.equal(renamed.ok, false);
});

test("hidden body or why context fails", () => {
  const noBody = auditDecisions({ applicable: true, expected, buttons, text: "Environmental rule Why it matters: " + expected[0].why });
  assert.equal(noBody.rows[0].bodyHidden, true);
  const noWhy = auditDecisions({ applicable: true, expected, buttons, text: "Environmental rule " + expected[0].body });
  assert.equal(noWhy.rows[0].whyHidden, true);
});

test("a rendered row that is not in the model is stale", () => {
  const a = auditDecisions({ applicable: true, expected, buttons: [...buttons, { id: 99, opt: "a", label: "Other" }], text });
  assert.equal(a.staleRows.length, 1);
  assert.equal(a.ok, false);
});

test("not-applicable ignores no rows and is not a positive result", () => {
  const a = auditDecisions({ applicable: false, expected, buttons, text });
  assert.equal(a.applicable, false);
  assert.equal(a.expected, 0);
  assert.deepEqual(a.rows, []);
});

test("reach fails only when a control is covered at the centre and at maximum scroll", () => {
  const a = auditReach([
    { label: "Clear", clearAtCenter: true },
    { label: "Covered at max", clearAtCenter: false, clearAtMax: false, atMax: true },
    { label: "Clear after scroll", clearAtCenter: false, clearAtMax: true, atMax: true },
  ]);
  assert.equal(a.controls, 3);
  assert.equal(a.obscured, 1);
  assert.equal(a.blocked[0].label, "Covered at max");
});
