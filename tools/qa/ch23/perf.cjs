"use strict";
const fs = require("node:fs"), crypto = require("node:crypto"), path = require("node:path");
const out = process.argv[2];
if (!out) throw Error("usage: node perf.cjs OUT");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const rules = require("./rules.cjs"), ch14 = require("../ch14/rules.cjs"), vectors = require("./vectors.cjs");
const pairs = [];
for (let i = 0; i < 120000; i++) pairs.push([.001 + (i * 0.0007) % 3, ((i * 13) % 80 + 1) / 20]);
const roster = vectors.roster;
function bench(fn, arg, reps) {
  const t0 = performance.now(), v = fn(arg);
  return { ms: performance.now() - t0, v };
}
function powerRun(fn) {
  let acc = 0;
  for (const [x, y] of pairs) acc += fn(x, y);
  return acc;
}
function selectRun() {
  const choices = rules.choice("portable", 91733);
  let acc = 0;
  const chr = x => x.id.charCodeAt(1) || 1;
  for (let i = 0; i < 5000; i++) {
    const q = i % 64;
    const a = choices.press(roster, q, "int:" + q);
    const b = choices.shift(vectors.agencies, q, "S", i % 12, "edu", "stf:" + q + ":" + (i % 12));
    acc += chr(a) + b.length;
  }
  return acc;
}
function scheduleRun() {
  const chr = x => x.id.charCodeAt(1) || 1;
  let state = 91733;
  const rnd = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  let acc = 0;
  for (let i = 0; i < 5000; i++) {
    const q = i % 64;
    const a = ch14.schedule(roster, (x, y) => y.skep * rnd() - x.skep * rnd())[0];
    const b = ch14.schedule(vectors.agencies, () => rnd() - .5).slice(0, 2);
    acc += chr(a) + b.length;
  }
  return acc;
}
const arms = { power_ch23: () => powerRun(rules.power), power_ch14: () => powerRun(ch14.power), power_host: () => powerRun(Math.pow), select_ch23: selectRun, select_ch14_schedule: scheduleRun };
const timings = Object.fromEntries(Object.keys(arms).map(k => [k, []]));
const values = {};
for (let r = 0; r < 5; r++) {
  for (const k of Object.keys(arms)) {
    const t0 = performance.now(), v = arms[k]();
    timings[k].push(+(performance.now() - t0).toFixed(3));
    if (r === 0) values[k] = v;
  }
}
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const summary = { arms: {}, checksums: {}, pairs: pairs.length, selectionEvents: 5000, repeats: 5 };
for (const k of Object.keys(arms)) { summary.arms[k] = { samples: timings[k], median: med(timings[k]), min: Math.min(...timings[k]), max: Math.max(...timings[k]) }; summary.checksums[k] = values[k]; }
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ runtime: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch }, summary }, null, 1) + "\n");
console.log("perf", process.version, Object.fromEntries(Object.entries(summary.arms).map(([k, v]) => [k, v.median])));
