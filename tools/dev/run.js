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

function sample(cmdLine, independentTest = false) {
  const argv = cmdLine;
  // A freshly launched independent node --test suite must not inherit Node's
  // internal nested-test marker, which can silently skip the entire suite.
  const env = {...process.env};
  if (independentTest) for (const key of Object.keys(env)) if (key.toUpperCase() === "NODE_TEST_CONTEXT") delete env[key];
  const child = cp.spawn(argv[0], argv.slice(1), { cwd: ROOT, stdio: "inherit", windowsHide: true, env });
  child.on("error", e => console.error("unable to start command: " + e.message));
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
    res({ code: Number.isInteger(code) ? code : 2, wallMs, peakMB: peak, peakPages: pages });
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
  const suite = opt.changed ? "changed" : opt.suite === "quick" ? "quick" : "all";
  const useCache = Boolean(opt.cache && !opt["no-cache"]);
  // Serialize the selection, cache lookup, actual execution and receipt write.
  // A passing receipt is reusable only for a stable observed local snapshot.
  const got = guard.acquire("tests", { cmd: "test", waitMs: (+opt.wait || 0) * 1000 });
  if (!got.ok) {
    const h = got.held;
    const why = h ? `a test run is already active (pid ${h.pid}, started ${h.started}${got.reason === "expired-live" ? ", past its lease but still alive" : ""})`
      : got.reason === "malformed" ? "the test lock is unreadable, so a run may already be active"
        : `the test lock could not be taken (${got.reason})`;
    console.error(`${why}. Refusing to start a second one; pass --wait=120 to queue.`);
    return 3;
  }
  try {
    // A queued job may wait minutes; measure free resources after ownership.
    const snap = snapshot();
    const p = chooseWorkers(snap, { art: !!opt.art, preferQuiet: !opt.full });
    const workers = +opt.workers || p.workers;
    const allFiles = () => fs.readdirSync(path.join(ROOT, "tests")).filter(f => f.endsWith(".test.js")).sort();
    let files = allFiles(), list = suite === "quick" ? quick(files) : files;
    let stableSelection = true;
    if (suite === "changed") {
      // Guard cache reuse when files change during selection itself. A visible
      // instability falls back to all current tests, not a stale subset.
      const selectionArgs = ["--test-selection-v2"];
      const before = useCache ? guard.fingerprint(selectionArgs) : null;
      const { changed, decision } = require("./select").decide(ROOT);
      const after = useCache ? guard.fingerprint(selectionArgs) : null;
      stableSelection = !useCache || Boolean(before && before === after);
      console.log(`changed: ${changed.length ? changed.join(", ") : "nothing"}`);
      for (const r of decision.reasons) console.log("  - " + r);
      if (useCache && before !== after) {
        console.log("selection inputs changed during inspection; running the current full suite without reuse");
        list = allFiles();
      } else if (decision.none) {
        console.log("no unit tests are needed for this change; the merge gate still runs the full suite");
        return 0;
      } else {
        list = decision.files;
        if (decision.full) console.log(`selection fell back to all ${list.length} test files`);
      }
    }
    if (!list.length) { console.error("No test files selected; refusing to report a passing run."); return 2; }
    const rel = list.map(f => (f.startsWith("tests/") || f.startsWith("tests\\") ? f : path.join("tests", f)));
    const argv = [process.execPath, "--test", `--test-concurrency=${workers}`, ...rel];
    // Concurrency is part of the executed command, so a pass at one worker
    // count cannot stand in for a different scheduling configuration.
    const cacheArgs = [suite, ...argv];
    let fp = useCache && stableSelection ? guard.fingerprint(cacheArgs) : null;
    if (useCache && !fp) console.log("cache off: local input inventory is incomplete, too large, or unstable");
    if (fp) {
      const hit = guard.cacheGet(fp);
      if (hit && guard.fingerprint(cacheArgs) === fp) {
        console.log(`unchanged tree and runtime: the same suite already passed ${Math.round((Date.now() - hit.at) / 60000)} min ago at ${hit.workers} workers in ${(hit.wallMs / 1000).toFixed(1)} s. Skipping the duplicate run (--no-cache to force).`);
        log({ cmd: "test", suite, workers: hit.workers, wallMs: 0, exit: 0, skipped: "duplicate" });
        return 0;
      }
      // A failed recheck cannot authorize a later receipt for the old key.
      if (hit) fp = null;
    }
    const foreign = guard.foreignRuns();
    if (foreign.length) console.log(`note: ${foreign.length} node --test process(es) not started by this tooling are running; timing includes their load.`);
    console.log(`testing ${list.length} files at ${workers} workers (${p.reasons.join("; ")})`);
    const r = await sample(argv, true);
    const rec = { cmd: "test", suite, workers, wallMs: r.wallMs, exit: r.code, peakMB: r.peakMB, peakPages: r.peakPages };
    if (r.code === 0 && fp) {
      if (guard.fingerprint(cacheArgs) === fp) guard.cacheSet(fp, { exit: r.code, workers, wallMs: r.wallMs });
      else console.log("test passed, but inputs changed during execution; no reusable receipt recorded");
    }
    log(rec);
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
  const r = await sample(argv);
  log({ cmd: label, wallMs: r.wallMs, exit: r.code, peakMB: r.peakMB, peakPages: r.peakPages });
  return r.code;
}
(async () => {
  ensure();
  const code = cmd === "test" ? await test() : cmd === "cmd" ? await generic() : (console.error("unknown command: " + cmd), 2);
  process.exit(code);
})();
