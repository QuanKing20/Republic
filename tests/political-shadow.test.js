"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { newGame } = require("./harness");
const { judge, scenarios } = require("../tools/qa/gui/career-contract");
const { measure, needed, aggregate } = require("../tools/qa/political/measure");
const { matrix, campaign, swings } = require("../tools/qa/political/policy");
const plan = require("../tools/qa/political/plan.json");
// Frozen projections from the paired browser run dd72454d. Only quarter fields are reduced.
const veto = () =>
  structuredClone(require("./fixtures/political/OH-8-M0.json"));
const law = () =>
  structuredClone(require("./fixtures/political/CA-12-M0.json"));

test("preserve anchor identities and contiguous cohort by state", () => {
  assert.deepEqual(
    matrix()
      .filter((x) => x.group === "anchor")
      .map(({ state, seed, mode }) => ({ state, seed, mode })),
    scenarios,
  );
  for (const state of ["CA", "OH"])
    assert.deepEqual(
      matrix()
        .filter((x) => x.state === state && x.group === "cohort")
        .map((x) => x.seed),
      [1, 2, 3, 4, 5, 6],
    );
});
test("strategies change priority, never add resources or retry worlds", () => {
  assert.equal(campaign({ losses: 0 })[0], "fund()");
  assert.equal(campaign({}, [{ primaryLoss: true }])[0], "fieldBuy(0)");
  assert.deepEqual(campaign({ losses: 1 }).sort(), campaign({}).sort());
  assert.equal(swings({ y: 40, need: 41 }), 3);
  assert.equal(swings({ y: 41, need: 41 }), 2);
});
for (const state of ["CA", "OH"])
  for (const ch of ["SH", "SS"])
    for (const override of [false, true])
      test(
        [
          state,
          ch,
          override ? "override" : "passage",
          "at and below threshold",
        ].join(" "),
        () => {
          const game = newGame(state, "D", 1);
          const threshold = needed(state, ch, override);
          for (const y of [threshold - 1, threshold]) {
            const value = game.run(
              `(()=>{const {ch,y,override}=__qaData,M=members(ch);
        const r={M,y,n:M.length-y,p:0,nv:0};
        return override?overrides(ch,r):carried(ch,r)})()`,
              { ch, y, override },
            );
            assert.equal(value, y === threshold);
          }
        },
      );
test("a recorded veto is a loss with nine capabilities, never a signature", () => {
  const x = measure(veto());
  assert.equal(x.integrity, "consistent");
  assert.equal(x.outcome, "veto");
  assert.deepEqual(x.caps, plan.capabilities.slice(0, -1));
  assert.equal(judge(veto()), "political-defeat");
  assert.deepEqual(measure(law()).caps, plan.capabilities);
});
const mutations = {
  "missing override": (o) => o.votes.pop(),
  "both overrides actually pass": (o) => {
    const v = o.votes.find((x) => x.kind === "override" && x.ch === "SH");
    v.y += 9;
    v.n -= 9;
  },
  "missing conference vote": (o) => o.votes.splice(2, 1),
  "impossible total": (o) => o.votes[0].y++,
  "missing passage": (o) => o.votes.shift(),
  "wrong bill": (o) => o.id++,
  "missing veto": (o) => o.history.splice(-2, 1),
  "false terminal reason": (o) => (o.reason = "different"),
};
for (const [label, mutate] of Object.entries(mutations))
  test("reject " + label, () => {
    const r = veto();
    mutate(r.milestones.outcome);
    assert.notEqual(measure(r).integrity, "consistent");
  });
test("old defeat shortcut misses dropped votes and impossible override results", () => {
  for (const key of ["missing passage", "both overrides actually pass"]) {
    const r = veto();
    mutations[key](r.milestones.outcome);
    assert.equal(judge(r), "political-defeat");
    assert.equal(measure(r).integrity, "contradiction");
  }
});
test("automation failure, missing final state and broken clock remain distinct", () => {
  const r = law();
  r.errors.push("browser error");
  assert.equal(measure(r).integrity, "automation");
  r.errors = [];
  r.quarters[0].q++;
  assert.equal(measure(r).integrity, "contradiction");
  delete r.final;
  assert.equal(measure(r).integrity, "incomplete");
});
test("missing agreement cannot earn credit even with real signature", () => {
  const r = law();
  r.agreements = [];
  assert.equal(measure(r).outcome, "signed");
  assert.ok(!measure(r).caps.includes("agreement"));
  assert.equal(judge(r), "coverage-gap");
});
test("missing and repeated observations fail closed", () => {
  const data = { revision: "a".repeat(40), worlds: plan.worlds, rows: [] };
  assert.throws(() => aggregate(data), /matrix size/);
  data.rows = Array.from({ length: 36 }, () => ({
    world: "reference",
    row: law(),
  }));
  assert.throws(() => aggregate(data), /duplicate/);
});
test("a scheduling message alone cannot establish a held hearing", () => {
  const r = law();
  r.milestones.outcome.history = r.milestones.outcome.history.filter(
    (e) => !e.t.startsWith("Hearing before"),
  );
  assert.equal(judge(r), "legislative-slice-reached");
  assert.equal(measure(r).integrity, "incomplete");
});
test("a one-vote lead below a majority of elected members cannot certify passage", () => {
  const r = law(),
    v = r.milestones.outcome.votes[0];
  Object.assign(v, { y: 40, n: 39, p: 0, nv: 1 });
  assert.equal(judge(r), "legislative-slice-reached");
  assert.equal(measure(r).integrity, "contradiction");
});
test("no political defeat from campaign disappearance alone", () => {
  const r = law();
  delete r.milestones.office;
  delete r.milestones.bill;
  delete r.milestones.election;
  delete r.milestones.seated;
  delete r.milestones.outcome;
  r.quarters = Array.from({ length: 40 }, (_, i) => ({
    q: i + 1,
    office: -1,
    campaign: i >= 7 && i < 14,
    losses: 0,
  }));
  r.final = r.quarters.at(-1);
  assert.equal(judge(r), "political-defeat");
  assert.equal(measure(r).integrity, "incomplete");
});
test("over-budget actions and missing layout observations fail", () => {
  const r = law();
  r.plans[0].choices.push("outreach()");
  assert.equal(measure(r).integrity, "contradiction");
  const other = veto();
  delete other.sessions[0].mode;
  assert.equal(measure(other).integrity, "contradiction");
});
test("direct game committee scheduling pressure expires after two quarters", () => {
  const g = newGame("OH", "D", 8);
  for (const elapsed of [0, 2, 3]) {
    assert.equal(g.run("pressOK({pq:G.n.q-__qaData})", elapsed), elapsed <= 2);
  }
});
test("a sponsor exit requires an actual change of office and loss count", () => {
  const r = structuredClone(require("./fixtures/political/OH-2-M1.json"));
  assert.equal(measure(r).outcome, "seat-loss");
  r.final.losses = r.quarters.at(-2).losses;
  assert.equal(measure(r).integrity, "incomplete");
});
test("committee expiry requires a full period of observed refusals", () => {
  const r = structuredClone(require("./fixtures/political/OH-4-M0.json"));
  assert.equal(measure(r).outcome, "chair-refusal");
  r.sessions.splice(3, 1);
  assert.equal(measure(r).integrity, "incomplete");
});
test("waived hearing and repeated markup denials are distinct from no hearing", () => {
  const r = structuredClone(
    require("./fixtures/political/reference-OH-5-M1.json"),
  );
  assert.equal(measure(r).outcome, "markup-refusal");
  r.milestones.outcome.history.splice(-2, 1);
  assert.equal(measure(r).integrity, "incomplete");
});
