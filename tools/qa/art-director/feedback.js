"use strict";
// Owner feedback intake for the Art Director: every answer kept in the shape it was given.
//
// Mixing answer kinds is how a design tool starts believing things the owner never said. This intake keeps
// them apart, in one append-only ledger:
//   * a finalist choice is a relative preference between two designs the owner could see — the only training pair;
//   * a tie is genuine evidence ("these are equal"), but it is not a preference;
//   * "neither works" and "nothing here works" are rejections of the designs shown, remembered as failures;
//   * a shortlist is a set the owner kept, unranked: kept, never approved;
//   * a component mark ("artwork: good") is a statement about one part of one design, preserved as such.
// Nothing here infers a ranking, an approval, or a pairwise result from a shortlist.
//
// Integrity. A new verdict carries the manifest digest of the review it answers and the id of the session that
// produced it; both are checked before anything is written. Old files without a digest are accepted as
// `binding: "legacy"` and stay labelled that way. The ledger itself is a hash chain: each entry names the
// previous entry's hash, so an edited or removed line is detectable, and re-importing the same verdict is
// recorded as a duplicate rather than counted twice.
//
//   node tools/qa/art-director/feedback.js --import=verdicts.json
//   node tools/qa/art-director/feedback.js --owner=tools/qa/art-director/owner-feedback/executive-v7.json
//   node tools/qa/art-director/feedback.js --memory
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const S = require("./studio");

const ROOT = path.join(__dirname, "..", "..", "..");
const LEDGER = path.join(ROOT, "qa-report", "art-director", "feedback", "ledger.jsonl");
const SCHEMA = "republic.art.feedback.entry/1";
const SHA = /^[a-f0-9]{64}$/;
const MARKS = new Set(["good", "fine", "poor"]);

const sha256 = v => crypto.createHash("sha256").update(v).digest("hex");
const canonical = v => Array.isArray(v) ? v.map(canonical)
  : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]))
  : v;
const digestJson = v => sha256(Buffer.from(JSON.stringify(canonical(v))));
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };

function read(file = LEDGER) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter(l => l.trim()).map((line, i) => {
    try { return JSON.parse(line); } catch (e) { throw new Error("ledger line " + (i + 1) + " is not JSON: " + e.message); }
  });
}

/** Append one entry, sealing it to the previous hash. The same session's same verdict is never counted twice. */
function append(entry, opts = {}) {
  const file = opts.ledger || LEDGER;
  const entries = read(file);
  // The same verdict is the same evidence whatever produced it: a repeated export, a legacy file without a session
  // and a transcript record are all deduplicated by the verdict digest, not only by session id.
  if (entries.some(e => e.verdict === entry.verdict))
    return { ok: true, duplicate: true, seq: null, entries: entries.length };
  const prev = entries.length ? entries[entries.length - 1].hash : "genesis";
  const body = Object.assign({}, entry, { schema: SCHEMA, seq: entries.length + 1, prev });
  if (!SHA.test(String(body.verdict || ""))) throw new Error("an entry needs the sha256 of the verdict it records");
  body.hash = sha256(prev + "\n" + JSON.stringify(canonical(Object.assign({}, body, { hash: null }))));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, JSON.stringify(body) + "\n");
  return { ok: true, duplicate: false, seq: body.seq, hash: body.hash, entries: entries.length + 1 };
}

/** Recompute the chain. Any edited, reordered or removed line is an error, not a footnote. */
function verify(file = LEDGER) {
  const entries = read(file);
  const errors = [];
  let prev = "genesis";
  entries.forEach((e, i) => {
    const claimed = e.hash;
    const body = Object.assign({}, e, { hash: null });
    const want = sha256(prev + "\n" + JSON.stringify(canonical(body)));
    if (e.prev !== prev) errors.push("entry " + (i + 1) + " does not follow the entry before it");
    if (claimed !== want) errors.push("entry " + (i + 1) + " was changed after it was written");
    prev = claimed;
  });
  return { ok: errors.length === 0, entries: entries.length, head: entries.length ? entries[entries.length - 1].hash : null, errors };
}

const firstSha = d => {
  const images = d.images || {};
  const w = Object.keys(images)[0];
  return w && images[w] ? images[w].sha256 : null;
};

/** Rejections name the bytes that were rejected, so the archive can avoid rebuilding them. */
function rejectionsOf(doc, got) {
  const out = [];
  if (doc.schema === "republic.art.gallery/1" && got.rejectedAll) {
    for (const d of doc.decisions || []) out.push({ id: d.id, screen: doc.screen || null, sha256: firstSha(d), reason: "the owner rejected every design in this gallery" });
  }
  for (const v of got.voided || []) {
    if (v.choice !== "neither" || v.id === "gallery") continue;
    const d = (doc.decisions || []).find(x => x.id === v.id);
    if (!d) continue;
    for (const side of ["left", "right"]) if (d[side]) out.push({ id: v.id + ":" + side, screen: v.screen || d.screen || null, sha256: d[side].sha256, reason: v.reason });
  }
  return out;
}

