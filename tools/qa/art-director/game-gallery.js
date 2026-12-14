"use strict";
// GAME-WIDE-VISUAL-INTELLIGENCE — read the audit, publish it.
//
//   node tools/qa/art-director/game-gallery.js [--dir=QA/screenshots/game-survey] [--out=<dir>/gallery]
//
// Three static pages over three records, for a person who will not read JSON:
//
//   index.html        every workspace, its first screen, its measurements, and every finding with its kind
//   bench.html        the defect benchmark: what was damaged, what each instrument called, and what it got wrong
//   corrections.html  the before/after of a defect that was confirmed and fixed, when that record exists
//
// Nothing here measures or decides. Every number is copied from defects.json or bench.json; a value that is absent is
// printed as an em dash rather than guessed. The page cannot say a screen is good: it can only list what was found.
//
// The three kinds of finding are the point of the page, so they are stated at the top and repeated on every row:
//
//   TECHNICAL    the rendering is wrong whatever you like — a control that names no handler, a picture that never
//                painted, text cut off, a target too small to hit, a picture drawn at the wrong aspect.
//   BUDGET       a measurement against a stated threshold: near-white area, a picture over the working area, a flat
//                frame. Each has a bench family that proves the instrument can see the defect it claims.
//   PREFERENCE   a number about design taste — repetition, a short type ladder, a sparse screen. Shown, never acted on.
//
// Links are relative to the gallery folder and are checked after the pages are written: a page that links a file which
// is not on disk fails its own build.

const fs = require("fs"), path = require("path"), crypto = require("crypto");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const dash = v => (v == null || v === "" || (typeof v === "number" && !isFinite(v)) ? "—" : v);
const pct = v => (v == null || !isFinite(v) ? "—" : (v * 100).toFixed(v < 0.01 ? 2 : 1) + " %");
const num = (v, d = 3) => (v == null || !isFinite(v) ? "—" : Number(v).toFixed(d));
const short = r => (r ? String(r).slice(0, 8) : "—");
const read = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);

