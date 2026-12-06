// Claude 2 QA lane (issue #65): review packets must reach reviewers without GitHub artifact downloads. The exporter prints checksummed
// chunks into a job log and the fetcher rebuilds them; any damaged, missing or unsafe piece must be refused.
const test = require("node:test"), assert = require("node:assert/strict"), cp = require("node:child_process"), path = require("node:path");
test("review packet delivery: round trip, damaged chunk, missing chunk, unsafe archive path and resumable batches", () => {
  const out = cp.execFileSync("node", [path.join(__dirname, "../tools/qa/review-packets.js"), "--self-test"], { encoding: "utf8" });
  assert.match(out, /self-test passed/);
});
test("the export workflow names exact pinned actions and no secrets beyond the read-only token", () => {
  const y = require("node:fs").readFileSync(path.join(__dirname, "../.github/workflows/review-packets-export.yml"), "utf8");
  for (const m of y.matchAll(/uses:\s*(\S+)/g)) assert.match(m[1], /@[0-9a-f]{40}$/, "action pinned to a commit: " + m[1]);
  assert.match(y, /permissions:\s*\n\s*contents: read\s*\n\s*actions: read/); assert.ok(!/contents:\s*write/.test(y));
});
