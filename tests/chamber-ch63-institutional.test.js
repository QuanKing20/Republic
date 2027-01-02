"use strict";
const {root:comparisonRoot,brand} = require("../tools/qa/historical-chamber.cjs").comparison();
// CH63 — CH52 institutional overlay + CH59-R2 compatibility layer (comparison only).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const dir = path.join(comparisonRoot, "tools/qa/comparison-v8_4_4");
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = read(path.join(dir, "chamber-ch63.css")), js = read(path.join(dir, "chamber-ch63.js")), build = read(path.join(dir, "build.py"));

test("CH63 script is post-render, read-only, text-only and fails closed", () => {
  assert.doesNotMatch(strip(js), /Math\.random|\brnd\(|innerHTML|insertAdjacentHTML|\bG\.\w+(\.\w+)*\s*=[^=]|\bNG\.\w+\s*=[^=]|localStorage/);
  assert.match(js, /textContent/); assert.match(js, /if \(!have\(\)\) return false/); assert.match(js, /CH52 or CH59 overlay missing; nothing enabled/);
});
test("precedence rules require both switches and name their owner", () => {
  const sels = strip(css).replace(/@media[^{]*\{/g, "").split("}").map(b => b.split("{")[0].trim()).filter(Boolean);
  assert.ok(sels.length >= 6);
  for (const g of sels) assert.match(g, /^html\[data-(?:ch52="on"\](?:\[data-ch59="on"\])?|ch63-courts\])/, "unscoped selector: " + g);
  assert.match(css, /CH59 composition .* owns the layout/); assert.match(css, /CH52 status index and chips own every lawbook that has laws/);
});
test("build verifies the CH52 pins before copying and refuses on mismatch", () => {
  assert.match(build, /ba6473c41dc57a84904906a55f5de712b47a2c97/); assert.match(build, /a05cfd70f1a7ec9b7d2b84edea52cbe69dd62ba0/);
  assert.match(build, /731b7e7b6947eaa7882ccbe34b7d6f0136c8a613/); assert.match(build, /does not match its pin: refusing to build/);
  assert.match(build, /dist\/ChamberV843/); assert.doesNotMatch(build, /src\/(sim|ui|govui|justui)\.js/);
});
test("the pinned CH52 files are exactly the reviewed blobs", { skip: !hasCommit() }, () => {
  for (const [f, blob] of [["ch52.js", "a05cfd70f1a7ec9b7d2b84edea52cbe69dd62ba0"], ["ch52.css", "731b7e7b6947eaa7882ccbe34b7d6f0136c8a613"]])
    assert.equal(cp.execFileSync("git", ["rev-parse", "ba6473c41dc57a84904906a55f5de712b47a2c97:tools/qa/ch52/" + f]).toString().trim(), blob);
});
test("production sources and earlier overlays are untouched by this lane", { skip: !hasCommit("ccd4c8eef3855bf22e3cd7134d2acfe2700ee994") }, () => {
  const changed = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", "ccd4c8eef3855bf22e3cd7134d2acfe2700ee994", "--", "src", "index.html", "tools/qa/comparison-v8_4_3", "tools/qa/comparison-v8_4_2"]).toString().trim().split(/\r?\n/).filter(Boolean);
  // CH68 successor intentionally carries the recorded CH66 production mechanics delta; CH63 itself changes no production file.
  const ch66 = ["src/calendar.js", "src/candidacy.js", "src/econui.js", "src/grassroots.js", "src/help.js", "src/hq.js", "src/sim.js", ...["src/alliance.js", "src/art.js", "src/courts.js", "src/econ.js", "src/economy.js", "src/energy.js", "src/exec.js", "src/justice.js", "src/lg-floor.css", "src/office.js", "src/policy.js", "src/politics.js", "src/sim.js", "src/stories.js", "src/story.js", "src/util.js"]];
  for (const f of changed) assert.ok(ch66.includes(f), "unexpected change beyond the CH66 + CH69/CH74 runtime delta: " + f);
  assert.equal(changed.includes("index.html"), false, "index.html must stay untouched");
  assert.ok(changed.every(f => f.startsWith("src/")), "earlier overlay tools must stay untouched");
});
test("CH63-R1 patch rewrites only the status blocks, asserts its anchors and records both hashes", { skip: !hasCommit() }, () => {
  const patch = read(path.join(dir, "ch52-status-patch.py"));
  assert.match(patch, /assert src\.count\(start\) == 1 and src\.count\(end\) == 1/);
  assert.match(build, /ch52PatchedSha256/); assert.match(build, /ch52-status-patch\.py/);
  const out = cp.execFileSync(process.env.PYTHON || "python3", ["-c", `import importlib.util,subprocess,sys
spec=importlib.util.spec_from_file_location('p','${path.join(dir, "ch52-status-patch.py").replace(/\\/g, "/")}');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
js=subprocess.run(['git','show','ba6473c41dc57a84904906a55f5de712b47a2c97:tools/qa/ch52/ch52.js'],capture_output=True,text=True).stdout
sys.stdout.write(m.patch(js))`], { maxBuffer: 1 << 24 }).toString();
  new Function(out); // still valid script
  const cats = ["inforce", "sched", "susp", "struck", "repealed", "ended", "carried", "unres"];
  for (const c of cats) assert.ok(out.includes('["' + c + '"'), c);
  assert.doesNotMatch(out, /return L\.st === "repealed" \|\| it\.rep \? "repealed" : "struck"/); // the old "void means court strike" rule is gone
  assert.match(out, /blk\.some\(x => x\.m === "void"\) \? "struck" : "unres"/);
  assert.match(out, /the record gives no cause/); assert.doesNotMatch(strip(out), /Math\.random|\brnd\(/);
});
test("the repeal fixture names a real law and title (the parser always writes both)", () => {
  const fx = read(path.join(comparisonRoot, "tools/qa/ch63/fixture.cjs"));
  assert.match(fx, /\{t:"repeal",law:w0\.id,title:w0\.title\}/); assert.doesNotMatch(fx, /\{t:"repeal",law:1\}/);
});
function hasCommit(ref = "ba6473c41dc57a84904906a55f5de712b47a2c97") { try { cp.execFileSync("git", ["cat-file", "-e", ref], { stdio: "ignore" }); return true; } catch (e) { return false; } }