const CSS = `
:root{--bg:#0d1218;--panel:#141c25;--panel2:#101821;--ink:#dfe7ef;--dim:#9cabb9;--line:#26313d;--gold:#d8b874;
--tech:#e4776b;--budget:#e2b25a;--pref:#7fa9d8;--ok:#7fb98a}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 ui-sans-serif,system-ui,"Segoe UI",Roboto,sans-serif}
header.p{border-bottom:1px solid var(--line);padding:22px 30px 16px;background:linear-gradient(180deg,#131c26,#0d1218)}
h1{margin:0 0 4px;font:600 22px/1.25 ui-serif,Georgia,serif;letter-spacing:.01em;color:#f0e6d2}
h2{margin:30px 30px 10px;font:600 17px/1.3 ui-serif,Georgia,serif;color:#efe6d6}
h3{margin:0 0 6px;font:600 14px/1.35 ui-sans-serif,system-ui;letter-spacing:.02em;color:#e8dfcf}
main{padding:0 30px 60px}
.sec{padding:0 0 4px}
.sub{color:var(--dim);font-size:13.5px;max-width:108ch}
a{color:#cfe0f2;text-decoration:none;border-bottom:1px solid #33465a}
a:hover{border-bottom-color:#7fa9d8}
nav{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
nav a{border:1px solid var(--line);border-radius:5px;padding:5px 11px;font-size:13px;background:#111922}
.strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:10px;margin:18px 0 6px}
.kpi{background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:10px 12px}
.kpi b{display:block;font:600 21px/1.2 ui-sans-serif;color:#f2ead9}
.kpi small{color:var(--dim);font-size:11.5px;text-transform:uppercase;letter-spacing:.07em}
.legend{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin:14px 0 4px}
.legend div{background:var(--panel2);border:1px solid var(--line);border-left:3px solid var(--line);border-radius:6px;padding:9px 12px;font-size:13px;color:#c8d4e0}
.legend .technical{border-left-color:var(--tech)} .legend .budget{border-left-color:var(--budget)} .legend .preference{border-left-color:var(--pref)}
.fam{margin:26px 30px 8px;font:600 13px/1.3 ui-sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(430px,1fr));gap:16px;padding:0 30px}
.screen{background:var(--panel);border:1px solid var(--line);border-radius:9px;overflow:hidden;display:flex;flex-direction:column}
.screen .shot{background:#070a0d;border-bottom:1px solid var(--line)}
.screen .shot img{display:block;width:100%;height:auto}
.screen .body{padding:12px 14px 14px}
.head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:4px}
.head h3{margin:0;font-size:15.5px;color:#f1e7d5}
.badge{font:600 10.5px/1 ui-sans-serif;letter-spacing:.08em;text-transform:uppercase;border-radius:3px;padding:4px 6px;border:1px solid var(--line);color:var(--dim)}
.badge.technical{color:#f0b0a8;border-color:#5a3230;background:#2a1715}
.badge.budget{color:#f0d39a;border-color:#5a482a;background:#2a2317}
.badge.preference{color:#bcd6ef;border-color:#2c4257;background:#16222c}
.badge.clean{color:#a9d6b4;border-color:#2f4a37;background:#152318}
.badge.holdout{color:#d8c3ee;border-color:#463a58;background:#211a2b}
.badge.warn{color:#f0b0a8;border-color:#5a3230;background:#2a1715}
.note{color:var(--dim);font-size:13px;margin:2px 0 8px}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--dim);font-weight:600;font-size:11.5px;text-transform:uppercase;letter-spacing:.06em}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.find{border-top:1px dashed var(--line);padding:7px 0 0;margin-top:7px}
.find .msg{font-size:13.2px;color:#dbe4ee}
.find .meta{color:var(--dim);font-size:12px;margin-top:2px}
.find .meas{color:#a9b7c6;font-size:12px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;word-break:break-word}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.pair img{width:100%;height:auto;border:1px solid var(--line);border-radius:6px;background:#070a0d}
.miss{color:#f0b0a8} .right{color:#a9d6b4} .abstain{color:var(--dim)}
footer{margin:36px 30px 0;padding-top:12px;border-top:1px solid var(--line);color:var(--dim);font-size:12.5px}
code{background:#0a1016;border:1px solid var(--line);border-radius:3px;padding:1px 4px;font-size:12.5px}
`;

