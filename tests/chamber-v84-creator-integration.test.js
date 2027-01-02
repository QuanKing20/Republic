"use strict";
const comparisonRoot = require("../tools/qa/historical-chamber.cjs").historicalRoot();
// CH47 — V8.4 creator and information overlay integration contract tests (comparison overlay only; production source untouched).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = comparisonRoot;
const dir83 = path.join(root, "tools/qa/comparison-v8_3"), dir84 = path.join(root, "tools/qa/comparison-v8_4");
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const build84 = read(path.join(dir84, "build.py")), bundle84 = read(path.join(dir84, "bundle.py")), verify84 = read(path.join(dir84, "verify.cjs")), start84 = read(path.join(dir84, "start.html"));
const css42 = read(path.join(dir84, "chamber-ch42.css")), info42 = read(path.join(dir84, "chamber-ch42-info.css")), js42 = read(path.join(dir84, "chamber-ch42.js"));
const css40 = read(path.join(dir84, "chamber-ch40.css")), js40 = read(path.join(dir84, "chamber-ch40.js"));
const preview = read(path.join(dir84, "preview.js"));
const GUIDANCE = "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.";

test("CH47 V8.4 is a separate package that preserves V8.3 and wires CH40/CH42 overlays last, default off", () => {
  assert.match(build84, /root = Path\('dist\/ChamberV84'\)/);
  assert.match(build84, /'schema': 'republic-graphics-comparison-v8_4'/);
  assert.match(build84, /'name': 'Chamber Consolidated V8\.4'/);
  assert.match(build84, /'ch47base': 'a123fd90a5824280687cce33259e7b43e8d21651'/);
  assert.match(build84, /'ch40': '5b492b051a0186652116c2f6241fb549647ca990'/);
  assert.match(build84, /'ch47': '12e991719b05b218d92ed6592dfe80b1caf5f23f'/);
  assert.match(build84, /'chamber-v83-charts', 'chamber-ch40', 'chamber-ch42', 'chamber-ch42-info', 'preview'/);
  assert.match(build84, /'chamber-v83-charts', 'chamber-ch40', 'chamber-ch42'\]/);
  assert.match(build84, /c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5/);
  assert.equal(sha(path.join(dir83, "build.py")), "a1aefe6c71a32b09374858d3c5cb31f12b732098662cfe53900b23c73e963a6b", "V8.3 build tooling unchanged");
  assert.equal(sha(path.join(dir83, "chamber-v83-charts.css")), "43980e178708c87f6c1d5e8e8ddf790ab8cc73ba8ed8ef06c01f9cc6dd68f983", "CH43 CSS unchanged");
  assert.equal(sha(path.join(dir83, "chamber-v83-charts.js")), "aff6429e007b13d2ab3fe349bd63a07881d79c6fecc46f4b4f3f8305f873353d", "CH43 JS unchanged");
  assert.equal(sha(path.join(dir84, "chamber-v83-charts.css")), "43980e178708c87f6c1d5e8e8ddf790ab8cc73ba8ed8ef06c01f9cc6dd68f983", "CH43 CSS carried unchanged");
  assert.equal(sha(path.join(dir84, "chamber-v83-charts.js")), "aff6429e007b13d2ab3fe349bd63a07881d79c6fecc46f4b4f3f8305f873353d", "CH43 JS carried unchanged");
  assert.equal(sha(path.join(root, "src/natview.js")), "3adbc395d2e1bfdd83367965a157e687bbc6de088a0c32400515f0743ef9929e", "production natview.js unchanged");
  assert.equal(sha(path.join(root, "src/natview.css")), "9014e9a974a393613249600deef0ce8db9a9f1b679155e0e03e0eff27a498a21", "production natview.css unchanged");
  assert.match(bundle84, /'republic-graphics-comparison-v8_4'/);
  assert.match(bundle84, /Republic \| Chamber consolidated V8\.4/);
  assert.match(verify84, /republic-graphics-comparison-v8_4/);
  assert.match(start84, /CH47 · Creator and information overlays/);
  assert.match(start84, /Chamber consolidated V8\.4/);
  assert.match(js42, /default off/);
});

