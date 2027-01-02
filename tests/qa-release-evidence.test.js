"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { readAudit, parseLedger } = require("../tools/qa/lab/audit-ledger");
const { selectRun, verifyPackage } = require("../tools/qa/lab/release-evidence");

const sha = "a".repeat(40);

test("the dashboard reads one row for every canonical audit requirement", () => {
  const { requirements, baselineScores } = readAudit();
  assert.equal(requirements.length, 68);
  assert.equal(new Set(requirements.map(row => row.id)).size, 68);
  assert.ok(requirements.find(row => row.id === "R08").status.startsWith("Blocked"));
  assert.ok(requirements.find(row => row.id === "D09").owner.includes("Claude 2"));
  assert.deepEqual(baselineScores.find(x => x.label === "artwork"), { label: "artwork", score: 74 });
  assert.throws(() => parseLedger("| R01 | unstructured |"), /Invalid audit row/);
});

test("retrieval selects the exact staging push with a successful package job", () => {
  const release = { name: "release-build", status: "completed", conclusion: "success" };
  const right = { headSha: sha, headBranch: "chatgpt/next-acceptance-validation", event: "push", jobs: [release] };
  assert.equal(selectRun([
    { ...right, event: "pull_request" }, { ...right, headSha: "b".repeat(40) },
    { ...right, headBranch: "main" }, { ...right, jobs: [{ ...release, conclusion: "failure" }] }, right
  ], sha), right);
  assert.equal(selectRun([{ ...right, jobs: [] }], sha), null);
  assert.throws(() => selectRun([right], "abc"), /full lowercase commit SHA/);
});

test("retrieval rejects a stale revision and changed archive bytes", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-artifact-test-"));
  t.after(() => { for (const name of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, name)); fs.rmdirSync(dir); });
  const bytes = Buffer.from("504b030400", "hex");
  const checksum = crypto.createHash("sha256").update(bytes).digest("hex");
  fs.writeFileSync(path.join(dir, "REVISION.txt"), sha + "\n");
  fs.writeFileSync(path.join(dir, "SHA256SUMS"), checksum + "  dist/Federalis.zip\n");
  fs.writeFileSync(path.join(dir, "Federalis.zip"), bytes);
  assert.equal(verifyPackage(dir, sha).sha256, checksum);
  assert.throws(() => verifyPackage(dir, "b".repeat(40)), /revision mismatch/);
  fs.appendFileSync(path.join(dir, "Federalis.zip"), Buffer.from([1]));
  assert.throws(() => verifyPackage(dir, sha), /checksum/);
});
