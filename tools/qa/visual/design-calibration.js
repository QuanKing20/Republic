"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { families, fixture, sampleCount } = require("./fixtures/design-holdout");
const { score } = require("./vision");
const { sha256 } = require("./design-evidence");

function interval(successes, count) {
  if (!count) return null;
  const p = successes / count, z = 1.96;
  const d = 1 + z * z / count;
  const center = (p + z * z / (2 * count)) / d;
  const spread = z * Math.sqrt((p * (1 - p) + z * z / (4 * count)) / count) / d;
  return [Math.max(0, center - spread), Math.min(1, center + spread)].map(x => +x.toFixed(3));
}

const advisory = ["contrast.comfort", "target.small", "state.colour-only", "clip.truncated"];
const metrics = (labels, predictions, cleanFixtures) => {
  const result = score(labels, predictions, { ignore: advisory, cleanFixtures });
  return { ...result, precisionInterval: interval(result.truePositives, result.predictions), recallInterval: interval(result.truePositives, result.labels), controls: cleanFixtures.length };
};

async function calibrate(browser, audit, output, revision) {
  if (fs.existsSync(output)) throw Error("Choose a fresh held-out report directory");
  fs.mkdirSync(output, { recursive: true });
  const labels = [], predictions = [], controls = [], pairs = [];
  const perClass = {};
  let abstentions = 0;
  for (const family of families) {
    const cases = new Set();
    for (let i = 0; i < sampleCount; i++) {
      const images = {};
      for (const defective of [true, false]) {
        const example = fixture(family, i, defective), id = sha256(example.markup).slice(0, 16);
        cases.add(id);
        if (defective) labels.push({ id, fixture: id, check: family, region: example.region });
        else controls.push(id);
        const page = await browser.newPage({ viewport: example.viewport, deviceScaleFactor: 1 });
        try {
          await page.setContent(example.markup);
          await page.evaluate(() => document.fonts.ready);
          const result = await audit(page, { scenario: id, fixture: id, state: { label: "initial" } });
          const file = id + ".png";
          fs.writeFileSync(path.join(output, file), result.buf0);
          images[defective ? "defect" : "control"] = { file, sha256: sha256(result.buf0) };
          for (const finding of result.findings) predictions.push({ fixture: id, check: finding.check, rect: finding.rect, selector: finding.selector });
          if (result.review.length) abstentions++;
        } finally {
          await page.close();
        }
      }
      pairs.push({ family, ...images });
    }
    perClass[family] = metrics(labels.filter(l => cases.has(l.fixture)), predictions.filter(p => cases.has(p.fixture)), controls.filter(c => cases.has(c)));
  }
  const total = metrics(labels, predictions, controls);
  const result = { schema: "republic.design.holdout/1", revision, browserVersion: browser.version(),
    corpus: "synthetic rendered mutations; repeated variants of five objective families", abstentions, total, perClass,
    targetsMet: total.recall >= 0.9 && total.precision >= 0.85, pairs };
  fs.writeFileSync(path.join(output, "holdout.json"), JSON.stringify(result, null, 2) + "\n");
  return result;
}

module.exports = { calibrate, interval };
