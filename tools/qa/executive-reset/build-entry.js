#!/usr/bin/env node
"use strict";
// Writes executive-preview.html: the shipped index.html plus the two Executive reset files and a default of layout A.
// index.html itself is not edited (the pinned Executive evidence measures it); integration adds the same two lines there.
// Usage: node tools/qa/executive-reset/build-entry.js [--check]
const fs = require("fs"), path = require("path"), root = path.resolve(__dirname, "../../..");
function build() {
  let h = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const css = '<link rel="stylesheet" href="src/exdesk.css">', js = '<script src="src/exview.js"></script>';
  if (!h.includes(css) || !h.includes(js)) throw new Error("index.html no longer has the anchors this builder needs");
  h = h.replace(css, css + '\n<link rel="stylesheet" href="src/exgov.css">');
  h = h.replace(js, js + '\n<script>window.XG_DEFAULT="a"</script>\n<script src="src/exgov.js"></script>');
  return h.replace("<title>", "<title>PREVIEW · ").replace(/(<body[^>]*>)/, '$1');
}
const out = path.join(root, "executive-preview.html"), h = build();
if (process.argv.includes("--check")) { if (!fs.existsSync(out) || fs.readFileSync(out, "utf8") !== h) { console.error("executive-preview.html is out of date; run build-entry.js"); process.exit(1); } console.log("up to date"); }
else { fs.writeFileSync(out, h); console.log("wrote " + path.relative(root, out)); }
