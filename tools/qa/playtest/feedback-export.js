#!/usr/bin/env node
"use strict";
// ---------------------------------------------------------------------------
// REPUBLIC playtest export checker.
//
//   node tools/qa/playtest/feedback-export.js --kind=feedback --check  file.json
//   node tools/qa/playtest/feedback-export.js --kind=feedback --summary file.json
//   node tools/qa/playtest/feedback-export.js --kind=art      --check  file.json
//   node tools/qa/playtest/feedback-export.js --kind=art      --summary file.json
//
// --check reads the file the tester exported and says whether it is a valid
//         review file. It prints one JSON line and exits 1 on any error.
// --summary prints a short markdown table that can be pasted into an issue.
//
// The checker is the second half of the privacy promise the form makes: the
// form leaves notes out unless the tester opts in, and this checker refuses a
// file whose keys are not on the list or whose free text looks like an e-mail
// address, a home folder, a phone number or a link with a parameter.
// ---------------------------------------------------------------------------
const fs = require("fs");
const path = require("path");
const M = require(path.join(__dirname, "..", "..", "..", "QA", "playtest", "model.js"));

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

function onlyKeys(obj, allowed, where, errors) {
  Object.keys(obj).forEach((k) => {
    if (!allowed.includes(k)) errors.push(where + "." + k + " is not an allowed field");
  });
}

function scanText(value, where, errors) {
  if (typeof value !== "string") return;
  M.PRIVATE.forEach((p) => {
    if (p.re.test(value)) errors.push(where + " looks like private data (" + p.id + "); remove it");
  });
}

function checkHeader(doc, schema, top, errors) {
  if (!isObj(doc)) { errors.push("the file is not a JSON object"); return false; }
  onlyKeys(doc, top, "export", errors);
  if (doc.schema !== schema) errors.push("schema must be " + schema);
  if (typeof doc.at !== "string" || !TIME.test(doc.at)) errors.push("at must be an ISO UTC time like 2026-12-14T22:40:00Z");
  if (doc.consent !== true) errors.push("consent must be true; an unconsented file is not accepted");
  return true;
}

function validateFeedback(doc) {
  const errors = [];
  const S = M.FEEDBACK_SCHEMA;
  if (!checkHeader(doc, S.schema, S.top, errors)) return { ok: false, errors, warnings: [] };

  // session: fixed choices only.
  if (doc.session !== undefined) {
    if (!isObj(doc.session)) errors.push("session must be an object");
    else {
      onlyKeys(doc.session, S.session, "session", errors);
      M.SESSION.forEach((f) => {
        const v = doc.session[f.id];
        if (v === undefined || v === null) return;
        if (!f.options.includes(v)) errors.push("session." + f.id + " must be one of: " + f.options.join(", "));
      });
    }
  }

  // areas: exactly the six, each with its three statements and a value 0..5.
  if (!isObj(doc.areas)) errors.push("areas must be an object");
  else {
    onlyKeys(doc.areas, S.areas, "areas", errors);
    M.SECTIONS.forEach((s) => {
      const list = doc.areas[s.id];
      if (!Array.isArray(list)) { errors.push("areas." + s.id + " must be a list"); return; }
      const seen = new Set();
      list.forEach((row, i) => {
        const where = "areas." + s.id + "[" + i + "]";
        if (!isObj(row)) { errors.push(where + " must be an object"); return; }
        onlyKeys(row, ["id", "v"], where, errors);
        const want = s.statements.map((x) => x.id);
        if (!want.includes(row.id)) errors.push(where + ".id is not a statement of " + s.id);
        if (seen.has(row.id)) errors.push(where + ".id is repeated");
        seen.add(row.id);
        if (!Number.isInteger(row.v) || row.v < 0 || row.v > 5) errors.push(where + ".v must be a whole number from 0 (not seen) to 5");
      });
      s.statements.forEach((st) => {
        if (!seen.has(st.id)) errors.push("areas." + s.id + " is missing " + st.id);
      });
    });
  }

  // biggest: the one problem, with a fixed area and severity.
  if (doc.biggest !== undefined && doc.biggest !== null) {
    if (!isObj(doc.biggest)) errors.push("biggest must be an object or null");
    else {
      onlyKeys(doc.biggest, S.bigKeys, "biggest", errors);
      if (doc.biggest.area !== null && !S.areas.includes(doc.biggest.area)) errors.push("biggest.area is not one of the six areas");
      if (doc.biggest.severity !== null && !M.SEVERITY.some((x) => x.id === doc.biggest.severity)) errors.push("biggest.severity must be blocks, annoys or small");
      if (doc.biggest.note !== null && doc.biggest.note !== undefined) {
        if (typeof doc.biggest.note !== "string") errors.push("biggest.note must be text or null");
        else if (doc.biggest.note.length > S.noteMax) errors.push("biggest.note is longer than " + S.noteMax + " characters");
        else scanText(doc.biggest.note, "biggest.note", errors);
      }
    }
  }

  // notes: null, or one optional text per area.
  if (doc.notes !== undefined && doc.notes !== null) {
    if (!isObj(doc.notes)) errors.push("notes must be an object or null");
    else {
      onlyKeys(doc.notes, S.areas, "notes", errors);
      Object.keys(doc.notes).forEach((k) => {
        const v = doc.notes[k];
        if (v === null) return;
        if (typeof v !== "string") { errors.push("notes." + k + " must be text or null"); return; }
        if (v.length > S.noteMax) errors.push("notes." + k + " is longer than " + S.noteMax + " characters");
        scanText(v, "notes." + k, errors);
      });
    }
  }

  return { ok: errors.length === 0, errors, warnings: [] };
}

