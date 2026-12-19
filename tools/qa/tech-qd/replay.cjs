"use strict";
// TECH-QD v2 exact prefix replay: records observed outcome from stored real-UI steps, then validates it from a fresh browser.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "tech-qd");
const DISCOVER = path.join(__dirname, "discover.cjs");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));

function runDiscover(args) {
  const r = cp.spawnSync(process.execPath, [DISCOVER, ...args], { cwd: ROOT, encoding: "utf8", timeout: 180000 });
  if (r.status !== 0) throw new Error(`discover failed (${r.status}): ${(r.stderr || "").slice(-800)}`);
  return r;
}

function replayOne(caseId, prefixName, outName) {
  const rawPath = path.join(DIR, "raw", caseId + ".json");
  const raw = JSON.parse(fs.readFileSync(rawPath, "utf8"));
  if (!raw.replayPrefix || !raw.replayPrefix.moves || !raw.replayPrefix.moves.length) throw new Error("raw run has no replayPrefix: " + caseId);
  const prefixRel = "docs/tech-qd/" + prefixName;
  const prefixAbs = path.join(DIR, prefixName);
  const prefix = { schema: "republic-tech-qd-prefix/2", case: caseId, replayPrefix: raw.replayPrefix };
  fs.writeFileSync(prefixAbs, JSON.stringify(prefix, null, 2) + "\n");
  const recordDirRel = "docs/tech-qd/raw/" + outName + "-record";
  const validateDirRel = "docs/tech-qd/raw/" + outName + "-validate";
  runDiscover(["--case=" + caseId, "--replayPrefix=" + prefixRel, "--out=" + recordDirRel, "--shots=docs/tech-qd/raw/replay-shots"]);
  const rec = JSON.parse(fs.readFileSync(path.join(ROOT, recordDirRel, caseId + ".json"), "utf8"));
  if (!rec.replay || !rec.replay.observedState) throw new Error("record replay missing observed outcome: " + caseId);
  prefix.replayPrefix.expect = { state: rec.replay.observedState, cells: rec.replay.observedCells };
  fs.writeFileSync(prefixAbs, JSON.stringify(prefix, null, 2) + "\n");
  runDiscover(["--case=" + caseId, "--replayPrefix=" + prefixRel, "--out=" + validateDirRel, "--shots=docs/tech-qd/raw/replay-shots"]);
  const val = JSON.parse(fs.readFileSync(path.join(ROOT, validateDirRel, caseId + ".json"), "utf8"));
  const out = {
    schema: "republic-tech-qd-replay/2", case: caseId, prefixFile: prefixRel,
    prefixSha256: sha(fs.readFileSync(prefixAbs)),
    nMoves: val.replay.nMoves, targetCell: val.replay.targetCell, targetObserved: val.replay.targetObserved,
    result: val.replay.pass, sameState: val.replay.sameState, sameCells: val.replay.sameCells,
    expected: val.replay.expected, observed: val.replay.observed,
    movesPrefix: val.replay.movesPrefix,
    recordRaw: recordDirRel + "/" + caseId + ".json", validateRaw: validateDirRel + "/" + caseId + ".json"
  };
  const outPath = path.join(DIR, outName + ".json");
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  return { out: outName + ".json", case: caseId, result: out.result, nMoves: out.nMoves, sha256: sha(fs.readFileSync(outPath)), prefixSha256: out.prefixSha256 };
}

const primary = replayOne(opt.case || "oh-d-explore-d1", "prefix.json", "replay");
const extra = replayOne(opt.extra || "oh-d-base-h1", "prefix-holdout.json", "replay-holdout");
console.log(JSON.stringify({ primary, extra }, null, 2));
