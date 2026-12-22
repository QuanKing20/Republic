"use strict";
// The work scheduler: no duplicate execution, bounded retries after an interruption, exclusive GPU work, a one-slot
// browser class, adaptive backoff, priority, and a journal that survives a corrupt file. All jobs use an inline runner,
// so the test needs no browser, no model service and no child process.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { Scheduler, PROFILES } = require("../tools/qa/lab/scheduler");

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), "sched-"));
const wait = ms => new Promise(r => setTimeout(r, ms));
const governor = workers => () => ({ workers, pause: false });

function make(opts = {}) {
  const file = path.join(opts.dir || dir(), "journal.json");
  const s = new Scheduler({ journal: file, gov: governor(opts.workers || 4), runner: opts.runner || (async job => { await wait(2); return { ok: true, summary: job.id }; }), ...opts });
  return { s, file };
}

test("a finished key is skipped from the journal, and the same pending key runs once", async () => {
  const { s, file } = make();
  s.add({ id: "a", class: "test" }); s.add({ id: "a", class: "test" });
  assert.equal(s.jobs.length, 1, "the duplicate joins the pending job");
  const r = await s.run();
  assert.equal(r.results.length, 1);
  assert.equal(r.duplicates, 1);
  const again = new Scheduler({ journal: file, gov: governor(4), runner: async () => { throw new Error("must not run"); } });
  assert.equal(again.add({ id: "a", class: "test" }).cached, true);
  const out = await again.run();
  assert.equal(out.results.length, 0, "nothing executed");
  assert.equal(again.skipped, 1);
});

test("the same key with different input is not treated as the same work", async () => {
  const { s } = make();
  s.add({ id: "a", class: "test", cmd: "one" });
  await s.run();
  const b = make({ dir: path.dirname(s.journalFile) });
  b.s.add({ id: "a", class: "test", cmd: "two" });
  assert.equal(b.s.jobs.length, 1, "a different command is new work");
});

test("an interrupted entry is re-run once, then failed instead of retried forever", async () => {
  const d = dir(), file = path.join(d, "journal.json");
  fs.writeFileSync(file, JSON.stringify({ version: 1, entries: { job: { key: "job", hash: "h", class: "test", status: "running", attempts: 1 } } }));
  const s = new Scheduler({ journal: file, gov: governor(2), runner: async () => ({ ok: true }) });
  assert.equal(s.status().interrupted, 1);
  s.add({ id: "job", class: "test" });
  const r = await s.run();
  assert.equal(r.results.length, 1, "recovered work runs again");
  assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).entries.job.status, "done");
  // a second crash of the same entry is not retried a third time
  fs.writeFileSync(file, JSON.stringify({ version: 1, entries: { job: { key: "job", hash: "h", class: "test", status: "running", attempts: 2 } } }));
  const s2 = new Scheduler({ journal: file, gov: governor(2), runner: async () => { throw new Error("must not run"); } });
  s2.add({ id: "job", class: "test" });
  const r2 = await s2.run();
  assert.equal(r2.results.length, 0, "twice-interrupted work is not retried automatically");
  assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).entries.job.status, "failed");
});

test("an image job runs alone, a browser class never exceeds one, and a waiting image job is not starved", async () => {
  let active = 0, peakWhileComfy = 0, browserActive = 0, browserPeak = 0, othersWhileComfy = 0, comfy = 0;
  const runner = async job => {
    active++;
    if (job.class === "comfyui") { comfy++; peakWhileComfy = Math.max(peakWhileComfy, active); await wait(6); comfy--; }
    else {
      if (comfy) othersWhileComfy++;
      if (job.class === "browser") { browserActive++; browserPeak = Math.max(browserPeak, browserActive); }
      await wait(job.class === "browser" ? 8 : 4);
      if (job.class === "browser") browserActive--;
    }
    active--;
    return { ok: true };
  };
  const { s } = make({ runner, workers: 8 });
  s.add({ id: "b1", class: "browser" }); s.add({ id: "b2", class: "browser" }); s.add({ id: "b3", class: "browser" });
  s.add({ id: "t1", class: "test" }); s.add({ id: "t2", class: "test" });
  s.add({ id: "c1", class: "comfyui" });
  await s.run();
  assert.equal(peakWhileComfy, 1, `peak concurrency during the image job was ${peakWhileComfy}: it runs alone`);
  assert.equal(browserPeak, 1, `browser peak ${browserPeak}: two browser jobs never overlap`);
  assert.equal(othersWhileComfy, 0, "no other class ran during the image job");
  assert.equal(PROFILES.browser.max, 1);
});

test("the worker budget caps every class and a paused budget defers work without losing it", async () => {
  const { s } = make({ workers: 2, runner: async () => { await wait(4); return { ok: true }; } });
  for (let i = 0; i < 6; i++) s.add({ id: "j" + i, class: "test" });
  const r = await s.run();
  assert.equal(r.results.length, 6, "all six finish at a budget of two");

  const paused = new Scheduler({ journal: path.join(dir(), "j.json"), gov: () => ({ workers: 0, pause: true, waitMs: 30 }), runner: async () => ({ ok: true }) });
  paused.add({ id: "p", class: "test" });
  const out = await paused.run();
  assert.equal(out.results.length, 1);
  assert.equal(out.results[0].result.deferred, true, "the paused job is reported as deferred");
  assert.equal(JSON.parse(fs.readFileSync(paused.journalFile, "utf8")).entries.p.status, "pending", "and can run later");
});

test("priority decides which job starts first", async () => {
  const order = [];
  const { s } = make({ workers: 1, runner: async job => { order.push(job.id); return { ok: true }; } });
  s.add({ id: "low", class: "test" }); s.add({ id: "high", class: "test", priority: 5 }); s.add({ id: "mid", class: "test" });
  await s.run();
  assert.deepEqual(order, ["high", "low", "mid"], "the high-priority job starts first, then queue order");
});

test("failures lower the class cap to one and quiet success raises it again", async () => {
  let fail = true;
  const { s } = make({ workers: 8, runner: async () => (fail ? { ok: false, error: "boom" } : { ok: true }) });
  for (let i = 0; i < 4; i++) s.add({ id: "f" + i, class: "test", cmd: "different" + i });
  await s.run();
  assert.equal(s.cap.test, 1, "repeated failures close the class down to one worker");
  fail = false;
  for (let i = 0; i < 4; i++) s.add({ id: "g" + i, class: "test", cmd: "other" + i });
  await s.run();
  assert.ok(s.cap.test > 1, `successful work opens the class again (cap ${s.cap.test})`);
});

test("a corrupt journal is set aside, not obeyed, and an unknown class is refused", async () => {
  const d = dir(), file = path.join(d, "journal.json");
  fs.writeFileSync(file, "{ not json");
  const s = new Scheduler({ journal: file, gov: governor(2), runner: async () => ({ ok: true }) });
  assert.equal(s.jobs.length, 0, "a corrupt journal does not create work");
  assert.ok(fs.readdirSync(d).some(f => /journal\.json\.corrupt-/.test(f)), "the broken file is kept for inspection");
  assert.throws(() => s.add({ id: "x", class: "mining" }), /unknown job class/);
  assert.throws(() => s.add({ class: "test" }), /needs an id/);
});
