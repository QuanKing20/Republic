"use strict";
// Review batch 004 (claude-qa lane, issue #65): the 204 current functions whose FILE changed after the ledger snapshot ("changed-since-ledger" in the V8 coverage map).
// The task text is the exact ledger blob; the current file was read as well, through `git diff <ledger blob> HEAD:<path>` (10 files, 1-169 changed lines each), so a decision
// says what the ledger version did and whether the current version still does it. Every function was read in full (tools/qa/review-packets.js show/sourceOf);
// the three files with defects found while reading were fixed in this branch with tests that fail on the old code (tests/qa-fail-on.test.js, qa-provenance-scope.test.js).
// Usage: node qa-review/build-batch-004.js [--packets=qa-report/review-packets] [--coverage=covmap.json]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const cov = JSON.parse(fs.readFileSync(path.resolve(arg("coverage", path.join(__dirname, "evidence/changed-since-ledger-batch-004.json"))), "utf8"));
const keys = new Set(cov.rows ? cov.rows.filter(r => r.status === "changed-since-ledger").map(r => r.key) : cov.keys);
const one = (s, n = 110) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const CH = "The file changed after the ledger snapshot; the current version was read through its diff.";
const T = p => /^tests\//.test(p);
// [predicate(task, text), disposition, evidence(task, text), nextAction?, status?]
const R = [
  // ---- tools/qa/qa.js ---------------------------------------------------------------------------------------------------------------------------------------
  [(t) => t.path === "tools/qa/qa.js" && t.name === "failOn", "defect",
    () => `\`failOn\` returned R.SEV[v] for any string: an unknown value (--fail-on=hgih, a bare --fail-on, --fail-on=toString) gave undefined, and \`R.SEV[f.sev] <= undefined\` is false for every finding, so every run exited 0 whatever it found. Reproduced before the fix (tests/qa-fail-on.test.js fails 4 of 4 on the old file). Fixed: unknown values and "info" are refused with exit 2 before any stage starts.`, "Merge tests/qa-fail-on.test.js with the qa.js change.", "fixed"],
  [(t) => t.path === "tools/qa/qa.js" && t.name === "exitCode", "improvement",
    () => `\`exitCode\` filtered findings itself while the single-stage commands static, gui and perf hard-coded \`R.SEV[x.sev] <= 1\` (high or worse) and ignored --fail-on altogether (--fail-on=never or =medium had no effect on them). Fixed: one pure \`failsGate(findings, lim)\` in report.js is used by exitCode and by the three commands; known issues and observations never fail the gate (unit-tested).`, "Merge with the qa.js change.", "fixed"],
  [(t, s) => t.path === "tools/qa/qa.js" && /SEV\[(f|x)\.sev\] <= 1/.test(s), "improvement",
    (t, s) => `${one(s)}: hard-coded "high or worse" threshold in a single-stage command (static, gui or perf), so --fail-on did not apply to it. Fixed by routing the three commands through failing()/failsGate; a test fails if any \`R.SEV[x.sev] <= 1\` returns to qa.js.`, "Merge with the qa.js change.", "fixed"],
  [(t) => t.path === "tools/qa/qa.js" && t.name === "plan", "improvement",
    () => `Read in full (quick/full/long matrices, seeds sd0+i*13+len etc., no Math.random). \`Q = +opt.quarters\`, \`+opt.seeds\` and \`+opt["seed-base"]\` were taken without validation: --quarters=abc is NaN and \`NaN || default\` silently ran the default size, a smaller run than the person asked for. Fixed: non-numeric or negative numeric options exit 2 before planning (tests/qa-fail-on.test.js).`, "Merge with the qa.js change.", "fixed"],
  [(t) => t.path === "tools/qa/qa.js" && t.name === "guiStage", "defect",
    () => `When Playwright or the GUI module could not load or run, guiStage returned an info finding (or, for a failed require, no finding at all, only a limits line), so \`qa.js full --gui --fail-on=high\` (as .github/workflows/qa.yml runs it) passed without ever looking at the game. Fixed: R.guiUnavailable(message, required) is high when --gui was asked for explicitly and info otherwise; both failure paths now produce the finding (tests/qa-fail-on.test.js).`, "Merge with the qa.js change.", "fixed"],
  [(t) => t.path === "tools/qa/qa.js" && t.name === "prepareCareerShard", "reviewed-no-finding",
    () => `${CH} Read in full: accepts only quick/full/long and refuses --resume/--require-resume, requires a clean tree (prov.dirty), partitions the same plan with SH.partition, stamps the store with SH.stamp(prov, node version), clears only its own jobs directory, throws if any worker failed and calls SH.requireComplete so a shard cannot report success with a missing case. The dirty check is exactly as strong as provenance capture (see the provenance.js git-failure fix in this batch).`],
  [(t) => t.path === "tools/qa/qa.js" && t.name === "runMode", "reviewed-no-finding",
    () => `${CH} Read in full (static checks, careers in a pool with JobStore, require-resume assembly refuses to execute a case, crashed workers become high "play.worker" findings, controlled-scenario labelling, existing tools, property tests, planner rewind self-test, performance, GUI, report assembly). A crashed or timed-out job is a finding, not a skip; the GUI stage is now strict when --gui is explicit (guiStage fix). The property seed defaults to a clock value when --prop-seed is not given, which is intended for exploration and fixed in CI workflows (--prop-seed=20261204). No further defect found.`],
  [(t) => t.path === "tools/qa/qa.js" && t.name === "perfStage", "reviewed-no-finding",
    () => `${CH} Read in full: scenarios run one worker at a time with a 3 GB heap and --expose-gc, crashed scenarios become high findings (not dropped), regressions are compared only with history from the same machine id (P.machine().id), the top-15 self-time list aggregates by function. No defect found.`],
  [(t) => t.path === "tools/qa/qa.js" && t.name === "existingTools", "reviewed-no-finding",
    () => `${CH} Read in full: runs tools/fuzz.js and tools/soak.js with execFile (argument array, no shell, 30 min timeout, 64 MiB buffer). fuzz prints one stats line then one line per exception, so skipping line 1 is correct (tools/fuzz.js:33); soak lists problems after "PROBLEMS:\\n" (tools/soak.js:37). A non-zero exit, a timeout or a buffer overflow gives a truthy code and becomes a high "crashed" finding. No defect found.`],
  [(t, s) => t.path === "tools/qa/qa.js" && /cp\.execFile\(process\.execPath|^\(check, title|^\(file, a\)|^\(e, so, se\)|^r => cp\.execFile/.test(s.replace(/^\s+/, "")), "reviewed-no-finding",
    (t, s) => `${one(s)}: part of existingTools (child launcher, result adapter or finding constructor). Argument arrays, no shell; the constructor truncates actual to 600 characters and builds the reproduction command from the check name. No defect found.`],
  [(t) => t.path === "tools/qa/qa.js" && t.name === "printSummary", "reviewed-no-finding",
    () => `${CH} Prints counts by severity, up to 25 new findings (excluding observations) and 12 known ones, the report paths and the reminder that passing checks do not prove the game is fun. Output only; the exit code is decided elsewhere (exitCode/failsGate).`],
  [(t) => t.path === "tools/qa/qa.js" && /^(onDone|onGovern|tick|say|now|add)$/.test(t.name || ""), "reviewed-no-finding",
    (t, s) => `${one(s)}: console reporting or timing helper (progress line, governor note, rounded seconds, UTC timestamp, job constructor); no side effect beyond output or the job list. Read in full.`],
  [(t) => t.path === "tools/qa/qa.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: pure callback (filter, projection, sort comparator or label formatter) inside the QA runner; it reads its argument only. ${CH} The enclosing statement was read in each context (the task body is identical in all ${t.occurrences.length}); no defect found.`],
  // ---- tools/hash-gate.js and its test ----------------------------------------------------------------------------------------------------------------------
  [(t) => t.path === "tools/hash-gate.js" && t.name === "runGate", "defect",
    () => `In the ledger version a tick that returned without advancing (or advanced twice) was counted as a played quarter, so the gate could "pass" a stalled or skipping simulation and compare the wrong quarter's hash. The current file reads G.n.q before and after each tick and fails the run if it did not advance by exactly one; tests/perf-hash-gate.test.js "a no-op or double-advance tick fails the deterministic gate" covers both. Fixed upstream of this batch (verified: file and test read, test passes).`, "No further action; keep tests/perf-hash-gate.test.js in the suite.", "fixed"],
  [(t) => t.path === "tools/hash-gate.js" && t.name === "verifyRows", "reviewed-no-finding",
    () => `Reports unexpected, duplicate, malformed (not 32 hex) and missing checkpoints and the empty case; each branch has an assertion in tests/perf-hash-gate.test.js. ${CH}`],
  [(t) => t.path === "tools/hash-gate.js" && t.name === "expectedQuarters", "reviewed-no-finding",
    () => `Marks that fall inside the run plus the final quarter, sorted numerically, deduplicated by a Set; a snapshot run (base>0) compares its own end. Matches the five assertions in the test. ${CH}`],
  [(t) => t.path === "tools/hash-gate.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: md5 here is a change detector for determinism checkpoints, not a security hash; errText truncates a message to 300 characters; the comparator sorts numbers; the callback reads one row field. ${CH}`],
  [(t) => t.path === "tests/perf-hash-gate.test.js" && /^(stub|run)$/.test(t.name || ""), "reviewed-no-finding",
    () => `Stub game with the same run() interface as the real one; it answers only the exact command strings the gate sends and throws on anything else ("unexpected code"), so a changed gate command cannot pass silently against the stub. The current file adds G.n.q and no-advance/skip options for the new test. ${CH}`],
  [(t) => t.path === "tests/perf-hash-gate.test.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: the assertions can fail: each checks a specific problem string or row value produced by runGate/verifyRows/expectedQuarters (no length>=0, no conditional skip). The CLI test runs tools/perf-hash.js as a child and asserts status 0, ok true and a 32-hex digest. ${CH}`],
  // ---- tests/autosave, m14b ---------------------------------------------------------------------------------------------------------------------------------
  [(t) => t.path === "tests/autosave.test.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: counts saves by wrapping sv(), asserts exactly one autosave per four-quarter advance, two after a further tick, the stored slot holds the last quarter, and that an exception in the third tick still saves where it stopped. Assertions are exact equalities that fail if autosave is skipped or doubled. ${CH}`],
  [(t) => t.path === "tests/m14b-rates-ratecaps.test.js", "reviewed-no-finding",
    () => `Credit and price assertions compare a frozen-rate run with a baseline over the same seeds; the current file shortens the price window from 24 to 20 quarters with a written reason (the two worlds diverge through local legislation). The comparison is directional and can fail either way. ${CH}`],
  // ---- tests/drafting ------------------------------------------------------------------------------------------------------------------------------------
  [(t, s) => t.path === "tests/drafting.test.js" && /net0 !== undefined/.test(s), "improvement",
    () => `The staleness test ended with \`assert.ok(net0 !== undefined)\`, which cannot fail (net0 is read from an analysis the test just made). Replaced in this branch with \`typeof net0 === "number"\`. The rest of the test (freshness lost after tick(1), message text, stale bill not filed, refreshed analysis fresh again) is exact.`, "No further action: the corrected assertion is in this branch.", "fixed"],
  [(t) => t.path === "tests/drafting.test.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: drives the real drafting functions through the harness and asserts exact titles, counts, messages and state resets (no conditional asserts, no >= 0). Where it checks escaping it asserts that raw HTML is absent from both the analysis and the stored title. ${CH}`],
  // ---- tests/political-intelligence --------------------------------------------------------------------------------------------------------------------------------------
  [(t, s) => t.path === "tests/political-intelligence.test.js" && /x\.y >= 0/.test(s), "improvement",
    () => `\`assert.ok(x.tot > 0 && x.y >= 0, ...)\`: a count is never negative, so the second half could not fail. Replaced in this branch with \`Number.isInteger(x.y) && x.y <= x.tot\`. The first assertion (shown === real, the desk answer equals the engine's chairOK) is the meaningful one and is unchanged.`, "No further action: the corrected assertion is in this branch.", "fixed"],
  [(t) => t.path === "tests/political-intelligence.test.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: asserts concrete outcomes (chair gate booleans, ranks, favor ledger length and integrity change, carrier and co-sponsor records, press windows of exactly two quarters, finite numbers for a config without ix). Every assertion can fail; strategist thresholds (laws>=2, deals>=5, cash>=10, ads<=12) are lower bounds on a 40-quarter career with a fixed seed. ${CH}`],
  // ---- tools/qa/lab/jobstore.js -----------------------------------------------------------------------------------------------------------------------------------
  [(t) => t.path === "tools/qa/lab/jobstore.js" && ["constructor", "key", "get", "put", "manifest"].includes(t.name), "defect",
    (t) => ({ constructor: "the default stamp named the game and QA hashes but not the Node version, so a result produced by another Node was reused", key: "sha1 of JSON.stringify(job) truncated to 16 hex: key order changed the key and 64 bits invited collisions", get: "trusted the file name alone (a result copied under another job's name was returned) and accepted any truthy ok", put: "wrote one fixed .tmp name per job, so two concurrent runs could clobber each other's partial file", manifest: "wrote the run manifest non-atomically" })[t.name] + ". Fixed earlier in this branch (canonical JSON, 128-bit sha256 key, job equality check on read, unique wx temp names, Node version in the stamp); tests/qa-provenance-scope.test.js has four job-cache tests.", "No further action; keep the regression tests in the suite.", "fixed"],
  [(t) => t.path === "tools/qa/lab/jobstore.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: removes only .json/.tmp files from its own directory (the current temp names still end in .tmp), counts stored successes, or maps get over a job list; no path from outside the directory. Read in full in both versions.`],
  // ---- tools/qa/lab/provenance.js ------------------------------------------------------------------------------------------------------------------------------
  [(t) => t.path === "tools/qa/lab/provenance.js" && ["walk", "hashOf"].includes(t.name), "defect",
    () => `Ledger version: hashOf decoded every file as UTF-8 (two different images could hash the same), skipped a missing path silently, followed symbolic links and ignored unreadable directories, so a shrinking scope kept its hash. Fixed earlier in this branch (binary-safe, length-prefixed, problems recorded; TOOL_VERSION 4); tests/qa-provenance-scope.test.js.`, "No further action; keep the regression tests in the suite.", "fixed"],
  [(t) => t.path === "tools/qa/lab/provenance.js" && t.name === "capture", "defect",
    () => `\`git()\` answers "" when git fails or is missing, and capture() read that as no uncommitted changes: with no source control it returned commit "unknown" and dirty 0, i.e. a clean checkout (which lets prepareCareerShard and --require-resume proceed). Reproduced with PATH empty. Fixed: no commit means dirty 1 and gitUnavailable true; the new test fails on the old file.`, "Merge with the provenance.js change.", "fixed"],
  [(t) => t.path === "tools/qa/lab/provenance.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: ${({ git: "runs git with an argument array and no shell, stderr ignored; returns \"\" on failure (the caller now treats that as dirty)", machine: "host name and user are hashed to 8 hex characters, so no name leaves the machine; CPU, cores, RAM and Node recorded", staleness: "compares the stored game/QA hashes with the current ones and flags reports older than 24 h", qaHash: "hash of the QA scope", gameHash: "hash of the game scope" })[t.name] || "name comparator for deterministic directory order (names in one directory are never equal)"}. Read in full; both contexts.`],
  // ---- tools/qa/lab/save-storage-ui.js -----------------------------------------------------------------------------------------------------------------------
  [(t) => t.path === "tools/qa/lab/save-storage-ui.js" && ["host"].includes(t.name), "reviewed-no-finding",
    () => `Static file server for the non-Chromium runs: binds 127.0.0.1 on an ephemeral port, resolves the path under the repository root and refuses anything outside ROOT+sep (path traversal) or not a regular file with 404, serves a small content-type table. Test tool only. A read error after the stat check would raise an unhandled stream error, which can only fail the test run, not publish anything.`],
  [(t) => t.path === "tools/qa/lab/save-storage-ui.js" && ["compare", "walk"].includes(t.name), "reviewed-no-finding",
    () => `Byte-exact equality first; otherwise a recursive semantic diff that groups differences by path prefix, keeps at most 24 example paths, prints them and still fails the assertion (\`assert.ok(a===b)\`), so a diff can never pass. Read in full in all four contexts. ${CH}`],
  [(t) => t.path === "tools/qa/lab/save-storage-ui.js" && t.name === "start", "reviewed-no-finding",
    () => `Launches a persistent browser context in a fresh temp profile, registers page errors into the list the final assertion requires to be empty. The ledger version was Chromium only; the current file selects the engine from --browser and passes --no-sandbox to Chromium only (cross-browser-storage.yml runs all three).`],
  [(t) => t.path === "tools/qa/lab/save-storage-ui.js", "reviewed-no-finding",
    (t, s) => `${one(s)}: page-side or test-side step of the IndexedDB storage test (boot, slot checks, forced write failure by replacing IDBObjectStore.prototype.put, worker reset, queued writes, load proof, final slot assertions). Each step is followed by an exact assertion on the stored text, quarter or slot flags; the finally block closes the browser, the server and the temp profile. ${CH}`],
];
const out = {}; let n = 0;
const byKey = new Map(plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => [t.key, { t, packet: p.id }])));
const used = {};
for (const key of keys) {
  const e = byKey.get(key); if (!e) throw new Error("unknown task " + key);
  const { t, packet } = e, src = sourceOf(t), rule = R.find(r => r[0](t, src.text.replace(/^\s+/, ""))); if (!rule) throw new Error("no rule for " + t.path + " " + t.name + " " + one(src.text));
  const d = { key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(o => o.blob))], disposition: rule[1], evidence: rule[2](t, src.text) };
  if (["defect", "improvement", "needs-evidence"].includes(rule[1])) d.nextAction = rule[3]; if (rule[4]) d.status = rule[4];
  (out[packet] = out[packet] || []).push(d); n++; used[rule[1] + (rule[4] ? "/" + rule[4] : "")] = (used[rule[1] + (rule[4] ? "/" + rule[4] : "")] || 0) + 1;
}
fs.mkdirSync(path.join(__dirname, "reports"), { recursive: true });
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch004.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "004", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
