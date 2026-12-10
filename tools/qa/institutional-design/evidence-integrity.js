"use strict";
// Independent benchmark integrity checker. Group identifiers must be assigned by the independent reviewer before evaluation. A valid manifest is not evidence authentication or release approval.
function reviewEvidence(expectedRevision, samples) {
  if (!/^[a-f0-9]{40}$/.test(expectedRevision || "") || !Array.isArray(samples)) throw new TypeError("Exact revision and sample array required");
  const errors = [], seen = new Set(), partitions = new Map(), imageGroups = new Map(), held = new Map();
  for (const s of samples) {
    if (!s || typeof s.id !== "string" || !s.id.trim() || typeof s.group !== "string" || !s.group.trim() ||
        !["development","holdout"].includes(s.partition) || !/^[a-f0-9]{64}$/.test(s.imageHash || "")) {
      errors.push("malformed sample"); continue;
    }
    if (s.revision !== expectedRevision) errors.push("revision mismatch: " + s.id);
    if (seen.has(s.id)) errors.push("duplicate id: " + s.id);
    seen.add(s.id);
    if (imageGroups.has(s.imageHash) && imageGroups.get(s.imageHash) !== s.group) errors.push("same image assigned to distinct groups: " + s.id);
    imageGroups.set(s.imageHash, s.group);
    for (const key of ["group:" + s.group, "image:" + s.imageHash]) {
      if (partitions.has(key) && partitions.get(key) !== s.partition) errors.push("partition leakage: " + key);
      partitions.set(key, s.partition);
    }
    if (s.partition === "holdout") {
      if (!["correct","incorrect","abstain"].includes(s.result)) { errors.push("missing outcome: " + s.id); continue; }
      const g = held.get(s.group) || {correct:0,incorrect:0,abstain:0};
      g[s.result]++; held.set(s.group,g);
    }
  }
  const groups = {correct:0,incorrect:0,abstain:0};
  for (const g of held.values()) groups[g.incorrect ? "incorrect" : g.abstain ? "abstain" : "correct"]++;
  const n = held.size;
  return {status:errors.length?"invalid":n?"measured":"unmeasured",errors,groups,holdoutGroups:n,
    zeroFailureUpper95:!errors.length && n && groups.correct===n ? 1-Math.pow(.05,1/n):null};
}
module.exports = { reviewEvidence };
