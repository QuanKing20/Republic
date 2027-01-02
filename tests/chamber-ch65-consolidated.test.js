"use strict";
const {root:comparisonRoot,brand} = require("../tools/qa/historical-chamber.cjs").comparison();
// CH65: consolidated desktop comparison package (CH61-R1 + pinned CH63-R1/CH59-R2/CH52) provenance, launcher,
// default-off isolation, CH65-R1 contrast overlay and verification receipts.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), cp = require("node:child_process");
const ROOT = comparisonRoot;
const read = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const shaFile = p => sha(fs.readFileSync(path.join(ROOT, p)));
const shaSourceLf = p => sha(Buffer.from(read(p), "utf8"), "utf8");
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

test("CH65 pins corrected CH63-R1, CH59-R2, CH52, CH61-R1 and leaves production untouched", () => {
  const b = read("tools/qa/ch65/build.js");
  for (const pin of ["1a05550fe7d56157602e775a67295b3f81260a7a", "ccd4c8eef3855bf22e3cd7134d2acfe2700ee994", "ba6473c41dc57a84904906a55f5de712b47a2c97", "bcaaafd0f857ba99747239e6de187e2673faaf83", "a78f29c4c2ed89e3c5971a58f9f09607d7660eee"]) assert.ok(b.includes(pin), "missing pin " + pin);
  assert.match(b, /correctedReceipt: true/); assert.match(b, /status: "corrected_pinned_commit"/);
  assert.match(b, /merge-base/); assert.match(b, /refusing to overwrite existing file/); assert.match(b, /no nested ZIP in candidate/);
  for (const f of ["src/ch65-r1.css", "src/ch65-r1.js"]) assert.equal(fs.existsSync(path.join(ROOT, f)), false, "production must not contain " + f);
  assert.doesNotMatch(read("index.html"), /ch65-r1|ch61-r1|chamber-ch63/);
});
test("CH65 leaves production sources and assets untouched against the pinned base, except the recorded CH66 mechanics delta on the CH68 successor", { skip: !hasObj("bcaaafd0f857ba99747239e6de187e2673faaf83") }, () => {
  const changed = cp.execFileSync("git", ["-C", comparisonRoot, "diff", "--name-only", "bcaaafd0f857ba99747239e6de187e2673faaf83", "--", "src", "index.html", "assets"], { cwd: ROOT }).toString().trim().split(/\r?\n/).filter(Boolean);
  const ch66 = ["src/calendar.js", "src/candidacy.js", "src/econui.js", "src/grassroots.js", "src/help.js", "src/hq.js", "src/sim.js", ...["src/alliance.js", "src/art.js", "src/courts.js", "src/econ.js", "src/economy.js", "src/energy.js", "src/exec.js", "src/justice.js", "src/lg-floor.css", "src/office.js", "src/policy.js", "src/politics.js", "src/sim.js", "src/stories.js", "src/story.js", "src/util.js"]];
  for (const f of changed) assert.ok(ch66.includes(f), "unexpected production change beyond CH66 + CH69/CH74: " + f);
  assert.equal(changed.includes("index.html"), false, "index.html must remain untouched");
  assert.ok(changed.filter(f => f.startsWith("assets/")).length === 0, "assets must remain untouched");
});
function hasObj(ref) { try { cp.execFileSync("git", ["cat-file", "-e", ref], { stdio: "ignore" }); return true; } catch (e) { return false; } }

