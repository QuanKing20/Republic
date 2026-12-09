"use strict";
// Fail-closed verification of a design-evidence directory (the output of `visual-audit.js --game --design`).
// Missing, stale, incomplete, mismatched or malformed evidence is a refusal, never a pass; an exception inside the gate is also a refusal.
// The gate re-derives what it can instead of trusting the report: file hashes, PNG structure and dimensions, the runtime hash of the packaged game,
// finding crops, scenario inventory and freshness. It does not judge the game; it judges whether the evidence may be believed.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const PNG = require("../visual/png");

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const SAFE = /^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)*$/i;
const VIEW_SIZE = { w1440: [1440, 900], w1920: [1920, 1080], w2560: [2560, 1440], windowed: [1200, 760], panes: [1440, 900], text125: [1440, 900], text150: [1440, 900], text200: [1440, 900], zoom200: [720, 450], initial: [1440, 900], "end-of-page": [1440, 900] };

/** PNG structure without inflating: signature, chunk CRCs, IHDR dimensions, IEND present. */
function pngInfo(buf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!Buffer.isBuffer(buf) || buf.length < 45 || !buf.subarray(0, 8).equals(sig)) throw Error("not a PNG");
  let p = 8, w = 0, h = 0, idat = 0, end = false, first = true;
  while (p + 12 <= buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("latin1", p + 4, p + 8);
    if (p + 12 + len > buf.length) throw Error("truncated " + type + " chunk");
    const body = buf.subarray(p + 4, p + 8 + len), crc = buf.readUInt32BE(p + 8 + len);
    if (PNG.crc(body) !== crc) throw Error("bad CRC in " + type);
    if (first && type !== "IHDR") throw Error("IHDR is not first");
    first = false;
    if (type === "IHDR") { w = buf.readUInt32BE(p + 8); h = buf.readUInt32BE(p + 12); } else if (type === "IDAT") idat += len; else if (type === "IEND") { end = true; break; }
    p += 12 + len;
  }
  if (!end) throw Error("no IEND chunk"); if (!idat) throw Error("no image data"); if (!w || !h) throw Error("zero dimensions");
  return { w, h };
}
const isRect = r => r && ["x", "y", "w", "h"].every(k => Number.isFinite(r[k])) && r.w > 0 && r.h > 0;
function runtimeHash(dir) {
  const names = []; const walk = (d, rel) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const r = rel ? rel + "/" + e.name : e.name; if (e.isDirectory()) walk(path.join(d, e.name), r); else names.push(r); } };
  walk(dir, "");
  const actual = names.filter(n => n !== "HOW_TO_PLAY.txt").sort();
  return { files: names.length, runtimeSha256: sha256(JSON.stringify(actual.map(n => [n, sha256(fs.readFileSync(path.join(dir, n)))]))) };
}

