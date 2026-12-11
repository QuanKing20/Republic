"use strict";
// ART-MATERIAL-DEC9. Candidate K stays the baseline; direction L is the darker, mixed-material alternative.
// These contracts hold the claims a screenshot cannot: parchment only on decision documents, every queued
// matter in deadline order with its full text and every option, a sticky context rail, and evidence whose
// recorded source and image hashes still describe the files in the tree.
//
// The rejected J is kept as a negative control: it truncates body copy and replaces later matters with one
// generic action, so a predicate that passes L must fail J.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
// Normalised to LF: a Windows checkout with `core.autocrlf=true` stores CRLF, and the block marker below is a
// line-oriented contract, not a claim about a working copy's endings.
const JS = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/executive.js"), "utf8").replace(/\r\n/g, "\n");
const CSS = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/executive.css"), "utf8");
const LCSS = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/executive-l.css"), "utf8");
const RUNNER = path.join(ROOT, "tools/qa/art-director/material.js");
const EVIDENCE = path.join(ROOT, "QA/screenshots/art-material-dec9/evidence.json");

function block(letter) {
  const start = JS.indexOf("  X." + letter + " = function () {");
  assert.ok(start >= 0, "direction " + letter + " exists");
  const end = JS.indexOf("\n  };\n", start);
  assert.ok(end > start, "direction " + letter + " is a complete function");
  return JS.slice(start, end);
}
const L = block("L"), K = block("K"), J = block("J");

/** Every queued matter in full, with its reasons and every option. */
function fullDesk(src) {
  return src.includes("data-matter=") && src.includes("it.opts.map") && !src.includes("it.opts[0]") &&
    !src.includes("slice(0, 180)") && !src.includes('String(it.body || "").slice');
}

