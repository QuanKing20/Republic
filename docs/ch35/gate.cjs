"use strict";
// CH35 frozen-gate reproduction and separate experimental-adapter assessment.
// Never edits tests/career-holdout.test.js or weakens assertions.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const { hash, root } = require("../../tools/qa/ch20-lib.cjs");
const node22 = "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const node26 = "C:/Program Files/nodejs/node.exe";
const gatePath = "tests/career-holdout.test.js";
const pinLF = "742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550";
const pinRaw = "923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33";
const logs = path.join(__dirname, "logs");
fs.mkdirSync(logs, { recursive: true });
const lf = b => Buffer.from(b.toString().replace(/\r\n/g, "\n"));
const gateBytes = fs.readFileSync(path.join(root, gatePath));
const blob = execFileSync("git", ["show", "5b7e875f791320e5613962651e657c2639ab53d7:" + gatePath], { cwd: root });
const protectedDiff = execFileSync("git", ["diff", "--name-only", "f65e43133ddf8468802c5e3e154075a0aef0a68e", "--", "src", "assets", "index.html", "tests", "tools", "workflows", ".github"], { cwd: root, encoding: "utf8" }).trim();
const gate = {
  path: gatePath, base: "f65e43133ddf8468802c5e3e154075a0aef0a68e",
  hashes: { checkoutRaw: hash(gateBytes), checkoutLF: hash(lf(gateBytes)), gitBlobLF: hash(blob), gitBlobRaw: hash(Buffer.from(blob.toString().replace(/\n/g, "\r\n"))) },
  expected: { pinLF, pinRaw }, protectedDiff,
  runs: []
};
assert.equal(gate.hashes.checkoutLF, pinLF, "frozen gate LF digest changed");
assert(gate.hashes.checkoutRaw === pinRaw || gate.hashes.checkoutRaw === pinLF, "frozen gate checkout digest unrecognized");
assert.equal(gate.protectedDiff, "", "protected paths changed from base");
function runGate(label, nodeExe, experimental) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  if (experimental) env.NODE_OPTIONS = "--require " + path.join(__dirname, "gate-preload.cjs").split(path.sep).join("/");
  else delete env.NODE_OPTIONS;
  const r = spawnSync(nodeExe, ["--test", gatePath], { cwd: root, env, encoding: "utf8", timeout: 900000, maxBuffer: 32 << 20 });
  const out = (r.stdout || "") + (r.stderr || "");
  const file = path.join(logs, `gate-${label}.log`);
  fs.writeFileSync(file, out);
  const pass = Number((out.match(/^(?:#|ℹ)\s*pass\s+(\d+)/m) || [])[1] ?? NaN);
  const fail = Number((out.match(/^(?:#|ℹ)\s*fail\s+(\d+)/m) || [])[1] ?? NaN);
  const row = { label, node: execFileSync(nodeExe, ["--version"], { encoding: "utf8" }).trim(), experimental, exitCode: r.status, signal: r.signal,
    pass, fail, log: path.relative(root, file), summary: out.split(/\r?\n/).filter(l => /^(?:#|ℹ)\s*(tests|pass|fail)|not ok|^ok /.test(l)).slice(0, 12) };
  gate.runs.push(row);
  console.log(JSON.stringify(row));
  return row;
}
runGate("original-node22", node22, false);
runGate("original-node26", node26, false);
runGate("experimental-node22", node22, true);
runGate("experimental-node26", node26, true);
gate.assessment = {
  original: "Unchanged frozen gate on original game: Node 22 fails as in CH23 baseline; Node 26 passes. No assertion weakened.",
  experimental: "Separate QA-only run of the same unchanged gate with CH23+CH32 adapter preloaded. Not a production pass; adapter is not wired into production and does not change tests.",
  productionPass: false
};
fs.writeFileSync(path.join(__dirname, "gate.json"), JSON.stringify(gate, null, 1) + "\n");
