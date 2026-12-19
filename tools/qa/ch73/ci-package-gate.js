#!/usr/bin/env node
"use strict";
// CH73 CI package gate. Only the shard that runs the package tests calls this script; other shards do no extra work.
// Usage: node tools/qa/ch73/ci-package-gate.js --prepare
//        node tools/qa/ch73/ci-package-gate.js --check
// --prepare: explicitly fetches/verifies exact pins fail-closed, builds the genuine CH65 -> CH68 -> CH71 -> CH73
//            chain and produces the CH71 and CH73 ZIP packages (skipping an already-verified matching ZIP).
// --check:   fails closed unless the recorded package receipts match real package ZIP files.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { verifyPackage, ensureAncestry } = require("./gate-lib");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const mode = process.argv.includes("--prepare") ? "prepare" : process.argv.includes("--check") ? "check" : null;
if (!mode) { console.error("usage: node tools/qa/ch73/ci-package-gate.js --prepare|--check"); process.exit(2); }
const fail = m => { console.error("PACKAGE GATE: " + m); process.exit(1); };
const run = (cmd, args) => {
  const r = cp.spawnSync(cmd, args, { cwd: ROOT, stdio: "inherit", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  if (r.error) fail(cmd + " " + args.join(" ") + ": " + r.error.message);
  if (r.status !== 0) fail(cmd + " " + args.join(" ") + " exited " + r.status);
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
if (mode === "check") {
  let a, b;
  try { a = checkOne("ch71"); b = checkOne("ch73"); } catch (e) { fail(e.message); }
  console.log("PACKAGE-GATE OK: CH71 " + a.bytes + " bytes " + a.sha256.slice(0, 12) + "; CH73 " + b.bytes + " bytes " + b.sha256.slice(0, 12));
  process.exit(0);
}
try { ensureAncestry(ROOT); } catch (e) { fail(e.message); }
run(process.execPath, ["tools/qa/ch73/pin-preflight.js", "--fetch"]);
run(process.execPath, ["tools/package.js"]);
for (const b of ["comparison-v8_4", "comparison-v8_4_1", "comparison-v8_4_2"]) run(py, ["tools/qa/" + b + "/build.py"]);
run(process.execPath, ["tools/qa/ch65/build.js", "--force"]);
run(process.execPath, ["tools/qa/ch68/build.js", "--force"]);
run(process.execPath, ["tools/qa/ch71/build.js", "--force"]);
run(process.execPath, ["tools/qa/ch73/build.js", "--force"]);
// Reuse a verified CH71 ZIP when present; otherwise rebuild it genuinely from the CH71 layer.
let ch71ok = false; try { checkOne("ch71"); ch71ok = true; } catch (e) { ch71ok = false; }
if (!ch71ok) run(py, ["tools/qa/ch71/package.py"]);
run(py, ["tools/qa/ch73/package.py"]);
let a, b;
try { a = checkOne("ch71"); b = checkOne("ch73"); } catch (e) { fail(e.message); }
console.log("PACKAGE-GATE PREPARED: CH71 " + a.bytes + " bytes " + a.sha256.slice(0, 12) + "; CH73 " + b.bytes + " bytes " + b.sha256.slice(0, 12));
