"use strict";
const {root:comparisonRoot,brand} = require("../tools/qa/historical-chamber.cjs").comparison();
// CH73: package gate contract and Chamber keyboard overlay.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const ROOT = comparisonRoot;
const read = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const { requirePin, verifyPackage, ensureAncestry } = require("../tools/qa/ch73/gate-lib");
const BASE = "8a1966860a54d6123f6b14f7053307e36a4493be";

test("CH73 pins CH71 base, preserves CH71/CH70/CH67 pins and leaves production source untouched", () => {
  const b = read("tools/qa/ch73/build.js");
  for (const pin of [BASE, "37e070bf14bc53ca61661eef3a16fde43b0700d5", "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3", "54a32f6c80e8f57573a4ba5810e571878ca22ff5"]) assert.ok(b.includes(pin), "missing pin " + pin);
  assert.match(b, /differs from pin/); assert.match(b, /differs from pin: /); assert.match(b, /Move the previous dist\/ChamberV849/);
  assert.match(b, /no nested ZIP in candidate/); assert.match(b, /CH71 mirror|CH71 source|CH71 build source/);
  assert.doesNotMatch(b, /writeFileSync\(path\.join\(ROOT, "src"/);
  assert.match(b, /"ChamberV849"/); assert.match(b, /dist\/ChamberV848/);
  requirePin(ROOT, "37e070bf14bc53ca61661eef3a16fde43b0700d5", { fetch: true });
  // CH76 successor imports the documented CH69/CH74 runtime delta; index.html and assets remain untouched and
  // no other production source may change.
  const changed = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", BASE, "--", "src"], { cwd: ROOT }).toString().trim().split(String.fromCharCode(10)).filter(Boolean).sort();
  const allowed = ["src/alliance.js", "src/art.js", "src/courts.js", "src/econ.js", "src/economy.js", "src/energy.js", "src/exec.js", "src/justice.js", "src/lg-floor.css", "src/office.js", "src/policy.js", "src/politics.js", "src/sim.js", "src/stories.js", "src/story.js", "src/util.js"];
  assert.deepEqual(changed, allowed, "production source differs from the documented CH69/CH74 runtime delta");
  assert.equal(cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", BASE, "--", "index.html", "assets"], { cwd: ROOT }).toString().trim(), "", "index.html/assets changed");
  const earlier = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", BASE, "--", "tools/qa/comparison-v8_4_6", "tools/qa/comparison-v8_4_5", "tools/qa/ch70", "tools/qa/ch71"], { cwd: ROOT }).toString().trim();
  assert.equal(earlier, "", "previous pinned/source layer changed: " + earlier);
});

test("CH73 layer loads after CH70 and before CH61-R1/CH65-R1; 26 modes and all-off default are preserved", () => {
  const b = read("tools/qa/ch73/build.js"), l = read("tools/qa/ch73/LAUNCH.html");
  assert.match(b, /src\/chamber-ch70\.css[\s\S]*src\/chamber-ch73\.css/);
  assert.match(b, /src\/chamber-ch70\.js[\s\S]*src\/chamber-ch73\.js/);
  assert.match(b, /idx\.indexOf\("src\/chamber-ch73\.js"\) < idx\.indexOf\("src\/ch61-r1\.js"\)/);
  const modes = [...l.matchAll(/data-mode="([^"]+)" href="([^"]+)"/g)];
  assert.equal(modes.length, 26);
  assert.equal(new Set(modes.map(m => m[1])).size, 26);
  assert.equal(modes.find(m => m[1] === "default")[2], "Game/index.html");
  for (const id of ["chamber-a", "chamber-b", "history-a", "history-b", "provisional-full"]) assert.ok(modes.some(m => m[1] === id), id);
  assert.match(l, /CH73/); assert.match(l, /roving seat tab stop/); assert.match(l, /INTERNAL COMPARISON — NOT AN APPROVED RELEASE/);
  assert.match(b, /modes\.length === 26/); assert.match(b, /CH71 layer inherited and unchanged/);
});

test("keyboard overlay is package-only and DOM-safe: roving seat focus, arrows, Home/End, original Enter/Space/click kept", () => {
  const raw = read("tools/qa/ch73/chamber-ch73.js"), css = read("tools/qa/ch73/chamber-ch73.css");
  const js = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(js, /Math\.random|\brnd\(|localStorage|sessionStorage|\bG\.\w+(\.\w+)*\s*=[^=]|newPerson|seatIn|retire\(|openPro\(/);
  assert.doesNotMatch(js, /onclick=|innerHTML\s*=|writeFileSync/);
  assert.match(js, /tabindex", i === active \? "0" : "-1"/);
  assert.match(js, /aria-posinset/); assert.match(js, /aria-setsize/); assert.match(js, /aria-label/);
  for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"]) assert.ok(js.includes('"' + key + '"'), key);
  assert.match(js, /e\.preventDefault\(\)/); assert.match(js, /seats\[j\]\.focus\(\)/);
  assert.match(raw, /Enter and Space are left to/); assert.doesNotMatch(js, /e\.key === "Enter"|e\.key === " "/, "must not replace the original Enter/Space action");
  assert.match(js, /focusin/); assert.match(js, /data-ch73kbd/); assert.match(js, /querySelectorAll\("#main-content \.lgx-plan \.seat"\)/);
  const sels = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "").split("}").map(b => b.split("{")[0].trim()).filter(Boolean);
  assert.ok(sels.length >= 5);
  for (const g of sels.join(",").split(",").map(x => x.trim()).filter(Boolean)) assert.match(g, /ch73kbd|ch70-board/, "unscoped CH73 selector: " + g);
  assert.match(css, /@media \(max-width: 1500px\)/); assert.match(css, /\.ch70-board\.ch70-a \.lgx-biz-row \.lgx-btn/);
});

test("general regression package gate: explicit exact-pin acquisition, genuine package build only on package-test shard", () => {
  const w = read(".github/workflows/test.yml"), gate = read("tools/qa/ch73/ci-package-gate.js"), pre = read("tools/qa/ch73/pin-preflight.js");
  assert.match(w, /if printf '%s\\n' "\$\{FILES\[@\]\}" \| grep -qE '\^tests\/chamber-\(ch71-combined\|ch73\)\\\.test\\\.js\$'; then/);
  assert.match(w, /node tools\/qa\/ch73\/ci-package-gate\.js --prepare/);
  if (brand === "Federalis") assert.ok(w.includes("node tools/qa/historical-chamber.cjs --init")); else assert.match(w, /Package gate: no package test in this shard; skipping package build/);
  assert.match(gate, /ensureAncestry\(ROOT\)/); assert.match(gate, /pin-preflight\.js", "--fetch"/); assert.match(gate, /tools\/qa\/ch73\/build\.js", "--force"/);
  assert.match(gate, /tools\/qa\/ch71\/package\.py/); assert.match(gate, /tools\/qa\/ch73\/package\.py/);
  assert.match(gate, /verifyPackage\(ROOT, rec\.zip, rec\.sha256, rec\.bytes\)/);
  assert.doesNotMatch(gate, /try \{ checkOne\("ch71"\); ch71ok = true; \} catch \(e\) \{ ch71ok = false; \}[\s\S]{0,80}function checkOne[\s\S]{0,200}process\.exit/, "missing CH71 ZIP must be built, not exit before package.py");
  assert.match(gate, /PACKAGE-GATE OK/); assert.match(gate, /PACKAGE-GATE PREPARED/);
  assert.match(pre, /ch73baseCh71: "8a1966860a54d6123f6b14f7053307e36a4493be"/);
  assert.match(pre, /pins-blobs\.json/); assert.match(pre, /FETCH_TIMEOUT_MS = 90000/); assert.match(pre, /RETRIES = 2/);
  assert.match(pre, /build-commits\.json/); assert.match(pre, /function fetchCommits/);
  const bc = JSON.parse(read("tools/qa/ch73/build-commits.json"));
  assert.equal(bc.commits.length, 59); assert.ok(bc.commits.includes("b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa")); assert.ok(bc.commits.includes("f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f"));
  assert.ok(bc.commits.every(x => /^[0-9a-f]{40}$/.test(x)));
  assert.doesNotMatch(gate + pre, /x-access-token|ghp_|github_pat_|Authorization:/);
  const wf = read(".github/workflows/ch73-package-gate-keyboard.yml");
  assert.match(wf, /pin-preflight\.js --fetch/); assert.match(wf, /ch73\/package\.py/); assert.match(wf, /ci-package-gate\.js --check/);
  const pinStep = wf.indexOf("Pin preflight"), build = wf.indexOf("Build CH65"), pack = wf.indexOf("upload-artifact"), tests = wf.indexOf("Focused CH73");
  assert.ok(pinStep > 0 && pinStep < build && build < pack && pack < tests, "workflow step order");
});

test("negative gate tests: missing/corrupt pin and missing/corrupt package fail closed; shallow clone exact fetch acquires the pin", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ch73-gate-"));
  try {
    assert.throws(() => requirePin(ROOT, "0".repeat(40), { fetch: false }), /PIN-PREFLIGHT SOURCE/);
    // Real shallow clone: only HEAD exists; the earlier commit is absent until exact fetch.
    const src = path.join(tmp, "src"), clone = path.join(tmp, "clone");
    fs.mkdirSync(src); const git = (cwd, args) => cp.execFileSync("git", args, { cwd, stdio: "ignore" });
    git(src, ["init", "-q"]); git(src, ["config", "user.email", "qa@example.invalid"]); git(src, ["config", "user.name", "QA"]); git(src, ["config", "uploadpack.allowAnySHA1InWant", "true"]);
    fs.writeFileSync(path.join(src, "a.txt"), "first\n"); git(src, ["add", "a.txt"]); git(src, ["commit", "-q", "-m", "first"]); const first = cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: src }).toString().trim();
    fs.writeFileSync(path.join(src, "b.txt"), "second\n"); git(src, ["add", "b.txt"]); git(src, ["commit", "-q", "-m", "second"]);
    cp.execFileSync("git", ["clone", "-q", "--depth=1", "file://" + src.replace(/\\/g, "/"), clone], { stdio: "ignore" });
    assert.throws(() => requirePin(clone, first, { fetch: false }), /PIN-PREFLIGHT SOURCE: missing pinned commit/);
    assert.throws(() => ensureAncestry(clone, { fetch: false }), /shallow checkout needs full ancestry/);
    assert.equal(ensureAncestry(clone).unshallowed, true);
    assert.equal(cp.execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd: clone }).toString().trim(), "false");
    cp.execFileSync("git", ["merge-base", "--is-ancestor", first, "HEAD"], { cwd: clone, stdio: "ignore" });
    assert.equal(requirePin(clone, first, { fetch: true }).ok, true);
    assert.throws(() => requirePin(clone, "f".repeat(40), { fetch: true }), /PIN-PREFLIGHT INFRA/);
    // Missing and corrupt package ZIP.
    const z = path.join(tmp, "p.zip"); fs.writeFileSync(z, "not a real package");
    assert.throws(() => verifyPackage(tmp, "missing.zip", "a".repeat(64), 1), /missing package ZIP/);
    assert.throws(() => verifyPackage(tmp, "p.zip", "a".repeat(64), 18), /corrupt package ZIP/);
    assert.equal(verifyPackage(tmp, "p.zip", sha(fs.readFileSync(z)), 18).ok, true);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("CH71 regression pins explicitly fetch missing exact pins fail-closed and package ZIP is mandatory", () => {
  const t = read("tests/chamber-ch71-combined.test.js");
  assert.match(t, /requirePin\(ROOT, "37e070bf14bc53ca61661eef3a16fde43b0700d5", \{ fetch: true \}\)/);
  assert.match(t, /package ZIP missing/); assert.match(t, /assert\.equal\(sha\(fs\.readFileSync\(z\)\), p\.sha256\)/);
});

test("CH73 manifest and package receipts agree with the tree and ZIP", () => {
  const m = JSON.parse(read("docs/ch73/manifest.json")), p = JSON.parse(read("docs/ch73/package.json"));
  const dm = JSON.parse(read("dist/ChamberV849/CH73-MANIFEST.json"));
  assert.equal(m.schema, brand.toLowerCase() + "-ch73-package-gate-keyboard/1");
  assert.equal(dm.schema, brand.toLowerCase() + "-ch73-package-gate-keyboard/1");
  assert.equal(m.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE");
  assert.equal(m.branch, "freebuff/ch73-package-gate-keyboard-1219");
  assert.equal(m.base.commit, BASE);
  assert.equal(m.modes.length, 26); assert.equal(m.launcher.modes, 26);
  assert.equal(m.files["LAUNCH.html"], sha(Buffer.from(read("tools/qa/ch73/LAUNCH.html"), "utf8")));
  assert.ok(m.compatibility.every(c => c.result === "compatible"), "compatibility failed");
  assert.equal(p.schema, brand.toLowerCase() + "-ch73-package/1"); assert.equal(p.base, BASE); assert.equal(p.modes, 26);
  assert.equal(p.files, 730); assert.equal(p.verifiedExtractionFiles, 730); assert.equal(p.badFiles, 0); assert.equal(p.nestedZips, 0);
  const z = path.join(ROOT, p.zip);
  assert.ok(fs.existsSync(z), "CH73 package ZIP missing: " + p.zip + " (run node tools/qa/historical-chamber.cjs --prepare)");
  assert.equal(sha(fs.readFileSync(z)), p.sha256); assert.equal(fs.statSync(z).size, p.bytes);
  assert.equal(verifyPackage(ROOT, p.zip, p.sha256, p.bytes).ok, true);
});

test("CH73 browser receipt: real Tab/arrow/Enter/Space/click evidence, 6/6 live action parity, full seating and 4 sizes", () => {
  const v = JSON.parse(read("docs/ch73/verify.json"));
  assert.equal(v.schema, brand.toLowerCase() + "-ch73-verify/1");
  assert.equal(v.oldFinderTabPresses, 135);
  assert.deepEqual(v.failures, []);
  assert.equal(v.rows.length, 12); assert.equal(v.keyboard.length, 6); assert.equal(v.parity.length, 12);
  assert.ok(v.parity.every(x => x.same), "default/off parity failed");
  assert.ok(v.summary.maxFinderTabPresses <= 45 && v.summary.maxFinderTabPresses < v.oldFinderTabPresses, "finder Tab count not reduced: " + v.summary.maxFinderTabPresses);
  for (const r of v.rows) {
    assert.equal(r.tab0Seats, 1); assert.equal(r.negSeats, r.seats - 1); assert.equal(r.kbd, "1");
    if (r.variant === "original") { assert.equal(r.seats, 99); assert.equal(r.liveControls, 6); }
    else {
      assert.equal(r.seatsInView, 99); assert.equal(r.seats, 99); assert.equal(r.hemiFullInView, true);
      assert.equal(r.liveControls, 6); assert.equal(r.liveControlsInView, 6, "A/B must keep 6/6 live actions at " + r.w + "x" + r.h);
    }
  }
  const seenSizes = new Set(v.rows.filter(r => r.variant === "A").map(r => r.w + "x" + r.h));
  for (const s of ["1280x720", "1440x900", "1920x1080", "2560x1600"]) assert.ok(seenSizes.has(s), s);
  for (const k of v.keyboard) {
    assert.ok(k.tabPressesToFinder <= 45 && k.tabPressesToFinder < 135, k.variant + " finder tabs");
    assert.equal(k.liveTotal, 6); assert.equal(k.liveReached, 6);
    assert.equal(k.enterPro, true); assert.equal(k.spacePro, true); assert.equal(k.clickPro, true);
    assert.equal(k.rovingZero, 1); assert.equal(k.rovingNeg, 98);
    assert.notEqual(k.afterRight, k.seatFocus.label); assert.equal(k.afterLeft, k.seatFocus.label);
    assert.equal(k.afterHome, k.endpoints.first); assert.equal(k.afterEnd, k.endpoints.last);
    assert.equal(k.unnamed, 0); assert.equal(k.noRing, 0);
    assert.ok(k.action && k.action.hm === "b8" && k.action.label === "rendered");
  }
  const actionKeys = new Set(v.keyboard.map(k => k.action.hm + "|" + k.action.h));
  assert.equal(actionKeys.size, 1, "keyboard action parity differs across original/A/B: " + [...actionKeys].join(", "));
  assert.equal(v.shots.length, 14);
  for (const s of v.shots) assert.ok(fs.existsSync(path.join(ROOT, "docs/ch73", s)), "missing screenshot " + s);
});
