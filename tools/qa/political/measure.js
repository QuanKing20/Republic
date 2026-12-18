"use strict";
const contract = require("../gui/career-contract");
const plan = require("./plan.json");
const policy = require("./policy");
const assert = require("node:assert/strict");

// Independent oracle for this plan only. Both states use elected membership.
const sizes = { CA: { SH: 80, SS: 40 }, OH: { SH: 99, SS: 33 } };
function needed(state, ch, override = false) {
  const n = sizes[state][ch];
  return override
    ? Math.ceil(n * (state === "OH" ? 3 / 5 : 2 / 3))
    : Math.floor(n / 2) + 1;
}
function examine(r) {
  const { scenario: s, milestones: m, quarters: q, final: f } = r;
  const caps = [];
  const result = (integrity, outcome, reason = "") => ({
    integrity,
    outcome,
    reason,
    caps,
  });
  const gap = (reason) => result("incomplete", "unknown", reason);
  const defect = (reason) => result("contradiction", "unknown", reason);
  if (r.failure || r.errors?.length)
    return result("automation", "unknown", r.failure || r.errors[0]);
  if (!Array.isArray(r.errors) || !f || !q?.length || !m?.citizen)
    return gap("truncated");
  if (
    !Object.hasOwn(sizes, s.state) ||
    !plan.modes.includes(s.mode) ||
    s.mode !== r.layout ||
    r.initial.state !== s.state ||
    r.initial.party !== "D" ||
    r.initial.seatWins !== 0 ||
    m.citizen.office !== -1 ||
    m.citizen.q !== 0
  )
    return defect("start/layout");
  if (
    q.some((x, i) => x.q !== i + 1) ||
    f.q !== q.length ||
    f.office !== q.at(-1).office
  )
    return defect("quarter continuity");
  if (
    !r.plans?.length ||
    r.plans.some((p) => !Number.isInteger(p.q) || p.q < 0 || p.q >= f.q) ||
    new Set(r.plans.map((p) => p.q)).size !== r.plans.length
  )
    return gap("campaign plan evidence");
  for (const p of r.plans) {
    const prior = q.slice(0, p.q);
    const expected = policy.campaign({}, s.group === "cohort" ? prior : []);
    if (s.group === "cohort" && prior.some((x) => x.losses > 0)) {
      if (
        JSON.stringify(p.choices) !==
        JSON.stringify(policy.campaign({ losses: 1 }))
      )
        return defect("campaign strategy");
    } else if (JSON.stringify(p.choices) !== JSON.stringify(expected))
      return defect("campaign strategy");
  }
  if (
    q.length > plan.limits.electionQuarters + plan.limits.billQuarters ||
    r.plans?.some((p) => p.choices.length > plan.limits.campaignChoices) ||
    r.sessions?.some((x) => x.swingLimit > plan.limits.swingContacts)
  )
    return defect("budget");
  if (
    !m.filed?.campaign ||
    !Number.isInteger(m.filingQuarter) ||
    m.filingQuarter !== m.filed.q ||
    m.filed.office !== -1 ||
    !r.actions.includes("file candidacy")
  )
    return gap("filing");
  caps.push("filing");
  if (!m.office) {
    if (q.some((x) => x.office !== -1) || m.bill || m.election || m.seated)
      return defect("missing office");
    if (q.length !== plan.limits.electionQuarters || f.campaign)
      return gap("unresolved election");
    const loss = q.some(
      (x, i) =>
        i >= m.filingQuarter &&
        !x.campaign &&
        (q[i - 1]?.campaign || i === m.filingQuarter) &&
        (x.primaryLoss || x.losses > (q[i - 1]?.losses || 0)),
    );
    return loss
      ? result("consistent", "election-loss")
      : gap("no recorded defeat");
  }
  if (
    !m.seated ||
    !/^wonseat\d+$/.test(m.election?.k) ||
    m.office.office !== 0 ||
    q[m.office.q - 1]?.office !== 0 ||
    m.office.q <= m.filed.q ||
    m.office.q > plan.limits.electionQuarters ||
    f.q - m.office.q > plan.limits.billQuarters
  )
    return defect("election or seating");
  caps.push("seating");
  const b = m.bill,
    o = m.outcome;
  if (!b || !o || !Array.isArray(o.history) || !o.history.length)
    return gap("bill evidence");
  const last = o.history.at(-1);
  const at = (ev, ch) =>
    o.history.findIndex((x) => x.ev === ev && (!ch || x.ch === ch));
  if (
    !Number.isInteger(b.id) ||
    b.ch !== "SH" ||
    b.status !== "committee" ||
    !b.title ||
    !o.player ||
    o.id !== b.id ||
    o.title !== b.title ||
    o.q !== f.q ||
    at("intro", "SH") !== 0 ||
    !f.bills.some(
      (x) => x.id === b.id && x.title === b.title && x.status === o.status,
    ) ||
    !r.actions.includes("file custom legislation")
  )
    return defect("bill identity");
  if (
    !r.sessions.some(
      (x) =>
        x.ch === "SH" &&
        x.party === r.initial.party &&
        (x.majority === x.party ? "majority" : "minority") === r.partyRole,
    ) ||
    r.sessions.some(
      (x) => ["committee", "calendar"].includes(x.stage) && x.mode !== s.mode,
    )
  )
    return defect("role or chamber layout");
  caps.push("introduction");
  if (
    r.meetings.some(
      (x) =>
        x.role === "chair" &&
        x.bill === b.id &&
        r.sessions.some(
          (y) => y.ch === x.ch && y.q === x.q && y.chair === x.mid,
        ),
    )
  )
    caps.push("chair");
  if (
    r.agreements.some((a) => {
      const d = a.deal;
      return (
        a.newCommitment === true &&
        d?.k === "vote" &&
        d.id > 0 &&
        d.by === "them" &&
        d.st === "open" &&
        d.bill === b.id &&
        a.bill === b.id &&
        a.mid === d.mid &&
        a.mid > 0 &&
        a.q === d.q &&
        a.q >= m.office.q &&
        a.q < o.q &&
        /^(ask|trade|fix:.+)$/.test(a.choice) &&
        r.meetings.some(
          (x) =>
            x.mid === a.mid &&
            x.bill === b.id &&
            x.q === a.q &&
            x.choice === a.choice,
        ) &&
        r.sessions.some(
          (x) => x.ch === a.ch && x.q === a.q && x.mode === s.mode,
        )
      );
    })
  )
    caps.push("agreement");
  if (o.cosponsors.length && at("cosp", "SH") >= 0) caps.push("coalition");
  if (o.amendments > 0 && at("amend") >= 0) caps.push("amendment");
  if (
    o.votes.some(
      (v) =>
        ![v.y, v.n, v.p, v.nv].every((n) => Number.isInteger(n) && n >= 0) ||
        v.y + v.n + v.p + v.nv !== sizes[s.state][v.ch],
    )
  )
    return defect("roll call total");
  if (
    o.history.some(
      (e) =>
        ["passage", "conference vote", "hearing", "markup"].includes(e.ev) &&
        !["SH", "SS"].includes(e.ch),
    )
  )
    return defect("unknown chamber");
  if (
    o.history.filter((e) => ["dead", "law"].includes(e.ev)).length > 1 ||
    o.history.filter((e) => e.ev === "veto").length > 1
  )
    return defect("duplicate terminal event");
  // A majority calculation must refer to the recorded decision on the same quarter.
  const matches = (event, v) =>
    event?.q === v.q &&
    new RegExp("Yeas " + v.y + ", Nays " + v.n + "(?![0-9])").test(event.t);
  const roll = (ch, kind) =>
    o.votes.filter((v) => v.kind === kind && v.ch === ch);
  for (const ch of ["SH", "SS"]) {
    const votes = roll(ch, "passage"),
      passed = at("passage", ch) >= 0;
    if (
      passed !== (o.pass?.[ch] === 1) ||
      votes.length > 1 ||
      o.history.filter((e) => e.ev === "passage" && e.ch === ch).length > 1 ||
      passed !== (votes.length === 1 && votes[0].y >= needed(s.state, ch))
    )
      return defect(ch + " passage");
    if (
      votes.length &&
      !matches(passed ? o.history[at("passage", ch)] : last, votes[0])
    )
      return defect(ch + " roll call disagrees with history");
    if (
      passed ||
      votes.length ||
      (last.ch === ch && /^Failed on the /.test(o.reason))
    ) {
      const markup = o.history.findIndex(
        (e) => e.ch === ch && e.ev === "markup" && /to report/.test(e.t),
      );
      const hearing = o.history.findIndex(
        (e) =>
          e.ch === ch &&
          e.ev === "hearing" &&
          (/^Hearing before the .+ Committee/.test(e.t) ||
            (ch === "SS" &&
              e.t === "Hearing waived: the State House already passed it.")),
      );
      if (
        hearing < 0 ||
        markup <= hearing ||
        markup >= (passed ? at("passage", ch) : at("dead", ch)) ||
        !r.sessions.some(
          (x) => x.ch === ch && x.stage === "committee" && x.mode === s.mode,
        )
      )
        return gap(ch + " committee path");
      if (
        ch === "SS" &&
        (at("transfer", "SS") <= at("passage", "SH") ||
          hearing <= at("transfer", "SS"))
      )
        return defect("transfer");
      if (
        ch === "SS" &&
        (!caps.includes("SH") ||
          (passed && at("passage", "SH") >= at("passage", "SS")))
      )
        return defect("chamber order");
      if (passed) caps.push(ch);
    }
  }
  const both = caps.includes("SS");
  if (
    !caps.includes("SH") &&
    (o.history.some((e) => e.ch === "SS") ||
      r.sessions.some((x) => x.ch === "SS"))
  )
    return defect("Senate without House passage");
  if (
    !both &&
    (at("conference") >= 0 || r.sessions.some((x) => x.stage === "exec"))
  )
    return defect("advanced without both chambers");
  if (at("conference") >= 0 && at("conference") <= at("passage", "SS"))
    return defect("early conference");
  if (at("override") >= 0 && at("veto") < 0)
    return defect("override event without veto");
  if (o.votes.some((v) => v.kind === "override") && at("veto") < 0)
    return defect("override without veto");
  if (
    o.votes.some((v) => v.kind === "conference report") &&
    at("conference") < 0
  )
    return defect("conference record");
  if (
    at("veto") >= 0 &&
    at("conference") >= 0 &&
    ["SH", "SS"].some((ch) => at("conference vote", ch) >= at("veto"))
  )
    return defect("conference after veto");
  if (at("conference") >= 0 && (at("veto") >= 0 || o.status === "law")) {
    for (const ch of ["SH", "SS"]) {
      const v = roll(ch, "conference report");
      if (
        v.length !== 1 ||
        v[0].y < needed(s.state, ch) ||
        !matches(o.history[at("conference vote", ch)], v[0]) ||
        at("conference vote", ch) <= at("conference")
      )
        return defect("conference");
    }
  }
  if (o.status === "law") {
    if (!both || last.ev !== "law" || at("dead") >= 0) return defect("law");
    if (
      at("veto") < 0 &&
      last.t === "Signed into law by the Governor." &&
      r.sessions.some((x) => x.stage === "exec")
    )
      caps.push("signature");
    else return gap("other enactment route");
    return result("consistent", "signed");
  }
  if (o.status !== "dead") return gap("unresolved bill");
  if (!o.reason || last.ev !== "dead" || last.t !== o.reason || at("law") >= 0)
    return defect("terminal record");
  if (at("veto") >= 0 || /^Veto sustained/.test(o.reason)) {
    if (
      !both ||
      at("veto") <= at("passage", "SS") ||
      !/^Veto sustained/.test(o.reason) ||
      !r.sessions.some((x) => x.stage === "exec") ||
      at("override") >= 0
    )
      return defect("veto sequence");
    let failed = false;
    for (const ch of ["SH", "SS"]) {
      const v = roll(ch, "override");
      if (v.length !== 1) return gap("override vote");
      const chamber = ch === "SH" ? "State House" : "State Senate";
      if (
        last.q !== v[0].q ||
        !last.t.includes(
          chamber + ", Yeas " + v[0].y + ", Nays " + v[0].n + ";",
        )
      )
        return defect("override tally disagrees with history");
      if (v[0].y < needed(s.state, ch, true)) failed = true;
    }
    return failed
      ? result("consistent", "veto")
      : defect("both overrides passed");
  }
  if (
    /^Failed on the /.test(o.reason) &&
    roll(last.ch, "passage").length === 1 &&
    !caps.includes(last.ch)
  )
    return result("consistent", "floor-loss");
  // Secondary explanations require independent observations. Retain manual review
  // for these categories even when the terminal evidence is consistent.
  if (o.reason === "The bill lost its sponsor when you left that chamber.") {
    const prior = q.at(-2);
    if (
      prior?.office !== 0 ||
      f.office !== -1 ||
      !(f.losses > prior.losses) ||
      q.at(-1).losses !== f.losses
    )
      return gap("unverified exit from office");
    return result("consistent", "seat-loss");
  }
  if (/^Stalled in the .* Committee/.test(o.reason)) {
    const attempts = r.sessions.filter(
      (x) => x.stage === "committee" && x.ch === last.ch,
    );
    const refused = o.history.filter(
      (e) =>
        e.ch === last.ch &&
        e.ev === "markup" &&
        e.t.includes("refused to hold a markup"),
    );
    if (
      last.ch === "SS" &&
      caps.includes("SH") &&
      !caps.includes("SS") &&
      attempts.length === 9 &&
      attempts.every((x, i) => x.q === f.q - 9 + i && x.refusals === 0) &&
      o.history.some(
        (e) =>
          e.ch === "SS" &&
          e.ev === "hearing" &&
          e.t.startsWith("Hearing waived"),
      ) &&
      refused.length === 8 &&
      new Set(refused.map((e) => e.q)).size === 8
    )
      return result("consistent", "markup-refusal");
    if (
      attempts.length !== 9 ||
      attempts.some((x, i) => x.q !== f.q - 9 + i || x.refusals !== i) ||
      !o.history.some(
        (e) =>
          e.ch === last.ch &&
          e.ev === "hearing" &&
          e.t.includes("declined to schedule"),
      )
    )
      return gap("unverified committee stall");
    return result("consistent", "chair-refusal");
  }
  const committee = /Committee (?:voted|tied) (\d+)–(\d+)/.exec(o.reason);
  if (committee && Number(committee[1]) > Number(committee[2]))
    return defect("committee tally");
  if (
    committee &&
    !caps.includes(last.ch) &&
    r.sessions.some((x) => x.ch === last.ch && x.stage === "committee")
  )
    return result("consistent", "committee-loss");
  return gap(o.reason);
}
function measure(row) {
  try {
    return examine(row);
  } catch {
    return {
      integrity: "incomplete",
      outcome: "unknown",
      reason: "missing evidence",
      caps: [],
    };
  }
}
module.exports = { measure, needed };

