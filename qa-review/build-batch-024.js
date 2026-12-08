"use strict";
// Review batch 024 (claude-qa lane, issue #65): tests/qa-diag.test.js, 134 function tasks (the regression tests of the diagnostics themselves: the healthy-world cache, expectFires and its injected defects, the engine, collector, static,
// playthrough, aggregate and report tests). Read in full, with the rule of the project in mind: a test that cannot fail protects nothing.
// Findings: (1) IMPROVEMENT, repaired: the old guard "every registered check is exercised" only looked for the id as a quoted string, which a quiet-only test or a comment satisfies. fire() now records every check that reported a finding on an injected
// defect and a last test requires all 43 to have done so (verified by deleting one expectFires: it names the check). (2) IMPROVEMENT, repaired: the disp.tokens test had no quiet-on-healthy baseline (a check that always fires would have passed)
// and accepted any finding; it now checks both. (3) Every injection (the g => g.run("...") closures) is a single, named defect in a copy of a healthy game; expectFires first requires silence on the healthy copy.
// Usage: node qa-review/build-batch-024.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch024."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tests/qa-diag.test.js";
const BY = {
  healthy: "the shared healthy world: simulates 14 quarters once per seed, then gives every later request a brand-new game context with that world's saved state and random stream restored (fast, deterministic, and no test can leak a declaration into another).",
  ids: "check:key labels of findings, for readable assertion messages.",
  fire: "runs the named diagnostic(s) on a game and returns its findings; now also records each check that reported anything (the 'every check has fired' test reads that set).",
  expectFires: "the standard test of a diagnostic: it must be silent on a healthy game, report the injected defect, and (when a key part is given) name it; registered under 'diagnostic <id> fires on: <defect>'.",
  night: "builds a consistent election night in G.en (300 to 238 electoral votes, every state D 55%) and optionally applies one mutation.",
  load: "the game factory that diagnostics use for load tests (hooked to inject a lossy or clobbering loader).",
  stub: "stand-in for the households ledger and the story verdict used to test law.ledger-null without the full UI.",
  mk: "builds a finding or a run record for the collector and aggregate tests.", mkRun: "builds a run record (strategy, wins, bills) for the aggregate observations.",
  run: "test helper or a check body (a thrower in the engine test, or the child process helper of the publish test).", probe: "stub page for disp.stale: a game plus a fake html reader with the year fixed at 2040.",
  R: "stub reporter that collects what a check reports.", g: "git helper of the publish test (fixed identity).", pub: "runs publish.js against a throwaway bare repository.", show: "reads a file from the results branch.",
  has: "finding with this check and key part.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), c = s.replace(/\s+/g, " "); let disp = "reviewed-no-finding", extra = {}, ev;
  if (t.name === "fire") { disp = "improvement"; extra = { nextAction: "None: fire() records every check that reported a finding, and the final test of the file fails for any registered check that never did (checked by deleting one expectFires).", status: "fixed" }; }
  if (BY[t.name]) ev = BY[t.name];
  else if (/^g => g\.run\(/.test(c) || /^g => \{ g\.run\(/.test(c)) ev = "one injected defect in a copy of the healthy game (the title of its expectFires names it); the check must be silent before it and report it after.";
  else if (/D\.REGISTRY\.filter\(c => !me\.includes/.test(c) || /^c => !me\.includes/.test(c)) { disp = "improvement"; extra = { nextAction: "None: superseded by the final test, which requires each check to have fired on an injected defect (a quoted id in a quiet-only test or a comment no longer satisfies it).", status: "fixed" }; ev = "the old existence guard: every registered check id appears quoted in this file."; }
  else if (/disp\.tokens/.test(c)) { disp = "improvement"; extra = { nextAction: "None: the test now checks silence on the healthy game first and that the finding names the undefined text.", status: "fixed" }; ev = "undefined text injected into a screen; was missing the healthy baseline."; }
  else if (/^\(\) => \{ const g = healthy\(\)/.test(c)) ev = "a named diagnostic test: quiet on the healthy game (asserted first), then one injected defect that must be reported, with the key or text checked where the test names one.";
  else if (/^x => |^c => |^o => |^\(_, i\) => /.test(c)) ev = "predicate or projection on a finding, a check or an observation inside an assertion.";
  else if (/^\(\) => \{/.test(c)) ev = "a test body of the engine, collector, static, playthrough, aggregate, report or publish tests: each asserts a specific outcome on a fixture and some assert its absence on a healthy fixture.";
  else if (/^\(\) => run\(|^\(\) => pub\(|^\(\.\.\.a\)|^f => run\(/.test(c)) ev = "child-process helper of the publish test (a throwaway bare repository).";
  else if (/^\(\) => load\(\)$/.test(c)) ev = "restores the normal game factory after a hooked load test.";
  else if (/^html => /.test(c)) ev = "stub page for disp.stale.";
  else if (/^\(k, a\) =>/.test(c)) ev = "stub reporter.";
  else if (/^\(\) \{ throw/.test(c)) ev = "a check that throws, to prove the engine reports it instead of hiding it.";
  else throw new Error("no rule for " + one(s, 120));
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch024.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "024", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
