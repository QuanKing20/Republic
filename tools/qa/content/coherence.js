"use strict";
// Content coherence: objective assertions about what the rendered game *says*, measured against what the
// simulation actually is. The visual audit measures pixels and boxes; this measures claims.
//
// Every rule must be able to fail and must abstain on the legitimate counterpart of the text it rejects
// (a former official may read "Your comeback"; a first-time candidate may not). An abstention is recorded,
// never assumed. Pure functions only: no DOM, no browser, no G, no rnd().

const norm = t => String(t == null ? "" : t).replace(/\s+/g, " ").trim();
const clip = (t, n = 180) => { const s = norm(t); return s.length > n ? s.slice(0, n - 1) + "\u2026" : s; };
const SEV = { blocker: 4, high: 3, medium: 2, low: 1 };
const rank = s => SEV[s] || 0;

// Facts as read from the running game: { off, cit, held, q, nm, office }.
// off >= 0 means the player holds an office now; held means they have ever been sworn in.
function careerOf(f = {}) {
  const off = Number.isInteger(f.off) ? f.off : -1, sitting = off >= 0, held = !!f.held, cit = f.cit || 0;
  return { sitting, citizen: !sitting && !!cit && !held, former: !sitting && held, out: !sitting };
}

const RX = {
  // language that presumes an earlier official career, in prose
  comeback: /\bcomebacks?\b|\brebuild(?:ing)?\b|\byour successor\b|\breturn(?:ing|ed)? to (?:public life|office)\b|\bback in office\b|\bsince you left office\b|\byour last term\b/i,
  // the same idea as a label, chip or story title: "Out of office: what now?", "· Rebuilding"
  comebackLabel: /^(?:out of office\b|rebuilding\b|comeback\b)|\u00b7\s*(?:rebuilding|comeback)\b/i,
  // present-tense claims that only a sitting official can make
  inOffice: /\byou hold (?:a|an|the) (?:seat|office)\b|\byou represent\b|\byour constituents (?:are|write|expect|want|care)\b|\byour term (?:begins|ends|expires)\b|\bin office for \d|\bawaiting your signature\b/i,
  // claims that only someone without an office can make
  noOffice: /\byou hold no office\b|\byou are a private citizen\b|\bnever held office\b|\bnobody knows your name\b|\byou have never held\b/i,
  // A failed format reaches the player with its unit still attached ("$NaNk", "null%"), so the
  // boundary has to allow one: a word-boundary regex alone read "$NaNk" as a word ending in "k".
  placeholder: /\bundefined\b|\bNaN\b|\[object Object\]|\bInfinity\b|\bnull\s*(?:%|percent\b|\$)|[$\u20ac\u00a3]\s*(?:NaN|undefined|Infinity)|(?:NaN|undefined)(?=\s*[kKmMbB%])|\bnull\b(?=\s*[kKmM%])/i,
  pct: /\d+(?:\.\d+)?\s?(?:%|percent\b|per cent\b)/i,
  measure: /\bname recognition\b|\brecognition\b|\bfavou?rabilit|\bjob approval\b|\bapproval rating\b/i,
  // a universe for the number: who was measured, or the published poll's own apparatus
  scope: /\b(?:of|among)\b[^.]{0,60}\b(?:voters|adults|electorate|district|state|nation|country|county|city|respondents|sample|residents)\b|\b(?:district|state|nation|national|country|county|city|electorate)\b[^.]{0,40}\b(?:voters|adults|sample|poll)\b|\bn\s*=\s*\d+|\bmargin\b|\u00b1|\bpoll(?:ster|ed)?\b/i,
};