test("CH65-R1 Elections selected-card overlay is package-only, scoped and fixes both dark-gradient and gold themes", () => {
  const css = read("tools/qa/ch65/r1.css"), js = strip(css);
  assert.match(js, /html\[data-ch-theme="foundation"\] \.shell \.view\[data-screen="Elections"\]\[data-screen\] button\.cdc\.on\[aria-pressed="true"\] b/);
  assert.match(css, /color: #f1e5d0 !important/); assert.match(css, /color: #d2dbe6 !important/); assert.match(css, /color: #dbd3c6 !important/);
  assert.match(css, /color: #8fdcaa !important/); assert.match(css, /color: #f4dcaa !important/); assert.match(css, /color: #ffa79b !important/);
  assert.match(js, /html:not\(\[data-ch-theme="foundation"\]\) .*button\.cdc\.on\[aria-pressed="true"\] \.candidacy-status/);
  assert.match(css, /color: #241d10 !important/);
  assert.doesNotMatch(js, /background\s*:|display\s*:|width\s*:|height\s*:/, "CH65-R1 must not move or recolor card backgrounds");
  assert.doesNotMatch(js, /button\.rk-switch|button\.dk-switch|\.dkv |\.rkv /, "CH65-R1 must not alter CH56 switch rules");
  const b = read("tools/qa/ch65/build.js");
  assert.match(b, /CH65-R1 CSS present and loaded after CH61-R1/); assert.match(b, /src\/ch65-r1\.css/);
  assert.match(read("tools/qa/ch65/PACKAGE-README.txt"), /CH65-R1 corrective overlay/);
});

test("CH65 manifest records pins, precedence, modes, launcher and CH65-R1 hashes", () => {
  const m = JSON.parse(read("docs/ch65/manifest.json"));
  assert.equal(m.schema, brand.toLowerCase() + "-ch65-consolidated-desktop/1");
  assert.equal(m.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE");
  assert.equal(m.branch, "freebuff/consolidated-desktop-comparison-1218");
  assert.equal(m.base.commit, "bcaaafd0f857ba99747239e6de187e2673faaf83");
  assert.equal(m.pinned.ch63.commit, "1a05550fe7d56157602e775a67295b3f81260a7a");
  assert.equal(m.pinned.ch63.correctedReceipt, true);
  assert.equal(m.pinned.ch59R2.commit, "ccd4c8eef3855bf22e3cd7134d2acfe2700ee994");
  assert.equal(m.pinned.ch52.commit, "ba6473c41dc57a84904906a55f5de712b47a2c97");
  assert.equal(m.modes.length, 16);
  assert.equal(m.launcher.file, "LAUNCH.html"); assert.equal(m.launcher.modes, 16);
  assert.equal(m.files["LAUNCH.html"], shaFile("tools/qa/ch65/LAUNCH.html"));
  assert.equal(m.ch65R1.files["src/ch65-r1.css"].sha256, shaFile("tools/qa/ch65/r1.css"));
  assert.equal(m.ch65R1.files["src/ch65-r1.js"].sha256, shaFile("tools/qa/ch65/r1.js"));
  assert.ok(m.ch65R1.corrections.some(c => c.id === "elections-selected-contrast"));
  assert.ok(m.ch65R1.corrections.some(c => c.id === "keyboard-shortcut-conflict"));
  assert.ok(m.ch63Layer.precedence.length >= 7);
  assert.ok(m.conflicts.some(c => /CH59 vs CH52/.test(c.conflict) && c.disclosed === true));
  assert.ok(m.compatibility.every(c => c.result === "compatible"));
  assert.ok(m.productionFrozen["index.html"] && Object.values(m.productionFrozen).every(x => x.status === "frozen_unchanged"));
  assert.equal(m.files["src/chamber-ch63.js"], shaSourceLf("tools/qa/comparison-v8_4_4/chamber-ch63.js"));
  assert.equal(m.files["src/chamber-ch59.js"], shaSourceLf("tools/qa/comparison-v8_4_3/chamber-ch59.js"));
});

test("CH65 launcher is offline, keyboard accessible and exposes every mode without selecting a winner", () => {
  const h = read("tools/qa/ch65/LAUNCH.html");
  assert.match(h, /INTERNAL COMPARISON — NOT AN APPROVED RELEASE/);
  assert.doesNotMatch(h, /https?:\/\/|<script|onclick=/);
  const modes = [...h.matchAll(/data-mode="([^"]+)" href="([^"]+)"/g)];
  assert.equal(modes.length, 16);
  const ids = new Set(modes.map(m => m[1])); assert.equal(ids.size, 16);
  assert.ok(modes.every(m => m[2].startsWith("Game/index.html")));
  assert.ok(modes.some(m => m[1] === "default" && m[2] === "Game/index.html"));
  for (const id of ["people-a", "people-b", "people-c", "elections-a", "elections-b", "elections-c", "office-a", "office-b", "office-c", "ch58", "ch59-a", "ch59-b", "ch52", "ch63-both"]) assert.ok(ids.has(id), id);
  assert.match(h, /CH61-R1 and CH65-R1 repairs/); assert.match(h, /No automatic|no variant is selected/i);
  assert.match(h, /Alt\+Shift\+K/); assert.match(h, /Alt\+Shift\+L/);
});

test("CH65 verification receipts record all 15 tabs, sizes, variants, parity, axe, contrast, journeys and contracts", () => {
  const v = JSON.parse(read("docs/ch65/verify.json"));
  assert.equal(v.schema, brand.toLowerCase() + "-ch65-verify/1");
  assert.equal(v.failures.length, 0);
  assert.equal(v.summary.captures, 114);
  assert.equal(v.summary.tabs, 15);
  assert.deepEqual(v.summary.sizes, ["1280x800", "1440x900", "1920x1080", "2560x1600"]);
  assert.equal(v.summary.pageErrors, 0);
  assert.equal(v.summary.clippedTotal, 0);
  assert.equal(v.summary.overflowCaptures.length, 0);
  assert.deepEqual(v.summary.duplicatePortraitCaptures.filter(n => /People$/.test(n) && /^dense-|^sparse-|^citizen-/.test(n)).length, 6);
  assert.equal(v.summary.observations.length, 6);
  assert.ok(v.summary.observations.every(o => o.type === "shared-portrait-asset" && /-People$/.test(o.capture) && o.count >= 3));
  assert.ok(v.summary.observations.some(o => o.capture === "dense-1440x900-People" && o.count === 4));
  assert.ok(!v.summary.duplicatePortraitCaptures.some(n => /^variant-/.test(n)), "CH57/CH56 variants must not share portrait assets across different people");
  for (const t of ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"]) {
    for (const sz of ["1280x800", "1440x900", "1920x1080", "2560x1600"]) assert.ok(v.captures.some(c => c.tab === t && c.size === sz && c.state === "dense"), `missing ${t} ${sz}`);
    for (const st of ["sparse", "citizen"]) assert.ok(v.captures.some(c => c.tab === t && c.size === "1440x900" && c.state === st), `missing ${st} ${t}`);
  }
  assert.equal(v.captures.filter(c => c.state === "sparse").length, 15);
  assert.equal(v.captures.filter(c => c.state === "citizen").length, 15);
  assert.equal(v.summary.variantCaptures, 24);
  assert.equal(v.summary.parityPairs, 30); assert.equal(v.summary.parityFailures, 0);
  assert.ok(v.parity.rows.every(r => r.equal && r.textEqual && r.stateEqual));
  assert.equal(v.summary.ch63ParityPairs, 12); assert.equal(v.summary.ch63ParityFailures, 0);
  assert.ok(v.ch63Parity.rows.every(r => r.equal && r.textEqual && r.stateEqual));
  assert.equal(v.summary.stateParityModes, 17); assert.equal(v.summary.stateParityFailures, 0);
  assert.equal(v.summary.axeRows, 38); assert.equal(v.summary.axeFailures, 0);
  assert.equal(v.summary.contrastRows, 24); assert.equal(v.summary.contrastFailures, 0); assert.equal(v.summary.contrastClickPass, true);
  assert.ok(v.contrast.rows.every(r => r.minRatio >= 4.5));
  const found = v.contrast.rows.filter(r => r.theme === "foundation");
  assert.ok(found.length === 6 && found.every(r => r.selectedTitle && /rgb\(241, 229, 208\)/.test(r.selectedTitle.color) && r.minRatio >= 8.4));
  const gold = v.contrast.rows.filter(r => r.theme !== "foundation");
  assert.ok(gold.length === 18 && gold.every(r => r.selectedTitle && /rgb\(36, 26, 9\)/.test(r.selectedTitle.color) && r.minRatio >= 7.2));
  assert.ok(v.contrast.click && v.contrast.click.passed !== false && v.contrast.click.pass === true && v.contrast.click.clicked && v.contrast.click.after && /rgb\(241, 229, 208\)/.test(v.contrast.click.after.color));
  assert.ok(v.summary.journeys.keyboardSwitches === true && v.journeys.keyboardSwitches.previewOpen === false, "keyboard shortcuts must reach CH58/57/59/52 without opening the design preview");
  for (const [k, ok] of Object.entries(v.summary.journeys)) assert.equal(ok, true, "journey failed: " + k);
  for (const [k, ok] of Object.entries(v.summary.contracts)) assert.equal(ok, true, "contract failed: " + k);
  const files = fs.readdirSync(path.join(ROOT, "docs/ch65/shots"));
  for (const c of v.captures) assert.ok(files.includes(path.basename(c.file)), "missing shot " + c.file);
  assert.ok(fs.existsSync(path.join(ROOT, "docs/ch65/contact-tabs-1920.jpg")));
  assert.ok(fs.existsSync(path.join(ROOT, "docs/ch65/contact-variants-institutional.jpg")));
  assert.ok(fs.existsSync(path.join(ROOT, "docs/ch65/shots/ch65-r1-elections-selected-1-ch58.jpg")));
  assert.ok(fs.existsSync(path.join(ROOT, "docs/ch65/shots/ch65-r1-elections-selected-after-click.jpg")));
});

test("CH65 actual browser zoom receipt passes all rows", () => {
  const z = JSON.parse(read("docs/ch65/zoom.json"));
  assert.equal(z.schema, brand.toLowerCase() + "-ch65-zoom/1");
  assert.equal(z.rows.length, 30); assert.equal(z.failures, 0); assert.equal(z.errors.length, 0);
  for (const s of ["People-A", "People-B", "Elections-A", "Elections-B", "Office-A", "Office-C", "Nation-default", "Press-CH58", "Economy-CH59-A", "Energy-CH59-B", "History-CH59-A", "Justice-CH63-both", "Laws-CH63-both", "Courts-CH63-both", "Economy-CH63-both"]) assert.ok(z.rows.some(r => r.screen === s && r.zoom === 2), "zoom screen missing: " + s);
  assert.ok(z.rows.every(r => r.failures.length === 0 && Math.abs(r.dpr - r.zoom) <= 0.06 && r.docOverflow <= 1 && (r.mainOverflow === null || r.mainOverflow <= 1) && r.clipped === 0));
});

test("CH65 single-extraction package receipt is internal-only, SHA-verified and contains no nested ZIP", () => {
  const p = JSON.parse(read("docs/ch65/package.json"));
  assert.equal(p.schema, brand.toLowerCase() + "-ch65-package/1");
  assert.equal(p.label, "INTERNAL COMPARISON — NOT AN APPROVED RELEASE");
  assert.equal(p.branch, "freebuff/consolidated-desktop-comparison-1218");
  assert.equal(p.pinnedCh63, "1a05550fe7d56157602e775a67295b3f81260a7a");
  assert.match(p.sha256, /^[a-f0-9]{64}$/);
  assert.ok(p.bytes > 10_000_000 && p.bytes < 30_000_000);
  assert.equal(p.entries, 718);
  assert.equal(p.files, 715);
  assert.equal(p.verifiedExtractionFiles, p.files); assert.equal(p.badFiles, 0); assert.equal(p.nestedZips, 0);
  const zipPath = path.join(ROOT, p.zip);
  if (fs.existsSync(zipPath)) {
    const zb = fs.readFileSync(zipPath);
    assert.equal(sha(zb), p.sha256, "package receipt must match the actual ZIP bytes");
    assert.equal(zb.length, p.bytes, "package receipt bytes must match the ZIP");
  }
  assert.ok(p.contains.some(x => /LAUNCH\.html/.test(x))); assert.ok(p.contains.some(x => /CH65-MANIFEST\.json/.test(x)));
  assert.ok(p.contains.some(x => /CH63-INHERITED\.json/.test(x)));
  const r = read("tools/qa/ch65/PACKAGE-README.txt");
  assert.match(r, /INTERNAL COMPARISON PACKAGE — NOT AN APPROVED RELEASE/);
  assert.match(r, /45% initials coverage in People is unresolved/);
  assert.match(r, /CH65-R1 corrective overlay/);
  assert.doesNotMatch(r, /Provisional note/);
});
