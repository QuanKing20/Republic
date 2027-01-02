"use strict";
const {root:comparisonRoot,brand} = require("../tools/qa/historical-chamber.cjs").comparison();
// CH71: combined CH70 successor integration, isolated outputs, package pin reliability and save-evidence renewal.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const ROOT = comparisonRoot;
const read = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const { requirePin } = require("../tools/qa/ch73/gate-lib");
const hasObj = ref => { try { cp.execFileSync("git", ["cat-file", "-e", ref], { cwd: ROOT, stdio: "ignore" }); return true; } catch (e) { return false; } };

test("CH71 pins base CH68 and CH70, keeps earlier pins, and does not modify production layer sources", () => {
  const b = read("tools/qa/ch71/build.js");
  for (const pin of ["37e070bf14bc53ca61661eef3a16fde43b0700d5", "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3", "45343068927caf75cd3f88b5952b7fbe9fad7aa0", "54a32f6c80e8f57573a4ba5810e571878ca22ff5", "a0131f98988112475cf1d1e230192e51ea3d0f32"]) assert.ok(b.includes(pin), "missing pin " + pin);
  assert.match(b, /differs from pin/); assert.match(b, /Move the previous dist\/ChamberV848/); assert.match(b, /no nested ZIP in candidate/);
  assert.doesNotMatch(b, /writeFileSync\(path\.join\(ROOT, "src"/);
  assert.match(b, /Path\(__dirname\)\.join|const SRC = __dirname/);
  // Explicit, fail-closed pin acquisition: shallow checkouts fetch the exact CH68 base instead of crashing on a raw diff.
  requirePin(ROOT, "37e070bf14bc53ca61661eef3a16fde43b0700d5", { fetch: true });
  // CH76 successor imports the documented CH69/CH74 runtime delta; index.html and assets remain untouched and
  // no other production source may change.
  const changed = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", "37e070bf14bc53ca61661eef3a16fde43b0700d5", "--", "src"], { cwd: ROOT }).toString().trim().split(String.fromCharCode(10)).filter(Boolean).sort();
  const allowed = ["src/alliance.js", "src/art.js", "src/courts.js", "src/econ.js", "src/economy.js", "src/energy.js", "src/exec.js", "src/justice.js", "src/lg-floor.css", "src/office.js", "src/policy.js", "src/politics.js", "src/sim.js", "src/stories.js", "src/story.js", "src/util.js"];
  assert.deepEqual(changed, allowed, "production source differs from the documented CH69/CH74 runtime delta");
  assert.equal(cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", "37e070bf14bc53ca61661eef3a16fde43b0700d5", "--", "index.html", "assets"], { cwd: ROOT }).toString().trim(), "", "index.html/assets changed");
});

test("isolated outputs: CH67 V846, CH70 standalone V846-CH70, CH68 V847, CH71 V848", () => {
  const b70 = read("tools/qa/comparison-v8_4_6/build.py"), b71 = read("tools/qa/ch71/build.js"), b68 = read("tools/qa/ch68/build.js");
  assert.match(b70, /Path\('dist\/ChamberV846-CH70'\)/);
  assert.doesNotMatch(b70, /Path\('dist\/ChamberV845'\), Path\('dist\/ChamberV846'\)/);
  assert.match(b71, /"ChamberV848"/); assert.match(b68, /"ChamberV847"/);
  assert.match(b70, /lf = lambda/); assert.doesNotMatch(b70, /shutil\.copyfile\(here \/ n, src \/ n\)/);
});

test("CH71 launcher has all 21 CH68 modes, four CH70 alternatives and the full-play provisional mode, default off", () => {
  const h = read("tools/qa/ch71/LAUNCH.html");
  const modes = [...h.matchAll(/data-mode="([^"]+)" href="([^"]+)"/g)];
  assert.equal(modes.length, 26);
  const ids = new Set(modes.map(m => m[1])); assert.equal(ids.size, 26);
  assert.equal(modes.find(m => m[1] === "default")[2], "Game/index.html");
  for (const id of ["people-a", "people-b", "people-c", "people-a-cat2", "elections-a", "elections-b", "elections-c", "office-a", "office-b", "office-c", "ch58", "ch59-a", "ch59-b", "ch52", "ch63-both", "stories-a", "stories-b", "laws-a", "laws-b", "provisional-combined", "chamber-a", "chamber-b", "history-a", "history-b", "provisional-full"]) assert.ok(ids.has(id), id);
  assert.equal(modes.find(m => m[1] === "provisional-full")[2].replace(/&amp;/g, "&"), "Game/index.html?ch70c=B&ch70h=A&ch67l=A&ch67s=B");
  for (const id of ["chamber-a", "chamber-b", "history-a", "history-b"]) assert.match(modes.find(m => m[1] === id)[2], /Game\/index\.html\?ch70[ch]=[AB]/);
  assert.ok(modes.every(m => m[2].startsWith("Game/index.html")));
  assert.doesNotMatch(h, /https?:\/\/|<script|onclick=/);
  assert.match(h, /Alt\+Shift\+Y/); assert.match(h, /Alt\+Shift\+U/); assert.match(h, /Alt\+Shift\+J/); assert.match(h, /Alt\+Shift\+M/);
  assert.match(h, /Chamber A trades live controls for the plan at 1280×720/);
  assert.match(h, /INTERNAL COMPARISON — NOT AN APPROVED RELEASE/);
});

test("CH71 build layers CH70 after CH63/CH67 and before CH61-R1/CH65-R1, keeps CH68 corrections and verifies pinned files", () => {
  const b = read("tools/qa/ch71/build.js");
  assert.match(b, /src\/chamber-ch63\.js[\s\S]*src\/chamber-ch67\.js[\s\S]*src\/chamber-ch70\.js/);
  assert.match(b, /chamber-ch70\.js"\) < idx\.indexOf\("src\/ch61-r1\.js"\)/);
  assert.match(b, /CH70 loads after CH63 and CH67/);
  assert.match(b, /CH68 CH19 corrections present/); assert.match(b, /CH68 CH56 correction present/);
  assert.match(b, /CH67 files still match pinned overlay/); assert.match(b, /CH70 files match pinned overlay/);
  assert.match(b, /CH70 overlay differs from pin/); assert.match(b, /GIT_NO_LAZY_FETCH/);
  assert.match(b, /dist\/ChamberV846-CH70/);
});

test("CH71 pin preflight is fail-closed, bounded, hash-checks pinned blobs, and does not print credentials", () => {
  const p = read("tools/qa/ch71/pin-preflight.js"), w = read(".github/workflows/ch71-combined-ch70.yml");
  assert.match(p, /GIT_NO_LAZY_FETCH/); assert.match(p, /PIN-PREFLIGHT INFRA/); assert.match(p, /PIN-PREFLIGHT SOURCE/);
  assert.match(p, /FETCH_TIMEOUT_MS = 90000/); assert.match(p, /RETRIES = 2/);
  assert.match(p, /--no-filter/); assert.match(p, /--depth=1/); assert.match(p, /GIT_TERMINAL_PROMPT: "0"/); assert.match(p, /GIT_ASKPASS: "echo"/);
  assert.match(p, /function fetchBlobs/); assert.match(p, /cat-file", "blob", x\.oid/); assert.match(p, /pins-blobs\.json/);
  const pb = JSON.parse(read("tools/qa/ch71/pins-blobs.json"));
  assert.ok(pb.blobs.length >= 80, "pins-blobs list too small: " + pb.blobs.length);
  assert.ok(pb.blobs.some(x => x.path === "tools/qa/opening/opening.css"), "missing CH266 opening blob in preflight list");
  assert.ok(pb.blobs.some(x => x.path === "tools/qa/comparison-v8/chamber-office-national.css"), "missing CH34 CSS blob in preflight list");
  assert.ok(pb.blobs.every(x => /^[0-9a-f]{40}$/.test(x.commit) && /^[0-9a-f]{40}$/.test(x.gitBlob)));
  assert.match(p, /cd0bce41f575679b5d64921d6681357894346e43/); assert.match(p, /chamber-office-national\.css/);
  assert.match(p, /19a50c7c9c4f1849e65e666b36108f87f7e4c0a3/); assert.match(p, /tool:.*hash mismatch|hash mismatch/);
  assert.doesNotMatch(p, /x-access-token|ghp_|github_pat_|Authorization:/);
  assert.match(w, /node tools\/qa\/ch71\/pin-preflight\.js --fetch/);
  assert.match(w, /GIT_NO_LAZY_FETCH: "1"/);
  const pre = w.indexOf("Pin preflight"); const build = w.indexOf("Build CH65 layer"); const pack = w.indexOf("upload-artifact"); const tests = w.indexOf("Focused CH71");
  assert.ok(pre > 0 && pre < build && build < pack && pack < tests, "workflow step order");
  assert.ok(w.includes("dist/"+brand+"-CH71-Combined-CH70-1218.zip"));
});

test("save-integrity evidence is genuine, names the changed sim.js blob, and the run can reject failures", () => {
  const ev = JSON.parse(read("QA/screenshots/save-integrity/gov.json")), src = read("tools/qa/save/gov-integrity.js"), test = read("tests/save-gov-integrity.test.js");
  const blob = f => { const b = Buffer.from(read(f).replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); };
  assert.equal(ev.source["src/sim.js"].gitBlob, blob("src/sim.js"), "save evidence was not measured on the current sim.js");
  assert.notEqual(ev.source["src/sim.js"].gitBlob, "db8477969eee74b98b8a75a15688785060f7c92a", "historical pre-CH66 sim.js blob is still attached to the current tree");
  assert.equal(ev.schema, brand.toLowerCase() + ".save.gov-integrity/1");
  assert.deepEqual(ev.rejects, []); assert.equal(ev.summary.maxDiff, 0);
  assert.match(ev.head, /^[0-9a-f]{40}$/);
  assert.match(src, /check\(identical && row\.loadedDiffs === 0/); assert.match(src, /G\.me\.dst=\{ar:'inner',dl:4\.5/);
  assert.match(test, /assert\.equal\(blob\(s\.file\), s\.gitBlob/); assert.match(test, /assert\.deepEqual\(e\.rejects, \[\]/);
  // prior receipt preserved as historical, not overwritten or deleted
  const hist = fs.existsSync(path.join(ROOT, "docs/ch71/historical/save-integrity-gov-pre-ch71.json"));
  if (hist) { const old = JSON.parse(read("docs/ch71/historical/save-integrity-gov-pre-ch71.json")); assert.equal(old.source["src/sim.js"].gitBlob, "db8477969eee74b98b8a75a15688785060f7c92a"); }
});

test("CH71 manifest and package receipts agree with the tree when present", { skip: !fs.existsSync(path.join(ROOT, "docs/ch71/manifest.json")) }, () => {
  const m = JSON.parse(read("docs/ch71/manifest.json"));
  assert.equal(m.schema, brand.toLowerCase() + "-ch71-combined-ch70/1");
  assert.equal(m.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE");
  assert.equal(m.branch, "freebuff/ch71-combined-ch70-1218");
  assert.equal(m.base.commit, "37e070bf14bc53ca61661eef3a16fde43b0700d5");
  assert.equal(m.pinned.ch70.commit, "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3");
  assert.equal(m.modes.length, 26); assert.equal(m.launcher.modes, 26);
  assert.equal(m.files["LAUNCH.html"], sha(Buffer.from(read("tools/qa/ch71/LAUNCH.html"), "utf8")));
  assert.equal(m.files["src/chamber-ch70.css"].sha256, "e841d2cd7538b4dfc8b38487b89d0cf3a04ae99649ab53ea3b9d18600efe2e66");
  assert.equal(m.files["src/chamber-ch70.js"].sha256, "41d36b46c1783d5389d670cd5b6bf52e1378ac5b720578f468273c533994bc30");
  assert.equal(m.ch70Layer.standaloneIsolation, "dist/ChamberV846-CH70");
  assert.equal(m.ch70Layer.combinedIsolation, "dist/ChamberV848");
  assert.ok(m.compatibility.every(c => c.result === "compatible"), "compatibility failed: " + JSON.stringify(m.compatibility.filter(c => c.result !== "compatible")));
  assert.ok(m.modes.some(x => x.id === "provisional-full" && x.query === "Game/index.html?ch70c=B&ch70h=A&ch67l=A&ch67s=B"));
  if (fs.existsSync(path.join(ROOT, "docs/ch71/package.json"))) {
    const p = JSON.parse(read("docs/ch71/package.json")), z = path.join(ROOT, p.zip);
    assert.ok(fs.existsSync(z), "package ZIP missing: " + p.zip);
    assert.equal(sha(fs.readFileSync(z)), p.sha256);
    assert.equal(fs.statSync(z).size, p.bytes);
    assert.equal(p.nestedZips, 0); assert.equal(p.badFiles, 0); assert.equal(p.modes, 26);
    assert.ok(!/\.zip$/i.test(read("docs/ch71/manifest.json")));
  }
});
