"use strict";
// Read Lane 1's quality-diversity archive and say what the independent critic can and cannot judge from it.
//
// The archive (tools/qa/art-director/archive.js on freebuff/u1-u2-152) stores an owner-evidence fitness per measured
// niche, and its gallery pack stores per-direction structure, accessibility and functional results. None of those is
// an independent verdict: `lowContrastTotal` is the producer's own measurement, and a screenshot cannot show a clipped
// panel or a covered control. So this adapter never turns stored fields into a decision. It joins each archive
// direction to evidence the critic measured itself (`archive-capture.js`) and otherwise abstains, naming the missing
// fields. That refusal is the useful output: it is the list of measurements the archive must keep.
const fs = require("node:fs"), path = require("node:path");
const { evaluate } = require("./rubric");

const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.split("=").slice(1).join("=") : d; };

// Lane 1 writes a gallery pack as `<packs>/<screen>/v<n>/pack.json` (report) beside `gallery-manifest.json`
// (candidates). A pack is one version of one screen.
// Lane 1 also built an earlier flat pack (`structure.json` + `candidates.json` in one directory). It is read the same
// way so an old pack is not silently treated as missing.
function readLegacy(dir) {
  const sf = path.join(dir, "structure.json"), cf = path.join(dir, "candidates.json");
  if (!fs.existsSync(sf) || !fs.existsSync(cf)) return null;
  const s = JSON.parse(fs.readFileSync(sf, "utf8")), c = JSON.parse(fs.readFileSync(cf, "utf8"));
  return { dir, screen: s.screen || c.screen || null, version: null, viewport: s.viewport || null,
    candidates: (c.candidates || []).map(x => ({ id: x.id, dir: x.id, file: x.image || null, sha256: null })),
    structure: s.structure || {}, accessibility: s.accessibilityByWidth || s.accessibility || {},
    functional: s.functional || {}, rejects: s.reject || s.rejects || [] };
}

function readPack(dir) {
  const pf = path.join(dir, "pack.json"), gf = path.join(dir, "gallery-manifest.json");
  if (!fs.existsSync(pf) || !fs.existsSync(gf)) return readLegacy(dir);
  const pack = JSON.parse(fs.readFileSync(pf, "utf8"));
  const manifest = JSON.parse(fs.readFileSync(gf, "utf8"));
  return {
    dir, screen: pack.screen || manifest.screen || null, version: pack.version || manifest.version || null,
    viewport: pack.viewport || null,
    candidates: (manifest.candidates || []).map(c => ({ id: c.id, dir: c.dir, file: c.file || null, sha256: c.sha256 || null })),
    structure: pack.structure || {}, accessibility: pack.accessibilityByWidth || pack.accessibility || {},
    functional: pack.functional || {}, rejects: pack.rejects || [],
  };
}

// The fields an independent verdict needs, and where the archive would have to keep them. Listed so a reader sees
// exactly why a stored pack alone cannot be accepted.
const REQUIRED = ["viewport scroll width", "clipped-region box heights", "visible and broken image counts",
  "resolved body text contrast", "rendered text characters", "decision rows with option counts", "control reach at centre", "resolved font sizes"];

const hasStructure = s => !!s && Number.isFinite(Number(s.nodes)) && Number.isFinite(Number(s.blocks));

/**
 * Merge one archive pack with the critic's own captures. `captures` is the output of archive-capture.js (or null).
 * A direction with no capture abstains; nothing is inferred from the pack's stored fields.
 */
function scoreArchive(pack, captures) {
  if (!pack) return null;
  const byDir = new Map(((captures && captures.cases) || []).filter(c => !c.error).map(c => [c.dir, c]));
  const rows = (pack.candidates || []).map(c => {
    const cap = byDir.get(c.dir);
    const reject = (pack.rejects || []).find(r => r.dir === c.dir) || null;
    if (!cap) {
      return { id: c.id, dir: c.dir, file: c.file, archiveReject: reject ? reject.why : null,
        decision: "abstain", reason: "the pack stores no independent measurement; the critic must capture this direction itself",
        missing: REQUIRED.slice() };
    }
    return { id: c.id, dir: c.dir, file: cap.image || c.file, archiveReject: reject ? reject.why : null,
      decision: cap.decision, functional: cap.functional, artistic: cap.artistic, score: cap.score,
      fails: cap.fails.map(f => f.id), actions: cap.fails.map(f => f.action).filter(Boolean) };
  });
  const judged = rows.filter(r => r.decision !== "abstain");
  const agree = judged.filter(r => r.archiveReject
    ? r.decision !== "accept"
    : r.decision === "accept").length;
  return {
    schema: "republic.art.critic.archive/2",
    screen: pack.screen, version: pack.version,
    directions: rows.length, judged: judged.length,
    accept: judged.filter(r => r.decision === "accept").length,
    revise: judged.filter(r => r.decision === "revise").length,
    reject: judged.filter(r => r.decision === "reject").length,
    abstain: rows.length - judged.length,
    agreementWithArchiveRejects: judged.length ? Math.round((agree / judged.length) * 1000) / 10 : null,
    rows,
  };
}

module.exports = { readPack, scoreArchive, REQUIRED, hasStructure };

if (require.main === module) {
  const dir = arg("pack", "");
  const capturesFile = arg("captures", "");
  const out = arg("out", "qa-report/art-critic/archive-adapter.json");
  const pack = dir && fs.existsSync(dir) ? readPack(dir) : null;
  if (!pack) { console.error("pass --pack=<directory with pack.json and gallery-manifest.json>"); process.exitCode = 1; }
  else {
    const captures = capturesFile && fs.existsSync(capturesFile) ? JSON.parse(fs.readFileSync(capturesFile, "utf8")) : null;
    const report = scoreArchive(pack, captures);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(report, null, 1) + "\n");
    console.log(JSON.stringify({ screen: report.screen, version: report.version, judged: report.judged, abstain: report.abstain }));
  }
}