function page({ title, nav, body, footer }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>${CSS}</style></head>
<body><header class="p"><h1>${esc(title)}</h1>${nav ? `<nav>${nav}</nav>` : ""}</header>
<main>${body}</main><footer>${footer}</footer></body></html>
`;
}

/** A relative link from the gallery folder to a path recorded in the project. */
function link(galleryAbs, abs) {
  return path.relative(galleryAbs, abs).split(path.sep).join("/");
}

function findingsHTML(list) {
  if (!list || !list.length) return `<div class="find"><div class="msg">No finding.</div></div>`;
  return list.map(f => `<div class="find">
    <span class="badge ${esc(f.kind)}">${esc(f.kind)}</span>
    <span class="msg">${esc(f.message)}</span>
    <div class="meas">${esc(f.code)}${f.severity ? " · " + esc(f.severity) : ""} · measured ${esc(compact(f.measurement))}${f.threshold ? " · rule " + esc(f.threshold) : ""}${f.standard ? " · " + esc(f.standard) : ""}</div>
  </div>`).join("");
}

/** One-line summary of a measurement object, so a row does not print raw JSON. */
function compact(o) {
  if (o == null) return "—";
  if (typeof o !== "object") return String(o);
  return Object.entries(o).filter(([, v]) => v != null && v !== "").map(([k, v]) => {
    if (Array.isArray(v)) return k + "=" + v.map(x => (typeof x === "number" ? Number(x.toFixed ? x.toFixed(3) : x) : x)).join("/");
    if (v && typeof v === "object") return k + "=" + compact(v);
    return k + "=" + (typeof v === "number" ? Number(v.toFixed ? v.toFixed(3) : v) : v);
  }).join(", ");
}

const verdictCell = v => v === "a" ? `<span class="right">approved</span>` : v === "b" ? `<span class="miss">damaged</span>` : `<span class="abstain">—</span>`;

// --------------------------------------------------------------------------------------------------------------- index
function buildIndex(galleryAbs, record, defects) {
  const fams = [];
  for (const s of defects.screens) {
    let f = fams.find(x => x.family === s.family);
    if (!f) fams.push(f = { family: s.family, screens: [] });
    f.screens.push(s);
  }
  const sum = defects.summary;
  const lines = [];
  lines.push(`<div class="strip">
    ${kpi(sum.screens, "screens")}${kpi(sum.clean.length, "clean")}${kpi(sum.technical.length, "technical")}
    ${kpi(sum.budget.length, "budget")}${kpi(sum.preference.length, "preference")}
    ${kpi(sum.distinctPairs + " / " + sum.pairs, "distinct compositions")}${kpi(pct(sum.meanBright95), "mean near-white")}
  </div>`);
  lines.push(`<div class="sub">Revision <code>${esc(short(record.target.revision))}</code>${record.target.dirty ? ` <span class="badge warn">captured on a dirty tree</span>` : ""}, ${esc(record.engine || "")}, one ${esc((record.widths || [])[0] || 1440)} px frame per screen, from the fixtures in <code>tools/qa/art-director/game-survey.js</code>. The whole-plate capture of each screen is one click away.</div>`);
  lines.push(`<div class="legend">
    <div class="technical"><b>TECHNICAL</b> — the rendering is wrong whatever you like: a control that names no handler, a picture that never painted, text cut off, a target too small, a picture at the wrong aspect.</div>
    <div class="budget"><b>BUDGET</b> — a measurement against a stated threshold (near-white area, a picture over the working area, a flat frame). Each has a bench family that proves the instrument can see the defect it claims.</div>
    <div class="preference"><b>PREFERENCE</b> — a number about design taste: repetition, a short type ladder, a sparse screen. Shown with its measurement; it chooses nothing.</div>
  </div>`);
  lines.push(`<div class="sub" style="margin-top:14px"><b>Held out:</b> ${esc(sum.holdout)} screens (${esc(defects.screens.filter(s => s.holdout).map(s => s.screen).join(", "))}) were not used to set the thresholds. <b>Calibration:</b> ${esc(sum.calibration)} screens.</div>`);

  for (const f of fams) {
    lines.push(`<div class="fam" id="fam-${esc(f.family.toLowerCase())}">${esc(f.family)}</div><div class="grid">`);
    for (const s of f.screens) {
      const m = s.measures;
      lines.push(`<section class="screen">
        <div class="shot"><a href="${esc(link(galleryAbs, path.resolve(ROOT, s.file)))}"><img loading="lazy" src="${esc(link(galleryAbs, path.resolve(ROOT, s.file)))}" alt="${esc(s.screen)} first screen"></a></div>
        <div class="body">
          <div class="head"><h3>${esc(s.screen)}</h3>
            <span class="badge ${s.status === "clean" ? "clean" : esc(s.status)}">${esc(s.status === "clean" ? "no finding" : s.status)}</span>
            ${s.holdout ? `<span class="badge holdout">holdout</span>` : ""}
            <a href="${esc(link(galleryAbs, path.resolve(ROOT, s.full)))}">whole plate</a>
          </div>
          <div class="note">${esc(s.note || "")}</div>
          <table><tr><th class="n">mean lum</th><th class="n">near-white</th><th class="n">below .15</th><th class="n">type steps</th><th class="n">chars</th><th class="n">images</th></tr>
          <tr><td class="n">${num(m.luminance.mean)}</td><td class="n">${pct(m.luminance.bright95)}</td><td class="n">${pct(m.luminance.dark15)}</td>
          <td class="n">${dash(m.type.steps)}</td><td class="n">${dash(m.content.chars)}</td><td class="n">${dash(m.content.images)}</td></tr></table>
          ${findingsHTML(s.findings)}
        </div></section>`);
    }
    lines.push(`</div>`);
  }

  const near = defects.pairs.filter(p => !p.distinct);
  lines.push(`<h2>Composition distance</h2><div class="sec">
    <div class="sub">${defects.summary.distinctPairs} of ${defects.summary.pairs} pairs of screens read as different compositions (SSIM and a difference hash on the same grid). The pairs below read as the same composition; both are listed, and only a person can say whether that is house style or a rut.</div>
    <table><tr><th>screen</th><th>reads like</th><th class="n">SSIM</th><th class="n">hash bits</th><th>same family</th></tr>
    ${near.map(p => `<tr><td>${esc(p.a)}</td><td>${esc(p.b)}</td><td class="n">${num(p.ssim)}</td><td class="n">${dash(p.dhash)}</td><td>${p.sameFamily ? "yes" : "no"}</td></tr>`).join("") || `<tr><td colspan="5">—</td></tr>`}
    </table></div>`);

  lines.push(`<h2>Image styling</h2><div class="sec">
    <div class="sub">Portraits are compared with other portraits of the same drawn size, across screens. A difference here is a finish that drifted, not a design.</div>
    <table><tr><th>drawn size</th><th class="n">count</th><th>radii</th><th>shadow</th><th>screens</th></tr>
    ${(defects.styleDrift || []).map(d => `<tr><td>${esc(d.drawn)}</td><td class="n">${dash(d.count)}</td><td>${esc((d.radii || []).join(", "))}</td><td>${esc((d.shadows || []).join(", "))}</td><td>${esc((d.screens || []).join(", "))}</td></tr>`).join("") || `<tr><td colspan="5">No drift: every portrait of a given drawn size carries the same finish.</td></tr>`}
    </table></div>`);

  const t = defects.thresholds || {};
  lines.push(`<h2>Thresholds</h2><div class="sec"><div class="sub">Every rule the page used, with the standard or bench family behind it. They are data in <code>defects.js</code>.</div>
    <table><tr><th>measure</th><th class="n">value</th></tr>
    ${Object.entries(t).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${esc(v)}</td></tr>`).join("")}</table></div>`);

  const body = lines.join("\n");
  return page({
    title: "Game-wide visual audit",
    nav: `<a href="index.html">Screens</a><a href="bench.html">Defect bench</a><a href="fixes.html">Corrections</a><a href="../../game-lines/gallery/directions.html">Laws directions</a>`,
    body,
    footer: `Read from <code>${esc(path.basename(defects.record.file))}</code> (sha256 <code>${esc(short(defects.record.sha256))}</code>) and <code>defects.json</code>. ${esc(defects.note || "")}`,
  });
}
const kpi = (b, s) => `<div class="kpi"><b>${esc(b)}</b><small>${esc(s)}</small></div>`;

