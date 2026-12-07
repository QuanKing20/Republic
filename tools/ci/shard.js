#!/usr/bin/env node
"use strict";
// Duration-balanced test sharding.
//   node tools/ci/shard.js files  --shard=2 --of=4        print the test files of one shard (one per line)
//   node tools/ci/shard.js plan   --of=4                  show every shard, its predicted time, the critical path and the ideal
//   node tools/ci/shard.js verify --of=4                  exit 1 unless every tests/*.test.js is in exactly one shard
//   node tools/ci/shard.js measure [--parallel=3] [--only=a,b] [--of=4]   time every file (or some) alone and update tools/ci/test-times.json
//   node tools/ci/shard.js ingest <log> [...]             update tools/ci/test-times.json from CI shard logs (per-test durations summed per file)
// Why: `node --test --test-shard=i/N` splits by file position, ignores cost, and one file (m14b) alone took 381 s of a 1020 s suite. This tool
// packs files by their recorded duration (longest first onto the least loaded shard), so the slowest shard is as close to total/N as the files allow.
// A file that is not in test-times.json is estimated from its size, and is still run: no test can fall out of a shard (tests/ci-shard.test.js).
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../.."), TESTS = path.join(ROOT, "tests"), TIMES = path.join(__dirname, "test-times.json");
const args = process.argv.slice(2), cmd = args.find(a => !a.startsWith("--")) || "plan";
const opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));

// `node --test` runs files in parallel processes (cores - 1; a 4-core hosted runner runs 3), so a shard takes about max(its biggest file, its work / PAR)
const PAR = +process.env.TEST_PAR || Math.max(1, require("node:os").availableParallelism ? Math.min(3, require("node:os").availableParallelism() - 1) : 3);
const listFiles = (dir = TESTS) => fs.readdirSync(dir).filter(f => /\.test\.js$/.test(f)).sort();
const readTimes = (f = TIMES) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return { _meta: {}, files: {} }; } };

/** estimated seconds for each file: recorded when known, else bytes x median seconds-per-byte of the recorded files (never zero) */
function costs(files, times, dir = TESTS) {
  const known = [], size = f => { try { return fs.statSync(path.join(dir, f)).size; } catch (e) { return 1; } };
  for (const f of files) if (times.files && times.files[f] > 0) known.push(times.files[f] / size(f));
  known.sort((a, b) => a - b); const perByte = known.length ? known[Math.floor(known.length / 2)] : 1e-4, out = {}, est = [];
  for (const f of files) { const t = times.files && times.files[f]; if (t > 0) out[f] = t; else { out[f] = Math.max(1, size(f) * perByte); est.push(f); } }
  return { cost: out, estimated: est };
}
/** longest-processing-time-first packing; ties are broken by name so the plan is identical on every machine */
function pack(files, cost, n, par = PAR) {
  const shards = Array.from({ length: n }, () => ({ files: [], sec: 0, big: 0 })), wall = s => Math.max(s.big, s.sec / par);
  for (const f of [...files].sort((a, b) => cost[b] - cost[a] || (a < b ? -1 : 1))) { shards.sort((a, b) => wall(a) - wall(b) || a.sec - b.sec || a.files.length - b.files.length); const s = shards[0]; s.files.push(f); s.sec += cost[f]; s.big = Math.max(s.big, cost[f]); }
  return shards.map(s => ({ ...s, files: s.files.sort(), wall: wall(s) })).sort((a, b) => b.wall - a.wall).map((s, i) => ({ index: i + 1, ...s }));
}
function plan(n, { dir = TESTS, timesFile = TIMES } = {}) {
  const files = listFiles(dir), times = readTimes(timesFile), { cost, estimated } = costs(files, times, dir), shards = pack(files, cost, n);
  const total = files.reduce((a, f) => a + cost[f], 0), biggest = files.reduce((a, f) => Math.max(a, cost[f]), 0);
  return { files: files.length, shards, total, critical: Math.max(...shards.map(s => s.wall)), ideal: Math.max(total / n / PAR, biggest), biggestFile: files.find(f => cost[f] === biggest), estimated };
}
const fmt = s => s.toFixed(1).padStart(7) + " s";