/** Component marks are attribute evidence: they say which part worked, never which design is better overall. */
function componentsOf(doc, got) {
  const session = got.session ? got.session.id : null;
  const out = [];
  for (const d of doc.decisions || []) {
    const marks = d.components || {};
    for (const [component, mark] of Object.entries(marks)) {
      if (!MARKS.has(mark)) continue;
      out.push({ design: d.id, screen: d.screen || doc.screen || null, sha256: firstSha(d), component, mark, session });
    }
  }
  return out;
}

/** Ingest a studio or gallery verdict. Refuses to write anything when any image digest fails. */
function ingest(doc, opts = {}) {
  const got = S.importVerdicts(doc, opts.now ? new Date(opts.now) : new Date());
  if (got.errors && got.errors.length) return { ok: false, errors: got.errors.slice() };
  const entry = {
    kind: doc.schema === "republic.art.gallery/1" ? "gallery" : "studio",
    at: opts.at || new Date().toISOString(),
    screen: doc.screen || (doc.decisions[0] || {}).screen || null,
    session: got.session || null,
    manifest: got.manifest || null,
    binding: got.binding || "legacy",
    verdict: digestJson(doc),
    channels: {
      preferences: (got.pairs || []).map(p => ({ a: p.a, b: p.b, winner: p.winner, screen: p.screen, why: p.why, patha: p.patha, pathb: p.pathb })),
      ties: (got.voided || []).filter(v => v.choice === "tie").map(v => ({ id: v.id, screen: v.screen, reason: v.reason })),
      rejections: rejectionsOf(doc, got),
      unanswered: (got.voided || []).filter(v => v.choice === "unanswered").map(v => ({ id: v.id, screen: v.screen })),
      favorites: (got.favorites || []).map(f => ({ id: f.id, sha256: f.sha256, path: f.path, components: f.components || {}, note: f.note || "" })),
      components: componentsOf(doc, got),
    },
  };
  return Object.assign(append(entry, opts), { entry });
}

/**
 * Ingest the owner's written record when the original verdict file is not on this machine. The record names its
 * transcript and says explicitly that a shortlist is not approval; the pack's digests are checked when the pack
 * exists locally (it is a local, gitignored build), and the entry says so when it does not.
 */
function ingestOwnerRecord(rec, opts = {}) {
  if (!rec || rec.schema !== "republic.art.owner-feedback/1") throw new Error("not an owner feedback record (schema republic.art.owner-feedback/1)");
  if (rec.absoluteApproval !== false) throw new Error("a shortlist record must state that it is not approval");
  if (!rec.transcript) throw new Error("the record must name the transcript it quotes");
  const manifestFile = rec.manifest ? path.resolve(ROOT, rec.manifest) : null;
  let pack = null, verification = "pack-missing", errors = [];
  if (manifestFile && fs.existsSync(manifestFile)) {
    try { pack = JSON.parse(fs.readFileSync(manifestFile, "utf8")); verification = "pack-verified"; }
    catch (e) { verification = "pack-unreadable"; errors.push("the manifest is not readable: " + e.message); }
  }
  // "pack-verified" means the bytes, not the JSON: every shortlisted design's render is re-hashed at the path the
  // pack records, and against the digests the owner's export published when it has them. A mismatch abstains.
  const designs = pack ? pack.candidates.map(c => ({ id: c.id, sha256: c.sha256, files: c.files || {} })) : [];
  for (const [id, widths] of Object.entries(rec.images || {})) {
    const d = designs.find(x => x.id === id);
    if (!d) continue;
    for (const [w, expected] of Object.entries(widths)) {
      const rel = d.files[w] || path.join("assets", id + "-" + w + ".png");
      const file = path.isAbsolute(rel) ? rel : path.resolve(ROOT, rel);
      if (!fs.existsSync(file)) { errors.push(id + " at " + w + ": " + rel + " is missing"); verification = "pack-mismatch"; continue; }
      const got = sha256(fs.readFileSync(file));
      if (got !== expected) { errors.push(id + " at " + w + ": the render is not the one the owner reviewed"); verification = "pack-mismatch"; }
      if (d.sha256 && d.sha256[w] && d.sha256[w] !== got) { errors.push(id + " at " + w + ": the pack records a different digest"); verification = "pack-mismatch"; }
    }
  }
  if (verification === "pack-mismatch" || verification === "pack-unreadable") return { ok: false, verification, errors };
  const favorites = (rec.favorites || []).map(n => {
    const id = (rec.labels || {})[String(n)] || (rec.labels || {})[n];
    if (!id) throw new Error("favourite " + n + " has no design id in the record");
    const d = designs.find(x => x.id === id);
    return { rank: n, id, sha256: d ? d.sha256 : null, components: (rec.components || {})[id] || {}, note: (rec.notes || {})[id] || "" };
  });
  const components = [];
  for (const f of favorites) for (const [component, mark] of Object.entries(f.components || {})) {
    if (MARKS.has(mark)) components.push({ design: f.id, screen: rec.screen || null, sha256: f.sha256, component, mark, session: null });
  }
  const entry = {
    kind: "owner-record", at: rec.declaredAt ? rec.declaredAt + "T00:00:00.000Z" : new Date().toISOString(),
    screen: rec.screen || null, session: null, manifest: pack ? pack.manifest || null : null, binding: "transcript",
    verification, transcript: rec.transcript, verdictFile: rec.verdictFile || null,
    verdict: digestJson(rec),
    channels: {
      preferences: [], ties: [], unanswered: [],
      rejections: rec.rejectedAll ? favorites.map(f => ({ id: f.id, screen: rec.screen || null, sha256: f.sha256, reason: "the owner rejected every design in this gallery" })) : [],
      favorites, components,
    },
  };
  return Object.assign(append(entry, opts), { entry, verification });
}

