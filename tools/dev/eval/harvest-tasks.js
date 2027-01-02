"use strict";
// Builds the independent task set for briefing evaluation from the repository's own history.
// The task text and the expected files are not chosen by the toolkit author: the text is the commit subject written by
// that change's author, and the expected files are the src/ files that commit actually changed. Merges, checkpoints,
// releases and bookkeeping commits are excluded; a case is kept only when 1-3 source files changed and they still exist
// at HEAD. Run this once and commit the result; evaluation must not re-harvest from a moving history.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../../..");

const SKIP = /^(checkpoint|merge|release|record|reconcile|publish|integrate|verify|port|regenerate|stamp|bind|account|update|add|recover)\b/i;

function git(args, max = 32 * 1024 * 1024) {
  return cp.execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: max, stdio: ["ignore", "pipe", "ignore"] });
}

function main() {
  const raw = git(["log", "--no-merges", "-n", "900", "--format=%H%x1f%s%x1f%an%x1f%b%x1e"]);
  const srcNow = new Set(fs.readdirSync(path.join(ROOT, "src")).filter(f => f.endsWith(".js")).map(f => "src/" + f));
  const cases = [], seen = new Set();
  for (const chunk of raw.split("\x1e")) {
    const [sha, subject, author, body] = chunk.replace(/^\s+/, "").split("\x1f");
    if (!sha || !subject) continue;
    if (SKIP.test(subject)) continue;
    if (subject.length < 22 || subject.length > 160) continue;
    if (/Federalis-Writer-v1|Generated with|Co-Authored-By/i.test(subject)) continue;
    const files = git(["show", "--name-only", "--format=", sha]).split("\n").map(s => s.trim()).filter(Boolean);
    const src = files.filter(f => /^src\/[\w.-]+\.js$/.test(f));
    if (src.length < 1 || src.length > 3) continue;
    if (src.some(f => !srcNow.has(f))) continue;
    if (files.length > 14) continue; // a sweeping commit is not one task
    const key = subject.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (seen.has(key)) continue;
    seen.add(key);
    cases.push({ id: "h" + (cases.length + 1), sha, subject, author, expected: src.sort(), changed: files.length, body: String(body || "").split("\n").filter(Boolean).slice(0, 3).join(" ") });
    if (cases.length >= 24) break;
  }
  const out = {
    note: "Independent evaluation set: task text is the commit subject written by that change's author, expected files are the src/ files the same commit changed. Not authored by the toolkit author.",
    harvestedAt: new Date().toISOString(), head: git(["rev-parse", "HEAD"]).trim(), rule: "no merges; 1-3 src files; at most 14 files total; files still present at HEAD; subject 22-160 chars; duplicates removed", cases,
  };
  fs.mkdirSync(path.join(__dirname), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "tasks.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(`${cases.length} independent task(s) from ${raw.split("\x1e").length} commits; head ${out.head.slice(0, 9)}`);
  for (const c of cases) console.log(`${c.id} ${c.expected.join(",")}  ${c.subject}`);
}
if (require.main === module) main();
module.exports = { main };
