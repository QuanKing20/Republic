"use strict";
// These are fixed coverage contracts, not a seed search. A lost election or veto
// can be correct political behaviour and still leave the release gate unmet.
const scenarios = ["CA", "OH"].flatMap((state) =>
  [0, 1, 2].map((mode) => ({ state, seed: state === "CA" ? 12 : 8, mode })),
);
function judge(r) {
  if (r.failure || r.errors?.length) return "interaction-failure";
  const m = r.milestones || {},
    b = m.bill,
    o = m.outcome,
    mode = r.scenario?.mode;
  const gap = "coverage-gap";
  if (
    !Array.isArray(r.errors) ||
    ![0, 1, 2].includes(mode) ||
    r.layout !== mode ||
    r.initial?.state !== r.scenario.state ||
    r.initial?.seatWins !== 0 ||
    r.initial.party !== "D" ||
    m.citizen?.office !== -1 ||
    !Number.isInteger(m.filingQuarter) ||
    !m.filed?.campaign ||
    m.filed.office !== -1 ||
    !(m.citizen.q <= m.filingQuarter && m.filingQuarter <= m.filed.q)
  )
    return gap;
  if (
    !m.office &&
    r.final?.office === -1 &&
    r.quarters?.some((q) => q.q > m.filed.q && !q.campaign)
  )
    return "political-defeat";
  if (
    m.office?.office !== 0 ||
    !m.seated ||
    !/^wonseat[0-9]+$/.test(m.election?.k) ||
    !r.quarters?.some((x) => x.q === m.office.q && x.office === 0) ||
    !(m.filed.q < m.office.q) ||
    !Number.isInteger(b?.id) ||
    b.ch !== "SH" ||
    !b.title ||
    b.status !== "committee" ||
    !o?.player ||
    o.id !== b.id ||
    o.title !== b.title ||
    !(o.q > m.office.q) ||
    !Array.isArray(o.history)
  )
    return gap;
  const events = o.history;
  const at = (event, ch) =>
    events.findIndex((e) => e.ev === event && e.ch === ch);
  if (
    at("intro", "SH") !== 0 ||
    !r.sessions?.some(
      (s) =>
        s.mode === mode &&
        s.ch === "SH" &&
        s.party === r.initial.party &&
        (s.majority === s.party ? "majority" : "minority") === r.partyRole,
    ) ||
    r.sessions.some(
      (s) => ["committee", "calendar"].includes(s.stage) && s.mode !== mode,
    )
  )
    return gap;
  if (o.status === "dead" && o.reason && events.at(-1)?.ev === "dead")
    return "political-defeat";
  // A meeting, an existing promise, or a deal on another measure is not a negotiation win.
  if (
    !r.agreements?.some((a) => {
      const d = a.deal;
      return (
        d?.k === "vote" &&
        d.st === "open" &&
        d.by === "them" &&
        d.id > 0 &&
        a.newCommitment === true &&
        a.mid === d.mid &&
        a.mid > 0 &&
        a.bill === b.id &&
        d.bill === b.id &&
        a.q === d.q &&
        a.q >= m.office.q &&
        a.q < o.q &&
        r.meetings?.some(
          (x) =>
            x.mid === a.mid &&
            x.bill === a.bill &&
            x.q === a.q &&
            x.choice === a.choice &&
            /^(ask|trade|fix:.+)$/.test(x.choice),
        ) &&
        r.sessions.some((s) => s.ch === a.ch && s.q === a.q && s.mode === mode)
      );
    })
  )
    return gap;
  for (const ch of ["SH", "SS"]) {
    if (
      !r.sessions.some(
        (s) => s.ch === ch && s.mode === mode && s.stage === "committee",
      ) ||
      !(
        at("hearing", ch) > 0 &&
        at("markup", ch) > at("hearing", ch) &&
        at("passage", ch) > at("markup", ch)
      ) ||
      o.pass?.[ch] !== 1 ||
      !o.votes?.some((v) => v.ch === ch && v.kind === "passage" && v.y > v.n)
    )
      return gap;
  }
  // Both scenarios exercise coalition building and a recorded amendment event. In the Ohio case the negotiated
  // chair amendment is later struck by the Governor's condition, so that run shows one vote commitment and a
  // two-step amendment chain, not a surviving policy concession. A vote deal is checked through committee
  // membership and the deal record (b.cmt, mkDeal): b.rc carries chamber totals only, not an individual Yea.
  if (
    !o.cosponsors?.length ||
    at("cosp", "SH") < 0 ||
    !(o.amendments > 0) ||
    !events.some((e) => e.ev === "amend") ||
    !r.sessions.some((s) => s.stage === "exec") ||
    !r.meetings.some(
      (x) =>
        x.role === "chair" &&
        x.bill === b.id &&
        r.sessions.some(
          (s) => s.ch === x.ch && s.q === x.q && s.chair === x.mid,
        ),
    )
  )
    return gap;
  const law = events.at(-1);
  if (
    at("passage", "SH") >= at("hearing", "SS") ||
    o.status !== "law" ||
    law?.ev !== "law" ||
    !/^Signed into law by the Governor\.$/.test(law.t) ||
    events.some((e) => e.ev === "override" || e.ev === "veto") ||
    !r.final?.bills?.some(
      (x) => x.id === b.id && x.status === "law" && x.title === b.title,
    )
  )
    return gap;
  return "legislative-slice-reached";
}
function accept(rows) {
  return (
    rows.length === scenarios.length &&
    scenarios.every(({ state, seed, mode }) =>
      rows.some(
        (r) =>
          r.scenario?.state === state &&
          r.scenario.seed === seed &&
          r.scenario.mode === mode &&
          r.partyRole === (state === "CA" ? "majority" : "minority") &&
          judge(r) === "legislative-slice-reached",
      ),
    )
  );
}
module.exports = { judge, accept, scenarios };
