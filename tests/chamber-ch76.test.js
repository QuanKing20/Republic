"use strict";
const {root:comparisonRoot,brand} = require("../tools/qa/historical-chamber.cjs").comparison();
// CH76: qualified combined successor — CH73 package/keyboard + full CH69/CH74 corrected runtime.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const ROOT = comparisonRoot;
const read = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const lfSha = p => sha(Buffer.from(fs.readFileSync(path.join(ROOT, p)).toString("utf8").replace(/\r\n/g, "\n"), "utf8"));
const { requirePin, verifyPackage, ensureAncestry } = require("../tools/qa/ch76/gate-lib");
const BASE = "0083e09ecdfc7b814cdbf8e7ca2107d84df38b62";
const DELTA_FROM = "a0131f98988112475cf1d1e230192e51ea3d0f32";
const DELTA_TO = "030478197cabe01faf363b2053718758cb69acda";
const RUNTIME = {
  "src/alliance.js": "a4944fb791c63e7626deb06673bcf457d4b617f9e0375a029f06bc68e4e6c554",
  "src/art.js": "6fd8f667bfd7cda12f0ef5541eb99e12dbdc5d43f074e39d2338c8fe6002a842",
  "src/courts.js": "28410e8a9f55b3addbb78ecd4e19bde46f7c19d98cf4be232389750da593836e",
  "src/econ.js": "bc992406e2949898b3d2192a532691c4bb2c15450262e130ad914c318e078f38",
  "src/economy.js": "08c98ee7d649fca9cb5032fd5ba025e85a3a8509e6167135f805ad43e369a457",
  "src/energy.js": "1b736bfee5e456753aaa3940b858f3440f1d164fbfaaae5b5c97a9068e61814d",
  "src/exec.js": "c36da1fa51c5b8e98fa3cb349cc88e342ceb853f5ef48524f15fb05c6b16d7ed",
  "src/justice.js": "d2c6f4d44a6e7a9f275382d8438a7f3e403d01f31770a185bae45a22caf6098a",
  "src/lg-floor.css": "8aa3f7bb109e896096ac0418a01aff1133cbd749d1e6576ef797bd8fb9e53db3",
  "src/office.js": "279744e213fbec04cc58bb30740f81ee29bb9d61041a884665536d20c7a6d418",
  "src/policy.js": "7322cfb1e3fbe53a9c00876f7548f0006b4b29aad4035ae66e6399e1e8d449f5",
  "src/politics.js": "44cd7a592d927e3c2edb8fc001a87fd8a46e1d55a0f6b41bbbde4d0231a1ef87",
  "src/sim.js": "c046dd87ebbddbd621a957c682e8cd87063631ba7e86dc020b7103478694d4d7",
  "src/stories.js": "394c2c94869be35cb7170cdd0706fd51bd8ed53af0b2784164a7ff292dc06e19",
  "src/story.js": "7db88a0194fe56991b17375aa9646f914b69eb5e05723922b6576b248011aaa4",
  "src/util.js": "c200f5bdc9ba74fccfe165401807f8d883ae9562abc8f379ab5b15692d59f576"
};
function storedZip(buf) {
  const out = new Map(); let p = 0;
  while (p + 30 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const flags = buf.readUInt16LE(p + 6), method = buf.readUInt16LE(p + 8);
    assert.equal(flags & 8, 0, "ZIP local header uses a data descriptor"); assert.equal(method, 0, "expected STORED ZIP entries");
    const cs = buf.readUInt32LE(p + 18), nl = buf.readUInt16LE(p + 26), el = buf.readUInt16LE(p + 28);
    const name = buf.toString("utf8", p + 30, p + 30 + nl), start = p + 30 + nl + el;
    assert.ok(start + cs <= buf.length, "truncated ZIP entry " + name);
    out.set(name, buf.subarray(start, start + cs)); p = start + cs;
  }
  return out;
}

