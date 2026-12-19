"use strict";
// CH84: interruption-safe isolated historical packaging, Windows hash consistency and cleanup/recovery.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const iso = require("../tools/qa/ch76/isolate");
const sleep = ms => new Promise(r => setTimeout(r, ms));

test("CH84 gate uses an isolated worktree and never rewrites the active checkout", () => {
  const g = read("tools/qa/ch76/ci-package-gate.js"), isoJs = read("tools/qa/ch76/isolate.js");
  assert.doesNotMatch(g, /withBaseSources/);
  assert.doesNotMatch(g, /writeFileSync\(path\.join\(ROOT, "src"/);
  assert.doesNotMatch(g, /writeFileSync\(path\.join\(ROOT, rel/);
  assert.match(g, /const \{ cleanupStale, createScratch, ensureBaseTreeBlobs \} = require\("\.\/isolate"\)/);
  assert.match(g, /cleanupStale\(ROOT\)/);
  assert.match(g, /createScratch\(ROOT, \{ baseCommit: BASE_CH73 \}\)/);
  assert.match(g, /ensureBaseTreeBlobs\(ROOT, BASE_CH73\)/);
  assert.match(isoJs, /function ensureBaseTreeBlobs/);
  assert.match(g, /PACKAGE-GATE CLEANUP/);
  assert.match(g, /posix_package_runner\.py/);
  assert.match(g, /verifyPackage\(wt, r71\.zip, r71\.sha256, r71\.bytes\)/);
  assert.match(g, /verifyPackage\(wt, r73\.zip, r73\.sha256, r73\.bytes\)/);
  assert.match(g, /verifyPackage\(wt, r76\.zip, r76\.sha256, r76\.bytes\)/);
  assert.match(g, /tools\/qa\/ch76\/build\.js", "--force"/);
  assert.match(g, /tools\/qa\/ch76\/pin-preflight\.js", "--fetch"/);
  assert.match(g, /CH76_GATE_TEST_FAIL|CH76_GATE_TEST_HOLD/);
  // Scratch worktree is detached, forced to LF, created outside the checkout and tracked with a marker.
  assert.match(isoJs, /mkdtempSync\(path\.join\(os\.tmpdir\(\), SCRATCH_PREFIX\)\)/);
  assert.match(isoJs, /"-c", "core\.autocrlf=false", "-c", "core\.eol=lf", "worktree", "add", "--detach"/);
  assert.match(isoJs, /pidAlive\(marker\.pid\)/);
  assert.match(isoJs, /base-tree blob fetch attempt/);
  assert.match(isoJs, /const fetchEnv = \{ \.\.\.process\.env/);
  assert.match(isoJs, /delete fetchEnv\.GIT_NO_LAZY_FETCH/);
  assert.match(isoJs, /removeScratch/);
  assert.match(isoJs, /worktree", "prune"/);
  assert.match(isoJs, /HISTORICAL_RAW_FILES/);
  assert.match(isoJs, /scratch worktree has non-LF historical inputs/);
  // The pinned historical packagers are executed unmodified under the POSIX ordering wrapper.
  const runner = read("tools/qa/ch76/posix_package_runner.py");
  assert.match(runner, /runpy\.run_path\(target, run_name="__main__"\)/);
  assert.match(runner, /key=lambda p: p\.as_posix\(\)/);
  assert.match(read("tools/qa/ch76/package.py"), /key=lambda q: q\.relative_to\(SRC\)\.as_posix\(\)/);
});

test("CH84 keeps LF attributes, pinned receipts, CH76 gates and publishes a dedicated workflow", () => {
  const ga = read(".gitattributes");
  for (const d of ["comparison-v8_4_2", "comparison-v8_4_3", "comparison-v8_4_4", "comparison-v8_4_5"]) assert.ok(ga.includes("tools/qa/" + d + "/* -text"), "missing LF attr " + d);
  const p71 = JSON.parse(read("docs/ch71/package.json")), p73 = JSON.parse(read("docs/ch73/package.json")), p76 = JSON.parse(read("docs/ch76/package.json"));
  assert.equal(p71.sha256, "f215b48279fda16c6f511c7856b43ecb7d31691794c8b3ab57df4f00865bb882");
  assert.equal(p71.bytes, 18815862);
  assert.equal(p73.sha256, "02f51942d46f196ccc5335596faf6e5bffaf28e4b28fe770bd1c1e183cd0d382");
  assert.equal(p73.bytes, 18856735);
  assert.equal(p76.sha256, "5acdad87d2bb5f076a004947677ee7809102274fdd145532ceabbf38ed6d2408");
  assert.equal(p76.bytes, 18876051);
  // Existing CH76 gates remain intact.
  const w76 = read(".github/workflows/ch76-qualified-combined.yml"), t = read(".github/workflows/test.yml");
  assert.match(w76, /ch76\/ci-package-gate\.js --prepare/); assert.match(w76, /ch76\/ci-package-gate\.js --check/);
  assert.match(t, /tests\/chamber-ch76\\\.test\\\.js/); assert.match(t, /node tools\/qa\/ch76\/ci-package-gate\.js --prepare/);
  // New CH84 dedicated workflow: preflight, isolated prepare, check, proof, artifact, focused tests.
  const w = read(".github/workflows/ch84-interrupt-safe-packages.yml");
  assert.match(w, /freebuff\/ch84-package-isolation-1219/);
  assert.match(w, /ch76\/pin-preflight\.js --fetch/);
  assert.match(w, /ch76\/ci-package-gate\.js --prepare/);
  assert.match(w, /ch76\/ci-package-gate\.js --check/);
  assert.match(w, /node tools\/qa\/ch84\/proof\.js/);
  assert.match(w, /republic-ch84-interrupt-safe-packages/);
  const pin = w.indexOf("Pin preflight"), prep = w.indexOf("--prepare"), chk = w.indexOf("--check"), proof = w.indexOf("tools/qa/ch84/proof.js"), up = w.indexOf("upload-artifact"), tests = w.indexOf("chamber-ch84.test.js");
  assert.ok(pin > 0 && prep > pin && chk > prep && proof > chk && up > proof && tests > up, "workflow step order");
  assert.doesNotMatch(w, /x-access-token|ghp_|github_pat_|Authorization:/);
});

test("CH84 proof evidence records failure, SIGKILL isolation, recovery, exact hashes and hosted equality", () => {
  const e = JSON.parse(read("docs/ch84/evidence.json"));
  assert.equal(e.schema, "republic-ch84-interruption-proof/1");
  for (const k of ["failureExitNonzero", "failureCleaned", "failureLiveUnchanged", "killedScratchIsolated", "killedLeftScratch", "killLiveUnchanged", "recoveryCleanupReported", "recoveryOk", "checkOk", "packagesReceiptMatch", "trackedDigestUnchanged"]) assert.equal(e.summary[k], true, "proof summary false: " + k);
  assert.equal(e.checks.interruption.scratchHasBaseSource, true);
  assert.equal(e.checks.interruption.liveStillCorrected, true);
  assert.deepEqual(e.checks.failure.scratchLeft, []);
  assert.deepEqual(e.checks.recovery.scratchLeft, []);
  assert.deepEqual(e.checks.recovery.worktreesLeft, []);
  assert.deepEqual(e.checks.recovery.trackedChanged, []);
  assert.equal(e.packages.ch71.actualSha256, "f215b48279fda16c6f511c7856b43ecb7d31691794c8b3ab57df4f00865bb882");
  assert.equal(e.packages.ch73.actualSha256, "02f51942d46f196ccc5335596faf6e5bffaf28e4b28fe770bd1c1e183cd0d382");
  assert.equal(e.packages.ch76.actualSha256, "5acdad87d2bb5f076a004947677ee7809102274fdd145532ceabbf38ed6d2408");
  assert.equal(e.packages.ch71.entries, 728); assert.equal(e.packages.ch73.entries, 733); assert.equal(e.packages.ch76.entries, 735);
  for (const k of ["ch71", "ch73", "ch76"]) {
    assert.equal(e.packages[k].receiptMatch, true, k + " receipt");
    assert.equal(e.packages[k].actualBytes, JSON.parse(read("docs/" + k + "/package.json")).bytes);
  }
});

test("CH84 scratch worktree test: live tree untouched, SIGKILL leaves only scratch, next cleanup removes it", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ch84-unit-"));
  let child = null, repo = path.join(tmp, "repo");
  try {
    const marker = path.join(tmp, "marker.json"), childFile = path.join(tmp, "child.js");
    fs.mkdirSync(path.join(repo, "tools/qa/comparison-v8_4_2"), { recursive: true });
    const git = args => cp.execFileSync("git", args, { cwd: repo, stdio: "ignore" });
    git(["init", "-q"]); git(["config", "user.email", "qa@example.invalid"]); git(["config", "user.name", "QA"]);
    const rel = "tools/qa/comparison-v8_4_2/chamber-ch58.css";
    fs.writeFileSync(path.join(repo, rel), "base\n");
    git(["add", "."]); git(["commit", "-q", "-m", "base"]);
    const head = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: repo }).toString().trim();
    const isoPath = require.resolve("../tools/qa/ch76/isolate");
    fs.writeFileSync(childFile, `"use strict";
const fs = require("fs"), iso = require(${JSON.stringify(isoPath)});
const h = iso.createScratch(${JSON.stringify(repo)}, { baseCommit: ${JSON.stringify(head)}, lfFiles: [${JSON.stringify(rel)}] });
fs.writeFileSync(h.worktree + ${JSON.stringify("/" + rel)}, "historical overlay\\n");
fs.writeFileSync(${JSON.stringify(marker)}, JSON.stringify({ pid: process.pid, worktree: h.worktree, repo: ${JSON.stringify(repo)} }));
setInterval(() => {}, 1000);
`);
    child = cp.spawn(process.execPath, [childFile], { stdio: "ignore" });
    let m = null;
    for (let i = 0; i < 200 && !m; i++) {
      if (fs.existsSync(marker)) { try { m = JSON.parse(fs.readFileSync(marker, "utf8")); } catch (e) {} }
      if (!m) await sleep(50);
    }
    assert.ok(m, "scratch child did not write its marker");
    assert.equal(fs.readFileSync(path.join(repo, rel), "utf8"), "base\n", "live tree changed while scratch was mutated");
    assert.equal(fs.readFileSync(path.join(m.worktree, rel), "utf8"), "historical overlay\n");
    assert.equal(fs.existsSync(path.join(m.worktree, ".git")), true);
    // A live owner is skipped, never removed.
    const live = iso.cleanupStale(repo);
    assert.equal(live.removed.length, 0); assert.equal(live.skipped.length, 1);
    const exitP = new Promise(resolve => child.on("exit", resolve));
    child.kill("SIGKILL");
    await exitP;
    child = null;
    await sleep(200);
    assert.equal(fs.readFileSync(path.join(repo, rel), "utf8"), "base\n", "live tree changed after SIGKILL");
    assert.equal(fs.existsSync(m.worktree), true, "scratch worktree should remain until the next cleanup");
    const cleaned = iso.cleanupStale(repo);
    assert.equal(cleaned.removed.length, 1, "stale scratch was not removed: " + JSON.stringify(cleaned));
    assert.equal(cleaned.failed.length, 0);
    assert.equal(fs.existsSync(path.dirname(m.worktree)), false, "scratch temp root left behind");
    assert.deepEqual(iso.listWorktrees(repo).map(p => path.resolve(p)), [path.resolve(repo)]);
    // LF guard fails closed on CRLF input.
    const bad = path.join(tmp, "crlf.txt");
    fs.writeFileSync(bad, "a\r\nb\r\n");
    assert.throws(() => iso.verifyLfFiles(tmp, ["crlf.txt"]), /CRLF/);
    fs.writeFileSync(bad, "a\nb\n");
    assert.equal(iso.verifyLfFiles(tmp, ["crlf.txt"]), true);
  } finally {
    if (child) { try { child.kill("SIGKILL"); } catch (e) {} }
    try { if (fs.existsSync(repo)) iso.cleanupStale(repo, { force: true }); } catch (e) {}
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
