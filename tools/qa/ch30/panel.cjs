"use strict";
// CH30 preregistered natural-career panel: five existing scripted players on six fixed jobs, Q64, reusing tools/career-bench.js one().
const fs = require("fs"), path = require("path"), cp = require("child_process");
const args = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
if (!args.repo || !args.out) { console.error("usage: panel.cjs --repo= --out= [--workers=4]"); process.exit(2); }
const repo = path.resolve(args.repo), W = +args.workers || 4;
const STRATEGIES = ["statesman", "grassroots", "cautious", "chaos", "idle"];
const SEEDS = [["OH", "D", 401], ["TX", "R", 402], ["NE", "D", 403], ["KY", "R", 404], ["VT", "D", 405], ["CA", "D", 406]];
const jobs = [];
for (const strategy of STRATEGIES) for (const [st, pt, sd] of SEEDS) jobs.push({ strategy, st, pt, sd, q: 64, saveAt: true });
const head = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: repo, encoding: "utf8" }).trim();
const out = [], queue = jobs.slice(); let active = 0, done = 0;
const next = () => new Promise(res => {
  const step = () => {
    while (active < W && queue.length) {
      const j = queue.shift(); active++;
      const c = cp.spawn(process.execPath, [path.join(repo, "tools/career-bench.js"), "--job=" + JSON.stringify(j)], { cwd: repo, stdio: ["ignore", "pipe", "pipe"] });
      let buf = "", err = "";
      c.stdout.on("data", d => buf += d); c.stderr.on("data", d => err += d);
      c.on("close", code => {
        active--; done++;
        try { const r = JSON.parse(buf.split("\n").filter(Boolean).pop()); out.push(r); }
        catch (e) { out.push({ job: j, failed: true, code, stdout: buf.slice(0, 400), stderr: err.slice(-400) }); }
        process.stderr.write(`\r${done}/${jobs.length} ${j.strategy}/${j.st}/${j.pt}/${j.sd}   `);
        step();
      });
    }
    if (!active && !queue.length) res();
  };
  step();
});
(async () => {
  await next();
  process.stderr.write("\n");
  const order = new Map(jobs.map((j, i) => [j.strategy + "|" + j.st + "|" + j.pt + "|" + j.sd, i]));
  out.sort((a, b) => order.get(a.job.strategy + "|" + a.job.st + "|" + a.job.pt + "|" + a.job.sd) - order.get(b.job.strategy + "|" + b.job.st + "|" + b.job.pt + "|" + b.job.sd));
  const ok = out.filter(r => r.snaps && r.snaps[64] && !r.failed), by = {};
  for (const str of STRATEGIES) {
    const sub = ok.filter(r => r.job.strategy === str);
    by[str] = {
      n: jobs.filter(j => j.strategy === str).length, completed: sub.length,
      held: sub.filter(r => r.snaps[64].held === 1).length,
      top: sub.map(r => r.snaps[64].topName),
      won: sub.reduce((a, r) => a + r.snaps[64].won, 0), lost: sub.reduce((a, r) => a + r.snaps[64].lost, 0),
      elections: sub.reduce((a, r) => a + r.snaps[64].elections, 0),
      errors: sub.reduce((a, r) => a + (r.errors || []).length, 0), crashed: sub.filter(r => r.crashed).length,
      roundTripOk: sub.filter(r => r.roundTrip && r.roundTrip.ok && r.roundTrip.same).length,
    };
  }
  const trajectories = new Set(ok.map(r => JSON.stringify({ first: r.snaps[64].first, won: r.snaps[64].wonOffices, lost: r.snaps[64].lostOffices })));
  const inv = ok.filter(r => r.snaps[64].held <= 1 && r.snaps[64].cash >= 0 && r.snaps[64].won + r.snaps[64].lost === r.snaps[64].elections && r.snaps[64].age > 0 && r.snaps[64].age < 95 && r.snaps[64].funnel && Object.keys(r.snaps[64].funnel).length);
  const summary = {
    meta: { when: new Date().toISOString(), repo, head, node: process.version, q: 64, jobs: jobs.length, strategies: STRATEGIES, seeds: SEEDS, workers: W },
    completed: ok.length, failed: out.filter(r => r.failed || !r.snaps || !r.snaps[64]).length,
    held: ok.filter(r => r.snaps[64].held === 1).length,
    passiveNoisyHeld: ok.filter(r => ["cautious", "chaos", "idle"].includes(r.job.strategy) && r.snaps[64].held === 1).length,
    passiveNoisyN: ok.filter(r => ["cautious", "chaos", "idle"].includes(r.job.strategy)).length,
    strategicHeld: ok.filter(r => ["statesman", "grassroots"].includes(r.job.strategy) && r.snaps[64].held === 1).length,
    strategicN: ok.filter(r => ["statesman", "grassroots"].includes(r.job.strategy)).length,
    invariantsOk: inv.length, distinctTrajectories: trajectories.size, by,
  };
  fs.writeFileSync(args.out, JSON.stringify({ summary, results: out }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
})();
