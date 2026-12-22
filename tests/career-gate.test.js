"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { judge, accept, scenarios } = require("../tools/qa/gui/career-contract");
function valid(scenario = scenarios[0]) {
  const { state, mode } = scenario;
  const majority = state === "CA" ? "D" : "R";
  const events = (ch, ...names) => names.map((ev) => ({ ev, ch }));
  const history = [
    ...events("SH", "intro", "hearing", "cosp", "amend", "markup", "passage"),
    ...events("SS", "hearing", "markup", "passage"),
    { ev: "law", t: "Signed into law by the Governor." },
  ];
  const meeting = {
    role: "chair",
    bill: 99,
    q: 15,
    mid: 52,
    ch: "SH",
    choice: "ask",
  };
  return {
    scenario,
    layout: mode,
    initial: { state, party: "D", seatWins: 0 },
    partyRole: majority === "D" ? "majority" : "minority",
    errors: [],
    quarters: [{ office: 0, q: 15 }],
    sessions: ["SH", "SS"]
      .map((ch, i) => ({
        ch,
        stage: "committee",
        chair: 52,
        mode,
        q: 15 + i,
        party: "D",
        majority,
      }))
      .concat({ stage: "exec" }),
    meetings: [meeting],
    agreements: [
      {
        ...meeting,
        newCommitment: true,
        deal: {
          id: 1,
          q: 15,
          mid: 52,
          k: "vote",
          by: "them",
          bill: 99,
          st: "open",
        },
      },
    ],
    milestones: {
      citizen: { office: -1, q: 0 },
      filingQuarter: 7,
      filed: { office: -1, campaign: true, q: 7 },
      office: { office: 0, q: 15 },
      seated: true,
      election: { k: "wonseat2030" },
      bill: { id: 99, title: "Education", status: "committee", ch: "SH" },
      outcome: {
        id: 99,
        title: "Education",
        player: true,
        cosponsors: [52],
        amendments: 1,
        q: 24,
        history,
        status: "law",
        pass: { SH: 1, SS: 1 },
        votes: ["SH", "SS"].map((ch) => ({
          ch,
          kind: "passage",
          y: 40,
          n: 12,
        })),
      },
    },
    final: { bills: [{ id: 99, title: "Education", status: "law" }] },
  };
}
test("all six distinct runs are mandatory", () => {
  const rows = scenarios.map(valid);
  assert(accept(rows));
  assert(!accept(rows.slice(0, 5)));
  assert(!accept([...rows.slice(0, 5), rows[0]]));
});
const controls = {
  "office start": (r) => (r.milestones.citizen.office = 0),
  "no candidacy": (r) => delete r.milestones.filed,
  "no election result": (r) => delete r.milestones.election,
  "not seated": (r) => (r.milestones.seated = false),
  "no earned office": (r) => delete r.milestones.office,
  "no player filing": (r) => delete r.milestones.bill,
  "wrong sponsor": (r) => (r.milestones.outcome.player = false),
  "fallback instead of requested layout": (r) => (r.sessions[0].mode = 2),
  "meeting alone": (r) => (r.agreements = []),
  "unrelated deal": (r) => (r.agreements[0].deal.bill = 17),
  "old commitment": (r) => (r.agreements[0].newCommitment = false),
  "another member": (r) => (r.agreements[0].deal.mid = 33),
  "no response": (r) => (r.meetings = []),
  "hearing skipped": (r) => r.milestones.outcome.history.splice(1, 1),
  "no Senate vote": (r) => r.milestones.outcome.votes.pop(),
  "failed House vote": (r) => (r.milestones.outcome.votes[0].y = 3),
  "lost passage": (r) => delete r.milestones.outcome.pass.SS,
  "missing chair meeting": (r) => (r.meetings[0].role = "swing"),
  "no co-sponsor": (r) => (r.milestones.outcome.cosponsors = []),
  "no amendment": (r) => (r.milestones.outcome.amendments = 0),
  "no executive referral": (r) => r.sessions.pop(),
  "lost signature": (r) => r.milestones.outcome.history.pop(),
  "override is not signature": (r) =>
    (r.milestones.outcome.history.at(-1).t =
      "Signed into law by the Governor (veto overridden)."),
  "unfinished calendar": (r) => (r.milestones.outcome.status = "calendar"),
  "law missing from final state": (r) => (r.final.bills = []),
};
for (const [name, change] of Object.entries(controls))
  test("reject " + name, () => {
    const rows = scenarios.map(valid);
    change(rows[0]);
    rows[0].status = "legislative-slice-reached";
    assert.equal(judge(rows[0]), "coverage-gap");
    assert(!accept(rows));
  });
test("procedural defeat, automation error and missing coverage are distinct and all fail", () => {
  const rows = scenarios.map(valid),
    r = rows[0],
    o = r.milestones.outcome;
  o.status = "dead";
  o.reason = "Veto sustained";
  o.history.pop();
  o.history.push({ ev: "veto" }, { ev: "dead" });
  r.final.bills[0].status = "dead";
  assert.equal(judge(r), "political-defeat");
  assert(!accept(rows));
  r.errors.push("browser exception");
  assert.equal(judge(r), "interaction-failure");
  assert(!accept(rows));
});
