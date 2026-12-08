"use strict";
// The whole-repository audit classifies every tracked path and flags review candidates. Its own self-test (the classifier rules, not the repository) must pass in `npm test`,
// and a broken classifier must make it fail: the child process below exits non-zero when any assertion fails.
const test = require("node:test"), assert = require("node:assert/strict"), cp = require("node:child_process"), path = require("node:path");
const ROOT = path.resolve(__dirname, ".."), AUDIT = path.join(ROOT, "tools", "qa", "repository-audit.js");

test("repository audit: the classifier self-test passes and covers pinned and unpinned actions, privileged triggers, runners, bytecode, large modules, HTML boundaries and groups", () => {
  const r = cp.spawnSync(process.execPath, [AUDIT, "--self-test"], { cwd: ROOT, encoding: "utf8", timeout: 60000 });
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /Repository audit classifier self-test passed/);
});

test("repository audit: a classifier that no longer flags a mutable action reference makes the self-test fail", () => {
  const fs = require("node:fs"), os = require("node:os"), dir = fs.mkdtempSync(path.join(os.tmpdir(), "audit-"));
  const src = fs.readFileSync(AUDIT, "utf8").replace('!/@[a-f0-9]{40}$/i.test(a)', "false"); assert.notEqual(src, fs.readFileSync(AUDIT, "utf8"), "the rule being broken exists in the audit");
  fs.mkdirSync(path.join(dir, "tools", "qa"), { recursive: true }); fs.writeFileSync(path.join(dir, "tools", "qa", "repository-audit.js"), src);
  const r = cp.spawnSync(process.execPath, [path.join(dir, "tools", "qa", "repository-audit.js"), "--self-test"], { cwd: dir, encoding: "utf8", timeout: 60000 });
  assert.notEqual(r.status, 0, "the self-test notices the broken rule"); assert.match(r.stderr, /AssertionError/);
});
