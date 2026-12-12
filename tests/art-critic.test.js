"use strict";
// The critic's contract: hard gates block, artistic criteria advise, missing evidence abstains, and a reversed-order
// comparison is only trusted when it names the same image in both orders.
const test = require("node:test"), assert = require("node:assert");
const { evaluate, screen, typeScale } = require("../tools/qa/art-critic/rubric");
const { parseAnswer, identityWinner, summarize } = require("../tools/qa/art-critic/compare");
const { typographyReport, stepsOf } = require("../tools/qa/art-director/criteria");
const candidateJ = require("../tools/qa/art-critic/evidence/candidate-j.json");
const jCase = candidateJ.cases.find(c => c.id === "candidate-j-1440");
const jRepair = candidateJ.cases.find(c => c.id === "candidate-j-repaired-1440");

const clean = {
  viewport: { scrollWidth: 1440, innerWidth: 1440 }, clipped: [], images: { visible: 6, broken: 0 },
  contrast: { bodyMin: 8.2 }, textChars: 2200, typeSizes: [12, 14, 16, 22, 34], headingSize: 34, bodySize: 16,
  loud: 1, maxRepeat: 1, genericScore: 0.18, density: 1.4, components: 5,
  actions: [], controls: 6, obscuredControls: 0, applicability: { actions: true, reach: true },
};
const without = (key, obj) => Object.fromEntries(Object.entries(obj).filter(([k]) => k !== key));

test("a clean screen is accepted and reports no failed criterion", () => {
  const r = evaluate(clean);
  assert.equal(r.decision, "accept");
  assert.equal(r.functional, "pass");
  assert.equal(r.functionalEligibility.status, "eligible");
  assert.equal(r.aestheticReview.status, "pass");
  assert.equal(r.findings.filter(f => f.status === "fail").length, 0);
});

test("a clipped region blocks on the functional gate, not on taste", () => {
  const r = evaluate({ ...clean, clipped: [{ selector: "div.cols", scrollHeight: 800, clientHeight: 300 }] });
  assert.equal(r.decision, "reject");
  assert.equal(r.functional, "fail");
  assert.equal(r.findings.find(f => f.id === "clip").kind, "hard");
});

test("flat headings are one artistic failure and ask for a revision", () => {
  const r = evaluate({ ...clean, typeSizes: [15, 16], headingSize: 16 });
  assert.equal(r.decision, "revise");
  const h = r.findings.find(f => f.id === "hierarchy");
  assert.equal(h.status, "fail");
  assert.match(h.action, /body 16px/);
});

test("a generic dashboard and repeated blocks are rejected even when nothing is clipped", () => {
  const r = evaluate({ ...clean, genericScore: 0.95, maxRepeat: 4, density: 0.2, components: 2, loud: 4 });
  assert.equal(r.decision, "reject");
  assert.equal(r.functional, "pass");
  const ids = r.findings.filter(f => f.status === "fail").map(f => f.id);
  for (const id of ["generic", "repetition", "density", "variety"]) assert.ok(ids.includes(id), "missing " + id);
});

test("functional eligibility is separate from aesthetic preference", () => {
  const r = evaluate({ ...clean, genericScore: 0.95, maxRepeat: 4, density: 0.2, components: 2, loud: 4 });
  assert.equal(r.decision, "reject");
  assert.equal(r.functionalEligibility.status, "eligible");
  assert.equal(r.acceptance.status, "eligible");
  assert.equal(r.aestheticReview.status, "fail");
  assert.equal(r.aestheticReview.ownerPreference, false);
  assert.deepEqual(r.acceptance.confirmedDefects, []);
});

test("missing evidence abstains instead of inventing a score", () => {
  const r = evaluate({});
  assert.equal(r.decision, "abstain");
  assert.equal(r.artisticScore, null);
  assert.ok(r.findings.every(f => f.status === "abstain"));
});

test("a hard failure wins over otherwise good artistic evidence", () => {
  const r = evaluate({ ...clean, images: { visible: 3, broken: 2 } });
  assert.equal(r.decision, "reject");
  assert.match(r.why, /Functional gate/);
});

