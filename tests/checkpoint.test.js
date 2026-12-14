"use strict";
// Durable session checkpoints (tools/checkpoint.js). These cases are read-only: they prove the tool reports the
// real branch and HEAD and that recovery names the safe steps without changing anything.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), { execFileSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, ".."), TOOL = path.join(ROOT, "tools", "checkpoint.js");
const run = (...a) => execFileSync(process.execPath, [TOOL, ...a], { cwd: ROOT, encoding: "utf8" });

test("status reports the real branch, HEAD and dirty state", () => {
  const out = run("--status"), branch = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  assert.match(out, new RegExp("branch: " + branch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(out, /HEAD: [0-9a-f]{7,}/);
  assert.match(out, /dirty: (none|\d+ file)/);
  assert.match(out, /last checkpoint: (none yet|20\d\d-)/);
});

// A lane once published seven revisions and recorded none of them: the only row in the history belonged to
// another branch, and nothing said so. --status must attribute the row to its own branch and count the work
// the row does not cover.
test("status reports work that this branch's own checkpoint does not cover", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "checkpoint status "));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...a) => cp.execFileSync("git", a, { cwd: root, encoding: "utf8" }).trim();
  git("init", "--initial-branch=work/test");
  git("config", "user.email", "fixture@example.invalid");
  git("config", "user.name", "Fixture");
  git("config", "commit.gpgsign", "false");
  fs.mkdirSync(path.join(root, "tools"));
  for (const f of ["checkpoint.js", "branch-owner.js"])
    fs.copyFileSync(path.resolve(__dirname, "../tools", f), path.join(root, "tools", f));
  fs.mkdirSync(path.join(root, "docs"));
  fs.writeFileSync(path.join(root, "work.txt"), "base");
  git("add", "."); git("commit", "-m", "base");
  const base = git("rev-parse", "HEAD");
  fs.writeFileSync(path.join(root, "docs", "CHECKPOINT.json"), JSON.stringify({
    format: 1, checkpoints: [{ at: "2026-12-13T00:00:00.000Z", branch: "work/test", head: base, owner: "lane-1", remote: base, note: "base", dirty: [] }]
  }, null, 2) + "\n");
  git("add", "."); git("commit", "-m", "checkpoint: base");
  const status = () => cp.spawnSync(process.execPath, [path.join(root, "tools", "checkpoint.js"), "--status"], { cwd: root, encoding: "utf8" });

  const recorded = status();
  assert.equal(recorded.status, 0, recorded.stderr);
  assert.match(recorded.stdout, /this branch: checkpoint 2026-12-13T00:00:00\.000Z at [0-9a-f]{7,}; every commit recorded/);
  assert.doesNotMatch(recorded.stdout, /unrecorded/);

  fs.writeFileSync(path.join(root, "work.txt"), "revision");
  git("commit", "-am", "revision");
  const behind = status();
  assert.match(behind.stdout, /this branch: checkpoint 2026-12-13T00:00:00\.000Z at [0-9a-f]{7,}; 1 unrecorded commit\(s\) since — record one/);

  git("switch", "-c", "work/other");
  const unknown = status();
  assert.match(unknown.stdout, /this branch: no checkpoint recorded for work\/other/);
  assert.doesNotMatch(unknown.stdout, /every commit recorded/);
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
