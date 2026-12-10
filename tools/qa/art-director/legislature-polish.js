"use strict";
// LEGISLATURE-M1-M2-POLISH — the before/after measurement.
//
//   node tools/qa/art-director/legislature-polish.js
//
// Two evidence files, one measurement path: `evidence-before.json` was produced by this same runner on the accepted
// candidates at 1ebde832 (`LEG_BASELINE=1`), `evidence.json` by the polish run. This tool does not take the producer's
// word for the improvement: it reads both files, recomputes every figure, and fails when a stated goal did not move.
// It also measures how much of each capture actually changed, so "polish" cannot mean a recolour.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { decode } = require("../visual/png.js");
const { diffShare } = require("./pack-rules");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/art-legislature");
// The evidence paths can be redirected so a test can feed this gate a deliberately worse "after" and prove it fails.
const EV = { before: process.env.LEG_EV_BEFORE || path.join(OUT, "evidence-before.json"), after: process.env.LEG_EV_AFTER || path.join(OUT, "evidence.json") };
const WRITE = process.env.LEG_POLISH_OUT || OUT;
const read = f => JSON.parse(fs.readFileSync(f, "utf8"));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const pct = (a, b) => b ? +(a / b * 100).toFixed(1) : 0;
const px = n => (n == null ? "—" : Math.round(n) + "px");

const before = read(EV.before), after = read(EV.after);
const F = (ev, k) => ev.measurements[k] && ev.measurements[k].firstScreen;
const rows = [];
const add = (row) => { rows.push(row); return row; };

// ---- the first screen, both candidates, both widths
for (const dir of ["M1", "M2"]) for (const w of [1440, 1920]) {
  const b = F(before, "rep-" + dir + "@" + w), a = F(after, "rep-" + dir + "@" + w);
  if (!b || !a) throw new Error("missing first-screen measurement for rep-" + dir + "@" + w);
  add({ id: "agenda-" + dir + "@" + w, candidate: dir, width: w, label: "Order of business starts at",
    before: b.sections.docket.top, after: a.sections.docket.top, unit: "px", better: "lower",
    pass: a.sections.docket.top < a.fold, why: "the member's own business is on the first screen (" + a.fold + "px)" });
  add({ id: "seating-" + dir + "@" + w, candidate: dir, width: w, label: "Seating plan ends at",
    before: b.sections.seating.bottom, after: a.sections.seating.bottom, unit: "px", better: "lower",
    pass: a.sections.seating.bottom <= a.fold + 2, why: "the whole room fits the first screen" });
  add({ id: "type-" + dir + "@" + w, candidate: dir, width: w, label: "Smallest type",
    before: b.minType, after: a.minType, unit: "px", better: "higher",
    pass: a.minType >= 9.5, why: "furniture is at least 9.5px" });
  add({ id: "contrast-" + dir + "@" + w, candidate: dir, width: w, label: "Text nodes below AA",
    before: before.measurements["rep-" + dir + "@" + w].a11y.lowContrastTotal,
    after: after.measurements["rep-" + dir + "@" + w].a11y.lowContrastTotal, unit: "", better: "lower",
    pass: after.measurements["rep-" + dir + "@" + w].a11y.lowContrastTotal === 0, why: "no text below AA" });
}

// ---- M2's document: the orders column has to be finished
for (const w of [1440, 1920]) {
  const b = F(before, "rep-M2@" + w).columns.orders, a = F(after, "rep-M2@" + w).columns.orders;
  add({ id: "orders-fill@" + w, candidate: "M2", width: w, label: "Orders column filled",
    before: pct(b.content, b.h), after: pct(a.content, a.h), unit: "%", better: "higher",
    pass: pct(a.content, a.h) >= 70, why: "the orders column is not half a sheet beside a full notices column" });
}

// ---- the public gallery is its own composition (M1) and captioned meetings outrank the masthead (both)
for (const w of [1440, 1920]) {
  add({ id: "gallery@" + w, candidate: "M1", width: w, label: "Public gallery is its own composition",
    before: F(before, "obs-M1@" + w).gallery, after: F(after, "obs-M1@" + w).gallery, unit: "", better: "true",
    pass: F(after, "obs-M1@" + w).gallery === true, why: "the visitors' gallery is not the member page minus controls" });
}
for (const dir of ["M1", "M2"]) {
  const bm = F(before, "meeting-" + dir + "@1440"), am = F(after, "meeting-" + dir + "@1440");
  const br = F(before, "rep-" + dir + "@1440"), ar = F(after, "rep-" + dir + "@1440");
  add({ id: "meeting-caption-" + dir, candidate: dir, width: 1440, label: "Live meeting is captioned",
    before: bm.meetingCaption || "(none)", after: am.meetingCaption || "(none)", unit: "", better: "true",
    pass: !!am.meetingCaption, why: "a meeting is labelled as a record, not dropped onto the page" });
  add({ id: "meeting-mast-" + dir, candidate: dir, width: 1440, label: "Masthead height in a meeting",
    before: pct(bm.sections.mast.h, br.sections.mast.h), after: pct(am.sections.mast.h, ar.sections.mast.h),
    unit: "% of resting", better: "lower", pass: pct(am.sections.mast.h, ar.sections.mast.h) <= 80,
    why: "the meeting title outranks the chamber masthead" });
}

