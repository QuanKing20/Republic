#!/usr/bin/env node
"use strict";
// Durable session checkpoints. A checkpoint records the exact branch, HEAD, dirty files and a short note in
// docs/CHECKPOINT.json + docs/CHECKPOINT.md, then commits that record (and, with --all, every tracked change)
// so an accidental editor or browser-session closure cannot lose the work.
//
//   node tools/checkpoint.js --owner=lane-session --note="what is done"            record + commit the record
//   node tools/checkpoint.js --owner=lane-session --note="..." --all --push       also commit tracked changes and push the branch
//   node tools/checkpoint.js --claim=lane-session         reserve before writing (see docs/branch-owner.md)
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
    if (!m || !["claim","release","new","owner","verify","note","files","all","push","recover","status"].includes(m[1]))
      throw Error("Unknown checkpoint option");
    if (["release","new","verify","all","push","recover","status"].includes(m[1]) && m[2]!==undefined)
      throw Error("Boolean options take no value");
    if (m[1] === "files") o.files.push(...String(m[2] || "").split(",").map(s => s.trim()).filter(Boolean));
    else o[m[1]] = m[2] === undefined ? true : m[2];
  }
  return o;
}
const read = () => {
  if (!fs.existsSync(JSONF)) return [];
  const d=JSON.parse(fs.readFileSync(JSONF, "utf8"));
  if (d.format!==1 || !Array.isArray(d.checkpoints) || !d.checkpoints.every(c=>c&&typeof c.note==="string"&&Array.isArray(c.dirty)&&typeof c.head==="string"&&typeof c.branch==="string")) throw Error("Invalid checkpoint history");
  return d.checkpoints;
};
// Encode Markdown syntax in every interpolated cell, including old records.
// Keep the original strings in JSON for recovery.
const cell = value => Array.from(String(value), c =>
  /[a-zA-Z0-9 .:/_-]/.test(c) ? c : "&#" + c.codePointAt(0) + ";"
).join("");
const write = list => {
  fs.mkdirSync(path.dirname(JSONF), { recursive: true });
  fs.writeFileSync(JSONF, JSON.stringify({ format: 1, checkpoints: list }, null, 2) + "\n");
  const rows = list.slice(-40).reverse().map(c => "| " +
    [c.at,c.branch,c.head,c.owner||"legacy",c.note,c.dirty.length ? c.dirty.length+" file(s)" : "clean"].map(cell).join(" | ")+" |");
  fs.writeFileSync(MDF, `# Session checkpoints\n\nWritten by \`node tools/checkpoint.js --owner=lane-session --note="…"\`. A checkpoint names the branch, the exact commit and the dirty files at that moment, then commits this record. Verify the branch owner and remote tip before resuming. This file is not a substitute for a commit of the work itself: use \`--all\` to include tracked changes.\n\n| When (UTC) | Branch | HEAD | Writer | Note | Worktree |\n| --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`);
};
function status() {
  const branch = tryGit("rev-parse", "--abbrev-ref", "HEAD") || "(detached)", head = tryGit("rev-parse", "--short", "HEAD");
  const dirty = tryGit("status", "--porcelain").split("\n").filter(Boolean), list = read();
  const last = list[list.length - 1];
  console.log(`branch: ${branch}\nHEAD: ${head}\ndirty: ${dirty.length ? dirty.length + " file(s)\n  " + dirty.join("\n  ") : "none"}`);
  console.log(last ? `last checkpoint: ${last.at} ${last.head} ${last.note}` : "last checkpoint: none yet (run with --note=...)");
  // The branch's own row matters: a checkpoint written by another lane says nothing about this work. Work
  // committed after its row, and not only the checkpoint record itself, is work no checkpoint covers yet.
  const mine = [...list].reverse().find(c => c.branch === branch);
  if (!mine) console.log(`this branch: no checkpoint recorded for ${branch} — claim it, then record one with --owner=… --note="…"`);
  else {
    const n = Number(tryGit("rev-list", "--count", `${mine.head}..HEAD`, "--", ".", ":(exclude)docs/CHECKPOINT.json", ":(exclude)docs/CHECKPOINT.md")) || 0;
    console.log(`this branch: checkpoint ${mine.at} at ${mine.head}; ${n ? n + " unrecorded commit(s) since — record one" : "every commit recorded"}`);
  }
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
  const note = typeof o.note==="string"?o.note.trim():"";
  if (!o.claim && !o.release && !o.verify && !note) { console.error("A checkpoint needs --note=\"what is done\"."); return 2; }
  return require("./branch-owner").guarded(o,({branch,head},receipt)=>{
  if (/[\r\n]/.test(note)) throw Error("Use a single-line checkpoint note");
  const dirty = git("status","--porcelain").split("\n").filter(Boolean);
  const list = read(), entry = { at: new Date().toISOString(), branch, head, owner:receipt.owner, remote:receipt.tip, note, dirty };
  list.push(entry); write(list.slice(-200));
  git("add", "--", path.relative(ROOT, JSONF), path.relative(ROOT, MDF));
  if (o.all) git("add", "-u");
  if (o.files.length) git("--literal-pathspecs","add", "--", ...o.files);
  const staged = git("diff", "--cached", "--name-only");
  if (!staged) { console.log("Nothing to commit: the checkpoint record is unchanged."); return 0; }
  git("commit", "-m", `checkpoint: ${note}`, "-m", `Branch ${branch} at ${entry.head}; ${dirty.length} dirty file(s) recorded in docs/CHECKPOINT.json.`);
  const sha = git("rev-parse", "HEAD");
  console.log(`checkpoint ${sha} on ${branch}: ${note}`);
  return 0;
  });
}
if (require.main === module) {
  try { const o = args(process.argv.slice(2)); process.exitCode=o.status ? status() : o.recover ? recover() : checkpoint(o); }
  catch(e){console.error(e.message);process.exitCode=2}
}
module.exports = { args, status, recover, read };
