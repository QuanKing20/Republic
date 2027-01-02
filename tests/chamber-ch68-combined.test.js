"use strict";
const {root:comparisonRoot,brand} = require("../tools/qa/historical-chamber.cjs").comparison();
// CH68: combined successor integration (CH65 + CH66 mechanics + CH67 workspaces + phase-label corrections).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const ROOT = comparisonRoot;
const read = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const hasObj = ref => { try { cp.execFileSync("git", ["cat-file", "-e", ref], { cwd: ROOT, stdio: "ignore" }); return true; } catch (e) { return false; } };

test("CH68 pins CH65 base, CH67 and CH66 and refuses missing prerequisite markers", () => {
  const b = read("tools/qa/ch68/build.js");
  for (const pin of ["45343068927caf75cd3f88b5952b7fbe9fad7aa0", "54a32f6c80e8f57573a4ba5810e571878ca22ff5", "a0131f98988112475cf1d1e230192e51ea3d0f32"]) assert.ok(b.includes(pin), "missing pin " + pin);
  assert.match(b, /CH65\/CH66 layer missing/); assert.match(b, /differs from pin/); assert.match(b, /refusing|Move the previous/);
  assert.match(b, /no nested ZIP in candidate/);
});

test("CH67 standalone output is isolated from the CH65 dist/ChamberV845 collision", () => {
  const build = read("tools/qa/comparison-v8_4_5/build.py");
  assert.match(build, /Path\('dist\/ChamberV846'\)/);
  assert.doesNotMatch(build, /root = Path\('dist\/ChamberV844'\), Path\('dist\/ChamberV845'\)/);
  assert.match(build, /isolatedOutput/);
  assert.doesNotMatch(read("tools/qa/ch65/build.js"), /ChamberV846/);
});

test("CH68 launcher preserves all 16 CH65 modes plus 5 CH67 alternatives and defaults to all off", () => {
  const h = read("tools/qa/ch68/LAUNCH.html");
  const modes = [...h.matchAll(/data-mode="([^"]+)" href="([^"]+)"/g)];
  assert.equal(modes.length, 21);
  const ids = new Set(modes.map(m => m[1])); assert.equal(ids.size, 21);
  assert.equal(modes.find(m => m[1] === "default")[2], "Game/index.html");
  for (const id of ["people-a", "people-b", "people-c", "people-a-cat2", "elections-a", "elections-b", "elections-c", "office-a", "office-b", "office-c", "ch58", "ch59-a", "ch59-b", "ch52", "ch63-both", "stories-a", "stories-b", "laws-a", "laws-b", "provisional-combined"]) assert.ok(ids.has(id), id);
  assert.ok(modes.every(m => m[2].startsWith("Game/index.html")));
  assert.match(h, /INTERNAL COMPARISON — NOT AN APPROVED RELEASE/);
  assert.doesNotMatch(h, /https?:\/\/|<script|onclick=/);
  assert.match(h, /Laws A and Stories B are preferred provisionally/);
  assert.match(h, /Alt\+Shift\+J/); assert.match(h, /Alt\+Shift\+M/);
});

