#!/usr/bin/env node
"use strict";
// Independent localisation benchmark for the deterministic visual audit's two text checks.
// It does not import visual-audit.js: it loads the fixtures, collects the same browser facts, calls the judgement
// functions, and scores every labelled defect with the public score() rule (centre inside the label, or IoU >= 0.3),
// while also reporting the strict (IoU >= 0.5) count so a coarse rectangle cannot stand in for a precise one.
//
//   node tools/qa/visual/localization-benchmark.js --out=qa-report/visual/localization.json
//   node tools/qa/visual/localization-benchmark.js --baseline=<sha> --out=qa-report/visual/localization-before.json
//   node tools/qa/visual/localization-benchmark.js --baseline=<sha> --timing
//
// --baseline reads core.js/collect.js from that revision (git show) into a temporary directory; the scoring rule and the
// PNG reader always come from the working tree, so both runs are judged the same way. Only the requested report is
// written. The finding `rect` is the exact defect region (scored); `evidence.crop` is context (the region padded by
// 8 px) and is never scored.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../../.."), FIX = path.join(__dirname, "fixtures");
const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a === undefined ? null : a.includes("=") ? a.slice(n.length + 3) : true; };
const out = path.resolve(arg("out") || path.join(ROOT, "qa-report/visual/localization.json"));
const rev = arg("baseline") && arg("baseline") !== true ? String(arg("baseline")) : null;

function modules() {
  if (!rev) return { core: require("./core"), collect: require("./collect"), source: "working tree" };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-visual-baseline-"));
  for (const name of ["core.js", "collect.js"]) {
    const text = cp.execFileSync("git", ["show", `${rev}:tools/qa/visual/${name}`], { cwd: ROOT, encoding: "utf8" });
    fs.writeFileSync(path.join(dir, name), text);
  }
  return { core: require(path.join(dir, "core.js")), collect: require(path.join(dir, "collect.js")), source: "git " + rev };
}
const centreIn = (p, r) => p.x + p.w / 2 >= r.x && p.x + p.w / 2 <= r.x + r.w && p.y + p.h / 2 >= r.y && p.y + p.h / 2 <= r.y + r.h;
const f1 = (p, r) => p + r ? 2 * p * r / (p + r) : 0;
const R = (x, y, w, h) => ({ x, y, w, h });

/** Pure judgement cost on a 40-line paragraph, for the runtime-overhead figure. No browser, no files. */
function timeJudgement(CORE, PNG) {
  const img = PNG.solid(620, 520, [255, 255, 255]);
  PNG.fillRect(img, 10, 10 + 20 * 12, 600, 12, [16, 16, 16]);
  const rects = Array.from({ length: 40 }, (_, i) => R(10, 10 + i * 12, 600, 12));
  const text = { sel: "#p", text: "Forty-line paragraph", rects, color: [40, 40, 40], alpha: 1, size: 10, bold: false, disabled: false, core: false, svg: false, halo: null, effects: [], covered: null };
  const clip = { sel: "#c", text: "Forty-line clipped paragraph", overX: 0, overY: 200, rect: R(10, 10, 600, 200), clipRect: R(10, 10, 600, 200), textRects: rects };
  const c = { scenario: "timing", state: { label: "initial", viewport: [800, 600] } };
  const runs = 30;
  for (let i = 0; i < 3; i++) { CORE.judgeContrast([text], img, c, null); CORE.judgeClips([clip], c); }
  const t = process.hrtime.bigint();
  for (let i = 0; i < runs; i++) { CORE.judgeContrast([text], img, c, null); CORE.judgeClips([clip], c); }
  return +((Number(process.hrtime.bigint() - t) / 1e6) / runs).toFixed(3);
}

