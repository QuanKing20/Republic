"use strict";
// COURTS-VISUAL-GALLERY — the owner's selection gallery for the Courts and Justice directions.
//
//   node tools/qa/art-director/courts-gallery.js [--record=QA/screenshots/courts-visual/courts-visual.json]
//
// Two pages, from one evidence record and nothing else:
//
//   * `gallery/index.html` — the blinded comparison studio (studio.js): the shipped screen against each direction,
//     two images at a time, A and B drawn from a seeded shuffle, no direction named until the owner has answered.
//     It exports one `verdicts.json`, which `review.js --import` turns into preference evidence.
//   * `gallery/compare.html` — the labelled contact sheet, for a reader who wants to see every direction for a
//     screen at once, with the measurements that were actually taken (defects, worst contrast, type steps, warmth,
//     token coverage), and the stress fixtures underneath.
//
// The record is the only input. A direction that is missing from the record cannot appear in either page, so the
// gallery cannot show a screen that was never rendered.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const studio = require("./studio");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// One sentence per direction, written for the owner, not for the model.
const INTENT = {
  shipped: "The screen as it ships: a painted banner over a nine-card bench grid, the docket below the fold.",
  "bench-ledger": "The court as a bound record: paper, ink, a letterhead made of the painted chamber, the docket numbered and first.",
  "chamber-marble": "The courthouse as an elevation: a tall painted porch, engraved counts, nine stone plaques, a processional docket spine.",
  "docket-console": "The clerk's terminal: a one-line masthead, a monospaced measure rail, the docket as a table, the bench as chips.",
  "chamber-console": "The chamber, arranged for work: the painted elevation kept, but shortened, with the docket first, the bench a strip of stone plaques and the counts in a monospaced rail.",
  "archive-dossier": "The court as a box of case files: a ruled letterhead, numbered file cards with a stamped stage, a roster bench, vermilion for the file mark.",
  "broadsheet-night": "The court as the front page of a serious paper after dark: nameplate, three columns, kickers, hairline rules, one signal red.",
  "civic-signage": "A 1972 government information system: flat medium ground, division colours as bands, boxed counts, every rule 2 px, no shadow.",
  "chancery-engraving": "A single engraved plate: the chamber in a gold hairline at top centre, the docket in two printed columns, the bench as medallions.",
  "court-roll": "A cinema title sequence: a 21:9 letterboxed still with the title in the frame, the bench as a filmstrip, the docket as two-up panels.",
  "register-olive": "A bound register on a lit desk: one ruled sheet, marginal numbers, a red rule, every case a line, the bench a short register at the foot.",
  "jury-box": "A split dais: the bench as a jury box of medallions down the left rail, the court's business as rows with a large stage number at the right.",
  "vellum-inset": "A warm paper plate in a dark reading room: one vellum title plate with a drop cap, everything below near-black with bone ink.",
  "caseboard": "An investigation board: pinned case cards at a slight angle, a pin at the top of each, portraits as index photos down the right.",
};

const SCENARIO_NOTE = {
  standard: "the review fixture: nine federal seats, one vacancy, five open cases at three stages",
  crowded: "twenty-two open cases, nine decided, six doctrines, three pending nominations",
  longnames: "long case names, long justice names, a long president's name",
  vacancies: "three federal seats empty, three nominations pending",
  largebench: "thirteen federal seats, all filled",
  divided: "a 5–4 court ordered by philosophy, ten cases, two nominations",
};

