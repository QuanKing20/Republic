#!/usr/bin/env node
"use strict";
// CH84 interruption/isolation proof. Runs the real CH76 package gate on this checkout:
//   1) deliberate failure at a mid-stage failpoint (finally cleanup must remove the scratch tree),
//   2) SIGKILL while the historical chain is already built in the scratch worktree,
//   3) recovery prepare (stale scratch cleanup + full success + --check),
//   4) exact tracked-file hashes before/after and canonical package inventory/hash verification.
// Usage: node tools/qa/ch84/proof.js [--out=docs/ch84/evidence.json]
// Optional HOSTED_DIR=<extracted hosted artifact dist dir> records exact byte/entry equality with the hosted ZIPs.
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process"), crypto = require("crypto");
const { cleanupStale, listWorktrees, SCRATCH_PREFIX } = require("../ch76/isolate");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const BASE = "0083e09ecdfc7b814cdbf8e7ca2107d84df38b62";
const GATE = path.join(ROOT, "tools/qa/ch76/ci-package-gate.js");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const argOut = process.argv.find(a => a.startsWith("--out="));
const OUT = path.resolve(ROOT, argOut ? argOut.slice(6) : "docs/ch84/evidence.json");
const EVIDENCE_REL = "docs/ch84/evidence.json";
const gitStatus = () => cp.execFileSync("git", ["status", "--porcelain"], { cwd: ROOT }).toString("utf8").split(/\r?\n/).filter(l => l && !l.includes(EVIDENCE_REL)).join("\n");
function trackedHashes() {
  const files = cp.execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }).toString("utf8").split("\0").filter(f => f && f !== EVIDENCE_REL).sort();
  const out = {};
  for (const f of files) {
    const p = path.join(ROOT, f);
    out[f] = fs.existsSync(p) ? sha(fs.readFileSync(p)) : null;
  }
  return { files, count: files.length, map: out, digest: sha(Buffer.from(files.map(f => f + ":" + out[f]).join("\n"), "utf8")) };
}
function diffHashes(a, b) {
  const changed = [];
  for (const f of a.files) if (a.map[f] !== b.map[f]) changed.push(f);
  return changed;
}
function scratchDirs() {
  const dirs = [];
  for (const name of fs.readdirSync(os.tmpdir())) {
    if (!name.startsWith(SCRATCH_PREFIX)) continue;
    const dir = path.join(os.tmpdir(), name), mp = path.join(dir, ".republic-ch76-scratch.json");
    try { const m = JSON.parse(fs.readFileSync(mp, "utf8")); if (path.resolve(m.repo) === ROOT) dirs.push(dir); } catch (e) {}
  }
  return dirs.sort();
}
function scratchWorktrees() {
  return listWorktrees(ROOT).filter(p => path.resolve(path.dirname(p)).includes(SCRATCH_PREFIX));
}
function runGate(args, env = {}) {
  const t0 = Date.now();
  const r = cp.spawnSync(process.execPath, [GATE, ...args], { cwd: ROOT, env: { ...process.env, ...env }, encoding: "utf8", timeout: 600000, maxBuffer: 64 * 1024 * 1024 });
  const tail = s => { s = s || ""; return s.length > 6000 ? "[trimmed]\n" + s.slice(-6000) : s; };
  const gateLines = String(r.stdout || "").split(/\r?\n/).filter(l => l.startsWith("PACKAGE-GATE"));
  return { status: r.status, signal: r.signal, ms: Date.now() - t0, stdout: tail(r.stdout), stderr: tail(r.stderr), gateLines };
}
function zipInventory(buf) {
  const entries = []; let p = 0;
  while (p + 30 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const flags = buf.readUInt16LE(p + 6), method = buf.readUInt16LE(p + 8);
    if (flags & 8) throw new Error("ZIP entry uses data descriptor");
    if (method !== 0) throw new Error("ZIP entry is not STORED");
    const cs = buf.readUInt32LE(p + 18), nl = buf.readUInt16LE(p + 26), el = buf.readUInt16LE(p + 28);
    const name = buf.toString("utf8", p + 30, p + 30 + nl), start = p + 30 + nl + el;
    if (start + cs > buf.length) throw new Error("truncated ZIP entry " + name);
    const data = buf.subarray(start, start + cs);
    entries.push({ name, bytes: cs, sha256: sha(data) }); p = start + cs;
  }
  return entries;
}
function packageEvidence(dir, hostedDir) {
  const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "docs", dir, "package.json"), "utf8"));
  const z = path.join(ROOT, rec.zip), buf = fs.readFileSync(z), inv = zipInventory(buf);
  const out = {
    receiptZip: rec.zip, expectedSha256: rec.sha256, expectedBytes: rec.bytes,
    actualSha256: sha(buf), actualBytes: buf.length, receiptMatch: sha(buf) === rec.sha256 && buf.length === rec.bytes,
    entries: inv.length, receiptEntries: rec.entries != null ? rec.entries : null,
    inventoryDigest: sha(Buffer.from(inv.map(e => e.name + ":" + e.sha256).join("\n"), "utf8"))
  };
  if (hostedDir) {
    const hz = path.join(hostedDir, path.basename(rec.zip));
    if (fs.existsSync(hz)) {
      const hb = fs.readFileSync(hz), hi = zipInventory(hb);
      const same = inv.length === hi.length && inv.every((e, i) => e.name === hi[i].name && e.sha256 === hi[i].sha256);
      out.hosted = { reference: "extracted hosted CH76 artifact dist (run 50509001366 / 50507769252)", zipSha256: sha(hb), byteEqual: hb.equals(buf), entriesEqual: same, inventoryDigest: sha(Buffer.from(hi.map(e => e.name + ":" + e.sha256).join("\n"), "utf8")) };
    }
  }
  return out;
}
async function main() {
  const before = trackedHashes();
  const beforeStatus = gitStatus();
  const head = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT }).toString("utf8").trim();
  const staleBefore = cleanupStale(ROOT);
  if (staleBefore.removed.length || staleBefore.failed.length) throw new Error("expected no pre-existing scratch worktrees before proof: " + JSON.stringify(staleBefore));
  const evidence = {
    schema: "republic-ch84-interruption-proof/1",
    generatedAt: new Date().toISOString(),
    host: { platform: process.platform, arch: process.arch, node: process.version, python: process.env.PYTHON || "python" },
    baseline: { head, trackedFiles: before.count, trackedDigest: before.digest, status: beforeStatus.split(/\r?\n/).filter(Boolean) },
    checks: {}
  };
  let proofTmp = null, markerPath = null;
  try {
    // 1) Deliberate mid-stage failure: finally cleanup must remove scratch and leave the live checkout untouched.
    evidence.checks.failure = runGate(["--prepare"], { CH76_GATE_TEST_FAIL: "scratch-created" });
    evidence.checks.failure.exitNonzero = evidence.checks.failure.status !== 0;
    evidence.checks.failure.failpointReported = /CH76 test failpoint at stage scratch-created/.test(evidence.checks.failure.stderr + evidence.checks.failure.stdout);
    evidence.checks.failure.scratchLeft = scratchDirs();
    evidence.checks.failure.worktreesLeft = scratchWorktrees();
    const afterFailure = trackedHashes();
    evidence.checks.failure.trackedChanged = diffHashes(before, afterFailure);

    // 2) Forced termination (SIGKILL) after the historical chain and CH71/CH73 ZIP verification, before CH76 overlay.
    proofTmp = fs.mkdtempSync(path.join(os.tmpdir(), "republic-ch84-proof-"));
    markerPath = path.join(proofTmp, "stage.json");
    const childT0 = Date.now();
    const child = cp.spawn(process.execPath, [GATE, "--prepare"], { cwd: ROOT, env: { ...process.env, CH76_GATE_TEST_HOLD: "historical-built", CH76_GATE_TEST_MARKER: markerPath }, stdio: ["ignore", "pipe", "pipe"] });
    let childOut = "", childErr = "";
    child.stdout.on("data", d => { childOut += d.toString(); });
    child.stderr.on("data", d => { childErr += d.toString(); });
    const exitP = new Promise(resolve => child.on("exit", (code, signal) => resolve({ code, signal })));
    let marker = null;
    for (let i = 0; i < 900 && !marker; i++) {
      if (fs.existsSync(markerPath)) { try { marker = JSON.parse(fs.readFileSync(markerPath, "utf8")); } catch (e) {} }
      if (!marker) await sleep(200);
    }
    if (!marker) { child.kill("SIGKILL"); throw new Error("hold failpoint did not produce a marker: " + childErr.slice(-500)); }
    const markerMs = Date.now() - childT0;
    const scratchWt = marker.worktree;
    const lf = b => sha(Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"), "utf8"));
    const baseUtil = cp.execFileSync("git", ["show", BASE + ":src/util.js"], { cwd: ROOT });
    const scratchUtilRaw = fs.existsSync(path.join(scratchWt, "src/util.js")) ? fs.readFileSync(path.join(scratchWt, "src/util.js")) : null;
    const liveUtil = fs.readFileSync(path.join(ROOT, "src/util.js"));
    const duringHash = trackedHashes();
    evidence.checks.interruption = {
      stage: marker.stage, pid: marker.pid, markerMs, scratchWorktree: scratchWt,
      scratchUtilLfSha256: scratchUtilRaw ? lf(scratchUtilRaw) : null,
      baseCh73UtilLfSha256: lf(baseUtil), liveUtilLfSha256: lf(liveUtil),
      scratchHasBaseSource: !!scratchUtilRaw && lf(scratchUtilRaw) === lf(baseUtil),
      liveStillCorrected: lf(liveUtil) === "c200f5bdc9ba74fccfe165401807f8d883ae9562abc8f379ab5b15692d59f576",
      liveTrackedChangedWhilePaused: diffHashes(before, duringHash),
      scratchExists: fs.existsSync(scratchWt), scratchListed: scratchWorktrees().some(p => path.resolve(p) === path.resolve(scratchWt))
    };
    child.kill("SIGKILL");
    const exit = await exitP;
    evidence.checks.interruption.termination = { code: exit.code, signal: exit.signal, totalMs: Date.now() - childT0 };
    await sleep(500);
    const afterKill = trackedHashes();
    evidence.checks.interruption.trackedChangedAfterKill = diffHashes(before, afterKill);
    evidence.checks.interruption.scratchLeftAfterKill = scratchDirs();
    evidence.checks.interruption.worktreesLeftAfterKill = scratchWorktrees();

    // 3) Recovery: the next prepare cleans the stale worktree and completes; --check must pass.
    evidence.checks.recovery = runGate(["--prepare"]);
    evidence.checks.recovery.cleanupReported = (evidence.checks.recovery.gateLines || []).some(l => /PACKAGE-GATE CLEANUP: removed 1 stale scratch worktree\(s\)/.test(l));
    evidence.checks.recovery.scratchLeft = scratchDirs();
    evidence.checks.recovery.worktreesLeft = scratchWorktrees();
    evidence.checks.check = runGate(["--check"]);
    const afterRecovery = trackedHashes();
    evidence.checks.recovery.trackedChanged = diffHashes(before, afterRecovery);
    const afterStatus = gitStatus();
    evidence.checks.recovery.statusUnchanged = afterStatus === beforeStatus;

    // 4) Historical package integrity and (when provided) exact hosted artifact comparison.
    const hostedDir = process.env.HOSTED_DIR || null;
    evidence.packages = {
      ch71: packageEvidence("ch71", hostedDir),
      ch73: packageEvidence("ch73", hostedDir),
      ch76: packageEvidence("ch76", hostedDir)
    };
    evidence.summary = {
      failureExitNonzero: evidence.checks.failure.exitNonzero,
      failureCleaned: !evidence.checks.failure.scratchLeft.length && !evidence.checks.failure.worktreesLeft.length,
      failureLiveUnchanged: !evidence.checks.failure.trackedChanged.length,
      killedScratchIsolated: evidence.checks.interruption.scratchHasBaseSource && evidence.checks.interruption.liveStillCorrected && !evidence.checks.interruption.liveTrackedChangedWhilePaused.length,
      killedLeftScratch: evidence.checks.interruption.scratchLeftAfterKill.length === 1,
      killLiveUnchanged: !evidence.checks.interruption.trackedChangedAfterKill.length,
      recoveryCleanupReported: evidence.checks.recovery.cleanupReported,
      recoveryOk: evidence.checks.recovery.status === 0 && !evidence.checks.recovery.scratchLeft.length && !evidence.checks.recovery.worktreesLeft.length && !evidence.checks.recovery.trackedChanged.length && evidence.checks.recovery.statusUnchanged,
      checkOk: evidence.checks.check.status === 0,
      packagesReceiptMatch: Object.values(evidence.packages).every(p => p.receiptMatch),
      packagesHostedEqual: hostedDir ? Object.values(evidence.packages).every(p => p.hosted && p.hosted.byteEqual && p.hosted.entriesEqual) : null,
      trackedDigestUnchanged: before.digest === afterRecovery.digest
    };
    if (!Object.entries(evidence.summary).every(([k, v]) => v === true || v === null)) throw new Error("proof checks failed: " + JSON.stringify(evidence.summary));
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(evidence, null, 2) + "\n");
    fs.rmSync(proofTmp, { recursive: true, force: true });
    console.log(JSON.stringify({ ok: true, out: path.relative(ROOT, OUT), summary: evidence.summary, timings: { failureMs: evidence.checks.failure.ms, markerMs, recoveryMs: evidence.checks.recovery.ms, interruptedTotalMs: evidence.checks.interruption.termination.totalMs } }, null, 2));
  } finally {
    try { cleanupStale(ROOT, { force: true }); } catch (e) {}
    if (fs.existsSync(markerPath)) fs.rmSync(markerPath, { force: true });
    try { if (fs.existsSync(proofTmp)) fs.rmSync(proofTmp, { recursive: true, force: true }); } catch (e) {}
  }
}
main().catch(e => { console.error("CH84 PROOF FAILED: " + (e && e.stack || e)); process.exit(1); });
