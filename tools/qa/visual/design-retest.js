"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { checkedFile } = require("./design-review");
const { hashFile } = require("./design-evidence");

function compare(before, after, id) {
  const docs = [before, after].map(dir => JSON.parse(fs.readFileSync(path.join(dir, "visual-findings.json"), "utf8")));
  const [original, current] = docs;
  if (docs.some(doc => !doc.design || !doc.coverage.complete) || original.revision === current.revision) {
    throw Error("Complete desktop evidence from two distinct revisions is required");
  }
  for (const key of ["browserVersion", "playwrightVersion", "osRelease", "auditSha256"]) {
    if (!original.design[key] || original.design[key] !== current.design[key]) throw Error("Capture environment changed: " + key);
  }
  const finding = original.findings.find(f => f.id === id);
  if (!finding) throw Error("Unknown original finding");
  const match = f => f.scenario === finding.scenario && f.check === finding.check && f.selector === finding.selector;
  const rows = [before, after].map((dir, index) => {
    const doc = docs[index];
    const row = doc.scenarios.find(view => view.scenario === finding.scenario && view.view === finding.state.label);
    if (!row?.evidence) return null;
    const facts = JSON.parse(fs.readFileSync(checkedFile(dir, row.evidence.file, row.evidence.sha256), "utf8"));
    checkedFile(dir, row.screenshot, row.evidence.screenshotSha256);
    return { revision: doc.revision, reportSha256: hashFile(path.join(dir, "visual-findings.json")), facts, evidence: row.evidence, screenshot: row.screenshot };
  });
  const still = current.findings.find(match);
  // Keep this closure condition narrower than the audit's finding families. Other findings
  // require their own observed predicate, especially focus or permanent vs scroll clipping.
  const supported = finding.check === "contrast.text";
  const reading = rows[1]?.facts.facts.contrastReadings?.find(t => t.selector === finding.selector && t.text.trim() === finding.text?.trim());
  const uncertain = current.review.some(match) || current.review.some(f => f.scenario === finding.scenario && f.selector === finding.selector);
  const passes = reading && Number.isFinite(reading.value) && Number.isFinite(reading.threshold) && reading.value >= reading.threshold;
  const status = still ? "still-open" : rows.every(Boolean) && supported && passes && !uncertain ? "remeasured-clear" : "unverified";
  return { finding: id, scenario: finding.scenario, check: finding.check, status, accepted: false, reading: reading ?? null,
    captures: rows.map(row => row && { revision: row.revision, reportSha256: row.reportSha256, screenshot: row.screenshot, sha256: row.evidence.screenshotSha256 }) };
}

module.exports = { compare };
