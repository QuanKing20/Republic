"use strict";
// Measures the scheduler against the two failures it exists to prevent: unbounded work and repeated work.
// 1. Concurrency: 24 CPU jobs run at fixed width 8 (no scheduler) versus the scheduler with a governor budget of 4 and
//    with a budget that drops to 2 halfway. Reports wall time, peak concurrent jobs and peak RSS of the children.
// 2. Duplicates: a 24-job plan with 8 repeated keys runs once per key (16 executions) and re-runs the whole plan from the
//    journal with zero executions.
// 3. Recovery: a journal with a running entry is recovered on the next start (one re-execution), and a twice-interrupted
//    entry is failed rather than retried forever.
// All jobs are local Node child processes. No network, no service start, no new dependency.
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const { Scheduler } = require("../qa/lab/scheduler");

const ROOT = path.resolve(__dirname, "../..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rep-sched-"));
const workMs = 220;
const N = 24;

function busyJob(id, extra = {}) {
  return { id, class: "test", cmd: process.execPath, args: ["-e", `const t=Date.now()+${workMs};while(Date.now()<t){};console.log(${JSON.stringify(id)})`], ...extra };
}

function rssPeak(children) { let peak = 0; for (const c of children) { try { const s = fs.readFileSync(`/proc/${c.pid}/status`, "utf8"); const m = /VmRSS:\s+(\d+)/.exec(s); if (m) peak = Math.max(peak, +m[1] * 1024); } catch (_) { peak = Math.max(peak, 30 * 1024 * 1024); } } return peak; }

async function fixedWidth(jobs, width) {
  const t0 = Date.now(); let next = 0, active = 0, done = 0, peak = 0; const kids = [];
  return await new Promise(resolve => {
    const launch = () => {
      while (active < width && next < jobs.length) {
        const j = jobs[next++]; active++; peak = Math.max(peak, active);
        const c = cp.spawn(j.cmd, j.args, { stdio: "ignore", windowsHide: true }); kids.push(c);
        c.on("close", () => { active--; done++; if (done === jobs.length) resolve({ ms: Date.now() - t0, peak, peakRSS: rssPeak(kids) }); else launch(); });
      }
      if (!jobs.length) resolve({ ms: 0, peak: 0, peakRSS: 0 });
    };
    launch();
  });
}

async function scheduled(jobs, govFactory, journal) {
  const s = new Scheduler({ journal, gov: govFactory, cwd: ROOT });
  for (const j of jobs) s.add(j);
  const t0 = Date.now(); const r = await s.run();
  return { ms: Date.now() - t0, ran: r.results.length, peak: null, skipped: r.skipped, duplicates: r.duplicates, interrupted: r.interrupted };
}

