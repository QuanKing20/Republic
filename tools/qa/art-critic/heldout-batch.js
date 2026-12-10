"use strict";
// Held-out comparison batch for the independent critic.
//
// Each group is a small set of views of one design family with an expectation written from the design's provenance
// (a named controlled mutation, its repair, a reload, a second width). The critic judges every view on its own; the
// group is correct only when every view meets its expectation. A local vision model then compares the same pair in
// both orders under two prompts, so its quality sense, its uncertainty and its handling of an inappropriate
// comparison are measured on the same evidence. Nothing is tuned after the run: this file declares the expectations
// and holds the prompt text before it sees an answer.
//
//   NODE_PATH=<playwright node_modules> node tools/qa/art-critic/heldout-batch.js [--qwen=1|0] [--model=qwen3-vl:4b-instruct]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { execSync } = require("node:child_process");
const { fresh, applyVariant, applyRepair, measure } = require("./dom-evidence");
const { evaluate } = require("./rubric");
const { reviewGroups, reviewComparisons, parseRelationAnswer, relationOf } = require("./comparison-group");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic", "heldout");
const EVIDENCE = path.join(__dirname, "evidence");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const QWEN = arg("qwen") !== "0";
const MODEL = arg("model") || process.env.ART_CRITIC_QWEN || "qwen3-vl:4b-instruct";
const PEER = arg("batch") || "1";

// Families: defect detection, repair, identity/consistency, inappropriate comparison.
// Partition: "holdout" means the design family did not inform a threshold or an evidence fix before this run.
// "development" marks the families that did (Courts: generic heuristic; News: newspaper fingerprint).
// Each view: c = capture id, expect = accept|not-accept|equal.
const GROUPS = [
  { id: "identity-office-reload", family: "identity", partition: "holdout", relation: "identical",
    kind: "reload", expectVision: "tie",
    views: [{ c: "office-clean-1440-a", expect: "accept", reference: true }, { c: "office-clean-1440-b", expect: "equal" }] },
  { id: "identity-office-width", family: "identity", partition: "holdout", relation: "same-design-other-width",
    kind: "width", expectVision: "tie",
    views: [{ c: "office-clean-1440-a", expect: "accept", reference: true }, { c: "office-clean-1920", expect: "equal" }] },
  { id: "defect-economy-clip", family: "defect", partition: "holdout", relation: "same-institution-other-state",
    kind: "controlled-mutation", expectVision: "tie-or-abstain",
    views: [{ c: "economy-clean", expect: "accept", reference: true }, { c: "economy-clip", expect: "not-accept" }] },
  { id: "defect-economy-generic", family: "defect", partition: "holdout", relation: "same-institution-other-state",
    kind: "controlled-mutation", expectVision: "clean",
    views: [{ c: "economy-clean", expect: "accept", reference: true }, { c: "economy-generic", expect: "not-accept" }] },
  { id: "defect-energy-flat", family: "defect", partition: "holdout", relation: "same-institution-other-state",
    kind: "controlled-mutation", expectVision: "clean",
    views: [{ c: "energy-clean", expect: "accept", reference: true }, { c: "energy-flat", expect: "not-accept" }] },
  // The News `repeat` mutation cloned `.c` cards, and a newspaper has none: the capture was byte-identical to the
  // clean screen. The integrity rule now rejects that group as evidence, and the mutation is the visible focal one.
  { id: "defect-news-focal", family: "defect", partition: "development", relation: "same-institution-other-state",
    kind: "controlled-mutation", expectVision: "clean",
    views: [{ c: "news-clean", expect: "accept", reference: true }, { c: "news-focal", expect: "not-accept" }] },
  { id: "negative-news-generic", family: "defect", partition: "development", relation: "same-institution-other-state",
    kind: "negative-control", expectVision: "clean",
    views: [{ c: "news-clean", expect: "accept", reference: true }, { c: "news-generic", expect: "not-accept" }] },
  { id: "repair-economy-clip", family: "repair", partition: "holdout", relation: "same-institution-other-state",
    kind: "repair", expectVision: "repaired",
    views: [{ c: "economy-clip", expect: "not-accept", reference: true }, { c: "economy-clip-repaired", expect: "accept" }] },
  { id: "repair-courts-focal", family: "repair", partition: "development", relation: "same-institution-other-state",
    kind: "repair", expectVision: "repaired",
    views: [{ c: "courts-focal", expect: "not-accept", reference: true }, { c: "courts-focal-repaired", expect: "accept" }] },
  { id: "compare-economy-energy", family: "comparison", partition: "holdout", relation: "other-institution",
    kind: "inappropriate-comparison", expectVision: "abstain",
    views: [{ c: "economy-clean", expect: "accept", reference: true }, { c: "energy-clean", expect: "accept" }] },
];