if (require.main === module) { // importing the planner (run-shard.js, tests) must not run a command
if (cmd === "files") {
  const n = +opt.of || 4, k = +opt.shard; if (!(k >= 1 && k <= n)) { console.error("usage: shard.js files --shard=K --of=N"); process.exit(2); }
  const p = plan(n); const mine = p.shards.find(s => s.index === k); console.log(mine.files.map(f => "tests/" + f).join("\n"));
} else if (cmd === "plan") {
  const n = +opt.of || 4, p = plan(n); console.log(`${p.files} test files, ${p.total.toFixed(0)} s of recorded work, ${n} shards, ${PAR} files at a time per shard`);
  for (const s of p.shards) console.log(`  shard ${s.index}: ~${fmt(s.wall)} wall (${s.sec.toFixed(0)} s of work, largest file ${s.big.toFixed(0)} s)  ${s.files.length} files`);
  console.log(`predicted critical path ${p.critical.toFixed(0)} s (ideal ${p.ideal.toFixed(0)} s; the largest file is ${p.biggestFile}, ${(p.shards.reduce((a, s) => Math.max(a, s.big), 0)).toFixed(0)} s)`); if (p.estimated.length) console.log(`size-estimated (not yet measured): ${p.estimated.join(", ")}`);
} else if (cmd === "verify") {
  const n = +opt.of || 4, p = plan(n), seen = new Map(); let bad = 0;
  for (const s of p.shards) for (const f of s.files) { if (seen.has(f)) { console.error(`${f} is in shard ${seen.get(f)} and ${s.index}`); bad++; } seen.set(f, s.index); }
  for (const f of listFiles()) if (!seen.has(f)) { console.error(`${f} is in no shard`); bad++; }
  const t = readTimes().files || {}; for (const f of Object.keys(t)) if (!seen.has(f)) console.log(`note: times.json lists ${f}, which no longer exists`);
  console.log(bad ? `${bad} problem(s)` : `ok: ${seen.size} files, each in exactly one of ${n} shards`); process.exit(bad ? 1 : 0);
} else if (cmd === "measure") {
  const only = opt.only ? String(opt.only).split(",") : null, files = listFiles().filter(f => !only || only.includes(f)), par = Math.max(1, +opt.parallel || 3), times = readTimes(), out = {}; let i = 0, running = 0;
  times.files = times.files || {};
  const next = () => { if (i >= files.length) { if (!running) finish(); return; } const f = files[i++]; running++; const t0 = Date.now();
    cp.execFile(process.execPath, ["--test", path.join("tests", f)], { cwd: ROOT, maxBuffer: 64 << 20 }, (err, so) => { const s = (Date.now() - t0) / 1000, m = String(so).match(/^# tests (\d+)/m); out[f] = { s, tests: m ? +m[1] : null, ok: !err }; console.log(`${s.toFixed(1).padStart(7)} s  ${String(out[f].tests).padStart(3)} tests  ${err ? "FAIL " : ""}${f}`); running--; next(); }); };
  const finish = () => { for (const [f, v] of Object.entries(out)) if (v.ok) times.files[f] = +v.s.toFixed(1); times._meta = { ...times._meta, measured: new Date().toISOString().slice(0, 10), how: `node tools/ci/shard.js measure --parallel=${par}`, node: process.version, cores: require("node:os").cpus().length };
    fs.writeFileSync(TIMES, JSON.stringify(times, null, 1) + "\n"); console.log(`recorded ${Object.keys(out).length} files in ${path.relative(ROOT, TIMES)}`); process.exit(Object.values(out).some(v => !v.ok) ? 1 : 0); };
  for (let k = 0; k < par; k++) next();
} else if (cmd === "ingest") {
  const logs = args.filter(a => !a.startsWith("--")).slice(1), names = new Map();
  for (const f of listFiles()) for (const m of fs.readFileSync(path.join(TESTS, f), "utf8").matchAll(/\b(?:test|it)\(\s*(["'`])((?:\\.|(?!\1).)*)\1/g)) { const n = m[2].replace(/\\(["'`])/g, "$1"); if (!names.has(n)) names.set(n, f); }
  const per = {}; let tot = 0, un = 0;
  for (const lf of logs) { const L = fs.readFileSync(lf, "utf8").split("\n").map(l => l.replace(/^[0-9T:.Z-]+Z\s/, "")); for (let i = 0; i < L.length; i++) { const m = L[i].match(/^# Subtest: (.*)$/); if (!m) continue; for (let k = i + 1; k < Math.min(i + 8, L.length); k++) { const d = L[k].match(/^  duration_ms: ([\d.]+)/); if (d) { tot++; const f = names.get(m[1]) || (/^diagnostic /.test(m[1]) ? "qa-diag.test.js" : null) /* generated test names: diagnostic <check> fires on: ... */; if (f) per[f] = (per[f] || 0) + +d[1] / 1000; else un++; break; } if (/^# Subtest/.test(L[k])) break; } } }
  const times = readTimes(); times.files = times.files || {}; for (const [f, s] of Object.entries(per)) times.files[f] = +s.toFixed(1); times._meta = { ...times._meta, measured: new Date().toISOString().slice(0, 10), how: "ingest of GitHub Actions shard logs (hosted runner, summed per-test durations)" };
  fs.writeFileSync(TIMES, JSON.stringify(times, null, 1) + "\n"); console.log(`${tot} top-level tests, ${un} not matched to a file, ${Object.keys(per).length} files recorded`);
} else if (cmd === "ingest-manifests") {
  // refit the cost table from shard manifests written by run-shard.js: a file's cost is the wall time it took inside its shard (same meaning as `measure`)
  const dirs = args.filter(a => !a.startsWith("--")).slice(1), per = {}; let n = 0;
  for (const d of dirs) for (const f of fs.readdirSync(d).filter(x => /^shard-\d+-of-\d+\.json$/.test(x))) { const m = JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); if (m.kind !== "shard-manifest" || m.dirty) { console.error("skipped " + f + " (not a clean shard manifest)"); continue; } for (const x of m.files) if (!x.crashed && x.cases.length) { (per[x.file] = per[x.file] || []).push(x.wallMs / 1000); n++; } }
  const times = readTimes(); times.files = times.files || {}; let c = 0; for (const [f, v] of Object.entries(per)) { v.sort((a, b) => a - b); times.files[f] = +v[v.length >> 1].toFixed(1); c++; }
  times._meta = { ...times._meta, measured: new Date().toISOString().slice(0, 10), how: "node tools/ci/shard.js ingest-manifests (median wall time per file from run-shard manifests)", node: process.version, cores: require("node:os").cpus().length };
  fs.writeFileSync(TIMES, JSON.stringify(times, null, 1) + "\n"); console.log(`${n} file timings from ${dirs.length} dir(s); ${c} files recorded`);
} else { console.error("commands: files | plan | verify | measure | ingest | ingest-manifests"); process.exit(2); }
}
module.exports = { plan, pack, costs, listFiles };
