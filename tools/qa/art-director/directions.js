"use strict";
// Reading one direction out of the prototype file, so a contract can pin exactly what it saw.
// The block is the function body of `X.<letter>`, from its `X.L = function () {` line to the closing `};`.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const SRC = path.join(__dirname, "prototypes", "executive.js");
// The contracts pin text, not a checkout's line endings. A Windows checkout with `core.autocrlf=true` gives this file
// CRLF endings, so the block markers below would miss and every hash would differ from the committed blob. Reading as
// LF makes the same contract hold on Linux, on CI and on a Windows working copy.
const read = () => fs.readFileSync(SRC, "utf8").replace(/\r\n/g, "\n");
function block(letter, src) {
  const text = src || read();
  const start = text.indexOf("  X." + letter + " = function () {");
  if (start < 0) return null;
  const end = text.indexOf("\n  };\n", start);
  if (end < start) return null;
  return text.slice(start, end + 4);
}
const blockHash = (letter, src) => {
  const b = block(letter, src);
  return b ? crypto.createHash("sha256").update(b).digest("hex") : null;
};
// A direction's whole region, including the private helpers it composes (a memo builder is not inside
// the render function). Slicing between markers keeps the contract aimed at the right code.
function region(startMarker, endMarker, src) {
  const text = src || read();
  const a = text.indexOf(startMarker);
  if (a < 0) return null;
  const b = endMarker ? text.indexOf(endMarker, a + startMarker.length) : text.length;
  if (b < 0) return null;
  return text.slice(a, b);
}
module.exports = { SRC, read, block, blockHash, region };
