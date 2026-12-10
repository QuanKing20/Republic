"use strict";
// Family-aware artistic review. Functional gates stay universal and blocking. Institutional fit is a separate,
// evidence-limited review: a screen must carry its own institution's signals, not merely avoid looking broken. This
// module never uses L as a universal target and never turns a similarity score into a quality verdict.
const { evaluate } = require("./rubric");

const PILOT = Object.freeze(["Executive", "Legislature", "Courts", "News"]);
const L_REFERENCE = "19174101fe83857dac30255a86d7ffe95a994fb4";

const FAMILIES = Object.freeze({
  Executive: Object.freeze({
    tab: "Executive", label: "Executive", institution: "the executive branch",
    brief: "authority, accountability and a decision desk",
    signature: "cabinet, executive branch, state administration, orders in force",
    composition: "a named executive and their cabinet or orders",
    avoid: "a court docket, a roll-call desk or a newspaper edition",
  }),
  Legislature: Object.freeze({
    tab: "Legislature", label: "Legislature", institution: "the legislature",
    brief: "deliberation, representation and recorded votes",
    signature: "roll call, assembly floor, caucus, leadership, state house",
    composition: "a chamber, a vote record or a bill agenda",
    avoid: "a cabinet desk, a judicial docket or a newspaper edition",
  }),
  Courts: Object.freeze({
    tab: "Courts", label: "Courts", institution: "the courts",
    brief: "case reasoning, precedent and a restrained judicial record",
    signature: "docket, precedent, judicial, justices, bench",
    composition: "a bench, a docket or a written ruling",
    avoid: "a cabinet desk, a roll-call desk or a newspaper edition",
  }),
  News: Object.freeze({
    tab: "News", label: "Press", institution: "the press",
    brief: "public events, editorial judgment and a readable edition",
    signature: "edition, masthead, headline, press, poll watch, lede",
    composition: "a lead story, article columns or a poll report",
    avoid: "a cabinet desk, a judicial docket or a roll-call desk",
  }),
});

const find = (id, criterion, status, value, threshold, reason, action, confidence) => ({
  id, criterion, status, value: value == null ? null : value, threshold,
  reason, action: action || null, confidence: confidence == null ? 0.8 : confidence,
});
const hasSignals = e => e && e.signals && typeof e.signals === "object";
const signal = (e, id) => hasSignals(e) && Number.isFinite(e.signals[id]) ? e.signals[id] : null;
// Similarity fields (DINO or any model) are deliberately not read here. A family decision is made from the
// workspace's own record, never from how close it looks to another screen.
const structural = (e, id) => e && e.structural && e.structural[id] === true;
const num = v => typeof v === "number" && Number.isFinite(v);
const idOf = tab => PILOT.includes(tab) ? tab : null;

function ownStructure(e, id) {
  if (id === "Executive") return structural(e, "cabinet") || (num(e.actions && e.actions.length) && e.actions.length > 0);
  if (id === "Legislature") return structural(e, "rollcall") || (num(e.tableRows) && e.tableRows >= 4);
  if (id === "Courts") return structural(e, "docket") || structural(e, "bench");
  // A newspaper owns its structure only when the edition itself is present, or when a real multi-article edition
  // carries narrative. Long prose inside an injected foreign layout is not a newspaper (the L-lookalike false pass).
  if (id === "News") return structural(e, "edition") || (num(e.articleCount) && e.articleCount >= 6 && e.narrative === true);
  return false;
}

function strongForeign(e, id) {
  if (!hasSignals(e)) return null;
  let max = 0, source = null;
  for (const other of PILOT) {
    if (other === id) continue;
    const n = signal(e, other);
    if (n != null && n > max) { max = n; source = other; }
  }
  return { count: max, source };
}

