"use strict";
// Dependency advisory exposure review (issue #65, PR #104, PR #97). An advisory match says an installed version is inside an affected
// range; it does not say Republic calls the vulnerable code. tools/qa/data/dependency-exposure.json records, per advisory group, the
// vulnerable symbols, whether Republic uses them, the fixed version and the action. This tool keeps those claims honest:
//   - every advisory in an OSV audit must have a reviewed entry (a new advisory fails until someone reads it);
//   - a group that says "not used" fails if its symbols appear in the code, and one that says "used" fails if they vanish;
//   - model downloads must pin an immutable revision, never trust remote code and never unpickle a checkpoint, except the
//     call sites the ledger lists as open findings (a pinned or removed site must be removed from the ledger).
// Read-only: it installs nothing, imports no GPU library, executes no repository code and sends nothing over the network.
// Usage: node tools/qa/dependency-exposure.js [--osv=qa-report/installed-stack/osv.json] [--out=qa-report/dependency-exposure]
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const LEDGER = path.join(__dirname, "data", "dependency-exposure.json");
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** tracked source files that can call a Python or Node dependency (never docs, tests or this review's own data) */
function sourceFiles(root = ROOT) {
  const out = cp.execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 }).split("\0").filter(Boolean);
  return out.filter(f => /^(tools|scripts)\/.*\.(py|js|ps1|txt)$|^\.github\/workflows\/.*\.ya?ml$/.test(f)
    && !/^tools\/qa\/(dependency-exposure\.js|data\/)/.test(f) && !/^tools\/qa\/known-issues/.test(f));
}
const read = (f, root = ROOT) => { try { return fs.readFileSync(path.join(root, f), "utf8"); } catch (e) { return ""; } };

/** where each symbol of a group appears in the tracked sources */
function symbolHits(group, files, root = ROOT) {
  const hits = {};
  for (const sym of group.symbols || []) {
    const re = new RegExp(esc(sym));
    const where = files.filter(f => re.test(read(f, root)));
    if (where.length) hits[sym] = where;
  }
  return hits;
}
/** claims in the ledger that the code contradicts */
function checkUsageClaims(ledger, root = ROOT, files = sourceFiles(root)) {
  const problems = [];
  for (const p of ledger.packages) for (const g of p.groups) {
    const hits = symbolHits(g, files, root), n = Object.keys(hits).length;
    if (g.used === "no" && n) problems.push(`${p.name}@${p.version} / ${g.id}: ledger says the vulnerable API is not used, but ${Object.entries(hits).map(([s, f]) => s + " in " + f.join(", ")).join("; ")} found. Re-review ${g.advisories.join(", ")}.`);
    if (g.used === "yes" && !n) problems.push(`${p.name}@${p.version} / ${g.id}: ledger says the API is used, but none of ${g.symbols.join(", ")} appears any more. Update the entry.`);
  }
  return problems;
}

