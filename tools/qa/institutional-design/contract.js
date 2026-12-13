"use strict";

// Art-direction contract, independent of the renderer and existing critic lanes.
// This is a QA input, not a production theme or an aesthetic approval algorithm.
const L_REFERENCE = "19174101fe83857dac30255a86d7ffe95a994fb4";
const DESKTOP = Object.freeze(["1440x900", "1920x1080"]);
const WORKSPACES = Object.freeze({
  Office: ["career", "priorities and constituents", "personal workspace", "role-specific desk and inbox"],
  Stories: ["narrative", "choices and consequences", "illustrated narrative", "scene and decision sequence"],
  People: ["relationships", "trust and political networks", "portrait dossier", "relationship and record"],
  Elections: ["electoral", "competition and results", "broadcast and maps", "races, maps and vote counts"],
  Legislature: ["parliamentary", "deliberation and negotiation", "chamber and procedural papers", "agenda, coalitions and roll calls"],
  Draft: ["legislative-writing", "authoring legislation", "working document", "editable bill and impact notes"],
  Laws: ["legal-record", "law discovery and comparison", "statute archive", "searchable code and amendments"],
  Executive: ["executive", "authority and accountability", "walnut, brass and selective parchment", "decision desk and cabinet"],
  Courts: ["judicial", "case reasoning and rulings", "judicial bench and dossiers", "docket, opinion and precedent"],
  Justice: ["justice-administration", "public safety and justice outcomes", "operational records", "case flow and outcome trends"],
  State: ["territorial", "regional conditions", "cartographic atlas", "map and regional comparisons"],
  Economy: ["economic-intelligence", "economic decisions and consequences", "analytical instruments", "trends and sector breakdown"],
  Energy: ["infrastructure", "capacity and resource constraints", "infrastructure schematic", "grid, capacity and cost"],
  News: ["editorial", "public events and opinion", "newsroom and newspaper", "headlines, reports and polling"],
  History: ["historical", "career and national legacy", "archive and portrait gallery", "chronology and milestones"],
});
for (const spec of Object.values(WORKSPACES)) Object.freeze(spec);

const COMMON_GATES = Object.freeze([
  "handlerParity", "saveCompatibility", "readOnlyRender", "keyboardAccess",
  "focusVisible", "focusUnobscured", "textContrast", "nonTextContrast",
  "noClipping", "noHorizontalOverflow", "imagesDecode", "statusNotColorOnly",
]);
const ART_CRITERIA = Object.freeze([
  "hierarchy", "craft", "institutionalFit", "composition", "immersion",
  "crossScreenCoherence", "distinctiveness",
]);
const PILOT = Object.freeze(["Executive", "Legislature", "Courts", "News"]);

function workspaceSpec(tab) {
  if (!Object.hasOwn(WORKSPACES, tab)) return null;
  const [family, purpose, materials, composition] = WORKSPACES[tab];
  return { tab, family, purpose, materials, composition,
    reference: tab === "Executive" ? L_REFERENCE : null };
}

// Both desktop captures must have explicit pass evidence. Unknown is not pass.
// A pass requires producer-supplied evidence references, not merely a Boolean.
// This checks receipt completeness, not the authenticity of underlying evidence.
function functionalGate(receipts) {
  const failed = [], missing = [];
  for (const viewport of DESKTOP) {
    for (const gate of COMMON_GATES) {
      const key = viewport + ":" + gate;
      const r = receipts && receipts[viewport] && receipts[viewport][gate];
      if (r && r.status === "fail") failed.push(key);
      else if (!r || r.status !== "pass" || typeof r.evidence !== "string" || !r.evidence.trim()) missing.push(key);
    }
  }
  return { status: failed.length ? "fail" : missing.length ? "abstain" : "pass", failed, missing };
}

// Feedback must never be projected onto unrelated institutions or roles.
// A missing role/state denotes a narrower unspecified context, not a wildcard.
// This deliberately does not produce a score or a global approval.
function scopedFeedback(records, context) {
  if (!context || !workspaceSpec(context.tab) || !Array.isArray(records)) return [];
  return records.filter(r => r && r.tab === context.tab &&
    (r.role || null) === (context.role || null) &&
    (r.state || null) === (context.state || null) &&
    typeof r.revision === "string" && /^[a-f0-9]{40}$/i.test(r.revision) &&
    typeof r.feedback === "string" && r.feedback.trim());
}

module.exports = { L_REFERENCE, DESKTOP, WORKSPACES, COMMON_GATES, ART_CRITERIA, PILOT,
  workspaceSpec, functionalGate, scopedFeedback };