// --------------------------------------------------------------------------------------------------------------- bench
function buildBench(galleryAbs, bench) {
  const L = [];
  L.push(`<div class="sub">Truth comes from how each case is built: a control is the same screen twice (or the same screen re-encoded, resampled or moved by a pixel) and its truth is a tie, so any named winner is a false positive. A defect is the approved screen damaged in one named way, and its truth is the approved side. No model is consulted anywhere in this bench: the instruments are pure Node, plus an optional CPU DINOv3 embedding file.</div>`);
  const rc = bench.record || {};
  L.push(`<div class="sub" style="margin-top:10px">Revision <code>${esc(short(rc.revision))}</code>${rc.dirty ? ` <span class="badge warn">built on a dirty tree</span>` : ""} · ${esc(bench.cases.length)} cases · calibration screens: ${esc((bench.screenSet.calibration || []).join(", "))} · holdout screens: ${esc((bench.screenSet.holdout || []).join(", "))}</div>`);

  const ruleRow = (name, s) => `<tr><td>${esc(name)}</td><td class="n">${s.decided}</td><td class="n">${s.correct}</td><td class="n">${s.wrong}</td>
    <td class="n">${s.falsePositives} / ${s.controlCount}</td><td class="n">${s.misses} / ${s.defectCount}</td><td class="n">${pct(s.abstainRate)}</td><td class="n">${s.accuracy == null ? "—" : num(s.accuracy, 3)}</td></tr>`;
  const head = `<tr><th>rule</th><th class="n">decided</th><th class="n">correct</th><th class="n">wrong</th><th class="n">false positives</th><th class="n">misses</th><th class="n">abstain</th><th class="n">accuracy</th></tr>`;

  L.push(`<h2>Rules, all cases</h2><div class="sec"><table>${head}
    ${Object.entries(bench.scores.rules).map(([k, s]) => ruleRow(k, s)).join("")}</table></div>`);
  L.push(`<h2>Holdout screens only</h2><div class="sec"><div class="sub">The number that answers “does this transfer”: the same thresholds, on screens that were not looked at while they were chosen.</div>
    <table>${head}${Object.entries(bench.scores.holdouts).map(([k, s]) => ruleRow(k, s)).join("")}</table></div>`);
  L.push(`<h2>Instruments</h2><div class="sec"><table>${head}
    ${Object.entries(bench.scores.instruments).map(([k, s]) => ruleRow(k, s)).join("")}</table></div>`);

  const ops = Object.entries(bench.scores.byOperation || {});
  L.push(`<h2>By damage</h2><div class="sec"><div class="sub">A rule that only works on a blur is a blur detector. Each operation is a different way for a screen to be wrong.</div>
    <table><tr><th>operation</th><th class="n">cases</th><th class="n">holdout cases</th>${Object.keys((ops[0] || [1, {}])[1].instruments || {}).map(k => `<th class="n">${esc(k)}</th>`).join("")}<th class="n">R1</th></tr>
    ${ops.map(([op, o]) => `<tr><td>${esc(op)}</td><td class="n">${o.cases}</td><td class="n">${o.holdoutCases}</td>
      ${Object.entries(o.instruments).map(([, i]) => `<td class="n">${i.correct} / ${i.decided}</td>`).join("")}
      <td class="n">${o.R1 ? o.R1.correct + " / " + o.R1.decided : "—"}</td></tr>`).join("")}</table></div>`);

  const r1 = new Map((bench.decisions && bench.decisions.R1 || []).map(d => [d.id, d]));
  L.push(`<h2>Every case</h2><div class="sec"><table>
    <tr><th>case</th><th>screen</th><th>kind</th><th>damage</th><th>truth</th><th>perceptual</th><th>regions</th><th>semantic</th><th>DINOv3</th><th>R1 measured</th><th>note</th></tr>
    ${bench.cases.map(c => {
      const m = c.measured || {}, d = r1.get(c.id) || {};
      const wrong = d.verdict && d.verdict !== c.truth ? ` class="miss"` : "";
      return `<tr><td>${esc(c.id)}</td><td>${esc(c.screen)}${c.holdout ? " <span class=\"badge holdout\">holdout</span>" : ""}</td>
        <td>${esc(c.kind)}</td><td>${esc(c.op || "—")}</td><td>${esc(c.truth)}</td>
        <td>${verdictCell(m.perceptual && m.perceptual.verdict)}</td><td>${verdictCell(m.regions && m.regions.verdict)}</td>
        <td>${verdictCell(m.semantic && m.semantic.verdict)}</td><td>${verdictCell(m.dinov3 && m.dinov3.verdict)}</td>
        <td${wrong}>${verdictCell(d.verdict)}</td><td>${esc(c.note || "")}</td></tr>`;
    }).join("")}</table></div>`);

  const fails = bench.failures || [];
  L.push(`<h2>What failed, with its numbers</h2><div class="sec">
    <div class="sub">${fails.length} case(s) named the wrong side, called a control, or were not named at all. They are kept here rather than tuned away: an instrument that fits its own cases says nothing about a new screen.</div>
    <table><tr><th>case</th><th>what went wrong</th><th>damage</th><th>screen</th><th>evidence</th></tr>
    ${fails.map(f => `<tr><td>${esc(f.id)}</td><td>${esc(f.kind)}</td><td>${esc(f.op || "—")}</td><td>${esc(f.screen)}${f.holdout ? " <span class=\"badge holdout\">holdout</span>" : ""}</td>
      <td class="meas">${esc(compact(Object.fromEntries(Object.entries(f).filter(([k]) => !["id", "kind", "op", "screen", "holdout", "truth"].includes(k)))))}</td></tr>`).join("") || `<tr><td colspan="5">No failure recorded.</td></tr>`}
    </table></div>`);

  L.push(`<h2>DINOv3</h2><div class="sec"><div class="sub">${bench.dinov3 && bench.dinov3.present ? "The CPU DINOv3 arm is present and scored as a fourth instrument." : esc((bench.dinov3 && bench.dinov3.note) || "The arm is absent; R2 says so and decides nothing with it.")}</div></div>`);
  L.push(`<div class="sub" style="margin-top:16px">${esc(bench.transferNote || "")} ${esc(bench.note || "")}</div>`);
  return page({ title: "Defect bench", nav: `<a href="index.html">Screens</a><a href="bench.html">Defect bench</a><a href="fixes.html">Corrections</a><a href="../../game-lines/gallery/directions.html">Laws directions</a>`, body: L.join("\n"), footer: `Read from <code>bench.json</code>; ${esc(bench.cost && bench.cost.cases)} cases measured in ${esc(bench.cost ? Math.round(bench.cost.measuredMs / 1000) + " s" : "—")}, ${esc(bench.cost && bench.cost.calls)} model calls.` });
}

