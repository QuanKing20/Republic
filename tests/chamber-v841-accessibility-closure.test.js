"use strict";
const comparisonRoot = require("../tools/qa/historical-chamber.cjs").historicalRoot();
// CH51 — V8.4.1 accessibility closure contract tests (comparison overlay only; V8.4 and production source preserved).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = comparisonRoot;
const dir84 = path.join(root, "tools/qa/comparison-v8_4"), dir841 = path.join(root, "tools/qa/comparison-v8_4_1");
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const build84 = read(path.join(dir84, "build.py")), build841 = read(path.join(dir841, "build.py"));
const bundle841 = read(path.join(dir841, "bundle.py")), verify841 = read(path.join(dir841, "verify.cjs")), start841 = read(path.join(dir841, "start.html"));
const a11y = read(path.join(dir841, "chamber-v84-a11y.js"));
const A11Y_SHA = "1a812ad8296d6735b54c7e446087942b200f824d2559a242d52543bb34caffca";

test("CH51 V8.4.1 is a separate package that preserves V8.4 tooling and pins", () => {
  assert.match(build841, /root = Path\('dist\/ChamberV841'\)/);
  assert.match(build841, /'schema': 'republic-graphics-comparison-v8_4_1'/);
  assert.match(build841, /'name': 'Chamber Consolidated V8\.4\.1'/);
  assert.match(build841, /'ch51base': '08f66e3f02497f8b4f6b5b552387d9db3cb3c309'/);
  assert.match(build841, /'ch47base': 'a123fd90a5824280687cce33259e7b43e8d21651'/);
  assert.match(build841, /'ch40': '5b492b051a0186652116c2f6241fb549647ca990'/);
  assert.match(build841, /'ch47': '12e991719b05b218d92ed6592dfe80b1caf5f23f'/);
  assert.match(build841, /'chamber-v83-charts', 'chamber-ch40', 'chamber-ch42', 'chamber-ch42-info', 'preview'/);
  assert.match(build841, /'chamber-ch40', 'chamber-ch42', 'chamber-v84-a11y'\]\) \+ '<script src="src\/main\.js">'/);
  assert.match(build841, /a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2/);
  // V8.4 package files stay unchanged
  assert.match(build84, /'schema': 'republic-graphics-comparison-v8_4'/);
  assert.match(build84, /'name': 'Chamber Consolidated V8\.4'/);
  assert.equal(sha(path.join(dir84, "build.py")), "140928959b302a0861bf83ec5894bf8cef6536b9de5c1a3f5bc748205f54facc");
  assert.equal(sha(path.join(dir84, "chamber-ch42.js")), "b4fb447156d798fd2a912dea9ff6df32faf38ec3afc0a61bdb000dd7f8733b39");
  assert.ok(!fs.existsSync(path.join(dir84, "chamber-v84-a11y.js")), "V8.4 has no a11y overlay");
});

test("CH51 copies the V8.4 overlays byte-exact and adds only the a11y overlay", () => {
  for (const f of ["chamber-ch40.css", "chamber-ch40.js", "chamber-ch42.css", "chamber-ch42-info.css", "chamber-ch42.js", "chamber-v83-charts.css", "chamber-v83-charts.js"]) {
    assert.equal(sha(path.join(dir841, f)), sha(path.join(dir84, f)), f + " carried unchanged");
  }
  assert.equal(sha(path.join(dir841, "chamber-v84-a11y.js")), A11Y_SHA);
  assert.match(build841, /chamber-v84-a11y\.js/);
  assert.match(build841, /CH51 V8\.4\.1 accessibility overlay hash mismatch/);
  assert.match(build841, /#325 is not imported/);
});

test("CH51 overlay is default-off, scoped, read-only, and adds tabindex only while a region scrolls", () => {
  const code = a11y.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(code, /\brnd\s*\(|Math\.random|\bnewGame\b|innerHTML/);
  assert.doesNotMatch(code, /\bG\.\w+\s*=|\bNG\.\w+\s*=/);
  assert.match(code, /scrollHeight > el\.clientHeight \+ 1/);
  assert.match(code, /setAttribute\("tabindex", "0"\)/);
  assert.match(code, /removeAttribute\("tabindex"\)/);
  assert.match(code, /dataset\.a11yScroll/);
  assert.match(code, /#pv/);
  assert.match(code, /!el\.querySelector\(FOC\)/);
  assert.doesNotMatch(a11y, /https?:|url\(|assets\//);
});

test("CH51 package metadata, README and START HERE describe V8.4.1 and preserve V8.4", () => {
  assert.match(bundle841, /dist\/ChamberV841/);
  assert.match(bundle841, /republic-graphics-comparison-v8_4_1/);
  assert.match(bundle841, /Chamber consolidated V8\.4\.1/);
  assert.match(bundle841, /CH51 accessibility closure/);
  assert.match(bundle841, /chamber-v84-a11y\.js/);
  assert.match(bundle841, /v84-accessibility-closure/);
  assert.match(verify841, /republic-graphics-comparison-v8_4_1/);
  assert.match(verify841, /CH51 preview marked as keyboard-scrollable/);
  assert.match(verify841, /CH51 tab stop removed when preview no longer scrolls/);
  assert.match(start841, /Chamber consolidated V8\.4\.1/);
  assert.match(start841, /CH51 · Accessibility closure/);
  assert.match(start841, /Game\/index\.html\?ch42=A/);
  assert.doesNotMatch(start841, /Game\/index\.html\?look=original&ch42=/);
  assert.equal(sha(path.join(dir841, "chamber-ch42.js")), "b4fb447156d798fd2a912dea9ff6df32faf38ec3afc0a61bdb000dd7f8733b39");
});

test("CH51 leaves production source and approved national files untouched", () => {
  assert.equal(sha(path.join(root, "src/natview.js")), "3adbc395d2e1bfdd83367965a157e687bbc6de088a0c32400515f0743ef9929e");
  assert.equal(sha(path.join(root, "src/natview.css")), "9014e9a974a393613249600deef0ce8db9a9f1b679155e0e03e0eff27a498a21");
  assert.doesNotMatch(read(path.join(root, "index.html")), /chamber-v84-a11y/);
  assert.ok(!fs.existsSync(path.join(root, "src/chamber-v84-a11y.js")), "a11y overlay lives in the comparison package only");
});
