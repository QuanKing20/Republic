"use strict";
// Classify test failures and collect the smallest reproduction worth keeping.
//
//   node tools/dev/run.js test --reporter=tap > run.log   (or any TAP log)
//   node tools/dev/triage.js run.log                      grouped failures, likely cause and a one-file repro
//   node --test tests/x.test.js 2>&1 | node tools/dev/triage.js -   (stdin)
//
// It classifies only what the log proves: a timeout, an out-of-memory crash, a missing module, an assertion, or an
// uncaught exception. "Likely source" is a file named in the failure's stack that exists in the repository; nothing is
// guessed from the test name. The tool never edits tests and never re-runs anything.
const fs = require("fs"), path = require("path");

const KINDS = [
  ["oom", /JavaScript heap out of memory|allocation failed|ENOMEM|out of memory/i],
  ["missing-module", /Cannot find module|MODULE_NOT_FOUND|ERR_MODULE_NOT_FOUND/i],
  ["timeout", /timed out|timeout|ETIMEDOUT|test did not finish/i],
  ["assertion", /AssertionError|ERR_ASSERTION|Expected values to be|expected .* (?:to|not to) (?:be|equal|match|deeply|throw)/i],
  ["crash", /Segmentation fault|SIGSEGV|SIGABRT|core dumped|Aborted|fatal error/i],
];
function classifyMessage(text) {
  for (const [kind, re] of KINDS) if (re.test(text)) return kind;
  return "failure";
}

/** Parse Node's TAP output into failures with their YAML diagnosis. */
function parseTap(text) {
  const lines = String(text).split(/\r?\n/);
  const failures = [];
  let totals = { tests: null, pass: null, fail: null };
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^# (tests|pass|fail) (\d+)/);
    if (m) { totals[m[1]] = +m[2]; continue; }
    const f = lines[i].match(/^not ok \d+ - (.*)$/);
    if (!f) continue;
    const block = [];
    for (let j = i + 1; j < Math.min(lines.length, i + 60); j++) {
      if (/^(?:not )?ok \d+ - /.test(lines[j])) break;
      block.push(lines[j]);
    }
    const body = block.join("\n");
    const at = body.match(/location:\s*['"]([^'"]+)['"]/);
    const stack = body.match(/^\s*(\S+\.js):(\d+):(\d+)/m);
    const message = block.filter(l => /^\s*(error|message|failureType):/.test(l)).map(l => l.replace(/^\s*(error|message|failureType):\s*/, "")).join(" ").slice(0, 500);
    const source = (at && at[1]) || (stack && `${stack[1]}:${stack[2]}`) || "";
    failures.push({ name: f[1].replace(/^# Subtest: /, ""), kind: classifyMessage(body), message: message || body.trim().split(/\r?\n/).find(Boolean) || "no message", source, file: source.startsWith("tests/") ? source.split(":")[0] : null });
  }
  return { totals, failures };
}

function sourceExists(root, src) {
  const f = String(src || "").split(":")[0];
  if (!f || !/\.(js|cjs|mjs)$/.test(f)) return null;
  try { return fs.existsSync(path.join(root, f)) ? f : null } catch (e) { return null }
}

function summarise(parsed, { root = process.cwd() } = {}) {
  const byKind = {};
  for (const f of parsed.failures) byKind[f.kind] = (byKind[f.kind] || 0) + 1;
  return {
    totals: parsed.totals, byKind,
    failures: parsed.failures.map(f => ({
      ...f,
      likelySource: f.source.startsWith("tests/") ? null : sourceExists(root, f.source),
      repro: f.file ? `node --test ${f.file}` : null,
    })),
  };
}

function markdown(summary) {
  const out = [`# Failure triage`, "", `tests ${summary.totals.tests ?? "?"}, pass ${summary.totals.pass ?? "?"}, fail ${summary.totals.fail ?? "?"}`, ""];
  if (!summary.failures.length) out.push("No failing tests in this log.");
  else {
    out.push("| kind | test | likely source | reproduction |", "|---|---|---|---|");
    for (const f of summary.failures) {
      const name = String(f.name).replace(/[\\|]/g, "\\$&");
      out.push(`| ${f.kind} | ${name} | ${f.likelySource || "-"} | ${f.repro ? "`" + f.repro + "`" : "-"} |`);
    }
    out.push("", "## Messages", "");
    for (const f of summary.failures) out.push(`- **${f.kind}** ${f.name}: ${f.message}`);
  }
  return out.join("\n") + "\n";
}

function main() {
  const arg = process.argv.slice(2).find(a => !a.startsWith("--"));
  let text = "";
  try { text = !arg || arg === "-" ? fs.readFileSync(0, "utf8") : fs.readFileSync(arg, "utf8") } catch (e) { console.error("usage: triage.js <tap-log|->"); process.exit(2); }
  const summary = summarise(parseTap(text));
  console.log(process.argv.includes("--json") ? JSON.stringify(summary, null, 1) : markdown(summary));
}

if (require.main === module) main();
module.exports = { parseTap, classifyMessage, summarise, markdown, KINDS };
