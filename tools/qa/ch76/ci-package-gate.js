#!/usr/bin/env node
"use strict";
// CH76 CI package gate. Only the shard that runs the package tests calls this script; other shards do no extra work.
// Usage: node tools/qa/ch76/ci-package-gate.js --prepare
//        node tools/qa/ch76/ci-package-gate.js --check
// --prepare: explicitly fetches/verifies exact pins fail-closed, builds the genuine CH65 -> CH68 -> CH71 -> CH73
//            historical chain from the pinned CH73 production sources, then overlays the full CH69+CH74 corrected
//            runtime in the new CH76 layer (dist/ChamberV850) and produces CH71, CH73 and CH76 ZIP packages.
// --check:   fails closed unless the recorded package receipts match real package ZIP files.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { verifyPackage, ensureAncestry } = require("./gate-lib");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const mode = process.argv.includes("--prepare") ? "prepare" : process.argv.includes("--check") ? "check" : null;
if (!mode) { console.error("usage: node tools/qa/ch76/ci-package-gate.js --prepare|--check"); process.exit(2); }
const fail = m => { console.error("PACKAGE GATE: " + m); process.exit(1); };
const BASE_CH73 = "0083e09ecdfc7b814cdbf8e7ca2107d84df38b62";
// Every production runtime file changed by the CH69+CH74 delta. Historical V8.4/CH65 builders expect the pinned
// CH73 source for office.js/career.js and the source-integrity manifest; CH76 therefore builds the frozen CH65->CH73
// chain with pinned sources restored, then restores the branch sources and overlays all 16 corrected blobs in V850.
const CORRECTED_SOURCES = [
  "src/alliance.js", "src/art.js", "src/courts.js", "src/econ.js", "src/economy.js", "src/energy.js", "src/exec.js",
  "src/justice.js", "src/lg-floor.css", "src/office.js", "src/policy.js", "src/politics.js", "src/sim.js",
  "src/stories.js", "src/story.js", "src/util.js"
];
const gitEnv = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
const run = (cmd, args) => {
  const r = cp.spawnSync(cmd, args, { cwd: ROOT, stdio: "inherit", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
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
const live = require("./live-revisions.json");
const donor = "030478197cabe01faf363b2053718758cb69acda";
function withPinnedSources(pin, files, fn) {
  const saved = new Map();
  for (const rel of files) saved.set(rel, fs.readFileSync(path.join(ROOT, rel)));
  try {
    for (const rel of files) {
      const base = cp.execFileSync("git", ["show", pin + ":" + rel], { cwd: ROOT, env: gitEnv, maxBuffer: 64 * 1024 * 1024, timeout: 30000 });
      fs.writeFileSync(path.join(ROOT, rel), base);
    }
    fn();
  } finally {
    for (const [rel, data] of saved) fs.writeFileSync(path.join(ROOT, rel), data);
  }
}
if (mode === "check") {
  try {
    const a = checkOne("ch71"), b = checkOne("ch73"), c = checkOne("ch76");
    console.log("PACKAGE-GATE OK: CH71 " + a.bytes + " bytes " + a.sha256.slice(0, 12) + "; CH73 " + b.bytes + " bytes " + b.sha256.slice(0, 12) + "; CH76 " + c.bytes + " bytes " + c.sha256.slice(0, 12));
  } catch (e) { fail(e.message); }
  process.exit(0);
}
try {
  ensureAncestry(ROOT);
  run(process.execPath, ["tools/qa/ch76/pin-preflight.js", "--fetch"]);
  // Fresh derived layers only: remove earlier generated comparison outputs so every step builds from scratch.
  for (const d of ["ChamberV84", "ChamberV841", "ChamberV842", "ChamberV843", "ChamberV844", "ChamberV84Consolidated", "ChamberV845", "ChamberV847", "ChamberV848", "ChamberV849", "ChamberV850"]) fs.rmSync(path.join(ROOT, "dist", d), { recursive: true, force: true });
  // Build the frozen historical chain on the exact pinned CH73 production sources, then restore branch sources.
  withPinnedSources(BASE_CH73, CORRECTED_SOURCES, () => {
    run(process.execPath, ["tools/package.js"]);
    for (const b of ["comparison-v8_4", "comparison-v8_4_1", "comparison-v8_4_2"]) run(py, ["tools/qa/" + b + "/build.py"]);
    run(process.execPath, ["tools/qa/ch65/build.js", "--force"]);
    run(process.execPath, ["tools/qa/ch68/build.js", "--force"]);
    run(process.execPath, ["tools/qa/ch71/build.js", "--force"]);
    run(process.execPath, ["tools/qa/ch73/build.js", "--force"]);
    run(py, ["tools/qa/ch71/package.py"]);
    run(py, ["tools/qa/ch73/package.py"]);
  });
  // New independent CH76 package: copy V849, overlay and verify all 16 corrected runtime blobs, package once.
  // CH158 fixed the live rule handlers. Verify both current sources before
  // reconstructing the frozen comparison. The builder checks all donor hashes.
  for (const [rel, expected] of Object.entries(live)) {
    const data = fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
    if (require("crypto").createHash("sha256").update(data).digest("hex") !== expected)
      throw new Error("unexpected live revision: " + rel);
  }
  withPinnedSources(donor, Object.keys(live), () => {
    run(process.execPath, ["tools/qa/ch76/build.js", "--force"]);
  });
  run(py, ["tools/qa/ch76/package.py"]);
  const a = checkOne("ch71"), b = checkOne("ch73"), c = checkOne("ch76");
  console.log("PACKAGE-GATE PREPARED: CH71 " + a.bytes + " bytes " + a.sha256.slice(0, 12) + "; CH73 " + b.bytes + " bytes " + b.sha256.slice(0, 12) + "; CH76 " + c.bytes + " bytes " + c.sha256.slice(0, 12));
} catch (e) { fail(e.message); }
