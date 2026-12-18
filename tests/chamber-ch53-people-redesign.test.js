// CH53 People redesign regression receipt. These tests pin the default-off overlay contract, production preservation,
// 6-seed collision evidence, prepass/rendered fallback parity, 4-size captures and save/state preservation.
// Browser evidence is regenerated with tools/qa/ch53/audit.cjs and capture.cjs; this test can fail on any drift.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const exists = p => fs.existsSync(path.join(root, p));
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(path.join(root, p))).digest("hex");
const overlayJs = read("tools/qa/ch53/chamber-ch53-people.js");
const overlayCss = read("tools/qa/ch53/chamber-ch53-people.css");
const install = read("tools/qa/ch53/install.cjs");
const audit = JSON.parse(read("docs/ch53/audit.json"));
const captures = JSON.parse(read("docs/ch53/captures.json"));
const baselineCore = JSON.parse(read("docs/ch53/baseline-collision.json"));

test("CH53 is a default-off comparison overlay; production source, index and assets are unchanged", () => {
  assert.ok(!read("index.html").includes("ch53"), "production index must not load CH53");
  assert.ok(!exists("src/chamber-ch53-people.js"), "production src must not contain overlay JS");
  assert.ok(!exists("src/chamber-ch53-people.css"), "production src must not contain overlay CSS");
  assert.match(install, /html\.replace\("<\/head>"/, "installer appends overlay CSS last");
  assert.match(install, /html\.replace\('<script src="src\/main\.js"><\/script>'/, "installer appends overlay JS before main.js");
  assert.match(install, /productionFilesChanged: false/);
  const jsCode = overlayJs.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  assert.ok(!/fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|Math\.random|\brnd\s*\(/.test(jsCode), "overlay must not use network, storage, Math.random or rnd");
  assert.ok(!/(^|[^\w.])G(?:\.[A-Za-z0-9_]+)*\s*(?:=(?!=)|\+\+|--)/.test(jsCode), "overlay must not write game state G");
  const stripped = overlayCss.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/url\s*\(|@import/.test(stripped), "overlay CSS must not add external assets");
  const selectors = [...stripped.matchAll(/([^{}]+)\{/g)].map(m => m[1].trim()).filter(s => !s.startsWith("@media"));
  assert.ok(selectors.length > 30, "overlay CSS rules present");
  for (const sel of selectors) for (const part of sel.split(",")) assert.ok(part.trim().startsWith("html[data-ch53"), "every CH53 rule is scoped: " + part.trim().slice(0, 60));
});

test("CH53 6-seed baseline reproduces #334 and the overlay eliminates rendered exact repeats", () => {
  assert.equal(baselineCore.summary.visiblePeople, 216);
  assert.equal(baselineCore.summary.exactImageRepeatAssignments, 28);
  assert.equal(baselineCore.summary.identityRepeatAssignments, 49);
  assert.equal(audit.pass, true, "audit must pass");
  assert.equal(audit.failures, 0);
  assert.deepEqual(audit.baselineSummary, { visiblePeople: 216, exactImageRepeatAssignments: 28, identityRepeatAssignments: 49 });
  for (const v of ["A", "B", "C"]) {
    const s = audit.overlaySummary[v];
    assert.equal(s.exactImageRepeatAssignments, 0, v + " exact image repeats");
    assert.equal(s.exactIdentityRepeatAssignments, 0, v + " exact identity repeats");
    assert.equal(s.crossPersonIdentityCollisionCases, 0, v + " cross-person collisions");
    assert.equal(s.paintedFaces, s.uniquePaintedIdentities, v + " painted faces all unique");
    assert.equal(s.initialsFallback, s.prepassFallback, v + " prepass equals rendered fallback");
    assert.equal(s.prepassRenderedParity, true, v + " prepass/rendered parity");
    assert.ok(s.domRenderedPeople >= 674, v + " full rosters rendered across 6 seeds");
  }
  const seen = audit.overlay.map(r => `${r.state}${r.seed}${r.variant}`);
  assert.equal(new Set(seen).size, 18, "6 seeds x A/B/C audited");
  for (const r of audit.overlay) {
    assert.equal(r.roster.identityCollisions.length, 0);
    assert.equal(r.roster.imageCollisions.length, 0);
    assert.equal(r.roster.ownerLinksValid, true);
    assert.equal(r.roster.ariaHiddenInitials, true);
    assert.equal(r.prepassMatchesRendered, true);
    assert.equal(r.geom.docOverflow, 0);
    assert.equal(r.geom.mainOverflow, 0);
    assert.deepEqual(r.geom.clipped, []);
    assert.deepEqual(r.errors, []);
  }
  assert.equal(audit.layoutDistinct, true, "A/B/C compositions must be geometrically distinct");
  assert.ok(audit.formerRich.initials > 0, "Former subview exercises the initials fallback on the rich save");
  assert.equal(audit.formerRich.painted, audit.formerRich.uniqueImages, "Former painted images are unique");
});

test("CH53 interaction, keyboard, axe and save preservation receipts pass", () => {
  assert.deepEqual(audit.keyboard.cycle.map(s => s.v), ["off", "A", "B", "C", "off"]);
  assert.equal(audit.keyboard.cycle[0].ws, false);
  assert.equal(audit.keyboard.cycle[4].ws, false);
  assert.notEqual(audit.keyboard.cycle[4].layout, "none");
  for (const ax of audit.axe) assert.deepEqual(ax.violations, [], ax.variant + " axe scope " + ax.scope);
  assert.equal(audit.interactions.length, 3);
  for (const it of audit.interactions) {
    assert.equal(it.search.active, "people-search", it.variant + " in-place search keeps focus");
    assert.equal(it.search.q, "Barlow");
    assert.equal(it.search.count, 3, it.variant + " Barlow results");
    assert.equal(it.search.names.every(n => /Barlow/i.test(n)), true);
    assert.equal(it.searchRestored, true);
    assert.equal(it.partyFilter.count, 37);
    assert.deepEqual(it.partyFilter.parties, ["D"]);
    assert.equal(it.clearFilters.ppf, "all");
    assert.equal(it.tabSwitch.chamber, "SS");
    assert.equal(it.tabSwitch.ws, true);
    assert.equal(it.former.overlayPresent, false);
    assert.equal(it.former.painted, it.former.uniqueImages);
    assert.equal(it.formerReturn.ws, true);
    assert.deepEqual(it.pageErrors, []);
    if (it.variant === "A" || it.variant === "C") {
      assert.equal(it.dossierOpen.inline, true);
      assert.equal(it.dossierOpen.visible, true);
      assert.equal(it.dossierOpen.role, "region");
      assert.match(it.dossierOpen.aria, /^Pinned dossier: /);
      assert.equal(it.dossierOpen.external, 0);
      assert.equal(it.dossierOpen.shellInert, false, "inline dossier must release baseline inert shell");
      assert.equal(it.dossierOpen.xInert, false);
      assert.equal(it.dossierClosed.drawer, false);
      assert.equal(it.dossierClosed.empty, true);
      assert.ok(it.dossierClosed.quick >= 1);
    } else {
      assert.equal(it.cluster.pressed, 1);
      assert.ok(it.cluster.rows > 0);
      assert.equal(it.dossierOpen.modal, true);
      assert.equal(it.dossierOpen.mode, "modal");
      assert.equal(it.dossierOpen.visible, true);
      assert.equal(it.dossierOpen.scrim, true);
      assert.equal(it.dossierClosed.modal, false);
    }
  }
  assert.equal(audit.savePreservation.length, 1);
  assert.equal(audit.savePreservation[0].sameG, true, "G must be byte-identical after overlay use");
  assert.equal(audit.savePreservation[0].samePf, true, "G.pf must be byte-identical");
  assert.equal(audit.savePreservation[0].noStorage, true, "overlay must not write localStorage");
});

test("CH53 default-off pixels equal base V8.4 and four-size captures are complete and clean", () => {
  assert.equal(audit.pixelEquality.length, 2);
  for (const pe of audit.pixelEquality) {
    assert.equal(pe.equal, true, pe.state + " default-off pixels equal");
    assert.equal(pe.differingPixels, 0);
    assert.equal(pe.baseSha, pe.candidateSha);
    assert.equal(pe.candidate.ws, false);
    assert.equal(pe.candidate.dt, null);
  }
  assert.equal(captures.pass, true);
  assert.equal(captures.failures, 0);
  assert.equal(captures.captures.length, 32);
  const combos = new Set(captures.captures.map(c => `${c.state}/${c.mode}/${c.size}`));
  assert.equal(combos.size, 32, "every sparse/rich x baseline/A/B/C x 4 sizes combination exists");
  for (const c of captures.captures) {
    assert.ok(exists(c.file), "screenshot exists: " + c.file);
    assert.equal(sha(c.file), c.sha256, "screenshot hash matches manifest: " + c.file);
    assert.ok(c.bytes > 50000, "screenshot is a real image: " + c.file);
    assert.equal(c.pageErrors.length, 0, c.file + " page errors");
    assert.equal(c.docOverflow, 0);
    assert.equal(c.mainOverflow, 0);
    assert.deepEqual(c.clipped, []);
    if (c.mode === "baseline") assert.equal(c.overlay, false);
    else {
      assert.equal(c.overlay, true);
      assert.equal(c.rosterPainted, c.uniquePainted);
      assert.equal(c.prepass.paintedOwners, c.rosterPainted);
      assert.equal(c.rosterInitials, c.prepass.fallback);
      if (c.mode === "A" || c.mode === "C") {
        assert.equal(c.inlineDrawer, true);
        assert.equal(c.drawerPerson, c.selected.id);
      }
    }
  }
  for (const e of captures.extras) {
    assert.ok(exists(e.file));
    assert.equal(sha(e.file), e.sha256);
    assert.equal(e.docOverflow, 0);
    assert.equal(e.mainOverflow, 0);
    if (e.kind === "former") {
      assert.equal(e.formerPainted, e.formerUnique);
      if (e.mode === "baseline") assert.equal(e.formerInitials, 0);
      else {
        assert.equal(e.overlay, false);
        assert.ok(e.formerInitials > 0, "rich Former fallback rendered");
      }
    }
    if (e.kind === "modal") assert.equal(e.modal, true);
  }
  for (const f of ["docs/ch53/contact-sparse.jpg", "docs/ch53/contact-rich.jpg", "docs/ch53/contact-1440.jpg", "docs/ch53/contact-extras.jpg", "docs/ch53/README.md", "docs/research/ch53-people-layouts.md"]) assert.ok(exists(f), "evidence doc exists: " + f);
  const readme = read("docs/ch53/README.md");
  for (const phrase of ["Allocator prepass vs rendered fallback", "Catalog expansion plan", "Default-off equality", "Limitations"]) assert.ok(readme.includes(phrase), "README covers " + phrase);
});