/** every call text of name(...) with balanced parentheses (strings and comments are not special-cased: good enough for flat keyword lists) */
function calls(src, name) {
  const out = []; let from = 0, i;
  while ((i = src.indexOf(name + "(", from)) >= 0) {
    let depth = 0, j = i + name.length;
    for (; j < src.length; j++) { if (src[j] === "(") depth++; else if (src[j] === ")" && --depth === 0) break; }
    out.push({ text: src.slice(i, j + 1), line: src.slice(0, i).split("\n").length }); from = i + name.length;
  }
  return out;
}
const MODEL_CALLS = ["from_pretrained", "hf_hub_download", "snapshot_download"];
const COMMIT = /revision\s*=\s*(?:["'][0-9a-f]{40}["']|[A-Z_][A-Z0-9_]*)/; // a 40-hex literal, or a module constant (checked below)
/** model loads that do not pin an immutable revision, and loads that execute remote code or unpickle */
function modelLoadFindings(root = ROOT, files = sourceFiles(root)) {
  const unpinned = [], unsafe = [];
  for (const f of files.filter(x => x.endsWith(".py"))) {
    const src = read(f, root), consts = new Map([...src.matchAll(/^([A-Z_][A-Z0-9_]*)\s*=\s*['"]([0-9a-f]{40})['"]/gm)].map(m => [m[1], m[2]]));
    for (const name of MODEL_CALLS) for (const c of calls(src, name)) {
      if (/^\s*#/.test(src.split("\n")[c.line - 1])) continue;
      const m = /revision\s*=\s*([A-Za-z_][A-Za-z0-9_]*|["'][^"']*["'])/.exec(c.text);
      const pinned = m && (/^["'][0-9a-f]{40}["']$/.test(m[1]) || consts.has(m[1]));
      if (!pinned) unpinned.push({ file: f, line: c.line, call: name });
    }
    for (const [re, why] of [[/trust_remote_code\s*=\s*True/, "trust_remote_code=True"], [/\btorch\.load\s*\(/, "torch.load (pickle)"], [/weights_only\s*=\s*False/, "weights_only=False"], [/use_safetensors\s*=\s*False/, "use_safetensors=False"], [/\bpickle\.loads?\s*\(/, "pickle.load"]]) {
      const m = re.exec(src); if (m) unsafe.push({ file: f, line: src.slice(0, m.index).split("\n").length, why });
    }
  }
  return { unpinned, unsafe };
}

/** pip install lines in workflows that do not pin an exact version */
function floatingPipInstalls(root = ROOT) {
  const out = [];
  for (const f of sourceFiles(root).filter(x => x.startsWith(".github/workflows/"))) {
    read(f, root).split("\n").forEach((line, i) => {
      const m = /pip install\s+(.*)$/.exec(line); if (!m) return;
      for (const tok of m[1].split(/\s+/).filter(t => t && !t.startsWith("-") && !/^https?:/.test(t) && !/^[|&;>]/.test(t)))
        if (!/^[A-Za-z0-9_.\-\[\]]+==\d/.test(tok)) out.push({ file: f, line: i + 1, spec: tok });
    });
  }
  return out;
}

/** compare an OSV audit (tools/qa/audit-installed-advisories.js output) with the reviewed ledger */
function reviewAgainstOsv(ledger, osv) {
  const norm = n => n.toLowerCase().replace(/[-_.]+/g, "-"), reviewed = new Map();
  for (const p of ledger.packages) for (const g of p.groups) for (const id of g.advisories) reviewed.set(norm(p.name) + "@" + p.version + ":" + id, g.id);
  const seen = new Set(), unreviewed = [];
  for (const r of osv.rows || []) for (const c of r.checks || []) for (const id of c.advisories) {
    const key = norm(r.name) + "@" + r.installedVersion + ":" + id; seen.add(key);
    if (!reviewed.has(key)) unreviewed.push({ package: r.name, version: r.installedVersion, advisory: id, environments: r.environments });
  }
  return { unreviewed, resolved: [...reviewed.keys()].filter(k => !seen.has(k)) };
}
/** structural sanity of the ledger itself */
function validateLedger(ledger) {
  const problems = [], VERDICTS = ["not-affected-by-use", "mitigated", "needs-action", "no-upstream-fix", "low-risk-fix-available"], USED = ["yes", "no", "indirect"], dup = new Set();
  if (ledger.schema !== 1) problems.push("unknown ledger schema");
  for (const p of ledger.packages) for (const g of p.groups) {
    const where = `${p.name}@${p.version} / ${g.id}`;
    if (!VERDICTS.includes(g.verdict)) problems.push(where + ": unknown verdict " + g.verdict);
    if (!USED.includes(g.used)) problems.push(where + ": unknown 'used' value");
    if (!g.advisories.length || !g.symbols || !g.symbols.length) problems.push(where + ": needs advisories and symbols");
    if (!g.exposure || !g.action) problems.push(where + ": needs exposure and action text");
    if (g.verdict === "not-affected-by-use" && g.used === "yes") problems.push(where + ": cannot be 'not affected by use' while the API is used");
    if (g.verdict === "needs-action" && /^none/i.test(g.action)) problems.push(where + ": needs-action without an action");
    for (const id of g.advisories) { const k = p.name + "@" + p.version + ":" + id; if (dup.has(k)) problems.push(where + ": duplicate advisory " + id); dup.add(k); }
  }
  return problems;
}

function run(argv) {
  const opt = Object.fromEntries(argv.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
  const ledger = JSON.parse(fs.readFileSync(LEDGER, "utf8")), files = sourceFiles();
  const report = { schema: 1, revision: cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(), scannedFiles: files.length, ledgerProblems: validateLedger(ledger), usageProblems: checkUsageClaims(ledger, ROOT, files), model: modelLoadFindings(ROOT, files), floatingPip: floatingPipInstalls(), osv: null };
  const known = new Set(ledger.openFindings.unpinnedModelLoads.map(x => x.file));
  report.newUnpinned = report.model.unpinned.filter(x => !known.has(x.file)); report.staleOpenFindings = [...known].filter(f => !report.model.unpinned.some(x => x.file === f));
  if (opt.osv) report.osv = reviewAgainstOsv(ledger, JSON.parse(fs.readFileSync(path.resolve(opt.osv), "utf8")));
  const failures = [...report.ledgerProblems, ...report.usageProblems, ...report.newUnpinned.map(x => `unpinned model load ${x.call} at ${x.file}:${x.line} is not in the ledger's open findings`), ...report.staleOpenFindings.map(f => `ledger lists ${f} as unpinned but it is pinned or gone; remove the open finding`), ...report.model.unsafe.map(x => `${x.why} at ${x.file}:${x.line}`), ...(report.osv ? report.osv.unreviewed.map(x => `unreviewed advisory ${x.advisory} on ${x.package}@${x.version}`) : [])];
  report.failures = failures;
  const out = path.resolve(opt.out || path.join(ROOT, "qa-report", "dependency-exposure")); fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
  const by = {}; for (const p of ledger.packages) for (const g of p.groups) by[g.verdict] = (by[g.verdict] || 0) + g.advisories.length;
  console.log(JSON.stringify({ revision: report.revision.slice(0, 7), scannedFiles: files.length, advisoriesByVerdict: by, openUnpinnedLoads: report.model.unpinned.length, floatingPipInstalls: report.floatingPip.length, osvUnreviewed: report.osv ? report.osv.unreviewed.length : "not checked", failures: failures.length }, null, 1));
  for (const f of failures) console.log("FAIL: " + f);
  return failures.length;
}
if (require.main === module) process.exitCode = run(process.argv.slice(2)) ? 1 : 0;
module.exports = { sourceFiles, symbolHits, checkUsageClaims, calls, modelLoadFindings, floatingPipInstalls, reviewAgainstOsv, validateLedger, LEDGER };
