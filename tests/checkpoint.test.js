"use strict";
// Durable session checkpoints (tools/checkpoint.js). These cases are read-only: they prove the tool reports the
// real branch and HEAD and that recovery names the safe steps without changing anything.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path"), { execFileSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, ".."), TOOL = path.join(ROOT, "tools", "checkpoint.js");
const run = (...a) => execFileSync(process.execPath, [TOOL, ...a], { cwd: ROOT, encoding: "utf8" });

test("status reports the real branch, HEAD and dirty state", () => {
  const out = run("--status"), branch = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  assert.match(out, new RegExp("branch: " + branch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(out, /HEAD: [0-9a-f]{7,}/);
  assert.match(out, /dirty: (none|\d+ file)/);
  assert.match(out, /last checkpoint: (none yet|20\d\d-)/);
});

test("recovery is read-only and names the unsafe commands to avoid", () => {
  const before = execFileSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" });
  const out = run("--recover");
  assert.match(out, /Worktrees:/); assert.match(out, /Checkpoints:/);
  assert.match(out, /Do not run git reset --hard/);
  assert.match(out, /git switch <branch>/);
  assert.equal(execFileSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" }), before, "recovery must not touch the worktree");
});

test("a checkpoint without a note is refused instead of committing a blank record", () => {
  assert.throws(() => run(), /A checkpoint needs --note/);
});
