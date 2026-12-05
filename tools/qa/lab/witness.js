"use strict";
// Automated verification of gameplay fixes.
// When Session 1 fixes a backlog item, "the finding did not appear this time" proves little if the run never played the kind of career that
// produced it. A witness records, for each known issue, WHICH kinds of natural career can trigger it and HOW MANY such careers a clean result needs.
// The verdict is therefore one of:
//   STILL PRESENT   the finding appeared (the fix is missing or incomplete)
//   VERIFIED        not seen, and the run gave the defect enough chances (>= min natural careers of the triggering kinds, each >= min quarters)
//   INCONCLUSIVE    not seen, but the run was too small or played the wrong kinds of career: nothing can be concluded, run `qa.js fixes` for more
//   NOT TESTABLE    needs the graphical checks (gui.*) or a human, which this run did not include
// Only VERIFIED items are offered for removal from known-issues.json, and removal is a human/Session-1 decision recorded in the backlog.
const WIT = {
  "BL-022": { kinds: ["statesman", "climber", "comeback", "planner"], min: 8, q: 24, what: "a special election seating the player a second time" },
  "BL-024": { kinds: ["climber", "planner", "statesman", "president"], min: 10, q: 24, what: "a sitting justice elected President while keeping the bench seat" },
  "BL-025": { kinds: ["statesman", "legislator", "climber", "planner"], min: 10, q: 30, what: "open court cases citing laws that no longer exist" },
  "BL-026": { kinds: ["idle", "legislator", "statesman"], min: 8, q: 30, what: "an election prompt that outlives its election" },
  "BL-027": { kinds: ["idle", "governor", "statesman", "legislator"], min: 8, q: 40, what: "NPC governors serving beyond the term rule" },
  "BL-028": { kinds: ["climber", "planner", "statesman", "comeback"], min: 8, q: 24, what: "a changed district after save and load" },
  "BL-029": { kinds: ["legislator", "statesman", "grassroots", "climber"], min: 8, q: 12, what: "the Stories tab changing saved state when drawn" },
  "BL-033": { kinds: ["planner", "legislator", "chaos", "climber"], min: 8, q: 28, what: "the same failed bill refiled again and again (identical live bills by the player)" },
  "BL-042": { kinds: ["legislator", "climber", "statesman", "idle"], min: 10, q: 12, what: "a committee roster that lists someone no longer in the chamber after an election" },
  "BL-043": { kinds: ["legislator", "statesman", "climber", "idle"], min: 8, q: 8, what: "drawing the Legislature tab changing saved state" },
  "BL-030": { kinds: ["legislator", "chaos", "idle", "climber"], min: 12, q: 24, what: "identical NPC bills" },
};
const GUI = /^gui\.|^obs\./;
/** rep: a finished report (needs rep.backlog and rep.exposure = {strategy:{careers,quarters,minQ}}) -> one verdict per known item */
function verdicts(rep, known) {
  const out = [], exp = rep.exposure || {};
  for (const id of [...new Set((known || []).map(k => k.id))].sort()) {
    const entries = (rep.backlog || []).filter(b => b.id === id), hit = entries.reduce((a, b) => a + (b.occurrences || 0), 0), checks = (known || []).filter(k => k.id === id).map(k => k.check);
    if (hit) { out.push({ id, verdict: "STILL PRESENT", detail: `${hit} occurrence(s) in this run` }); continue; }
    if (checks.every(c => GUI.test(c)) && !(rep.mode !== "quick" && rep.coverage && rep.coverage.some(c => /graphical|screens/.test(c)))) { out.push({ id, verdict: "NOT TESTABLE", detail: "needs graphical checks or human review" }); continue; }
    const w = WIT[id]; if (!w) { out.push({ id, verdict: "INCONCLUSIVE", detail: "no witness table entry: add one to tools/qa/lab/witness.js" }); continue; }
    const n = w.kinds.reduce((a, k) => a + (exp[k] ? exp[k].long || 0 : 0), 0); // careers long enough to matter
    if (n >= w.min) out.push({ id, verdict: "VERIFIED", detail: `not seen in ${n} natural careers (${w.kinds.filter(k => exp[k]).map(k => k + " " + (exp[k].long || 0)).join(", ")}) of >= ${w.q} quarters; looked for ${w.what}` });
    else out.push({ id, verdict: "INCONCLUSIVE", detail: `only ${n} suitable careers of the ${w.min} needed (kinds: ${w.kinds.join("/")}, >= ${w.q} quarters); run \`node tools/qa/qa.js fixes\`` });
  }
  return out;
}
/** careers long enough for EACH item are counted separately (an item that needs 30 quarters ignores a 12 quarter career) */
function verdictsFromRuns(rep, known, runs) {
  const per = {}; const out = [];
  for (const v of verdicts({ ...rep, exposure: {} }, known)) {
    const w = WIT[v.id]; if (!w || v.verdict === "STILL PRESENT" || v.verdict === "NOT TESTABLE") { out.push(v); continue; }
    const exp = {}; for (const r of runs) if (w.kinds.includes(r.spec.strategy) && r.metrics.quarters >= w.q - 1) { const x = exp[r.spec.strategy] = exp[r.spec.strategy] || { long: 0 }; x.long++; }
    out.push(verdicts({ ...rep, exposure: exp }, known).find(x => x.id === v.id));
  }
  return out;
}
const table = list => ["| Item | Verdict | Evidence |", "|---|---|---|", ...list.map(v => `| ${v.id} | **${v.verdict}** | ${v.detail} |`)].join("\n");
module.exports = { WIT, verdicts, verdictsFromRuns, table };
