"use strict";
// Pure comparison bookkeeping shared by the local-Qwen runner and the tests. A model's answer is about positions
// ("A" or "B"); this module turns it into an identity winner, then checks the same pair in reversed order. A model
// that changes its winner when the images swap is not a reliable critic, and an identical pair must be a tie.

function parseAnswer(text) {
  if (typeof text !== "string") return { ok: false, error: "empty answer" };
  let s = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  try {
    const o = JSON.parse(s);
    const winner = String(o.winner || "").toUpperCase();
    if (!["A", "B", "TIE"].includes(winner)) return { ok: false, error: "winner not A/B/tie" };
    const confidence = Number(o.confidence);
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) return { ok: false, error: "confidence out of range" };
    const reasons = Array.isArray(o.reasons) ? o.reasons.filter(r => typeof r === "string").slice(0, 4) : [];
    return { ok: true, winner: winner === "TIE" ? "tie" : winner, confidence, reasons };
  } catch (e) { return { ok: false, error: "invalid JSON: " + e.message }; }
}

// firstId/secondId are the identities in the order the images were shown.
function identityWinner(firstId, secondId, winner) {
  if (winner === "tie") return "tie";
  return winner === "A" ? firstId : secondId;
}

// calls: [{pair, order:["a","b"]|[b,a], answer:{ok,winner,...}}]
function summarize(calls) {
  const byPair = new Map();
  for (const c of calls) {
    const key = c.pair;
    const row = byPair.get(key) || { pair: key, runs: [], consistent: null, identity: null, abstained: 0 };
    if (!c.answer.ok) { row.abstained++; row.runs.push({ order: c.order, abstained: true, error: c.answer.error }); }
    else {
      const id = identityWinner(c.order[0], c.order[1], c.answer.winner);
      row.runs.push({ order: c.order, winner: c.answer.winner, identity: id, confidence: c.answer.confidence, reasons: c.answer.reasons });
    }
    byPair.set(key, row);
  }
  for (const row of byPair.values()) {
    const valid = row.runs.filter(r => !r.abstained);
    if (valid.length === 2) {
      row.consistent = valid[0].identity === valid[1].identity;
      row.identity = row.consistent ? valid[0].identity : null;
    }
  }
  const valid = calls.filter(c => c.answer.ok);
  const firstA = valid.filter(c => c.answer.winner === "A").length;
  return {
    pairs: [...byPair.values()],
    runs: calls.length,
    answered: valid.length,
    abstained: calls.length - valid.length,
    consistentPairs: [...byPair.values()].filter(r => r.consistent === true).length,
    inconsistentPairs: [...byPair.values()].filter(r => r.consistent === false).length,
    positionBias: valid.length ? Math.round((firstA / valid.length) * 1000) / 1000 : null,
  };
}

module.exports = { parseAnswer, identityWinner, summarize };
