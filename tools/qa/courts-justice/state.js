"use strict";
// A before/after pair cannot be byte-identical when the after revision records a new field. This projection keeps what
// both revisions have: the quarter, docket, bench, vacancy and justice object without "cf", with history rows cut to
// the nine fields the base revision wrote. A matching projection proves the same seeded game, not the same schema.
function sharedState(s) {
  if (!s || typeof s !== "object") return s;
  const jx = s.jx && typeof s.jx === "object" ? { ...s.jx } : s.jx;
  if (jx && typeof jx === "object") {
    delete jx.cf;
    if (Array.isArray(jx.h)) jx.h = jx.h.map(r => Array.isArray(r) ? r.slice(0, 9) : r);
  }
  return { q: s.q, cs: s.cs, sc: s.sc, vac: s.vac, jx };
}
module.exports = { sharedState };
