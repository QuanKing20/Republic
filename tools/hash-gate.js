"use strict";
// Determinism gate for performance work (BL-034 review, issue #65). A checkpoint comparison is only evidence if
// the career actually ran: every requested quarter was played, every requested checkpoint was recorded exactly
// once, and no inbox action or tick failed silently. The terminal quarter is always a checkpoint, even when it is
// not one of the fixed marks (a 120-quarter run once compared only q20/q60/q100, so the last 20 quarters were
// never checked).
const crypto = require("crypto");

/** the ages checked in a normal run, measured from the starting quarter */
const MARKS = [20, 60, 100, 140, 200, 400];

/** every quarter a run must record: the fixed marks it reaches, plus the requested terminal quarter */
function expectedQuarters(base, quarters, marks = MARKS) {
  const out = new Set();
  for (const m of marks) { const q = base + m; if (m > 0 && q <= base + quarters) out.add(q); }
  out.add(base + quarters);
  return [...out].sort((a, b) => a - b);
}

const hashText = t => crypto.createHash("md5").update(t).digest("hex");
const errText = e => String((e && e.message) || e).slice(0, 300);

/** an expected checkpoint is present, once, with a real hash; and nothing else was recorded as a checkpoint */
function verifyRows(rows, expected) {
  const problems = [], got = rows.map(r => r.q), seen = new Set();
  for (const r of rows) {
    if (!expected.includes(r.q)) problems.push(`unexpected checkpoint: quarter ${r.q} is not one of the requested comparisons (${expected.join(", ")})`);
    if (seen.has(r.q)) problems.push(`duplicate checkpoint: quarter ${r.q} was recorded more than once`);
    seen.add(r.q);
    if (!/^[0-9a-f]{32}$/.test(r.md5 || "")) problems.push(`invalid hash at quarter ${r.q}`);
  }
  for (const q of expected) if (!seen.has(q)) problems.push(`missing checkpoint: quarter ${q} was never recorded`);
  if (!rows.length) problems.push("no checkpoints were recorded at all");
  return problems;
}

/**
 * Play a seeded career and record the saved state at every expected quarter.
 * g is the Node harness game (or a stub with the same run() interface). Failures are collected, never swallowed:
 * an inbox action that throws or a tick that throws marks the run failed even if every hash would have matched.
 */
function runGate({ g, base = 0, quarters = 200, marks = MARKS, actions = true }) {
  const expected = expectedQuarters(base, quarters, marks);
  const rows = [], actionErrors = [], problems = [];
  const due = new Set(expected);
  let played = 0, tickError = null;

  for (let i = 1; i <= quarters; i++) {
    if (actions) {
      let items = [];
      try { items = g.run("G.inbox.filter(i=>i.st=='open').slice(0,3).map(i=>({id:i.id,opt:(i.opts[0]||{}).id}))") || []; }
      catch (e) { problems.push(`could not read the inbox at quarter ${base + i}: ${errText(e)}`); }
      for (const it of items) {
        try { g.run(`inboxAct(${JSON.stringify(it.id)},${JSON.stringify(it.opt)})`); }
        catch (e) { actionErrors.push({ q: base + i, id: it.id, option: it.opt, message: errText(e) }); }
      }
    }
    try {
      const before=g.run("G.n.q");
      if(before!==base+played)throw Error(`unexpected starting quarter ${before}; expected ${base+played}`);
      g.run("tick(1);if(G.en)G.en.seen=1");
      const after=g.run("G.n.q");
      if(after!==before+1)throw Error(`tick returned without advancing exactly one quarter: ${before} -> ${after}`);
    }
    catch (e) { tickError = { q: base + i, message: errText(e) }; break; }
    played++;
    const q = base + played;
    if (!due.has(q)) continue;
    let text = "";
    try { text = g.run("saveText()"); }
    catch (e) { problems.push(`could not serialize the game at quarter ${q}: ${errText(e)}`); }
    if (typeof text !== "string" || text.length < 2) problems.push(`the saved state at quarter ${q} is empty`);
    const meta = (() => { try { return g.run("({people:Object.keys(G.pool||{}).length,laws:G.laws.length,bills:G.bills.length,inbox:(G.inbox||[]).length,news:(G.news||[]).length})"); } catch (e) { problems.push(`could not read the game state at quarter ${q}: ${errText(e)}`); return {}; } })();
    rows.push({ q, md5: hashText(String(text || "")), chars: String(text || "").length, ...meta });
  }

  if (tickError) problems.push(`the simulation failed at quarter ${tickError.q}: ${tickError.message} (stopped after ${played} of ${quarters} quarters)`);
  if (played < quarters) problems.push(`incomplete career: ${played} of ${quarters} requested quarters were played`);
  for (const a of actionErrors) problems.push(`an inbox action failed at quarter ${a.q} (item ${a.id}, option ${JSON.stringify(a.option)}): ${a.message}`);
  problems.push(...verifyRows(rows, expected));

  return { ok: problems.length === 0, expected, rows, actionErrors, tickError, problems };
}

module.exports = { MARKS, expectedQuarters, verifyRows, runGate, hashText };