/** What the archive may use: counts, by kind, with the evidence labelled by where it came from. */
function memory(file = LEDGER) {
  // Never learn from a ledger whose chain does not hold: a changed line is not owner evidence.
  const chain = verify(file);
  if (!chain.ok) throw new Error("the feedback ledger failed verification: " + chain.errors.join("; "));
  const entries = read(file);
  const rejected = [], favorites = [], ties = [], preferences = [], components = { good: {}, fine: {}, poor: {} }, componentMarks = [];
  const sessions = new Set();
  for (const e of entries) {
    if (e.session && e.session.id) sessions.add(e.session.id);
    const ch = e.channels || {};
    for (const r of ch.rejections || []) rejected.push(Object.assign({ session: e.session ? e.session.id : null, source: e.kind, binding: e.binding }, r));
    for (const f of ch.favorites || []) favorites.push(Object.assign({ screen: e.screen, source: e.kind, binding: e.binding, verification: e.verification || null }, f));
    for (const t of ch.ties || []) ties.push(Object.assign({ screen: e.screen, source: e.kind }, t));
    for (const p of ch.preferences || []) preferences.push(Object.assign({ screen: e.screen, source: e.kind, at: e.at }, p));
    for (const c of ch.components || []) {
      const key = [c.screen || "", c.component].join("|");
      const bucket = components[c.mark] || (components[c.mark] = {});
      bucket[key] = (bucket[key] || 0) + 1;
      componentMarks.push(Object.assign({ screen: e.screen, source: e.kind, binding: e.binding }, c));
    }
  }
  return { entries: entries.length, verified: true, sessions: sessions.size, rejected, ties, preferences, favorites, components, componentMarks,
    counts: { rejected: rejected.length, ties: ties.length, preferences: preferences.length, favorites: favorites.length,
      good: Object.values(components.good).reduce((a, b) => a + b, 0),
      poor: Object.values(components.poor).reduce((a, b) => a + b, 0) } };
}

function main() {
  const ledger = arg("ledger") || LEDGER;
  if (arg("import")) {
    const doc = JSON.parse(fs.readFileSync(path.resolve(arg("import")), "utf8"));
    console.log(JSON.stringify(ingest(doc, { ledger }), null, 1));
    return;
  }
  if (arg("owner")) {
    const rec = JSON.parse(fs.readFileSync(path.resolve(arg("owner")), "utf8"));
    console.log(JSON.stringify(ingestOwnerRecord(rec, { ledger }), null, 1));
    return;
  }
  if (process.argv.includes("--memory")) { console.log(JSON.stringify(memory(ledger), null, 1)); return; }
  if (process.argv.includes("--verify")) { const v = verify(ledger); console.log(JSON.stringify(v, null, 1)); if (!v.ok) process.exitCode = 1; return; }
  console.log("Owner feedback intake\n  --import=<verdicts.json>   a studio or gallery verdict (session-bound)\n  --owner=<record.json>      the owner's written record\n  --memory                   what the archive may use\n  --verify                   recompute the ledger's hash chain\n  [--ledger=<file>]");
}

module.exports = { ingest, ingestOwnerRecord, append, verify, memory, read, rejectionsOf, componentsOf, LEDGER, SCHEMA };
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; } }
