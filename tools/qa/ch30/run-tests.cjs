"use strict";
// CH30 inherited test runner: runs each preregistered unmodified test file at an exact release checkout and records TAP counts.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const args = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
if (!args.repo || !args.out) { console.error("usage: run-tests.cjs --repo= --out= [--build=v7|v8] [--node22=path] [--workers=3]"); process.exit(2); }
const repo = path.resolve(args.repo), build = args.build || "v8", W = +args.workers || 3;
const common = ["career-progression", "career-gate", "career-coverage", "career-continuity", "career-dual-office", "career-endurance-200", "election-consequence", "record-term", "office-decisions", "e2e-legislation-slice", "governor-approval-integration", "courts-jurisdiction-decisions", "election-integrity", "seat-integrity", "bill-integrity", "sim-lane-fiscal", "govlimits", "govterms", "courts-justice-state", "courts-justice-lifecycle", "justice-baselines", "autosave", "save-gov-integrity", "release-import", "import-confirmation", "nominee-save", "desktop-security-closure", "chamber-v7"];
const extra = build === "v8" ? ["chamber-v8", "natview-hardening", "natview-v8-a11y", "natview-v8-compat", "natview"] : [];
const jobs = common.concat(extra).map(f => ({ file: "tests/" + f + ".test.js", node: process.execPath, label: f })).filter(j => fs.existsSync(path.join(repo, j.file)));
jobs.push({ file: "tests/career-holdout.test.js", node: process.execPath, label: "career-holdout-node26" });
if (args.node22) jobs.push({ file: "tests/career-holdout.test.js", node: args.node22, label: "career-holdout-node22" });
const parse = (out) => {
  const nums = {}; for (const m of out.matchAll(/^# (tests|pass|fail|cancelled|skipped|todo|duration_ms) (\d+)/gm)) nums[m[1]] = +m[2];
  const notOk = [...out.matchAll(/^not ok \d+ - (.+)$/gm)].map(m => m[1].trim());
  return { ...nums, notOk };
};
const results = [], queue = jobs.slice(); let active = 0, done = 0;
const step = () => new Promise(res => {
  const next = () => {
    while (active < W && queue.length) {
      const j = queue.shift(); active++;
      const t0 = Date.now();
      const r = cp.spawnSync(j.node, ["--test", "--test-reporter=tap", j.file], { cwd: repo, encoding: "utf8", timeout: 900000, maxBuffer: 64 * 1024 * 1024 });
      const out = (r.stdout || "") + "\n" + (r.stderr || ""), p = parse(out);
      results.push({ label: j.label, file: j.file, node: cp.execFileSync(j.node, ["--version"], { encoding: "utf8" }).trim(), exit: r.status, ms: Date.now() - t0, tests: p.tests, pass: p.pass, fail: p.fail, skipped: p.skipped, notOk: p.notOk, tail: r.status ? out.slice(-1500) : undefined });
      active--; done++; process.stderr.write(`\r${done}/${jobs.length} ${j.label} exit=${r.status}   `); next();
    }
    if (!active && !queue.length) res();
  };
  next();
});
(async () => {
  await step(); process.stderr.write("\n");
  const head = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: repo, encoding: "utf8" }).trim();
  const summary = { meta: { when: new Date().toISOString(), repo, build, head, node: process.version, node22: args.node22 || null, files: jobs.length }, totals: { tests: results.reduce((a, r) => a + (r.tests || 0), 0), pass: results.reduce((a, r) => a + (r.pass || 0), 0), fail: results.reduce((a, r) => a + (r.fail || 0), 0), failedFiles: results.filter(r => r.exit !== 0).map(r => r.label) }, results };
  fs.writeFileSync(args.out, JSON.stringify(summary, null, 1));
  console.log(JSON.stringify({ totals: summary.totals, failed: results.filter(r => r.exit !== 0).map(r => ({ label: r.label, exit: r.exit, notOk: r.notOk, tail: (r.tail || "").slice(-400) })) }, null, 1));
  process.exitCode = results.some(r => r.exit !== 0) ? 1 : 0;
})();
