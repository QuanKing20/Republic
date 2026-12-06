"use strict";
// Benchmark the same test files at several worker counts and record what it cost the machine.
//   node tools/dev/bench.js --workers=4,8,15 [--suite=all|quick] [--out=<dir>] [--dry]
// Each arm runs `node --test --test-concurrency=N <same files>` while tools/dev/sampler.ps1 records system commit,
// paging and the private commit of the run's own process tree. Results go to <resources>/reports/bench-<stamp>.json
// and a Markdown table beside it; no paths or account names beyond the project are kept.
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const { ROOT, DIRS, ensure, redact } = require("./paths");
const guard = require("./guard");
const { snapshot } = require("./probe");

const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
const workers = String(opt.workers || "4,8,15").split(",").map(Number).filter(n => n > 0);
const suite = String(opt.suite || "all");
const dry = !!opt.dry;
const TESTS = path.join(ROOT, "tests");
const allFiles = fs.readdirSync(TESTS).filter(f => f.endsWith(".test.js")).sort();
function quickFiles() {
  let times = { files: {} };
  try { times = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/ci/test-times.json"), "utf8")) } catch (e) { }
  const byCost = allFiles.slice().sort((a, b) => (times.files[b] || 0) - (times.files[a] || 0));
  const picked = new Set(byCost.slice(0, 12));
  for (const f of allFiles) if (picked.size < 16 && !picked.has(f) && /^m(6|8|10|14b|16)/.test(f)) picked.add(f);
  return allFiles.filter(f => picked.has(f));
}
const files = suite === "quick" ? quickFiles() : allFiles;
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outDir = opt.out ? path.resolve(opt.out) : DIRS.reports;

function runArm(n) {
  return new Promise(resolve => {
    const argv = ["--test", "--test-reporter=tap", `--test-concurrency=${n}`, ...files.map(f => path.join("tests", f))];
    const t0 = Date.now();
    const child = cp.spawn(process.execPath, argv, { cwd: ROOT, windowsHide: true, env: { ...process.env, NODE_OPTIONS: process.env.NODE_OPTIONS || "" } });
    let out = "", err = "";
    child.stdout.on("data", d => { out += d; if (out.length > 8e6) out = out.slice(-4e6) });
    child.stderr.on("data", d => { err += d; if (err.length > 2e6) err = err.slice(-1e6) });
    let sampler = null, sampleFile = path.join(ensure().logs, `sample-${stamp}-${n}.jsonl`);
    if (process.platform === "win32" && !dry) {
      sampler = cp.spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "sampler.ps1"), "-RootPid", String(child.pid), "-Out", sampleFile], { windowsHide: true });
    }
    child.on("close", code => {
      const wallMs = Date.now() - t0;
      if (sampler) { try { sampler.kill() } catch (e) { } }
      const samples = fs.existsSync(sampleFile) ? fs.readFileSync(sampleFile, "utf8").trim().split(/\r?\n/).filter(Boolean).map(l => { try { return JSON.parse(l) } catch (e) { return null } }).filter(Boolean) : [];
      const peak = k => samples.length ? Math.max(...samples.map(s => s[k] || 0)) : null;
      const mean = k => samples.length ? Math.round(samples.reduce((a, s) => a + (s[k] || 0), 0) / samples.length) : null;
      const tap = { tests: null, pass: null, fail: null, ms: null };
      for (const line of out.split(/\r?\n/)) {
        let m;
        if ((m = line.match(/^# tests (\d+)/))) tap.tests = +m[1];
        else if ((m = line.match(/^# pass (\d+)/))) tap.pass = +m[1];
        else if ((m = line.match(/^# fail (\d+)/))) tap.fail = +m[1];
        else if ((m = line.match(/^# duration_ms ([\d.]+)/))) tap.ms = Math.round(+m[1]);
      }
      try { fs.unlinkSync(sampleFile) } catch (e) { }
      resolve({ workers: n, wallMs, exit: code, tap, samples: samples.length, peak: { privMB: peak("privMB"), wsMB: peak("wsMB"), commitMB: peak("commitMB"), processes: peak("n"), pagesPerS: peak("pagesPerS") }, mean: { pagesPerS: mean("pagesPerS"), faultsPerS: mean("faultsPerS") }, tail: redact(out.split(/\r?\n/).filter(l => /^not ok|^# fail/.test(l)).slice(0, 6).join(" | ")) });
    });
  });
}

(async () => {
  ensure();
  const snap = snapshot();
  const plan = { threads: snap.threads, totalMB: snap.mem.totalMB, availMB: snap.mem.availMB, usedPct: snap.mem.usedPct, gpu: snap.gpu && snap.gpu.name, art: snap.jobs.some(j => j.kind === "comfy"), ollama: snap.ollama && snap.ollama.models.map(m => m.name) };
  const info = { stamp, at: new Date().toISOString(), suite, files: files.length, host: { platform: process.platform, arch: process.arch, threads: snap.threads, totalMB: snap.mem.totalMB }, plan, arms: [] };
  console.log(`suite: ${suite} (${files.length} files), workers: ${workers.join(", ")}, host: ${snap.threads} threads / ${snap.mem.totalMB} MB${snap.gpu ? " / " + snap.gpu.name : ""}${plan.art ? " / artwork running" : ""}`);
  if (dry) { console.log(JSON.stringify(info, null, 1)); return; }
  const got = guard.acquire("tests", { cmd: "bench", waitMs: 0 });
  if (!got.ok) { console.error(`a test run is already active (pid ${got.held && got.held.pid}, started ${got.held && got.held.started}). Not starting a duplicate.`.replace("pid undefined, started undefined", "unreadable lock holder")); process.exit(2); }
  const foreign = guard.foreignRuns();
  if (foreign.length) console.log(`note: ${foreign.length} node --test process(es) not started by this tooling are running; the numbers include their load.`);
  try {
    for (const n of workers) {
      process.stdout.write(`\n== ${n} workers ... `);
      const arm = await runArm(n);
      info.arms.push(arm);
      console.log(`${arm.exit === 0 ? "ok" : "exit " + arm.exit}  wall ${(arm.wallMs / 1000).toFixed(1)} s  peak private ${arm.peak.privMB == null ? "n/a" : arm.peak.privMB + " MB"}  commit ${arm.peak.commitMB == null ? "n/a" : arm.peak.commitMB + " MB"}  pages/s peak ${arm.peak.pagesPerS == null ? "n/a" : arm.peak.pagesPerS}`);
    }
  } finally { guard.release("tests"); }
  fs.mkdirSync(outDir, { recursive: true });
  const json = path.join(outDir, `bench-${stamp}.json`), md = path.join(outDir, `bench-${stamp}.md`);
  fs.writeFileSync(json, JSON.stringify(info, null, 1));
  const rows = info.arms.map(a => `| ${a.workers} | ${(a.wallMs / 1000).toFixed(1)} | ${a.peak.privMB || "-"} | ${a.peak.commitMB || "-"} | ${a.peak.pagesPerS || 0} | ${a.mean.pagesPerS || 0} | ${a.peak.processes || "-"} | ${a.tap.pass == null ? "?" : a.tap.pass}/${a.tap.tests == null ? "?" : a.tap.tests} |`).join("\n");
  const table = `# Test worker benchmark ${stamp}\n\n${files.length} files, suite \`${suite}\`, ${info.host.threads} threads, ${info.host.totalMB} MB${plan.art ? ", artwork generation running" : ""}${plan.ollama.length ? ", ollama holding " + plan.ollama.join(", ") : ""}.\n\n| workers | wall s | peak private MB | peak commit MB | peak pages/s | mean pages/s | peak processes | pass/tests |\n|---:|---:|---:|---:|---:|---:|---:|---|\n${rows}\n\nRaw: ${path.basename(json)}\n`;
  fs.writeFileSync(md, table);
  console.log("\n" + table);
})();