test("CH76 pins CH73 base, preserves CH73/CH71/CH70/CH67 files and imports the full 16-file CH69/CH74 runtime delta", () => {
  const b = read("tools/qa/ch76/build.js");
  for (const pin of [BASE, "8a1966860a54d6123f6b14f7053307e36a4493be", "37e070bf14bc53ca61661eef3a16fde43b0700d5", "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3", "54a32f6c80e8f57573a4ba5810e571878ca22ff5"]) assert.ok(b.includes(pin), "missing pin " + pin);
  assert.ok(b.includes(DELTA_FROM) && b.includes(DELTA_TO), "delta pins missing");
  assert.match(b, /dist", "ChamberV850"/); assert.match(b, /dist", "ChamberV849"/);
  assert.match(b, /differs from pin/); assert.match(b, /output Game\//); assert.match(b, /All 16 changed CH69\/CH74 runtime blobs/);
  assert.match(b, /no nested ZIP in candidate/); assert.doesNotMatch(b, /writeFileSync\(path\.join\(ROOT, "src"/);
  assert.match(b, /function rPower|rPickTop|rShuffle/); assert.match(b, /CH66 elect\(\) mechanics present/);
  // Exact production delta in this branch: only the 16 corrected runtime files, no index/assets changes.
  const changed = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", BASE, "--", "src", "index.html", "assets"], { cwd: ROOT }).toString().trim().split(/\r?\n/).filter(Boolean).sort();
  assert.deepEqual(changed, Object.keys(RUNTIME).sort(), "production source delta is not exactly the CH69/CH74 runtime set");
  for (const [f, h] of Object.entries(RUNTIME)) assert.equal(lfSha(f), h, "runtime blob differs from donor: " + f);
  // Historical pinned layers are untouched in the tree.
  const pinnedPaths = ["tools/qa/ch73/build.js", "tools/qa/ch73/package.py", "tools/qa/ch73/LAUNCH.html", "tools/qa/ch73/PACKAGE-README.txt", "tools/qa/ch73/chamber-ch73.js", "tools/qa/ch73/chamber-ch73.css", "tools/qa/ch73/ci-package-gate.js", "tools/qa/ch73/gate-lib.js", "tools/qa/ch73/pin-preflight.js", "tools/qa/ch73/verify.cjs", "docs/ch73/manifest.json", "docs/ch73/verify.json", "tools/qa/ch71/build.js", "tools/qa/ch71/package.py", "tools/qa/comparison-v8_4_6/chamber-ch70.js", "tools/qa/comparison-v8_4_5/chamber-ch67.js", "src/lg-paper.css", "src/natview.js"];
  for (const p of pinnedPaths) {
    const pin = cp.execFileSync("git", ["show", BASE + ":" + p], { cwd: ROOT });
    assert.equal(lfSha(p), sha(Buffer.from(pin.toString("utf8").replace(/\r\n/g, "\n"), "utf8")), "historical pinned file changed: " + p);
  }
  // QA driver and LF attributes from CH69/CH74 delta are present.
  const ci = read("tools/qa/gui/career-interface.js");
  assert.match(ci, /Ballot access comes first/); assert.match(ci, /cdAsk\('seat'\)/); assert.match(ci, /cdFile\('seat'\)/);
  const ga = read(".gitattributes");
  for (const p of ["tools/qa/ch61/ch57/chamber-ch57-people.js -text", "tools/qa/ch61/ch56/ch56.css -text"]) assert.ok(ga.includes(p), "missing CH69 LF attr " + p);
  assert.match(read("src/lg-floor.css"), /@media \(max-width:760px\) and \(max-height:500px\)/);
});

test("CH76 layer preserves 26 modes, all-off default, CH73 keyboard overlay and package gate", () => {
  const b = read("tools/qa/ch76/build.js"), l = read("tools/qa/ch76/LAUNCH.html");
  assert.match(b, /26 CH71\/CH73 modes preserved/); assert.match(b, /CH73 layer inherited and unchanged/);
  assert.match(b, /CH73 keyboard overlay files present and pinned/); assert.match(b, /CH73 keyboard loads after CH70 and before CH61-R1\/CH65-R1/);
  assert.match(l, /CH76/); assert.match(l, /roving seat tab stop/); assert.match(l, /INTERNAL COMPARISON — NOT AN APPROVED RELEASE/);
  const modes = [...l.matchAll(/data-mode="([^"]+)" href="([^"]+)"/g)];
  assert.equal(modes.length, 26); assert.equal(new Set(modes.map(m => m[1])).size, 26);
  assert.equal(modes.find(m => m[1] === "default")[2], "Game/index.html");
  for (const id of ["chamber-a", "chamber-b", "history-a", "history-b", "provisional-full"]) assert.ok(modes.some(m => m[1] === id), id);
  assert.match(b, /CH73 keyboard overlay files present and pinned/);
});

test("CH76 package is independent, single-extraction and the gate builds the genuine corrected chain", () => {
  const p = read("tools/qa/ch76/package.py"), g = read("tools/qa/ch76/ci-package-gate.js"), pre = read("tools/qa/ch76/pin-preflight.js");
  assert.ok(p.includes(brand+"-CH76-Qualified-Combined-1219")); assert.match(p, /dist\/ChamberV850/); assert.match(p, /docs\/ch76/);
  assert.ok(p.includes(brand.toLowerCase()+"-ch76-package/1")); assert.match(p, /Build stale: output runtime blob does not match corrected runtime/);
  assert.match(p, /Extracted package runtime blob mismatch/); assert.match(p, /Nested ZIP is not allowed/); assert.match(p, /len\(runtime\) != 16/);
  assert.match(g, /baseCh73|0083e09ecdfc7b814cdbf8e7ca2107d84df38b62/); assert.match(g, /tools\/qa\/ch76\/pin-preflight\.js", "--fetch"/);
  assert.match(g, /tools\/qa\/ch76\/build\.js", "--force"/); assert.match(g, /tools\/qa\/ch76\/package\.py/); assert.match(g, /checkOne\("ch76"\)/);
  assert.match(g, /ensureAncestry\(ROOT\)/); assert.match(g, /PACKAGE-GATE PREPARED/); assert.match(g, /PACKAGE-GATE OK/);
  assert.match(pre, /ch76baseCh73: "0083e09ecdfc7b814cdbf8e7ca2107d84df38b62"/); assert.match(pre, /docs\/ch73\/manifest\.json/);
  assert.match(pre, /build-commits\.json/); assert.match(pre, /FETCH_TIMEOUT_MS = 90000/); assert.match(pre, /RETRIES = 2/); assert.match(pre, /BASE_RUNTIME_SOURCES/); assert.match(pre, /CHECKED\.push\(\{ label: "CH73 base runtime " \+ rel/);
  const bc = JSON.parse(read("tools/qa/ch76/build-commits.json"));
  assert.equal(bc.commits.length, 59); assert.ok(bc.commits.includes("b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa"));
  assert.doesNotMatch(g + pre, /x-access-token|ghp_|github_pat_|Authorization:/);
  const w = read(".github/workflows/test.yml");
  assert.match(w, /tests\/chamber-ch76\\\.test\\\.js/);
  if (brand === "Federalis") {
    assert.ok(w.includes("node tools/qa/historical-chamber.cjs --prepare"));
    assert.ok(w.includes("node tools/qa/historical-chamber.cjs --check"));
  } else assert.match(w, /node tools\/qa\/ch76\/ci-package-gate\.js --prepare/);
  assert.match(w, /node tools\/qa\/ch73\/ci-package-gate\.js --prepare/);
  assert.match(w, /tests\/chamber-\(ch71-combined\|ch73\)\\\.test\\\.js/);
  const wf = read(".github/workflows/ch76-qualified-combined.yml");
  assert.match(wf, /freebuff\/ch76-qualified-combined-1219/); assert.match(wf, /ch76\/pin-preflight\.js --fetch/);
  assert.match(wf, /ch76\/ci-package-gate\.js --prepare/); assert.match(wf, /ch76\/ci-package-gate\.js --check/);
  const pinStep = wf.indexOf("Pin preflight"), build = wf.indexOf("Build genuine CH65"), pack = wf.indexOf("upload-artifact"), tests = wf.indexOf("Focused CH76");
  assert.ok(pinStep > 0 && pinStep < build && build < pack && pack < tests, "workflow step order");
});

test("CH76 gate fails closed on missing pin/package and fetches an earlier pin in a shallow clone", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ch76-gate-"));
  try {
    assert.throws(() => requirePin(ROOT, "0".repeat(40), { fetch: false }), /PIN-PREFLIGHT SOURCE/);
    const src = path.join(tmp, "src"), clone = path.join(tmp, "clone");
    fs.mkdirSync(src); const git = (cwd, args) => cp.execFileSync("git", args, { cwd, stdio: "ignore" });
    git(src, ["init", "-q"]); git(src, ["config", "user.email", "qa@example.invalid"]); git(src, ["config", "user.name", "QA"]); git(src, ["config", "uploadpack.allowAnySHA1InWant", "true"]);
    fs.writeFileSync(path.join(src, "a.txt"), "first\n"); git(src, ["add", "a.txt"]); git(src, ["commit", "-q", "-m", "first"]); const first = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: src }).toString().trim();
    fs.writeFileSync(path.join(src, "b.txt"), "second\n"); git(src, ["add", "b.txt"]); git(src, ["commit", "-q", "-m", "second"]);
    cp.execFileSync("git", ["clone", "-q", "--depth=1", "file://" + src.replace(/\\/g, "/"), clone], { stdio: "ignore" });
    assert.throws(() => requirePin(clone, first, { fetch: false }), /PIN-PREFLIGHT SOURCE: missing pinned commit/);
    assert.throws(() => ensureAncestry(clone, { fetch: false }), /shallow checkout needs full ancestry/);
    assert.equal(ensureAncestry(clone).unshallowed, true);
    assert.equal(requirePin(clone, first, { fetch: true }).ok, true);
    const z = path.join(tmp, "p.zip"); fs.writeFileSync(z, "not a real package");
    assert.throws(() => verifyPackage(tmp, "missing.zip", "a".repeat(64), 1), /missing package ZIP/);
    assert.throws(() => verifyPackage(tmp, "p.zip", "a".repeat(64), 18), /corrupt package ZIP/);
    assert.equal(verifyPackage(tmp, "p.zip", sha(fs.readFileSync(z)), 18).ok, true);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("CH76 manifest and package receipts agree with the tree, every changed runtime blob and the single ZIP", () => {
  const m = JSON.parse(read("docs/ch76/manifest.json")), p = JSON.parse(read("docs/ch76/package.json"));
  const dm = JSON.parse(read("dist/ChamberV850/CH76-MANIFEST.json"));
  assert.equal(m.schema, brand.toLowerCase() + "-ch76-qualified-combined/1"); assert.equal(dm.schema, m.schema);
  assert.equal(m.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE"); assert.equal(m.branch, "freebuff/ch76-qualified-combined-1219");
  assert.equal(m.base.commit, BASE); assert.equal(m.modes.length, 26); assert.equal(m.launcher.modes, 26);
  assert.equal(m.files["LAUNCH.html"], sha(Buffer.from(read("tools/qa/ch76/LAUNCH.html"), "utf8")));
  assert.ok(m.compatibility.every(c => c.result === "compatible"), "compatibility failed: " + JSON.stringify(m.compatibility.filter(c => c.result !== "compatible")));
  assert.equal(Object.keys(m.correctedRuntime.files).length, 16);
  for (const [f, h] of Object.entries(RUNTIME)) {
    assert.equal(m.correctedRuntime.files[f].sha256, h, "manifest runtime hash " + f);
    assert.equal(m.correctedRuntime.files[f].matchesProduction, true); assert.equal(m.correctedRuntime.files[f].matchesDelta, true);
    assert.equal(lfSha(f), h, "tree runtime blob " + f);
  }
  assert.equal(p.schema, brand.toLowerCase() + "-ch76-package/1"); assert.equal(p.base, BASE); assert.equal(p.modes, 26);
  assert.equal(p.badFiles, 0); assert.equal(p.nestedZips, 0); assert.equal(p.verifiedExtractionFiles, p.files);
  assert.equal(Object.keys(p.runtimeFiles).length, 16);
  const z = path.join(ROOT, p.zip);
  assert.ok(fs.existsSync(z), "CH76 package ZIP missing: " + p.zip + " (run node tools/qa/historical-chamber.cjs --prepare)");
  const zb = fs.readFileSync(z);
  assert.equal(sha(zb), p.sha256); assert.equal(zb.length, p.bytes);
  assert.equal(verifyPackage(ROOT, p.zip, p.sha256, p.bytes).ok, true);
  const entries = storedZip(zb), top = brand + "-CH76-Qualified-Combined-1219/";
  assert.equal(entries.size, p.entries, "ZIP entries differ from local header count");
  assert.equal([...entries.keys()].filter(n => /\.zip$/i.test(n)).length, 0, "nested ZIP inside package");
  for (const [f, h] of Object.entries(RUNTIME)) {
    assert.equal(p.runtimeFiles[f], h, "package receipt runtime hash " + f);
    const data = entries.get(top + "Game/" + f);
    assert.ok(data, "ZIP missing corrected runtime blob Game/" + f);
    assert.equal(sha(data), h, "ZIP runtime blob mismatch Game/" + f);
  }
  assert.ok(entries.has(top + "CH76-MANIFEST.json")); assert.ok(entries.has(top + "LAUNCH.html")); assert.ok(entries.has(top + "CH73-MANIFEST.json"));
});

test("CH76 browser receipt: corrected runtime loaded, 26 modes, real keyboard/action parity, seating and four desktop sizes", () => {
  const v = JSON.parse(read("docs/ch76/verify.json"));
  assert.equal(v.schema, brand.toLowerCase() + "-ch76-verify/1"); assert.equal(v.entry, "dist/ChamberV850/Game/index.html");
  assert.equal(v.entrySha256, lfSha("dist/ChamberV850/Game/index.html"));
  assert.equal(v.oldFinderTabPresses, 135); assert.deepEqual(v.failures, []);
  assert.equal(v.rows.length, 12); assert.equal(v.keyboard.length, 6); assert.equal(v.parity.length, 12);
  assert.ok(v.parity.every(x => x.same), "default/off parity failed");
  assert.equal(v.runtime.correctedFunctions, true); assert.ok(v.runtime.rPowerSample > 0);
  assert.ok(v.summary.maxFinderTabPresses <= 45 && v.summary.maxFinderTabPresses < v.oldFinderTabPresses);
  for (const r of v.rows) {
    assert.equal(r.tab0Seats, 1); assert.equal(r.negSeats, r.seats - 1); assert.equal(r.kbd, "1");
    if (r.variant === "original") { assert.equal(r.seats, 99); assert.equal(r.liveControls, 6); }
    else { assert.equal(r.seatsInView, 99); assert.equal(r.hemiFullInView, true); assert.equal(r.liveControls, 6); assert.equal(r.liveControlsInView, 6); }
  }
  for (const k of v.keyboard) {
    assert.ok(k.tabPressesToFinder <= 45 && k.tabPressesToFinder < 135, k.variant + " finder tabs");
    assert.equal(k.liveTotal, 6); assert.equal(k.liveReached, 6);
    assert.equal(k.enterPro, true); assert.equal(k.spacePro, true); assert.equal(k.clickPro, true);
    assert.equal(k.rovingZero, 1); assert.equal(k.rovingNeg, 98);
    assert.notEqual(k.afterRight, k.seatFocus.label); assert.equal(k.afterLeft, k.seatFocus.label);
    assert.equal(k.afterHome, k.endpoints.first); assert.equal(k.afterEnd, k.endpoints.last);
    assert.equal(k.unnamed, 0); assert.equal(k.noRing, 0);
    assert.ok(k.action && k.action.label === "rendered" && k.action.hm && k.action.h);
  }
  const actionKeys = new Set(v.keyboard.map(k => k.action.hm + "|" + k.action.h));
  assert.equal(actionKeys.size, 1, "keyboard action parity differs across original/A/B");
  assert.equal(v.shots.length, 14);
  for (const s of v.shots) assert.ok(fs.existsSync(path.join(ROOT, "docs/ch76", s)), "missing screenshot " + s);
});
