"use strict";
// Deterministic selector distribution and host-specific timing probe.
// Usage: node ch13-cost.cjs ROSTER_JSON STATE
const { performance } = require("node:perf_hooks");
const roster = JSON.parse(process.argv[2]), stateArg = Number(process.argv[3]);
if (!Number.isInteger(stateArg)) throw Error("STATE integer required");
const { runtimeInfo } = require("./ch13-lib.cjs");
function experiment() {
  let R = stateArg;
  const rnd = () => {
    let t = R = (R + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const cmp = (a, b) => b[1] * rnd() - a[1] * rnd();
  function insert(scan) {
    const a = roster.slice(); let n = 1;
    if (scan) {
      const desc = cmp(a[1], a[0]) < 0;
      for (n = 2; n < a.length && (cmp(a[n], a[n - 1]) < 0) === desc; n++) { }
      if (desc) a.splice(0, n, ...a.slice(0, n).reverse());
    }
    for (let i = n; i < a.length; i++) {
      const x = a[i]; let lo = 0, hi = i;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cmp(x, a[mid]) < 0) hi = mid; else lo = mid + 1; }
      a.splice(i, 1); a.splice(lo, 0, x);
    }
    return a[0][0];
  }
  const choices = {
    native: () => roster.slice().sort(cmp)[0][0],
    binary: () => insert(true),
    plain: () => insert(false),
    keys: () => { const scores = roster.map(x => x[1] * rnd()); return roster[scores.indexOf(Math.max(...scores))][0]; }
  };
  const names = Object.keys(choices), first = {}, counts = {}, times = {}, samples = 10000;
  for (const name of names) { R = stateArg; first[name] = choices[name](); times[name] = []; }
  for (let round = 0; round <= 8; round++) for (let i = 0; i < names.length; i++) {
    const name = names[(i + round) % names.length], fn = choices[name], tally = {};
    R = stateArg; const start = performance.now();
    for (let n = 0; n < samples; n++) { const id = fn(); tally[id] = (tally[id] || 0) + 1; }
    const us = (performance.now() - start) * 1000 / samples;
    if (round) times[name].push(us);
    counts[name] = tally;
  }
  const summary = {};
  for (const name of names) {
    const sorted = times[name].slice().sort((a, b) => a - b);
    summary[name] = { min: +sorted[0].toFixed(2), median: +sorted[Math.floor(sorted.length / 2)].toFixed(2) };
  }
  return { first, samples, counts, timesUs: summary };
}
const result = experiment();
process.stdout.write(JSON.stringify({ ...runtimeInfo(), ...result }, null, 1) + "\n");
