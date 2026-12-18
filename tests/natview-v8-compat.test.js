"use strict";
// CHAMBER 18: V8 integration regressions for CH19 CSS isolation and Foundation theme compatibility.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, "..");

test("CH19 national bar class .nv-b is scoped under .nvr so it cannot affect Night view .nv-b", () => {
  const css = fs.readFileSync(path.join(root, "src/natview.css"), "utf8").replace(/\r\n/g, "\n");
  assert.match(css, /\.nvr \.nv-b\{/, "national bar selector scoped under .nvr");
  assert.match(css, /\.nvr \.nv-b i\{/, "national bar fill selector scoped under .nvr");
  assert.equal(/(^|[},])\s*\.nv-b(?![a-zA-Z0-9_-])/.test(css), false, "no unscoped .nv-b selector remains");
  const night = fs.readFileSync(path.join(root, "src/nightview.js"), "utf8");
  assert.match(night, /class="night nv-b"/, "Night B still uses its .nv-b dialog class");
});

test("Foundation generic button rules exclude the CH19 national screen subtree", () => {
  const css = fs.readFileSync(path.join(root, "tools/qa/comparison-v8/chamber-foundation.css"), "utf8");
  const exclusions = (css.match(/:not\(\.nvr \*\)/g) || []).length;
  assert.ok(exclusions >= 20, "Foundation button rules exclude .nvr descendants: " + exclusions);
  const generic = css.match(/html\[data-ch-theme="foundation"\] \.view button[^{]*\{/g) || [];
  assert.ok(generic.length >= 1, "generic Foundation button rules present");
  for (const rule of generic) assert.ok(rule.includes(":not(.nvr *)"), "generic Foundation rule excludes .nvr: " + rule.slice(0, 80));
});
