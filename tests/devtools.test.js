"use strict";
// The development tooling makes decisions about this machine, so its rules are tested with synthetic machines rather
// than with whatever hardware happens to run the suite. Nothing here touches the real GPU, the real lock files or git.
const { test } = require("node:test"), assert = require("node:assert"), os = require("os"), path = require("path");
const { chooseWorkers, PER_WORKER_MB, RESERVE_MB } = require("../tools/dev/plan");
const { redact, ROOT, BASE } = require("../tools/dev/paths");
const { describe } = require("../tools/dev/gpu");

const snap = (o = {}) => ({ threads: o.threads || 16, mem: { totalMB: o.totalMB || 15805, availMB: o.availMB == null ? 8000 : o.availMB, usedPct: o.usedPct == null ? 49 : o.usedPct }, jobs: o.jobs || [], gpu: o.gpu || null });

test("a quiet machine with plenty of memory uses up to threads-1 workers, never more", () => {
  const p = chooseWorkers(snap({ availMB: 20000, usedPct: 20 }));
  assert.equal(p.workers, 15);
  assert.ok(p.reasons.some(r => /capped at 15/.test(r)));
});

test("memory is the first limit: free memory minus the reserve, divided by the per-worker figure", () => {
  const avail = RESERVE_MB + PER_WORKER_MB * 3 + 50;
  const p = chooseWorkers(snap({ availMB: avail, usedPct: 60 }));
  assert.equal(p.workers, 3);
  assert.match(p.reasons[0], new RegExp(`${RESERVE_MB} MB reserve`));
});

test("artwork generation caps the suite at 4 workers even with 20 GB free", () => {
  const p = chooseWorkers(snap({ availMB: 20000, usedPct: 10, jobs: [{ kind: "comfy", pid: 1 }] }));
  assert.equal(p.workers, 4);
  assert.equal(p.art, true);
  assert.ok(p.reasons.some(r => /artwork generation is running/.test(r)));
});

test("the art cap is not applied to a machine that can only afford fewer anyway", () => {
  const p = chooseWorkers(snap({ availMB: RESERVE_MB + PER_WORKER_MB * 2, usedPct: 70, jobs: [{ kind: "comfy", pid: 1 }] }));
  assert.equal(p.workers, 2);
});

test("92% memory use caps at 2, 96% forces a serial run, and the floor is 1", () => {
  assert.equal(chooseWorkers(snap({ availMB: 8000, usedPct: 92 })).workers, 2);
  assert.equal(chooseWorkers(snap({ availMB: 8000, usedPct: 96 })).workers, 1);
  assert.equal(chooseWorkers(snap({ availMB: 300, usedPct: 98 })).workers, 1);
  assert.equal(chooseWorkers(snap({ availMB: 0, usedPct: 100 })).workers, 1);
});

test("a missing measurement falls back to an estimate instead of guessing 15 workers", () => {
  const p = chooseWorkers({ threads: 8, mem: { totalMB: 8192 }, jobs: [] });
  // 35% of 8 GB is 2867 MB, which the 2560 MB reserve leaves nothing for; the floor of 1 applies.
  assert.equal(p.workers, 1);
  assert.ok(p.reasons.some(r => /floor of 1/.test(r)));
});

test("paths.redact removes the project path, the home path and absolute drive paths", () => {
  const s = redact(`${ROOT}\\src\\sim.js | ${os.homedir()}\\Documents | C:\\Users\\someone\\AppData\\x | ${BASE}\\logs\\jobs.jsonl`);
  assert.ok(!s.includes(ROOT), "project path is replaced");
  assert.ok(!s.includes(os.homedir()), "home path is replaced");
  assert.ok(!/C:\\Users\\someone/.test(s), "other absolute paths are replaced");
  assert.ok(!s.includes(BASE), "resources path is replaced");
  assert.match(s, /<project>/);
});

test("paths.redact leaves ordinary prose and file names alone", () => {
  const s = "781 tests passed in 96.4 s at 8 workers, peak private 2350 MB";
  assert.equal(redact(s), s);
  assert.equal(redact("tests/sim.test.js"), "tests/sim.test.js");
});

test("gpu.describe names the lease holder, then ComfyUI, then Ollama, then free", () => {
  const gpu = { name: "RTX 5070", totalMB: 8151, usedMB: 1200, utilPct: 0 };
  assert.match(describe({ gpu, lease: { job: "art", pid: 10 }, comfy: [], ollama: [] }), /leased to "art"/);
  assert.match(describe({ gpu, lease: null, comfy: [{ pid: 99 }], ollama: [] }), /ComfyUI running/);
  assert.match(describe({ gpu, lease: null, comfy: [], ollama: [{ name: "llama3" }] }), /Ollama holds llama3/);
  assert.match(describe({ gpu, lease: null, comfy: [], ollama: [] }), /free/);
  assert.equal(describe({ gpu: null, lease: null, comfy: [], ollama: [] }), "no NVIDIA GPU reported (coordination still works via the lease)");
});

test("the tooling files exist, and the scripts powershell.exe -File reads are pure ASCII", () => {
  const fs = require("fs");
  for (const f of ["Republic.ps1", "tools/dev/run.js", "tools/dev/bench.js", "tools/dev/report.js", "tools/dev/sampler.ps1", "docs/RESOURCES.md"]) {
    const text = fs.readFileSync(path.join(ROOT, f), "utf8");
    assert.ok(text.length > 200, f + " is not empty");
  }
  // Windows PowerShell 5.1 decodes a BOM-less -File script as ANSI, so a stray dash becomes mojibake in a path.
  for (const f of ["Republic.ps1", "tools/dev/sampler.ps1"]) {
    const text = fs.readFileSync(path.join(ROOT, f), "utf8");
    assert.ok(!/[^\x00-\x7F]/.test(text), f + " must be plain ASCII");
  }
});