test("L keeps every decision in full and every option, and the rejected J does not", () => {
  assert.equal(fullDesk(L), true, "L states every matter with all options and no truncation");
  assert.equal(fullDesk(J), false, "the rejected J still fails the same contract");
  assert.match(L, /it\.why \? `<aside class="xp-L-why">/, "reasons are rendered in full, not clipped");
  assert.match(L, /ordered\.map\(memo\)/, "every queued matter is drawn");
});

test("L orders the desk by deadline and flags the first matter", () => {
  assert.match(L, /const ordered = d\.decisions\.map\(\(it, i\) => \(\{ it, i \}\)\)\s*\.sort\(\(a, b\) => \(a\.it\.due - b\.it\.due\) \|\| \(a\.i - b\.i\)\)/, "deadline order is explicit and stable");
  assert.match(L, /class="xp-L-memo\$\{first \? " is-first"/, "the first document carries its own treatment");
  assert.match(L, /<b class="xp-L-flag">Priority<\/b>/, "priority is named for the player");
  assert.match(L, /class="xp-L-jump" title="\$\{esc\(row\.it\.t\)\}"/, "the rail repeats the queue as jump links");
  assert.match(L, /first due " \+ esc\(dueShort\(ordered\[0\]\.it\)\)/, "the desk states which deadline is first");
});

test("parchment is reserved for decision documents; the workspace and instruments are dark", () => {
  assert.match(LCSS, /\.xp-L-memo\{[^}]*background-color:#f0e6d2/, "a memorandum is paper");
  assert.match(LCSS, /\.xp-L-board\{[^}]*background:#12100c/, "the board is a dark desk");
  assert.match(LCSS, /\.xp-L-rail\{[^}]*background-color:#0e0c09/, "the context rail is dark");
  assert.match(LCSS, /\.xp-L-panel\{[^}]*background:#0e0c09/, "the instruments are dark panels");
  assert.doesNotMatch(LCSS, /\.xp-L-(board|rail|panel|mast|band)\{[^}]*background(-color)?:#f/i, "no instrument is given a light surface");
  assert.match(L, /scenePaintH\("president-office", "xp-L-plate"\)/, "the approved painted banner is kept");
  assert.doesNotMatch(L, /portrait\(d\.me/, "the president's portrait is not printed twice");
});

test("the rail sticks and keeps its reading order beside a scrolling desk", () => {
  assert.match(LCSS, /\.xp-L-rail\{[^}]*position:sticky/, "the rail is sticky at desktop width");
  assert.match(LCSS, /\.xp-L-rail\{[^}]*top:102px/, "it clears the fixed top bar instead of hiding beneath it");
  assert.match(LCSS, /\.xp-L-rail\{[^}]*max-height:calc\(100vh - 188px\)/, "it leaves room for the bottom bar");
  assert.match(LCSS, /\.xp-L-doc\{[^}]*grid-template-columns:minmax\(0,1fr\) 232px/, "body copy keeps a readable measure with a margin note");
});

test("L keeps the production choice handlers and native keyboard controls", () => {
  assert.ok(L.includes("inboxAct(${it.id},'${o.id}')"), "each decision option calls inboxAct with its own pair");
  assert.ok(L.includes("bSet('${k}',-1)") && L.includes("bSet('${k}',1)"), "the ledger steps down and up through bSet");
  assert.ok(L.includes("openPro(${r.h.id})"), "cabinet portraits open the real profile");
  assert.match(L, /<button type="button" class="xp-L-opt"/, "decision choices are native buttons");
  assert.match(L, /<button type="button" class="xp-L-step"/, "budget steps are native buttons");
});

test("the mixed-material runner checks behaviour, materials and real 1080p capture", () => {
  const R = fs.readFileSync(RUNNER, "utf8");
  assert.match(R, /productionParity/, "labels and handlers are compared with production");
  assert.match(R, /sameState/, "rendering purity is measured");
  assert.match(R, /page\.keyboard\.press\("Enter"\)/, "keyboard activation is exercised");
  assert.match(R, /lightSurfaces/, "the parchment-only claim is measured");
  assert.match(R, /firstChoiceAboveFold/, "the first decision's controls are checked against the fold");
  assert.match(R, /elementFromPoint/, "controls are hit-tested, not only measured");
  assert.match(R, /SIZES = \{ 1440: 900, 1920: 1080 \}/, "both desktop resolutions use their real heights");
  assert.match(R, /gitBlob/, "the source that drew the images is recorded");
});

test("published evidence has no rejects, matches its source blobs and its image hashes", () => {
  assert.ok(fs.existsSync(EVIDENCE), "evidence.json is committed");
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.equal(ev.baseline, "K");
  assert.equal(ev.candidate, "L");
  assert.deepEqual(ev.rejects, [], "the runner recorded no failed contract");
  // Provenance hashes text with LF endings, as the committed blob is checked out on Linux.
  const blob = f => { const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); };
  assert.equal(ev.source.directionSource.gitBlob, blob(path.join(ROOT, ev.source.directionSource.file)), "direction source is the captured source");
  assert.equal(ev.source.lStyles.gitBlob, blob(path.join(ROOT, ev.source.lStyles.file)), "L stylesheet is the captured source");
  assert.equal(ev.source.entry.gitBlob, blob(path.join(ROOT, ev.source.entry.file)), "entry point is the captured source");
  const images = [...Object.values(ev.states.A.renders), ...Object.values(ev.states.A.full), ...Object.values(ev.states.B.renders), ...Object.values(ev.states.B.full)];
  assert.ok(images.length >= 12, "both states, both widths and full pages are published");
  for (const img of images) {
    const file = path.join(ROOT, img.file);
    assert.ok(fs.existsSync(file), img.file + " exists");
    if (img.sha256) assert.equal(crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"), img.sha256, img.file + " is the captured image");
  }
});

test("candidate K remains the untouched baseline", () => {
  assert.match(K, /d\.decisions\.map\(matter\)/, "K still renders the full queue");
  assert.match(K, /scenePaintH\("president-office"/, "K still carries the painted plate");
  assert.match(CSS, /\.xp-K-sheet\{[^}]*background:#f6f0e2/, "K's paper surface is unchanged");
  assert.ok(JS.indexOf("X.L = function") > JS.indexOf("X.K = function"), "L is an alternative beside K, not a replacement");
});
