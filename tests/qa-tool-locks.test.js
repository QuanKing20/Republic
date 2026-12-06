// Claude 2 QA lane (issue #65 / PR #104 "exact dependency locks"): browser-driving QA tools were installed with
// `npm install --no-save playwright ...` in 11 workflow steps, so every CI run could silently test with a new Playwright and Chromium.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, ".."), pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")), lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
const wfDir = path.join(root, ".github", "workflows"), workflows = fs.readdirSync(wfDir).filter(f => /\.ya?ml$/.test(f)).map(f => [f, fs.readFileSync(path.join(wfDir, f), "utf8")]);

test("QA tool versions are exact in package.json and the lock agrees, with integrity hashes from the public registry", () => {
  const dev = pkg.devDependencies; assert.deepEqual(Object.keys(dev).sort(), ["axe-core", "pixelmatch", "playwright", "pngjs"]);
  for (const [n, v] of Object.entries(dev)) { assert.match(v, /^\d+\.\d+\.\d+$/, n + " is pinned to one exact version, not a range"); assert.equal(lock.packages["node_modules/" + n].version, v, "lock has " + n + "@" + v); assert.deepEqual(lock.packages[""].devDependencies, dev); }
  assert.equal(lock.packages["node_modules/playwright-core"].version, dev.playwright, "the browser driver and its core are the same release");
  for (const [k, p] of Object.entries(lock.packages)) { if (!k) continue; assert.match(p.integrity || "", /^sha512-/, k + " has an integrity hash"); assert.match(p.resolved, /^https:\/\/registry\.npmjs\.org\//, k + " comes from the public registry"); assert.ok(!p.hasInstallScript, k + " runs no install script"); }
});

test("no workflow installs a QA tool without the lock", () => {
  const offenders = [];
  for (const [f, s] of workflows) s.split("\n").forEach((l, i) => { if (/\bnpm\s+(?:install|i)\b/.test(l) && /playwright|axe-core|pngjs|pixelmatch/.test(l)) offenders.push(f + ":" + (i + 1)); });
  assert.deepEqual(offenders, []);
  let browserSteps = 0;
  for (const [f, s] of workflows) for (const l of s.split("\n")) if (/npx playwright install/.test(l)) { browserSteps++; assert.match(l, /npm ci --ignore-scripts\b.*&&\s*npx playwright install/, f + ": the browser is installed for the locked Playwright"); }
  assert.ok(browserSteps >= 11, "the scan found the browser-install steps (" + browserSteps + ")");
});

test("the local setup script installs the same locked versions", () => {
  const ps = fs.readFileSync(path.join(root, "scripts", "windows", "setup-qa-tools.ps1"), "utf8");
  assert.match(ps, /npm ci\b|npm run qa:install/, "scripts/windows/setup-qa-tools.ps1 must use the lock, not 'npm install --no-save playwright'");
});