test("Qwen answers are parsed strictly and malformed output abstains", () => {
  const ok = parseAnswer('```json\n{"winner":"B","confidence":0.81,"reasons":["more focused"]}\n```');
  assert.deepEqual(ok, { ok: true, winner: "B", confidence: 0.81, reasons: ["more focused"] });
  assert.equal(parseAnswer('{"winner":"C","confidence":0.5}').ok, false);
  assert.equal(parseAnswer('{"winner":"A","confidence":2}').ok, false);
  assert.equal(parseAnswer("not json").ok, false);
});

test("reversed orders are mapped to identities, and a position flip is inconsistent", () => {
  assert.equal(identityWinner("clean", "defect", "A"), "clean");
  assert.equal(identityWinner("clean", "defect", "B"), "defect");
  assert.equal(identityWinner("clean", "defect", "tie"), "tie");
  const calls = [
    { pair: "clean|defect", order: ["clean", "defect"], answer: { ok: true, winner: "A", confidence: 0.9, reasons: [] } },
    { pair: "clean|defect", order: ["defect", "clean"], answer: { ok: true, winner: "B", confidence: 0.8, reasons: [] } },
  ];
  const s = summarize(calls);
  assert.equal(s.consistentPairs, 1);
  assert.equal(s.pairs[0].identity, "clean");
  const flip = summarize([calls[0], { ...calls[1], answer: { ok: true, winner: "A", confidence: 0.7, reasons: [] } }]);
  assert.equal(flip.inconsistentPairs, 1);
  assert.equal(flip.pairs[0].identity, null);
});

test("an identical pair must tie in both orders, and abstentions are counted", () => {
  const calls = [
    { pair: "clean|clean", order: ["clean", "clean"], answer: { ok: true, winner: "tie", confidence: 0.95, reasons: [] } },
    { pair: "clean|clean", order: ["clean", "clean"], answer: { ok: true, winner: "tie", confidence: 0.9, reasons: [] } },
    { pair: "clean|defect", order: ["clean", "defect"], answer: { ok: false, error: "invalid JSON" } },
  ];
  const s = summarize(calls);
  assert.equal(s.pairs.find(p => p.pair === "clean|clean").identity, "tie");
  assert.equal(s.abstained, 1);
  assert.equal(s.positionBias, 0);
});

test("the type scale is built from the measured body, not from every resolved size", () => {
  const sizes = [9, 9.5, 10, 10.5, 11, 11.5, 12.5, 13, 13.5, 14, 14.5, 20, 34];
  const scale = typeScale(sizes, 13.5);
  assert.equal(scale.count, 6);
  assert.equal(scale.bodySize, 13.5);
  assert.equal(typeScale(sizes, null), null);
  // A fixed 16px shell default still yields a readable count, but every relative value is wrong: the heading reads
  // 2.13x instead of 2.52x and 13.5px body reads 0.84 instead of 1.00. The measured body is the right base.
  assert.equal(stepsOf(sizes, 16).count, 6);
  assert.notEqual(34 / 16, 34 / 13.5);
});

test("Candidate J's hierarchy passes once its measured 13.5px body builds the scale", () => {
  const r = evaluate({ ...jCase.evidence, screen: "Executive" });
  const h = r.findings.find(f => f.id === "hierarchy");
  assert.equal(h.status, "pass");
  assert.match(h.reason, /6 type steps from 13 resolved sizes/);
  assert.match(h.reason, /2\.52 times body/);
});

test("Candidate J is rejected for its actual functional and artistic defects", () => {
  const r = evaluate({ ...jCase.evidence, screen: "Executive" });
  assert.equal(r.decision, "reject");
  assert.equal(r.functional, "fail");
  assert.equal(r.artistic, "fail");
  const ids = r.findings.filter(f => f.status === "fail").map(f => f.id);
  for (const id of ["actions", "reach", "surface", "balance", "duplicate-art", "type-size"]) assert.ok(ids.includes(id), "missing " + id);
  const action = r.findings.find(f => f.id === "actions");
  assert.match(action.reason, /Celeste Patel/);
  assert.match(action.action, /Do not infer the expected rows from the buttons/);
});

test("the calibrated Candidate J repair is accepted", () => {
  const r = evaluate({ ...jRepair.evidence, screen: "Executive" });
  assert.equal(r.decision, "accept");
  assert.equal(r.findings.filter(f => f.status === "fail").length, 0);
  assert.equal(r.artisticScore, 1);
});

