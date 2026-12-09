"use strict";
// The critic's contract: hard gates block, artistic criteria advise, missing evidence abstains, and a reversed-order
// comparison is only trusted when it names the same image in both orders.
const test = require("node:test"), assert = require("node:assert");
const { evaluate } = require("../tools/qa/art-critic/rubric");
const { parseAnswer, identityWinner, summarize } = require("../tools/qa/art-critic/compare");

const clean = {
  viewport: { scrollWidth: 1440, innerWidth: 1440 }, clipped: [], images: { visible: 6, broken: 0 },
  contrast: { bodyMin: 8.2 }, textChars: 2200, typeSizes: [12, 14, 16, 22, 34], headingSize: 34, bodySize: 16,
  loud: 1, maxRepeat: 1, genericScore: 0.18, density: 1.4, components: 5,
};

test("a clean screen is accepted and reports no failed criterion", () => {
  const r = evaluate(clean);
  assert.equal(r.decision, "accept");
  assert.equal(r.functional, "pass");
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