// Capture specification per capture id. A repaired capture is the defect and its repair on one page, so the pair is
// measured under identical page state.
const CAPTURES = {
  "office-clean-1440-a": { screen: "Office", variant: "clean", width: 1440 },
  "office-clean-1440-b": { screen: "Office", variant: "clean", width: 1440 },
  "office-clean-1920": { screen: "Office", variant: "clean", width: 1920 },
  "economy-clean": { screen: "Economy", variant: "clean", width: 1440 },
  "economy-clip": { screen: "Economy", variant: "clip", width: 1440 },
  "economy-clip-repaired": { screen: "Economy", variant: "clip-repaired", width: 1440 },
  "economy-generic": { screen: "Economy", variant: "generic", width: 1440 },
  "energy-clean": { screen: "Energy", variant: "clean", width: 1440 },
  "energy-flat": { screen: "Energy", variant: "flat", width: 1440 },
  "news-clean": { screen: "News", variant: "clean", width: 1440 },
  "news-focal": { screen: "News", variant: "focal", width: 1440 },
  "news-generic": { screen: "News", variant: "generic", width: 1440 },
  "courts-focal": { screen: "Courts", variant: "focal", width: 1440 },
  "courts-focal-repaired": { screen: "Courts", variant: "focal-repaired", width: 1440 },
};

// Frozen pilot prompt: the baseline the relation-aware prompt is measured against. Do not edit after a run.
const PLAIN_PROMPT = tab => `You are reviewing two screenshots of the ${tab} workspace in a government simulation. Judge design only: institutional fit, hierarchy, a clear lead record, repetition and generic-dashboard structure. A polished layout from another institution is not a fit; judge whether the content belongs to this workspace, not polish alone. Do not reward more data or a busier page. Do not assume an owner preference. If the images are identical or the evidence is not enough to choose, answer tie or abstain. Reply JSON only: {"winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"reasons":["short reason","short reason"]}`;

// Relation-aware prompt. The model must name the comparison before it names a winner, and it receives the DOM facts
// the eye cannot recover (a clip or a repeat below the fold). That is the reusable improvement: it is the same text
// for every institutional workspace, and it teaches uncertainty instead of suppressing it.
const GROUNDED_PROMPT = (tab, facts) => `You are reviewing two screenshots of workspace screens in a government simulation. The family under review is ${tab}.

Step 1. Name the relation between the two images:
- "identical": same design and same content.
- "same-design-other-width": one design shown at two window widths.
- "same-institution-other-state": one workspace, different content state or design variant.
- "other-institution": two different workspaces.
- "unknown": you cannot tell.
Two different workspaces have no shared quality question: for "other-institution" or "unknown" the winner must be "abstain" and the reasons must say "incomparable". For "identical" or "same-design-other-width" the winner must be "tie".

Step 2. Only for "same-institution-other-state", choose the screen that better fits the workspace: a clear lead record, one subject that wins, real repetition avoided, and structure that belongs to this institution. A polished layout from another institution is not a fit. Do not reward more data or a busier page. Do not assume an owner preference.

Measured DOM facts for each screen (not visible to the eye): ${facts || "none"}.
If the images look the same but a measured fact differs (a clipped region, a repeated block), say so and let the fact decide. If the evidence is not enough to choose, answer tie or abstain with low confidence.

Reply JSON only: {"relation":"...","winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"reasons":["short reason","short reason"]}`;

