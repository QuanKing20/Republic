// Claude 2 QA lane (issue #65): 31 older tool scripts are named by no workflow, script or document. They were run once each; 21 time out on the
// old opening screens and so verify nothing. The measured census is kept as data; this test keeps it honest.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.join(__dirname, ".."), census = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/qa/data/legacy-tool-census.json"), "utf8"));
test("every censused tool still exists, and the counts add up", () => {
  for (const t of census.tools) assert.ok(fs.existsSync(path.join(ROOT, t.file)), t.file + " is gone: update the census (never delete history silently)");
  assert.equal(Object.values(census.counts).reduce((a, b) => a + b, 0), census.tools.length);
  assert.deepEqual(census.tools.map(t => t.status).filter(s => !["runs", "stale-ui", "needs-arguments", "fixed-here"].includes(s)), []);
  assert.equal(new Set(census.tools.map(t => t.file)).size, census.tools.length);
});
test("a censused tool that a workflow now runs must be removed from the census (it is no longer unreferenced)", () => {
  const wf = cp.execFileSync("git", ["ls-files", ".github/workflows/*.yml", "package.json"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean).map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
  assert.deepEqual(census.tools.filter(t => wf.includes(t.file)).map(t => t.file), []);
});
test("stale scripts are recorded with the measured reason, not a guess", () => {
  for (const t of census.tools.filter(t => t.status === "stale-ui")) { assert.notEqual(t.exit, 0); assert.match(t.why, /portrait|name field|map picker|career/); }
});
