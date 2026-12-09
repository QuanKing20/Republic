"use strict";
// How a vision model may take part, and how its answers are held to account. Pure functions, no model call, no network.
//
// Architecture (owner decision, Dec 7):
//  1. Deterministic measurements (core.js) produce actionable defects on their own. Nothing here is needed to report, localise or fix them.
//  2. A vision model is asked only TARGETED questions about supplied candidates, each with a crop and exact evidence identifiers, and must classify EVERY candidate as
//     confirmed | contradicted | uncertain. A candidate left out is an error, not a pass.
//  3. Open-ended model criticism is used for subjective matters only (design consistency, art direction, information architecture) and is recorded as opinion.
//  4. An empty, truncated, malformed or partial answer is the status "no-decision". It is never evidence that a screen is acceptable, and a model can never approve.
const PACK = "republic.visual.inspection-pack/1", ANSWER = "republic.visual.inspection-answer/1";
const VERDICTS = ["confirmed", "contradicted", "uncertain"];
const QUESTIONS = {
  "occlusion.hit-test": c => `Is the control "${c.text}" in the crop partly or fully covered by another element (a bar, panel or overlay)?`,
  "occlusion.label": c => `Are some of the words on the control "${c.text}" in the crop hidden behind another element (a badge, bar or panel)?`,
  "occlusion.edge-strip": c => `Is one edge of the control "${c.text}" in the crop hidden behind another element, so that part of the button cannot be seen or pressed?`,
  "occlusion.cut-off": c => `Is the control "${c.text}" cut off by the window edge or by a container so that part of it cannot be seen?`,
  "occlusion.click": c => `Is the control "${c.text}" covered where a person would click it?`,
  "contrast.text": c => `Is the text "${c.text}" hard to read against its background in the crop?`,
  "contrast.comfort": c => `Is the text "${c.text}" tiring to read against its background in the crop?`,
  "clip.text": c => `Is the text "${c.text}" cut off (letters or lines missing) in the crop?`,
  "clip.truncated": c => `Is the text "${c.text}" shortened so that its meaning is lost?`,
  "focus.indicator": c => `Does the control "${c.text}" show a clearly visible keyboard-focus indicator in the focused crop?`,
  "focus.obscured": c => `Is the focused control "${c.text}" hidden or covered?`,
  "state.indistinct": c => `Does the selected "${c.text}" look different from the unselected controls beside it?`,
  "heading.duplicate": c => `Is the title "${c.text}" repeated in the crop without adding information?`,
  "section.empty": c => `Is there a heading "${c.text}" with nothing under it in the crop?`,
};
const SUBJECTIVE = ["Does the screen follow one consistent visual language (colour roles, spacing, type scale)?", "Is it clear what the single most important next action is?", "Is the information grouped where a player would look for it?", "Does the artwork match the rest of the game in style and quality?"];
const sha = require("node:crypto");
const evId = (f, kind) => "ev:" + sha.createHash("sha1").update(f.id + "|" + kind).digest("hex").slice(0, 8);

/** Candidate pack for a model: one inspection per deterministic finding or review item. The model is told nothing it could use to skip a candidate. */
function buildPack(doc, opts = {}) {
  // advisory (low) findings are not put to a model by default: the pack is the part of the evidence a model can usefully look at (medium and above, plus every review item)
  const floor = ["blocker", "high", "medium", "low", "review"].indexOf(opts.minSeverity || "medium"), SEV = ["blocker", "high", "medium", "low", "review"];
  const list = [...(doc.findings || []), ...(doc.review || [])].filter(f => (!opts.checks || opts.checks.includes(f.check)) && (f.severity === "review" || SEV.indexOf(f.severity) <= floor));
  const candidates = list.map(f => ({
    id: f.id, check: f.check, selector: f.selector, text: f.text, scenario: f.scenario, state: f.state && f.state.label,
    question: (QUESTIONS[f.check] || (c => `Is the problem "${f.message}" visible in the crop?`))(f), allowed: VERDICTS,
    evidence: [{ id: evId(f, "crop"), kind: "crop", crop: f.evidence && f.evidence.crop, file: f.evidence && f.evidence.cropFile || null }, { id: evId(f, "measurement"), kind: "measurement", metric: f.measurement && f.measurement.metric, value: f.measurement && f.measurement.value, threshold: f.threshold }],
  }));
  return { schema: PACK, revision: doc.revision, count: candidates.length, instructions: "Classify EVERY candidate exactly once as confirmed, contradicted or uncertain, and cite at least one of its evidence ids. Answer for each id; omitting one is an error. 'confirmed' means the defect is visible in the crop. 'contradicted' means you looked and it is not there. If you cannot tell, answer uncertain.", candidates, subjective: opts.subjective === false ? [] : SUBJECTIVE.map((q, i) => ({ id: "subj:" + (i + 1), question: q })) };
}