function familyFindings(e, id) {
  const profile = FAMILIES[id];
  const own = signal(e, id);
  const foreign = strongForeign(e, id);
  const ownStruct = ownStructure(e, id);
  const out = [];

  if (own == null || !hasSignals(e)) {
    out.push(find("institutional-fit", "institutional", "abstain", null, "own-institution signals",
      "No family signal inventory was captured; fit cannot be judged.", "Capture the visible headings, labels and structural components for this workspace.", 0.25));
  } else if (own >= 2 || (own >= 1 && ownStruct)) {
    out.push(find("institutional-fit", "institutional", "pass", own, ">= 2 own signals or 1 own signal plus own structure",
      "The workspace carries its own institution's record (" + own + " own signal(s)" + (ownStruct ? " and " + profile.composition : "") + ").", null, 0.85));
  } else if (foreign && foreign.count >= 1 && own === 0) {
    out.push(find("institutional-fit", "institutional", "fail", own, "at least one own-institution signal",
      "No " + profile.institution + " signal is present, while the screen reads as " + foreign.source + " (" + foreign.count + " signal(s)).",
      "Use the " + profile.institution + " record: " + profile.composition + ". Do not copy another institution's desk or paper.", 0.85));
  } else {
    out.push(find("institutional-fit", "institutional", "abstain", own, ">= 2 own signals or 1 with structure",
      "Only " + own + " weak own signal(s) were found; the evidence does not separate a restrained design from a foreign layout.",
      "Add one unmistakable " + profile.institution + " record, then review the composition again.", 0.45));
  }

  if (foreign && foreign.count > 0 && own <= 1 && !ownStruct) {
    out.push(find("inappropriate-reuse", "institutional", "fail", foreign.count, "foreign signature not dominant",
      "The screen carries " + foreign.count + " " + foreign.source + " signal(s) but no working " + profile.institution + " structure; this reads as an institutional layout used in the wrong place.",
      "Build the " + profile.institution + " record from its own materials. Shared shell chrome is allowed; another institution's desk is not.", 0.9));
  } else if (foreign && foreign.count >= 3 && own >= 1 && foreign.count > own) {
    out.push(find("inappropriate-reuse", "institutional", "fail", foreign.count, "foreign signature not dominant",
      foreign.source + " signals (" + foreign.count + ") outnumber the " + profile.institution + " signals (" + own + ").",
      "Reduce the imported " + foreign.source + " vocabulary and make the " + profile.institution + " record lead.", 0.8));
  } else if (hasSignals(e) && own != null) {
    out.push(find("inappropriate-reuse", "institutional", "pass", foreign ? foreign.count : 0, "no dominant foreign signature",
      ownStruct || own >= 2 ? "The " + profile.institution + " structure leads; shared shell chrome is not counted as reuse." : "No dominant foreign signature was measured.", null, 0.65));
  } else out.push(find("inappropriate-reuse", "institutional", "abstain", null, "foreign signature",
    "No family signature inventory was captured.", null, 0.25));

  if (num(e.genericScore)) {
    const ok = e.genericScore < 0.7;
    out.push(find("generic-dashboard", "identity", ok ? "pass" : "fail", Math.round(e.genericScore * 100) / 100, "< 0.70 generic-dashboard score",
      ok ? "The screen has an institutional structure, not an equal-card dashboard." : "The screen reads as a generic dashboard: equal cards, little narrative and no " + profile.institution + " record.",
      ok ? null : "Replace the equal card row with the " + profile.composition + ". Keep one lead record, not nine interchangeable tiles.", 0.85));
  } else out.push(find("generic-dashboard", "identity", "abstain", null, "< 0.70", "No structural fingerprint.", null, 0.25));

  if (num(e.maxRepeat)) {
    const ok = e.maxRepeat <= 3;
    out.push(find("repetition", "composition", ok ? "pass" : "fail", e.maxRepeat, "<= 3 identical blocks",
      ok ? "No block repeats more than three times." : "A block repeats " + e.maxRepeat + " times; the page reads as filler.",
      ok ? null : "Remove the duplicate or give each instance a different role and content.", 0.8));
  } else out.push(find("repetition", "composition", "abstain", null, "<= 3", "No block signatures.", null, 0.25));

  if (!hasSignals(e) || own == null) {
    out.push(find("institutional-composition", "composition", "abstain", null, profile.composition,
      "No structural inventory was captured, so the composition cannot be judged.", null, 0.25));
  } else if (!ownStruct && own === 0) {
    out.push(find("institutional-composition", "composition", "fail", null, profile.composition,
      "The page has no " + profile.composition + " that belongs to " + profile.institution + ".",
      "Make the " + profile.institution + " record the first readable object; do not use a shared dashboard card row.", 0.8));
  } else {
    out.push(find("institutional-composition", "composition", "pass", ownStruct ? 1 : 0, profile.composition,
      "The page carries " + profile.composition + ".", null, 0.75));
  }

  const craftFails = [];
  if (e.surface && e.surface.lumGap > 0.45 && e.surface.share > 0.35 && !e.surface.framed) craftFails.push("surface");
  if (num(e.columnGap) && e.columnGap > 0.3) craftFails.push("balance");
  if (Array.isArray(e.duplicateArt) && e.duplicateArt.length) craftFails.push("duplicate-art");
  if (craftFails.length) {
    out.push(find("institutional-coherence", "composition", "fail", craftFails.length, "surface, balance and subject continuity",
      "The page mixes materials, leaves a dead column or repeats a subject: " + craftFails.join(", ") + ".",
      "Bring the materials and columns into one record; show each subject once.", 0.75));
  } else if (e.surface || num(e.columnGap) || Array.isArray(e.duplicateArt)) {
    out.push(find("institutional-coherence", "composition", "pass", 0, "surface, balance and subject continuity",
      "Measured material, column and subject evidence is continuous.", null, 0.7));
  } else out.push(find("institutional-coherence", "composition", "abstain", null, "surface, balance and subject continuity",
    "No surface, balance or duplicate-subject evidence.", null, 0.25));

  return out;
}