// ---- preservation: the gates and the clicked controls still pass
for (const dir of ["M1", "M2"]) {
  const gates = (ev) => Object.values(ev.receipts[dir]).reduce((n, vp) => n + Object.values(vp).filter(g => g.status === "pass").length, 0);
  add({ id: "gates-" + dir, candidate: dir, width: 0, label: "PR #187 common gates passed",
    before: gates(before), after: gates(after), unit: "/24", better: "higher", pass: gates(after) === 24,
    why: "every gate passes at both desktop widths" });
}
const acted = (ev) => Object.values(ev.interactions).filter(r => r.pass).length;
add({ id: "interactions", candidate: "both", width: 0, label: "Clicked controls that act on the model",
  before: acted(before), after: acted(after), unit: "/18", better: "higher", pass: acted(after) === 18 && Object.keys(after.interactions).length === 18,
  why: "every control still acts on the real model" });

// ---- how much of the picture actually changed (a recolour is not a polish)
const changes = {};
for (const key of ["rep", "uss", "obs", "meeting", "chair", "sen", "ush"]) for (const w of [1440, 1920]) {
  const b = path.join(OUT, "before-" + key + "-M1-" + w + ".png"), a = path.join(OUT, key + "-M1-" + w + ".png");
  const b2 = path.join(OUT, "before-" + key + "-M2-" + w + ".png"), a2 = path.join(OUT, key + "-M2-" + w + ".png");
  for (const [dir, x, y] of [["M1", b, a], ["M2", b2, a2]]) {
    if (!fs.existsSync(x) || !fs.existsSync(y)) continue;
    changes[key + "-" + dir + "@" + w] = +(diffShare(decode(fs.readFileSync(x)), decode(fs.readFileSync(y))) * 100).toFixed(2);
  }
}
const repChange = [changes["rep-M1@1440"], changes["rep-M2@1440"], changes["rep-M1@1920"], changes["rep-M2@1920"]];
const changed = repChange.every(v => v != null && v >= 10 && v <= 100);

// ---- cost, reported not judged: a richer page is allowed to cost more, but the number must be visible
const cost = { before: before.benchmarks, after: after.benchmarks };

const failed = rows.filter(r => !r.pass);
const improved = rows.filter(r => r.better === "lower" ? r.after < r.before : r.better === "higher" ? r.after > r.before : r.after === true && r.before !== true);

const evidence = {
  schema: "republic.art.legislature-polish/1",
  at: new Date().toISOString(),
  screen: "Legislature",
  before: { head: before.source.head, role: before.role, directions: before.source.directions.gitBlob, styles: before.source.styles, at: before.at },
  after: { head: after.source.head, role: after.role, directions: after.source.directions.gitBlob, styles: after.source.styles, at: after.at },
  sameInstrument: before.schema === after.schema,
  rows, failed: failed.map(r => r.id), improved: improved.map(r => r.id),
  changedPercent: changes, changedMeaningfully: changed,
  cost,
  captures: {
    before: Object.fromEntries(Object.entries(before.shots).filter(([k]) => /^before-/.test(k)).map(([k, v]) => [k, { file: v.file, sha256: v.sha256 }])),
    after: Object.fromEntries(Object.entries(after.shots).map(([k, v]) => [k, { file: v.file, sha256: v.sha256 }])),
  },
};
fs.mkdirSync(WRITE, { recursive: true });
fs.writeFileSync(path.join(WRITE, "polish.json"), JSON.stringify(evidence, null, 1) + "\n");

const md = [];
md.push("# Legislature M1/M2 — before and after", "");
md.push("Measured by `tools/qa/art-director/legislature-polish.js` from two runs of `legislature-parity.js`:", "");
md.push("- **before** `" + before.source.head + "` — the accepted candidates (PR #189), `LEG_BASELINE=1`");
md.push("- **after** `" + after.source.head + "` — this branch");
md.push("- candidate source blobs: `" + before.source.directions.gitBlob.slice(0, 12) + "` → `" + after.source.directions.gitBlob.slice(0, 12) + "`");
md.push("", "| candidate | width | measurement | before | after | goal |", "|---|---|---|---|---|---|");
for (const r of rows) {
  const b = typeof r.before === "boolean" ? (r.before ? "yes" : "no") : r.before + r.unit;
  const a = typeof r.after === "boolean" ? (r.after ? "yes" : "no") : r.after + r.unit;
  md.push("| " + r.candidate + " | " + (r.width || "both") + " | " + r.label + " | " + b + " | " + a + " | " + (r.pass ? "met" : "**not met**") + " |");
}
md.push("", "## What changed in the picture", "");
md.push("Share of each capture that differs between the accepted design and this one (same fixture, same state):", "");
md.push("| capture | changed |", "|---|---|");
for (const [k, v] of Object.entries(changes)) md.push("| " + k + " | " + v + "% |");
md.push("", "## Cost", "", "Median render + mount, same state: production " + cost.before.production + " ms → " + cost.after.production + " ms; M1 " + cost.before.M1 + " → " + cost.after.M1 + " ms; M2 " + cost.before.M2 + " → " + cost.after.M2 + " ms. The compositions now draw a chamber-business table with the whip's projection, so they cost more than the accepted versions; they remain a QA prototype, not the shipped renderer.", "");
md.push("## Result", "", failed.length ? "**Not met:** " + failed.map(r => r.id).join(", ") : "Every stated goal is met on the measured evidence; " + improved.length + " of " + rows.length + " rows moved in the intended direction.", "");
fs.writeFileSync(path.join(WRITE, "polish.md"), md.join("\n"));

console.log(JSON.stringify({ rows: rows.length, failed: failed.map(r => r.id), improved: improved.length, changed, cost }, null, 1));
if (failed.length || !changed) process.exitCode = 1;
