"use strict";
// CHAMBER 15 (V7) integration guards: pinned branch sources, unified shell controls, review fixes and V6/V5 preservation.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(path.join(root, p))).digest("hex");

test("V7 integrates the exact qualified shell and career-navigation sources without touching V6/V5 tooling", () => {
  for (const f of ["tools/qa/comparison-v5/build.py", "tools/qa/comparison-v6/build.py", "tools/qa/comparison-v7/build.py"]) assert.ok(fs.existsSync(path.join(root, f)), f + " present");
  const expected = {
    "src/lg-paper.css": "2d27f4c604940b63024746e73be5d66fd724beb7c1686424957f036b493acc2e",
    "src/ui.js": "d4ed21fa9f949ad6f000f437e4a52345a3d00f0b00e84991dd49c566be07bd1a",
    "src/screens.js": "dc67acf92ddd7118c19c06346605e026f6b86725653dddc4a5e33300552301f3",
    "src/ui3.css": "e5e65cb2c71791fe5b374eb2a42ebebaf3f90103b9e830859a03c015ee6d2bd1",
    "src/ui4.css": "252c2f3f5f8809d4f9f93408bb339b9164dc0fa893588d8d27560b562883cbc4",
    "src/menu.js": "71f68e0c2870d1cfeb18ba0cd8d40ef5faf8d1e643eaa3044aa369cd124b2291",
    "index.html": "b3445d744090c1cb7cabdd0154eea70ce7ee46ee49695c24bdd14f95d27fff2f"
  };
  for (const [f, h] of Object.entries(expected)) assert.equal(sha(f), h, f + " must match its pinned source");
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