function evaluateInstitution(e) {
  const tab = idOf(e && e.tab);
  if (!tab) return { schema: "republic.art.critic.institutional/1", tab: e && e.tab || null, decision: "abstain",
    reason: "Unknown or missing workspace; no family rubric applies.", family: null, universal: null, institutional: null, findings: [] };
  const universal = evaluate({ ...e, screen: tab });
  const family = FAMILIES[tab];
  const findings = familyFindings(e, tab);
  const fails = findings.filter(f => f.status === "fail");
  const measured = findings.filter(f => f.status !== "abstain");
  const familyStatus = fails.length ? "fail" : measured.length < 3 ? "unmeasured" : "pass";
  const functional = universal.functionalEligibility;
  // Confirmed family defects reject even when a universal channel is missing (the frozen rubric does the same for
  // confirmed artistic defects). Missing evidence alone abstains; it is never turned into a failure.
  const decision = functional.status === "rejected" ? "reject"
    : fails.length >= 2 ? "reject"
    : functional.status !== "eligible" ? "abstain"
    : fails.length === 1 ? "revise" : measured.length < 3 ? "abstain" : "accept";
  const reason = functional.status === "rejected" ? "Universal functional gate failed: " + functional.reason
    : fails.length >= 2 ? fails.length + " institutional criterion(a) failed: " + fails.map(f => f.id).join(", ") + "."
    : functional.status !== "eligible" ? "Universal functional evidence is incomplete, so the screen is not judged: " + functional.reason
    : fails.length ? fails.length + " institutional criterion(a) failed: " + fails.map(f => f.id).join(", ") + "."
    : measured.length < 3 ? "Fewer than three institutional criteria were measurable."
    : "Universal functional gates pass; the measured institutional criteria are inside their limits.";
  return {
    schema: "republic.art.critic.institutional/1",
    tab, family: { id: tab, label: family.label, institution: family.institution, brief: family.brief, reference: tab === "Executive" ? L_REFERENCE : null },
    decision, reason,
    universal: {
      functionalEligibility: functional,
      // Universal craft findings are reported separately. They do not become institutional fit by accident.
      craft: universal.aestheticReview,
    },
    institutional: { status: familyStatus, findings, measured: measured.length, failed: fails.map(f => f.id) },
    findings,
  };
}

module.exports = { PILOT, L_REFERENCE, FAMILIES, evaluateInstitution, familyFindings };
