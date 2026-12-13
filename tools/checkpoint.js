#!/usr/bin/env node
"use strict";
// Durable session checkpoints. A checkpoint records the exact branch, HEAD, dirty files and a short note in
// docs/CHECKPOINT.json + docs/CHECKPOINT.md, then commits that record (and, with --all, every tracked change)
// so an accidental editor or browser-session closure cannot lose the work.
//
//   node tools/checkpoint.js --note="what is done"            record + commit the record
//   node tools/checkpoint.js --note="..." --all --push       also commit tracked changes and push the branch
//   node tools/checkpoint.js --status                        branch, HEAD, dirty files, recent checkpoints
//   node tools/checkpoint.js --recover                       read-only recovery map: worktrees, branches, steps
//
// It never merges, rebases, resets, force-pushes or deletes a commit. Untracked files are only committed
// when they are named explicitly after --files= (comma separated), so a checkpoint cannot absorb scratch data.
const fs = require("node:fs"), path = require("node:path"), { execFileSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, ".."), JSONF = path.join(ROOT, "docs", "CHECKPOINT.json"), MDF = path.join(ROOT, "docs", "CHECKPOINT.md");
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
const tryGit = (...a) => { try { return git(...a); } catch (e) { return ""; } };
function args(argv) {
  const o = { files: [] };
  for (const a of argv) {
    const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
    if (!m) continue;
    if (m[1] === "files") o.files.push(...String(m[2] || "").split(",").map(s => s.trim()).filter(Boolean));
    else o[m[1]] = m[2] === undefined ? true : m[2];
  }
  return o;
}
const read = () => { try { const d = JSON.parse(fs.readFileSync(JSONF, "utf8")); return Array.isArray(d.checkpoints) ? d.checkpoints : []; } catch (e) { return []; } };
const write = list => {
  fs.mkdirSync(path.dirname(JSONF), { recursive: true });
  fs.writeFileSync(JSONF, JSON.stringify({ format: 1, checkpoints: list }, null, 2) + "\n");
  const rows = list.slice(-40).reverse().map(c => `| ${c.at} | \`${c.branch}\` | \`${c.head}\` | ${String(c.note).replace(/\|/g, "\\|")} | ${c.dirty.length ? c.dirty.length + " file(s)" : "clean"} |`);
  fs.writeFileSync(MDF, `# Session checkpoints\n\nWritten by \`node tools/checkpoint.js --note="…"\`. A checkpoint names the branch, the exact commit and the dirty files at that moment, then commits this record. It is safe to resume from the newest row. This file is not a substitute for a commit of the work itself: use \`--all\` to include tracked changes.\n\n| When (UTC) | Branch | HEAD | Note | Worktree |\n| --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`);
};
function status() {
  const branch = tryGit("rev-parse", "--abbrev-ref", "HEAD") || "(detached)", head = tryGit("rev-parse", "--short", "HEAD");
  const dirty = tryGit("status", "--porcelain").split("\n").filter(Boolean), list = read();
  const last = list[list.length - 1];
  console.log(`branch: ${branch}\nHEAD: ${head}\ndirty: ${dirty.length ? dirty.length + " file(s)\n  " + dirty.join("\n  ") : "none"}`);
  console.log(last ? `last checkpoint: ${last.at} ${last.head} ${last.note}` : "last checkpoint: none yet (run with --note=...)");
  return 0;
}
function recover() {
  console.log("Recovery map (read-only; nothing is changed)\n");
  console.log("Worktrees:\n" + (tryGit("worktree", "list") || "(none)"));
  console.log("\nBranches by newest commit:\n" + (tryGit("for-each-ref", "--sort=-committerdate", "--count=15", "--format=%(refname:short)  %(objectname:short)  %(subject)", "refs/heads") || "(none)"));
  const list = read();
  console.log("\nCheckpoints:\n" + (list.length ? list.slice(-10).reverse().map(c => `  ${c.at}  ${c.branch}  ${c.head}  ${c.note}`).join("\n") : "  none recorded"));
  console.log(`\nSafe steps:
  1. Do not run git reset --hard, git clean -fdx or a force-push.
  2. Inspect the newest checkpoint commit: git show <HEAD> --stat and git show <HEAD>.
  3. Continue on its branch: git switch <branch> (a dirty worktree is listed above; commit or stash it first).
  4. If the checkpoint is behind, git log --oneline --all --decorate --graph -30 shows every branch's work.
  5. Worktrees under .review/ hold isolated candidates; their HEADs are printed above.`);
  return 0;
}
function checkpoint(o) {
  const note = String(o.note || "").trim();
  if (!note) { console.error("A checkpoint needs --note=\"what is done\"."); return 2; }
  const branch = tryGit("rev-parse", "--abbrev-ref", "HEAD") || "(detached)";
  if (branch === "(detached)") { console.error("Refusing to checkpoint a detached HEAD: switch to the working branch first."); return 2; }
  const dirty = tryGit("status", "--porcelain").split("\n").filter(Boolean);
  const list = read(), entry = { at: new Date().toISOString(), branch, head: tryGit("rev-parse", "--short", "HEAD"), note, dirty };
  list.push(entry); write(list.slice(-200));
  git("add", "--", path.relative(ROOT, JSONF), path.relative(ROOT, MDF));
  if (o.all) git("add", "-u");
  if (o.files.length) git("add", "--", ...o.files);
  const staged = tryGit("diff", "--cached", "--name-only");
  if (!staged) { console.log("Nothing to commit: the checkpoint record is unchanged."); return 0; }
  git("commit", "-m", `checkpoint: ${note}`, "-m", `Branch ${branch} at ${entry.head}; ${dirty.length} dirty file(s) recorded in docs/CHECKPOINT.json.`);
  const sha = tryGit("rev-parse", "--short", "HEAD");
  console.log(`checkpoint ${sha} on ${branch}: ${note}`);
  if (o.push) {
    const up = tryGit("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}");
    if (up) git("push", "origin", branch); else git("push", "-u", "origin", branch);
    console.log(`pushed ${branch} to origin`);
  }
  return 0;
}
if (require.main === module) {
  const o = args(process.argv.slice(2));
  process.exit(o.status ? status() : o.recover ? recover() : checkpoint(o));
}
module.exports = { args, status, recover, read };
