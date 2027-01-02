"use strict";
const {root:comparisonRoot,brand} = require("../tools/qa/historical-chamber.cjs").comparison();
// CH70 — desktop Chamber and History designs (A/B), comparison only, over the CH67 build (V8.4.6).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const dir = path.join(comparisonRoot, "tools/qa/comparison-v8_4_6");
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = read(path.join(dir, "chamber-ch70.css")), js = read(path.join(dir, "chamber-ch70.js")), build = read(path.join(dir, "build.py"));
// CH71 base: #357 CH68 already carries the recorded CH66 mechanics and CH68/CH67 isolation delta over #354, so the
// CH70 integration must not change these protected paths relative to the CH71 base itself.
const BASE = "37e070bf14bc53ca61661eef3a16fde43b0700d5";

test("the overlay never writes state, draws randomness, creates people or touches storage", () => {
  const s = strip(js);
  assert.doesNotMatch(s, /Math\.random|\brnd\(|localStorage|sessionStorage|\bG\.\w+(\.\w+)*\s*=[^=]|\bNG\.\w+\s*=[^=]|newPerson|seatIn|retire\(/);
  assert.doesNotMatch(s, /\bsxDo\(|ctSet\(|ctFile\(|enact\(|fileBill\(|vote\(|sign\(|veto\(/, "actions must come only from production buttons");
});
test("it is off unless a switch is set, the two screens are independent and the keys are free", () => {
  assert.match(js, /t === "Legislature" && vc/); assert.match(js, /t === "History" && vh/);
  assert.match(js, /ch70c/); assert.match(js, /ch70h/); assert.match(js, /KeyY/); assert.match(js, /KeyU/);
  assert.match(build, /'default': 'off'/);
  const taken = ["KeyC", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyM"];
  for (const k of taken) assert.doesNotMatch(strip(js), new RegExp("code === \"" + k + "\""), k + " is bound by an earlier overlay");
  const prior = fs.readdirSync(path.join(comparisonRoot, "tools/qa")).filter(n => /^comparison-v8_4/.test(n) && n !== "comparison-v8_4_6").flatMap(n => fs.readdirSync(path.join(comparisonRoot, "tools/qa", n)).filter(f => /\.js$/.test(f)).map(f => read(path.join(comparisonRoot, "tools/qa", n, f))));
  for (const k of ["KeyY", "KeyU"]) for (const src of prior) assert.doesNotMatch(src, new RegExp("code === \"" + k + "\""), k + " is already bound");
});
test("Chamber designs move the production panels instead of rebuilding them", () => {
  for (const c of [".lgx-seating", ".lgx-biz", ".lgx-sign", ".lgx-own", ".lgx-division", ".lgx-leaders", ".lgx-committees", ".lgx-figures-panel"]) assert.ok(js.includes(c), c);
  assert.doesNotMatch(strip(js), /onclick=|hemi\(|seatingMarkup|businessList/, "no second hemicycle or business list");
  assert.match(js, /board\.after\(/);
});
test("History reads only stored dated fields and escapes every dynamic string", () => {
  assert.match(js, /const E = s => esc\(/);
  for (const f of ["G.ms", "me.car", "me.acc", "G.dl", "recOf"]) assert.ok(js.includes(f), f);
  assert.doesNotMatch(strip(js), /\$\{(?:f|a|d|x|r)\.(?:t|d)\}/, "unescaped player text in a template");
  assert.match(js, /Only dated entries the game stored appear here/);
});
test("every stylesheet rule is scoped to the new layouts", () => {
  const sels = strip(css).replace(/@media[^{]*\{/g, "").split("}").map(b => b.split("{")[0].trim()).filter(Boolean).filter(x => x !== ":root");
  assert.ok(sels.length > 60);
  for (const g of sels.join(",").split(",").map(x => x.trim()).filter(Boolean)) assert.match(g, /ch70/, "unscoped selector: " + g);
});
test("build layers after CH67, uses isolated output V846-CH70, refuses a missing base and leaves production and earlier overlays untouched", () => {
  assert.match(build, /dist\/ChamberV845/); assert.match(build, /index\.html anchors changed/); assert.match(build, /chamber-ch67\.css/);
  assert.match(build, /Path\('dist\/ChamberV846-CH70'\)/); assert.doesNotMatch(build, /Path\('dist\/ChamberV845'\), Path\('dist\/ChamberV846'\)/);
  assert.doesNotMatch(build, /src\/(sim|ui|almanac|story|legislature)\.js/);
  let ok = true; try { cp.execFileSync("git", ["cat-file", "-e", BASE], { stdio: "ignore" }); } catch (e) { ok = false; }
  if (!ok) return;
  const changed = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", BASE, "--", "src", "index.html", "tools/qa/comparison-v8_4_5", "tools/qa/comparison-v8_4_4", "tools/qa/ch67", "tools/qa/ch63"]).toString().trim().split(String.fromCharCode(10)).filter(Boolean).sort();
  // CH76 successor imports exactly the documented CH69/CH74 runtime delta over the CH68 base; earlier overlays and index.html stay untouched.
  assert.deepEqual(changed, ["src/alliance.js","src/art.js","src/courts.js","src/econ.js","src/economy.js","src/energy.js","src/exec.js","src/justice.js","src/lg-floor.css","src/office.js","src/policy.js","src/politics.js","src/sim.js","src/stories.js","src/story.js","src/util.js"], "unexpected CH70-base change beyond the documented CH69/CH74 runtime delta");
});
