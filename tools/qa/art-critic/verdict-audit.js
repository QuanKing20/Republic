"use strict";
// False-approval and false-rejection audit for the independent critic.
//
// A verdict is not a coin: every finding keeps its measured value and its threshold. This audit asks how far each
// accepted screen sits from its nearest limit (a thin pass is a likely false approval) and how far each rejected or
// revised screen sits past its failing limit (a thin fail is a likely false rejection). It changes no threshold and
// sets no verdict; it orders the evidence so a person can inspect the weakest decisions first.
//
//   node tools/qa/art-critic/verdict-audit.js
const fs = require("node:fs"), path = require("node:path");
const { evaluate } = require("./rubric");
const { nearestMargin, marginOf } = require("./comparison-group");

const ROOT = path.join(__dirname, "..", "..", "..");
const QA = path.join(ROOT, "qa-report", "art-critic");
const EVIDENCE = path.join(__dirname, "evidence");
const TIGHT_PASS = 0.10;   // a pass within 10% of its limit
const TIGHT_FAIL = 0.10;   // a failure within 10% past its limit

function fromEvidenceFile() {
  const file = path.join(QA, "evidence.json");
  if (!fs.existsSync(file)) return [];
  const ev = JSON.parse(fs.readFileSync(file, "utf8"));
  return ev.cases.map(c => {
    const r = evaluate({ ...c.evidence, screen: c.screen, variant: c.variant, image: c.image });
    return { source: "calibration", id: c.id, screen: c.screen, variant: c.variant, label: c.label,
      decision: r.decision, functional: r.functional, artistic: r.artistic, findings: r.findings };
  });
}

function fromBatchFiles() {
  const out = [];
  for (const f of fs.readdirSync(EVIDENCE).filter(x => /^heldout-batch-\d+\.json$/.test(x))) {
    const b = JSON.parse(fs.readFileSync(path.join(EVIDENCE, f), "utf8"));
    const expected = new Map();
    for (const g of b.screen.groups) for (const v of g.views) expected.set(v.id, { expect: v.expect, group: g.id, partition: g.partition });
    for (const c of Object.values(b.cases)) {
      const e = expected.get(c.id) || {};
      out.push({ source: "heldout-" + b.batch, id: c.id, screen: c.screen, variant: c.variant, label: e.expect || null,
        group: e.group || null, partition: e.partition || null, decision: c.decision, functional: c.functional,
        artistic: c.artistic, findings: c.findings });
    }
  }
  return out;
}

function fromArchiveFile() {
  const file = path.join(EVIDENCE, "archive-executive.json");
  if (!fs.existsSync(file)) return [];
  const a = JSON.parse(fs.readFileSync(file, "utf8"));
  return (a.cases || []).filter(c => c.verdict && Array.isArray(c.verdict.findings)).map(c => ({
    source: "archive-executive", id: c.id, screen: c.screen, variant: "direction-" + c.dir, label: null,
    decision: c.decision, functional: c.functional, artistic: c.artistic, findings: c.verdict.findings,
  }));
}

function auditCase(c) {
  const fails = c.findings.filter(f => f.status === "fail");
  const measured = c.findings.filter(f => f.status === "pass" && marginOf(f.value, f.threshold) != null);
  const tightestPass = nearestMargin(c.findings);
  const worstFail = fails.map(f => ({ id: f.id, kind: f.kind, value: f.value, threshold: f.threshold, margin: marginOf(f.value, f.threshold) }))
    .filter(f => f.margin != null).sort((a, b) => b.margin - a.margin)[0] || null;
  const hardFail = fails.some(f => f.kind === "hard");
  // findings stay on the case so the diversity block can read the measured values; the report strips them.
  return { ...c, measuredCriteria: measured.length, fails: fails.map(f => f.id),
    tightestPass, worstFail, thinPass: c.decision === "accept" && tightestPass != null && tightestPass.margin < TIGHT_PASS,
    thinFail: c.decision !== "accept" && c.decision !== "abstain" && !hardFail && worstFail != null && worstFail.margin > -TIGHT_FAIL };
}