// --- Concept grammar -------------------------------------------------------------------------------
// The first version of these rules was a list of literal phrases, and an independent evaluation (PR
// #110, Claude 2) measured what that costs: on eleven paraphrases the author of the phrases had never
// seen, three were caught. "get back to the statehouse" and "previous time in the legislature" say the
// same thing as "comeback" and "rebuilding"; a phrase list cannot know that, and it must not be
// presented as a semantic review.
//
// So a concept here is a claim assembled from word families that have to co-occur in one sentence,
// about the player, in the right state. Each family is deliberately small and every finding names the
// spans it matched, so a reader can audit the reading instead of trusting it.
const FAM = {
  // motion back toward an office
  back: /\bcomebacks?\b|\b(?:come|comes|coming|get|gets|getting|go|goes|going|move|moves|moving|win|wins|winning)\s+back\b|\b\w+\s+back\b(?!\s*(?:ground|room|story|section|button|control|page|panel|to (?:the )?(?:menu|top|map|list|table)))/i,
  // a tenure that already happened
  prior: /\b(?:previous|prior|former|earlier|old|last|past)\b/i,
  tenure: /\b(?:time|term|tenure|service|stint|record|years|spell)\b/i,
  // the institution a career happens in
  career: /\b(?:office|seat|statehouse|legislature|congress|capitol|public life|politics|district|senate|assembly|house|city hall|mayor(?:'s|al)? office)\b/i,
  // second person: every claim this audit reads is addressed to the player
  you: /\b(?:you|your|yours|yourself)\b/i,
  // an instruction to navigate, not a claim about a career
  navigate: /\b(?:can|could|may|might|should|must|need to|have to|will need|to)\s+(?:also\s+)?(?:return|re-?enter|go back|get back|come back)\b/i,
};

/** The sentence says the player is coming back to an office they have already held. */
function careerBack(t) {
  const s = String(t || "");
  if (/\bcomebacks?\b|\brebuild(?:ing|s)?\b|\byour successor\b|\bback in office\b|\bsince you left office\b|\byour last term\b/i.test(s)) return true;
  if (/\breturn(?:ed|ing|s)? to (?:public life|office|politics|the (?:statehouse|capitol|legislature))\b/i.test(s)) return true;
  if (!FAM.you.test(s)) return false;
  // "Time to get back to the statehouse": motion back plus the institution it returns to
  if (FAM.back.test(s) && FAM.career.test(s) && !FAM.navigate.test(s)) return true;
  // "Voters remember your previous time in the legislature": a remembered tenure
  if (FAM.prior.test(s) && FAM.tenure.test(s) && FAM.career.test(s)) return true;
  return false;
}

// A present-tense claim that only a sitting official makes, framed on the player rather than merely
// mentioning an office: "your district office can answer questions" is a service, not a claim.
const SELF_OFFICE = [
  /\byou\s+(?:also\s+|now\s+|currently\s+|already\s+|still\s+)?(?:serve|serves|sit|represent|answer|hold|chair|lead|sponsor|vote|preside)\b/i,
  /\byour\s+(?:district'?s?\s+|state'?s?\s+)?(?:member|representative|senator|delegate|seat|constituents?)\b/i,
  /\b(?:as|in)\s+your\s+(?:role|capacity)\b/i,
];
/** The same sentence is negated: "you hold no office" is the opposite claim and belongs to the other rule. */
function negated(t) {
  return /\b(?:hold|holds|holding)\s+(?:no|any)\b|\bno office\b|\bnot\b[^.;]{0,24}\b(?:office|seat)\b|\bnever\s+(?:held|serve|served|hold)\b/i.test(String(t || ""));
}
function officeClaim(t) {
  const s = String(t || "");
  if (RX.inOffice.test(s)) return true;
  if (negated(s)) return false;
  return SELF_OFFICE.some(rx => rx.test(s));
}
/** The player is told they hold nothing, in any of the ways a template says it. */
function noOfficeClaim(t) {
  const s = String(t || "");
  if (RX.noOffice.test(s)) return true;
  return /\bno longer\s+(?:hold|holding|in office)\b|\b(?:not|never)\s+(?:currently\s+)?(?:hold(?:ing)?|hav(?:e|ing))\s+(?:any\s+)?(?:office|seat)\b|\bhold(?:s|ing)?\s+no\s+(?:office|seat)\b|\bout of office entirely\b/i.test(s);
}

// A label is short and does not end a sentence: a chip, a story title, a caption. A sentence that
// says "no job approval is measured while out of office" is a true statement about the player's
// situation, not a claim that they are returning, so prose and labels are judged apart.
const isLabel = t => { const s = norm(t); return s.length > 0 && s.length <= 70 && !/\.$/.test(s); };

const RULES = [
  {
    id: "career.never-held-comeback",
    severity: "high",
    applies: c => c.citizen,
    watches: "special-case never held office",
    why: "A player who has never held office cannot be coming back, rebuilding an official career, or have a successor. The owner reported this exact mislabeling (PT-005).",
    expect: "copy for a first-time candidate describes building a base, not returning to one",
    hit: t => !isLabel(t) && careerBack(t),
    allowed: c => c.former,
    allowedNote: "a former official may read comeback language; the same text is legitimate there",
  },
  {
    id: "career.never-held-office-label",
    severity: "high",
    applies: c => c.citizen,
    watches: "special-case never held office",
    why: "The screen labels a first-time candidate as out of office or rebuilding: a story title, a category chip or a caption. A label is what the player uses to name their own situation (PT-005).",
    expect: "the label names the work in front of them (a first campaign, a base), not a career they have not had",
    hit: t => isLabel(t) && RX.comebackLabel.test(t),
    allowed: c => c.former,
    allowedNote: "the same title and chip are correct for a former official",
  },
  {
    id: "career.out-of-office-office-claim",
    severity: "high",
    applies: c => c.out,
    watches: "out of office",
    why: "While the player holds no office the screen must not claim they do: present-tense office language is false and contradicts the header and the state.",
    expect: "an out-of-office screen describes the work of getting back, not a seat the player does not hold",
    hit: t => officeClaim(t),
    // a newspaper article on the press panel quotes what was written at the time; the audit reads
    // claims, not archives, and records the abstention instead of dropping the block
    skip: b => !!b.quote,
    allowed: c => c.sitting,
    allowedNote: "a sitting official may read the same sentence, so the rule is conditional on the state, not on the words",
  },
  {
    id: "career.in-office-no-office-claim",
    severity: "high",
    applies: c => c.sitting,
    watches: "in office",
    why: "A sitting official must never be told they hold no office or that nobody knows their name; that is the citizen screen leaking into a career.",
    expect: "an officeholder's screen speaks about the office they hold",
    hit: t => noOfficeClaim(t),
    allowed: c => c.out,
    allowedNote: "the same sentence is correct for a private citizen",
  },
  {
    id: "number.unscoped-measure",
    severity: "low",
    applies: () => true,
    watches: "any state",
    why: "The owner reported (PT-004) that recognition figures arrive without a denominator, so a player cannot tell who was measured. A percentage of a named universe is attributable; a bare percentage is fabricated precision.",
    expect: "every recognition, favorability or approval figure names the voters it was measured among",
    hit: t => RX.pct.test(t) && RX.measure.test(t) && !RX.scope.test(t),
    allowed: () => true,
    allowedNote: "a figure with a universe or a published poll's sample passes; there is no state exception",
  },
  {
    id: "text.placeholder",
    severity: "high",
    applies: () => true,
    watches: "any state",
    why: "A placeholder reached the player: undefined, NaN, Infinity or [object Object] is a defect in the code path that wrote the text, not a design choice.",
    expect: "no screen shows a JavaScript value that failed to format",
    hit: t => RX.placeholder.test(t),
    allowed: () => false,
  },
];

const MIN_SCREEN = 160;
const EMPTY_RULE = {
  id: "content.empty-screen",
  severity: "medium",
  why: "A main workspace that renders almost nothing gives the player no state, no explanation and no next step (project rule: empty states must show baseline facts).",
  expect: "the screen explains the state and offers the next act, or the tab is not offered",
};

const MIN_DUP = 45;
// A record is one list item, table row, article, order row or card. Two different records that each
// say the same thing (two executive orders with the same legal basis; two stories that both logged
// the same outcome) are data, not a template printed twice, so duplication is judged inside a record.
// Repetition ACROSS records is measured separately (repeatAcrossRecords) and reported, not gated.
function duplicateSentences(blocks) {
  const seen = new Map(), out = [];
  const consider = (text, box, where, tag) => {
    const t = norm(text);
    if (t.length < MIN_DUP) return;
    const key = box + "\u0000" + t.toLowerCase();
    if (seen.has(key)) out.push({ text: clip(t), where: seen.get(key), also: where, box, same: seen.get(key).tag === tag });
    else seen.set(key, { where, tag });
  };
  for (const b of blocks || []) {
    const box = b.box == null ? "root" : String(b.box), tag = b.tag || "block";
    // whole blocks first, then sentences inside a block, so a repeated paragraph and a
    // repeated sentence inside one paragraph are both found
    consider(b.text, box, tag, tag);
    const parts = String(b.text || "").split(/(?<=[.!?])\s+/);
    if (parts.length > 1) for (const s of parts) consider(s, box, tag + " sentence", tag);
  }
  return out;
}

/** A sentence that appears in two or more different records on one screen: the repetition measure, not a finding. */
function repeatAcrossRecords(blocks) {
  const at = new Map();
  for (const b of blocks || []) {
    const box = b.box == null ? "root" : String(b.box);
    for (const s of String(b.text || "").split(/(?<=[.!?])\s+/)) {
      const t = norm(s);
      if (t.length < MIN_DUP) continue;
      const k = t.toLowerCase();
      if (!at.has(k)) at.set(k, { text: clip(t), boxes: new Set() });
      at.get(k).boxes.add(box);
    }
  }
  return [...at.values()].filter(x => x.boxes.size > 1).map(x => ({ text: x.text, records: x.boxes.size })).sort((a, b) => b.records - a.records);
}

function repeatRule() {
  return {
    id: "content.repeat-sentence",
    severity: "medium",
    why: "The same sentence is rendered twice on one screen. Repetition of this kind is never an emphasis choice: it is a template written in two places (PT-005, PT-007, PT-013).",
    expect: "each sentence appears once; a panel that repeats itself is merged or given the sentence only once",
  };
}

/**
 * One screen of the real game: { screen, state, facts, blocks:[{tag,text,cls}] }.
 * Returns findings that are already actionable (screen, state, the exact text).
 */
function checkScreen(input) {
  const sc = input || {}, facts = sc.facts || {}, blocks = sc.blocks || [];
  const c = careerOf(facts), findings = [], skipped = [];
  const text = blocks.map(b => norm(b.text)).filter(Boolean).join(" ");
  for (const r of RULES) {
    if (!r.applies(c)) continue;
    for (const b of blocks) {
      const t = norm(b.text);
      if (!t || !r.hit(t)) continue;
      // only text that would otherwise have been a finding is recorded as an abstention
      if (r.skip && r.skip(b)) { skipped.push({ check: r.id, screen: sc.screen, state: sc.state, text: clip(t), reason: "quoted coverage, not a live claim" }); continue; }
      findings.push({
        check: r.id, severity: r.severity, screen: sc.screen, state: sc.state,
        text: clip(t), why: r.why, expect: r.expect,
        control: r.allowed ? (r.allowed(c) ? "allowed-in-this-state" : "not-applicable") : "none",
        facts: { off: facts.off, cit: facts.cit || 0, held: !!facts.held },
      });
    }
  }
  if (text.length < MIN_SCREEN) {
    findings.push({
      check: EMPTY_RULE.id, severity: EMPTY_RULE.severity, screen: sc.screen, state: sc.state,
      text: clip(text) || "(nothing rendered)", why: EMPTY_RULE.why, expect: EMPTY_RULE.expect,
      control: "none", facts: { off: facts.off, cit: facts.cit || 0, held: !!facts.held },
    });
  }
  for (const d of duplicateSentences(blocks)) {
    const r = repeatRule();
    // A story card prints its latest update as a paragraph and again as the last entry of its own
    // record list. That is a summary and a history, not a template printed twice, so the echo is
    // recorded; the same sentence twice in the same role is the defect.
    if (!d.same) { skipped.push({ check: r.id, screen: sc.screen, state: sc.state, text: d.text, reason: "summary echo: a paragraph repeating a list entry" }); continue; }
    findings.push({
      check: r.id, severity: r.severity, screen: sc.screen, state: sc.state,
      text: d.text, why: r.why, expect: r.expect, control: "none",
      repeatedIn: [d.where, d.also], sameRole: true,
      facts: { off: facts.off, cit: facts.cit || 0, held: !!facts.held },
    });
  }
  findings.skipped = skipped;
  return findings;
}

/** Stable identity for a finding across runs: the same claim on the same screen is one finding. */
function findingKey(f) {
  return [f.check, f.state, f.screen, clip(f.text, 60)].join("|");
}

/** Per-screen measurements, reported even when nothing is wrong (coverage, not a pass). */
function screenMetrics(blocks) {
  const list = (blocks || []).map(b => norm(b.text)).filter(Boolean);
  const joined = list.join(" ");
  const words = joined.toLowerCase().match(/[a-z0-9']+/g) || [];
  return {
    blocks: list.length, chars: joined.length, words: words.length,
    distinctWords: new Set(words).size,
    duplicateSentences: duplicateSentences(blocks).length,
    repeatAcrossRecords: repeatAcrossRecords(blocks).length,
  };
}

/** For each tab, how much of the text is shared between two career states (identical block share). */
function stateContainment(a, b) {
  const set = l => new Set((l || []).map(x => norm(x.text)).filter(t => t.length >= 12));
  const A = set(a), B = set(b);
  if (!A.size || !B.size) return null;
  let same = 0;
  for (const t of A) if (B.has(t)) same++;
  return { shared: same, of: A.size, share: +(same / A.size).toFixed(3) };
}

/**
 * Inline fragments (small, span, b, em, time, label) carried most of the numbers, captions and
 * labels the prose rules never read. They are short and frequently assembled from values, so they
 * are where an unread value or a stray entity actually reaches the player.
 */
const LEFTOVER = /\b(undefined|NaN|Infinity|\[object Object\])\b|\{\{|\$\{|%[sd]\b|&(?:amp|lt|gt|quot|nbsp);/;
function inlineHygiene(items, sc) {
  const s = sc || {}, out = [];
  for (const it of items || []) {
    const t = norm(it.text);
    const m = t && t.match(LEFTOVER);
    if (!m) continue;
    out.push({
      check: "inline.leftover", severity: "medium", screen: s.screen, state: s.state,
      text: clip(t, 90) + " <" + it.tag + (it.cls ? " " + it.cls : "") + ">",
      why: "A value that was never read into words, or markup that was never decoded, reaches the player as content: \u201c" + m[0] + "\u201d.",
      expect: "A missing value needs a sentence, not a placeholder; entities are decoded by the browser, so seeing one means it was escaped twice.",
      control: "none", facts: { off: (s.facts || {}).off, cit: (s.facts || {}).cit || 0, held: !!((s.facts || {}).held) },
    });
  }
  return out;
}
module.exports = { RULES, EMPTY_RULE, careerOf, checkScreen, findingKey, screenMetrics, duplicateSentences, repeatAcrossRecords, stateContainment, inlineHygiene, LEFTOVER, rank, norm, clip, isLabel, MIN_SCREEN, MIN_DUP, careerBack, officeClaim, noOfficeClaim, RX };