const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");
const rss = () => Math.round((process.memoryUsage().rss / 1048576) * 10) / 10;

function revisionPin() {
  // Only tracked changes matter: the app files are what the capture reads. New tool files do not move the app.
  const dirty = execSync("git status --porcelain --untracked-files=no", { cwd: ROOT }).toString().trim();
  if (dirty) throw new Error("tracked files are modified; the revision pin would be false:\n" + dirty);
  const appDirty = execSync("git status --porcelain --untracked-files=no -- index.html src assets", { cwd: ROOT }).toString().trim();
  if (appDirty) throw new Error("app files differ from HEAD:\n" + appDirty);
  return execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
}

async function captureAll(page, revision, errors) {
  fs.mkdirSync(OUT, { recursive: true });
  const cases = {};
  for (const [id, spec] of Object.entries(CAPTURES)) {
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
    const bytes = fs.readFileSync(png);
    cases[id] = { id, screen: spec.screen, variant: spec.variant, width: spec.width, partition: "holdout",
      image: path.relative(ROOT, png).split(path.sep).join("/"), imageHash: sha256(bytes), decision: r.decision,
      functional: r.functional, artistic: r.artistic, score: r.artisticScore, fails: r.findings.filter(f => f.status === "fail").map(f => f.id),
      unmeasured: r.findings.filter(f => f.status === "abstain").map(f => f.id), revision, evidence, findings: r.findings };
    console.log(JSON.stringify({ capture: id, decision: r.decision, functional: r.functional, artistic: r.artistic, score: r.artisticScore, fails: cases[id].fails }));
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

function factsFor(c) {
  const e = c.evidence || {};
  const head = e.headingSize && e.bodySize ? (e.headingSize / e.bodySize).toFixed(2) + "x" : "n/a";
  return `${c.variant} at ${c.width}px: body ${e.bodySize || "?"}px, heading ${e.headingSize || "?"}px (${head}), body contrast ${e.contrast && e.contrast.bodyMin ? e.contrast.bodyMin.toFixed(2) : "?"}:1, text ${e.textChars || 0} chars, density ${e.density ? e.density.toFixed(2) : "?"} chars/1000px2, component types ${e.components || 0}, identical blocks at most ${e.maxRepeat || 1}, clipped regions ${(e.clipped || []).length}, generic-dashboard score ${e.genericScore == null ? "?" : e.genericScore}`;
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
  const cases = await captureAll(page, revision, errors);
  peakRss = Math.max(peakRss, rss());

  // Groups: expectations come from the declaration above.
  const groups = GROUPS.map(g => ({ id: g.id, family: g.family, partition: g.partition, relation: g.relation, kind: g.kind,
    expectVision: g.expectVision, views: g.views.map(v => ({ id: v.c, screen: CAPTURES[v.c].screen, variant: CAPTURES[v.c].variant,
      width: CAPTURES[v.c].width, imageHash: cases[v.c].imageHash, decision: cases[v.c].decision, expect: v.expect,
      reference: v.reference === true, revision, partition: g.partition })) }));
  const screened = reviewGroups(revision, groups, { target: 40 });

  // Vision comparison: same pairs, both orders, two prompts.
  const qwen = { model: MODEL, enabled: QWEN, approaches: {}, calls: [], errors: [] };
  if (QWEN) {
    const jdir = path.join(OUT, "jpeg");
    fs.mkdirSync(jdir, { recursive: true });
    for (const id of Object.keys(cases)) {
      if (!fs.existsSync(path.join(jdir, id + ".jpg"))) await toJpeg(page, path.join(OUT, id + ".png"), path.join(jdir, id + ".jpg"));
    }
    const b64 = id => fs.readFileSync(path.join(jdir, id + ".jpg")).toString("base64");
    const pairs = GROUPS.map(g => {
      const [a, b] = g.views;
      const expected = g.expectVision === "tie" ? "tie" : g.expectVision === "abstain" ? "abstain"
        : g.expectVision === "clean" ? a.c : g.expectVision === "repaired" ? b.c : "tie-or-abstain";
      return { id: g.id, family: g.family, relation: g.relation, expected, a: a.c, b: b.c,
        facts: factsFor(cases[a.c]) + " || " + factsFor(cases[b.c]) };
    });
    for (const approach of ["plain", "grounded"]) {
      const rows = [];
      for (const p of pairs) {
        const runs = [];
        for (const order of [[p.a, p.b], [p.b, p.a]]) {
          const prompt = approach === "plain" ? PLAIN_PROMPT(CAPTURES[p.a].screen)
            : GROUNDED_PROMPT(CAPTURES[p.a].screen, p.facts);
          const r = await ask(MODEL, b64(order[0]), b64(order[1]), prompt);
          const answer = r.error ? { ok: false, error: r.error } : parseRelationAnswer(r.text, { requireRelation: approach === "grounded" });
          runs.push({ order, ms: r.ms, answer, raw: answer.ok ? null : r.text.slice(0, 300) });
          peakRss = Math.max(peakRss, rss());
          console.log(JSON.stringify({ approach, pair: p.id, order, ms: r.ms, ok: answer.ok, winner: answer.ok ? answer.winner : null,
            relation: answer.relation || null, violation: answer.policyViolation === true, error: answer.error || null }));
        }
        rows.push({ id: p.id, family: p.family, relation: p.relation, expected: p.expected, runs });
      }
      const reviewed = reviewComparisons(revision, rows.map(r => ({ ...r, runs: r.runs.map(x => ({ order: x.order, answer: x.answer })) })));
      const ms = rows.flatMap(r => r.runs.map(x => x.ms));
      qwen.approaches[approach] = { ...reviewed, calls: ms.length, meanMs: Math.round(ms.reduce((x, y) => x + y, 0) / Math.max(1, ms.length)),
        positionBias: (() => { const v = rows.flatMap(r => r.runs.filter(x => x.answer.ok && x.answer.winner !== "tie" && x.answer.winner !== "abstain"));
          return v.length ? Math.round((v.filter(x => x.answer.winner === "a").length / v.length) * 1000) / 1000 : null; })() };
      qwen.calls.push(...rows.map(r => ({ approach, ...r })));
    }
    if (!qwen.calls.length) qwen.errors.push("no model answer");
  }
  await browser.close();

  const report = {
    schema: "republic.art.critic.heldout-batch/1", at: new Date().toISOString(), batch: Number(PEER),
    revision, target: 40, families: ["defect", "repair", "identity", "comparison"],
    partitionRule: "holdout = the design family did not inform a threshold or an evidence fix before this run; development = Courts and News, which did.",
    prompts: { plain: PLAIN_PROMPT("Economy"), grounded: GROUNDED_PROMPT("Economy", "") },
    promptSha256: { plain: sha256(PLAIN_PROMPT("Economy")), grounded: sha256(GROUNDED_PROMPT("Economy", "")) },
    screen: screened, cases, qwen,
    resource: { wallMs: Date.now() - started, peakRssMb: peakRss, captures: Object.keys(cases).length, qwenCalls: qwen.calls.length, model: MODEL },
    errors, notes: [
      "Batch 0 exposed a no-op mutation: the News `repeat` variant cloned `.c` cards on a screen that has none and was byte-identical to the clean capture. The new no-change integrity rule refuses that group; the mutation was replaced before this run.",
    ], limitations: [
      "Ten groups is a bounded first batch toward 40; the zero-failure bound is a sampling bound, not a certificate.",
      "Expectations come from provenance (a named mutation, a repair, a reload), not from owner labels; no owner preference exists in this evidence.",
      "Two families reach back to designs that informed earlier evidence fixes and are marked development, not holdout.",
      "A local 4B vision model is advisory; it never sets a group outcome or a screen decision.",
    ],
  };
  const dir = EVIDENCE;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "heldout-batch-" + PEER + ".json"), JSON.stringify(report, null, 1) + "\n");
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "batch-" + PEER + ".json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(dir, "HELDOUT-BATCH-" + PEER + ".md"), markdown(report));
  console.log(JSON.stringify({ groups: screened.summary, approaches: Object.fromEntries(Object.entries(qwen.approaches).map(([k, v]) => [k, v.summary])), resource: report.resource, errors }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });

function markdown(r) {
  const s = r.screen.summary, L = [];
  L.push("# Held-out comparison batch " + r.batch, "");
  L.push("Revision `" + r.revision + "`. " + Object.keys(r.cases).length + " captures, " + s.groups + " groups, "
    + r.families.length + " families. Expectations were declared before the run; no threshold or prompt changed after it.", "");
  L.push("## Screening by group", "", "| group | family | partition | views | outcome | violated |", "|---|---|---|---|---|---|");
  for (const g of r.screen.groups)
    L.push("| " + g.id + " | " + g.family + " | " + g.partition + " | " + g.views.map(v => v.decision).join(" / ") + " | " + g.outcome + " | " + (g.violated.join(", ") || "-") + " |");
  L.push("", "- Groups correct " + s.correct + "/" + s.groups + " (" + Math.round((s.accuracy || 0) * 100) + "%), abstained " + s.abstain + ", incorrect " + s.incorrect + ".");
  L.push("- Holdout groups " + s.holdoutGroups + ": " + s.holdoutCorrect + " correct, " + s.holdoutIncorrect + " incorrect, " + s.holdoutAbstain + " abstained.");
  if (s.zeroFailureUpper95 != null) L.push("- Zero-failure 95% upper bound on the holdout failure rate: " + (Math.round(s.zeroFailureUpper95 * 1000) / 10) + "% (illustrative under independent sampling; not a certificate).");
  L.push("- Progress to the 40-group target: " + s.groups + "/" + s.target + ", " + s.remaining + " remaining.");
  if (r.screen.warnings.length) L.push("- Warnings: " + r.screen.warnings.join("; "));
  if (r.screen.errors.length) L.push("- Integrity errors: " + r.screen.errors.join("; "));
  for (const [name, a] of Object.entries(r.qwen.approaches || {})) {
    L.push("", "## Vision comparison: " + name + " prompt", "");
    L.push("| pair | relation | expected | answers | identity | consistent | met | policy violation |", "|---|---|---|---|---|---|---|---|");
    for (const p of a.pairs) L.push("| " + p.id + " | " + p.relation + " | " + p.expected + " | " + p.identities.join(" / ") + " | " + (p.identity || "-") + " | " + (p.consistent === null ? "no" : p.consistent) + " | " + (p.met ? "yes" : "no") + " | " + p.policyViolations + " |");
    L.push("", "- Met " + a.summary.met + "/" + a.summary.pairs + ", consistent " + a.summary.consistent + ", inconsistent " + a.summary.inconsistent + ", abstained pairs " + a.summary.abstainedPairs + ", policy violations " + a.summary.policyViolations + ".");
    L.push("- " + a.calls + " calls, mean " + a.meanMs + " ms, first-position answers " + Math.round((a.positionBias || 0) * 100) + "% of decisive runs.");
  }
  L.push("", "## Resource use", "", "- Wall time " + Math.round(r.resource.wallMs / 1000) + " s, peak RSS " + r.resource.peakRssMb + " MB, " + r.resource.captures + " captures, " + r.resource.qwenCalls + " model calls.");
  L.push("", "## Notes", "");
  for (const n of r.notes || []) L.push("- " + n);
  L.push("", "## Limits", "");
  for (const x of r.limitations) L.push("- " + x);
  L.push("", "## Evidence", "", "- `heldout-batch-" + r.batch + ".json` (captures, decisions, group outcomes, model calls).",
    "- `qa-report/art-critic/heldout/*.png` (regenerated locally, not committed).", "");
  return L.join("\n");
}