// ---------------------------------------------------------------------------------------------------------- corrections
function buildCorrections(galleryAbs, corrections) {
  const nav = `<a href="index.html">Screens</a><a href="bench.html">Defect bench</a><a href="fixes.html">Corrections</a><a href="../../game-lines/gallery/directions.html">Laws directions</a>`;
  if (!corrections) {
    return page({ title: "Corrections", nav, body: `<h2>No correction record yet</h2><div class="sec"><div class="sub">A correction is written by <code>tools/qa/art-director/game-corrections.js</code> as <code>corrections.json</code> beside the survey: the confirmed defect, the before and after capture of the same screen, and the same detectors re-run on both. When that file exists this page shows it.</div></div>`, footer: "Nothing is corrected without a measurement that says the defect was real and is now gone." });
  }
  const items = corrections.corrections || corrections.items || [];
  const L = [];
  L.push(`<div class="sub">Each correction below starts from a finding in the survey, changes one thing, and is measured again on the same fixture at the same width. Revision <code>${esc(short(corrections.revision || (corrections.record && corrections.record.revision)))}</code>. ${esc(corrections.note || "")}</div>`);
  if (!items.length) L.push(`<div class="sub" style="margin-top:12px">The record exists but lists no correction.</div>`);
  for (const c of items) {
    const before = c.before && (c.before.file || c.before);
    const after = c.after && (c.after.file || c.after);
    L.push(`<h2>${esc(c.title || c.id || c.screen || "correction")}</h2><div class="sec">
      ${c.note ? `<div class="sub">${esc(c.note)}</div>` : ""}
      <div class="pair" style="margin-top:10px">
        ${before ? `<figure style="margin:0"><a href="${esc(link(galleryAbs, path.resolve(ROOT, before)))}"><img loading="lazy" src="${esc(link(galleryAbs, path.resolve(ROOT, before)))}" alt="before"></a><figcaption class="note">before</figcaption></figure>` : ""}
        ${after ? `<figure style="margin:0"><a href="${esc(link(galleryAbs, path.resolve(ROOT, after)))}"><img loading="lazy" src="${esc(link(galleryAbs, path.resolve(ROOT, after)))}" alt="after"></a><figcaption class="note">after</figcaption></figure>` : ""}
      </div>
      ${c.findingsBefore || c.findingsAfter ? `<table style="margin-top:10px"><tr><th>before</th><th>after</th></tr>
        <tr><td>${esc((c.findingsBefore || []).map(f => f.code || f).join(", ") || "—")}</td><td>${esc((c.findingsAfter || []).map(f => f.code || f).join(", ") || "—")}</td></tr></table>` : ""}
      ${c.measuresBefore || c.measuresAfter ? `<table style="margin-top:10px"><tr><th>measure</th><th class="n">before</th><th class="n">after</th></tr>
        ${Object.keys({ ...(c.measuresBefore || {}), ...(c.measuresAfter || {}) }).map(k => `<tr><td>${esc(k)}</td><td class="n">${esc(dash(compact((c.measuresBefore || {})[k])))}</td><td class="n">${esc(dash(compact((c.measuresAfter || {})[k])))}</td></tr>`).join("")}</table>` : ""}
      </div>`);
  }
  if (!items.length || !items.some(c => c.before)) {
    const keys = Object.keys(corrections).filter(k => !["corrections", "items"].includes(k));
    L.push(`<h2>Record</h2><div class="sec"><table>${keys.map(k => `<tr><th>${esc(k)}</th><td>${esc(compact(corrections[k]))}</td></tr>`).join("")}</table></div>`);
  }
  return page({ title: "Corrections", nav, body: L.join("\n"), footer: "Nothing is corrected without a measurement that says the defect was real and is now gone." });
}

