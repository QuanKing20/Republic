"use strict";
// The rejected Candidate J must not come back. These are the source contracts behind the visual review:
// every queued matter in the document with its full body and every option, no generic "Decide" that takes
// the first choice, no second presidential portrait, and a paper sheet with an actual edge.
//
// Each contract is checked against direction K and, as a negative control, against direction J — the design
// the independent critic rejected. A test that passes on K and also passes on J would prove nothing.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
// Normalised to LF: a Windows checkout with `core.autocrlf=true` stores CRLF, and the block marker below is a
// line-oriented contract, not a claim about a working copy's endings.
const JS = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/executive.js"), "utf8").replace(/\r\n/g, "\n");
const CSS = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/executive.css"), "utf8");

function block(letter) {
  const start = JS.indexOf("  X." + letter + " = function () {");
  assert.ok(start >= 0, "direction " + letter + " exists");
  const end = JS.indexOf("\n  };\n", start);
  assert.ok(end > start, "direction " + letter + " is a complete function");
  return JS.slice(start, end);
}
const K = block("K"), J = block("J");

/** The critique's functional contract, as a predicate so the rejected candidate can be run through it. */
function fullDesk(src) {
  return src.includes("data-matter=") && /d\.decisions\.map\(matter\)/.test(src) &&
    src.includes("it.opts.map") && !src.includes("it.opts[0]") &&
    !src.includes("slice(0, 180)") && !src.includes('String(it.body || "").slice');
}
test("every queued matter keeps its full text and every option", () => {
  assert.equal(fullDesk(K), true, "K renders every matter in full with all options");
  assert.equal(fullDesk(J), false, "the rejected J fails the same contract");
});
test("the brief contains no generic Decide button that performs the first option", () => {
  assert.doesNotMatch(K, />Decide<\/button>/, "K has no unlabelled decision action");
  assert.doesNotMatch(K, /revealWorkspaceSection/, "K does not point at a desk that is absent from the page");
  assert.ok(K.includes("bSet('${k}',-1)"), "the ledger steps down through the real handler");
  assert.ok(K.includes("inboxAct(${it.id},'${o.id}')"), "each option calls inboxAct with its own id");
  assert.match(J, />Decide<\/button>/, "J's generic button is still visible in the rejected source");
});
test("the president's portrait is not printed twice", () => {
  assert.doesNotMatch(K, /portrait\(d\.me/, "K does not repeat the shell's Presidential portrait");
  assert.match(K, /scenePaintH\("president-office"/, "K uses the painted room instead");
  assert.match(J, /portrait\(d\.me/, "J did repeat it");
});
test("the paper sheet has a visible edge and a framed mat", () => {
  assert.match(CSS, /\.xp-K-mat\{[^}]*padding:16px/, "the mat frames the sheet");
  assert.match(CSS, /\.xp-K-sheet\{[^}]*border:1px solid #8f7b52/, "the sheet has a dark paper edge");
  assert.match(CSS, /body\[data-exp="K"\] \.xp-K-sheet th\{[^}]*background:#ece1c9/, "table headers stay on paper");
});
test("a settled budget is a sentence, not seven zero rows", () => {
  assert.match(K, /d\.B\.st === "done"[\s\S]*xp-K-note[\s\S]*next request opens with the new year/, "settled years state the fact");
  assert.match(K, /BAREA\.map\(k => `<tr>/, "an open year keeps its adjustable ledger");
});
test("the evidence runner checks the defects the picture cannot show", () => {
  const R = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/refine.js"), "utf8");
  assert.match(R, /productionParity/, "actions are compared with production, not just counted");
  assert.match(R, /sameState/, "rendering purity is measured");
  assert.match(R, /scrollIntoView/, "each control is actually scrolled clear of the fixed bar");
  assert.match(R, /presidentInDocument/, "duplicate Presidential portraiture is counted in the whole document");
  assert.match(R, /bottomClearance/, "the page's clearance above the bar is measured");
  assert.match(R, /dispatchPass/, "the receipt prints how many options dispatched their own handler");
});
