"use strict";
const comparisonRoot = require("../tools/qa/historical-chamber.cjs").historicalRoot();
// CH43 — V8.3 chart and accessibility corrections contract tests (comparison overlay; production source untouched).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { newGame } = require("./harness.js");
const root = comparisonRoot;
const dir82 = path.join(root, "tools/qa/comparison-v8_2"), dir83 = path.join(root, "tools/qa/comparison-v8_3");
const read = p => fs.readFileSync(p, "utf8");
const css = read(path.join(dir83, "chamber-v83-charts.css"));
const js = read(path.join(dir83, "chamber-v83-charts.js"));
const build83 = read(path.join(dir83, "build.py"));
const bundle83 = read(path.join(dir83, "bundle.py"));
const verify83 = read(path.join(dir83, "verify.cjs"));
const preview = read(path.join(dir83, "preview.js"));
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const GUIDANCE = "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.";

test("CH43 V8.3 is a separate package that preserves V8.2 and wires its overlay last", () => {
  assert.match(build83, /root = Path\('dist\/ChamberV83'\)/);
  assert.match(build83, /'schema': 'republic-graphics-comparison-v8_3'/);
  assert.match(build83, /'name': 'Chamber Consolidated V8\.3'/);
  assert.match(build83, /'v82base': '1c7f21ccc2cf7673ad13c6965641998ad5b1553c'/);
  assert.match(build83, /01cca02b7d2d5168bbc35dd6f873497d7688bf37484b1c8c5dbdc1f37b34c385/);
  assert.match(build83, /'chamber-office-national', 'chamber-v83-charts', 'preview'/);
  assert.match(build83, /'chamber-office-national', 'chamber-v83-charts'\]/);
  assert.match(build83, /'chamber-v83-charts\.css': '43980e178708c87f6c1d5e8e8ddf790ab8cc73ba8ed8ef06c01f9cc6dd68f983'/);
  assert.match(build83, /'chamber-v83-charts\.js': 'aff6429e007b13d2ab3fe349bd63a07881d79c6fecc46f4b4f3f8305f873353d'/);
  assert.equal(sha(path.join(dir82, "chamber-office-national.css")), sha(path.join(dir83, "chamber-office-national.css")), "V8.2 CH37 overlay CSS copied unchanged");
  assert.equal(sha(path.join(dir82, "chamber-office-national.js")), sha(path.join(dir83, "chamber-office-national.js")), "V8.2 CH34 overlay JS copied unchanged");
  assert.equal(sha(path.join(dir82, "build.py")), "5c69cf8ff85d3aeb6015859d192d7516a158a3a29ff983e67b66dab97df5cec3", "prior V8.2 build tooling unchanged");
  assert.equal(sha(path.join(root, "src/natview.js")), "3adbc395d2e1bfdd83367965a157e687bbc6de088a0c32400515f0743ef9929e", "production natview.js file hash unchanged");
  assert.equal(sha(path.join(root, "src/natview.css")), "9014e9a974a393613249600deef0ce8db9a9f1b679155e0e03e0eff27a498a21", "production natview.css file hash unchanged");
  assert.match(bundle83, /'republic-graphics-comparison-v8_3'/);
  assert.match(bundle83, /'v83-chart-accessibility'/);
  assert.match(verify83, /"chamber-v83-charts\.js"/);
  assert.match(verify83, /CH43 Office decision animation disabled under foundation/);
});

