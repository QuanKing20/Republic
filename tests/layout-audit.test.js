"use strict";
const test = require("node:test"), assert = require("node:assert");
const { genericFingerprint } = require("../tools/qa/art-critic/layout-audit");

test("a newspaper with article columns and an aside is narrative, not a dashboard grid", () => {
  const cards = [{ tag: "SECTION", w: 1184, h: 1202 },
    ...Array.from({ length: 8 }, () => ({ tag: "ARTICLE", w: 397, h: 125 }))];
  const f = genericFingerprint({ cards, semanticKinds: 2, articleCount: 8, headingCount: 3 });
  assert.equal(f.gridCards, 0);
  assert.equal(f.gridScore, 0);
  assert.equal(f.narrative, true);
  assert.equal(f.genericScore, 0);
});

test("a repeated card grid with no narrative is a generic dashboard", () => {
  const cards = Array.from({ length: 9 }, () => ({ tag: "DIV", w: 300, h: 160 }));
  const f = genericFingerprint({ cards, semanticKinds: 0, articleCount: 0, headingCount: 1 });
  assert.equal(f.gridCards, 9);
  assert.equal(f.gridScore, 1);
  assert.equal(f.narrative, false);
  assert.equal(f.genericScore, 1);
});

test("six cards are a weaker grid, and five are not a grid", () => {
  assert.equal(genericFingerprint({ cards: Array.from({ length: 6 }, () => ({ tag: "DIV", w: 300, h: 160 })) }).genericScore, 0.6);
  assert.equal(genericFingerprint({ cards: Array.from({ length: 5 }, () => ({ tag: "DIV", w: 300, h: 160 })) }).genericScore, 0);
});

test("narrative and semantic variety reduce a grid score but do not erase it", () => {
  const cards = Array.from({ length: 9 }, () => ({ tag: "DIV", w: 300, h: 160 }));
  const f = genericFingerprint({ cards, semanticKinds: 4, articleCount: 2, headingCount: 2 });
  assert.equal(f.narrative, true);
  assert.equal(f.genericScore, 0.21);
});

test("a section or article is not counted as a dashboard card", () => {
  const f = genericFingerprint({ cards: [{ tag: "SECTION", w: 400, h: 200 }, { tag: "ARTICLE", w: 400, h: 200 }] });
  assert.equal(f.gridCards, 0);
});

test("a repeated article card class on a non-narrative page is still a dashboard grid", () => {
  const cards = Array.from({ length: 9 }, () => ({ tag: "ARTICLE", className: "card", w: 300, h: 160 }));
  const f = genericFingerprint({ cards, semanticKinds: 1, articleCount: 9, headingCount: 1 });
  assert.equal(f.gridCards, 9);
  assert.equal(f.gridScore, 1);
  assert.equal(f.narrative, false);
  assert.equal(f.genericScore, 1);
});

test("a repeated article class on a narrative page stays editorial", () => {
  const cards = Array.from({ length: 8 }, () => ({ tag: "ARTICLE", className: "story", w: 397, h: 125 }));
  const f = genericFingerprint({ cards, semanticKinds: 2, articleCount: 8, headingCount: 3 });
  assert.equal(f.gridCards, 0);
  assert.equal(f.genericScore, 0);
});
