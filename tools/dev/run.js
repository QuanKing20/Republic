"use strict";
// The one entry point the launcher uses for tests and timed commands.
//   node tools/dev/run.js test [--workers=N] [--suite=quick] [--cache] [--wait=120]
//   node tools/dev/run.js cmd --label="art batch" -- <command ...>
// It plans workers from the machine's current state, refuses to start a second suite, samples memory and paging while
// the job runs, and appends a redacted record to <resources>/logs/jobs.jsonl for the report.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { ROOT, DIRS, ensure, redact } = require("./paths");
const { snapshot } = require("./probe");
const { chooseWorkers } = require("./plan");
const guard = require("./guard");
const args = process.argv.slice(2), cmd = args.find(a => !a.startsWith("--")) || "test";
const opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v] }));
const logFile = () => path.join(ensure().logs, "jobs.jsonl");

function sample(cmdLine, run) {
  const argv = cmdLine;
  const child = cp.spawn(argv[0], argv.slice(1), { cwd: ROOT, stdio: "inherit", windowsHide: true });
  let sampler = null, file = path.join(DIRS.logs, `job-${Date.now()}.jsonl`), t0 = Date.now();
  if (process.platform === "win32") sampler = cp.spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "sampler.ps1"), "-RootPid", String(child.pid), "-Out", file], { windowsHide: true });
  return new Promise(res => child.on("close", code => {
    const wallMs = Date.now() - t0;
    if (sampler) { try { sampler.kill() } catch (e) { } }
    let peak = null, pages = null;
    try {
      if (fs.existsSync(file)) {
        const rows = fs.readFileSync(file, "utf8").trim().split(/\r?\n/).filter(Boolean).map(l => JSON.parse(l));
        peak = rows.length ? Math.max(...rows.map(r => r.privMB || 0)) : null;
        pages = rows.length ? Math.max(...rows.map(r => r.pagesPerS || 0)) : null;
        fs.unlinkSync(file);
      }
    } catch (e) { }
    res({ code, wallMs, peakMB: peak, peakPages: pages });
  }));
}

function log(rec) {
  try { fs.appendFileSync(logFile(), JSON.stringify({ at: new Date().toISOString(), ...rec }) + "\n") } catch (e) { }
}

// Sampler files from a run that was killed before it could clean up are safe to remove once they are hours old.
function purgeSamples() {
  try {
    const now = Date.now();
    for (const f of fs.readdirSync(DIRS.logs)) {
      if (!/^job-\d+\.jsonl$/.test(f)) continue;
      const full = path.join(DIRS.logs, f);
      if (now - fs.statSync(full).mtimeMs > 3 * 3600e3) fs.unlinkSync(full);
    }
  } catch (e) { }
}

async function test() {
  purgeSamples();
  const snap = snapshot();
  const p = chooseWorkers(snap, { art: !!opt.art, preferQuiet: !opt.full });
  const workers = +opt.workers || p.workers;
  const suite = opt.changed ? "changed" : opt.suite === "quick" ? "quick" : "all";
  const files = fs.readdirSync(path.join(ROOT, "tests")).filter(f => f.endsWith(".test.js")).sort();
  let list = suite === "quick" ? quick(files) : files;
  if (suite === "changed") {
    // Fail-closed selection: shared harness files and unmapped sources still run everything. See tools/dev/select.js.
    const { changed, decision } = require("./select").decide(ROOT);
    console.log(`changed: ${changed.length ? changed.join(", ") : "nothing"}`);
    for (const r of decision.reasons) console.log("  - " + r);
    if (decision.none) { console.log("no unit tests are needed for this change; the merge gate still runs the full suite"); return 0; }
    list = decision.files;
    if (decision.full) console.log(`selection fell back to all ${list.length} test files`);
  }
  // select.js returns paths from the repository root; the other suites return bare file names.
  const rel = list.map(f => (f.startsWith("tests/") || f.startsWith("tests\\") ? f : path.join("tests", f)));
  const argv = [process.execPath, "--test", `--test-concurrency=${workers}`, ...rel];
  // The worker count is a reaction to free memory, not part of what is being tested, so it must not split the cache.
  const fp = guard.fingerprint(["--test", suite, ...list]);
  if (opt.cache && !opt["no-cache"] && !fp) console.log("cache off: this tree is not a git repository, so there is no safe way to tell whether the code changed");
  if (opt.cache && !opt["no-cache"]) {
    const hit = guard.cacheGet(fp);
    if (hit && hit.exit === 0) {
      console.log(`unchanged tree: the same suite already passed ${Math.round((Date.now() - hit.at) / 60000)} min ago at ${hit.workers} workers in ${(hit.wallMs / 1000).toFixed(1)} s. Skipping the duplicate run (--no-cache to force).`);
      log({ cmd: "test", suite, workers: hit.workers, wallMs: 0, exit: 0, skipped: "duplicate" });
      return 0;
    }
  }
  const got = guard.acquire("tests", { cmd: "test", waitMs: (+opt.wait || 0) * 1000 });
  if (!got.ok) {
    const h = got.held;
    const why = h ? `a test run is already active (pid ${h.pid}, started ${h.started}${got.reason === "expired-live" ? ", past its lease but still alive" : ""})`
      : got.reason === "malformed" ? "the test lock is unreadable, so a run may already be active"
        : `the test lock could not be taken (${got.reason})`;
    console.error(`${why}. Refusing to start a second one; pass --wait=120 to queue.`);
    return 3;
  }
  const foreign = guard.foreignRuns();
  if (foreign.length) console.log(`note: ${foreign.length} node --test process(es) not started by this tooling are running; timing includes their load.`);
  console.log(`testing ${list.length} files at ${workers} workers (${p.reasons.join("; ")})`);
  if (!list.length) { console.log("nothing to run"); return 0; }
  try {
    const r = await sample(argv, "test");
    const rec = { cmd: "test", suite, workers, wallMs: r.wallMs, exit: r.code, peakMB: r.peakMB, peakPages: r.peakPages };
    log(rec);
    guard.cacheSet(fp, { exit: r.code, workers, wallMs: r.wallMs });
    console.log(`\n${r.code === 0 ? "passed" : "FAILED"} in ${(r.wallMs / 1000).toFixed(1)} s at ${workers} workers${r.peakMB ? `, peak private ${r.peakMB} MB` : ""}${r.peakPages ? `, peak paging ${r.peakPages}/s` : ""}`);
    return r.code;
  } finally { guard.release("tests"); }
}
function quick(files) {
  let times = { files: {} };
  try { times = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/ci/test-times.json"), "utf8")) } catch (e) { }
  const picked = new Set(files.slice().sort((a, b) => (times.files[b] || 0) - (times.files[a] || 0)).slice(0, 12));
  return files.filter(f => picked.has(f));
}
async function generic() {
  purgeSamples();
  const at = args.indexOf("--");
  if (at < 0) { console.error('usage: run.js cmd --label="..." -- <command ...>'); return 2; }
  const argv = args.slice(at + 1), label = opt.label || argv[0];
  const r = await sample(argv, label);
  log({ cmd: label, wallMs: r.wallMs, exit: r.code, peakMB: r.peakMB, peakPages: r.peakPages });
  return r.code;
}
(async () => {
  ensure();
  const code = cmd === "test" ? await test() : cmd === "cmd" ? await generic() : (console.error("unknown command: " + cmd), 2);
  process.exit(code);
})();
