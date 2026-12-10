"use strict";
// Held-out adversarial fixtures for the family rubric. A page must not pass because it repeats the words of an
// institution, and a legitimate sparse page or a cross-reference must not be rejected. These fixtures were written
// after the rules were fixed; they are not used to calibrate a threshold.
const test = require("node:test"), assert = require("node:assert");
const { evaluateInstitution, familyFindings } = require("../tools/qa/art-critic/institutional-rubric");

const base = {
  viewport: { scrollWidth: 1440, innerWidth: 1440 }, clipped: [], images: { visible: 6, broken: 0 },
  contrast: { bodyMin: 8.2 }, textChars: 2200, typeSizes: [12, 14, 16, 22, 34], headingSize: 34, bodySize: 16,
  loud: 1, maxRepeat: 1, genericScore: 0.18, density: 1.4, components: 5,
  actions: [], controls: 6, obscuredControls: 0, applicability: { actions: true, reach: true },
  surface: { lumGap: 0.1, share: 0.1, framed: true }, columnGap: 0, duplicateArt: [],
};
const none = { cabinet: false, orders: false, rollcall: false, docket: false, bench: false, edition: false };
const zero = { Executive: 0, Legislature: 0, Courts: 0, News: 0 };
const page = (tab, over) => ({
  ...base, tab, signals: { ...zero, [tab]: 1 }, headingFits: { ...zero }, headings: [], structural: { ...none }, ...over,
});
const status = (list, id) => list.find(f => f.id === id).status;

test("a page that only repeats the vocabulary of an institution is not fitted to it", () => {
  const spam = page("Courts", {
    signals: { ...zero, Courts: 6 },
    headingFits: { ...zero },
    headings: ["Overview", "Details"],
    textChars: 900,
  });
  const r = evaluateInstitution(spam);
  assert.equal(status(r.findings, "institutional-fit"), "abstain");
  assert.equal(status(r.findings, "institutional-composition"), "abstain");
  assert.notEqual(r.decision, "accept");
  assert.match(r.reason, /fit was not established/i);
});

test("a heading that names the record without rendering it is not fitted either", () => {
  const labelled = page("Executive", {
    signals: { ...zero, Executive: 2 },
    headingFits: { ...zero, Executive: 2 },
    headings: ["The cabinet", "Executive orders"],
    genericScore: 0.95, maxRepeat: 1,
  });
  const r = evaluateInstitution(labelled);
  assert.equal(status(r.findings, "institutional-fit"), "abstain");
  assert.notEqual(r.decision, "accept");
  assert.notEqual(r.decision, "reject");
  assert.match(r.reason, /fit was not established/i);
});

test("a legitimate sparse workspace abstains instead of failing", () => {
  const sparse = page("Legislature", {
    signals: { ...zero, Legislature: 1 },
    headingFits: { ...zero, Legislature: 2 },
    headings: ["The chamber", "One bill on the agenda"],
    components: 3, textChars: 600, density: 0.9,
  });
  const r = evaluateInstitution(sparse);
  assert.equal(status(r.findings, "institutional-fit"), "abstain");
  assert.deepEqual(r.institutional.failed, []);
  assert.equal(r.decision, "abstain");
});

test("a court opinion that names the governor is not an executive page", () => {
  const opinion = page("Courts", {
    signals: { ...zero, Courts: 6, Executive: 5 },
    headingFits: { ...zero, Courts: 3 },
    headings: ["The docket", "Rulings", "Opinions"],
    structural: { ...none, bench: true },
    density: 1.6, components: 6,
  });
  const r = evaluateInstitution(opinion);
  assert.equal(status(r.findings, "institutional-fit"), "pass");
  assert.equal(status(r.findings, "inappropriate-reuse"), "pass");
  assert.ok(!r.institutional.failed.includes("inappropriate-reuse"));
  assert.equal(r.decision, "accept");
});

test("a sparse court page with one docket matter still carries its institution", () => {
  const sparse = page("Courts", {
    signals: { ...zero, Courts: 2, Legislature: 1 },
    headingFits: { ...zero, Courts: 1 },
    headings: ["Today's docket"],
    structural: { ...none, docket: true },
    components: 3, textChars: 600,
  });
  const findings = familyFindings({ ...sparse, signals: sparse.signals, headingFits: sparse.headingFits,
    structural: sparse.structural }, "Courts");
  assert.equal(status(findings, "institutional-fit"), "pass");
  assert.equal(status(findings, "institutional-composition"), "pass");
});

test("coherence needs all three channels and does not pass on one", () => {
  const partial = page("Courts", {
    structural: { ...none, docket: true },
    headingFits: { ...zero, Courts: 1 },
    surface: undefined, columnGap: 0, duplicateArt: undefined,
  });
  const findings = familyFindings(partial, "Courts");
  assert.equal(status(findings, "institutional-coherence"), "abstain");
  assert.match(findings.find(f => f.id === "institutional-coherence").reason, /all three channels/);
});

test("the recorded lookalikes stay rejected and the real screens stay accepted", () => {
  const capture = require("../tools/qa/art-critic/evidence/institutional-capture.json");
  for (const c of capture.cases.filter(x => x.variant === "actual")) assert.equal(c.decision, "accept", c.id);
  for (const c of capture.cases.filter(x => x.variant === "l-lookalike")) assert.equal(c.decision, "reject", c.id);
});
