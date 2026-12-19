#!/usr/bin/env node
"use strict";
// CH76 CI package gate. Only the shard that runs the package tests calls this script; other shards do no extra work.
// CH84: historical packaging now runs in a disposable detached worktree created outside the active checkout.
// The live checkout is never rewritten; the frozen CH65 -> CH68 -> CH71 -> CH73 chain is built from the exact
// pinned CH73 tree, its historical packages are checked against the pinned receipts, then the 16 corrected CH69/CH74
// runtime blobs are overlaid in the scratch tree to build dist/ChamberV850 and the CH76 package. The scratch worktree
// is forced to LF and POSIX package ordering so Windows and Linux produce byte-identical canonical packages.
// Usage: node tools/qa/ch76/ci-package-gate.js --prepare
//        node tools/qa/ch76/ci-package-gate.js --check
// --prepare: explicitly fetches/verifies exact pins fail-closed, cleans stale interrupted scratch worktrees, builds
//            the genuine CH65 -> CH68 -> CH71 -> CH73 historical chain in the scratch worktree, verifies CH71/CH73
//            against the committed receipts, overlays all corrected runtime sources in the scratch tree, builds and
//            packages CH76, verifies it against the committed receipt, then publishes dist outputs to ROOT/dist.
// --check:   fails closed unless the recorded package receipts match real package ZIP files.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { verifyPackage, ensureAncestry } = require("./gate-lib");
const { cleanupStale, createScratch, ensureBaseTreeBlobs } = require("./isolate");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const mode = process.argv.includes("--prepare") ? "prepare" : process.argv.includes("--check") ? "check" : null;
if (!mode) { console.error("usage: node tools/qa/ch76/ci-package-gate.js --prepare|--check"); process.exit(2); }
const fail = m => { console.error("PACKAGE GATE: " + m); process.exit(1); };
const BASE_CH73 = "0083e09ecdfc7b814cdbf8e7ca2107d84df38b62";
// Every production runtime file changed by the CH69+CH74 delta. Historical V8.4/CH65 builders expect the pinned
// CH73 source for office.js/career.js and the source-integrity manifest; CH76 therefore builds the frozen CH65->CH73
// chain in the pinned CH73 scratch tree, then overlays all 16 corrected blobs in the same scratch tree for V850.
const CORRECTED_SOURCES = [
  "src/alliance.js", "src/art.js", "src/courts.js", "src/econ.js", "src/economy.js", "src/energy.js", "src/exec.js",
  "src/justice.js", "src/lg-floor.css", "src/office.js", "src/policy.js", "src/politics.js", "src/sim.js",
  "src/stories.js", "src/story.js", "src/util.js"
];
const buildEnv = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "echo" };
const run = (cmd, args, opts = {}) => {
  const r = cp.spawnSync(cmd, args, { cwd: opts.cwd || ROOT, stdio: "inherit", env: { ...buildEnv, ...(opts.env || {}) } });
  if (r.error) throw new Error(cmd + " " + args.join(" ") + ": " + r.error.message);
  if (r.status !== 0) throw new Error(cmd + " " + args.join(" ") + " exited " + r.status);
};
const py = (() => {
  const env = process.env.PYTHON; if (env) return env;
  for (const c of ["python3", "python"]) {
    const r = cp.spawnSync(c, ["--version"], { cwd: ROOT, stdio: "ignore" });
    if (!r.error && r.status === 0) return c;
  }
  fail("Python 3 is required to build/package");
})();
function checkOne(dir) {
  const recPath = path.join(ROOT, "docs", dir, "package.json");
  if (!fs.existsSync(recPath)) throw new Error("missing package receipt docs/" + dir + "/package.json");
  const rec = JSON.parse(fs.readFileSync(recPath, "utf8"));
  return verifyPackage(ROOT, rec.zip, rec.sha256, rec.bytes);
}
function receipt(dir) {
  const recPath = path.join(ROOT, "docs", dir, "package.json");
  if (!fs.existsSync(recPath)) throw new Error("missing package receipt docs/" + dir + "/package.json");
  return JSON.parse(fs.readFileSync(recPath, "utf8"));
}
// CH84 test-only failpoints: keep the stage name in the error/marker only; off unless explicitly requested.
function stage(name, scratch) {
  if (process.env.CH76_GATE_TEST_FAIL === name) throw new Error("CH76 test failpoint at stage " + name);
  if (process.env.CH76_GATE_TEST_HOLD === name) {
    const markerPath = process.env.CH76_GATE_TEST_MARKER;
    if (markerPath) fs.writeFileSync(markerPath, JSON.stringify({ stage: name, pid: process.pid, worktree: scratch && scratch.worktree, root: ROOT, at: new Date().toISOString() }) + "\n");
    const ia = new Int32Array(new SharedArrayBuffer(4));
    while (true) Atomics.wait(ia, 0, 0, 1000);
  }
}
function copyTree(src, dst) {
  const st = fs.lstatSync(src);
  fs.rmSync(dst, { recursive: true, force: true });
  if (st.isDirectory()) fs.cpSync(src, dst, { recursive: true });
  else fs.copyFileSync(src, dst);
}
function publishDist(scratch) {
  const srcDist = path.join(scratch.worktree, "dist"), dstDist = path.join(ROOT, "dist");
  fs.mkdirSync(dstDist, { recursive: true });
  for (const name of fs.readdirSync(srcDist)) copyTree(path.join(srcDist, name), path.join(dstDist, name));
}
function prepare() {
  ensureAncestry(ROOT);
  run(process.execPath, ["tools/qa/ch76/pin-preflight.js", "--fetch"]);
  const baseBlobs = ensureBaseTreeBlobs(ROOT, BASE_CH73);
  if (baseBlobs.fetched) console.log("PACKAGE-GATE BASE BLOBS: acquired " + baseBlobs.fetched + " base CH73 tree blob(s) for scratch checkout");
  const stale = cleanupStale(ROOT);
  if (stale.removed.length) console.log("PACKAGE-GATE CLEANUP: removed " + stale.removed.length + " stale scratch worktree(s)");
  const scratch = createScratch(ROOT, { baseCommit: BASE_CH73 });
  const wt = scratch.worktree;
  const onSig = sig => { try { scratch.cleanup(); } catch (e) {} process.exit(sig === "SIGINT" ? 130 : 143); };
  process.once("SIGINT", onSig); process.once("SIGTERM", onSig);
  let primary = null, cleanupErr = null;
  try {
    stage("scratch-created", scratch);
    const runIn = (cmd, args, opts = {}) => run(cmd, args, { ...opts, cwd: wt });
    // 1) Build the frozen historical chain on the exact pinned CH73 tree inside the disposable worktree.
    runIn(process.execPath, ["tools/package.js"]);
    for (const b of ["comparison-v8_4", "comparison-v8_4_1", "comparison-v8_4_2"]) runIn(py, ["tools/qa/" + b + "/build.py"]);
    runIn(process.execPath, ["tools/qa/ch65/build.js", "--force"]);
    runIn(process.execPath, ["tools/qa/ch68/build.js", "--force"]);
    runIn(process.execPath, ["tools/qa/ch71/build.js", "--force"]);
    runIn(process.execPath, ["tools/qa/ch73/build.js", "--force"]);
    // Pinned historical packagers run unmodified under a POSIX path-order wrapper so Windows matches Linux bytes.
    const posixRunner = path.join(ROOT, "tools/qa/ch76/posix_package_runner.py");
    runIn(py, [posixRunner, "tools/qa/ch71/package.py"]);
    runIn(py, [posixRunner, "tools/qa/ch73/package.py"]);
    // Historical package integrity: generated CH71/CH73 ZIPs must match the committed receipts byte-for-byte.
    const r71 = receipt("ch71"), r73 = receipt("ch73");
    verifyPackage(wt, r71.zip, r71.sha256, r71.bytes);
    verifyPackage(wt, r73.zip, r73.sha256, r73.bytes);
    stage("historical-built", scratch);
    // 2) Bring the current CH76 tooling into the scratch tree and overlay the 16 corrected runtime blobs there.
    //    The live checkout is read only; nothing in ROOT/src or ROOT/docs is written.
    copyTree(path.join(ROOT, "tools/qa/ch76"), path.join(wt, "tools/qa/ch76"));
    for (const rel of CORRECTED_SOURCES) {
      const data = fs.readFileSync(path.join(ROOT, rel));
      const lf = Buffer.from(data.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
      fs.writeFileSync(path.join(wt, rel), lf);
    }
    runIn(process.execPath, ["tools/qa/ch76/build.js", "--force"]);
    runIn(py, ["tools/qa/ch76/package.py"]);
    const r76 = receipt("ch76");
    verifyPackage(wt, r76.zip, r76.sha256, r76.bytes);
    const generatedMan = JSON.parse(fs.readFileSync(path.join(wt, "docs/ch76/manifest.json"), "utf8"));
    const pinnedMan = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch76/manifest.json"), "utf8"));
    if (JSON.stringify(generatedMan) !== JSON.stringify(pinnedMan)) throw new Error("generated CH76 manifest differs from the committed manifest");
    stage("ch76-built", scratch);
    // 3) Publish the generated dist outputs from the scratch tree to ROOT/dist only after every check passed.
    publishDist(scratch);
    stage("published", scratch);
    const a = checkOne("ch71"), b = checkOne("ch73"), c = checkOne("ch76");
    console.log("PACKAGE-GATE PREPARED: CH71 " + a.bytes + " bytes " + a.sha256.slice(0, 12) + "; CH73 " + b.bytes + " bytes " + b.sha256.slice(0, 12) + "; CH76 " + c.bytes + " bytes " + c.sha256.slice(0, 12));
  } catch (e) { primary = e; }
  finally {
    process.removeListener("SIGINT", onSig); process.removeListener("SIGTERM", onSig);
    try {
      const res = scratch.cleanup();
      if (!res.removed) cleanupErr = new Error("scratch cleanup incomplete: " + scratch.dir);
    } catch (e) { cleanupErr = new Error("scratch cleanup failed: " + e.message); }
  }
  if (primary) throw primary;
  if (cleanupErr) throw cleanupErr;
}
if (mode === "check") {
  try {
    const a = checkOne("ch71"), b = checkOne("ch73"), c = checkOne("ch76");
    console.log("PACKAGE-GATE OK: CH71 " + a.bytes + " bytes " + a.sha256.slice(0, 12) + "; CH73 " + b.bytes + " bytes " + b.sha256.slice(0, 12) + "; CH76 " + c.bytes + " bytes " + c.sha256.slice(0, 12));
  } catch (e) { fail(e.message); }
  process.exit(0);
}
try { prepare(); } catch (e) { fail(e.message); }
