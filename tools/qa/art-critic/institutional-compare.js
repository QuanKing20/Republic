"use strict";
// Pure bookkeeping for the institutional Qwen comparisons. The model sees positions A/B; this module maps them to
// identities and requires the same answer in reversed order. "abstain" is a valid answer when the evidence is not
// enough, and is never repaired into a winner.
function parseFamilyAnswer(text) {
  if (typeof text !== "string") return { ok: false, error: "empty answer" };
  let s = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  try {
    const o = JSON.parse(s);
    const winner = String(o.winner || "").toLowerCase();
    if (!["a", "b", "tie", "abstain"].includes(winner)) return { ok: false, error: "winner not A/B/tie/abstain" };
    const confidence = Number(o.confidence);
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) return { ok: false, error: "confidence out of range" };
    const reasons = Array.isArray(o.reasons) ? o.reasons.filter(r => typeof r === "string").slice(0, 4) : [];
    return { ok: true, winner, confidence, reasons };
  } catch (e) { return { ok: false, error: "invalid JSON: " + e.message }; }
}

function identityWinner(firstId, secondId, winner) {
  const w = String(winner).toLowerCase();
  if (w === "tie" || w === "abstain") return w;
  return w === "a" ? firstId : secondId;
}

function summarizeFamily(calls) {
  const byPair = new Map();
  for (const c of calls) {
    const row = byPair.get(c.pair) || { pair: c.pair, family: c.family, expected: c.expected, runs: [], consistent: null,
      identity: null, actualWins: 0, badWins: 0, abstained: 0, ties: 0 };
    if (!c.answer.ok) { row.abstained++; row.runs.push({ order: c.order, abstained: true, error: c.answer.error }); }
    else if (c.answer.winner === "abstain") { row.abstained++; row.runs.push({ order: c.order, abstained: true, reason: "model abstained" }); }
    else {
      const id = identityWinner(c.order[0], c.order[1], c.answer.winner);
      row.runs.push({ order: c.order, winner: c.answer.winner, identity: id, confidence: c.answer.confidence, reasons: c.answer.reasons });
      if (id === "tie") row.ties++;
      else if (id === c.expected) row.actualWins++;
      else row.badWins++;
    }
    byPair.set(c.pair, row);
  }
  for (const row of byPair.values()) {
    const valid = row.runs.filter(r => !r.abstained);
    if (valid.length === 2) {
      row.consistent = valid[0].identity === valid[1].identity;
      row.identity = row.consistent ? valid[0].identity : null;
    }
  }
  const rows = [...byPair.values()];
  const valid = calls.filter(c => c.answer.ok && c.answer.winner !== "abstain");
  const firstA = valid.filter(c => c.answer.winner === "a").length;
  return {
    pairs: rows,
    runs: calls.length,
    answered: valid.length,
    abstained: calls.filter(c => !c.answer.ok || c.answer.winner === "abstain").length,
    consistentPairs: rows.filter(r => r.consistent === true).length,
    inconsistentPairs: rows.filter(r => r.consistent === false).length,
    actualCorrectPairs: rows.filter(r => r.consistent === true && r.identity === r.expected).length,
    badWinnerPairs: rows.filter(r => r.badWins > 0).length,
    positionBias: valid.length ? Math.round((firstA / valid.length) * 1000) / 1000 : null,
  };
}

module.exports = { parseFamilyAnswer, identityWinner, summarizeFamily };
