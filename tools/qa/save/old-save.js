"use strict";
// OLD-BUILD SAVE COMPATIBILITY.
//
//   node tools/qa/save/old-save.js [revision]        (default: a8cf33f5, the build before the district fix)
//
// A player's existing save was written by an older build. This tool writes two governor saves with that build in a
// throwaway worktree — one with the game's own promotion path and one with the setExec-only path that stored a district
// without an office level (the save the defect produced) — then loads both here, checks that loading changes no byte,
// and plays twelve quarters from each in two copies (the game played straight through and the one reloaded from the
// save) to check the futures are identical. It needs the revision in this clone's history; it says so and stops if it
// is not. The measurements published in QA/screenshots/save-integrity/gov.json are the synthetic equivalents, so the
// regression tests do not depend on git history.
//
// Security: arguments are passed as an argv array (never through a shell), the revision must be a 7-40 character
// hexadecimal commit id and is resolved to its exact object id before use, and the only worktree this tool touches is
// the dedicated scratch directory qa-report/oldbuild, which is cleaned up on success and failure.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { load } = require("../../../tests/harness");

const ROOT = path.join(__dirname, "..", "..", "..");
const WT = scratchWorktree(ROOT);
const REV = process.argv[2] || "a8cf33f5";
const REVISION_RE = /^[0-9a-f]{7,40}$/i;

function scratchWorktree(root) {
  const parent = path.resolve(root, "qa-report");
  const wt = path.join(parent, "oldbuild");
  if (path.dirname(wt) !== parent || path.basename(wt) !== "oldbuild") throw new Error("Invalid scratch worktree path");
  return wt;
}

function validateRevision(rev) {
  if (typeof rev !== "string" || !REVISION_RE.test(rev)) throw new Error("Invalid revision: use a 7-40 character hexadecimal commit id, not an option or ref expression.");
  return rev.toLowerCase();
}

const git = (...args) => execFileSync("git", args, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" }).trim();

function resolveCommit(rev) {
  const clean = validateRevision(rev);
  try {
    const full = git("rev-parse", "--verify", "--quiet", clean + "^{commit}");
    return /^[0-9a-f]{40}$/.test(full) ? full : null;
  } catch (e) {
    return null;
  }
}

function stateDiff(a, b, limit = 200) {
  const out = [];
  const walk = (x, y, p) => {
    if (out.length >= limit || x === y) return;
    if (x && y && typeof x === "object" && typeof y === "object") {
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { if (out.length >= limit) return; walk(x[k], y[k], p + (Array.isArray(x) ? "[" + k + "]" : "." + k)); }
      return;
    }
    out.push(p + ": " + JSON.stringify(x) + " -> " + JSON.stringify(y));
  };
  walk(a, b, "G");
  return out;
}

const MAKER = `const { load } = require("./tests/harness");const fs=require("fs");
function mk(st,sd,mode){const g=load();
 g.run('newGame({st:"'+st+'",pt:"D",sd:'+sd+',ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
 g.run("G.intro=0;G.plat=['edu','hlt'];G.inbox=[];G.en=null;G.off=1;"+(mode==="syncseat"?"syncSeat();":"")+"setExec('gov',G.me)");
 for(let i=0;i<3;i++)g.run("tick(1);if(G.en)G.en.seen=1");
 g.run("G.en=null;G.cap=4");return g.run("saveText()")}
for(const mode of ["setexec","syncseat"])fs.writeFileSync("old-gov-"+mode+".json",mk("OH",21,mode));
`;

function removeScratchWorktree() {
  try { git("worktree", "remove", "--force", WT); } catch (e) {}
  fs.rmSync(WT, { recursive: true, force: true });
  try { git("worktree", "prune"); } catch (e) {}
}

function buildOldSaves() {
  const commit = resolveCommit(REV);
  if (!commit) { console.log("Revision " + REV + " is not in this clone's history; nothing to check."); return null; }
  removeScratchWorktree();
  try {
    fs.mkdirSync(path.dirname(WT), { recursive: true });
    git("worktree", "add", "--detach", WT, commit);
    fs.writeFileSync(path.join(WT, "mk.js"), MAKER);
    execFileSync(process.execPath, ["mk.js"], { cwd: WT, stdio: ["ignore", "pipe", "pipe"] });
    return ["setexec", "syncseat"].map(mode => ({ mode, text: fs.readFileSync(path.join(WT, "old-gov-" + mode + ".json"), "utf8") }));
  } catch (e) {
    removeScratchWorktree();
    throw e;
  }
}

function main() {
  let saves;
  try { saves = buildOldSaves(); } catch (e) { console.error(e.message); process.exitCode = 2; return; }
  if (!saves) return;
  try {
    const rows = [];
    for (const { mode, text } of saves) {
      const g = load();
      if (!g.run("loadText(__qaData)", text)) { rows.push({ mode, loads: false }); continue; }
      const after = g.run("saveText()"), before = JSON.parse(text).G;
      const h = load(); h.run("loadText(__qaData)", text);
      const loadDiffs = stateDiff(before, JSON.parse(after).G);
      for (let i = 0; i < 12; i++) { g.run("tick(1);if(G.en)G.en.seen=1"); h.run("tick(1);if(G.en)G.en.seen=1"); }
      const A = JSON.parse(g.run("saveText()")).G, B = JSON.parse(h.run("saveText()")).G;
      const diffs = stateDiff(A, B);
      rows.push({ mode, loads: true, identical: after === text, loadDiffs: loadDiffs.length, firstLoad: loadDiffs.slice(0, 3),
        quarterTwelveDiffs: diffs.length, first: diffs.slice(0, 3), districtAfterLoad: JSON.parse(after).G.me.dst && JSON.parse(after).G.me.dst.lv });
    }
    console.log(JSON.stringify({ revision: REV, rows }, null, 1));
    const bad = rows.filter(r => !r.loads || !r.identical || r.loadDiffs || r.quarterTwelveDiffs);
    if (bad.length) { console.error("An existing save did not load faithfully: " + JSON.stringify(bad)); process.exitCode = 1; }
  } finally {
    removeScratchWorktree();
  }
}

if (require.main === module) main();
module.exports = { MAKER, WT, validateRevision, resolveCommit, scratchWorktree, buildOldSaves };
