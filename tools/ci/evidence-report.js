#!/usr/bin/env node
"use strict";
// Exact-revision evidence report for serialized integration (read-only: it never merges, closes, dispatches or changes refs).
//   node tools/ci/evidence-report.js PR [--review=URL] [--assembly=FILE] [--findings=FILE] [--json] [--out=FILE]
// Everything is read from GitHub for ONE PR at ONE (base, head, combined) triple and the triple is re-read at the end; if it moved, the report says HOLD.
// The verdict logic is `inspect()` of the integration controller itself (no second, weaker implementation), plus facts only a report needs:
// the combined TREE, regression-risk class, the shard-assembly digest, the independent reviewer reference and unresolved findings.
// "READY-FOR-DECISION" means every machine-checkable item is present and exact. It is not a merge authorization: a person (the owner) decides.
const fs = require("node:fs"), path = require("node:path");
const C = require("./integration-controller"), R = require("./risk");
const SHA = /^[0-9a-f]{40}$/;

function build(n, opt = {}) {
  const io = C.io, hold = [], at = new Date(opt.now || Date.now()).toISOString();
  const base = C.currentBase(), prot = (() => { try { return io.api("branches/" + encodeURIComponent("chatgpt/integrated-alpha") + "/protection"); } catch { return null; } })();
  const gate = C.inspect(n, base, prot), pr = io.api("pulls/" + n);
  const head = pr.head && pr.head.sha, combined = pr.merge_commit_sha;
  const rep = { schema: 1, kind: "exact-revision-evidence", generated: at, authorizes: false, pr: n, title: pr.title || null, state: pr.state, draft: !!pr.draft, target: pr.base && pr.base.ref,
    revision: { base: pr.base && pr.base.sha, head, combined: combined || null, currentTargetTip: base, tree: null },
    gate: { status: gate.status, reasons: gate.reasons, gateChanged: !!gate.gateChanged, run: gate.run || null }, workflows: null, risk: null, assembly: null, review: null, findings: null, hold, verdict: null };
  try { if (SHA.test(combined || "")) rep.revision.tree = io.api("git/commits/" + combined).tree.sha; } catch { /* reported below */ }
  if (!rep.revision.tree) hold.push("combined tree could not be read");
  // checks per workflow, with job-level state taxonomy from the stack audit
  try { const row = C.auditStack([n]).rows[0]; rep.workflows = row.error ? { error: row.error } : Object.fromEntries(Object.entries(row.checks).map(([k, v]) => [k, { state: v.state, ok: !!v.ok, run: v.run || null, attempt: v.attempt || null, conclusion: v.conclusion || null, jobs: (v.required || []).map(j => j.name + ":" + j.state) }])); if (row.changedDuringAudit) hold.push("PR changed while the audit read it"); if (row.error) hold.push("evidence read failed"); } catch (e) { hold.push("workflow audit failed: " + e.message); }
  // risk class from the PR's full file inventory
  try { const files = io.pages("pulls/" + n + "/files?per_page=100"); if (files.length !== pr.changed_files) throw Error("incomplete file inventory"); rep.risk = R.assess(files.flatMap(f => [f.filename, ...(f.previous_filename ? [f.previous_filename] : [])]), { testsDir: null }); }
  catch (e) { hold.push("risk class unavailable: " + e.message); }
  // shard assembly (full suite) evidence, if supplied
  if (opt.assembly) {
    try { const a = JSON.parse(fs.readFileSync(opt.assembly, "utf8")); rep.assembly = { ok: a.ok === true, commit: a.commit, of: a.of, casesDigest: a.casesDigest, cases: a.totals && a.totals.cases, files: a.totals && a.totals.files, problems: a.problems };
      if (!a.ok) hold.push("shard assembly is not ok"); else if (a.commit !== combined && a.commit !== head) hold.push(`shard assembly was run on ${String(a.commit).slice(0, 12)}, not on this head or combined revision`); }
    catch (e) { hold.push("shard assembly unreadable: " + e.message); }
  } else hold.push("no shard-assembly evidence supplied (--assembly)");
  rep.review = opt.review ? { reference: opt.review } : null; if (!opt.review) hold.push("no independent technical review reference (--review)");
  if (opt.findings) { try { const f = JSON.parse(fs.readFileSync(opt.findings, "utf8")); rep.findings = f; const open = (f.findings || f).filter(x => x && x.status !== "resolved" && x.status !== "wontfix-accepted"); if (open.length) hold.push(open.length + " unresolved finding(s)"); } catch (e) { hold.push("findings unreadable: " + e.message); } }
  else hold.push("no findings list supplied (--findings); state 'none' explicitly with an empty list");
  if (gate.status !== "review-required") hold.push("integration gate: " + gate.reasons.join("; "));
  if (gate.gateChanged) hold.push("candidate changes the acceptance gate: evidence is self-attested; re-run the base gate against the combined tree");
  if (rep.risk && rep.risk.full_required && !rep.assembly) hold.push("risk class requires FULL acceptance and no assembled full-suite evidence exists");
  // final re-read: nothing above may describe a different revision
  try { const again = io.api("pulls/" + n); if (again.head.sha !== head || again.base.sha !== pr.base.sha || again.merge_commit_sha !== combined || C.currentBase() !== base) hold.push("head, base, combined revision or target tip moved while the report was built"); } catch { hold.push("final revision re-read failed"); }
  rep.verdict = hold.length ? "HOLD" : "READY-FOR-DECISION";
  return rep;
}