(async () => {
  const { chromium } = require("playwright"), PNG = require("./png"), VIS = require("./vision");
  const M = modules(), L = JSON.parse(fs.readFileSync(path.join(FIX, "labels.json"), "utf8"));
  const TARGET = ["contrast.text", "clip.text"], labels = L.labels.filter(l => TARGET.includes(l.check));
  const browser = await chromium.launch(), rows = [], predictions = [], fixtureMs = {};
  for (const [name, file] of Object.entries(L.fixtures)) {
    const t0 = Date.now();
    const page = await browser.newPage({ viewport: { width: L.viewport[0], height: L.viewport[1] }, deviceScaleFactor: 1 });
    await page.goto("file://" + path.join(FIX, file)); await page.waitForTimeout(100);
    await page.evaluate(M.collect.freeze);
    const facts = await page.evaluate(M.collect.collect);
    const normal = PNG.decode(await page.screenshot({ type: "png" }));
    await page.evaluate(M.collect.hideText);
    const hidden = PNG.decode(await page.screenshot({ type: "png" }));
    await page.evaluate(M.collect.showText);
    const ctx = { scenario: "fixture:" + name, fixture: name, state: { label: "initial", viewport: L.viewport } };
    const findings = [...M.core.judgeContrast(facts.texts, hidden, ctx, normal).findings, ...M.core.judgeClips(facts.clips, ctx)];
    for (const f of findings) predictions.push({ fixture: name, check: f.check, selector: f.selector, rect: f.rect });
    fixtureMs[name] = Date.now() - t0;
    await page.close();
  }
  await browser.close();
  const scored = VIS.score(labels, predictions, { ignore: ["contrast.comfort", "target.small", "state.colour-only", "clip.truncated"], cleanFixtures: L.clean });
  const used = new Set();
  for (const l of labels) {
    let best = null, bestIou = 0;
    predictions.forEach((p, i) => {
      if (used.has(i) || p.fixture !== l.fixture || p.check !== l.check || !p.rect) return;
      const q = VIS.iou(p.rect, l.region), hit = centreIn(p.rect, l.region) || q >= 0.3;
      if (hit && (!best || q > bestIou)) { best = { i, p, q, centre: centreIn(p.rect, l.region) }; bestIou = q; }
    });
    if (best) used.add(best.i);
    rows.push({ id: l.id, fixture: l.fixture, check: l.check, matched: !!best, iou: best ? +best.q.toFixed(3) : 0, centre: best ? best.centre : false, strict: best ? best.q >= scored.localisation.strictIoU : false, rect: best ? best.p.rect : null, label: l.region });
  }
  const byCheck = {};
  for (const check of [...new Set(labels.map(l => l.check))]) {
    const rs = rows.filter(r => r.check === check), hit = rs.filter(r => r.matched);
    byCheck[check] = { check, labels: rs.length, detected: hit.length, located: hit.filter(r => r.centre).length, strict: hit.filter(r => r.strict).length, meanIoU: hit.length ? +(hit.reduce((a, r) => a + r.iou, 0) / hit.length).toFixed(3) : null };
  }
  const timing = arg("timing") ? {
    fixtures: fixtureMs,
    judgement: (() => {
      // the baseline always comes from a revision (--timingFrom, else the report's revision), so the overhead figure is
      // measured against the same accepted code the localisation table compares with
      const revT = M.source !== "working tree" ? rev : String(arg("timingFrom") || cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" })).trim();
      const baseCore = M.source !== "working tree" ? M.core : (() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "republic-visual-timing-")); fs.writeFileSync(path.join(d, "core.js"), cp.execFileSync("git", ["show", `${revT}:tools/qa/visual/core.js`], { cwd: ROOT, encoding: "utf8" })); return require(path.join(d, "core.js")); })();
      const current = +timeJudgement(require("./core"), PNG), baseline = +timeJudgement(baseCore, PNG);
      return { baselineMsPerRun: baseline, currentMsPerRun: current, ratio: baseline ? +(current / baseline).toFixed(3) : null, baselineRevision: revT, runs: 30, lines: 40 };
    })(),
  } : undefined;
  const report = {
    schema: "republic.visual.localization-benchmark/1", revision: rev || cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(), source: M.source,
    fixtures: Object.keys(L.fixtures), labels: labels.map(l => l.id), score: scored, byCheck, rows,
    regionPolicy: {
      rect: "the exact defect region: the failing band of the failing line, or the visible fragment of the cut lines (scored)",
      evidenceCrop: "context: the exact region padded by 8 px, never scored, clipped to the viewport",
      detected: "a finding of the labelled check in the labelled fixture whose centre is inside the label or whose IoU >= 0.3",
      strict: "IoU >= 0.5 with the labelled region",
    },
    summary: {
      labelled: scored.labels, truePositives: scored.truePositives, falsePositives: scored.falsePositives, falseNegatives: scored.falseNegatives,
      precision: scored.precision, recall: scored.recall, f1: +f1(scored.precision, scored.recall).toFixed(3),
      localisationAccuracy: +((scored.localisation.located / scored.labels) || 0).toFixed(3), meanIoU: scored.localisation.meanIoU,
      strict: scored.localisation.strict, strictShare: +((scored.localisation.strict / scored.labels) || 0).toFixed(3),
      falsePositiveOnClean: scored.falsePositiveOnClean,
    },
    timing,
  };
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(report, null, 1) + "\n");
  console.log(`${M.source} · ${report.summary.labelled} labels · precision ${report.summary.precision} recall ${report.summary.recall} F1 ${report.summary.f1} · located ${scored.localisation.located}/${scored.labels} · strict ${scored.localisation.strict}/${scored.labels} · mean IoU ${report.summary.meanIoU} · clean FP ${report.summary.falsePositiveOnClean}`);
  for (const r of rows) console.log(`  ${r.id} ${r.check.padEnd(14)} ${r.matched ? (r.centre ? "LOCATED" : "matched, centre outside") + " IoU " + r.iou.toFixed(3) : "MISSED"}`);
  if (timing) console.log(`  timing: judgement ${timing.judgement.currentMsPerRun} ms/run (baseline ${timing.judgement.baselineMsPerRun}) · fixtures ${JSON.stringify(timing.fixtures)}`);
  console.log("written " + path.relative(ROOT, out));
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
