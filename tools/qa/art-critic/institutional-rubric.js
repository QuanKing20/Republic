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

// A record is structure, not vocabulary. Only an actions list used to count as a cabinet, and any table with four
// rows as a roll call, so a page could pass by looking tidy. Each family now needs its own rendered object.
function ownStructure(e, id) {
  if (id === "Executive") return structural(e, "cabinet") || structural(e, "orders");
  if (id === "Legislature") return structural(e, "rollcall");
  if (id === "Courts") return structural(e, "docket") || structural(e, "bench");
  // A newspaper owns its structure only when the edition itself is present, or when a real multi-article edition
  // carries narrative. Long prose inside an injected foreign layout is not a newspaper (the L-lookalike false pass).
  if (id === "News") return structural(e, "edition") || (num(e.articleCount) && e.articleCount >= 6 && e.narrative === true);
  return false;
}

const headingFit = (e, id) => e && e.headingFits && Number.isFinite(e.headingFits[id]) ? e.headingFits[id] : null;
const STRUCT = { Executive: "cabinet", Legislature: "rollcall", Courts: "docket", News: "edition" };

// A foreign layout shows foreign headings and foreign structure. A court opinion that names the governor is body
// copy, not a cabinet, so foreign body words are not counted here.
function strongForeign(e, id) {
  if (!hasSignals(e)) return null;
  let max = 0, source = null;
  for (const other of PILOT) {
    if (other === id) continue;
    const h = headingFit(e, other) || 0;
    const n = h + (structural(e, STRUCT[other]) ? 2 : 0);
    if (n > max) { max = n; source = other; }
  }
  return { count: max, source };
}

