const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const dir = path.join(root, "tools/qa/comparison-v8");
const css = fs.readFileSync(path.join(dir, "chamber-office-national.css"), "utf8");
const js = fs.readFileSync(path.join(dir, "chamber-office-national.js"), "utf8");
const build = fs.readFileSync(path.join(dir, "build.py"), "utf8");
const scenes = fs.readFileSync(path.join(root, "src/scenes.js"), "utf8");

test("CH34 overlay is wired into the V8 build as a stylesheet and a script after install.js", () => {
  assert.match(build, /'chamber-office-national\.css', 'chamber-office-national\.js'\]/);
  assert.match(build, /'chamber-institutional', 'chamber-office-national', 'preview'/);
  assert.match(build, /'chamber-institutional', 'chamber-art', 'chamber-office-national'\]/);
});

test("CH34 national painted layer uses only approved existing scene plates", () => {
  const urls = [...css.matchAll(/url\("\.\.\/assets\/scenes\/([\w-]+)\.webp"\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(urls)].sort(), ["archives", "economic-office", "national-atlas", "power-grid"]);
  for (const k of new Set(urls)) {
    assert.ok(fs.existsSync(path.join(root, "assets/scenes", k + ".webp")), k + " plate exists");
    assert.ok(scenes.includes('"' + k + '"'), k + " is a registered optional scene");
  }
});

test("CH34 rules are scoped to the Chamber foundation theme, so the original look is untouched", () => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}").map(s => s.trim()).filter(s => s && !s.startsWith("@media"));
  assert.ok(rules.length > 10);
  for (const r of rules) assert.ok(r.startsWith('html[data-ch-theme="foundation"]'), "unscoped rule: " + r.slice(0, 60));
  assert.match(js, /data-ch-theme"\) === "foundation"/);
});

test("CH34 Office overlay never touches game state or the seeded stream", () => {
  const code = js.replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\brnd\(|Math\.random|\bG\.\w+\s*=[^=]/);
  assert.match(js, /isConnected/);
});
