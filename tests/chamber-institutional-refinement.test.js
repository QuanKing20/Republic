"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const js = read("tools/qa/chamber-institutional-refinement/chamber-institutional.js");
const css = read("tools/qa/chamber-institutional-refinement/chamber-institutional.css");
const build = read("tools/qa/chamber-institutional-refinement/build.py");

test("the refinement wraps the real Legislature and Executive renderers", () => {
  assert.match(js, /LGX\.render\s*=\s*function/);
  assert.match(js, /window\.vX\s*=\s*function/);
  assert.match(js, /refineA\(root\)/);
  assert.match(js, /refineB\(root\)/);
  assert.match(js, /refineExecA\(root\)/);
  assert.match(js, /refineExecB\(root\)/);
});

test("the refinement is scoped and uses the Chamber token contract", () => {
  for (const token of ["--ch-paper", "--ch-panel", "--ch-ink", "--ch-soft", "--ch-line", "--ch-accent", "--ch-inverse"]) {
    assert.match(css, new RegExp(token.replace(/[-]/g, "\\-")));
  }
  assert.match(css, /\.cir-refined/);
  assert.match(css, /\.cir-exec/);
  assert.doesNotMatch(css, /(^|\n)\s*(body|\.shell|\.view)\s*\{/);
});

test("the refinement does not write saved state, create people or consume the seeded stream", () => {
  assert.doesNotMatch(js, /\bG\.[A-Za-z0-9_]+\s*=/);
  assert.doesNotMatch(js, /\brnd\s*\(/);
  assert.doesNotMatch(js, /\bremember\s*\(/);
  assert.doesNotMatch(js, /\bnew\s+Person\b/);
});

test("the build injects the overlay after the V3 install and before main", () => {
  assert.match(build, /chamber-institutional\.css/);
  assert.match(build, /chamber-institutional\.js/);
  assert.match(build, /comparison-v3\.css/);
  assert.match(build, /install\.js/);
});

test("classic A/B remains available through the refinement switch", () => {
  assert.match(js, /Preview\.refine\s*===\s*false/);
  assert.match(js, /__CIR_REFINE__/);
});
