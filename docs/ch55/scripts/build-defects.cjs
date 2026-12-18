"use strict";
// CH55 — prioritized visual defects and annotated evidence from actual V8.4.1 screenshots.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const outDir = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const root = path.join(outDir, "raw");
const defects = [
  {
    id: "D1", severity: "high", title: "People reuses the same painted portrait for different politicians",
    screens: ["People"], scope: "rendered roster, OH seed 42, sparse Q0; owner audit covers 6 seeds",
    evidence: ["raw/calibration/people-OH42-1440-cards.json", "raw/calibration/people-OH42-1440-top.jpg", "raw/calibration/people-OH42-1440-middle.jpg", "raw/calibration/people-OH42-1440-bottom.jpg", "raw/calibration/card-1.jpg", "raw/calibration/card-32.jpg", "raw/calibration/card-2.jpg", "raw/calibration/card-31.jpg", "raw/calibration/card-22.jpg", "raw/calibration/card-35.jpg"],
    measurement: "36 visible cards; 3 exact duplicate image pairs (6 cards): cast173b.webp = Opal Quigley + Imani Barlow; cast215c.webp = Joan Cole + Pat Patel; cast095b.webp = Celeste Sandoval + Imani Castillo. #334 allocator audit: 49 repeated identity assignments across 216 visible cards (6/6 seeds collide).",
    modelCheck: "Localized card-pair crop: model said same painted image = true, confidence high; negative control = false, high. Full-roster top+bottom multi-view prompt failed (1 true positive, 4 false positives, missed Joan Cole/Pat Patel).",
    task: "Reserve a taken set of painted identities for simultaneously visible People cards; never assign the same or near-identical identity to two visible politicians; when the compatible pool is exhausted use a deliberate dignified initials/dossier fallback without silently changing legacy saves."
  },
  {
    id: "D2", severity: "high", title: "People is a uniform oversized portrait gallery with weak task hierarchy",
    screens: ["People"], scope: "sparse and dense; 1440x900 and 1920x1080",
    evidence: ["raw/screens/sparse-1440-People.jpg", "raw/screens/dense-1440-People.jpg", "raw/screens/dense-1920-People.jpg", "raw/screens/interaction-dense-1440-people-lower.jpg", "raw/capture.json"],
    measurement: "At 1440 only 4 cards visible per viewport; main column is 4139px tall for 851px viewport (2832/1031 at 1920 for 36 visible of 98 colleagues). All cards share the same frame/size; leadership, committee, caucus and relationship differences are not visually prioritized. Dossier is an overlay drawer with blurred background.",
    modelCheck: "Unqualified for holistic grades: gave People V1-V4 = 4/4 with no defects even with anti-inflation anchors.",
    task: "Replace the equal-card gallery with a relationship workspace: leadership/caucus grouping, compact searchable roster, explicit party/role/relationship, and a persistent selected dossier."
  },
  {
    id: "D3", severity: "high", title: "People cards omit explicit party labels and hide party in styling/caucus text",
    screens: ["People"], scope: "rendered roster, OH seed 42, 36 visible cards; both viewports",
    evidence: ["raw/calibration/people-OH42-1440-cards.json", "raw/screens/dense-1920-People.jpg", "raw/screens/interaction-dense-1440-people-dossier.jpg"],
    measurement: "0/36 rendered cards contain explicit D/R/Democrat/Republican/Independent text. Leadership cards show role + prior job only (e.g. 'Lee Moreno SPEAKER farm co-op manager'); some backbenchers show caucus names ('MODEL REPUBLICANS', 'MAINSTREAM DEMOCRATS'); dossier shows 'R Republican · Mainstream Republicans'. Party is conveyed only by top-edge tint/caucus text on some cards.",
    modelCheck: "Localized screenshots alone did not prompt reliable detection; holistic model missed this and rated 4/4.",
    task: "Show an explicit party label (and relationship/role cues) on every roster card; keep the dossier's explicit party line consistent with cards."
  },
  {
    id: "D4", severity: "medium", title: "Creator at 200% emulation breaks 'Profession' and collapses disabled step labels together",
    screens: ["Creator"], scope: "default creator, 720x450 CSS px @ deviceScaleFactor 2 (1440x900 output), scrolled to bottom",
    evidence: ["raw/calibration/creator-200pct-scrolled.png", "raw/calibration/crop-preview-200.png", "raw/calibration/crop-nav-200.png", "raw/capture.json"],
    measurement: "Profession wraps to 'Professio' + orphan 'n' (label box 58.23x33.13px). Disabled labels Background right=319.734px and Home state left=319.734px have 0px gap; Home state right=394.672px and Review left=394.672px also 0px gap.",
    modelCheck: "Localized crops detected both (model notes no clipping). Model also gave false positives on the tight crop (Liberal orphan, right-edge clipping), so claims are corroborated by pixels+geometry, not model alone.",
    task: "Allow the candidate summary label column a minimum width / no-wrap for 'Profession' and add horizontal padding or gap between disabled step buttons at 200% zoom."
  },
  {
    id: "D5", severity: "medium", title: "Press 'In this edition' ordinals wrap with 0 on one line and second digit below",
    screens: ["News"], scope: "dense state, 1440x900 and 1920x1080",
    evidence: ["raw/screens/dense-1440-News.jpg", "raw/screens/dense-1920-News.jpg", "raw/defects/press-edition-ordinals-1920.png", "raw/defects/crop-press-edition-1920.png"],
    measurement: "At 1920 the .mp-no spans for 01,03,04,05,06 are 7.7-10.4px wide and 32.72px tall (2 lines at 16.37px line-height); 02 is 14.41px wide and 16.36px tall (1 line). At 1440 the same wrap occurs (01/03/04/05/06/07 two lines).",
    modelCheck: "Visual evidence direct; model unqualified for reliable defect discovery on holistic pass (rated News 4/4).",
    task: "Set .mp-no white-space:nowrap and a minimum inline size wide enough for two digits; re-check both 1440 and 1920."
  },
  {
    id: "D6", severity: "medium", title: "Analytic tabs share one reporting-period header and metric-strip dashboard skeleton",
    screens: ["Justice", "Economy", "Energy", "History"], scope: "dense and sparse, 1440x900 and 1920x1080 (also part of State/Courts header grammar)",
    evidence: ["raw/screens/dense-1440-Justice.jpg", "raw/screens/dense-1440-Economy.jpg", "raw/screens/dense-1440-Energy.jpg", "raw/screens/dense-1440-History.jpg", "raw/screens/dense-1920-Justice.jpg", "raw/screens/dense-1920-Economy.jpg", "raw/screens/dense-1920-Energy.jpg", "raw/screens/dense-1920-History.jpg", "raw/contact/contact-dense-1440.jpg", "raw/contact/contact-dense-1920.jpg"],
    measurement: "Same banded header with round seal, serif title, REPORTING PERIOD badge right, and six-cell metric strip on each; Energy additionally repeats the same capacity warning row for every project. Content charts differ (table, stacked area, generation rows, timeline) but the surface composition repeats.",
    modelCheck: "Unqualified; model gave 4/4 to all four screens and did not flag repetition.",
    task: "Give each analytic screen a task-driven lead composition instead of the shared metric-strip skeleton; keep units/context and truthful charts."
  },
  {
    id: "D7", severity: "medium", title: "Sparse Stories and Laws leave a large empty canvas with minimal empty-state treatment",
    screens: ["Stories", "Laws"], scope: "sparse State Representative Q0, 1440x900 and 1920x1080",
    evidence: ["raw/screens/sparse-1440-Stories.jpg", "raw/screens/sparse-1920-Stories.jpg", "raw/screens/interaction-sparse-1440-stories-files.jpg", "raw/screens/sparse-1440-Laws.jpg", "raw/screens/sparse-1920-Laws.jpg", "raw/capture.json"],
    measurement: "Sparse Stories main is 1064px tall for 851px viewport with a one-line 'No situation...' message and three 'Nothing in this paper yet.' rail notes; sparse Laws shows one row and an otherwise blank canvas; large dead space at 1920 wide.",
    modelCheck: "Unqualified; model rated Stories/Laws 4/4.",
    task: "Design purposeful empty states: show a clear next action/example, relevant standing context or preview, and use the empty space for the screen's task rather than blank panels."
  },
  {
    id: "D8", severity: "medium", title: "Courts foregrounds a nine-portrait bench gallery over docket and case progression",
    screens: ["Courts"], scope: "sparse and dense, 1440x900 and 1920x1080",
    evidence: ["raw/screens/dense-1440-Courts.jpg", "raw/screens/sparse-1440-Courts.jpg", "raw/screens/dense-1920-Courts.jpg", "raw/screens/interaction-dense-1440-courts-case.jpg"],
    measurement: "Nine large same-frame justice portraits form the dominant first-screen band; case list and court record sit below/behind the fold; docket is not the visual lead.",
    modelCheck: "Unqualified; model rated Courts 4/4.",
    task: "Lead with docket/case progression and judicial record; keep the bench as a secondary institutional strip with restrained, distinct portraits."
  },
  {
    id: "D9", severity: "low", title: "Executive 1920 merges two court case names with no separator",
    screens: ["Executive"], scope: "dense Governor, 1920x1080 (visible at 1440 as unseparated line break)",
    evidence: ["raw/screens/dense-1920-Executive.jpg", "raw/defects/crop-exec-court-labels-1920.png"],
    measurement: "Single <p> text: 'Tenants Union v. State of OHTaxpayers Association v. State of OH' (304.8px wide, 29.69px tall, block at 1920).",
    modelCheck: "Visual evidence direct; model rated Executive 4/4.",
    task: "Render each case as a separate list item or join with a visible separator/wrap; keep case names readable at both desktop widths."
  },
  {
    id: "D10", severity: "low", title: "Draft 1440 first paint partly covers the action row under the fixed footer",
    screens: ["Draft"], scope: "dense Draft, 1440x900, scrollTop 0",
    evidence: ["raw/screens/dense-1440-Draft.jpg", "raw/defects/draft-bottom-1440.png"],
    measurement: "At top scroll, Analyze bill box is y=835.3..873.0 while fixed footer bar starts at y=851; bottom ~22px is overlapped. After scrolling to bottom the row is fully visible (interaction-dense-1440-draft-analyzed.jpg).",
    modelCheck: "Visual/geometry evidence; not a model finding.",
    task: "Reserve bottom padding or shift the workbench action row above the fixed footer at 1440x900; verify all primary actions clear the bar at first paint."
  }
];
const top3 = [
  { rank: 1, task: "People portrait identity allocation: prevent exact/near-duplicate painted faces among simultaneously visible roster cards; add a deterministic taken-set and dignified initials/dossier fallback when compatible identities are exhausted; preserve legacy save faces.", addresses: ["D1"] },
  { rank: 2, task: "People composition and labels: replace the uniform oversized gallery with a leadership/caucus/relationship-aware workspace, explicit party labels on every card, compact searchable roster and persistent dossier.", addresses: ["D2", "D3"] },
  { rank: 3, task: "Cross-screen typography and finish: fix Press ordinal wrapping, Executive case-name concatenation, Creator 200% word/label spacing, sparse Stories/Laws empty states, and reduce the repeated analytic header/metric-strip template.", addresses: ["D4", "D5", "D6", "D7", "D9", "D10"] }
];
(async () => {
  fs.writeFileSync(path.join(outDir, "defects.json"), JSON.stringify({ schema: "republic-ch55-defects/1", artifact: { zipSha256: "9f604565437d590733ee4f9684449a65046f1efe968fa50a8d1877a60185fa03", manifestRevision: "0d8c0848dd53b40a151dd2c652e2b3b45f61decd" }, status: "independent non-author reviewer findings; local model unqualified for holistic ratings", defects, top3ActionableTasks: top3 }, null, 2) + "\n");
  const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const img = f => "data:image/jpeg;base64," + fs.readFileSync(path.join(root, f)).toString("base64");
    const imgPng = f => "data:image/png;base64," + fs.readFileSync(path.join(root, f)).toString("base64");
    const card = (title, sub, src, note) => `<figure style="margin:0;background:#14161b;border:1px solid #3a3f48;padding:8px"><div style="color:#ff9c8a;font:700 12px Arial;letter-spacing:.06em">${title}</div><div style="color:#9fb0c7;font:11px Arial;margin:2px 0 6px">${sub}</div><div style="height:230px;background:#070809;border:2px solid #e85a4f;display:flex;align-items:center;justify-content:center;gap:4px;overflow:hidden">${String(src).startsWith("<")?src:`<img src="${src}" style="max-width:100%;max-height:100%;object-fit:contain">`}</div><figcaption style="font:12px Arial;color:#e7e2d8;margin-top:6px">${note}</figcaption></figure>`;
    const html = `<!doctype html><body style="margin:0;background:#0b0c0f;color:#eee;font:14px Arial;padding:16px;width:1500px">
      <h2 style="margin:0 0 4px">CH55 — V8.4.1 actual extracted screenshots: annotated defect evidence</h2>
      <p style="margin:0 0 12px;color:#a9b4c4">Red borders mark the captured defect regions. No production merge. Local model calibration failed for holistic grades; evidence below is direct pixel/DOM inspection.</p>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${card("D1 · People portrait reuse", "OH seed 42 · two rendered cards (Opal Quigley, Imani Barlow) both assets/portraits/cast173b.webp", `<img src="${img("calibration/card-1.jpg")}" style="max-width:49%;max-height:100%;object-fit:contain"><img src="${img("calibration/card-32.jpg")}" style="max-width:49%;max-height:100%;object-fit:contain">`, "Left: Opal Quigley; right: Imani Barlow. Same painted face used for two different politicians; 3 exact duplicate pairs among 36 visible cards.")}
        ${card("D2/D3 · People gallery & labels", "dense 1440 · equal oversized cards; 0/36 cards show explicit party text", img("screens/dense-1440-People.jpg"), "4 cards visible at 1440; 4139px scroll; party visible only in dossier or caucus text on some cards.")}
        ${card("D4 · Creator 200% emulation", "720x450 CSS @ DSF2 · scrolled to bottom", imgPng("calibration/creator-200pct-scrolled.png"), "Profession wraps Professio / n; disabled labels Background and Home state touch (0 gap).")}
        ${card("D5 · Press edition ordinals", "1920 dense · 'In this edition' rail", imgPng("defects/crop-press-edition-1920.png"), "0 sits above 1/3/4/5/6; .mp-no heights 32.7px = 2 lines at both 1440 and 1920.")}
        ${card("D9 · Executive court names", "1920 dense · Before the court", imgPng("defects/crop-exec-court-labels-1920.png"), "Single line: 'Tenants Union v. State of OHTaxpayers Association v. State of OH'.")}
        ${card("D7 · Sparse Stories empty state", "sparse 1920 · no situation open", img("screens/sparse-1920-Stories.jpg"), "One faint message and 'Nothing in this paper yet.' rail notes over a large dead canvas.")}
        ${card("D6 · Analytic template repetition", "dense 1440 · Justice / Economy / Energy / History", img("screens/dense-1440-Justice.jpg"), "Same reporting-period header + six-cell metric strip across four analyst tabs.")}
        ${card("D8 · Courts bench dominance", "dense 1440 · nine framed justices lead the first screen", img("screens/dense-1440-Courts.jpg"), "Docket and case progression sit below the dominant portrait gallery.")}
        ${card("D4 · Creator preview crop", "crop from actual 200% V8.4.1 creator", imgPng("calibration/crop-preview-200.png"), "Profession label broken with orphan n; model localized crop detected it.")}
      </div></body>`;
    const p = await b.newPage({ viewport: { width: 1532, height: 1100 } });
    await p.setContent(html); await p.waitForTimeout(400);
    const dst = path.join(root, "defects", "annotated-evidence.jpg");
    await p.locator("body").screenshot({ path: dst, type: "jpeg", quality: 88 });
    console.log("defects", defects.length, "annotated", dst);
    await p.close();
  } finally { await b.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