function aggregate(data) {
  const { accept } = require("../gui/career-gate");
  assert.deepEqual(data.worlds, plan.worlds);
  assert.match(data.revision, /^[0-9a-f]{40}$/);
  const expected = policy.matrix();
  assert.equal(data.rows.length, expected.length * 2, "matrix size");
  const result = {
    revision: data.revision,
    browser: data.browser,
    ms: data.ms,
    worlds: {},
    review: [],
  };
  for (const world of Object.keys(plan.worlds)) {
    const rows = expected.map((s) => {
      const matches = data.rows.filter(
        (x) =>
          x.world === world &&
          x.row.scenario.state === s.state &&
          x.row.scenario.seed === s.seed &&
          x.row.scenario.mode === s.mode,
      );
      assert.equal(
        matches.length,
        1,
        "missing or duplicate " + world + " " + JSON.stringify(s),
      );
      const r = matches[0].row;
      assert.deepEqual(r.scenario, s);
      return r;
    });
    const anchors = rows.filter((x) => x.scenario.group === "anchor");
    const measured = rows.map((r) => {
      const x = measure(r);
      if (x.integrity !== "consistent") x.caps = [];
      let original;
      try {
        original = contract.judge(r);
      } catch {
        original = "invalid evidence";
      }
      return {
        ...r.scenario,
        role: r.partyRole,
        ms: r.ms,
        original,
        retryPlans: r.plans?.filter((p) => p.choices[0] === "fieldBuy(0)")
          .length,
        shortfallPlans: r.sessions?.filter((x) => x.swingLimit === 3).length,
        ...x,
      };
    });
    let strict = false;
    try {
      strict = accept(anchors);
    } catch {
      result.review.push(world + " malformed anchors");
    }
    if (!strict) result.review.push(world + " original gate unmet");
    const counts = {};
    for (const state of plan.cohort.states) {
      const sample = measured.filter(
        (x) => x.group === "cohort" && x.state === state,
      );
      counts[state] = { n: sample.length };
      for (const c of plan.capabilities)
        counts[state][c] = sample.filter((x) => x.caps.includes(c)).length;
      for (const x of sample) {
        const key = "outcome/" + x.outcome;
        counts[state][key] = (counts[state][key] || 0) + 1;
      }
    }
    for (const x of measured) {
      const label = [world, x.state, x.seed, x.mode].join("/");
      if (["seat-loss", "chair-refusal", "markup-refusal"].includes(x.outcome))
        result.review.push(label + " exploratory " + x.outcome);
      if (x.integrity !== "consistent")
        result.review.push(label + " " + x.integrity + " " + x.reason);
      if (
        x.group === "anchor" &&
        (x.original !== "legislative-slice-reached" ||
          plan.capabilities.some((c) => !x.caps.includes(c)))
      )
        result.review.push(label + " incomplete anchor");
      if (x.outcome === "signed" && x.original !== "legislative-slice-reached")
        result.review.push(label + " signed without full capability evidence");
    }
    result.worlds[world] = { strict, counts, measured };
  }
  const { reference, candidate } = result.worlds;
  for (const st of plan.cohort.states)
    for (const c of plan.capabilities) {
      const a = reference.counts[st][c],
        b = candidate.counts[st][c];
      if (!b || b < a)
        result.review.push(st + " cohort " + c + " " + a + " -> " + b);
    }
  candidate.measured.forEach((row, i) => {
    const lost = reference.measured[i].caps.filter(
      (c) => !row.caps.includes(c),
    );
    if (lost.length)
      result.review.push(
        [row.state, row.seed, row.mode].join("/") + " lost " + lost.join(","),
      );
  });
  result.integrityComplete = Object.values(result.worlds).every((w) =>
    w.measured.every((x) => x.integrity === "consistent"),
  );
  result.releaseAuthority = false;
  return result;
}
module.exports.aggregate = aggregate;
if (require.main === module) {
  const report = aggregate(
    JSON.parse(require("node:fs").readFileSync(process.argv[2], "utf8")),
  );
  console.log(JSON.stringify(report, null, 2));
  if (report.review.length || !report.integrityComplete) process.exitCode = 1;
}
