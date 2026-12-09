"use strict";
// One owner review session, built from real renders (#169).
//
// The studio can only learn from comparisons the owner actually made, and the expensive resource is the owner's
// attention. This script renders the seven assigned workspaces twice over — the build as it ships and each
// candidate overlay in variants/ — under one deterministic game state, then hands the base-versus-candidate
// pairs to the blinded studio. Nothing is ranked here: the owner decides, review.js --import records it.
//
// Guarantees:
//   * one state, one viewport, one revision for every pair; the only difference is the candidate stylesheet
//     injected into a freshly loaded page and thrown away afterwards;
//   * no simulation state, story text or outcome beyond the screen itself (quarters:6, inbox emptied by the
//     candidates renderer), so nothing spoils a career;
//   * every pair names the screen, so a verdict is attributable to a workspace rather than to "a screenshot".
//
//   node tools/qa/art-director/session.js [--quarters=6] [--only=Economy,Energy] [--out=qa-report/art-director/session]
const fs = require("fs"), path = require("path");
const { render, variantsOf } = require("./candidates");
const { build } = require("./studio");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = (n, d = null) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };

// The seven workspaces this lane owns. Executive and Courts are rendered from the office that holds those powers;
// everything else is the sitting state legislator's view, which is where a player spends most of a career.
const SCREENS = [
  { tab: "State", label: "Nation" },
  { tab: "Economy", label: "Economy" },
  { tab: "Energy", label: "Energy" },
  { tab: "News", label: "Press" },
  { tab: "Executive", label: "Executive", office: "pres" },
  { tab: "Courts", label: "Courts", office: "pres" },
  { tab: "Justice", label: "Justice" },
];

// What each candidate is trying to decide, in the owner's words rather than in CSS terms.
const CANDIDATE = {
  "01-figures-serif": "figures in the editorial serif",
  "02-figures-sans": "figures in the dashboard sans",
  "03-density-roomy": "a roomier report with more air",
  "04-density-tight": "a tighter report with more on screen",
  "05-accent-warm": "warm brass institutional accents",
  "06-accent-cool": "cool slate institutional accents",
  "01-wire-headlines-serif": "wire headlines in the editorial serif",
  "02-wire-headlines-sans": "wire headlines in the dashboard sans",
  "03-wire-two-columns": "two wider wire columns",
  "04-wire-compact": "a compact wire",
  "05-wire-tag-brass": "filled brass filing labels",
  "06-wire-tag-slate": "filled slate filing labels",
};

/** A screen may have its own candidate set (Press has no report cards, so the card directions would do nothing there). */
function variantsFor(tab) {
  const own = path.join(__dirname, "variants", tab);
  return variantsOf(fs.existsSync(own) ? own : path.join(__dirname, "variants", "common"));
}

(async () => {
  const quarters = Number(arg("quarters", 6));
  const only = String(arg("only", "")).split(",").filter(Boolean);
  const outDir = path.resolve(ROOT, arg("out", "qa-report/art-director/session"));
  // One directory per screen: a shared filename would have every comparison open the last screen's render.
  const renders = path.join(outDir, "renders");
  fs.rmSync(renders, { recursive: true, force: true });
  fs.mkdirSync(renders, { recursive: true });
  const screens = SCREENS.filter(s => !only.length || only.includes(s.tab) || only.includes(s.label));
  const comparisons = [], errors = [];
  for (const s of screens) {
    const shotsDir = path.join(renders, s.tab);
    fs.mkdirSync(shotsDir, { recursive: true });
    const shots = await render({ tab: s.tab, quarters, office: s.office }, shotsDir, variantsFor(s.tab));
    const base = shots.find(x => x.variant === "base");
    if (!base) { errors.push(s.label + ": no base render"); continue; }
    for (const e of shots) for (const m of e.errors) errors.push(s.label + "/" + e.variant + ": " + m);
    for (const v of shots) {
      if (v.variant === "base") continue;
      comparisons.push({
        a: base.file, b: v.file, screen: s.label,
        note: (CANDIDATE[v.variant] || v.variant) + " against the build as it ships",
      });
    }
    console.log(s.label + ": " + (shots.length - 1) + " candidates");
  }
  const manifest = {
    title: "Republic — seven workspaces, six candidate directions",
    note: "Each pair is the same screen, same game state and same revision. Only the candidate stylesheet differs.",
    comparisons,
  };
  const manifestFile = path.join(outDir, "manifest.json");
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1) + "\n");
  const result = build(path.relative(ROOT, manifestFile).split(path.sep).join("/"), outDir, { seed: 7 });
  console.log(JSON.stringify({ ...result, pageErrors: errors.length, errors: errors.slice(0, 5) }, null, 1));
  if (!result.comparisons) process.exitCode = 1;
})().catch(e => { console.error(e.message); process.exitCode = 1; });