// ----------------------------------------------------------------------------------------------------------------- main
function main() {
  const dir = path.resolve(ROOT, arg("dir") || "QA/screenshots/game-survey");
  const galleryAbs = path.resolve(arg("out") || path.join(dir, "gallery"));
  const record = read(path.join(dir, "game-survey.json"));
  const defects = read(path.join(dir, "defects.json"));
  const bench = read(path.join(dir, "bench", "bench.json"));
  const corrections = read(path.join(dir, "corrections.json"));
  fs.mkdirSync(galleryAbs, { recursive: true });

  const written = [];
  if (record && defects) {
    fs.writeFileSync(path.join(galleryAbs, "index.html"), buildIndex(galleryAbs, record, defects));
    written.push("index.html");
  }
  if (bench) { fs.writeFileSync(path.join(galleryAbs, "bench.html"), buildBench(galleryAbs, bench)); written.push("bench.html"); }
  fs.writeFileSync(path.join(galleryAbs, "corrections.html"), buildCorrections(galleryAbs, corrections));
  written.push("corrections.html");

  // Every link the pages carry is resolved against the disk. A page that links a file which is not there fails.
  let links = 0, missing = [];
  for (const name of written) {
    const html = fs.readFileSync(path.join(galleryAbs, name), "utf8");
    for (const m of new Set([...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(x => x[1]))) {
      if (/^(https?:|#|data:|mailto:)/.test(m)) continue;
      links++;
      if (!fs.existsSync(path.resolve(galleryAbs, m))) missing.push(name + " → " + m);
    }
  }

  const screens = defects ? defects.screens.map(s => ({ screen: s.screen, status: s.status, counts: s.counts, findings: s.findings.map(f => f.code) })) : [];
  const summary = {
    schema: "republic.game.gallery/1", at: new Date().toISOString(),
    revision: record ? record.target.revision : null,
    recordSha256: defects ? defects.record.sha256 : null,
    pages: written, screens,
    bench: bench ? { cases: bench.cases.length, holdouts: (bench.cases || []).filter(c => c.holdout).length,
      rules: Object.fromEntries(Object.entries(bench.scores.rules).map(([k, s]) => [k, { decided: s.decided, correct: s.correct, wrong: s.wrong, falsePositives: s.falsePositives }])) } : null,
    links: { checked: links, missing: missing.length },
    note: "Numbers are copied from the records beside this folder; the page measures nothing.",
  };
  fs.writeFileSync(path.join(galleryAbs, "gallery.json"), JSON.stringify(summary, null, 1) + "\n");
  console.log(JSON.stringify({ out: path.relative(ROOT, galleryAbs).split(path.sep).join("/"), pages: written, links, missing: missing.slice(0, 10) }, null, 1));
  if (missing.length) { console.error("broken links: " + missing.join("; ")); process.exitCode = 1; }
  if (!record || !defects) { console.error("missing input: " + [record ? null : "game-survey.json", defects ? null : "defects.json"].filter(Boolean).join(", ")); process.exitCode = 1; }
}

module.exports = { page, compact, link };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
