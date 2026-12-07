"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { selfTest, targetedPlan, choicesFor, recentFailedChoices, recoveryChoice, actionKey } = require("../tools/qa/local-vision-playtest.js");

// This suite is deterministic: no Ollama, browser launch, network, GPU or save changes.
const control = (id, name, handler, extra = {}) => ({ id, name, handler, tag: "button", visible: true, ...extra });
const observation = (screen, controls, career = {}) => ({
  scope: "game", screen, controls,
  career: { office: "Private citizen", quarter: 26, slots: 3, filing: true, campaign: "seat", activeCampaign: false, ...career }
});
const click = (id) => actionKey({ kind: "click", id, value: "" });

test("local vision runner: existing protocol, replay, coverage and exact-revision self-tests", () => selfTest());

test("filing intent is not an active campaign; only a legally eligible seat is prioritized", () => {
  const barred = control(1, "State legislative seat", "cdSel", { availability: "barred" });
  const eligible = control(2, "State legislative seat", "cdSel", { availability: "eligible" });
  const advance = control(3, "Advance a quarter", "nq");
  const obs = observation("Elections", [barred, eligible, advance]);
  const plan = targetedPlan(obs, obs.controls, []);
  assert.equal(plan.phase, "select-seat");
  assert.deepEqual(plan.controls.map(c => c.id), [2]);
  assert.deepEqual(choicesFor(obs, [], 1, [], "targeted").map(c => c.id), [2]);
});

test("active campaign prioritizes campaign work over repetitive story actions and time advance", () => {
  const story = control(1, "Speak at the public meeting", "sxDo");
  const outreach = control(2, "Meet voters", "outreach");
  const advance = control(3, "Advance a quarter", "nq");
  const obs = observation("Elections", [story, outreach, advance], { activeCampaign: true });
  assert.equal(targetedPlan(obs, obs.controls, []).phase, "campaign-work");
  assert.deepEqual(choicesFor(obs, [], 1, [], "targeted").map(c => c.id), [2]);
  const drained = { ...obs, career: { ...obs.career, slots: 0 } };
  assert.equal(targetedPlan(drained, drained.controls, []).phase, "quarter-complete");
  assert.deepEqual(choicesFor(drained, [], 1, [], "targeted").map(c => c.id), [3]);
});

test("failed click recovery uses control identity across DOM IDs, expires at the next quarter, and never picks arbitrary work", () => {
  const obs = observation("Stories", [
    control(12, "Speak at the public meeting", "sxDo"),
    control(13, "Office", "tab"),
    control(14, "Speak at the public meeting", "outreach")
  ]);
  const failure = { action: { kind: "click", id: 1, value: "" }, control: "Speak at the public meeting", handler: "sxDo", beforeCareer: { quarter: 26 }, result: "action failed: timeout" };
  assert.deepEqual(recentFailedChoices(obs, [failure]), [click(12)]);
  assert.deepEqual(recentFailedChoices({ ...obs, career: { ...obs.career, quarter: 27 } }, [failure]), []);
  assert.deepEqual(recentFailedChoices(obs, [failure, ...Array.from({ length: 4 }, () => ({ action: { kind: "scroll" } }))]), []);
  assert.equal(recoveryChoice(obs, [click(12)]).id, 13);
  assert.equal(recoveryChoice(obs, [click(12), click(13)]), null);
});