/** opts: { revision (full 40-hex, required), maxAgeHours = 72, now = Date.now(), allowPartial = false, deep = false } */
function verify(dir, opts = {}) {
  const problems = [], warnings = [], add = (code, detail) => problems.push({ code, detail: String(detail).slice(0, 220) });
  const summary = {};
  try {
    const { revision, maxAgeHours = 72, now = Date.now(), allowPartial = false, deep = false } = opts;
    if (!/^[0-9a-f]{40}$/.test(revision || "")) { add("E-NO-REVISION", "The expected full 40-character revision must be supplied"); return { ok: false, problems, warnings, summary }; }
    const reportFile = path.join(dir, "visual-findings.json");
    if (!fs.existsSync(reportFile)) { add("E-MISSING", "visual-findings.json is missing"); return { ok: false, problems, warnings, summary }; }
    let doc; try { doc = JSON.parse(fs.readFileSync(reportFile, "utf8")); } catch (e) { add("E-UNPARSEABLE", "visual-findings.json is not valid JSON"); return { ok: false, problems, warnings, summary }; }
    summary.reportSha256 = sha256(fs.readFileSync(reportFile));
    if (typeof doc.schema !== "string" || !Array.isArray(doc.scenarios) || !Array.isArray(doc.findings) || !doc.coverage || typeof doc.coverage !== "object") { add("E-SCHEMA", "report lacks schema, scenarios, findings or coverage"); return { ok: false, problems, warnings, summary }; }
    if (doc.revision !== revision) add("E-REVISION", "report is for " + String(doc.revision).slice(0, 12) + ", expected " + revision.slice(0, 12));
    const d = doc.design;
    if (!d || typeof d !== "object") { add("E-NOT-DESIGN", "not a design-profile run (no design block)"); return { ok: false, problems, warnings, summary }; }
    // completeness
    const cov = doc.coverage;
    if (cov.complete !== true) add("E-INCOMPLETE", "coverage.complete is not true");
    if (!Number.isInteger(cov.views) || cov.views !== cov.expected) add("E-INCOMPLETE", "views " + cov.views + " of " + cov.expected);
    if (Array.isArray(cov.errors) && cov.errors.length) add("E-RUN-ERRORS", cov.errors.length + " errors during capture: " + cov.errors[0]);
    if (!Array.isArray(cov.errors)) add("E-SCHEMA", "coverage.errors is not a list");
    if (doc.scenarios.length !== cov.views) add("E-INCOMPLETE", "scenario rows " + doc.scenarios.length + " differ from coverage.views " + cov.views);
    const performed = new Set(d.performed || []), deferred = new Set(d.deferred || []), inv = (d.scenarioInventory || []).map(s => s.id);
    if (!inv.length || JSON.stringify([...new Set([...performed, ...deferred])].sort()) !== JSON.stringify([...new Set(inv)].sort())) add("E-INVENTORY", "performed plus deferred scenarios do not equal the inventory");
    if (deferred.size && !allowPartial) add("E-PARTIAL", deferred.size + " inventory scenarios were deferred; a partial run cannot stand for the full desktop sweep");
    const rowIds = new Set(doc.scenarios.map(r => r.scenario));
    if (JSON.stringify([...rowIds].sort()) !== JSON.stringify([...performed].sort())) add("E-INVENTORY", "scenario rows do not match the performed list");
    const views = Array.isArray(d.views) ? d.views : [];
    for (const id of performed) for (const v of views) if (!doc.scenarios.some(r => r.scenario === id && r.view === v)) add("E-INCOMPLETE", "no row for " + id + "/" + v);
    // freshness
    const started = Date.parse(d.runStarted);
    if (!Number.isFinite(started)) add("E-TIME", "runStarted is not a date"); else if (started > now + 60000) add("E-TIME", "runStarted is in the future"); else if (now - started > maxAgeHours * 3600000) add("E-STALE", "run started " + new Date(started).toISOString() + ", older than " + maxAgeHours + " h");
    if (!Number.isFinite(d.elapsedMs) || d.elapsedMs <= 0) add("E-TIME", "elapsedMs is not a positive number");
    for (const key of ["browserVersion", "playwrightVersion", "osRelease", "auditSha256"]) if (!d[key] || typeof d[key] !== "string") add("E-ENVIRONMENT", key + " missing");
    if (typeof d.auditSha256 === "string" && !/^[0-9a-f]{64}$/.test(d.auditSha256)) add("E-ENVIRONMENT", "auditSha256 is not a sha256");
    // packaged runtime
    const pkgDir = path.join(dir, "package");
    if (!d.package || !/^[0-9a-f]{64}$/.test(d.package.runtimeSha256 || "")) add("E-PACKAGE", "package block missing or malformed");
    else if (!fs.existsSync(pkgDir)) add("E-PACKAGE", "package directory missing; the runtime cannot be re-derived");
    else { const r = runtimeHash(pkgDir); if (r.files !== d.package.files) add("E-PACKAGE", "package has " + r.files + " files, report says " + d.package.files); if (r.runtimeSha256 !== d.package.runtimeSha256) add("E-PACKAGE", "runtime hash differs from the report"); }
    // per-view files
    const referenced = new Set(["visual-findings.json"]);
    const checkFile = (rel, expected, label, wantPng) => {
      if (typeof rel !== "string" || !SAFE.test(rel) || rel.split("/").includes("..")) { add("E-PATH", label + ": unsafe path"); return null; }
      referenced.add(rel); const file = path.join(dir, rel);
      if (!fs.existsSync(file)) { add("E-FILE-MISSING", label + ": " + rel); return null; }
      const buf = fs.readFileSync(file);
      if (!/^[0-9a-f]{64}$/.test(expected || "")) add("E-HASH", label + ": no recorded sha256"); else if (sha256(buf) !== expected) add("E-HASH", label + ": content differs from its recorded hash (" + rel + ")");
      if (wantPng) { try { const info = pngInfo(buf); if (deep) PNG.decode(buf); return { buf, ...info }; } catch (e) { add("E-PNG", label + ": " + e.message + " (" + rel + ")"); return null; } }
      return { buf };
    };
    const shots = new Map();
    for (const row of doc.scenarios) {
      const label = row.scenario + "/" + row.view;
      if (Array.isArray(row.samples) && row.view === "panes") {
        // a scrolled-pane view keeps its hash-bound evidence in its samples; the combined screenshot of the row itself is not hash-bound
        if (!row.samples.length) warnings.push(label + " has no scrolled samples");
        if (typeof row.screenshot === "string") { referenced.add(row.screenshot); warnings.push(label + " row screenshot is not hash-bound (evidence is in its samples)"); }
        for (const [i, sample] of row.samples.entries()) {
          if (!sample.evidence) { add("E-EVIDENCE", label + " sample " + i + ": no evidence block"); continue; }
          const shot = checkFile(sample.screenshot, sample.evidence.screenshotSha256, label + " sample " + i, true);
          if (shot) shots.set(sample.screenshot, shot);
          const ev = checkFile(sample.evidence.file, sample.evidence.sha256, label + " sample " + i + " evidence", false);
          if (ev) { try { if (JSON.parse(ev.buf.toString("utf8")).scenario !== row.scenario) add("E-EVIDENCE", label + " sample " + i + ": evidence belongs to another scenario"); } catch (e) { add("E-EVIDENCE", label + " sample " + i + ": evidence file is not JSON"); } }
        }
        continue;
      }
      if (!row.evidence || typeof row.evidence !== "object") { add("E-EVIDENCE", label + ": no evidence block"); continue; }
      const shot = checkFile(row.screenshot, row.evidence.screenshotSha256, label + " screenshot", true);
      if (shot) { shots.set(row.screenshot, shot); const want = VIEW_SIZE[row.view]; if (want && !row.view.startsWith("zoom") && (shot.w !== want[0] || (shot.h < want[1] && row.view !== "panes"))) add("E-DIMENSIONS", label + ": " + shot.w + "x" + shot.h + ", expected width " + want[0]); if (want && row.view === "zoom200" && shot.w !== want[0]) add("E-DIMENSIONS", label + ": width " + shot.w); }
      const ev = checkFile(row.evidence.file, row.evidence.sha256, label + " evidence", false);
      if (ev) { try { const j = JSON.parse(ev.buf.toString("utf8")); if (j.scenario !== row.scenario) add("E-EVIDENCE", label + ": evidence file belongs to " + j.scenario); if (j.screenshot && j.screenshot !== row.screenshot && !(row.samples || []).some(s => s.screenshot === j.screenshot)) add("E-EVIDENCE", label + ": evidence names another screenshot"); } catch (e) { add("E-EVIDENCE", label + ": evidence file is not JSON"); } }
      for (const sample of row.samples || []) if (sample.evidence) checkFile(sample.screenshot, sample.evidence.screenshotSha256, label + " sample", true);
    }
    // findings
    const ids = new Set();
    for (const f of doc.findings) {
      const label = "finding " + f.id;
      if (!f.id || ids.has(f.id)) add("E-FINDING", "duplicate or missing finding id " + f.id); ids.add(f.id);
      if (!rowIds.has(f.scenario)) add("E-FINDING", label + ": scenario " + f.scenario + " has no rows");
      if (!f.selector || typeof f.selector !== "string") add("E-FINDING", label + ": no selector");
      if (!f.evidence) { add("E-FINDING", label + ": no evidence"); continue; }
      if (f.evidence.cropFile) { const crop = checkFile(f.evidence.cropFile, f.evidence.cropSha256, label + " crop", true); if (crop && !isRect(f.evidence.crop)) add("E-FINDING", label + ": crop region is not a box"); }
      else warnings.push(label + " has no crop");
      if (f.evidence.screenshot) { const s = shots.get(f.evidence.screenshot) || (referenced.has(f.evidence.screenshot) ? null : null); if (!shots.has(f.evidence.screenshot) && !doc.scenarios.some(r => (r.samples || []).some(x => x.screenshot === f.evidence.screenshot))) add("E-FINDING", label + ": names a screenshot that is not in the report"); void s; }
    }
    // unreferenced files are a warning (they may be stale leftovers from another run)
    for (const sub of ["screens", "crops", "evidence"]) { const base = path.join(dir, sub); if (fs.existsSync(base)) for (const f of fs.readdirSync(base)) if (!referenced.has(sub + "/" + f)) warnings.push("unreferenced " + sub + "/" + f); }
    if (Array.isArray(d.semanticContractFailures) && d.semanticContractFailures.length) warnings.push(d.semanticContractFailures.length + " semantic contract failures are recorded in the run");
    summary.views = doc.scenarios.length; summary.findings = doc.findings.length; summary.scenarios = performed.size; summary.deferred = deferred.size; summary.revision = doc.revision;
  } catch (error) { add("E-INTERNAL", "gate error: " + (error && error.message)); }
  return { ok: problems.length === 0, problems, warnings: warnings.slice(0, 20), summary };
}
module.exports = { verify, pngInfo, runtimeHash, sha256 };