test("CH47 transfers the exact #326 overlays and #321 CH40 dependency", () => {
  const expected = {
    "chamber-ch42.css": "af4ea34a73945e0dc1285ab1bd0cc028edbccf0575ad921e52060e5b924f9d28",
    "chamber-ch42-info.css": "79595f86dd918e6a9a8a5dfbff1ef7955af2a2ff38f05ecadc8c64359a5a11cf",
    "chamber-ch42.js": "b4fb447156d798fd2a912dea9ff6df32faf38ec3afc0a61bdb000dd7f8733b39",
    "chamber-ch40.css": "c71ada13f7ec613de1b91f559c47748144908440a03de83a7166c3d79e4bdf0d",
    "chamber-ch40.js": "c576fde6215bd99859487b00e23e2f3eb338357c763fadb7e5eb105369c6971e"
  };
  for (const [f, h] of Object.entries(expected)) assert.equal(sha(path.join(dir84, f)), h, f);
  assert.match(build84, /raw_blob\(_pr, _src\) != \(here \/ _dst\)\.read_bytes\(\)/);
  for (const src of ["tools/qa/comparison-ch42/ch42.css", "tools/qa/comparison-ch42/info.css", "tools/qa/comparison-ch42/ch42.js", "tools/qa/comparison-ch40/ch40.css", "tools/qa/comparison-ch40/ch40.js"]) assert.ok(build84.includes(src), src + " pinned");
  assert.match(build84, /#325 is not imported/);
  assert.doesNotMatch(build84, /Pins.*325|pins\['325'\]/);
});

test("CH47 overlays are default-off, scoped, read-only and use approved existing art only", () => {
  assert.match(css42, /html\[data-ch42="A"\]/); assert.match(css42, /html\[data-ch42="B"\]/);
  assert.match(css42, /\.ch42-file/); assert.match(css42, /\.ch42-years/); assert.match(css42, /\.dossier>div\{columns:2/);
  assert.match(info42, /html\[data-ch42i="R"\]/); assert.match(info42, /\.office-press/); assert.match(info42, /\.office-district-note/);
  assert.doesNotMatch(css42 + info42 + css40, /url\(|assets\//);
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const js42code = strip(js42), js40code = strip(js40);
  assert.doesNotMatch(js42code, /\brnd\s*\(|Math\.random|\bnewGame\b/);
  assert.doesNotMatch(js42code, /\bG\.\w+\s*=|\bNG\.\w+\s*=/);
  assert.match(js42, /const safe = s => typeof esc === "function"/);
  assert.match(js42, /safe\(NG\.nm/); assert.match(js42, /safe\(bg\.job\)/);
  assert.match(js42, /html\.dataset\.ch42i = "R"; if \(window\.CH40\) CH40\.set\("A"\)/);
  assert.match(js42, /KeyC/); assert.match(js40, /KeyK/);
  assert.match(js42, /Press echo · /); assert.match(js42, /p\.querySelectorAll\("article"\)\.length/);
  assert.match(js40, /const ART = \{ People: "campaign-hq", Stories: "news-room" \}/);
  for (const plate of ["campaign-hq", "news-room", "archives"]) assert.ok(fs.existsSync(path.join(root, "assets/scenes", plate + ".webp")), plate + " plate exists");
  assert.doesNotMatch(js40code, /\brnd\s*\(|Math\.random|\bnewGame\b|innerHTML/);
});

test("CH47 preserves V8.3 corrections, presets, national default and unique legislative guidance", () => {
  const presets = [...preview.matchAll(/^\s+(dusk|ink|studio|original): \[(.*)\],?$/gm)];
  assert.equal(presets.length, 4);
  for (const [, name, body] of presets) {
    const values = [...body.matchAll(/"([^"]+)"/g)].map(m => m[1]);
    assert.equal(values.length, 14, name);
    assert.equal(values[13], "original", name + " keeps national original");
  }
  assert.match(build84, /'defaultNational': 'original/);
  assert.match(build84, new RegExp("'guidanceText': '" + GUIDANCE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "'"));
  assert.doesNotMatch(js42 + js40, /Preview\.national\s*=|ST\.nat\s*=/);
  assert.match(start84, /default off/);
  assert.match(start84, /Game\/index\.html\?ch42=A/);
  assert.doesNotMatch(start84, /Game\/index\.html\?look=original&ch42=/);
});

test("CH47 extracted verification covers creator A/B, R info, default off, independent switches and CH43", () => {
  assert.match(verify84, /CH47 overlays loaded and default off/);
  assert.match(verify84, /CH47 creator A candidate file renders/);
  assert.match(verify84, /CH47 creator B studio strip renders/);
  assert.match(verify84, /CH47 R information overlay builds on CH40 A/);
  assert.match(verify84, /CH47 default national remains original under overlays/);
  assert.match(verify84, /CH43 Office decision animation disabled under foundation/);
  assert.match(verify84, /m\.inputs\.ch47Integration\.sources/);
  assert.match(bundle84, /CH47 overlay not wired/);
});
