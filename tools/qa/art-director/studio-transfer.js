"use strict";
// THE STUDIO AS A TRANSFERABLE PATCH — measured against another lane's frozen head, without writing to that lane.
//
//   node tools/qa/art-director/studio-transfer.js --check
//   node tools/qa/art-director/studio-transfer.js --records
//
// The studio is a development tool. It shares no gameplay file with the game, so it can be handed to another branch as a
// patch and reviewed there. The patch is generated from this branch against a stated base commit, then **checked on that
// base in a throwaway worktree**: the patch must apply with `git apply --check`, produce the same bytes for every file it
// names, and change no other path. That check is the difference between a patch that exists and a patch that is
// compatible. The other branch is read, never written to.
//
// The code patch is self-contained: the studio, its tests, the measurement scripts they import and the hosted workflow.
// The records are a second, optional patch, because the page can be built without them (it states what is missing) and
// because captures are large. `--records` adds them.
const { execFileSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..", "..");
// The frozen head of PR #250, from the owner handoff in #63. Read-only: nothing here writes to that branch.
const BASE = "d78580497c30850e91e179094b1da7bf7d6345a6";
const OUT = "QA/screenshots/art-next/studio-transfer";

// The studio, the tools it imports and the checks that cover it. No file here is loaded by the shipped game.
const CODE = [
  "tools/qa/art-director/visual-studio.js",
  "tools/qa/art-director/ingame-art.js",
  "tools/qa/art-director/artwork-lab-gallery.js",
  "tools/qa/art-director/paper-tone.js",
  "tools/qa/art-director/studio-transfer.js",
  "tools/qa/visual/png.js",
  "tools/gpu/ingame_faults.py",
  "tools/gpu/art_faults.py",
  "tests/visual-studio.test.js",
  "tests/ingame-faults.test.js",
  ".github/workflows/visual-studio.yml",
];

// The measurements the page shows, and the approved-painting record the faults compare against. Optional: without them
// the studio still boots screens and the page states that a region has no capture yet.
const RECORDS = ["QA/screenshots/art-next/ingame-faults.json", "QA/screenshots/art-next/ingame-faults@2x.json",
  "QA/screenshots/art-next/ingame-screens", "QA/screenshots/art-next/ingame-screens@2x",
  "QA/screenshots/art-next/next.json", "QA/screenshots/art-judgment/judgment.json"];

const git = (args, cwd = ROOT) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
const abs = (p) => path.resolve(ROOT, p);

/**
 * Every file the patch names, with the digest of the **committed blob** rather than of the working copy.
 *
 * A working copy differs by line endings on this machine (CRLF) while the repository stores LF, so a comparison of raw
 * working files would report a difference that is not a difference. The blob is the content that lands on the other
 * branch, so that is what is read and compared.
 */
function filesOf(paths) {
  const listed = git(["diff", "--name-only", "--no-renames", BASE, "HEAD", "--", ...paths])
    .trim().split("\n").filter(Boolean);
  return listed.map((rel) => {
    let blob = null;
    try { blob = execFileSync("git", ["cat-file", "blob", "HEAD:" + rel], { cwd: ROOT, maxBuffer: 256 * 1024 * 1024 }); }
    catch (e) { blob = null; }
    return { path: rel, blob: git(["rev-parse", "HEAD:" + rel]).trim(), bytes: blob ? blob.length : 0,
      sha256: blob ? crypto.createHash("sha256").update(blob).digest("hex") : null };
  });
}

function writePatch(paths, name, outDir) {
  const patch = git(["diff", "--binary", "--no-renames", "--no-color", BASE, "HEAD", "--", ...paths]);
  const file = path.join(outDir, name);
  fs.writeFileSync(file, patch);
  return { name, bytes: Buffer.byteLength(patch),
    sha256: crypto.createHash("sha256").update(patch).digest("hex"), files: filesOf(paths) };
}

/**
 * Apply the patch on the base commit in a throwaway worktree and prove three things: it applies, the result is the same
 * bytes as this branch, and nothing else moved. The worktree is removed whatever happens.
 */
function check(patchFile, expected) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "studio-transfer-"));
  const report = { base: BASE, patch: patchFile, applied: false, identical: [], differ: [], otherChanged: [], why: null };
  try {
    git(["worktree", "add", "--detach", "--quiet", tmp, BASE]);
  } catch (e) {
    report.why = "the base commit could not be checked out: " + String(e.stderr || e.message).trim();
    return report;
  }
  try {
    git(["apply", "--check", patchFile], tmp);
    git(["apply", patchFile], tmp);
    report.applied = true;
    for (const f of expected) {
      const p = path.join(tmp, f.path);
      // The blob git would store for the applied file, so a line-ending difference is not reported as a content one.
      let got = null;
      try { got = fs.existsSync(p) ? git(["hash-object", "--path=" + f.path, p], tmp).trim() : null; }
      catch (e) { got = null; }
      (got === f.blob ? report.identical : report.differ).push(f.path);
    }
    const mine = new Set(expected.map((f) => f.path));
    report.otherChanged = git(["status", "--porcelain", "--untracked-files=all"], tmp).trim().split("\n")
      .filter(Boolean).map((line) => line.slice(3).replace(/^"|"$/g, "").split("\\")[0])
      .filter((rel) => !mine.has(rel));
  } catch (e) {
    report.why = String(e.stderr || e.message).trim().split("\n").slice(0, 6).join(" ");
  } finally {
    try { git(["worktree", "remove", "--force", tmp]); } catch (e) { /* a temp folder is not worth failing over */ }
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* Windows may hold a handle briefly */ }
  }
  report.ok = report.applied && report.differ.length === 0 && report.otherChanged.length === 0;
  return report;
}

function main() {
  const head = git(["rev-parse", "HEAD"]).trim();
  const outDir = abs(OUT);
  fs.mkdirSync(outDir, { recursive: true });
  const code = writePatch(CODE, "studio.patch", outDir);
  const withRecords = process.argv.includes("--records");
  const records = withRecords ? writePatch(RECORDS, "studio-records.patch", outDir) : null;
  const codeCheck = check(path.join(outDir, code.name), code.files);
  const recordsCheck = records ? check(path.join(outDir, records.name), records.files) : null;
  const manifest = {
    schema: "federalis.art.studio-transfer/1",
    at: new Date().toISOString(),
    head,
    base: BASE,
    baseSource: "frozen head of PR #250 (#63 handoff)",
    code: { ...code, check: codeCheck },
    records: records ? { ...records, check: recordsCheck } : { included: false,
      note: "run with --records to add the captures and the approved-painting record; the page states what is missing without them" },
    imports: { node: "22 or later for the studio tests", python: "Pillow and numpy for the fault report" },
    commands: ["node --test tests/visual-studio.test.js", "node --test tests/ingame-faults.test.js",
      "node tools/qa/art-director/ingame-art.js --screens=all --dpr=1",
      "python tools/gpu/ingame_faults.py --scale 1"],
    note: "The patch is generated against the base and checked on it in a temporary worktree. Nothing is written to the other branch.",
  };
  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
  console.log(JSON.stringify({ head, base: BASE, code: { files: code.files.length, bytes: code.bytes, ok: codeCheck.ok,
    applied: codeCheck.applied, differ: codeCheck.differ, otherChanged: codeCheck.otherChanged, why: codeCheck.why },
  records: records ? { files: records.files.length, bytes: records.bytes, ok: recordsCheck.ok } : "not included" }, null, 1));
  process.exitCode = codeCheck.ok && (!records || recordsCheck.ok) ? 0 : 1;
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 2; }
}

module.exports = { BASE, CODE, RECORDS, check };
