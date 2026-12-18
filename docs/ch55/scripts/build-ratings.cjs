"use strict";
// CH55 — independent reviewer per-screen rubric ratings from actual V8.4.1 screenshots.
// Ratings are explicit reviewer judgments (Freebuff 2, non-author LLM agent), NOT local-model grades:
// the local Qwen3-VL model failed holistic anchor calibration (see raw/calibration.json and README).
const fs = require("fs");
const path = require("path");
const outDir = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const R = {
  Office: { r: [4, 3, 3, 3], why: "Strong painted office scene and clear desk brief; secondary labels small and the shell/header grammar is shared with other screens." },
  Stories: {
    sparse: { r: [4, 3, 2, 2], why: "Editorial masthead and art are strong, but the empty situation room leaves a large dead canvas with faint one-line placeholders." },
    dense: { r: [4, 3, 3, 4], why: "Distinct editorial situation room; strong headline/hero and readable decision cards; right rail is small and repetitive." }
  },
  People: { r: [2, 2, 2, 2], why: "Owner-confirmed uniform oversized portrait gallery; only 4 cards visible at 1440, 0/36 cards show explicit party text, and OH42 renders three exact duplicate painted faces across 36 visible cards." },
  Elections: {
    sparse: { r: [4, 3, 4, 3], why: "Genuine race-operations board: office contests, filing, funds and record are visibly organized by task." },
    dense: { r: [4, 3, 3, 3], why: "Campaign board stays purposeful but packs many small labels into a dense dashboard." }
  },
  Legislature: {
    sparse: { r: [4, 4, 4, 4], why: "Owner-approved Chamber reference: seating floor, vote math and committee status give a distinct institutional composition." },
    dense: { r: [4, 3, 3, 4], why: "Governor role leads with a bill awaiting signature and keeps the Chamber identity; floor is below the signature decision." }
  },
  Draft: { r: [4, 3, 3, 3], why: "Clear legislative workbench and strong paper/archival styling; first viewport at 1440 partly covers the action row by the fixed footer (scroll reveals it)." },
  Laws: {
    sparse: { r: [4, 2, 2, 3], why: "Empty register is a single row above a very large blank canvas; weak empty-state treatment." },
    dense: { r: [4, 3, 3, 3], why: "Law cards and details are clear; archive composition works, with the same header grammar as other institutional tabs." }
  },
  Executive: {
    sparse: { r: [4, 3, 3, 3], why: "Coherent executive branch page with clear cabinet/docket grouping." },
    dense: { r: [4, 3, 3, 2], why: "Authority desk is visually strong, but the 1920 'Before the court' line concatenates two case names with no separator (OHTaxpayers) and weakens finish." }
  },
  Courts: { r: [4, 3, 2, 3], why: "Portraits and art are mature, but nine bench portraits dominate the first screen over docket/case progression, a purpose-priority shortfall." },
  Justice: { r: [4, 3, 3, 3], why: "Clear justice metrics and narrative; shares the reporting-period header and metric-strip skeleton with Economy, Energy and History." },
  State: { r: [4, 3, 4, 3], why: "Distinct national map, legend and selected-state panel; comparison is spatially clear at both sizes." },
  Economy: { r: [4, 3, 3, 3], why: "Useful economic charts and context; shares the reporting-period header and metric-strip skeleton with other analyst tabs." },
  Energy: { r: [4, 3, 3, 3], why: "Purposeful grid report; repeated identical project warning rows and shared analyst skeleton reduce distinctiveness." },
  News: {
    sparse: { r: [4, 3, 3, 3], why: "Strong newspaper masthead and welcome story; one-item edition leaves the right edition rail mostly empty." },
    dense: { r: [4, 3, 4, 2], why: "Excellent newspaper layout and lead story, but 'In this edition' ordinals wrap with 0 above the second digit for 01, 03, 04, 05, 06 and 07 at both 1440 and 1920." }
  },
  History: { r: [4, 3, 3, 3], why: "Readable record and timeline, with clear empty-state copy; shares the analyst header/metric-strip skeleton." }
};
const screenMap = { Office: "Office", Stories: "Stories", People: "People", Elections: "Elections", Legislature: "Legislature", Draft: "Draft", Laws: "Laws", Executive: "Executive", Courts: "Courts", Justice: "Justice", State: "State", Economy: "Economy", Energy: "Energy", News: "News", History: "History" };
const rows = [];
for (const [size, w, h] of [[1440, 1440, 900], [1920, 1920, 1080]]) for (const state of ["sparse", "dense"]) for (const [screen, def] of Object.entries(R)) {
  const pick = state === "sparse" && def.sparse ? def.sparse : state === "dense" && def.dense ? def.dense : def;
  const [V1, V2, V3, V4] = pick.r;
  rows.push({ viewport: [w, h], state, screen, V1, V2, V3, V4, rationale: pick.why, evidence: `raw/screens/${state}-${w}-${screen}.jpg`, rater: "Freebuff 2 independent reviewer (non-author LLM agent) visual inspection", status: "provisional independent review; not human U1; local model unqualified for holistic grades" });
}
// Opening/creator rows are separate from the 15 game tabs.
const extras = [
  { viewport: [1440, 900], state: "natural", screen: "Main menu", V1: 4, V2: 4, V3: 4, V4: 4, rationale: "Strong painted Chamber hero, clear title and primary New career action.", evidence: "raw/screens/title-1440.jpg" },
  { viewport: [1920, 1080], state: "natural", screen: "Main menu", V1: 4, V2: 4, V3: 4, V4: 4, rationale: "Strong painted Chamber hero, clear title and primary New career action.", evidence: "raw/screens/title-1920.jpg" },
  { viewport: [1440, 900], state: "natural", screen: "Creator · Portrait (default)", V1: 4, V2: 3, V3: 3, V4: 3, rationale: "Portrait gallery and live candidate preview are polished at 1440; 12-card gallery is still a repeating template and the right preview duplicates selected portrait.", evidence: "raw/screens/creator-default-1440.jpg" },
  { viewport: [1920, 1080], state: "natural", screen: "Creator · Portrait (default)", V1: 4, V2: 3, V3: 3, V4: 3, rationale: "Same composition at 1920 with more breathing room; still a uniform gallery template.", evidence: "raw/screens/creator-default-1920.jpg" },
  { viewport: [1440, 900], state: "variant-A", screen: "Creator A · Portrait", V1: 4, V2: 3, V3: 3, V4: 3, rationale: "Casting checklist adds task context; otherwise same gallery/preview pattern.", evidence: "raw/screens/creator-A-1440.jpg" },
  { viewport: [1440, 900], state: "variant-B", screen: "Creator B · Portrait", V1: 4, V2: 3, V3: 3, V4: 3, rationale: "Studio strip fits; candidate fact strip is very small and dense.", evidence: "raw/screens/creator-B-1440.jpg" },
  { viewport: [1440, 900], state: "200%-emulation", screen: "Creator · 200% (720x450 CSS @ DSF2)", V1: 4, V2: 2, V3: 2, V4: 2, rationale: "Profession breaks as Professio/n; disabled step labels Background and Home state touch (0 gap) and Review also touches; verified in actual V8.4.1 pixels and DOM.", evidence: "raw/calibration/creator-200pct-scrolled.jpg" }
];
for (const e of extras) rows.push({ ...e, rater: "Freebuff 2 independent reviewer (non-author LLM agent) visual inspection", status: "provisional independent review; not human U1; local model unqualified for holistic grades" });
fs.writeFileSync(path.join(outDir, "ratings.json"), JSON.stringify({ schema: "republic-ch55-ratings/1", rubric: "Republic Quality Rubric v1.0 V1-V4 (0-4; U if unmeasured)", artifact: { zipSha256: "9f604565437d590733ee4f9684449a65046f1efe968fa50a8d1877a60185fa03", manifestRevision: "0d8c0848dd53b40a151dd2c652e2b3b45f61decd" }, calibration: { localModel: "qwen3-vl:8b-instruct", holisticStatus: "UNQUALIFIED — over-lenient on owner-confirmed People negative anchor and unreliable on unguided cross-view duplicate comparison", policy: "Model grades not adopted; reviewer ratings are explicit independent visual inspection of actual screenshots; no overall grade fabricated." }, rows }, null, 2) + "\n");
const csv = ["viewport,state,screen,V1,V2,V3,V4,evidence,rationale", ...rows.map(r => [r.viewport.join("x"), r.state, JSON.stringify(r.screen), r.V1, r.V2, r.V3, r.V4, r.evidence, JSON.stringify(r.rationale)].join(","))].join("\n") + "\n";
fs.writeFileSync(path.join(outDir, "ratings.csv"), csv);
console.log("ratings", rows.length);
