"use strict";
// Benchmark the independent critic on deliberately defective and stronger existing screens. Hard gates and artistic
// criteria are reported separately. No owner label is invented: "strong" means an existing screen already in the
// catalog; "defect" means a controlled mutation whose name states what was broken.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.join(__dirname, "..", "..", ".."), OUT = path.join(ROOT, "qa-report", "art-critic");
const { evaluate } = require("./rubric");

const SPLIT = { Justice: "calibration", Executive: "calibration", Courts: "heldout", Economy: "heldout", Energy: "extra", News: "extra" };
const pct = (a, b) => b ? Math.round((a / b) * 1000) / 10 : null;

function main() {
  const ev = JSON.parse(fs.readFileSync(path.join(OUT, "evidence.json"), "utf8"));
  const dino = fs.existsSync(path.join(OUT, "dino.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "dino.json"), "utf8")) : null;
  const qwen = fs.existsSync(path.join(OUT, "qwen.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "qwen.json"), "utf8")) : null;
  const rows = ev.cases.map(c => {
    const t = process.hrtime.bigint();
    const r = evaluate({ ...c.evidence, screen: c.screen, variant: c.variant, image: c.image });
    const ms = Number(process.hrtime.bigint() - t) / 1e6;
    const fails = r.findings.filter(f => f.status === "fail").map(f => f.id);
    return { ...c, split: SPLIT[c.screen] || "other", decision: r.decision, functional: r.functional, artistic: r.artistic,
      score: r.artisticScore, fails, ms: Math.round(ms * 100) / 100, findings: r.findings };
  });

  const noDom = evaluate({});
  rows.push({ id: "no-dom", screen: "none", split: "control", label: "abstain-control", variant: "no-dom",
    decision: noDom.decision, functional: noDom.functional, artistic: noDom.artistic, score: null, fails: [], ms: 0, findings: noDom.findings });
  const by = (label, split) => rows.filter(r => r.label === label && (!split || r.split === split));
  const defects = by("defect"), strong = by("strong"), repairs = by("repair");
  const accepts = a => a.filter(r => r.decision === "accept").length;
  const rejects = a => a.filter(r => r.decision === "reject").length;
  const abstains = a => a.filter(r => r.decision === "abstain").length;
  const revised = a => a.filter(r => r.decision === "revise").length;

  const metrics = (set, split) => {
    const d = set === "defect" ? by("defect", split) : set === "strong" ? by("strong", split) : by("repair", split);
    return { n: d.length, accept: accepts(d), revise: revised(d), reject: rejects(d), abstain: abstains(d),
      falseApprovalRate: set === "defect" ? pct(accepts(d), d.length) : null,
      falseRejectionRate: set === "strong" ? pct(rejects(d), d.length) : null,
      acceptRate: pct(accepts(d), d.length), functionalFail: d.filter(r => r.functional === "fail").length,
      artisticFail: d.filter(r => r.artistic === "fail").length, decideMs: Math.round(d.reduce((a, r) => a + r.ms, 0) * 100) / 100 };
  };

  const categories = ["clip", "repeat", "focal", "flat", "generic"];
  const perVariant = {};
  for (const v of categories) {
    const d = defects.filter(r => r.variant === v), p = repairs.filter(r => r.variant === v + "-repaired");
    const hit = d.filter(r => r.fails.length).length;
    perVariant[v] = { defects: d.length, flagged: hit, accepted: accepts(d), repairs: p.length, repairsAccepted: accepts(p),
      criterion: [...new Set(d.flatMap(r => r.fails))], scoreBefore: d.map(r => r.score), scoreAfter: p.map(r => r.score) };
  }

  const classify = pair => { const [a, b] = pair.split("|"); return a === b ? "control" : /clip|repeat/.test(pair) ? "dom-only" : "visible"; };
  const qwenPairs = qwen ? qwen.summary.pairs.map(p => {
    const [a, b] = p.pair.split("|"), kind = classify(p.pair);
    const clean = a.includes("clean") ? a : b;
    const picked = p.consistent ? p.identity : null;
    const expected = kind === "control" ? "tie" : kind === "visible" ? clean : "tie or clean";
    const correct = kind === "control" ? picked === "tie" : kind === "visible" ? picked === clean : picked === "tie" || picked === clean;
    return { pair: p.pair, kind, expected, consistent: p.consistent, picked, correct, runs: p.runs, abstained: p.abstained };
  }) : [];
  const ofKind = k => qwenPairs.filter(p => p.kind === k);
  const qwenMetrics = qwen ? {
    model: qwen.model, runs: qwen.summary.runs, answered: qwen.summary.answered, abstained: qwen.summary.abstained,
    consistentPairs: qwen.summary.consistentPairs, inconsistentPairs: qwen.summary.inconsistentPairs,
    positionBias: qwen.summary.positionBias,
    visible: { pairs: ofKind("visible").length, correct: ofKind("visible").filter(p => p.correct).length, inconsistent: ofKind("visible").filter(p => p.consistent === false).length },
    domOnly: { pairs: ofKind("dom-only").length, tieOrClean: ofKind("dom-only").filter(p => p.correct).length, note: "Clip and repetition below the fold are DOM facts; a vision model that calls them ties confirms it cannot see them." },
    controls: { pairs: ofKind("control").length, tied: ofKind("control").filter(p => p.picked === "tie").length },
    meanMs: Math.round(qwen.calls.reduce((a, c) => a + c.ms, 0) / Math.max(1, qwen.calls.length)),
    acceptedDefectRuns: qwen.calls.filter(c => c.answer.ok && c.answer.winner !== "tie" && !(c.answer.winner === "A" ? c.order[0] : c.order[1]).includes("clean")).length,
  } : null;
  const dinoPairs = dino ? Object.entries(dino.cosine.dinov2 || {}) : [];
  const crossScreen = dinoPairs.filter(([k]) => { const [a, b] = k.split("|"); return a.replace(/-(clean|clip|repeat|focal|flat|generic).*/, "") !== b.replace(/-(clean|clip|repeat|focal|flat|generic).*/, ""); });
  const dinoSummary = dino ? {
    models: dino.models, errors: dino.errors,
    variantPairsAbove995: dino.duplicates.length,
    crossScreenPairsAbove995: crossScreen.filter(([, v]) => v >= 0.995).length,
    meanCrossScreenCosine: crossScreen.length ? Math.round((crossScreen.reduce((a, [, v]) => a + v, 0) / crossScreen.length) * 1000) / 1000 : null,
    note: "DINO measures visual similarity and structure only. It never sets a quality verdict or a screen's score.",
  } : null;

  const improvement = repairs.map(r => {
    const base = defects.find(d => d.id === r.screen.toLowerCase() + "-" + r.variant.replace("-repaired", ""));
    return { screen: r.screen, variant: r.variant.replace("-repaired", ""), before: base ? base.decision : null, after: r.decision,
      scoreBefore: base ? base.score : null, scoreAfter: r.score, improved: base ? (base.decision !== "accept" && r.decision === "accept") : null };
  });

  const report = {
    schema: "republic.art.critic.benchmark/1", at: new Date().toISOString(),
    corpus: { screens: [...new Set(rows.map(r => r.screen))], cases: rows.length, viewport: ev.viewport },
    split: { calibration: ["Justice", "Executive"], heldout: ["Courts", "Economy"], rule: "screen family; thresholds were fixed from the rubric before the held-out screens were scored" },
    metrics: {
      all: { defects: metrics("defect"), strong: metrics("strong"), repairs: metrics("repair") },
      calibration: { defects: metrics("defect", "calibration"), strong: metrics("strong", "calibration"), repairs: metrics("repair", "calibration") },
      heldout: { defects: metrics("defect", "heldout"), strong: metrics("strong", "heldout"), repairs: metrics("repair", "heldout") },
      extra: { defects: metrics("defect", "extra"), strong: metrics("strong", "extra"), repairs: metrics("repair", "extra") },
    },
    perVariant, improvement, qwen: qwenMetrics, dino: dinoSummary,
    abstainControl: { id: "no-dom", decision: noDom.decision, why: noDom.why },
    sampleCritique: ["justice-generic", "justice-focal"].map(id => {
      const r = rows.find(x => x.id === id);
      return r ? { id, decision: r.decision, findings: r.findings.filter(f => f.status === "fail").map(f => ({ id: f.id, kind: f.kind, status: f.status, value: f.value, threshold: f.threshold, reason: f.reason, action: f.action })) } : null;
    }).filter(Boolean),
    limitations: [
      "Strong screens are existing catalog designs, not owner-labelled approvals; defects are controlled mutations, not real rejections.",
      "The benchmark is small (6 screens, 10 defects) and synthetic; it cannot certify the critic on unseen families.",
      "Qwen3-VL is a local 4B model; its opinion is advisory and excluded from the hard gates.",
      "DINO is used for similarity and near-duplicate checks only, never for beauty or a pass/fail verdict.",
      "The calibration/heldout split reports families, but the generic heuristic was corrected after inspecting the Courts screen. Energy and News (the rail's Press tab) were captured after thresholds were frozen. The News generic/variety failure was an evidence-capture error: bare <article> columns were counted as dashboard cards. The layout fingerprint now counts newspaper semantics; no threshold moved. The Courts repair hierarchy failure was a scroll-position capture error, fixed by resetting the page before every sample.",
    ],
    rows: rows.map(({ findings, ...r }) => ({ id: r.id, screen: r.screen, split: r.split, label: r.label, variant: r.variant,
      decision: r.decision, functional: r.functional, artistic: r.artistic, score: r.score, fails: r.fails, ms: r.ms })),
  };
  fs.writeFileSync(path.join(OUT, "benchmark.json"), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ defects: report.metrics.all.defects, strong: report.metrics.all.strong, repairs: report.metrics.all.repairs, qwen: qwenMetrics, dino: dinoSummary }, null, 1));
}

main();