test("hidden choices and an obscured control are hard failures", () => {
  const r = evaluate({ ...clean,
    actions: [{ id: 14, title: "Environmental rule", options: 3, rendered: 1, missingOptions: true, genericHiddenChoice: true, titleOnly: false }],
    obscuredControls: 1,
  });
  assert.equal(r.decision, "reject");
  assert.equal(r.functional, "fail");
  const ids = r.findings.filter(f => f.status === "fail").map(f => f.id);
  assert.ok(ids.includes("actions"));
  assert.ok(ids.includes("reach"));
});

test("the typography adapter reports steps against measured body copy, not document.body", () => {
  const sizes = [9, 9.5, 10, 10.5, 11, 11.5, 12.5, 13, 13.5, 14, 14.5, 20, 34];
  const samples = sizes.map(size => ({ tag: "p", size, weight: 400, family: "Georgia, serif", chars: size === 13.5 ? 80 : 12, contrast: 8 }));
  samples.push({ tag: "h2", size: 34, weight: 600, family: "Georgia, serif", chars: 27, contrast: 8 });
  const rep = typographyReport({ samples, bodySize: 13.5, measure: { maxChars: 90 } });
  assert.equal(rep.measured, true);
  assert.equal(rep.basis.find(b => b.key === "typeSteps").value, 6);
  assert.equal(rep.basis.find(b => b.key === "hierarchy").value, 2.519);
  assert.ok(!rep.concerns.some(c => /13 distinct type sizes/.test(c)), "raw size count must not be the scale");
});

test("the recorded Candidate J evidence is internally consistent", () => {
  assert.equal(candidateJ.errors.length, 0);
  assert.equal(jCase.decision, "reject");
  assert.equal(jRepair.decision, "accept");
  assert.equal(jCase.evidence.bodySize, 13.5);
  assert.equal(jCase.evidence.typeSizes.length, 13);
  assert.equal(jCase.evidence.typeScale.count, 6);
  assert.equal(jRepair.evidence.bodySize, 14);
  assert.equal(jRepair.evidence.duplicateArt.length, 0);
});

test("a non-decision workspace accepts only with explicit not-applicable evidence", () => {
  const r = evaluate({ ...without("controls", without("actions", without("obscuredControls", clean))), applicability: { actions: false, reach: false } });
  assert.equal(r.decision, "accept");
  assert.equal(r.acceptance.status, "eligible");
  assert.equal(r.findings.find(f => f.id === "actions").status, "not-applicable");
  assert.equal(r.findings.find(f => f.id === "reach").status, "not-applicable");
  assert.deepEqual(r.acceptance.missing, []);
  assert.deepEqual(r.acceptance.invalid, []);
});

test("missing actions prevents approval", () => {
  const r = evaluate(without("actions", clean));
  assert.equal(r.decision, "abstain");
  assert.equal(r.acceptance.status, "blocked");
  assert.ok(r.acceptance.missing.includes("actions"));
  assert.equal(r.screening.verdict, "review");
  assert.equal(r.screening.hard, "incomplete");
});

test("missing reach prevents approval", () => {
  const r = evaluate(without("obscuredControls", clean));
  assert.equal(r.decision, "abstain");
  assert.equal(r.acceptance.status, "blocked");
  assert.ok(r.acceptance.missing.includes("reach"));
});

test("missing actions and reach jointly prevent approval", () => {
  const r = evaluate(without("obscuredControls", without("actions", clean)));
  assert.equal(r.decision, "abstain");
  assert.equal(r.acceptance.status, "blocked");
  assert.deepEqual(r.acceptance.missing.sort(), ["actions", "reach"]);
});

test("zero obscured controls is valid, while an invalid count blocks", () => {
  const zero = evaluate({ ...clean, obscuredControls: 0 });
  assert.equal(zero.decision, "accept");
  const bad = evaluate({ ...clean, obscuredControls: -1 });
  assert.equal(bad.decision, "abstain");
  assert.equal(bad.acceptance.status, "blocked");
  assert.ok(bad.invalidEvidence.includes("reach"));
});

test("malformed or non-list action evidence blocks acceptance", () => {
  const badRow = evaluate({ ...clean, actions: [{ id: 14, title: "Rule", options: 3, rendered: "1" }] });
  assert.equal(badRow.decision, "abstain");
  assert.equal(badRow.acceptance.status, "blocked");
  assert.ok(badRow.invalidEvidence.includes("actions"));
  assert.match(badRow.why, /invalid/i);
  const notList = evaluate({ ...clean, actions: { id: 14, options: 3, rendered: 3 } });
  assert.equal(notList.decision, "abstain");
  assert.ok(notList.invalidEvidence.includes("actions"));
});