function main() {
  const cases = [...fromEvidenceFile(), ...fromBatchFiles(), ...fromArchiveFile()].map(auditCase);
  const by = (source) => cases.filter(c => c.source === source);
  const sources = [...new Set(cases.map(c => c.source))];
  const summary = {};
  for (const s of sources) {
    const rows = by(s);
    const accepts = rows.filter(r => r.decision === "accept");
    const fails = rows.filter(r => r.decision === "reject" || r.decision === "revise");
    summary[s] = {
      cases: rows.length, accept: accepts.length, revise: rows.filter(r => r.decision === "revise").length,
      reject: rows.filter(r => r.decision === "reject").length, abstain: rows.filter(r => r.decision === "abstain").length,
      thinAccepts: accepts.filter(r => r.thinPass).length,
      thinRejects: fails.filter(r => r.thinFail).length,
      tightestAccept: accepts.map(r => ({ id: r.id, margin: r.tightestPass ? r.tightestPass.margin : null, criterion: r.tightestPass ? r.tightestPass.id : null }))
        .filter(x => x.margin != null).sort((a, b) => a.margin - b.margin)[0] || null,
      tightestFail: fails.filter(r => r.worstFail).map(r => ({ id: r.id, margin: r.worstFail.margin, criterion: r.worstFail.id }))
        .sort((a, b) => b.margin - a.margin)[0] || null,
    };
  }
  const suspectApprovals = cases.filter(c => c.thinPass)
    .sort((a, b) => a.tightestPass.margin - b.tightestPass.margin)
    .map(c => ({ id: c.id, source: c.source, decision: c.decision, criterion: c.tightestPass.id, value: c.tightestPass.value,
      threshold: c.tightestPass.threshold, margin: Math.round(c.tightestPass.margin * 1000) / 1000, measuredCriteria: c.measuredCriteria }));
  const suspectRejections = cases.filter(c => c.thinFail)
    .sort((a, b) => b.worstFail.margin - a.worstFail.margin)
    .map(c => ({ id: c.id, source: c.source, decision: c.decision, criterion: c.worstFail.id, value: c.worstFail.value,
      threshold: c.worstFail.threshold, margin: Math.round(c.worstFail.margin * 1000) / 1000 }));

  // Would a stricter rule change a verdict? A policy that demands a positive margin on every measured criterion turns
  // each thin accept into a rejection. The question is whether those designs are defects or legitimate variety, so the
  // flips are split by provenance: a repair or a design already in the catalog is not a defect.
  const kindOf = c => /repaired/.test(c.variant || "") ? "repair" : c.label === "defect" ? "mutation" : c.source === "archive-executive" ? "catalog-direction" : "catalog-screen";
  const policies = [
    { id: "margin > 0", test: a => a.tightestPass.margin <= 0 },
    { id: "margin >= 0.10", test: a => a.tightestPass.margin < 0.10 },
  ];
  const counterfactual = policies.map(p => {
    const flips = cases.filter(c => c.decision === "accept" && c.tightestPass && p.test(c));
    const byKind = {};
    for (const f of flips) byKind[kindOf(f)] = (byKind[kindOf(f)] || 0) + 1;
    return { policy: p.id, acceptTotal: cases.filter(c => c.decision === "accept").length, flips: flips.length,
      byKind, ids: flips.map(f => f.id) };
  });

  // Diversity among accepted screens. A critic that rewards one visual language shows no spread; a critic that lets
  // several designs pass shows a range. Values come from the measured findings, not from an opinion.
  const metric = (c, id) => { const f = (c.findings || []).find(x => x.id === id && x.status !== "abstain"); return f ? f.value : null; };
  const accepted = cases.filter(c => c.decision === "accept");
  const diversity = {};
  for (const id of ["variety", "hierarchy", "density", "generic", "contrast"]) {
    const values = accepted.map(c => metric(c, id)).filter(v => typeof v === "number").sort((a, b) => a - b);
    if (!values.length) continue;
    diversity[id] = { n: values.length, min: values[0], median: values[Math.floor(values.length / 2)], max: values[values.length - 1],
      distinct: new Set(values).size };
  }

  const report = { schema: "republic.art.critic.verdict-audit/2", at: new Date().toISOString(),
    rule: "thin pass = accepted with a measured criterion within " + TIGHT_PASS + " of its limit; thin fail = rejected or revised on a subjective criterion within " + TIGHT_FAIL + " past its limit",
    summary, suspectApprovals, suspectRejections, counterfactual, diversity,
    cases: cases.map(({ findings, ...c }) => c) };
  fs.writeFileSync(path.join(EVIDENCE, "false-verdict-audit.json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(EVIDENCE, "FALSE-VERDICT-AUDIT.md"), markdown(report));
  console.log(JSON.stringify({ summary, suspectApprovals, suspectRejections }, null, 1));
}

function markdown(r) {
  const L = ["# False approvals and false rejections", ""];
  L.push("Revision evidence already in the tree. No threshold moved and no verdict changed; this orders the weakest", "decisions first. A thin margin is a reason to look, not a defect.", "");
  L.push("- " + r.rule + ".", "");
  L.push("## By source", "", "| source | cases | accept | revise | reject | abstain | thin accept | thin fail |", "|---|---|---|---|---|---|---|---|");
  for (const [s, x] of Object.entries(r.summary))
    L.push("| " + s + " | " + x.cases + " | " + x.accept + " | " + x.revise + " | " + x.reject + " | " + x.abstain + " | " + x.thinAccepts + " | " + x.thinRejects + " |");
  L.push("", "## Accepted screens closest to a limit", "", "| case | source | criterion | value | threshold | margin | measured criteria |", "|---|---|---|---|---|---|---|");
  for (const a of r.suspectApprovals.slice(0, 12))
    L.push("| " + a.id + " | " + a.source + " | " + a.criterion + " | " + a.value + " | " + a.threshold + " | " + a.margin + " | " + a.measuredCriteria + " |");
  if (!r.suspectApprovals.length) L.push("| none | - | - | - | - | - | - |");
  L.push("", "## Rejected or revised screens closest to a limit", "", "| case | source | decision | criterion | value | threshold | margin |", "|---|---|---|---|---|---|---|");
  for (const a of r.suspectRejections.slice(0, 12))
    L.push("| " + a.id + " | " + a.source + " | " + a.decision + " | " + a.criterion + " | " + a.value + " | " + a.threshold + " | " + a.margin + " |");
  if (!r.suspectRejections.length) L.push("| none | - | - | - | - | - | - |");
  L.push("", "## Counterfactual: would a stricter rule reject them?", "", "| policy | accepted now | would flip | repair | catalog design | mutation |", "|---|---|---|---|---|---|");
  for (const c of r.counterfactual || [])
    L.push("| " + c.policy + " | " + c.acceptTotal + " | " + c.flips + " | " + (c.byKind.repair || 0) + " | " + ((c.byKind["catalog-direction"] || 0) + (c.byKind["catalog-screen"] || 0)) + " | " + (c.byKind.mutation || 0) + " |");
  L.push("", "A policy that demands a positive margin would reject designs that already exist in the catalog. Those are",
    "false rejections, not repairs: the catalog screens are the reference, and a critic that fails them is too strict.", "");
  L.push("## Diversity among accepted screens", "", "| criterion | measured | min | median | max | distinct values |", "|---|---|---|---|---|---|");
  for (const [id, d] of Object.entries(r.diversity || {}))
    L.push("| " + id + " | " + d.n + " | " + d.min + " | " + d.median + " | " + d.max + " | " + d.distinct + " |");
  L.push("", "A wide range with many distinct values means accepted designs are not one template. A zero range would mean",
    "the critic rewards a single visual language.", "");
  L.push("", "## What this measured", "");
  L.push("- A thin pass and a thin fail are both counted; neither is repaired by moving a threshold.");
  L.push("- A screen rejected only by subjective criteria within the band is a candidate false rejection and is listed.");
  L.push("- A functional (hard) failure is never a thin fail: the hard gates are objective.");
  L.push("");
  return L.join("\n");
}

main();