function main() {
  const recordPath = path.resolve(ROOT, arg("record") || "QA/screenshots/courts-visual/courts-visual.json");
  const record = JSON.parse(fs.readFileSync(recordPath, "utf8"));
  if (record.schema !== "republic.courts.visual/1") throw new Error("not a courts visual record: " + record.schema);
  const out = path.join(path.dirname(recordPath), "gallery");
  fs.mkdirSync(out, { recursive: true });

  const scenarios = record.scenarios || ["standard"];
  const stress = scenarios.filter(s => s !== "standard");
  const std = record.runs.filter(r => r.scenario === "standard");
  const base = screen => std.find(r => r.screen === screen && r.width === 1440 && r.variant === "shipped");

  // The comfort gate: a direction reaches the studio only when it clears every budget in comfort.js. The page says
  // which directions were held back and why, so "not shown" is a measured statement rather than a silent cut.
  let comfort = null;
  const comfortPath = path.join(path.dirname(recordPath), "comfort.json");
  if (fs.existsSync(comfortPath)) {
    const c = JSON.parse(fs.readFileSync(comfortPath, "utf8"));
    if (c.record === path.relative(ROOT, recordPath).split(path.sep).join("/") && c.revision === record.target.revision) comfort = c;
  }
  const competitive = comfort ? new Set(comfort.summary.competitive) : new Set(record.variants);
  const held = comfort ? comfort.summary.rejected : [];

  // ---- 1. the blinded studio: shipped against each competitive direction, on the standard fixture at the width
  const comparisons = [];
  const screens = [...new Set(std.map(r => r.screen))];
  for (const screen of screens) {
    const b = base(screen);
    if (!b) throw new Error("no shipped capture for " + screen);
    for (const r of std.filter(r => r.screen === screen && r.width === 1440 && r.variant !== "shipped" && competitive.has(r.variant)))
      comparisons.push({ a: b.file, b: r.file, screen, note: "same game state, same revision" });
  }
  const manifest = path.join(out, "manifest.json");
  fs.writeFileSync(manifest, JSON.stringify({ title: "Courts and Justice: which courtroom do you want?", comparisons }, null, 1) + "\n");
  const built = studio.build(manifest, out, { seed: 11, title: "Courts and Justice: which courtroom do you want?" });

  // The page must not carry the answer key: no direction name, no measurement, no path that names a variant.
  const page = fs.readFileSync(path.join(out, "index.html"), "utf8");
  const leaked = [...new Set(record.variants)].filter(v => page.includes(v));
  if (leaked.length) throw new Error("the studio page names a direction: " + leaked.join(", "));

  // ---- 2. the labelled contact sheet
  const shown = record.variants.filter(v => v === "shipped" || competitive.has(v));
  const of = v => std.filter(r => r.variant === v);
  const rows = [
    { label: "captures (standard fixture)", get: v => String(of(v).length) },
    { label: "layout defects, all fixtures", get: v => { const n = record.runs.filter(r => r.variant === v).reduce((a, r) => a + Object.values(r.defects).reduce((p, q) => p + q.length, 0), 0); return n ? n + " (see record)" : "0" } },
    { label: "worst body contrast", get: v => { const m = of(v).flatMap(r => r.defects.lowContrast || []).reduce((a, x) => Math.min(a, x.ratio), 99); return m === 99 ? "≥ 4.5 : 1 everywhere it was measured" : m + " : 1" } },
    { label: "type steps (per capture)", get: v => [...new Set(of(v).map(r => r.typography.measured ? r.typography.basis.find(b => b.key === "typeSteps").value : "—"))].join(", ") },
    { label: "warmth / luminance", get: v => { const r = of(v); const f = k => (r.reduce((a, x) => a + x.features.measured[k], 0) / r.length).toFixed(3); return f("warmth") + " / " + f("meanLum"); } },
    { label: "brand-token coverage", get: v => (100 * of(v).reduce((a, x) => a + x.features.materials.tokenCoverage, 0) / of(v).length).toFixed(1) + "%" },
    { label: "docket in the first screen", get: v => { const r = of(v).find(x => x.screen === "courts-federal" && x.width === 1440); return r.layout.firstRecordInFirstScreen ? "yes, at " + r.layout.firstRecordY + " px" : "no, at " + r.layout.firstRecordY + " px"; } },
    { label: "page height at 1440", get: v => { const r = of(v).find(x => x.screen === "courts-federal" && x.width === 1440); return Math.round(r.layout.viewHeight) + " px"; } },
    // ---- comfort, from comfort.js: the owner's two objections made countable
    { label: "mean luminance (0–1)", get: v => { const c = comfort && comfort.directions.find(x => x.variant === v); return c ? String(c.mean) : "—"; } },
    { label: "near-white share (> 0.95)", get: v => { const c = comfort && comfort.directions.find(x => x.variant === v); return c ? Math.round(c.bright95 * 100) + " %" : "—"; } },
    { label: "dark share (< 0.15)", get: v => { const c = comfort && comfort.directions.find(x => x.variant === v); return c ? Math.round(c.dark15 * 100) + " %" : "—"; } },
    { label: "nearest neighbour (SSIM)", get: v => { const c = comfort && comfort.directions.find(x => x.variant === v); if (!c) return "—"; const near = comfort.pairs.filter(p => p.a === v || p.b === v).sort((x, y) => y.ssim - x.ssim)[0]; return near ? near.ssim + " vs " + (near.a === v ? near.b : near.a) : "—"; } },
    { label: "competitive", get: v => { const c = comfort && comfort.directions.find(x => x.variant === v); return c ? (c.competitive ? "yes" : "no — " + c.reasons.join("; ")) : "—"; } },
  ];

  // The local vision critique is shown only when it was taken from this exact record: a critique of another
  // revision is another document, and the numbers must not be presented as if they describe these images.
  let critique = null;
  const critiquePath = path.join(path.dirname(recordPath), "critique.json");
  if (fs.existsSync(critiquePath)) {
    const c = JSON.parse(fs.readFileSync(critiquePath, "utf8"));
    if (c.record && c.record.sha256 === sha(fs.readFileSync(recordPath))) critique = c;
  }
  // The pairwise read is the stronger instrument of the two, and it is pinned to the record the same way.
  let pairwise = null;
  const pairwisePath = path.join(path.dirname(recordPath), "pairwise.json");
  if (fs.existsSync(pairwisePath)) {
    const p = JSON.parse(fs.readFileSync(pairwisePath, "utf8"));
    if (p.record && p.record.sha256 === sha(fs.readFileSync(recordPath))) pairwise = p;
  }
  const pairwiseRows = pairwise ? pairwise.results.map(r =>
    `<tr><td>${esc(r.pair.replace("|", " vs "))}</td><td>${esc(r.model)}</td><td>${esc(r.verdict)}</td><td>${esc(r.winners.map(w => w || "—").join(" / "))}</td></tr>`).join("") : "";

  // The reliability bench is a document about the instrument, so it is pinned the same way: a bench of another record
  // would describe pictures that are not on this page.
  let bench = null;
  const benchPath = path.join(path.dirname(recordPath), "bench", "bench.json");
  if (fs.existsSync(benchPath)) {
    const b = JSON.parse(fs.readFileSync(benchPath, "utf8"));
    if (b.record && b.record.sha256 === sha(fs.readFileSync(recordPath))) bench = b;
  }
  const pct = v => (v == null ? "—" : Math.round(v * 100) + " %");
  const num = v => (v == null ? "—" : String(v));
  const benchRows = bench ? (() => {
    const M = bench.models, S = bench.scores.models, Me = bench.scores.measured, R = bench.rules, C = bench.cost;
    const row = (label, x, y, note) => `<tr><td>${esc(label)}</td><td>${esc(x)}</td><td>${esc(y)}</td><td>${esc(note || "")}</td></tr>`;
    const per = (arm, f) => M.map(m => f(S[m][arm])).join("  ·  ");
    const defN = S[M[0]].after.defectCount, ctlN = S[M[0]].after.controlCount;
    return [
      row("cases", `${bench.suite.cases.length} · ${ctlN} controls, ${defN} defects`, `${bench.suite.families.length} families`, `one truth per case, from how it was built`),
      row("model calls, mean cost", `${num(C.before.calls)} · ${num(C.before.meanMs)} ms`, `${num(C.after.calls)} · ${num(C.after.meanMs)} ms`, `the three measurements made no model calls; ${num(C.measuredMs)} ms to measure ${bench.suite.cases.length} cases in Node`),
      row("named a winner on a control (false positive)", per("before", s => `${num(s.falsePositives)} of ${num(s.controlCount)}`), per("after", s => `${num(s.falsePositives)} of ${num(s.controlCount)}`), "the truth is a tie on every control; each name is a false positive"),
      row("saw the damage, per model", per("before", s => `${num(s.correct)} of ${num(s.defectCount)}`), per("after", s => `${num(s.correct)} of ${num(s.defectCount)}`), `abstention ${per("before", s => pct(s.abstainRate))} before, ${per("after", s => pct(s.abstainRate))} after`),
      row("the winner was the second slot", per("before", () => "—"), M.map(m => pct(S[m].positions.rate) + " of " + num(S[m].positions.named)).join("  ·  "), "a rate near 50 % means the slot no longer decides"),
      row("calibration (ECE / Brier)", M.map(m => (bench.calibration.all[m] ? `${num(bench.calibration.all[m].ece)} / ${num(bench.calibration.all[m].brier)}` : "—")).join("  ·  "), "—", "confidence is scored only where a side was named"),
      row("measured: perceptual", `${num(Me.perceptual.correct)} of ${num(Me.perceptual.defectCount)} damages`, `${num(Me.perceptual.falsePositives)} of ${num(Me.perceptual.controlCount)} controls called`, `abstained on ${pct(Me.perceptual.abstainRate)}`),
      row("measured: regions", `${num(Me.regions.correct)} of ${num(Me.regions.defectCount)} damages`, `${num(Me.regions.falsePositives)} of ${num(Me.regions.controlCount)} controls called`, `abstained on ${pct(Me.regions.abstainRate)}`),
      row("measured: semantic", `${num(Me.semantic.correct)} of ${num(Me.semantic.defectCount)} damages`, `${num(Me.semantic.falsePositives)} of ${num(Me.semantic.controlCount)} controls called`, `abstained on ${pct(Me.semantic.abstainRate)}`),
      row("rule R1 — models agree (the old read)", `${num(R.R1_models_agree.decided)} decided · ${num(R.R1_models_agree.correct)} right · ${num(R.R1_models_agree.wrong)} wrong`, `false positives ${num(R.R1_models_agree.falsePositives)} of ${num(R.R1_models_agree.controlCount)}`, `what version 1 called a verdict`),
      row("rule R2 — a majority of the measurements", `${num(R.R2_measured.decided)} decided · ${num(R.R2_measured.correct)} right · ${num(R.R2_measured.wrong)} wrong`, `false positives ${num(R.R2_measured.falsePositives)} of ${num(R.R2_measured.controlCount)}`, "no model is consulted"),
      row("rule R3 — R2 with a model veto", `${num(R.R3_measured_vetoed.decided)} decided · ${num(R.R3_measured_vetoed.correct)} right · ${num(R.R3_measured_vetoed.wrong)} wrong`, `false positives ${num(R.R3_measured_vetoed.falsePositives)} of ${num(R.R3_measured_vetoed.controlCount)}`, `${num(bench.decisions.R3.filter(d => d.vetoed).length)} verdicts were vetoed by a model`),
      row("do the measurements and the models agree (κ)", `models vs measurements: ${num(bench.agreement.measured_vs_models.kappa)} on ${num(bench.agreement.measured_vs_models.n)}`, `perceptual vs regions: ${num(bench.agreement.perceptual_vs_regions.kappa)} on ${num(bench.agreement.perceptual_vs_regions.n)}`, "a diagnostic, never a confirmation: two instruments can be wrong together"),
    ].join("");
  })() : "";

  const critiqueRows = critique ? critique.summary.map(s => {
    const cell2 = s.medians.identity == null ? "abstained" : ["identity", "hierarchy", "immersion", "artwork", "usability"].map(k => s.medians[k]).join(" / ");
    return `<tr><td>${esc(s.variant)}</td><td>${cell2}</td><td>${s.answered}/${s.calls}</td><td>${esc(s.topFaults.map(f => f.fault + " ×" + f.n).join("; "))}</td></tr>`;
  }).join("") : "";

  // A capture lives beside the record, one folder above this page, so the link is computed from the record's own
  // location rather than from an assumed prefix: a page whose images 404 is not a page the owner can inspect.
  const relTo = f => "../" + path.relative(path.dirname(recordPath), path.join(ROOT, f)).split(path.sep).join("/");
  const shot = (v, r) => `<figure><a href="${esc(relTo(r.file))}"><img loading="lazy" src="${esc(relTo(r.file))}" alt="${esc(v + " · " + r.screen + " · " + r.scenario)}"></a><figcaption>${esc(v)}</figcaption></figure>`;
  const cell = (v, screen) => {
    const r = std.find(x => x.variant === v && x.screen === screen && x.width === 1440);
    return shot(v, r);
  };

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Courts and Justice — five directions</title>
<style>
:root{--slate:#0b1016;--ink:#141d26;--line:#25313d;--paper:#ece4d4;--dim:#8d99a6;--brass:#c9a24e}
*{box-sizing:border-box}
body{margin:0;background:var(--slate);color:var(--paper);font:15px/1.55 "Iowan Old Style","Palatino Linotype",Georgia,serif}
header{padding:20px 26px;border-bottom:1px solid var(--line)}
h1{font-size:20px;margin:0 0 4px}
header p{margin:0;color:var(--dim);font-size:13px;max-width:96ch}
main{padding:18px 26px 60px}
table{width:100%;border-collapse:collapse;margin:0 0 22px;font-size:13px}
th,td{text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--dim);font-weight:400;font-size:11.5px;letter-spacing:.1em;text-transform:uppercase}
td:first-child,th:first-child{width:190px;color:var(--dim)}
.screen{margin:0 0 34px}
.screen h2{font-size:15px;margin:0 0 8px;color:var(--brass);font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
main table{font-size:12px}
main table th,main table td{padding:6px 7px}
figure{margin:0}
figure img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;object-position:top center;border:1px solid var(--line);background:#0b1016}
figure img.tall{aspect-ratio:16/10}
figcaption{padding:6px 2px;font-size:12px;color:var(--dim)}
.note{border-left:2px solid var(--brass);padding:8px 12px;background:#111a22;font-size:13px;color:#c9d3dd;margin:18px 0}
a{color:#a9c8e0}
@media(max-width:1400px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:900px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style></head><body>
<header><h1>Courts and Justice — ${shown.length - 1} directions, one game state</h1>
<p>${esc(record.engine)} at ${record.widths.join(", ")} px wide. Each column is the same career, the same quarter and the same revision (${esc(record.target.revision.slice(0, 8))}), captured from the shipped game with one CSS overlay applied. Nothing under <code>src/</code> differs between the columns. This page names the directions; the blinded studio (<a href="index.html">index.html</a>) does not, and is the page to answer.</p></header>
<main>
<div class="note">Open <a href="index.html">the comparison studio</a> to choose. It shows two captures at a time without saying which is the shipped build, and exports one file of your verdicts. Stress fixtures — crowded dockets, long names, vacancies, a large bench, a divided court — are at the foot of this page.</div>
${held.length ? `<div class="note"><b>Held back before you see them.</b> ${held.map(h => `<b>${esc(h.variant)}</b> — ${esc(h.reasons.join("; "))}`).join(". ")}. The reasons are in <code>comfort.json</code>; nothing was deleted.</div>` : ""}
${rows.length ? `<table><thead><tr><th>measure</th>${shown.map(v => `<th>${esc(v)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td>${shown.map(v => `<td>${esc(r.get(v))}</td>`).join("")}</tr>`).join("")}</tbody></table>` : ""}
${critique ? `<h2 style="font-size:15px;color:var(--brass);letter-spacing:.06em;text-transform:uppercase">Local vision models — median score per criterion (identity / hierarchy / immersion / artwork / usability)</h2>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:0 0 8px">${esc(critique.models.join(" and "))}, one capture at a time, five-point scales, two named faults each. Descriptive, not a preference: the models have no stake in this game. ${esc(String(record.variants.length))} screens — the shipped one and ${esc(String(record.variants.length - 1))} directions — ${critique.calls.length} calls, ${critique.calls.filter(c => c.answer.ok).length} answered.</p>
<table><thead><tr><th>direction</th><th>median score</th><th>answered</th><th>most named faults</th></tr></thead><tbody>${critiqueRows}</tbody></table>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:-10px 0 22px">Read this table with its abstentions: the models were asked to score a dense 1440 screen on five scales, and one of them answered 5/5/5/5/5 "no faults" for three different screens. It is a weak instrument at this size, and the numbers below it are the one the models can actually answer.</p>` : ""}
${pairwise ? `<h2 style="font-size:15px;color:var(--brass);letter-spacing:.06em;text-transform:uppercase">Local vision models — which of two screens is better, asked twice</h2>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:0 0 8px">Each pair is shown in both orders, with the images swapped. A pair has a verdict only when the same screen wins both times; a reversal, a tie or an abstention is recorded as no verdict. ${pairwise.calls.filter(c => c.answer.ok).length} of ${pairwise.calls.length} calls answered.</p>
<table><thead><tr><th>pair</th><th>model</th><th>verdict</th><th>first order / second order</th></tr></thead><tbody>${pairwiseRows}</tbody></table>` : ""}
${bench ? `<h2 style="font-size:15px;color:var(--brass);letter-spacing:.06em;text-transform:uppercase">Reliability of the local visual read — before and after the change</h2>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:0 0 8px">${esc(String(bench.suite.cases.length))} cases in ${esc(String(bench.suite.families.length))} families whose answer is known by construction: identical pictures on both sides, the same screen at two widths, or one side damaged in one named way. ${esc(bench.models.join(" and "))} answered the old read and the new one; three measurements that never see a model answer separately. Lower is better for a false positive, a position rate and a calibration error. No column here is owner evidence: ${esc(String(bench.suite.ownerComparisons || 0))} owner comparisons exist.</p>
<table><thead><tr><th>measure</th><th>before the change</th><th>after the change</th><th>what it means</th></tr></thead><tbody>${benchRows}</tbody></table>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:-10px 0 22px">The change is a change of instrument, not of the screens: the same captures, the same two models. <a href="bench.html">The bench</a> shows every case with both images and each instrument's answer. A model naming a side is not evidence of a defect, and two models agreeing is not either; only a case whose truth comes from how it was built is scored.</p>` : ""}
${screens.map(s2 => `<section class="screen"><h2>${esc(s2)}</h2><div class="grid">${shown.map(v => cell(v, s2)).join("")}</div><p style="font-size:13px;color:#8d99a6;margin:8px 0 0">${esc(shown.map(v => v + ": " + (INTENT[v] || "")).join("  ·  "))}</p></section>`).join("")}
${stress.length ? `<section class="screen"><h2>Stress fixtures — courts-federal at 1440</h2>${stress.map(sc => `<p style="font-size:13px;color:#c9d3dd;margin:16px 0 6px"><b>${esc(sc)}</b> — ${esc(SCENARIO_NOTE[sc] || "")}</p><div class="grid">${shown.map(v => { const r = record.runs.find(x => x.variant === v && x.screen === "courts-federal" && x.scenario === sc && x.width === 1440); return r ? shot(v, r) : ""; }).join("")}</div>`).join("")}</section>` : ""}
</main></body></html>`;
  fs.writeFileSync(path.join(out, "compare.html"), html);

  // ---- 3. the bench, page by page: what each case asked, and what each instrument answered
  if (bench) {
    const rel = f => "../" + path.relative(path.dirname(recordPath), path.join(ROOT, f)).split(path.sep).join("/");
    // A published copy is a 720 px JPEG written beside this page by `courts-bench.js --publish=1`. The full crop is
    // rebuilt from the record and stays out of the repository, so a page that linked it would show a hole on every
    // fresh checkout. The copy is what the page shows; the caption says so and the full crop is one command away.
    // Relative to the page that carries it: the bench page sits in <gallery>/, so its copies are bench/<id>-<side>.jpg.
    const pub = (c, side) => {
      const f = path.join(out, "bench", c.id + "-" + side + ".jpg");
      return fs.existsSync(f) ? "bench/" + c.id + "-" + side + ".jpg" : null;
    };
    const shown = (c, side) => pub(c, side) || rel(c.sides[side].file);
    const sideName = v => (v === "a" ? "A" : v === "b" ? "B" : "no call");
    const rules = (r, cc) => (bench.decisions[r].find(d => d.case === cc.id) || {}).verdict || null;
    const cases = bench.suite.cases.map(c => {
      const truth = c.kind === "control" ? "tie — the two sides are the same screen" : "A — the undamaged capture";
      const m = c.measured || {};
      const call = (label, v, detail) => `<tr><td>${esc(label)}</td><td>${esc(sideName(v))}</td><td>${esc(detail || "")}</td></tr>`;
      return `<section class="case">
<h2>${esc(c.id)} <span class="tag">${esc(c.kind)} · ${esc(c.family)}</span></h2>
<p class="why">${esc(c.note)}</p>
<div class="pair">
<figure><a href="${esc(shown(c, "a"))}"><img loading="lazy" src="${esc(shown(c, "a"))}" alt="A"></a><figcaption>A — ${esc(c.kind === "defect" ? "the approved capture" : "the screen")} · ${esc(String(c.widths[0]))} px${pub(c, "a") ? " · shown at 720 px" : ""}</figcaption></figure>
<figure><a href="${esc(shown(c, "b"))}"><img loading="lazy" src="${esc(shown(c, "b"))}" alt="B"></a><figcaption>B — ${esc(c.kind === "defect" ? "the same capture, damaged: " + (c.op || "") : "the same screen")} · ${esc(String(c.widths[1]))} px${pub(c, "b") ? " · shown at 720 px" : ""}</figcaption></figure>
</div>
<table><tbody>
<tr><td>truth</td><td>${esc(truth)}</td><td></td></tr>
${call("perceptual", m.perceptual && m.perceptual.verdict, m.perceptual ? `SSIM against the approved capture A ${m.perceptual.ssim[0]} · B ${m.perceptual.ssim[1]}` : "")}
${call("regions", m.regions && m.regions.verdict, m.regions ? `score A ${m.regions.score[0]} · B ${m.regions.score[1]} · text contrast median ${m.regions.median[0]} / ${m.regions.median[1]}` : "")}
${call("semantic", m.semantic && m.semantic.verdict, m.semantic ? `the approved painting present on A ${m.semantic.same[0]} · B ${m.semantic.same[1]}` : "")}
${call("R1 models agree", rules("R1", c), "the rule version 1 used")}
${call("R2 measured majority", rules("R2", c), "no model consulted")}
${call("R3 measured, model veto", rules("R3", c), (bench.decisions.R3.find(d => d.case === c.id) || {}).vetoed ? "a model named the other side" : "")}
</tbody></table>
</section>`;
    }).join("\n");
    const Me = bench.scores.measured;
    const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Courts — reliability bench</title>
<style>
:root{--slate:#0b1016;--line:#25313d;--paper:#ece4d4;--dim:#8d99a6;--brass:#c9a24e}
*{box-sizing:border-box}
body{margin:0;background:var(--slate);color:var(--paper);font:15px/1.55 "Iowan Old Style","Palatino Linotype",Georgia,serif}
header{padding:20px 26px;border-bottom:1px solid var(--line)}
h1{font-size:20px;margin:0 0 4px}
header p{margin:0;color:var(--dim);font-size:13px;max-width:96ch}
main{padding:18px 26px 60px;max-width:1500px}
.case{margin:0 0 34px;border-top:1px solid var(--line);padding-top:14px}
.case h2{font-size:14px;margin:0 0 2px;color:var(--brass);letter-spacing:.05em;font-weight:600}
.tag{color:var(--dim);font-weight:400;font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;margin-left:6px}
.why{margin:0 0 10px;color:#c9d3dd;font-size:13px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0 0 10px;max-width:1080px}
figure{margin:0}
figure img{display:block;width:100%;border:1px solid var(--line);background:#000}
figcaption{padding:6px 2px;font-size:12px;color:var(--dim)}
table{width:100%;border-collapse:collapse;font-size:13px;max-width:1080px}
td{padding:6px 10px;border-bottom:1px solid var(--line)}
td:first-child{width:300px;color:var(--dim)}
a{color:#a9c8e0}
.note{border-left:2px solid var(--brass);padding:8px 12px;background:#111a22;font-size:13px;color:#c9d3dd;margin:0 0 22px;max-width:96ch}
</style></head><body>
<header><h1>Reliability bench — cases with a known answer</h1>
<p>${esc(String(bench.suite.cases.length))} cases built from the same record (${esc(bench.record.revision.slice(0, 8))}). ${esc(bench.models.join(" and "))} answered the old instrument and the new one. Nothing here is a preference: each case has a truth by construction.</p></header>
<main>
<div class="note">A <b>control</b> puts the same screen on both sides — the same bytes twice, or the same screen at two widths — so the answer is a tie and any named winner is a false positive. A <b>defect</b> damages one side in one named way, so the answer is the approved capture, and an instrument that cannot see the damage is not measuring. The three measurements never see a model: <b>perceptual</b> compares each side with the approved capture (SSIM, difference hash, colour histogram); <b>regions</b> reads text contrast, the share of the working area that is a photograph, and how flat the frame is; <b>semantic</b> asks whether the approved painting is still there. Each is scored alone. On these ${esc(String(bench.suite.cases.length))} cases perceptual decided ${esc(String(Me.perceptual.decided))} and was right ${esc(String(Me.perceptual.correct))}, regions ${esc(String(Me.regions.decided))} and ${esc(String(Me.regions.correct))}, semantic ${esc(String(Me.semantic.decided))} and ${esc(String(Me.semantic.correct))}. Agreement between instruments is a diagnostic, never a confirmation. <a href="compare.html">Back to the directions</a> · <a href="index.html">the blinded studio</a>.</div>
${cases}
</main></body></html>`;
    fs.writeFileSync(path.join(out, "bench.html"), page);
  }

  const result = {
    schema: "republic.courts.gallery/1",
    at: new Date().toISOString(),
    record: path.relative(ROOT, recordPath).split(path.sep).join("/"),
    revision: record.target.revision,
    studio: built,
    studioSha: sha(fs.readFileSync(path.join(out, "index.html"))),
    compare: path.relative(ROOT, path.join(out, "compare.html")).split(path.sep).join("/"),
    compareSha: sha(fs.readFileSync(path.join(out, "compare.html"))),
    directions: record.variants.map(v => ({ variant: v, intent: INTENT[v] || null })),
    comfort: comfort ? { gate: comfort.gate, summary: comfort.summary } : null,
    scenarios: record.scenarios || null,
    critique: critique ? { models: critique.models, calls: critique.calls.length, summary: critique.summary } : null,
    bench: bench ? { schema: bench.schema, suite: bench.suite.name, cases: bench.suite.cases.length, families: bench.suite.families,
      permutations: bench.suite.permutations, models: bench.models,
      page: path.relative(ROOT, path.join(out, "bench.html")).split(path.sep).join("/"),
      pageSha: sha(fs.readFileSync(path.join(out, "bench.html"))),
      rules: bench.rules, measured: bench.scores.measured, modelScores: bench.scores.models,
      calibration: bench.calibration.all, cost: bench.cost, agreement: bench.agreement } : null,
    pairwise: pairwise ? { models: pairwise.models, calls: pairwise.calls.length, wins: pairwise.wins, results: pairwise.results.map(r => ({ pair: r.pair, model: r.model, verdict: r.verdict })) } : null,
    blinded: leaked.length === 0,
  };
  fs.writeFileSync(path.join(out, "gallery.json"), JSON.stringify(result, null, 1) + "\n");
  console.log(JSON.stringify(result, null, 1));
  // A page on disk is not a page the owner can reach. Name the command that serves it, so it can be reopened.
  console.error("\nopen it: node tools/qa/art-director/serve.js --dir=" + path.relative(ROOT, path.dirname(recordPath)).split(path.sep).join("/") + " --port=8642");
  console.error("then:   http://127.0.0.1:8642/gallery/index.html");
}

module.exports = { INTENT };
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; } }