test("negative counts are invalid evidence, not failures", () => {
  const r = evaluate({ ...clean, textChars: -1 });
  assert.equal(r.decision, "abstain");
  assert.ok(r.invalidEvidence.includes("content"));
});

test("confirmed artistic defects are reported even when mandatory evidence is missing", () => {
  const r = evaluate(without("actions", { ...clean, genericScore: 0.95, maxRepeat: 4, density: 0.2, components: 2, loud: 4 }));
  assert.equal(r.decision, "reject");
  // Confirmed defects reject; the missing channel is still recorded and block-notes the reason.
  assert.equal(r.acceptance.status, "blocked");
  assert.equal(r.aestheticReview.status, "fail");
  assert.ok(r.acceptance.missing.includes("actions"));
  for (const id of ["generic", "repetition", "density", "variety"]) assert.ok(r.confirmedDefects.includes(id), "missing " + id);
  assert.equal(r.screening.verdict, "fail");
  assert.match(r.why, /Confirmed artistic defects/);
});

test("a hard failure outranks missing evidence and reports both", () => {
  const r = evaluate(without("actions", { ...clean, images: { visible: 3, broken: 2 } }));
  assert.equal(r.decision, "reject");
  assert.ok(r.confirmedDefects.includes("images"));
  assert.ok(r.acceptance.missing.includes("actions"));
  assert.match(r.why, /Functional gate failed/);
  assert.match(r.why, /missing mandatory evidence/);
});

test("explicit N/A cannot hide positive decision evidence", () => {
  const r = evaluate({ ...clean, applicability: { actions: false, reach: true },
    actions: [{ id: 14, title: "Rule", options: 2, rendered: 2 }] });
  assert.equal(r.decision, "abstain");
  assert.equal(r.findings.find(f => f.id === "actions").status, "invalid");
  assert.ok(r.invalidEvidence.includes("actions"));
});

test("explicit N/A cannot hide positive control evidence", () => {
  const r = evaluate({ ...clean, applicability: { actions: true, reach: false } });
  assert.equal(r.decision, "abstain");
  assert.equal(r.findings.find(f => f.id === "reach").status, "invalid");
  assert.ok(r.invalidEvidence.includes("reach"));
});

test("a wholly omitted expected decision fails even when the captured rows are clean", () => {
  const r = evaluate({ ...clean, expectedActions: 2, missingActionRows: [{ id: 99, title: "Omitted rule" }] });
  assert.equal(r.decision, "reject");
  assert.match(r.findings.find(f => f.id === "actions").reason, /never rendered/);
});

test("stale, renamed or context-free options fail the decision gate", () => {
  const r = evaluate({ ...clean, actions: [{ id: 14, title: "Rule", options: 2, rendered: 2, staleOptions: true, stale: ["go"], labelMismatch: true }] });
  assert.equal(r.decision, "reject");
  assert.match(r.findings.find(f => f.id === "actions").reason, /hide, rename or collapse/);
});

test("a control covered at maximum scroll fails reach", () => {
  const r = evaluate({ ...clean, controls: 3, obscuredControls: 1, reachBlocked: [{ tag: "a", label: "Open", clearAtCenter: false, clearAtMax: false, atMax: true }] });
  assert.equal(r.decision, "reject");
  assert.match(r.findings.find(f => f.id === "reach").reason, /maximum scroll/);
});

test("screening is separate from acceptance and never approves", () => {
  const clear = screen(clean);
  assert.equal(clear.verdict, "clear");
  assert.equal(clear.hard, "pass");
  assert.equal(clear.schema, "republic.art.critic.screening/1");
  const review = screen(without("actions", clean));
  assert.equal(review.verdict, "review");
  assert.equal(review.hard, "incomplete");
  assert.ok(!("decision" in review));
  const fail = screen(without("actions", { ...clean, genericScore: 0.95, maxRepeat: 4, density: 0.2, components: 2, loud: 4 }));
  assert.equal(fail.verdict, "fail");
  assert.equal(fail.artistic, "fail");
  assert.ok(fail.confirmedDefects.length >= 2);
});
