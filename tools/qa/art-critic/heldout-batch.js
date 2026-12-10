"use strict";
// Held-out comparison batch for the independent critic.
//
// Each group is a small set of views of one design family with an expectation written from the design's provenance
// (a named controlled mutation, its repair, a reload, a second width). The critic judges every view on its own; the
// group is correct only when every view meets its expectation. Each pair is then shown to a local vision model in
// both orders under one or more prompts and, when asked, several models, so quality, consistency and uncertainty are
// measured on identical examples. Nothing is tuned after a run: the spec declares the expectations and the prompt
// text is hashed into the receipt.
//
//   NODE_PATH=<playwright node_modules> node tools/qa/art-critic/heldout-batch.js
//     [--batch=2] [--prompts=strict,plain] [--models=qwen3-vl:4b-instruct,qwen3-vl:8b-instruct] [--out=stem] [--qwen=0]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { execSync } = require("node:child_process");
const { fresh, applyVariant, applyRepair, measure } = require("./dom-evidence");
const { evaluate } = require("./rubric");
const { reviewGroups, reviewComparisons, parseRelationAnswer, mutationCheck } = require("./comparison-group");
const { specFor, pairOf, PROMPTS } = require("./heldout-specs");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic", "heldout");
const EVIDENCE = path.join(__dirname, "evidence");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const BATCH = Number(arg("batch") || 1);
const SPEC = specFor(BATCH);
const QWEN = arg("qwen") !== "0";
const PROMPT_NAMES = (arg("prompts") || "plain,grounded").split(",").map(s => s.trim()).filter(Boolean);
const MODELS = (arg("models") || process.env.ART_CRITIC_QWEN || "qwen3-vl:4b-instruct").split(",").map(s => s.trim()).filter(Boolean);
const STEM = arg("out") || "heldout-batch-" + BATCH;

const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");
const rss = () => Math.round((process.memoryUsage().rss / 1048576) * 10) / 10;
const round = v => Math.round(v * 1000) / 1000;

function revisionPin() {
  // The pin covers what the measurement reads: the app, plus the four modules that turn pages into evidence. A change
  // to a runner or a spec does not alter a capture; a change to these files does, so it must be committed first.
  const measured = ["index.html", "src", "assets", "tools/qa/art-critic/dom-evidence.js", "tools/qa/art-critic/rubric.js",
    "tools/qa/art-critic/layout-audit.js", "tools/qa/art-critic/decision-audit.js"];
  const dirty = execSync(["git", "status", "--porcelain", "--untracked-files=no", "--", ...measured].join(" "), { cwd: ROOT }).toString().trim();
  if (dirty) throw new Error("measured files differ from HEAD; the revision pin would be false:\n" + dirty);
  return execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
}

async function captureAll(page, revision) {
  fs.mkdirSync(OUT, { recursive: true });
  const cases = {};
  for (const [id, spec] of Object.entries(SPEC.captures)) {
    await page.setViewportSize({ width: spec.width, height: spec.width === 1920 ? 1080 : 900 });
    await fresh(page, spec.screen);
    if (spec.variant.endsWith("-repaired")) {
      const base = spec.variant.replace("-repaired", "");
      await applyVariant(page, base);
      await applyRepair(page, base);
    } else if (spec.variant !== "clean") {
      await applyVariant(page, spec.variant);
    }
    const png = path.join(OUT, id + ".png");
    await page.screenshot({ path: png });
    const evidence = await measure(page);
    const r = evaluate({ ...evidence, screen: spec.screen, variant: spec.variant, image: path.relative(ROOT, png).split(path.sep).join("/") });
    cases[id] = { id, screen: spec.screen, variant: spec.variant, width: spec.width,
      image: path.relative(ROOT, png).split(path.sep).join("/"), imageHash: sha256(fs.readFileSync(png)), decision: r.decision,
      functional: r.functional, artistic: r.artistic, score: r.artisticScore,
      fails: r.findings.filter(f => f.status === "fail").map(f => f.id),
      unmeasured: r.findings.filter(f => f.status === "abstain").map(f => f.id), revision, evidence, findings: r.findings };
    console.log(JSON.stringify({ capture: id, decision: r.decision, functional: r.functional, score: r.artisticScore, fails: cases[id].fails }));
  }
  return cases;
}

