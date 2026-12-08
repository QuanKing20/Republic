"use strict";
// Reuse the existing career plan and JobStore; never replace or omit a case.
function partition(jobs, spec) {
  const m = /^([1-9]\d*)\/([1-9]\d*)$/.exec(String(spec));
  if (!m || +m[1] > +m[2] || +m[2] > 16) throw Error("Use --career-shard=N/M, 1 <= N <= M <= 16");
  const index = +m[1], total = +m[2];
  if (new Set(jobs.map(j => JSON.stringify(j))).size !== jobs.length) throw Error("Duplicate jobs in distributed plan");
  return jobs.filter((_, i) => i % total === index - 1);
}
// get() already validates the content stamp. Also check the saved spec and payload.
function requireComplete(jobs, store) {
  const missing = jobs.filter(job => {
    const hit = store.get(job);
    return !hit || hit.ok !== true || JSON.stringify(hit.job) !== JSON.stringify(job) || !hit.res || typeof hit.res !== "object" || !Array.isArray(hit.res.findings);
  });
  if (missing.length) throw Error("Missing or invalid distributed results: " + missing.length + "/" + jobs.length + "; first: " + JSON.stringify(missing[0]));
  return jobs.length;
}
// A distributed cache must be from the same exact checkout and Node version.
function stamp(prov, nodeVersion) {
  if (!/^[a-f0-9]{40}$/.test(prov.commit || "")) throw Error("Distributed QA requires a git commit");
  // an empty hash would join to "" and let two different working trees share one stamp (and so one cache)
  for (const k of ["gameHash", "qaHash"]) if (!/^[a-f0-9]{16,}$/.test(String(prov[k] || ""))) throw Error("Distributed QA requires " + k + " in the provenance");
  if (!/^v?\d+\.\d+\.\d+/.test(String(nodeVersion || ""))) throw Error("Distributed QA requires the Node version");
  return [prov.gameHash, prov.qaHash, prov.commit, nodeVersion].join("-");
}
module.exports = { partition, requireComplete, stamp };