/** Validate a model's answer against the pack. Returns {status, ok, problems, decisions, omitted, unknown, opinions}. status is "complete" only when every candidate is classified once with valid evidence. */
function validateAnswer(pack, raw) {
  const res = { status: "no-decision", ok: false, problems: [], decisions: {}, omitted: [], unknown: [], opinions: [] };
  let a = raw; if (typeof raw === "string") { try { a = JSON.parse(raw); } catch (e) { res.problems.push("answer is not valid JSON (truncated or free text)"); res.omitted = pack.candidates.map(c => c.id); return res; } }
  if (!a || typeof a !== "object") { res.problems.push("answer is empty"); res.omitted = pack.candidates.map(c => c.id); return res; }
  if (a.schema !== ANSWER) res.problems.push("wrong or missing schema");
  if (a.pack && a.pack !== pack.revision) res.problems.push("answer is for a different revision");
  const cl = Array.isArray(a.classifications) ? a.classifications : []; if (!cl.length) res.problems.push("no classifications (an empty answer is not a pass)");
  const byId = new Map(pack.candidates.map(c => [c.id, c])), seen = new Set();
  for (const c of cl) {
    const cand = c && byId.get(c.id);
    if (!cand) { res.unknown.push(c && c.id); res.problems.push(`unknown candidate id ${c && c.id}`); continue; }
    if (seen.has(c.id)) { res.problems.push(`${c.id} classified more than once`); continue; } seen.add(c.id);
    if (!VERDICTS.includes(c.verdict)) { res.problems.push(`${c.id}: verdict must be one of ${VERDICTS.join(", ")}`); continue; }
    const ids = new Set(cand.evidence.map(e => e.id)), cited = Array.isArray(c.evidence) ? c.evidence : [];
    if (!cited.length) { res.problems.push(`${c.id}: cites no evidence id`); continue; }
    const badEv = cited.filter(e => !ids.has(e)); if (badEv.length) { res.problems.push(`${c.id}: cites evidence that was not supplied (${badEv.join(", ")})`); continue; }
    res.decisions[c.id] = { verdict: c.verdict, evidence: cited, note: String(c.note || "").slice(0, 200) };
  }
  res.omitted = pack.candidates.filter(c => !res.decisions[c.id]).map(c => c.id);
  if (res.omitted.length) res.problems.push(`${res.omitted.length} supplied candidate(s) were not classified: ${res.omitted.slice(0, 5).join(", ")}${res.omitted.length > 5 ? "…" : ""}`);
  for (const o of Array.isArray(a.opinions) ? a.opinions : []) if (o && /^subj:\d+$/.test(o.id) && typeof o.text === "string") res.opinions.push({ id: o.id, text: o.text.slice(0, 400) });
  res.ok = !res.problems.length && !!cl.length; res.status = res.ok ? "complete" : (Object.keys(res.decisions).length ? "partial" : "no-decision");
  return res;
}

/** Combine deterministic findings with a validated answer. A model cannot dismiss a measured defect and cannot accept a screen; it can corroborate or flag a disagreement for a person. */
function reconcile(doc, v) {
  const out = []; let dismissed = 0;
  for (const f of doc.findings) {
    const d = v.decisions[f.id]; let model = "none"; if (v.status !== "no-decision") model = d ? d.verdict : "omitted";
    const disagreement = model === "contradicted";
    out.push({ id: f.id, severity: f.severity, deterministic: "defect", model, needsHuman: disagreement || model === "omitted" || model === "uncertain", open: true }); if (disagreement) dismissed++;
  }
  const reviewResolved = [];
  for (const f of doc.review || []) { const d = v.decisions[f.id]; reviewResolved.push({ id: f.id, model: d ? d.verdict : v.status === "no-decision" ? "none" : "omitted", resolvedBy: null, open: true }); }
  return { entries: out, review: reviewResolved, disagreements: dismissed, modelStatus: v.status, accepted: false, note: "A model answer never closes a finding or accepts a screen; only a passing re-measurement closes a defect, and only a person closes a review item." };
}

