"use strict";
// Structural fingerprint with an explicit editorial/dashboard distinction. A newspaper's <article> columns and
// <aside> rail are not dashboard cards: they carry narrative and have no repeated card class. The fingerprint is pure
// so the false-rejection investigation can be tested without a browser.

const EDITORIAL_TAGS = new Set(["ARTICLE", "SECTION", "ASIDE", "HEADER", "NAV", "MAIN"]);
const CONTENT_TAGS = new Set(["ARTICLE", "ASIDE", "FIGURE", "BLOCKQUOTE", "FORM", "DETAILS", "TABLE", "UL", "OL", "DL"]);

const tagOf = c => String((c && (c.tag || c.tagName)) || "").toUpperCase();
const classOf = c => String((c && (c.className || c.cls)) || "").trim();

function genericFingerprint({ cards = [], semanticKinds = 0, articleCount = 0, headingCount = 0, longParas = 0, portraits = 0 } = {}) {
  // A newspaper is narrative even when its paragraphs are short. Two or more articles under two or more headings is
  // an edited page, not a metric grid. Portraits and long paragraphs are independent narrative signals.
  const narrative = longParas > 0 || portraits > 0 || (articleCount >= 2 && headingCount >= 2);
  const classCounts = new Map();
  for (const c of cards) { const k = classOf(c); if (k) classCounts.set(k, (classCounts.get(k) || 0) + 1); }
  const repeatedArticleCard = c => tagOf(c) === "ARTICLE" && classOf(c) && (classCounts.get(classOf(c)) || 0) >= 6;
  // Only non-editorial blocks can form a dashboard grid. A section or article is page structure, not a card. But a
  // generic grid can be implemented as repeated <article class="card">; include that repeated class on a non-narrative
  // page, while a narrative newspaper with repeated story classes stays editorial.
  const gridCards = cards.filter(c => {
    if (!c || !(c.w > 180 && c.h > 60)) return false;
    return !EDITORIAL_TAGS.has(tagOf(c)) || (repeatedArticleCard(c) && !narrative);
  });
  const gridScore = gridCards.length >= 8 ? 1 : gridCards.length >= 6 ? 0.6 : 0;
  const genericScore = gridScore * (narrative ? 0.35 : 1) * (semanticKinds <= 3 ? 1 : 0.6);
  return {
    gridCards: gridCards.length,
    gridScore,
    narrative,
    semanticKinds,
    articleCount,
    headingCount,
    genericScore,
  };
}

function isSemanticTag(tag) { return CONTENT_TAGS.has(String(tag || "").toUpperCase()); }

module.exports = { genericFingerprint, isSemanticTag, EDITORIAL_TAGS, CONTENT_TAGS };
