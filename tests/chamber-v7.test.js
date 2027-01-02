"use strict";
const comparisonRoot = require("../tools/qa/historical-chamber.cjs").historicalRoot();
// CHAMBER 15/18 (V7/V8) integration guards: pinned branch sources, unified shell controls, review fixes and V6/V5 preservation.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = comparisonRoot;
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const integrity = require(path.join(root,"tools/qa/source-integrity"));

test("V7/V8 integrates the exact qualified shell, career-navigation and CH19 national-screen sources without touching V6/V5 tooling", () => {
  for (const f of ["tools/qa/comparison-v5/build.py", "tools/qa/comparison-v6/build.py", "tools/qa/comparison-v7/build.py"]) assert.ok(fs.existsSync(path.join(root, f)), f + " present");
  assert.equal(integrity.manifest.schema, "republic.source-integrity/1");
  assert.equal(integrity.manifest.base, "e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b");
  const pinned = ["src/lg-paper.css", "src/ui.js", "src/screens.js", "src/ui3.css", "src/ui4.css", "src/menu.js", "index.html", "src/natview.js", "src/natview.css"];
  assert.deepEqual(Object.keys(integrity.manifest.files).sort(), [...pinned].sort(), "every V7 pinned source has exactly one manifest entry");
  for (const [f, entry] of Object.entries(integrity.manifest.files)) {
    const result = integrity.verify(fs.readFileSync(path.join(root, f)), entry, f);
    assert.equal(result.sha256, entry.lfSha256, f + " must match its pinned source LF hash");
    assert.equal(result.gitBlob, entry.gitBlob, f + " must match its pinned Git blob");
  }
  const b = read("tools/qa/comparison-v7/build.py");
  for (const [pr, head] of [
    ["294", "41c07b10601ee0aa509d675022e508b6ee922e45"],
    ["297", "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f"],
    ["293", "b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461"],
    ["296", "57a8a2055a306a78dde3646d87a11ba229951bb7"],
    ["v6", "a7886c038996f8bf8387b0b150f49980ef3cb253"]
  ]) assert.ok(b.includes("'" + pr + "': '" + head + "'"), "build pin #" + pr);
  assert.match(b, /'295': \{[^}]*'status': 'not_imported'/);
  assert.match(b, /'299': \{[^}]*'status': 'not_imported'/);
  assert.ok(b.includes("726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2"), "V6 ZIP hash recorded as preserved");
  assert.ok(b.includes("09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881"), "V5 ZIP hash recorded as preserved");
  assert.ok(b.includes("legRecoveryView(ni)"), "V6 Legislature dispatch reconciled with #297 ui.js");
});

test("Foundation button overrides exclude the Executive .xg workspace so selection hierarchy survives", () => {
  const lines = read("tools/qa/comparison-v7/chamber-foundation.css").split(/\r?\n/);
  let exclusions = 0;
  for (const line of lines) {
    if (!line.startsWith('html[data-ch-theme="foundation"]') || !line.includes(" button") || !line.includes(":not(.ca-press *)")) continue;
    assert.ok(line.includes(":not(.xg *)"), "missing .xg exclusion: " + line.slice(0, 120));
    exclusions += line.split(":not(.xg *)").length - 1;
  }
  assert.ok(exclusions >= 20, "exclusions applied to all generic foundation button rules: " + exclusions);
});

test("V7 Designs Navigation and Settings share ST.shell while legacy proto shells stay explicit", () => {
  const preview = read("tools/qa/comparison-v7/preview.js");
  assert.ok(preview.includes('const COMPARE_PREFIX = "republic.compare11.";'));
  assert.ok(preview.includes('"republic.compare10."') && preview.includes('"republic.compare05."'));
  assert.ok(preview.includes('shell: ["original", "A", "B", "proto-a", "proto-b"]'));
  const install = read("tools/qa/comparison-v7/install.js");
  assert.ok(install.includes('const shellWant = () => Preview.shell === "A" ? 1 : Preview.shell === "B" ? 2 : 0;'));
  assert.ok(install.includes('stSet("shell", wantedShell, 1)'));
  assert.ok(install.includes('const legacyShell = ["proto-a", "proto-b"].includes(Preview.shell);'));
  assert.ok(install.includes('A · Ledger (shared shell)') && install.includes('Earlier A · Slate prototype'));
  assert.ok(install.includes('republic.compare11'));
  assert.ok(!install.includes("lastTabName"), "V6 scroll workaround removed so #293 menu scroll reset is exercised");
  for (const entry of ["shell", "theme", "art", "peopleCourts", "storiesLaws", "institutional"]) assert.ok(preview.includes(entry), "lane fallback " + entry);
});

test("V7 review fixes cover Dispatch focus overlay, collapsed labels and rail-pin accessible name", () => {
  const css = read("tools/qa/comparison-v7/comparison-v7.css");
  assert.ok(css.includes("Dispatch rail focus correction"));
  assert.match(css, /body\[data-shell="b"\] \.rail:focus-within:not\(:hover\):not\(:has\(:focus-visible\)\)/);
  assert.ok(css.includes("Dispatch collapsed icon rail"));
  assert.match(css, /body\[data-shell="b"\]:not\(\[data-rail="open"\]\) \.rail:not\(:hover\):not\(:has\(:focus-visible\)\) \.nv span:not\(\.nb\) \{ display: none; \}/);
  const install = read("tools/qa/comparison-v7/install.js");
  assert.ok(install.includes('e.detail > 0') && install.includes('a.closest(".rail .nv")') && install.includes("a.blur()"));
  assert.ok(install.includes('for (const pin of document.querySelectorAll(".rail-pin"))'));
  assert.ok(install.includes('pin.setAttribute("data-t", old)') && install.includes('pin.setAttribute("aria-label", label)'));
  assert.ok(read("tools/qa/comparison-v7/build.py").includes("◈ <span>Designs</span>"));
  assert.ok(read("tools/qa/comparison-v7/build.py").includes("'designs-dialog-auto-zoom'") && read("tools/qa/comparison-v7/bundle.py").includes("designs-dialog-auto-zoom"));
  assert.ok(css.includes('#designs { max-height: calc(90vh / var(--z, 1)); max-width: calc(94vw / var(--z, 1)); }'), "Designs dialog scales its cap by --z at large-desktop auto zoom");
});
