"use strict";
// Development-only delta debugging. The caller must reset to the same initial state on every run.
// A run returns a stable failure signature string, or null on success. Exceptions propagate.
async function minimize(actions, run, { maxRuns = 100 } = {}) {
  if (!Array.isArray(actions) || typeof run !== "function" || !Number.isInteger(maxRuns) || maxRuns < 4 || maxRuns > 10000) throw new Error("invalid replay inputs");
  const original = structuredClone(actions);
  let runs = 0;
  async function invoke(seq) { runs++; const result = await run(structuredClone(seq)); if (result !== null && (typeof result !== "string" || !result.length)) throw new Error("invalid failure signature"); return result; }
  const signature = await invoke(original);
  if (signature === null) return { status: "not-reproduced", runs };
  if (await invoke(original) !== signature) return { status: "unstable", runs };
  let best = original, granularity = 2, budgetLimited = false;
  outer: while (best.length) {
    const size = Math.ceil(best.length / granularity);
    let reduced = false;
    for (let i = 0; i < best.length; i += size) {
      if (runs >= maxRuns - 2) { budgetLimited = true; break outer; }
      const candidate = best.slice(0,i).concat(best.slice(i+size));
      if (await invoke(candidate) === signature) { best = candidate; granularity = Math.max(2, granularity-1); reduced = true; break; }
    }
    if (!reduced) { if (granularity >= best.length) break; granularity = Math.min(best.length, granularity*2); }
  }
  if (await invoke(best) !== signature || await invoke(best) !== signature) return { status: "unstable", runs };
  return { status: "reproduced", signature, actions: best, originalLength: original.length, runs, budgetLimited, minimality: budgetLimited ? "not-checked" : "single-deletion under observed oracle" };
}
module.exports = { minimize };