async function toJpeg(page, pngPath, jpgPath, width = 640) {
  const data = fs.readFileSync(pngPath).toString("base64");
  await page.setViewportSize({ width, height: 480 });
  await page.setContent('<img id="shot" alt="" style="display:block;width:' + width + 'px" src="data:image/png;base64,' + data + '">');
  await page.waitForFunction(() => { const i = document.getElementById("shot"); return i && i.complete && i.naturalWidth > 0; });
  await (await page.$("#shot")).screenshot({ path: jpgPath, type: "jpeg", quality: 82 });
  await page.setContent("");
}

async function ask(model, a, b, prompt) {
  const t = Date.now();
  const body = { model, prompt, images: [a, b], stream: false, format: "json",
    options: { temperature: 0, num_predict: 400, num_ctx: 8192 } };
  try {
    const res = await fetch("http://127.0.0.1:11434/api/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json();
    return { ms: Date.now() - t, text: j.response || "", error: j.error || null };
  } catch (e) { return { ms: Date.now() - t, text: "", error: e.message }; }
}

// A prompt that names a side needs the facts of that side in that order.
function promptFor(name, pair, firstScreen) {
  const requiresRelation = name !== "plain";
  const text = PROMPTS[name]({ tab: firstScreen, facts: pair.factsA + " || " + pair.factsB, factsA: pair.factsA, factsB: pair.factsB, diff: pair.diff });
  return { text, requiresRelation };
}

function confidenceStats(rows, expectedOf) {
  const values = rows.flatMap(r => r.runs.filter(x => x.answer && x.answer.ok && x.answer.winner !== "tie" && x.answer.winner !== "abstain")
    .map(x => ({ value: x.answer.confidence, met: (x.answer.winner === "a" ? r.a : r.b) === expectedOf(r) })));
  const mean = a => a.length ? round(a.reduce((s, x) => s + x.value, 0) / a.length) : null;
  return { decisive: values.length, meanWhenMet: mean(values.filter(v => v.met)), meanWhenNotMet: mean(values.filter(v => !v.met)) };
}

function uncertaintyStats(rows) {
  const of = rel => rows.filter(r => r.relation === rel).flatMap(r => r.runs);
  const rate = (runs, want) => runs.length ? round(runs.filter(x => x.answer && x.answer.ok && String(x.answer.winner) === want).length / runs.length) : null;
  return {
    incomparableAbstainRate: rate(of("other-institution"), "abstain"),
    incomparableDecisiveRuns: of("other-institution").filter(x => x.answer && x.answer.ok && !["tie", "abstain"].includes(String(x.answer.winner))).length,
    identityTieRate: rate([...of("identical"), ...of("same-design-other-width")], "tie"),
  };
}

(async () => {
  const started = Date.now();
  let peakRss = rss();
  const revision = revisionPin();
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const cases = await captureAll(page, revision);
  peakRss = Math.max(peakRss, rss());

  const groups = SPEC.groups.map(g => ({ id: g.id, family: g.family, partition: g.partition, relation: g.relation, kind: g.kind,
    expectVision: g.expectVision, views: g.views.map(v => ({ id: v.c, screen: SPEC.captures[v.c].screen, variant: SPEC.captures[v.c].variant,
      width: SPEC.captures[v.c].width, imageHash: cases[v.c].imageHash, decision: cases[v.c].decision, expect: v.expect,
      reference: v.reference === true, revision, partition: g.partition })) }));
  // A mutation that did not produce its own failure mode is not evidence. The group is marked invalid instead of
  // being reported as a critic error.
  const evidenceErrors = [];
  for (const id of Object.keys(SPEC.captures)) {
    const check = mutationCheck(SPEC.captures[id].variant, cases[id].evidence);
    if (check.applicable && !check.ok) evidenceErrors.push({ id, message: "mutation not applied: " + id + " - " + check.reason });
  }
  const screened = reviewGroups(revision, groups, { target: 40, evidenceErrors });

  const qwen = { enabled: QWEN, models: {}, calls: [], promptSha256: {}, errors: [] };
  for (const name of PROMPT_NAMES) qwen.promptSha256[name] = sha256(PROMPTS[name]({ tab: "Economy", facts: "", factsA: "", factsB: "" }));

  if (QWEN) {
    const jdir = path.join(OUT, "jpeg");
    fs.mkdirSync(jdir, { recursive: true });
    for (const id of Object.keys(cases)) {
      if (!fs.existsSync(path.join(jdir, id + ".jpg"))) await toJpeg(page, path.join(OUT, id + ".png"), path.join(jdir, id + ".jpg"));
    }
    const b64 = id => fs.readFileSync(path.join(jdir, id + ".jpg")).toString("base64");
    const pairs = SPEC.groups.map(g => pairOf(g, cases));
    // Which view a decisive answer should name. Identity and incomparable pairs resolve to tie or abstain, so they
    // carry no decisive expectation and are excluded from the confidence split.
    const expectedOf = p => (p.expected === "clean" ? p.a : p.expected === "repaired" ? p.b : null);

    for (const model of MODELS) {
      qwen.models[model] = { prompts: {} };
      for (const name of PROMPT_NAMES) {
        const rows = [];
        for (const p of pairs) {
          const runs = [];
          for (const order of [[p.a, p.b], [p.b, p.a]]) {
            const { text, requiresRelation } = promptFor(name, p, SPEC.captures[order[0]].screen);
            const r = await ask(model, b64(order[0]), b64(order[1]), text);
            const answer = r.error ? { ok: false, error: r.error } : parseRelationAnswer(r.text, { requireRelation: requiresRelation });
            runs.push({ order, ms: r.ms, answer, raw: answer.ok ? null : r.text.slice(0, 300) });
            peakRss = Math.max(peakRss, rss());
            console.log(JSON.stringify({ model, prompt: name, pair: p.id, order, ms: r.ms, ok: answer.ok,
              winner: answer.ok ? answer.winner : null, relation: answer.relation || null, violation: answer.policyViolation === true, error: answer.error || null }));
          }
          rows.push({ id: p.id, family: p.family, relation: p.relation, expected: p.expected, a: p.a, b: p.b, runs });
        }
        const reviewed = reviewComparisons(revision, rows.map(r => ({ id: r.id, family: r.family, relation: r.relation, expected: r.expected,
          runs: r.runs.map(x => ({ order: x.order, answer: x.answer })) })));
        const ms = rows.flatMap(r => r.runs.map(x => x.ms));
        const decisive = rows.flatMap(r => r.runs.filter(x => x.answer.ok && !["tie", "abstain"].includes(String(x.answer.winner))));
        qwen.models[model].prompts[name] = { ...reviewed, model, prompt: name,
          calls: ms.length, meanMs: Math.round(ms.reduce((x, y) => x + y, 0) / Math.max(1, ms.length)),
          positionBias: decisive.length ? round(decisive.filter(x => x.answer.winner === "a").length / decisive.length) : null,
          confidence: confidenceStats(rows, expectedOf), uncertainty: uncertaintyStats(rows) };
        qwen.calls.push(...rows.map(r => ({ model, prompt: name, id: r.id, family: r.family, relation: r.relation, expected: r.expected,
          a: r.a, b: r.b, runs: r.runs })));
      }
    }
  }
  await browser.close();

  const report = {
    schema: "republic.art.critic.heldout-batch/2", at: new Date().toISOString(), batch: BATCH,
    revision, target: 40, families: SPEC.families, partitionRule: SPEC.partitionRule,
    prompts: Object.fromEntries(PROMPT_NAMES.map(n => [n, PROMPTS[n]({ tab: "Economy", facts: "A || B", factsA: "A", factsB: "B" })])),
    promptSha256: qwen.promptSha256, models: MODELS, screen: screened, cases, qwen,
    resource: { wallMs: Date.now() - started, peakRssMb: peakRss, captures: Object.keys(cases).length, qwenCalls: qwen.calls.reduce((a, c) => a + c.runs.length, 0),
      meanMsByModel: Object.fromEntries(Object.entries(qwen.models).map(([m, v]) => [m, Math.round(Object.values(v.prompts).reduce((a, p) => a + p.meanMs, 0) / Math.max(1, Object.keys(v.prompts).length))])) },
    errors, notes: [], limitations: [
      "Ten groups is one batch toward 40; the zero-failure bound is a sampling bound, not a certificate.",
      "Expectations come from provenance (a named mutation, a repair, a reload, a width), not from owner labels.",
      "A local 4B or 8B vision model is advisory; it never sets a group outcome or a screen decision.",
      "Shared clean references make some groups non-independent; the checker reports every capture used twice.",
    ],
  };
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE, STEM + ".json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(OUT, "batch-" + BATCH + ".json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(EVIDENCE, STEM.replace(/^heldout-batch-/, "HELDOUT-BATCH-").toUpperCase() + ".md"), markdown(report));
  const flat = {};
  for (const [m, v] of Object.entries(qwen.models)) for (const [p, r] of Object.entries(v.prompts)) flat[m + "|" + p] = { ...r.summary, confidence: r.confidence, uncertainty: r.uncertainty, meanMs: r.meanMs, positionBias: r.positionBias };
  console.log(JSON.stringify({ groups: screened.summary, warnings: screened.warnings, models: flat, resource: report.resource, errors }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });

function markdown(r) {
  const s = r.screen.summary, L = [];
  L.push("# Held-out comparison batch " + r.batch, "");
  L.push("Revision `" + r.revision + "`. " + Object.keys(r.cases).length + " captures, " + s.groups + " groups, " + r.families.length
    + " families. Expectations were declared before the run; no threshold or prompt changed after it.", "");
  L.push("## Screening by group", "", "| group | family | partition | views | outcome | violated |", "|---|---|---|---|---|---|");
  for (const g of r.screen.groups)
    L.push("| " + g.id + " | " + g.family + " | " + g.partition + " | " + g.views.map(v => v.decision).join(" / ") + " | " + g.outcome + " | " + (g.violated.join(", ") || "-") + " |");
  L.push("", "- Groups correct " + s.correct + "/" + s.groups + " (" + Math.round((s.accuracy || 0) * 100) + "%), abstained " + s.abstain + ", incorrect " + s.incorrect + ".");
  L.push("- Holdout groups " + s.holdoutGroups + ": " + s.holdoutCorrect + " correct, " + s.holdoutIncorrect + " incorrect, " + s.holdoutAbstain + " abstained.");
  if (s.zeroFailureUpper95 != null) L.push("- Zero-failure 95% upper bound on the holdout failure rate: " + (Math.round(s.zeroFailureUpper95 * 1000) / 10) + "% (illustrative under independent sampling; not a certificate).");
  L.push("- Progress to the 40-group target: " + s.groups + "/" + s.target + ", " + s.remaining + " remaining.");
  if (r.screen.warnings.length) L.push("- Warnings: " + r.screen.warnings.join("; "));
  if (r.screen.errors.length) L.push("- Integrity errors: " + r.screen.errors.join("; "));

  const rows = [];
  for (const [m, v] of Object.entries(r.qwen.models || {}))
    for (const [p, a] of Object.entries(v.prompts))
      rows.push("| " + m + " | " + p + " | " + a.summary.met + "/" + a.summary.pairs + " | " + a.summary.consistent + " | " + a.summary.inconsistent + " | " + a.summary.policyViolations + " | " + (a.meanMs) + " | " + (a.positionBias == null ? "-" : Math.round(a.positionBias * 100) + "%") + " | " + (a.uncertainty.incomparableAbstainRate == null ? "-" : Math.round(a.uncertainty.incomparableAbstainRate * 100) + "%") + " |");
  if (rows.length) {
    L.push("", "## Vision comparison", "", "| model | prompt | met | consistent | inconsistent | policy violations | mean ms | first position | abstain on incomparable |", "|---|---|---|---|---|---|---|---|---|");
    L.push(...rows);
  }
  for (const [m, v] of Object.entries(r.qwen.models || {})) {
    for (const [p, a] of Object.entries(v.prompts)) {
      L.push("", "### " + m + " / " + p, "", "| pair | relation | expected | answers | identity | met |", "|---|---|---|---|---|---|");
      for (const x of a.pairs) L.push("| " + x.id + " | " + x.relation + " | " + x.expected + " | " + x.identities.join(" / ") + " | " + (x.identity || "-") + " | " + (x.met ? "yes" : "no") + " |");
      L.push("", "- confidence when met " + (a.confidence.meanWhenMet == null ? "-" : a.confidence.meanWhenMet) + ", when not met " + (a.confidence.meanWhenNotMet == null ? "-" : a.confidence.meanWhenNotMet) + ".");
    }
  }
  L.push("", "## Resource use", "", "- Wall time " + Math.round(r.resource.wallMs / 1000) + " s, peak RSS " + r.resource.peakRssMb + " MB, " + r.resource.captures + " captures, " + r.resource.qwenCalls + " model calls.");
  for (const [m, ms] of Object.entries(r.resource.meanMsByModel || {})) L.push("- " + m + ": mean " + ms + " ms per call.");
  if (r.notes.length) { L.push("", "## Notes", ""); for (const n of r.notes) L.push("- " + n); }
  L.push("", "## Limits", "");
  for (const x of r.limitations) L.push("- " + x);
  L.push("", "## Evidence", "", "- `" + (r.batch ? "heldout-batch-" + r.batch : "batch") + ".json` (captures, decisions, group outcomes, every model call).",
    "- `qa-report/art-critic/heldout/*.png` (regenerated locally, not committed).", "");
  return L.join("\n");
}
