"use strict";
// CH20 diagnostic microbenchmark; alternating order, no production speed claim.
const { hash, candidate, writeJson } = require("./ch20-lib.cjs");
const { rules: { power, choice } } = candidate();
const out = process.argv[2];
if (!out) throw Error("usage: node ch20-perf.cjs OUT");
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rng = mulberry32(0x5147);
const powerInputs = [];
for (let i = 0; i < 120000; i++) {
  const x = Math.max(1e-6, rng() * 10);
  const y = [1.25, .35, .6, 3, 2, 4][i % 6];
  powerInputs.push([x, y]);
}
const pressRoster = [
  { id: "b", skep: .5 }, { id: "a", skep: .5 }, { id: "c", skep: 0 }, { id: "d", skep: .285 },
  { id: "e", skep: .145 }, { id: "f", skep: .005 }, { id: "g", skep: .42 }
];
const agencies = ["hlt", "inf", "wel", "hou", "com", "jus"].map(id => ({ id }));
function benchPower(which) {
  const t = performance.now();
  let h = 0;
  if (which === "portable") for (const [x, y] of powerInputs) h = Math.imul(h ^ (power(x, y) * 1e9 | 0), 16777619) >>> 0;
  else for (const [x, y] of powerInputs) h = Math.imul(h ^ (Math.pow(x, y) * 1e9 | 0), 16777619) >>> 0;
  return { ms: +(performance.now() - t).toFixed(2), checksum: h >>> 0 };
}
function benchSelect(which) {
  const t = performance.now();
  const p = choice(which, 91733), r = mulberry32(0x9911);
  const ids = [];
  for (let i = 0; i < 5000; i++) {
    if (i % 2 === 0) ids.push(p.press(pressRoster, i % 64, r).id);
    else ids.push(...p.shift(agencies, i % 64, "S", i % 97, "edu", r).map(x => x.id));
  }
  return { ms: +(performance.now() - t).toFixed(2), checksum: hash(JSON.stringify(ids)).slice(0, 16), ids: ids.length };
}
const runs = { power: { portable: [], host: [] }, select: { portable: [], schedule: [] } };
function doRound(r) {
  if (r % 2 === 0) {
    runs.power.portable.push(benchPower("portable")); runs.power.host.push(benchPower("host"));
    runs.select.portable.push(benchSelect("portable")); runs.select.schedule.push(benchSelect("schedule"));
  } else {
    runs.power.host.push(benchPower("host")); runs.power.portable.push(benchPower("portable"));
    runs.select.schedule.push(benchSelect("schedule")); runs.select.portable.push(benchSelect("portable"));
  }
}
// Warm-up, excluded from results.
benchPower("portable"); benchPower("host"); benchSelect("portable"); benchSelect("schedule");
for (let r = 0; r < 5; r++) doRound(r);
const stat = a => { const ms = a.map(x => x.ms).sort((x, y) => x - y); return { median: ms[Math.floor(ms.length / 2)], min: ms[0], max: ms[ms.length - 1], ms }; };
const summary = { power: { portable: stat(runs.power.portable), host: stat(runs.power.host), checksums: { portable: runs.power.portable[0].checksum, host: runs.power.host[0].checksum } }, select: { portable: stat(runs.select.portable), schedule: stat(runs.select.schedule), hashes: { portable: runs.select.portable[0].checksum, schedule: runs.select.schedule[0].checksum, ids: runs.select.portable[0].ids } } };
writeJson(out, { runtime: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch }, powerCalls: powerInputs.length, selectionEvents: 5000, repeats: 5, order: "alternating", summary, caveat: "Diagnostic microbenchmark only; no production speed claim." });
console.log("perf", process.version, JSON.stringify(summary));