function markdown(r) {
  const s = x => (x ? "`" + String(x).slice(0, 12) + "`" : "—"), L = [];
  L.push(`### Evidence for PR ${r.pr} — **${r.verdict}**`, "", `Generated ${r.generated}. Read-only; authorizes nothing.`, "",
    "| Revision | Value |", "|---|---|", `| head | ${s(r.revision.head)} |`, `| base | ${s(r.revision.base)} |`, `| combined (test merge) | ${s(r.revision.combined)} |`, `| combined tree | ${s(r.revision.tree)} |`, `| target tip now | ${s(r.revision.currentTargetTip)} |`, "");
  if (r.workflows) { L.push("| Workflow | State | Run | Attempt |", "|---|---|---|---|"); for (const [k, v] of Object.entries(r.workflows)) L.push(`| ${k} | ${v.state || v.error} | ${v.run || "—"} | ${v.attempt || "—"} |`); L.push(""); }
  if (r.risk) L.push(`Risk: **${r.risk.level}** (${r.risk.classes.map(c => c.id).join(", ")}). ${r.risk.acceptance}.`, "");
  if (r.assembly) L.push(`Shard assembly: ${r.assembly.ok ? "ok" : "NOT OK"}, ${r.assembly.cases} cases in ${r.assembly.files} files over ${r.assembly.of} shard(s), digest ${s(r.assembly.casesDigest)}.`, "");
  L.push(`Independent review: ${r.review ? r.review.reference : "**missing**"}`, "");
  if (r.hold.length) { L.push("Reasons for HOLD:", ...r.hold.map(h => "- " + h), ""); }
  else L.push("Every machine-checkable item is present and exact. The merge decision belongs to the owner via the serialized controller.", "");
  L.push("---", "_Generated by [Claude Code](https://claude.ai/code)_"); return L.join("\n");
}

function main(argv) {
  const pos = argv.filter(a => !a.startsWith("--")), opt = Object.fromEntries(argv.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
  const n = +pos[0]; if (!Number.isInteger(n) || n < 1) { console.error("usage: node tools/ci/evidence-report.js PR [--review=URL] [--assembly=FILE] [--findings=FILE] [--json] [--out=FILE]"); process.exit(2); }
  let rep; try { rep = build(n, opt); } catch (e) { console.error("evidence read failed; no acceptance inferred: " + e.message); process.exit(1); }
  const text = opt.json ? JSON.stringify(rep, null, 2) : markdown(rep);
  if (opt.out) fs.writeFileSync(opt.out, text + "\n"); else console.log(text);
  process.exit(rep.verdict === "HOLD" ? 3 : 0);
}
if (require.main === module) main(process.argv.slice(2));
module.exports = { build, markdown };
