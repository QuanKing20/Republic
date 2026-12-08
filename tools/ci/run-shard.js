#!/usr/bin/env node
"use strict";
// Runs one logical shard of the regression suite and writes a manifest of exactly which cases ran and what each did (issue: parallel verification with fail-closed assembly).
//   node tools/ci/run-shard.js --shard=K --of=N [--par=P] [--out=FILE] [--files=a.test.js,b.test.js]
// The shard's files come from tools/ci/shard.js (duration-balanced, deterministic). The manifest records the commit, the plan digest (so shards of different plans cannot be
// assembled together), every file and every case with its status and duration. `assemble-shards.js` refuses to accept a suite unless the manifests together are complete and exact.
// Exit code: 0 only when every case of every file of the shard passed; the manifest is written either way.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process"), crypto = require("node:crypto");
const S = require("./shard.js"), ROOT = path.resolve(__dirname, "../..");
const sha = t => crypto.createHash("sha256").update(t).digest("hex");

/** a digest of the whole plan: which file is in which shard, for N shards (shards of different plans must never be mixed) */
function planDigest(plan) { return sha(JSON.stringify(plan.shards.map(s => ({ i: s.index, f: s.files })).sort((a, b) => a.i - b.i))); }
const git = (...a) => { try { return cp.execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim(); } catch (e) { return ""; } };

/** run `files` (names inside tests/) with the Node test runner, at most `par` files at a time (one process per file, as `node --test` does), and return the per-file records.
 *  Each file gets its own runner so (a) every case is attributed to the right file, (b) a file's wall time is real (events of a file arrive in a burst when its process ends, so event times say nothing). */
async function runOne(f, dir) {
  const { run } = require("node:test"), abs = path.join(dir, f), r = { file: f, cases: [], crashed: false, wallMs: 0, sumMs: 0 }, t0 = Date.now();
  const stream = run({ files: [abs], concurrency: 1 });
  const note = (d, status) => {
    if (d.nesting === 0 && path.resolve(d.name) === abs) { if (status === "fail") r.crashed = true; return; } // the file itself failed to load or exited non-zero
    r.cases.push({ file: f, name: d.name, nesting: d.nesting, type: (d.details && d.details.type) || "test", status: d.skip ? "skipped" : d.todo ? "todo" : status, ms: Math.round((d.details && d.details.duration_ms) || 0) });
  };
  stream.on("test:pass", d => note(d, "pass")); stream.on("test:fail", d => note(d, "fail")); stream.on("error", () => { r.crashed = true; });
  stream.resume(); await new Promise(res => stream.on("close", res).on("end", res));
  r.wallMs = Date.now() - t0; r.sumMs = r.cases.filter(c => c.type !== "suite").reduce((a, c) => a + c.ms, 0); return r;
}
async function runFiles(files, par, dir = path.join(ROOT, "tests")) {
  const out = new Array(files.length); let next = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(par, files.length)) }, async () => { for (;;) { const i = next++; if (i >= files.length) return; out[i] = await runOne(files[i], dir); } }));
  return out;
}
function summarize(files) {
  const all = files.flatMap(f => f.cases).filter(c => c.type !== "suite");
  const n = s => all.filter(c => c.status === s).length;
  return { files: files.length, cases: all.length, pass: n("pass"), fail: n("fail"), skipped: n("skipped"), todo: n("todo"), crashedFiles: files.filter(f => f.crashed).length };
}
async function main() {
  const a = process.argv.slice(2), opt = Object.fromEntries(a.filter(x => x.startsWith("--")).map(x => { const [k, v] = x.slice(2).split("="); return [k, v === undefined ? true : v]; }));
  const of = +opt.of || 1, shard = +opt.shard || 1; if (!(of >= 1 && shard >= 1 && shard <= of)) { console.error("usage: run-shard.js --shard=K --of=N [--par=P] [--out=FILE]"); process.exit(2); }
  const plan = S.plan(of), mine = opt.files ? String(opt.files).split(",") : plan.shards.find(s => s.index === shard).files;
  const par = +opt.par || Math.max(1, Math.min(3, (os.availableParallelism ? os.availableParallelism() : 4) - 1)), started = new Date().toISOString(), t0 = Date.now();
  const files = await runFiles(mine, par, opt.dir ? path.resolve(String(opt.dir)) : undefined), wallMs = Date.now() - t0, tot = summarize(files);
  const manifest = { schema: 2, kind: "shard-manifest", commit: git("rev-parse", "HEAD"), tree: git("rev-parse", "HEAD^{tree}"), dirty: git("status", "--porcelain", "--", "tests", "tools/ci", "src").length > 0, node: process.version, of, shard, par, planDigest: planDigest(plan),
    timesDigest: sha(fs.readFileSync(path.join(__dirname, "test-times.json"), "utf8")), run: { id: process.env.GITHUB_RUN_ID || null, attempt: process.env.GITHUB_RUN_ATTEMPT || null }, started, wallMs, files, totals: tot };
  const out = opt.out || path.join(ROOT, "qa-report", `shard-${shard}-of-${of}.json`); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(manifest));
  console.log(`shard ${shard}/${of}: ${tot.files} files, ${tot.cases} cases, ${tot.pass} pass, ${tot.fail} fail, ${tot.skipped} skipped, ${tot.todo} todo, ${tot.crashedFiles} crashed file(s), ${(wallMs / 1000).toFixed(1)} s -> ${path.relative(ROOT, out)}`);
  process.exit(tot.fail || tot.crashedFiles ? 1 : 0);
}
if (require.main === module) main();
module.exports = { runFiles, summarize, planDigest };
