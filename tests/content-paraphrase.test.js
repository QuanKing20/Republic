"use strict";
// Held-out paraphrase regression for the content-coherence audit (#173).
//
// The cases in content-paraphrase-cases.js were written by Claude 2 for the independent evaluation
// (PR #110) after reading the rules, which is exactly why they are worth keeping: the phrase list they
// defeated is what this test replaced. The thresholds are fixed rather than "> 0", so the test can fail.
const test = require("node:test");
const assert = require("node:assert");
const C = require("../tools/qa/content/coherence");
const { DEFECTS, CLEAN } = require("./content-paraphrase-cases");

const findings = sc => C.checkScreen(sc).map(f => f.check);

test("every externally authored paraphrase is caught by the rule it names", () => {
  const counted = DEFECTS.filter(d => d.expect);
  const missed = counted.filter(d => !findings(d).includes(d.expect));
  assert.deepStrictEqual(missed.map(d => d.id + " -> " + d.expect), [], "missed paraphrases");
  // the set is 11 cases; one is invalidated by the evaluation's own padding
  assert.strictEqual(counted.length, 10);
});

test("the legitimate counterparts stay clean", () => {
  const flagged = CLEAN.map(k => ({ id: k.id, got: findings(k) })).filter(x => x.got.length);
  assert.deepStrictEqual(flagged, [], "false positives on legitimate text");
  assert.strictEqual(CLEAN.length, 10);
});

test("each paraphrase is caught by a concept, not by the literal phrase it replaced", () => {
  // If the widening regressed to phrase matching, these sentences would stop being read at all.
  const probes = [
    // prose, not a label: the label rule owns short chips, so these must be sentences
    ["You are back at the statehouse after a season away.", "career.never-held-comeback"],
    ["Your prior stint in the senate taught you the calendar.", "career.never-held-comeback"],
    ["You now sit on the appropriations committee.", "career.out-of-office-office-claim"],
    ["You no longer hold any office.", "career.in-office-no-office-claim"],
    ["Your recognition sits at 41 percent.", "number.unscoped-measure"],
    ["The wage came back as $undefinedk.", "text.placeholder"],
  ];
  const facts = { citizen: { off: -1, cit: 1, held: 0 }, out: { off: -1, cit: 0, held: 1 }, sitting: { off: 0, cit: 0, held: 1 } };
  const state = { "career.never-held-comeback": facts.citizen, "career.out-of-office-office-claim": facts.out, "career.in-office-no-office-claim": facts.sitting };
  const pad = { tag: "p", text: "The chamber is in session and the calendar is set for the spring, with two bills waiting on a chair in committee for a week." };
  for (const [text, expect] of probes) {
    const got = C.checkScreen({ screen: "Office", state: "probe", facts: state[expect] || facts.sitting, blocks: [{ tag: "p", text }, pad] }).map(f => f.check);
    assert.ok(got.includes(expect), "probe not read: " + text + " -> " + JSON.stringify(got));
  }
});

test("navigation instructions and service notices are not read as career claims", () => {
  // The concept reading must not fire on second-person text that merely points at an office.
  const citizen = { off: -1, cit: 1, held: 0 };
  const pad = { tag: "p", text: "The chamber is in session and the calendar is set for the spring, with two bills waiting on a chair in committee for a week." };
  for (const text of [
    "You can return to the district office to file your forms.",
    "Your district office can answer questions about casework.",
    "Start from scratch in your own district, with no record to defend.",
  ]) {
    const got = C.checkScreen({ screen: "Office", state: "probe", facts: citizen, blocks: [{ tag: "p", text }, pad] }).map(f => f.check);
    assert.deepStrictEqual(got, [], "legitimate text flagged: " + text);
  }
});

test("a bare percentage without a unit word is still read, and a qualified one is not", () => {
  const sit = { off: 0, cit: 0, held: 1 };
  // long enough to clear MIN_SCREEN on its own, so the only rule in play is the percentage one
  const pad = { tag: "p", text: "The chamber is in session and the calendar is set for the spring, with two bills waiting on a chair in committee for a week. Committee hearings begin on Tuesday, and the leadership has asked members to file amendments before the weekend so staff can prepare the summaries." };
  const read = t => C.checkScreen({ screen: "Press", state: "probe", facts: sit, blocks: [{ tag: "p", text: t }, pad] }).map(f => f.check);
  assert.ok(read("Job approval is 51 percent.").includes("number.unscoped-measure"));
  assert.deepStrictEqual(read("Job approval is 51 percent of state voters in the May survey."), []);
  assert.deepStrictEqual(read("Turnout rose 4 percent."), [], "an unrelated percentage is not a poll figure");
});
