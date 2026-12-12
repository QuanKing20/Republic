"use strict";
// The institutional pilot's contract: universal functional gates stay blocking, family fit is judged from the
// workspace's own record, L is the Executive reference only, and similarity evidence never becomes a verdict.
const test = require("node:test"), assert = require("node:assert");
const { PILOT, FAMILIES, L_REFERENCE, evaluateInstitution, familyFindings } =
  require("../tools/qa/art-critic/institutional-rubric");
const capture = require("../tools/qa/art-critic/evidence/institutional-capture.json");

const caseOf = id => capture.cases.find(c => c.id === id);
const ev = id => caseOf(id).evidence;
// The capture keeps the family inventory beside the trimmed universals; a family review needs both parts.
const familyOnly = id => ({ ...ev(id), tab: caseOf(id).tab, signals: caseOf(id).signals, structural: caseOf(id).structural });
const finding = (list, id) => list.find(f => f.id === id);
const failed = review => (review.institutional.failed || []).slice().sort();

// A complete universal evidence set, so the surrogate gate can be exercised beside the family rubric.
const universal = {
  viewport: { scrollWidth: 1440, innerWidth: 1440 }, clipped: [], images: { visible: 6, broken: 0 },
  contrast: { bodyMin: 8.2 }, textChars: 2200, typeSizes: [12, 14, 16, 22, 34], headingSize: 34, bodySize: 16,
  loud: 1, maxRepeat: 1, genericScore: 0.18, density: 1.4, components: 5,
  actions: [], controls: 6, obscuredControls: 0, applicability: { actions: true, reach: true }, duplicateArt: [],
};
const fullCourts = over => ({ ...universal, tab: "Courts", signals: caseOf("institutional-courts-1440").signals,
  structural: caseOf("institutional-courts-1440").structural, ...over });

test("four pilot families are declared, and L is only the Executive reference", () => {
  assert.deepEqual(PILOT.slice().sort(), ["Courts", "Executive", "Legislature", "News"]);
  for (const tab of PILOT) {
    assert.ok(FAMILIES[tab].institution && FAMILIES[tab].composition && FAMILIES[tab].avoid, tab + " profile is incomplete");
  }
  const executive = evaluateInstitution(fullCourts({ tab: "Executive" }));
  assert.equal(executive.family.reference, L_REFERENCE);
  for (const tab of ["Legislature", "Courts", "News"]) {
    assert.equal(evaluateInstitution(fullCourts({ tab })).family.reference, null);
  }
});

test("the recorded captures are error-free and the real workspaces accept at both widths", () => {
  assert.equal(capture.errors.length, 0);
  const actual = capture.cases.filter(c => c.variant === "actual");
  assert.equal(actual.length, 8);
  for (const c of actual) {
    assert.equal(c.decision, "accept", c.id);
    assert.equal(c.universal.functionalEligibility.status, "eligible", c.id);
    assert.equal(c.institutional.status, "pass", c.id);
    assert.deepEqual(c.institutional.failed, [], c.id);
  }
});

test("generic dashboards are rejected for the dashboard structure, not for taste", () => {
  const generic = capture.cases.filter(c => c.variant === "generic");
  assert.equal(generic.length, 4);
  for (const c of generic) {
    assert.equal(c.decision, "reject", c.id);
    const ids = failed(c);
    assert.ok(ids.includes("generic-dashboard") && ids.includes("institutional-composition"), c.id + ": " + ids);
    assert.ok(!ids.includes("institutional-fit"), "a generic dashboard is not a foreign institution: " + c.id);
  }
});

test("a confirmed family failure rejects even when a universal channel is missing", () => {
  const r = evaluateInstitution(familyOnly("institutional-courts-generic-1440"));
  assert.equal(r.universal.functionalEligibility.status, "blocked");
  assert.equal(r.decision, "reject");
  assert.match(r.reason, /institutional criterion\(a\) failed/);
  const empty = evaluateInstitution({ tab: "Courts" });
  assert.equal(empty.decision, "abstain");
  assert.match(empty.reason, /incomplete/);
});

test("an Executive layout in another institution is rejected, including the News lookalike", () => {
  const look = capture.cases.filter(c => c.variant === "l-lookalike");
  assert.equal(look.length, 3);
  for (const c of look) {
    assert.equal(c.decision, "reject", c.id);
    assert.equal(c.institutional.status, "fail", c.id);
    assert.deepEqual(failed(c), ["inappropriate-reuse", "institutional-composition", "institutional-fit"], c.id);
  }
});

test("a newspaper owns its structure only through an edition or a real multi-article edition", () => {
  const injected = familyOnly("institutional-news-l-lookalike-1440");
  // The injected L markup carried two article elements and long prose but no edition: the old OR rule passed it.
  assert.equal(injected.articleCount, 2);
  assert.equal(injected.narrative, true);
  assert.equal(injected.structural.edition, false);
  assert.equal(finding(familyFindings(injected, "News"), "institutional-composition").status, "fail");

  const real = familyOnly("institutional-news-1440");
  assert.equal(real.structural.edition, true);
  assert.equal(finding(familyFindings(real, "News"), "institutional-composition").status, "pass");

  const manyArticles = { ...injected, articleCount: 7, narrative: true, structural: { ...injected.structural, edition: false } };
  assert.equal(finding(familyFindings(manyArticles, "News"), "institutional-composition").status, "pass");
  const proseOnly = { ...manyArticles, narrative: false };
  assert.equal(finding(familyFindings(proseOnly, "News"), "institutional-composition").status, "fail");
  const fewArticles = { ...manyArticles, articleCount: 5 };
  assert.equal(finding(familyFindings(fewArticles, "News"), "institutional-composition").status, "fail");
});

test("a screen with no family inventory abstains instead of guessing", () => {
  const r = evaluateInstitution({ tab: "Courts" });
  assert.notEqual(r.decision, "accept");
  assert.equal(r.institutional.status, "unmeasured");
  assert.equal(finding(r.findings, "institutional-fit").status, "abstain");
  assert.match(finding(r.findings, "institutional-fit").reason, /No family signal inventory/);
  assert.equal(evaluateInstitution({ tab: "Unknown" }).decision, "abstain");
});

test("similarity evidence is ignored by the family decision", () => {
  const base = familyOnly("institutional-courts-1440");
  const close = familyFindings({ ...base, dinoCosine: 0.99, similarity: 1, lCosine: 0.98 }, "Courts");
  const far = familyFindings({ ...base, dinoCosine: 0.05, similarity: 0, lCosine: 0.05 }, "Courts");
  assert.deepEqual(close, far);
  assert.equal(finding(close, "institutional-fit").status, "pass");
});

test("a functional failure rejects even when the institution's own record is present", () => {
  const clean = evaluateInstitution(fullCourts());
  assert.equal(clean.decision, "accept");
  assert.equal(clean.institutional.status, "pass");
  const r = evaluateInstitution(fullCourts({ images: { visible: 3, broken: 2 } }));
  assert.equal(r.decision, "reject");
  assert.equal(r.universal.functionalEligibility.status, "rejected");
  assert.equal(r.institutional.status, "pass");
  assert.match(r.reason, /Universal functional gate/);
});
