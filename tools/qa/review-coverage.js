"use strict";
// Function-level execution evidence for the exhaustive-review packets (issue #65).
// A review task names a function (path, blob, character range). This tool says whether that exact function ran in a recorded run
// (NODE_V8_COVERAGE output of `npm test`). It is evidence for prioritising and for "is it executed at all", never a review decision:
// an executed function can still be wrong, and a function that ran is NOT marked reviewed.
//   node tools/qa/review-coverage.js --coverage=DIR [--packets=qa-report/review-packets] [--role=claude-qa] [--out=FILE]
// Only functions whose source blob equals the blob in the current tree are measured; a changed file is reported as "changed-since-ledger".
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), url = require("node:url");
const ROOT = path.resolve(__dirname, "../..");
const arg = (n, d) => (process.argv.find(x => x.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;

/** merge all V8 coverage files: per repository file, a list of {s,e,n} function ranges (max count over processes for identical ranges) */
function loadCoverage(dir, root = ROOT) {
  const byFile = new Map();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith(".json"))) {
    let j; try { j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) { continue; }
    for (const r of j.result || []) {
      if (!r.url.startsWith("file://")) continue;
      const rel = path.relative(root, url.fileURLToPath(r.url)).split(path.sep).join("/");
      if (rel.startsWith("..") || rel.startsWith("node_modules")) continue;
      const m = byFile.get(rel) || new Map();
      for (const fn of r.functions) { const rg = fn.ranges[0], key = rg.startOffset + ":" + rg.endOffset; m.set(key, Math.max(m.get(key) || 0, rg.count)); }
      byFile.set(rel, m);
    }
  }
  return byFile;
}
const blobOf = (rel, root) => { try { return cp.execFileSync("git", ["rev-parse", "HEAD:" + rel], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch (e) { return null; } };

/** status of one task: executed | never-executed | file-never-loaded | changed-since-ledger | not-measurable */
function statusOf(task, cov, blobCache, root = ROOT) {
  if (task.language !== "js") return { status: "not-measurable", why: "python function: no Python coverage recorded" };
  const cur = task.occurrences.filter(o => o.current); if (!cur.length) return { status: "not-measurable", why: "historical only" };
  if (!blobCache.has(task.path)) blobCache.set(task.path, blobOf(task.path, root));
  const head = blobCache.get(task.path), occ = cur.filter(o => o.blob === head);
  if (!occ.length) return { status: "changed-since-ledger", why: head ? "the file changed after the ledger snapshot" : "the file no longer exists" };
  const fm = cov.get(task.path); if (!fm) return { status: "file-never-loaded", why: "no recorded run loaded this file" };
  let ran = 0, missed = 0, unmatched = 0;
  for (const o of occ) {
    let n = null;
    for (const [k, c] of fm) { const [s, e] = k.split(":").map(Number); if (Math.abs(s - o.start) <= 1 && Math.abs(e - o.end) <= 1) { n = c; break; } }
    if (n === null) unmatched++; else if (n > 0) ran++; else missed++;
  }
  if (ran) return { status: "executed", of: occ.length, ran };
  if (missed) return { status: "never-executed", of: occ.length };
  return { status: "not-measurable", why: "V8 reports no function at this range (a function V8 never compiled has no entry)" };
}

function main() {
  const covDir = arg("coverage"); if (!covDir) throw new Error("usage: --coverage=DIR (NODE_V8_COVERAGE output)");
  const dir = path.resolve(arg("packets", "qa-report/review-packets")), role = arg("role", "claude-qa");
  const plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8")), cov = loadCoverage(path.resolve(covDir)), cache = new Map();
  const tasks = plan.packets.filter(p => p.owner === role).flatMap(p => p.tasks.map(t => ({ ...t, packet: p.id }))).filter(t => t.kind === "function");
  const rows = tasks.map(t => ({ key: t.key, packet: t.packet, path: t.path, current: t.current, ...statusOf(t, cov, cache) }));
  const count = {}; for (const r of rows) count[r.status] = (count[r.status] || 0) + 1;
  const out = { role, covered: [...cov.keys()].length, tasks: rows.length, count, rows };
  const file = arg("out"); if (file) fs.writeFileSync(file, JSON.stringify(out) + "\n");
  console.log(JSON.stringify({ role, filesWithCoverage: out.covered, functionTasks: rows.length, count }, null, 1));
}
if (require.main === module) main();
module.exports = { loadCoverage, statusOf };