test("CH43 overlay CSS corrects the foundation Office decision contrast cause without hiding content", () => {
  assert.match(css, /html\[data-ch-theme="foundation"\] \.office-desk \.it\{animation:none\}/);
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  assert.equal((code.match(/\{/g) || []).length, 4, "four braces (two rules plus one narrow-zoom media query wrapping its rule)");
  assert.ok(code.includes('@media (max-width:700px){'), "narrow-zoom media query scoped to the record filter");
  for (const m of code.matchAll(/html\[data-ch-theme="foundation"\][^{}]+\{/g)) assert.ok(m[0].length > 0, "foundation-scoped selector");
  assert.equal((code.match(/html\[data-ch-theme="foundation"\]/g) || []).length, 3, "every selector starts with the foundation scope");
  assert.match(css, /select#vt\{max-width:100%;min-width:0\}/);
  assert.match(css, /input#vq\{flex-basis:100%!important\}/);
  assert.doesNotMatch(css, /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0/);
});

test("CH43 overlay JS is pure post-render DOM/attribute correction for demonstrated defects", () => {
  const code = js.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'(?:[^'\\]|\\.)*'/g, "''");
  assert.doesNotMatch(code, /\brnd\s*\(|Math\.random|\bG\s*\.|\.push\s*\(|innerHTML|\bnewGame\b/);
  assert.match(js, /querySelector\("main\.view"\)/);
  assert.match(js, /querySelectorAll\("\.nv-rk\[role='button'\]"\)/);
  assert.match(js, /aria\.includes\(label\)/);
  assert.match(js, /label \+ " — " \+ aria/);
  assert.match(js, /vb\[2\] === 560/);
  assert.match(js, /"0 0 584 "/);
  assert.match(js, /t\.getAttribute\("y"\) === "12"/);
  assert.match(js, /t\.setAttribute\("y", "16"\)/);
  assert.match(js, /\.nv-hist svg\.nv-tl/);
  assert.match(js, /vb\[3\] \+ 6/);
  assert.match(js, /\.nv-nation svg\.nv-rkstrip/);
  assert.match(js, /vb\[3\] \+ 4/);
  assert.match(js, /window\.render0 = function/);
});

test("CH43 preserves the original national default, unique guidance and approved assets", () => {
  const presets = [...preview.matchAll(/^\s+(dusk|ink|studio|original): \[(.*)\],?$/gm)];
  assert.equal(presets.length, 4);
  for (const [, name, body] of presets) {
    const values = [...body.matchAll(/"([^"]+)"/g)].map(m => m[1]);
    assert.equal(values.length, 14, name);
    assert.equal(values[13], "original", name + " keeps national original");
  }
  assert.match(build83, /'defaultNational': 'original/);
  assert.match(build83, new RegExp("'guidanceText': '" + GUIDANCE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "'"));
  assert.doesNotMatch(js, /Preview\.national\s*=|ST\.nat\s*=|data-ch-theme.*=/);
  assert.doesNotMatch(js, /innerHTML|style\.|className/);
  assert.match(css, /\.office-desk \.it/);
  assert.doesNotMatch(css, /assets\/|url\(/);
});

test("CH43 leaves national chart data, units and numeric tables intact", () => {
  const g = newGame("OH", "D", 21);
  g.run("render=function(){};ST.nat=1;ENSUB='st';for(let i=0;i<5;i++)nq(1)");
  const en = g.run("nvEnergy()");
  assert.match(en, /Where the power comes from, and what it costs/);
  assert.match(en, /Generation<tspan class="nv-ax" dx="6">TWh a year<\/tspan>/);
  assert.match(en, /Retail price<tspan class="nv-ax" dx="6">cents per kWh<\/tspan>/);
  assert.match(en, /Show the numbers/);
  assert.match(en, /Natural gas/);
  const rows = (en.match(/<tr><th scope="row">Q\d/g) || []).length;
  const quarters = g.run("(G.S.OH.en.h||[]).slice(-40).length");
  assert.equal(rows, quarters, "one table row per plotted quarter");
  assert.match(en, /aria-label="Electricity generation by source, with the retail price on its own scale below\. The numbers are listed below the chart\."/);
  g.run("ENSUB='map'");
  const map = g.run("nvEnergy()");
  assert.match(map, /enMapH|Clean power share/);
  g.run("tab='State';ST.nat=1");
  const nat = g.run("nvNation()");
  assert.match(nat, /All fifty states, highest first/);
  assert.match(nat, /nv-rkstrip/);
  assert.match(nat, /aria-label="Ohio: [^"]*highest"/, "rank-strip data label preserved");
  assert.ok((nat.match(/class="nv-rk[ "']/g) || []).length >= 50, "fifty rank-strip buttons remain");
  g.run("tab='History';ST.nat=1;HSUB='world'");
  const hist = g.run("nvHist()");
  assert.match(hist, /Timeline of recorded events from/);
  assert.match(hist, /Keyboard: Tab into the timeline/);
  const st0 = g.run("JSON.stringify([G,R])"), h2 = g.run("nvHist()");
  assert.equal(h2, hist, "history render is deterministic");
  assert.equal(g.run("JSON.stringify([G,R])"), st0, "render does not mutate G or consume rnd()");
});

test("CH43 V8.3 build and verification pin the snapshot source identity and new evidence", () => {
  assert.match(build83, /'v82Predecessor': \{/);
  assert.match(build83, /'head': '1c7f21ccc2cf7673ad13c6965641998ad5b1553c'/);
  assert.match(build83, /'packagedRevision': '416f86039bf3705cf3de39832d55b943bdce55dc'/);
  assert.match(build83, /'zip': \{'path': '\.\.\/chamber-v82-coherence\/dist\/Republic-Chamber-V8\.2-1217\.zip', 'bytes': 38302489/);
  assert.match(build83, /'ch43Integration': \{/);
  assert.match(build83, /'corrections': \[/);
  assert.equal((build83.match(/'id': 'office-carry-pledge-contrast'|'id': 'ohio-rank-strip-accessible-name'|'id': 'energy-generation-legend-clipping'|'id': 'history-timeline-quarter-label-clipping'|'id': 'nation-rank-strip-abbreviation-clipping'|'id': 'history-record-filter-zoom-overflow'/g) || []).length, 6);
  assert.match(build83, /'id': 'v83-chart-accessibility'/);
});