function familyFindings(e, id) {
  const profile = FAMILIES[id];
  const own = signal(e, id);
  const foreign = strongForeign(e, id);
  const ownStruct = ownStructure(e, id);
  const out = [];

  const ownHead = headingFit(e, id);
  if (own == null || !hasSignals(e)) {
    out.push(find("institutional-fit", "institutional", "abstain", null, "own-institution record",
      "No family signal inventory was captured; fit cannot be judged.", "Capture the visible headings, labels and structural components for this workspace.", 0.25));
  } else if (own === 0) {
    if (foreign && foreign.count >= 1) out.push(find("institutional-fit", "institutional", "fail", own, "at least one own-institution signal",
      "No " + profile.institution + " signal is present, while the screen shows " + foreign.source + " headings or structure.",
      "Use the " + profile.institution + " record: " + profile.composition + ". Do not copy another institution's desk or paper.", 0.85));
    else out.push(find("institutional-fit", "institutional", "abstain", own, "own-institution record",
      "The page carries no " + profile.institution + " vocabulary at all; fit cannot be judged.", null, 0.3));
  } else if (ownStruct || (own >= 3 && ownHead != null && ownHead >= 1)) {
    out.push(find("institutional-fit", "institutional", "pass", own, "own structure, or own headings with 3+ signals",
      "The workspace carries its own institution's record (" + (ownStruct ? profile.composition : ownHead + " own heading(s)") + ").", null, 0.85));
  } else {
    out.push(find("institutional-fit", "institutional", "abstain", own, "own structure, or own headings with 3+ signals",
      "The words name " + profile.institution + " (" + own + " mention(s)) but no rendered record or own heading supports them; this cannot be separated from a keyword match.",
      "Render the " + profile.institution + " record: " + profile.composition + ".", 0.45));
  }

  if (!hasSignals(e) || own == null) {
    out.push(find("inappropriate-reuse", "institutional", "abstain", null, "foreign signature",
      "No family signature inventory was captured.", null, 0.25));
  } else if (!ownStruct && own === 0 && foreign && foreign.count >= 1) {
    out.push(find("inappropriate-reuse", "institutional", "fail", foreign.count, "no foreign layout in this workspace",
      "The screen has " + foreign.source + " headings or structure but no " + profile.institution + " record; this is another institution's layout.",
      "Build the " + profile.institution + " record from its own materials. Shared shell chrome is allowed; another institution's desk is not.", 0.9));
  } else if (!ownStruct && foreign && foreign.count >= 3 && foreign.count > own) {
    out.push(find("inappropriate-reuse", "institutional", "fail", foreign.count, "foreign signature not dominant",
      foreign.source + " headings or structure (" + foreign.count + ") outnumber the " + profile.institution + " record (" + own + " mention(s), no structure).",
      "Reduce the imported " + foreign.source + " vocabulary and make the " + profile.institution + " record lead.", 0.8));
  } else if (ownStruct || (foreign ? foreign.count : 0) === 0) {
    out.push(find("inappropriate-reuse", "institutional", "pass", foreign ? foreign.count : 0, "no dominant foreign signature",
      ownStruct ? "The " + profile.institution + " structure leads; shared shell chrome and cross-references are not reuse." : "No foreign heading or structure was measured.", null, 0.7));
  } else out.push(find("inappropriate-reuse", "institutional", "abstain", foreign.count, "foreign signature not dominant",
    "Some foreign headings are present but no own structure exists to compare them with.", null, 0.35));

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
  } else if (ownStruct) {
    out.push(find("institutional-composition", "composition", "pass", 1, profile.composition,
      "The page renders " + profile.composition + ".", null, 0.75));
  } else if (own === 0) {
    out.push(find("institutional-composition", "composition", "fail", null, profile.composition,
      "The page has no " + profile.composition + " that belongs to " + profile.institution + ".",
      "Make the " + profile.institution + " record the first readable object; do not use a shared dashboard card row.", 0.8));
  } else out.push(find("institutional-composition", "composition", "abstain", 0, profile.composition,
    "The words describe " + profile.institution + " but no rendered structure carries its composition.", null, 0.35));

  // Coherence needs all three channels. One measured channel is not continuity: it used to pass on any one of them.
  const surfaceKnown = !!e.surface, balanceKnown = num(e.columnGap), subjectKnown = Array.isArray(e.duplicateArt);
  const craftFails = [];
  if (surfaceKnown && e.surface.lumGap > 0.45 && e.surface.share > 0.35 && !e.surface.framed) craftFails.push("surface");
  if (balanceKnown && e.columnGap > 0.3) craftFails.push("balance");
  if (subjectKnown && e.duplicateArt.length) craftFails.push("duplicate-art");
  if (craftFails.length) {
    out.push(find("institutional-coherence", "composition", "fail", craftFails.length, "surface, balance and subject continuity",
      "The page mixes materials, leaves a dead column or repeats a subject: " + craftFails.join(", ") + ".",
      "Bring the materials and columns into one record; show each subject once.", 0.75));
  } else if (surfaceKnown && balanceKnown && subjectKnown) {
    out.push(find("institutional-coherence", "composition", "pass", 0, "surface, balance and subject continuity",
      "Measured material, column and subject evidence is continuous.", null, 0.7));
  } else out.push(find("institutional-coherence", "composition", "abstain", null, "surface, balance and subject continuity",
    "Coherence needs all three channels; measured: " + [surfaceKnown && "surface", balanceKnown && "balance", subjectKnown && "subject"].filter(Boolean).join(", ") + ".", null, 0.25));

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
  const fitted = findings.find(f => f.id === "institutional-fit");
  const decision = functional.status === "rejected" ? "reject"
    : fails.length >= 2 ? "reject"
    : functional.status !== "eligible" ? "abstain"
    : fails.length === 1 ? "revise"
    : !fitted || fitted.status !== "pass" ? "abstain"
    : measured.length < 3 ? "abstain" : "accept";
  const reason = functional.status === "rejected" ? "Universal functional gate failed: " + functional.reason
    : fails.length >= 2 ? fails.length + " institutional criterion(a) failed: " + fails.map(f => f.id).join(", ") + "."
    : functional.status !== "eligible" ? "Universal functional evidence is incomplete, so the screen is not judged: " + functional.reason
    : fitted && fitted.status !== "pass" ? "Institutional fit was not established, so the screen cannot be accepted: " + fitted.reason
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
