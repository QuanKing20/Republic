"use strict";
// Negative controls for the desktop security closure tools and fixtures. These tests only try unsafe-looking
// arguments that the validators must refuse before any command or script runs; they never execute a dangerous command.
const test = require("node:test"), assert = require("node:assert/strict");
const cp = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const ROOT = path.join(__dirname, "..");
const OLD_SAVE = path.join(ROOT, "tools", "qa", "save", "old-save.js");
const { load } = require("./harness.js");
const { WT, validateRevision, resolveCommit, scratchWorktree } = require("../tools/qa/save/old-save.js");

const runGit = args => cp.execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

test("old-save accepts only a 7-40 character hexadecimal commit id", () => {
  assert.equal(validateRevision("a8cf33f5"), "a8cf33f5");
  assert.equal(validateRevision("A8CF33F5"), "a8cf33f5");
  assert.equal(validateRevision("a".repeat(40)), "a".repeat(40));
  for (const bad of ["", "a8cf33", "a".repeat(41), "z".repeat(8), "--upload-pack=calc", "-c", "HEAD", "HEAD~1", "a8cf33f5;calc", "a8cf33f5 --help", "a8cf33f5\n", "../a8cf33f5", "a8cf33f5/../../x"]) {
    assert.throws(() => validateRevision(bad), /Invalid revision/, JSON.stringify(bad));
  }
});

test("old-save resolves a short commit to one exact 40-character object id", () => {
  const head = runGit(["rev-parse", "HEAD"]);
  assert.equal(resolveCommit(head.slice(0, 8)), head, "a short id resolves to the exact full commit");
  assert.equal(resolveCommit("0".repeat(40)), null, "an unknown commit is not accepted");
});

test("old-save rejects option and shell payloads before running git or creating its worktree", () => {
  const sentinel = path.join(os.tmpdir(), "old-save-negative-" + process.pid + ".txt");
  try { fs.rmSync(sentinel, { force: true }); } catch (e) {}
  const payloads = ["--upload-pack=calc", "-c", "a8cf33f5;echo INJECTED", "a8cf33f5 && echo INJECTED", "$(echo INJECTED)", "a8cf33f5; require('fs').writeFileSync(" + JSON.stringify(sentinel).replace(/\\/g, "/") + ",'x')"];
  for (const payload of payloads) {
    const r = cp.spawnSync(process.execPath, [OLD_SAVE, payload], { cwd: ROOT, encoding: "utf8", timeout: 15000 });
    assert.notEqual(r.status, 0, "payload must be refused: " + payload);
    assert.match(r.stderr, /Invalid revision/, "the refusal explains the commit-id rule: " + payload);
    assert.doesNotMatch(r.stderr, /fatal:|usage:|INJECTED/, "no git command or shell payload ran: " + payload);
    assert.equal(fs.existsSync(sentinel), false, "payload did not write a file");
  }
});

test("old-save scratch worktree is the dedicated qa-report/oldbuild path", () => {
  const tmp = path.join(os.tmpdir(), "old-save-root-check");
  assert.equal(scratchWorktree(tmp), path.join(path.resolve(tmp), "qa-report", "oldbuild"));
  assert.equal(WT, path.join(ROOT, "qa-report", "oldbuild"));
});

test("fixture data binding keeps hostile-looking strings as data, not executable source", () => {
  const g = load();
  const payload = "\"); throw Error('executed'); // </script>\n\0";
  assert.equal(g.run("JSON.stringify(__qaData)", payload), JSON.stringify(payload));
  assert.equal(g.run("typeof __qaData"), "undefined", "data binding is removed after the script");
  assert.equal(g.run("JSON.stringify(__qaData.map(x=>x.length))", [payload, "safe"]), JSON.stringify([payload.length, 4]));
});
