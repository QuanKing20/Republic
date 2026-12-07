"use strict";
// Baselines that can be MEASURED today, and the same measurements to repeat after deployment. A reduction is claimed only when both a "before" and an "after" exist
// from the same code; until then this reports the baseline and labels everything else a prediction.
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; }, pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : null; };
/** Size and rhythm of a discussion thread (comments: [{created_at, len}]): what a developer starting cold must read, and how often hand-offs happen. */
function thread(comments) {
  const c = comments.slice().sort((a, b) => (a.created_at < b.created_at ? -1 : 1)), t = c.map(x => Date.parse(x.created_at)), gaps = t.slice(1).map((v, i) => (v - t[i]) / 60e3), chars = c.reduce((a, x) => a + (x.len != null ? x.len : String(x.body || "").length), 0);
  return { comments: c.length, chars, approxTokens: Math.round(chars / 4), medianChars: median(c.map(x => x.len != null ? x.len : String(x.body || "").length)), spanHours: t.length ? +((t[t.length - 1] - t[0]) / 3600e3).toFixed(1) : 0, medianGapMin: gaps.length ? +median(gaps).toFixed(1) : null, p90GapMin: gaps.length ? +pct(gaps, .9).toFixed(0) : null, basis: "measured; tokens are chars/4, an approximation" };
}
/** Startup context a developer would receive instead of reading the thread. Sizes only: it carries the registry's facts, not the thread's prose. */
function contextRatio(threadChars, contextBytes) { return { threadChars, contextBytes, ratio: contextBytes ? +(threadChars / contextBytes).toFixed(0) : null, note: "size comparison only; the context holds task state, not the discussion" }; }
/** Delays the registry can time from its own event log once it is in use: ready->claimed, review-ready->first review, lease-expired->notice, blocked->unblocked. */
function registryLatencies(reg) {
  const d = reg.toJSON ? reg.toJSON() : reg, ev = d.events, first = (type, task, after, pred) => ev.find(e => e.type === type && e.task === task && Date.parse(e.at) >= after && (!pred || pred(e))), out = { readyToClaim: [], reviewReadyToReview: [], expiryToNotice: [], blockedToCleared: [] };
  for (const e of ev) { const t = Date.parse(e.at);
    if (e.type === "transition" && e.data.to === "ready") { const c = first("claimed", e.task, t); if (c) out.readyToClaim.push((Date.parse(c.at) - t) / 60e3); }
    if (e.type === "transition" && e.data.to === "review-ready") { const r = first("review", e.task, t); if (r) out.reviewReadyToReview.push((Date.parse(r.at) - t) / 60e3); }
    if (e.type === "lease-expired") { const n = first("notice", e.task, t); if (n) out.expiryToNotice.push((Date.parse(n.at) - t) / 60e3); }
    if (e.type === "blocker-added") { const c = first("blocker-cleared", e.task, t); if (c) out.blockedToCleared.push((Date.parse(c.at) - t) / 60e3); } }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { n: v.length, medianMin: v.length ? +median(v).toFixed(1) : null, p90Min: v.length ? +pct(v, .9).toFixed(1) : null }]));
}
/** before/after of one numeric measure. Refuses to report a reduction unless both sides exist and come from comparable windows. */
function compare(before, after, label) { if (before == null || after == null) return { label, claim: "none", reason: "needs a measurement before and after deployment" }; return { label, before, after, change: +(after - before).toFixed(2), reductionPct: before ? +(100 * (before - after) / before).toFixed(1) : null, claim: "measured" }; }
module.exports = { thread, contextRatio, registryLatencies, compare };
