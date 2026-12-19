"use strict";
// TECH-QD false/missing cell controls. Pure read-only checks on recorded observations.
function checkObservations(obs, opts = {}) {
  const results = [];
  const mismatchFalseReg = (obs || []).filter(o => o.mismatch && o.registered);
  results.push({ control: "false_registered_mismatch", expected: "none", found: mismatchFalseReg.length, pass: mismatchFalseReg.length === 0, detail: "A filing mismatch (G.run differs from active campaign) must not be counted as genuine candidate registration." });
  const execKinds = /^act\|inbox:(sign|exec):/;
  const fakeExec = (obs || []).filter(o => (o.cells || []).some(c => execKinds.test(c)) && !/Governor|President/.test(o.office || ""));
  results.push({ control: "false_executive_authority_in_legislature", expected: "none", found: fakeExec.length, pass: fakeExec.length === 0, detail: "Executive desk/sign/authority cells must not appear while office is legislative." });
  const unreached = ["President", "U.S. Senator", "Governor"];
  const observedOffices = [...new Set((obs || []).map(o => o.office).filter(Boolean))];
  const unexpectedUnreached = unreached.filter(x => observedOffices.some(o => o === x) && !(opts.expectOffice && opts.expectOffice.includes(x)));
  results.push({ control: "missing_cells_no_fake_office", expected: "unreached offices stay missing", observedOffices, unexpected: unexpectedUnreached, pass: unexpectedUnreached.length === 0 && !(opts.expectNoUnreached && unreached.some(x => observedOffices.includes(x))), detail: "Unreached offices (President, U.S. Senator, Governor) must be reported as missing cells, not fabricated." });
  return results;
}
module.exports = { checkObservations };
