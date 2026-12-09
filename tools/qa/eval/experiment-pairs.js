"use strict";
// Builds a blind pairwise benchmark from real, unseen Republic screens: a clean screen against the same screen with one injected, independently confirmed
// defect (mutate.js); identical controls; legitimate variations (not defects); known-good pairs (two different workspaces); and ambiguous pairs.
// The result is a directory of PNGs plus items.json that any judge (a local Ollama model on the owner's machine, a detector-count judge, a pixel judge)
// can be run against with `run.js pairs`. Ground truth comes from how each image was made, never from a judge.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const S = require("./stats"), D = require("./detector"), M = require("./mutate"), ST = require("./states"), J = require("./judges"), DS = require("./dataset");

const QUESTION = "Which screenshot has fewer visual defects (text that is unreadable, cut off, overlapped, repeated, or a heading with nothing under it)? Both may be fine: answer same if neither has more defects. Different layouts are not defects.";
const revisionOf = root => execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
const sealRows = ({ items, revision, detectorSha256, quality, counts }) => items.map(i => ({
  id: i.id, contentSha256: DS.sha256(DS.canonical([
    i.id, i.question, revision, detectorSha256,
    ...[i.a, i.b].map(side => [side.sha256, quality[side.sha256], counts[side.sha256]]),
  ])),
  label: i.truth + ":" + i.kind,
}));

function loadPairs(dir, revision) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, "items.json"), "utf8"));
  if (data.schema !== "republic.eval.pairs/2" || data.revision !== revision || !Array.isArray(data.items) || !data.items.length)
    throw Error("Build a fresh pair set on this revision");
  const problems = DS.verifySeal(data.manifest, sealRows(data));
  if (problems.length || data.manifest.split !== "heldout") throw Error("Pair manifest rejected: " + problems.join("; "));
  const root = fs.realpathSync(dir);
  const verified = new Map();
  function where(side) {
    if (!/^png\/[a-f0-9]{16}\.png$/.test(side.file)) throw Error("Invalid pair image path");
    const file = path.join(root, side.file);
    if (fs.realpathSync(file) !== file) throw Error("Pair image is redirected: " + side.file);
    if (!verified.has(file)) verified.set(file, DS.sha256(fs.readFileSync(file)));
    if (verified.get(file) !== side.sha256) throw Error("Pair image hash mismatch: " + side.file);
    return file;
  }
  return { data, items: data.items.map(i => ({ ...i, a: { file: where(i.a) }, b: { file: where(i.b) } })) };
}
// an ambiguous variation: contrast close to the AA line, where people (and detectors) can reasonably differ
const AMBIGUOUS = { borderlineContrast: { spec: "ink ratio about 4.4:1, a hair under AA", apply: k => { const E = window.__EV, e = E.pick(E.textLeaves(), k); if (!e) return { valid: false, why: "no text" }; const bg = E.effBg(e), dark = E.lum(bg) > 0.4; let fg = bg.slice();
  for (let step = 1; step < 120; step++) { fg = bg.map(v => Math.max(0, Math.min(255, v + (dark ? -step : step) * 2))); if (E.ratio(fg, bg) >= 4.35) break; }
  e.style.setProperty("color", "rgb(" + fg.join(",") + ")", "important"); E.mark(e); const r = E.ratio(E.parse(getComputedStyle(e).color), bg); return { valid: r > 4.0 && r < 4.7, why: "ratio " + r.toFixed(2), rect: E.R(e) }; } } };