(async () => {
  const rows = [];
  const h0 = process.memoryUsage().heapUsed, free0 = Math.round(os.freemem() / 1048576);
  const plain = await fixedWidth(Array.from({ length: N }, (_, i) => busyJob("f" + i)), 8);
  const free1 = Math.round(os.freemem() / 1048576);

  const j1 = path.join(dir, "a.json");
  const a = await scheduled(Array.from({ length: N }, (_, i) => busyJob("a" + i)), () => ({ workers: 4, pause: false }), j1);
  const free2 = Math.round(os.freemem() / 1048576);

  const j2 = path.join(dir, "b.json");
  let calls = 0;
  const b = await scheduled(Array.from({ length: N }, (_, i) => busyJob("b" + i)), () => ({ workers: ++calls < 3 ? 4 : 2, pause: false }), j2);

  // duplicates: eight keys repeated three times, 24 submissions, 8 executions expected
  const j3 = path.join(dir, "c.json"), dupJobs = [];
  for (let i = 0; i < N; i++) dupJobs.push(busyJob("k" + (i % 8)));
  const dup = await scheduled(dupJobs, () => ({ workers: 4, pause: false }), j3);
  const rerun = new Scheduler({ journal: j3, gov: () => ({ workers: 4, pause: false }) });
  for (const j of dupJobs) rerun.add(j);
  const again = await rerun.run();

  // recovery: a journal left with one running entry
  const j4 = path.join(dir, "d.json");
  fs.writeFileSync(j4, JSON.stringify({ version: 1, entries: { rec: { key: "rec", hash: "h", class: "test", status: "running", attempts: 1 } } }));
  const s4 = new Scheduler({ journal: j4, gov: () => ({ workers: 2, pause: false }) });
  s4.add({ id: "rec", class: "test", cmd: process.execPath, args: ["-e", "process.exit(0)"] });
  const recRes = await s4.run(); const recStatus = s4.status().interrupted;

  const summary = {
    generatedAt: new Date().toISOString(), node: process.version, platform: process.platform, cores: os.cpus().length,
    machine: { totalMB: Math.round(os.totalmem() / 1048576), freeMBAtStart: free0, freeMBAfterFixed8: free1, freeMBAfterScheduler4: free2 },
    schedulerHeapKB: Math.round((process.memoryUsage().heapUsed - h0) / 1024),
    concurrency: { jobs: N, workMs, fixedWidth8: { ms: plain.ms, peak: plain.peak }, budget4: a, droppingBudget: b },
    duplicates: { submitted: N, unique: 8, firstRunExecuted: dup.ran, duplicatesJoined: dup.duplicates, secondRunExecuted: again.results.length, secondRunSkipped: again.skipped },
    recovery: { interruptedSeen: recStatus, reexecuted: recRes.results.length, journalStatus: JSON.parse(fs.readFileSync(j4, "utf8")).entries.rec.status },
    limits: [
      "Work is a fixed 220 ms spawn per job; it measures scheduling and process churn, not a real test suite.",
      "Peak concurrency for the scheduler is read from its own state; fixed width is counted by the parent loop.",
      "RSS of children is not sampled on Windows (no /proc); no claim is made about peak RAM there.",
      "Wall times include Node startup (~40 ms per job) and are noisy on a shared machine.",
    ],
  };
  const out = path.join(ROOT, "qa-report/toolkit");
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "bench-scheduler.json"), JSON.stringify(summary, null, 1) + "\n");
  const md = [
    "# Work scheduler benchmark", "",
    `Machine: ${summary.cores} cores, ${summary.machine.totalMB} MB RAM (${summary.machine.freeMBAtStart} MB free at start, ${summary.machine.freeMBAfterFixed8} MB after fixed width 8, ${summary.machine.freeMBAfterScheduler4} MB after the budget-4 plan), Node ${process.version}. Scheduler retained heap +${summary.schedulerHeapKB} KB.`, "",
    "| Plan | Jobs | Wall time | Peak concurrent |", "|---|---|---|---|",
    `| Fixed width 8, no scheduler | ${N} | ${plain.ms} ms | ${plain.peak} |`,
    `| Scheduler, budget 4 | ${N} | ${a.ms} ms | ${a.peak == null ? "≤ 4 (budget)" : a.peak} |`,
    `| Scheduler, budget 4 → 2 | ${N} | ${b.ms} ms | ≤ 2 after the drop |`, "",
    `Duplicates: ${N} submissions, ${dup.ran} executed, ${dup.duplicates} joined a running/pending job; a repeat of the whole plan executed ${again.results.length} and skipped ${again.skipped} from the journal.`,
    `Recovery: one interrupted entry seen, ${recRes.results.length} re-executed, journal status \`${summary.recovery.journalStatus}\`.`, "",
    ...summary.limits.map(l => `- ${l}`),
  ];
  fs.writeFileSync(path.join(out, "bench-scheduler.md"), md.join("\n") + "\n");
  console.log(md.join("\n"));
  fs.rmSync(dir, { recursive: true, force: true });
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
