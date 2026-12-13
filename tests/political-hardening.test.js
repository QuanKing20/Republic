"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const gate = require("../tools/qa/gui/career-gate");
const original = require("../tools/qa/gui/career-contract");
const { matrix, score } = require("../tools/qa/political/holdout");
const positive = () =>
  structuredClone(require("./fixtures/political/reference-anchors.json"));
const veto = () =>
  structuredClone(require("./fixtures/political/OH-8-M0.json"));
const win = "legislative-slice-reached",
  loss = "political-defeat";
test("six frozen reference captures remain mandatory", () => {
  const rows = positive();
  assert.equal(rows.length, 6);
  assert.ok(original.accept(rows));
  assert.ok(gate.accept(rows));
  for (let i = 0; i < 6; i++)
    assert.equal(gate.accept(rows.filter((_, j) => j !== i)), false);
  assert.equal(gate.accept([...rows.slice(1), rows[1]]), false);
  assert.equal(gate.accept([...rows, veto()]), false);
});
const attacks = {
  "40–39 in an 80-seat House": (o) =>
    Object.assign(o.votes[0], { y: 40, n: 39, p: 0, nv: 1 }),
  "20–19 in a 40-seat Senate": (o) =>
    Object.assign(o.votes[1], { y: 20, n: 19, p: 0, nv: 1 }),
  "scheduled but never held": (o) =>
    (o.history = o.history.filter((x) => !x.t.startsWith("Hearing before"))),
  "wrong chamber waiver": (o) =>
    (o.history.find((x) => x.t.startsWith("Hearing before")).t =
      "Hearing waived: the State House already passed it."),
  "two passage roll calls": (o) => o.votes.push({ ...o.votes[0] }),
  "duplicated passage event": (o) =>
    o.history.splice(-1, 0, { ...o.history.find((x) => x.ev === "passage") }),
  "invalid total": (o) => o.votes[0].y++,
  "fractional tally": (o) => {
    o.votes[0].y -= 0.5;
    o.votes[0].n += 0.5;
  },
  "spurious override": (o) => o.votes.push({ ...o.votes[0], kind: "override" }),
};
for (const [name, mutate] of Object.entries(attacks))
  test("reject formerly accepted signature: " + name, () => {
    const rows = positive(),
      r = rows.find((x) => x.scenario.state === "CA");
    mutate(r.milestones.outcome);
    assert.ok(original.accept(rows));
    assert.notEqual(gate.judge(r), win);
    assert.equal(gate.accept(rows), false);
  });
const corruptLoss = {
  "missing House passage vote": (o) => o.votes.shift(),
  "missing Senate passage flag": (o) => delete o.pass.SS,
  "missing Senate passage event": (o) =>
    (o.history = o.history.filter(
      (x) => !(x.ch === "SS" && x.ev === "passage"),
    )),
  "missing both Senate records": (o) => {
    delete o.pass.SS;
    o.votes.splice(1, 1);
    o.history = o.history.filter((x) => !(x.ch === "SS" && x.ev === "passage"));
  },
  "missing override": (o) => o.votes.pop(),
  "both chambers override": (o) => {
    const v = o.votes.find((x) => x.kind === "override" && x.ch === "SH");
    v.y += 9;
    v.n -= 9;
  },
  "missing veto": (o) => o.history.splice(-2, 1),
  "failed conference": (o) =>
    Object.assign(o.votes[2], { y: 49, n: 48, p: 2, nv: 0 }),
  "missing completed House hearing": (o) =>
    (o.history = o.history.filter((x) => !x.t.startsWith("Hearing before"))),
};
for (const [name, mutate] of Object.entries(corruptLoss))
  test("reject formerly credited defeat: " + name, () => {
    const r = veto();
    mutate(r.milestones.outcome);
    assert.equal(original.judge(r), loss);
    assert.ok(["coverage-gap", "integrity-failure"].includes(gate.judge(r)));
  });
test("one short sustains veto, exact threshold contradicts defeat", () => {
  const r = veto(),
    v = r.milestones.outcome.votes.find(
      (x) => x.kind === "override" && x.ch === "SH",
    );
  assert.equal(gate.judge(r), loss);
  const o = r.milestones.outcome;
  const sync = () => {
    o.history.at(-1).t = o.reason = o.reason.replace(
      /House, Yeas \d+, Nays \d+/,
      "House, Yeas " + v.y + ", Nays " + v.n,
    );
  };
  v.y += 8;
  v.n -= 8;
  assert.equal(gate.judge(r), "integrity-failure");
  sync();
  assert.equal(gate.judge(r), loss);
  v.y++;
  v.n--;
  sync();
  assert.equal(gate.judge(r), "integrity-failure");
});
test("coverage gaps, contradictions, browser failures and political losses are different", () => {
  const r = veto();
  assert.equal(gate.judge(r), loss);
  delete r.final;
  assert.equal(gate.judge(r), "coverage-gap");
  r.errors.push("page error");
  assert.equal(gate.judge(r), "interaction-failure");
  const x = veto();
  x.quarters[1].q++;
  assert.equal(gate.judge(x), "integrity-failure");
  assert.equal(gate.judge(null), "coverage-gap");
});
test("new holdout is fixed, unique and cannot supply the release matrix", () => {
  const cases = matrix();
  assert.equal(cases.length, 12);
  for (const state of ["CA", "OH"])
    assert.deepEqual(
      cases.filter((x) => x.state === state).map((x) => x.seed),
      [101, 102, 103, 104, 105, 106],
    );
  const blank = cases.map((scenario) => ({ scenario }));
  assert.throws(() => score(blank.slice(1)));
  assert.throws(() => score([...blank.slice(1), blank[1]]));
  assert.equal(score(blank).diagnosticPassed, false);
  assert.equal(gate.accept(blank), false);
});