test("CH68 build layers CH67 after CH63 and before CH61-R1/CH65-R1 and includes CH66 mechanics", () => {
  const b = read("tools/qa/ch68/build.js");
  assert.match(b, /chamber-ch63\.js[\s\S]*chamber-ch67\.js/);
  assert.match(b, /CH67 loads before CH61-R1 and CH65-R1/);
  assert.match(b, /CH65-R1 stays last comparison layer/);
  assert.match(b, /CH66 elect\(\) mechanics present/);
  assert.match(b, /CH66 nextBallotYr present/);
  assert.match(b, /CH66 hq overrides present/);
  // CH66 production mechanics are present in this branch's source.
  assert.match(read("src/sim.js"), /G\.run=G\.off>=0\?"seat":"none"/);
  assert.match(read("src/calendar.js"), /function nextBallotYr\(/);
  assert.match(read("src/hq.js"), /function platCountH=|platCountH=/);
  assert.match(read("src/candidacy.js"), /function balEst\(key\)\{const held=.*;return held==key\}/);
});

test("CH68 package-only CH19/CH56 corrections fix the lost-campaign year and primary labels", () => {
  const b = read("tools/qa/ch68/build.js");
  assert.match(b, /nextBallotYr\(k\) : calNext\(k\)/);
  assert.match(b, /On the primary ballot/);
  assert.match(b, /Polling if nominated/);
  assert.match(b, /CH56 primary cdView helper/);
  assert.match(b, /You filed for the \$1 primary/);
  // the corrections are applied only to the built candidate copy, never written back to the repository tree
  assert.doesNotMatch(b, /writeFileSync\(path\.join\(ROOT, "src"/);
  assert.match(b, /fs\.writeFileSync\(path\.join\(GAME, "src", "elections\.js"\)/);
  assert.match(b, /fs\.writeFileSync\(path\.join\(GAME, "src", "raceview\.js"\)/);
});

test("CH68 production delta vs CH61/CH65 base is limited to the recorded CH66 mechanics files", { skip: !hasObj("bcaaafd0f857ba99747239e6de187e2673faaf83") }, () => {
  const allowed = ["src/calendar.js", "src/candidacy.js", "src/econui.js", "src/grassroots.js", "src/help.js", "src/hq.js", "src/sim.js", ...["src/alliance.js","src/art.js","src/courts.js","src/econ.js","src/economy.js","src/energy.js","src/exec.js","src/justice.js","src/lg-floor.css","src/office.js","src/policy.js","src/politics.js","src/sim.js","src/stories.js","src/story.js","src/util.js"]];
  const changed = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", "bcaaafd0f857ba99747239e6de187e2673faaf83", "--", "src", "index.html", "assets"], { cwd: ROOT }).toString().trim().split(/\r?\n/).filter(Boolean);
  for (const f of changed) assert.ok(allowed.includes(f), "unexpected production change: " + f);
  for (const f of allowed) assert.ok(changed.includes(f), "missing CH66 mechanics file in delta: " + f);
});

test("CH68 manifest and package receipts agree with the tree when present", { skip: !fs.existsSync(path.join(ROOT, "docs/ch68/manifest.json")) }, () => {
  const m = JSON.parse(read("docs/ch68/manifest.json"));
  assert.equal(m.schema, brand.toLowerCase() + "-ch68-combined-successor/1");
  assert.equal(m.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE");
  assert.equal(m.branch, "freebuff/ch68-combined-successor-1218");
  assert.equal(m.base.commit, "45343068927caf75cd3f88b5952b7fbe9fad7aa0");
  assert.equal(m.pinned.ch67.commit, "54a32f6c80e8f57573a4ba5810e571878ca22ff5");
  assert.equal(m.pinned.ch66.commit, "a0131f98988112475cf1d1e230192e51ea3d0f32");
  assert.equal(m.modes.length, 21); assert.equal(m.launcher.modes, 21);
  assert.equal(m.files["LAUNCH.html"], sha(Buffer.from(read("tools/qa/ch68/LAUNCH.html"), "utf8")));
  assert.ok(m.compatibility.every(c => c.result === "compatible"));
  assert.equal(m.ch67Layer.standaloneIsolation, "dist/ChamberV846");
  assert.equal(m.ch67Layer.inherited.provisionalPreference.includes("Laws A / Stories B"), true);
  if (fs.existsSync(path.join(ROOT, "docs/ch68/package.json"))) {
    const p = JSON.parse(read("docs/ch68/package.json"));
    assert.equal(p.schema, brand.toLowerCase() + "-ch68-package/1");
    assert.equal(p.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE");
    assert.equal(p.pinnedCh67, "54a32f6c80e8f57573a4ba5810e571878ca22ff5");
    assert.equal(p.pinnedCh66, "a0131f98988112475cf1d1e230192e51ea3d0f32");
    assert.equal(p.badFiles, 0); assert.equal(p.nestedZips, 0);
    assert.equal(p.verifiedExtractionFiles, p.files);
    const zp = path.join(ROOT, p.zip);
    if (fs.existsSync(zp)) { const zb = fs.readFileSync(zp); assert.equal(sha(zb), p.sha256); assert.equal(zb.length, p.bytes); }
  }
});
