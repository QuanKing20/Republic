"use strict";
// Which tests does a local change actually need?
//
//   node tools/dev/select.js                 files changed against HEAD -> the tests to run
//   node tools/dev/select.js --json          the same decision as JSON (for run.js and other tools)
//   node tools/dev/select.js --run           run the selected files now
//   node tools/dev/select.js --evaluate      leave-one-out accuracy over recorded history
//
// This is a convenience for the inner loop, never the merge gate: `npm test` and CI still run every file. The rule is
// deliberately fail-closed - an unclassified path, a shared harness file, or a source file with no recorded test
// mapping runs the whole suite rather than skipping something that might matter. Mappings come from two places that
// can be checked: a test named after the source file, and tests that historically changed in the same commit as that
// file (at least twice, so one accidental pairing is not enough).
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { ROOT } = require("./paths");

// Everything here is loaded by every test through tests/harness.js, or defines the harness itself.
const CORE = [
  "index.html", "package.json", "tests/harness.js",
  "src/util.js", "src/data.js", "src/sim.js", "src/pack.js", "src/save-store.js", "src/save-browser.js",
];
const NO_TEST = /^(?:[^/]+\.md|docs\/[^]+\.md|README(?:\.txt)?)$/i; // machine-readable evidence may be consumed by tests
const norm = p => String(p).replace(/\\/g, "/").replace(/^\.\//, "");
const isTest = p => /^tests\/[^/]+\.test\.js$/.test(p);
const stem = f => path.posix.basename(f).replace(/\.js$/, "");
const known = f => isTest(f) || f.startsWith("src/") || f.startsWith("tools/") || f.startsWith("scripts/") || NO_TEST.test(f);

/** Commit history -> Map(changed path -> Map(test file -> number of commits that changed both)). */
function cochange(commits) {
  const edges = new Map();
  for (const c of commits) {
    const files = (c.files || []).map(norm).filter(Boolean);
    const tests = files.filter(isTest);
    if (!tests.length) continue;
    for (const f of files) {
      if (isTest(f) || f === "tests/harness.js") continue;
      if (!edges.has(f)) edges.set(f, new Map());
      const m = edges.get(f);
      for (const t of tests) m.set(t, (m.get(t) || 0) + 1);
    }
  }
  return edges;
}

/**
 * Pure decision. changed: paths; testFiles: every tests/*.test.js; edges: from cochange();
 * toolRefs: Map(tool or prose path -> tests referencing it).
 */
function select(changed, { testFiles = [], edges = new Map(), toolRefs = new Map() } = {}) {
  const files = [...new Set(changed.map(norm))].filter(Boolean);
  const every = [...testFiles].sort();
  const reasons = [];
  for (const f of files) if (CORE.includes(f)) return { full: true, files: every, reasons: [`${f} is shared by the whole harness: run everything`] };

  const pick = new Set();
  for (const f of files) {
    if (isTest(f)) { if (!testFiles.includes(f)) return { full: true, files: every, reasons: [...reasons, `${f}: deleted or renamed test, run everything`] }; pick.add(f); reasons.push(`${f}: the test itself changed`); continue; }
    if (NO_TEST.test(f)) {
      const refs = (toolRefs.get(f) || []).filter(t => testFiles.includes(t));
      if (refs.length) {
        for (const t of refs) pick.add(t);
        reasons.push(`${f}: ${refs.length} test(s) reference this document`);
      } else reasons.push(`${f}: unreferenced prose, covered by review rather than a unit test`);
      continue;
    }
    if (!known(f)) return { full: true, files: every, reasons: [...reasons, `${f}: unclassified path, so nothing can be safely skipped`] };
    let mapped = 0;
    const named = `tests/${stem(f)}.test.js`;
    if (f.startsWith("src/") && testFiles.includes(named)) { pick.add(named); mapped++; reasons.push(`${f}: tests/${stem(f)}.test.js is its direct suite`); }
    if (f.startsWith("tools/") || f.startsWith("scripts/")) {
      const refs = toolRefs.get(f) || [];
      for (const t of refs) pick.add(t);
      if (refs.length) { mapped += refs.length; reasons.push(`${f}: ${refs.length} test(s) load this tool`); }
    }
    const m = edges.get(f) || new Map();
    const strong = [...m.entries()].filter(([, n]) => n >= 2).map(([t]) => t).filter(t => testFiles.includes(t));
    if (strong.length) { for (const t of strong) pick.add(t); mapped += strong.length; reasons.push(`${f}: co-changed with ${strong.length} test file(s) in at least two commits`); }
    if (!mapped) return { full: true, files: every, reasons: [...reasons, `${f}: no recorded test mapping, so nothing can be safely skipped`] };
  }
  if (!pick.size) return { files: [], full: false, none: true, reasons: reasons.length ? reasons : ["no test-relevant files changed"] };
  return { files: [...pick].sort(), full: false, reasons };
}

// ---- git plumbing (CLI only; select() above stays pure and testable) -------------------------------------------
function git(args, root = ROOT) {
  try { const r = cp.spawnSync("git", args, { cwd: root, encoding: "utf8", windowsHide: true, maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout : null; } catch (e) { return null; }
}
function changedFiles(root = ROOT) {
  const a = git(["diff", "--name-only", "--no-renames", "-z", "HEAD", "--"], root);
  const b = git(["ls-files", "-z", "--others", "--exclude-standard"], root);
  if (a === null || b === null) throw new Error("Git changed-file inventory unavailable");
  const tracked = a.split("\0"), untracked = b.split("\0");
  return [...new Set([...tracked, ...untracked].map(norm).filter(Boolean))].sort();
}
function history(root = ROOT, limit = 250) {
  const out = git(["log", `-${limit}`, "--no-merges", "--name-only", "--pretty=format:@COMMIT"], root);
  if (!out) return [];
  return out.split("@COMMIT").slice(1).map(block => ({ files: block.split(/\r?\n/).map(norm).filter(Boolean) }));
}
function toolReferences(root, tests, changed) {
  const map = new Map();
  const tools = changed.filter(f => f.startsWith("tools/") || f.startsWith("scripts/") || NO_TEST.test(f));
  if (!tools.length) return map;
  for (const t of tests) {
    let text = "";
    try { text = fs.readFileSync(path.join(root, t), "utf8") } catch (e) { throw new Error("Cannot inspect test references: " + t) }
    for (const f of tools) {
      const noExt = f.replace(/\.js$/, "");
      if (text.includes(f) || text.includes(noExt)) { if (!map.has(f)) map.set(f, []); map.get(f).push(t); }
    }
  }
  return map;
}
function decide(root = ROOT) {
  const testFiles = fs.readdirSync(path.join(root, "tests")).filter(f => /\.test\.js$/.test(f)).map(f => "tests/" + f).sort();
  let changed;
  try { changed = changedFiles(root); } catch (e) { return { changed: [], decision: { full: true, files: testFiles, reasons: [`${e.message}; run everything`] } }; }
  const commits = history(root);
  let refs;
  try { refs = toolReferences(root, testFiles, changed); } catch (e) { return { changed, decision: { full: true, files: testFiles, reasons: [`${e.message}; run everything`] } }; }
  return { changed, decision: select(changed, { testFiles, edges: cochange(commits), toolRefs: refs }) };
}

/** Leave-one-out: for every historical commit that changed tests, would the rules have selected them? */
function evaluate(root = ROOT, limit = 250) {
  const files = fs.readdirSync(path.join(root, "tests")).filter(f => /\.test\.js$/.test(f)).map(f => "tests/" + f).sort();
  const commits = history(root, limit), rows = [];
  let covered = 0, total = 0, full = 0, skipped = 0;
  for (let i = 0; i < commits.length; i++) {
    const actual = commits[i].files.filter(isTest).filter(f => files.includes(f));
    if (!actual.length) continue;
    const inputs = commits[i].files.filter(f => !isTest(f));
    if (!inputs.length) continue;
    const others = commits.filter((_, j) => j !== i);
    const d = select(inputs, { testFiles: files, edges: cochange(others), toolRefs: toolReferences(root, files, inputs) });
    total++;
    if (d.full) full++;
    const hit = actual.filter(f => d.files.includes(f));
    covered += hit.length;
    if (!hit.length) skipped++;
    rows.push({ actual: actual.length, selected: d.files.length, hit: hit.length, full: d.full, inputs: inputs.slice(0, 4) });
  }
  return { commits: total, covered, full, skipped, rows };
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--evaluate")) {
    const e = evaluate();
    const tests = e.rows.reduce((a, r) => a + r.actual, 0), hits = e.rows.reduce((a, r) => a + r.hit, 0);
    console.log(`history: ${e.commits} commits that changed source and tests, ${tests} actual test-file changes`);
    console.log(`recall ${(100 * hits / Math.max(1, tests)).toFixed(1)}% (${hits}/${tests}); ${e.full} commits fell back to the full suite; ${e.skipped} predicted nothing`);
    for (const r of e.rows.slice(-12)) console.log(`  ${r.full ? "full" : r.selected + " files"}  hit ${r.hit}/${r.actual}  ${r.inputs.join(", ")}`);
    return;
  }
  const { changed, decision } = decide();
  if (args.includes("--json")) return console.log(JSON.stringify({ changed, ...decision }, null, 1));
  console.log(changed.length ? `changed: ${changed.join(", ")}` : "nothing changed against HEAD");
  for (const r of decision.reasons) console.log("  - " + r);
  if (decision.none) { console.log("no unit tests needed for this change; the merge gate still runs the full suite"); return; }
  console.log(decision.full ? `run all ${decision.files.length} test files (safe fallback)` : `run ${decision.files.length} of ${fs.readdirSync(path.join(ROOT, "tests")).filter(f => /\.test\.js$/.test(f)).length} test files:`);
  console.log(decision.files.map(f => "  " + f).join("\n"));
  if (args.includes("--run")) {
    const r = cp.spawnSync(process.execPath, ["--test", ...decision.files], { cwd: ROOT, stdio: "inherit", windowsHide: true });
    process.exit(r.status == null ? 2 : r.status);
  }
}

if (require.main === module) main();
module.exports = { select, cochange, changedFiles, history, toolReferences, decide, evaluate, CORE, isTest, norm };
