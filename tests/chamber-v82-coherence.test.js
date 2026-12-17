const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const dir82 = path.join(root, "tools/qa/comparison-v8_2");
const css = fs.readFileSync(path.join(dir82, "chamber-office-national.css"), "utf8");
const js = fs.readFileSync(path.join(dir82, "chamber-office-national.js"), "utf8");
const build82 = fs.readFileSync(path.join(dir82, "build.py"), "utf8");
const build8 = fs.readFileSync(path.join(root, "tools/qa/comparison-v8/build.py"), "utf8");
const build81 = fs.readFileSync(path.join(root, "tools/qa/comparison-v8_1/build.py"), "utf8");
const preview = fs.readFileSync(path.join(dir82, "preview.js"), "utf8");
const screens = fs.readFileSync(path.join(root, "src/screens.js"), "utf8");
const lgFloor = fs.readFileSync(path.join(root, "src/lg-floor.css"), "utf8");
const help = fs.readFileSync(path.join(root, "src/help.js"), "utf8");
const encyc = fs.readFileSync(path.join(root, "src/encyc.js"), "utf8");
const scenes = fs.readFileSync(path.join(root, "src/scenes.js"), "utf8");
const GUIDANCE = "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.";

test("CH37 CH34 overlay is wired only into the V8.2 comparison build", () => {
  assert.match(build82, /'chamber-office-national\.css', 'chamber-office-national\.js'\]/);
  assert.match(build82, /'chamber-institutional', 'chamber-office-national', 'preview'/);
  assert.match(build82, /'chamber-institutional', 'chamber-art', 'chamber-office-national'\]/);
  assert.doesNotMatch(build8, /chamber-office-national/);
  assert.doesNotMatch(build81, /chamber-office-national/);
});

test("CH37 CH34 overlay inventory is scoped to the foundation theme and approved plates", () => {
  const urls = [...css.matchAll(/url\("\.\.\/assets\/scenes\/([\w-]+)\.webp"\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(urls)].sort(), ["archives", "economic-office", "national-atlas", "power-grid"]);
  for (const k of new Set(urls)) {
    assert.ok(fs.existsSync(path.join(root, "assets/scenes", k + ".webp")), k + " plate exists");
    assert.ok(scenes.includes('"' + k + '"'), k + " is a registered optional scene");
  }
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map(s => s.trim()).filter(s => s && !s.startsWith("@media"));
  assert.ok(rules.length > 10);
  for (const r of rules) assert.ok(r.startsWith('html[data-ch-theme="foundation"]'), "unscoped rule: " + r.slice(0, 60));
  const code = js.replace(/\/\/.*$/gm, "").replace(/`[^`]*`/g, "``");
  assert.doesNotMatch(code, /\brnd\(|Math\.random|\bG\.\w+\s*=[^=]/);
  assert.match(js, /data-ch-theme"\) === "foundation"/);
  assert.match(js, /isConnected/);
});

test("CH37 preserves the unique visible Legislature guidance from V8.1", () => {
  assert.ok(screens.includes(GUIDANCE), "exact warning exists on the Legislature agenda card");
  assert.ok(!help.includes(GUIDANCE), "warning is not duplicated in the guide");
  assert.ok(!encyc.includes(GUIDANCE), "warning is not duplicated in the encyclopedia");
  assert.ok(lgFloor.includes("CH27/CH29: playability corrections"), "CH27/CH29 block preserved");
  assert.ok(!/\.career-brief-head p\{display:none\}/.test(lgFloor), "guidance paragraph is not hidden");
  assert.ok(!css.includes("career-brief-head"), "CH34 overlay does not touch the guidance band");
  assert.ok(!js.includes("career-brief-head"), "CH34 overlay does not touch the guidance band");
});

test("CH37 keeps every preset and the default national choice unchanged", () => {
  assert.match(preview, /Previous V7 designs are preserved unchanged: national defaults to original in every preset/);
  const presets = [...preview.matchAll(/^\s+(dusk|ink|studio|original): \[(.*)\],?$/gm)];
  assert.equal(presets.length, 4);
  for (const [, name, body] of presets) {
    const values = [...body.matchAll(/"([^"]+)"/g)].map(m => m[1]);
    assert.equal(values.length, 14, name + " has 14 fields");
    assert.equal(values[13], "original", name + " keeps national original");
  }
  assert.match(css, /\.nv-nation>\.nv-head::before/);
  assert.doesNotMatch(js, /Preview\.national\s*=|ST\.nat\s*=/);
  assert.ok(fs.readFileSync(path.join(dir82, "build.py"), "utf8").includes("'defaultNational': 'original"));
});

test("CH37 pins the independent Energy band correction at 2560 auto-zoom", () => {
  assert.match(css, /\.nv-skywrap::before\{[^}]*height:86px/);
  assert.match(css, /\.nv-skywrap>\.nv-sky\{margin-top:86px/);
  assert.match(build82, /CH37 corrected CH34 CSS hash mismatch/);
  assert.match(build82, /90d310bd3c0525d7831148b4c9d1c1882ec0e9d8eebbd8f05176c09830a02df1/);
});