function validateArt(doc) {
  const errors = [];
  const S = M.ART_SCHEMA;
  if (!checkHeader(doc, S.schema, S.top, errors)) return { ok: false, errors, warnings: [] };
  if (!Array.isArray(doc.verdicts)) { errors.push("verdicts must be a list"); return { ok: false, errors, warnings: [] }; }
  const seen = new Set();
  doc.verdicts.forEach((row, i) => {
    const where = "verdicts[" + i + "]";
    if (!isObj(row)) { errors.push(where + " must be an object"); return; }
    onlyKeys(row, S.rowKeys, where, errors);
    const cap = M.CAPTURES.find((c) => c.screen === row.screen);
    if (!cap) { errors.push(where + ".screen is not one of the reviewed screens"); return; }
    if (seen.has(row.screen)) errors.push(where + ".screen is repeated");
    seen.add(row.screen);
    if (row.scene !== (cap.scene || null)) errors.push(where + ".scene does not match the reviewed screen");
    if (row.asset !== (cap.asset || null)) errors.push(where + ".asset does not match the reviewed picture");
    if (!M.VERDICTS.some((v) => v.id === row.verdict)) errors.push(where + ".verdict must be keep, hold or new");
    if (row.note !== null && row.note !== undefined) {
      if (typeof row.note !== "string") errors.push(where + ".note must be text or null");
      else if (row.note.length > S.noteMax) errors.push(where + ".note is longer than " + S.noteMax + " characters");
      else scanText(row.note, where + ".note", errors);
    }
  });
  return { ok: errors.length === 0, errors, warnings: [] };
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

function summariseFeedback(doc) {
  const out = [];
  out.push("| Area | Score (1–5) | Not seen | Notes |");
  out.push("|---|---|---|---|");
  M.SECTIONS.forEach((s) => {
    const list = (doc.areas && doc.areas[s.id]) || [];
    const scored = list.filter((r) => r.v > 0).map((r) => r.v);
    const unseen = list.filter((r) => r.v === 0).length;
    const m = mean(scored);
    const note = doc.notes && doc.notes[s.id] ? doc.notes[s.id].replace(/\|/g, "/") : "";
    out.push("| " + s.name + " | " + (m == null ? "—" : m.toFixed(2)) + " | " + unseen + "/" + list.length + " | " + note + " |");
  });
  const b = doc.biggest || {};
  out.push("");
  out.push("First problem: " + (b.area || "—") + " · " + (b.severity || "—") + (b.note ? " · " + b.note : ""));
  if (doc.session) {
    const facts = M.SESSION.map((f) => f.id + "=" + (doc.session[f.id] || "—")).join(", ");
    out.push("Session: " + facts);
  }
  return out.join("\n");
}

function summariseArt(doc) {
  const out = ["| Screen | Verdict | Note |", "|---|---|---|"];
  (doc.verdicts || []).forEach((r) => {
    const v = M.VERDICTS.find((x) => x.id === r.verdict);
    out.push("| " + r.screen + " | " + (v ? v.t : r.verdict) + " | " + (r.note ? r.note.replace(/\|/g, "/") : "") + " |");
  });
  if ((doc.verdicts || []).length === 0) out.push("| — | none | — |");
  return out.join("\n");
}

// ---- CLI ------------------------------------------------------------------
if (require.main === module) {
  const arg = (n) => { const a = process.argv.find((x) => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
  const kind = arg("kind") || "feedback";
  const file = process.argv.slice(2).find((x) => !x.startsWith("--"));
  if (!file) {
    console.error("use --kind=feedback|art --check|--summary <file.json>");
    process.exit(2);
  }
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    console.log(JSON.stringify({ ok: false, errors: ["not valid JSON: " + e.message], warnings: [] }));
    process.exit(1);
  }
  const valid = kind === "art" ? validateArt(doc) : validateFeedback(doc);
  if (process.argv.includes("--summary")) {
    if (!valid.ok) { console.error("not valid:\n" + valid.errors.join("\n")); process.exit(1); }
    console.log(kind === "art" ? summariseArt(doc) : summariseFeedback(doc));
  } else {
    console.log(JSON.stringify(valid));
    if (!valid.ok) process.exit(1);
  }
}

module.exports = { validateFeedback, validateArt, summariseFeedback, summariseArt };