async function build({ root, out, states = ["wa-r-517", "ga-d-733", "tx-r-2101"], tabs = ["Office", "Stories", "Economy", "News"], defects = ["contrast", "clip", "duplicateHeading", "emptySection", "occlude", "smallTarget"], legit = ["ink", "spacing", "typeScale", "tint"], salt = "pairs-v1" }) {
  const { chromium } = require("playwright");
  const revision = revisionOf(root);
  fs.mkdirSync(path.join(out, "png"), { recursive: true });
  const det = D.load(root), browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb", "--font-render-hinting=none"] });
  const items = [], quality = {}, counts = {}, notes = [];
  const save = (buf, label) => { const sha = DS.sha256(buf), name = sha.slice(0, 16) + ".png", file = path.join(out, "png", name); if (!fs.existsSync(file)) fs.writeFileSync(file, buf); return { file: "png/" + name, sha256: sha, label }; }; // paths are relative to the set, so the folder can be copied to another computer
  let n = 0; const add = (kind, a, b, truth, meta) => items.push({ id: kind + "-" + (n++), kind, a, b, truth, question: QUESTION, meta });
  try {
    for (const stateId of states) {
      const state = ST.UNSEEN.find(s => s.id === stateId); ST.assertUnseen(root, [state]);
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true, locale: "en-US", timezoneId: "UTC" });
      const clean = [];
      try {
        for (const tab of tabs) {
          const settle = async () => { await page.evaluate(() => document.fonts.ready); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };
          const cold = async () => { await ST.boot(page, root, state); await ST.show(page, tab); await page.evaluate(M.LIB); await page.evaluate("window.__EVX=" + JSON.stringify(Object.keys(AMBIGUOUS))); await settle(); };
          await cold();
          const base = await det.inspect(page, "pairs:" + stateId + ":" + tab, "clean");
          if (base.findings.length) { notes.push(stateId + "/" + tab + ": clean screen has " + base.findings.length + " baseline findings; excluded"); continue; }
          const cleanImg = save(base.buf, "clean " + stateId + "/" + tab); quality[cleanImg.sha256] = 1; counts[cleanImg.sha256] = 0; clean.push(cleanImg);
          const again = async () => { await page.evaluate(() => { document.querySelectorAll("[data-eval-cover]").forEach(x => x.remove()); G.inbox = []; G.en = null; render(); }); await settle(); };
          // identical control: the same bytes twice; and a second render of the same state, which must be pixel-identical or the corpus is not deterministic
          add("identical", cleanImg, { file: cleanImg.file, sha256: cleanImg.sha256 }, "same", { state: stateId, tab });
          await again(); const re = await det.inspect(page, "pairs:" + stateId + ":" + tab, "clean2");
          if (DS.sha256(re.buf) !== cleanImg.sha256) {
            items.pop(); clean.pop();
            notes.push(stateId + "/" + tab + ": re-render is not pixel-identical (excluded as a rendering-determinism fault)");
            continue;
          }
          for (const [kind, table, names, truthOf] of [["defect", M.DEFECTS, defects, null], ["legit", M.LEGIT, legit, "same"], ["ambiguous", AMBIGUOUS, Object.keys(AMBIGUOUS), "either"]]) {
            for (const family of names) {
              await again(); if (!(await page.evaluate("typeof window.__EV !== 'undefined'"))) await page.evaluate(M.LIB);
              const k = S.hash32(salt + "|" + stateId + "|" + tab + "|" + family), op = table[family];
              const applied = await page.evaluate(`(${op.apply.toString()})(${k})`);
              if (!applied.valid) continue;
              await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
              const after = await det.inspect(page, "pairs:" + stateId + ":" + tab, "mutated");
              if (DS.sha256(after.buf) === cleanImg.sha256) { notes.push(stateId + "/" + tab + "/" + family + ": mutation did not change a pixel; excluded"); continue; }
              const img = save(after.buf, family + " " + stateId + "/" + tab);
              quality[img.sha256] = kind === "defect" ? 0 : 1; counts[img.sha256] = after.findings.length;
              const clean_first = S.hash32(salt + family + stateId + tab) % 2 === 0; // which slot holds the clean image is balanced by construction below
              if (kind === "defect") add("defect", clean_first ? cleanImg : img, clean_first ? img : cleanImg, clean_first ? "a" : "b", { state: stateId, tab, family, ratioNote: applied.why });
              else add(kind, cleanImg, img, truthOf, { state: stateId, tab, family });
            }
          }
        }
        // known-good: two different clean workspaces of the same state; different designs are not defects
        for (let i = 0; i + 1 < clean.length; i += 2) add("known-good", clean[i], clean[i + 1], "same", { state: stateId });
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
  if (revisionOf(root) !== revision || !items.length) throw Error("Pair build needs a stable revision and at least one usable screen");
  const data = { schema: "republic.eval.pairs/2", revision, detectorSha256: det.sha256, quality, counts, notes, items };
  data.manifest = DS.seal(sealRows(data), { split: "heldout", generator: "tools/qa/eval/experiment-pairs.js", generatorSha256: DS.sha256(fs.readFileSync(__filename, "utf8")) });
  fs.writeFileSync(path.join(out, "items.json"), JSON.stringify(data, null, 1) + "\n", { flag: "wx" });
  return { items: items.length, byKind: Object.fromEntries(["defect", "identical", "legit", "known-good", "ambiguous"].map(k => [k, items.filter(i => i.kind === k).length])), notes };
}

/** Run a judge over a built pair set and report. judgeName: simulator name | "detector" | "pixel" | "ollama:<model>". */
async function evaluate({ root, dir, judgeName, seed = 11, repeats = 2, blind }) {
  const revision = revisionOf(root), P = require("./protocol");
  const { data, items } = loadPairs(dir, revision);
  let judge, describe = null;
  if (judgeName === "detector") judge = J.detectorCount(data.counts);
  else if (judgeName === "pixel") judge = J.pixelEqual();
  else if (judgeName.startsWith("ollama:")) { judge = J.ollama({ model: judgeName.slice(7) }); describe = await judge.describe(); }
  else if (J.simulators[judgeName]) judge = J.simulators[judgeName]({ quality: data.quality, seed });
  else throw Error("Unknown judge " + judgeName);
  const run = await P.run({ items, judge, seed, repeats, blindDir: blind || path.join(dir, "blind-" + judgeName.replace(/[^a-z0-9]/gi, "_")) });
  const analysis = P.analyse(run);
  return { judge: judgeName, model: describe, revision, dataset: data.manifest.id, detectorSha256: data.detectorSha256, analysis, verdict: P.verdict(analysis) };
}
module.exports = { build, evaluate, QUESTION, AMBIGUOUS, sealRows, loadPairs };
