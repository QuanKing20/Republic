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

  // ---- 1. the blinded studio: shipped against each direction, on the standard fixture at the review width
  const comparisons = [];
  const screens = [...new Set(std.map(r => r.screen))];
  for (const screen of screens) {
    const b = base(screen);
    if (!b) throw new Error("no shipped capture for " + screen);
    for (const r of std.filter(r => r.screen === screen && r.width === 1440 && r.variant !== "shipped"))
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
    const B = bench.metrics.before, A = bench.metrics.after;
    const row = (label, x, y, note) => `<tr><td>${esc(label)}</td><td>${esc(x)}</td><td>${esc(y)}</td><td>${esc(note || "")}</td></tr>`;
    return [
      row("presentation", "one order, whole capture", `${bench.suite.permutations} shuffled permutations, two regions`, "the first read showed A then B, once"),
      row("calls / answered", `${num(B.answered)} of ${num(B.calls)}`, `${num(A.answered)} of ${num(A.calls)}`, A.calls ? "mean " + A.meanMs + " ms per call" : ""),
      row("which slot won, first / second", `${num(B.secondSide.first)} / ${num(B.secondSide.second)} of ${num(B.secondSide.named)} named`, `${num(A.secondSide.first)} / ${num(A.secondSide.second)} of ${num(A.secondSide.named)} named`, "before, every named answer was the first image; after, the two slots are close to even"),
      row("named a winner on identical images", `${num(B.outcomes.controls.falseWinner)} of ${num(B.outcomes.controls.n)}`, `${num(A.outcomes.controls.falseWinner)} of ${num(A.outcomes.controls.n)}`, "the truth is a tie; the other controls abstained"),
      row("saw the damage", `${num(B.outcomes.degrade.correct)} of ${num(B.outcomes.degrade.n)} (${pct(B.outcomes.degrade.accuracyOnDecided)})`, `${num(A.outcomes.degrade.correct)} of ${num(A.outcomes.degrade.n)} (${pct(A.outcomes.degrade.accuracyOnDecided)})`, `${num(A.outcomes.degrade.abstained)} abstained after the change, ${num(B.outcomes.degrade.abstained)} before`),
      row("confidence calibration (ECE)", num(B.calibration.ece), num(A.calibration.ece), `Brier ${num(B.calibration.brier)} before, ${num(A.calibration.brier)} after; lower is better`),
      row("five-point scale separated the damage", `${num(B.absolute.sensitivity.seen)} of ${num(B.absolute.sensitivity.cases)}`, `${num(A.absolute.sensitivity.seen)} of ${num(A.absolute.sensitivity.cases)}`, `mean gap ${num(B.absolute.sensitivity.meanGap)} before, ${num(A.absolute.sensitivity.meanGap)} after`),
      row("agree with the fixed measurements", "—", `κ ${num(bench.metrics.agreement.deterministic.kappa)} on ${num(bench.metrics.agreement.deterministic.n)} cases`, "a third instrument that never sees a model"),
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
figure{margin:0}
figure img{display:block;width:100%;border:1px solid var(--line);background:#fff}
figcaption{padding:6px 2px;font-size:12px;color:var(--dim)}
.note{border-left:2px solid var(--brass);padding:8px 12px;background:#111a22;font-size:13px;color:#c9d3dd;margin:18px 0}
a{color:#a9c8e0}
@media(max-width:1400px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:900px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style></head><body>
<header><h1>Courts and Justice — ${record.variants.length - 1} directions, one game state</h1>
<p>${esc(record.engine)} at ${record.widths.join(", ")} px wide. Each column is the same career, the same quarter and the same revision (${esc(record.target.revision.slice(0, 8))}), captured from the shipped game with one CSS overlay applied. Nothing under <code>src/</code> differs between the columns. This page names the directions; the blinded studio (<a href="index.html">index.html</a>) does not, and is the page to answer.</p></header>
<main>
<div class="note">Open <a href="index.html">the comparison studio</a> to choose. It shows two captures at a time without saying which is the shipped build, and exports one file of your verdicts. Stress fixtures — crowded dockets, long names, vacancies, a large bench, a divided court — are at the foot of this page.</div>
${rows.length ? `<table><thead><tr><th>measure</th>${record.variants.map(v => `<th>${esc(v)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td>${record.variants.map(v => `<td>${esc(r.get(v))}</td>`).join("")}</tr>`).join("")}</tbody></table>` : ""}
${critique ? `<h2 style="font-size:15px;color:var(--brass);letter-spacing:.06em;text-transform:uppercase">Local vision models — median score per criterion (identity / hierarchy / immersion / artwork / usability)</h2>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:0 0 8px">${esc(critique.models.join(" and "))}, one capture at a time, five-point scales, two named faults each. Descriptive, not a preference: the models have no stake in this game. ${esc(String(record.variants.length))} screens — the shipped one and ${esc(String(record.variants.length - 1))} directions — ${critique.calls.length} calls, ${critique.calls.filter(c => c.answer.ok).length} answered.</p>
<table><thead><tr><th>direction</th><th>median score</th><th>answered</th><th>most named faults</th></tr></thead><tbody>${critiqueRows}</tbody></table>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:-10px 0 22px">Read this table with its abstentions: the models were asked to score a dense 1440 screen on five scales, and one of them answered 5/5/5/5/5 "no faults" for three different screens. It is a weak instrument at this size, and the numbers below it are the one the models can actually answer.</p>` : ""}
${pairwise ? `<h2 style="font-size:15px;color:var(--brass);letter-spacing:.06em;text-transform:uppercase">Local vision models — which of two screens is better, asked twice</h2>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:0 0 8px">Each pair is shown in both orders, with the images swapped. A pair has a verdict only when the same screen wins both times; a reversal, a tie or an abstention is recorded as no verdict. ${pairwise.calls.filter(c => c.answer.ok).length} of ${pairwise.calls.length} calls answered.</p>
<table><thead><tr><th>pair</th><th>model</th><th>verdict</th><th>first order / second order</th></tr></thead><tbody>${pairwiseRows}</tbody></table>` : ""}
${bench ? `<h2 style="font-size:15px;color:var(--brass);letter-spacing:.06em;text-transform:uppercase">Reliability of the local visual read — before and after the change</h2>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:0 0 8px">${esc(String(bench.suite.cases.length))} cases whose answer is known by construction: identical pictures on both sides (the truth is a tie), and one side damaged in a named way (the truth is the undamaged side). ${esc(bench.models.join(" and "))} answered both instruments. Lower is better for a position rate, a calibration error and a false winner.</p>
<table><thead><tr><th>measure</th><th>before</th><th>after</th><th>what it means</th></tr></thead><tbody>${benchRows}</tbody></table>
<p style="color:var(--dim);font-size:13px;max-width:92ch;margin:-10px 0 22px">The change is a change of instrument, not of the screens: the same captures, the same two models, the same prompt shape. <a href="bench.html">The bench</a> shows every case with both images and each instrument's answer. ${bench.owner.available ? "" : "Owner comparisons: " + esc(String(bench.owner.comparisons)) + " recorded, so no owner-based accuracy is claimed."}</p>` : ""}
${screens.map(s2 => `<section class="screen"><h2>${esc(s2)}</h2><div class="grid">${record.variants.map(v => cell(v, s2)).join("")}</div><p style="font-size:13px;color:#8d99a6;margin:8px 0 0">${esc(record.variants.map(v => v + ": " + (INTENT[v] || "")).join("  ·  "))}</p></section>`).join("")}
${stress.length ? `<section class="screen"><h2>Stress fixtures — courts-federal at 1440</h2>${stress.map(sc => `<p style="font-size:13px;color:#c9d3dd;margin:16px 0 6px"><b>${esc(sc)}</b> — ${esc(SCENARIO_NOTE[sc] || "")}</p><div class="grid">${record.variants.map(v => { const r = record.runs.find(x => x.variant === v && x.screen === "courts-federal" && x.scenario === sc && x.width === 1440); return r ? shot(v, r) : ""; }).join("")}</div>`).join("")}</section>` : ""}
</main></body></html>`;
  fs.writeFileSync(path.join(out, "compare.html"), html);

  // ---- 3. the bench, page by page: what each case asked, and what each instrument answered
  if (bench) {
    const rel = f => "../" + path.relative(path.dirname(recordPath), path.join(ROOT, f)).split(path.sep).join("/");
    const beforeOf = id => (bench.decisions.before.find(d => d.case === id) || {}).verdict || "no verdict";
    const afterOf = id => (bench.decisions.after.find(d => d.case === id) || {}).verdict || "no verdict";
    const sideName = v => (v === "a" ? "A" : v === "b" ? "B" : v);
    const cases = bench.suite.cases.map(c => {
      const truth = c.kind === "control" ? "tie (the two sides are the same picture)" : "A (the undamaged side)";
      return `<section class="case">
<h2>${esc(c.id)} <span class="tag">${esc(c.kind)}</span></h2>
<p class="why">${esc(c.note)}</p>
<div class="pair">
<figure><a href="${esc(rel(c.sides.a.file))}"><img loading="lazy" src="${esc(rel(c.sides.a.file))}" alt="A"></a><figcaption>A — ${esc(c.kind === "degrade" ? "the clean capture" : "the capture")}</figcaption></figure>
<figure><a href="${esc(rel(c.sides.b.file))}"><img loading="lazy" src="${esc(rel(c.sides.b.file))}" alt="B"></a><figcaption>B — ${esc(c.kind === "degrade" ? "the same capture, damaged: " + c.op : "the same capture")}</figcaption></figure>
</div>
<table><tbody>
<tr><td>truth</td><td>${esc(truth)}</td></tr>
<tr><td>fixed measurements</td><td>${esc(sideName(c.health.verdict))}${c.health.verdict ? "" : " (no difference large enough to call)"}</td></tr>
<tr><td>whole capture, one order</td><td>${esc(sideName(beforeOf(c.id)))}</td></tr>
<tr><td>crop, two regions, three permutations</td><td>${esc(sideName(afterOf(c.id)))}</td></tr>
</tbody></table>
</section>`;
    }).join("\n");
    const int = bench.metrics.agreement.deterministic;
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
<div class="note">A <b>control</b> puts the same picture on both sides, so the answer is a tie and any named winner is the order talking. A <b>degradation</b> damages one side in one named way — geometry, contrast, colour, focus — so the answer is the undamaged side, and an instrument that cannot see the damage is not measuring. The fixed measurements are a third instrument that never sees a model; it agrees with the new read on ${esc(String(int.agree))} of ${esc(String(int.n))} cases it decided (κ ${esc(String(int.kappa))}). <a href="compare.html">Back to the directions</a> · <a href="index.html">the blinded studio</a>.</div>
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
    scenarios: record.scenarios || null,
    critique: critique ? { models: critique.models, calls: critique.calls.length, summary: critique.summary } : null,
    bench: bench ? { schema: bench.schema, suite: bench.suite.name, cases: bench.suite.cases.length, permutations: bench.suite.permutations,
      page: path.relative(ROOT, path.join(out, "bench.html")).split(path.sep).join("/"),
      pageSha: sha(fs.readFileSync(path.join(out, "bench.html"))),
      before: { calls: bench.metrics.before.calls, answered: bench.metrics.before.answered, secondSide: bench.metrics.before.secondSide,
        outcomes: bench.metrics.before.outcomes, calibration: bench.metrics.before.calibration },
      after: { calls: bench.metrics.after.calls, answered: bench.metrics.after.answered, secondSide: bench.metrics.after.secondSide,
        outcomes: bench.metrics.after.outcomes, calibration: bench.metrics.after.calibration },
      agreement: bench.metrics.agreement.deterministic, owner: bench.owner } : null,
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
