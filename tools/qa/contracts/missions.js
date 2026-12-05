"use strict";
// Scores a local vision playtester's mission report (see missions.json). The score is about verified understanding, never the number of clicks:
//   a step counts only with an expectation written BEFORE acting, an observation written after, and both screenshots; a mission counts as covered only when at least `MIN_STEPS`
//   such steps ran and its status is verified; repeated no-change steps and missions marked stuck/blocked are listed separately, not hidden.
const fs = require("fs"), path = require("path");
const MIN_STEPS = 3, MISSIONS = JSON.parse(fs.readFileSync(path.join(__dirname, "missions.json"), "utf8")).missions;
const STATUS = ["verified", "failed", "blocked", "stuck", "untried"];

function stepOk(s, exists) { return !!(s && s.control && s.expect && s.saw && s.before && s.after && s.before !== s.after && (!exists || (exists(s.before) && exists(s.after)))); }
function score(report, o = {}) {
  const exists = o.exists === undefined ? null : o.exists, by = new Map((report && report.missions || []).map(m => [m.mission, m])), rows = [], problems = [];
  for (const m of MISSIONS) {
    const r = by.get(m.id), steps = (r && r.steps || []), good = steps.filter(s => stepOk(s, exists));
    let status = r && STATUS.includes(r.status) ? r.status : "untried";
    const repeats = steps.filter((s, i) => i && steps[i - 1].control === s.control && steps[i - 1].saw === s.saw).length;
    if (status === "verified" && good.length < MIN_STEPS) { problems.push(`${m.id}: claims verified with only ${good.length} evidenced step(s) (needs ${MIN_STEPS})`); status = "untried"; }
    if (r && steps.length && good.length < steps.length) problems.push(`${m.id}: ${steps.length - good.length} step(s) lack an expectation, an observation or screenshots and score nothing`);
    if (repeats >= 2 && status === "verified") { problems.push(`${m.id}: repeated the same control with the same result ${repeats} times; marked stuck`); status = "stuck"; }
    rows.push({ id: m.id, area: m.area, status, evidencedSteps: good.length, steps: steps.length, repeats, covered_by: m.covered_by.length });
  }
  for (const id of by.keys()) if (!MISSIONS.some(m => m.id === id)) problems.push(`report names unknown mission ${id}`);
  const n = s => rows.filter(r => r.status === s).length;
  return { missions: MISSIONS.length, verified: n("verified"), failed: n("failed"), blocked: n("blocked"), stuck: n("stuck"), untried: n("untried"), rows, problems, findings: (report && report.missions || []).flatMap(m => (m.findings || []).map(f => ({ mission: m.mission, ...f }))) };
}
module.exports = { score, MISSIONS, MIN_STEPS, stepOk };
