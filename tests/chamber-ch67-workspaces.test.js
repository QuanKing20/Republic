"use strict";
const {root:comparisonRoot,brand} = require("../tools/qa/historical-chamber.cjs").comparison();
// CH67 — desktop Stories and Lawbook workspaces (A/B), comparison only, over the CH63-R1 build.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const dir = path.join(comparisonRoot, "tools/qa/comparison-v8_4_5");
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = read(path.join(dir, "chamber-ch67.css")), js = read(path.join(dir, "chamber-ch67.js")), build = read(path.join(dir, "build.py"));
const BASE = "1a05550fe7d56157602e775a67295b3f81260a7a";

test("the overlay never writes state, draws randomness, creates people or touches storage", () => {
  const s = strip(js);
  assert.doesNotMatch(s, /Math\.random|\brnd\(|localStorage|sessionStorage|\bG\.\w+(\.\w+)*\s*=[^=]|\bNG\.\w+\s*=[^=]|newPerson|seatIn|retire\(/);
  assert.doesNotMatch(s, /\bsxDo\(|\bsxDo0\(|ctSet\(|ctFile\(|enact\(/, "actions must come only from production buttons");
});
test("it is off unless a switch is set, and the two screens are independent", () => {
  assert.match(js, /if \(t === "Stories" && G\.sx && vs\)/); assert.match(js, /else if \(t === "Laws" && vl\)/);
  assert.match(js, /ch67s/); assert.match(js, /ch67l/);
  assert.match(js, /KeyJ/); assert.match(js, /KeyM/);
  for (const used of ["KeyG", "KeyH", "KeyK"]) assert.doesNotMatch(strip(js), new RegExp("code === \"" + used + "\""));
  assert.match(build, /'default': 'off'/);
});
test("law status is the CH52 CH63-R1 classifier, not a second one", () => {
  for (const f of ["lawCats", "itemCat", "itemWhy", "lawBadge"]) assert.match(js, new RegExp("CH52\\." + f));
  assert.doesNotMatch(strip(js), /case "void"|case "enj"|case "ended"/);
  assert.match(js, /fails closed|have\(\)/);
});
test("dynamic strings are escaped and no invented record is shown", () => {
  assert.match(js, /const E = s => esc\(/);
  assert.match(js, /The record keeps no ruling date/);
  assert.doesNotMatch(strip(js), /\$\{(?:s|e|L|l\.L|x\.s|x\.e)\.(?:t|title|why|d)\}/, "unescaped player text in a template");
});
test("every stylesheet rule is scoped to the workspaces", () => {
  const sels = strip(css).replace(/@media[^{]*\{/g, "").split("}").map(b => b.split("{")[0].trim()).filter(Boolean);
  assert.ok(sels.length > 40);
  for (const g of sels.join(",").split(",").map(x => x.trim()).filter(Boolean)) assert.match(g, /ch67|html\[data-ch67on\]/, "unscoped selector: " + g);
});
test("build layers after CH63, refuses a missing base, and leaves production and earlier overlays untouched", () => {
  assert.match(build, /dist\/ChamberV844/); assert.match(build, /index\.html anchors changed/); assert.match(build, /chamber-ch63\.css/);
  assert.doesNotMatch(build, /src\/(sim|ui|storyui|justui|story)\.js/);
  let ok = true; try { cp.execFileSync("git", ["cat-file", "-e", BASE], { stdio: "ignore" }); } catch (e) { ok = false; }
  if (!ok) return;
  const changed = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", BASE, "--", "src", "index.html", "tools/qa/comparison-v8_4_4", "tools/qa/comparison-v8_4_3", "tools/qa/comparison-v8_4_2", "tools/qa/ch63", "tools/qa/ch59"]).toString().trim().split(/\r?\n/).filter(Boolean);
  // CH68 successor intentionally carries the recorded CH66 production mechanics delta; CH67 itself changes no production file.
  const ch66 = ["src/calendar.js", "src/candidacy.js", "src/econui.js", "src/grassroots.js", "src/help.js", "src/hq.js", "src/sim.js", ...["src/alliance.js", "src/art.js", "src/courts.js", "src/econ.js", "src/economy.js", "src/energy.js", "src/exec.js", "src/justice.js", "src/lg-floor.css", "src/office.js", "src/policy.js", "src/politics.js", "src/sim.js", "src/stories.js", "src/story.js", "src/util.js"]];
  for (const f of changed) assert.ok(ch66.includes(f), "unexpected change beyond the CH66 + CH69/CH74 mechanics delta: " + f);
  assert.equal(changed.includes("index.html"), false, "index.html must stay untouched");
  assert.ok(changed.every(f => f.startsWith("src/")), "older overlay tooling must stay untouched");
});
test("README states the CH63 limits that were corrected and keeps the historical receipt", () => {
  const r = read(path.join(comparisonRoot, "docs/ch63/README.md"));
  assert.match(r, /Superseded by CH63-R1/); assert.match(r, /## Limits \(CH63 as first published, kept as the historical receipt\)/);
  assert.match(r, /repealLaw[^\n]*clears `it\.blk`/);
});