/** The acceptance state of a document. Pass needs: no open defect at medium or above, every review item resolved by a person, and the measurement itself complete. */
function acceptance(doc, humanResolved = []) {
  const open = doc.findings.filter(f => ["blocker", "high", "medium"].includes(f.severity)), unresolved = (doc.review || []).filter(f => !humanResolved.includes(f.id));
  const complete = doc.coverage ? doc.coverage.complete !== false : true;
  return { pass: !open.length && !unresolved.length && complete, openDefects: open.length, unresolvedReview: unresolved.length, coverageComplete: complete };
}

// ---------------------------------------------------------------------------------------------- scoring against independent labels
const iou = (a, b) => { const x0 = Math.max(a.x, b.x), y0 = Math.max(a.y, b.y), x1 = Math.min(a.x + a.w, b.x + b.w), y1 = Math.min(a.y + a.h, b.y + b.h), i = Math.max(0, x1 - x0) * Math.max(0, y1 - y0), u = a.w * a.h + b.w * b.h - i; return u ? i / u : 0; };
const centreIn = (p, r) => p.x + p.w / 2 >= r.x && p.x + p.w / 2 <= r.x + r.w && p.y + p.h / 2 >= r.y && p.y + p.h / 2 <= r.y + r.h;
/**
 * labels: [{id, fixture, check, region:{x,y,w,h}}] defects present, written independently of the detector (from how the fixture was built).
 * predictions: [{fixture, check, rect}] what a detector (deterministic or model) reported. A prediction is correct when it names a labelled check in the same fixture and
 * is localised on the labelled region (its centre lies inside the label, or IoU >= 0.3). Everything unmatched is a false positive, including anything reported on a clean fixture.
 * `ignore` lists checks that are advisory and not scored (e.g. "contrast.comfort").
 */
// Localisation is reported twice on purpose: `located` is the historical hit test (centre inside the label), which a
// detector can satisfy with a much too large box, and `strict` counts matches whose IoU reaches `strictIoU` (0.5). A
// coarse element- or line-box report scores located but not strict; `matched[]` carries both rects so the two questions
// ("found?" and "pointed at the right place?") are never conflated.
function score(labels, predictions, { ignore = [], cleanFixtures = [], strictIoU = 0.5 } = {}) {
  const preds = predictions.filter(p => !ignore.includes(p.check)), used = new Set(), matches = [], missed = [];
  for (const l of labels) {
    const i = preds.findIndex((p, k) => !used.has(k) && p.fixture === l.fixture && p.check === l.check && p.rect && (centreIn(p.rect, l.region) || iou(p.rect, l.region) >= 0.3));
    if (i >= 0) { used.add(i); const p = preds[i]; matches.push({ label: l.id, check: l.check, fixture: l.fixture, iou: +iou(p.rect, l.region).toFixed(2), centreHit: centreIn(p.rect, l.region), rect: p.rect, region: l.region, selector: p.selector || null }); } else missed.push(l.id);
  }
  // consequences the label itself names (a covered button also fails a click and a focus check) corroborate the defect; they are neither extra hits nor false alarms
  const corroborate = (p, k) => !used.has(k) && labels.some(l => p.fixture === l.fixture && (l.also || []).includes(p.check) && p.rect && (centreIn(p.rect, l.region) || iou(p.rect, l.region) >= 0.3));
  const corroborating = preds.filter(corroborate);
  const falsePos = preds.filter((p, k) => !used.has(k) && !corroborate(p, k)), cleanFalse = falsePos.filter(p => cleanFixtures.includes(p.fixture));
  const counted = preds.length - corroborating.length, tp = matches.length, precision = counted ? tp / counted : 1, recall = labels.length ? tp / labels.length : 1;
  return { labels: labels.length, predictions: counted, corroborating: corroborating.length, truePositives: tp, falsePositives: falsePos.length, falseNegatives: missed.length, precision: +precision.toFixed(3), recall: +recall.toFixed(3), localisation: { located: matches.filter(m => m.centreHit).length, of: tp, strict: matches.filter(m => m.iou >= strictIoU).length, strictIoU, meanIoU: tp ? +(matches.reduce((a, m) => a + m.iou, 0) / tp).toFixed(3) : null, matched: matches }, falsePositiveOnClean: cleanFalse.length, missed, falsePositiveList: falsePos.map(p => `${p.fixture}:${p.check}:${p.selector || ""}`).slice(0, 20) };
}
module.exports = { PACK, ANSWER, VERDICTS, QUESTIONS, SUBJECTIVE, buildPack, validateAnswer, reconcile, acceptance, score, iou, evId };
