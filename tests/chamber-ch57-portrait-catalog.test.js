// CH57 portrait catalog pilot + People polish regression receipt.
// Pins the default-off overlay contract, append-only catalog v2, accepted artwork manifest, near-duplicate
// research check, 12-seed stable-plan/catalog save receipts, 4-size captures and production preservation.
// Browser evidence is regenerated with tools/qa/ch57/audit.cjs and capture.cjs.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { hashBaseIndex, canonicalText, sha256 } = require("../tools/qa/ch57/catalog-hash.cjs");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const exists = p => fs.existsSync(path.join(root, p));
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(path.isAbsolute(p) ? p : path.join(root, p))).digest("hex");
const overlayJs = read("tools/qa/ch57/chamber-ch57-people.js");
const overlayCss = read("tools/qa/ch57/chamber-ch57-people.css");
const install = read("tools/qa/ch57/install.cjs");
const catalog = JSON.parse(read("tools/qa/ch57/catalog-v2.json"));
const manifest = JSON.parse(read("docs/ch57/portrait-manifest.json"));
const near = JSON.parse(read("docs/ch57/near-report.json"));
const audit = JSON.parse(read("docs/ch57/audit.json"));
const captures = JSON.parse(read("docs/ch57/captures.json"));
const baseIndex = read("assets/portraits/index.js");
const baseIds = [...baseIndex.matchAll(/"i":"([^"]+)"/g)].map(m => m[1]);
const newIds = ["cast301", "cast302", "cast303", "cast304", "cast305", "cast306", "cast307", "cast308", "cast309", "cast310", "cast311", "cast312"];
const stages = "abcde";

function webpSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString("ascii", 0, 4), "RIFF", file + " RIFF");
  assert.equal(b.toString("ascii", 8, 12), "WEBP", file + " WEBP");
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return null;
}

test("CH57 is a default-off candidate: production source, index, assets and saves are unchanged", () => {
  assert.ok(!read("index.html").includes("ch57"), "production index must not load CH57");
  assert.ok(!exists("src/chamber-ch57-people.js"), "production src must not contain overlay JS");
  assert.ok(!exists("src/chamber-ch57-people.css"), "production src must not contain overlay CSS");
  assert.ok(!exists("src/chamber-ch57-catalog.js"), "production src must not contain catalog v2");
  for (const id of newIds) for (const st of stages) assert.ok(!exists(`assets/portraits/${id}${st}.webp`), `production asset must not contain ${id}${st}`);
  assert.equal(baseIds.length, 100, "base catalog stays 100 identities");
  assert.equal(catalog.baseCount, 100);
  // Checkout-independent base index identity: LF-canonical SHA-256 + committed git blob + retained legacy CRLF pin.
  const baseBuf = fs.readFileSync(path.join(root, "assets/portraits/index.js"));
  const bh = hashBaseIndex(baseBuf);
  assert.equal(catalog.baseIndexHashMode, "canonical-lf");
  assert.equal(catalog.baseIndexSha256, "c723279d0314da7d3743e4a611382a5bc788c2844d160b34a317020074d33d72", "canonical LF SHA-256 equals the committed base blob bytes");
  assert.equal(bh.sha256, catalog.baseIndexSha256, "working-tree CRLF or LF both canonicalize to the pinned SHA-256");
  assert.equal(catalog.baseIndexGitBlob, "b5e5644bc160a566507ff4a023098c6ec392d836", "committed base git blob is pinned");
  assert.equal(bh.gitBlob, catalog.baseIndexGitBlob);
  assert.equal(catalog.baseIndexSha256LegacyCrlf, "845beb2399ca42eee0d10f0328d21b75a615e47661ce73e1c447e2e4c81a597a", "historical Windows CRLF working-tree pin is retained");
  assert.equal(sha256(Buffer.from(canonicalText(baseBuf).toString("utf8").replace(/\n/g, "\r\n"), "utf8")), catalog.baseIndexSha256LegacyCrlf, "the legacy pin is exactly the CRLF variant of the same bytes");
  assert.equal(hashBaseIndex(Buffer.from("a\r\nb\r\n", "utf8")).sha256, hashBaseIndex(Buffer.from("a\nb\n", "utf8")).sha256, "LF and CRLF checkouts hash identically");
  assert.equal(hashBaseIndex(Buffer.from("a\r\nb\r\n", "utf8")).gitBlob, hashBaseIndex(Buffer.from("a\nb\n", "utf8")).gitBlob, "LF and CRLF checkouts give the same git blob id");
  const tampered = Buffer.from(baseBuf.toString("utf8").replace('"unique05"', '"unique99"'), "utf8");
  assert.notEqual(hashBaseIndex(tampered).sha256, catalog.baseIndexSha256, "tampered base index changes the canonical SHA-256");
  assert.notEqual(hashBaseIndex(tampered).gitBlob, catalog.baseIndexGitBlob, "tampered base index changes the git blob id");
  assert.match(install, /html\.replace\("<\/head>"/, "installer appends overlay CSS last");
  assert.match(install, /html\.replace\('<script src="src\/main\.js"><\/script>'/, "installer appends overlay/catalog JS before main.js");
  assert.match(install, /productionFilesChanged: false/);
  assert.match(install, /Refusing to overwrite an existing candidate portrait file/);
  const jsCode = overlayJs.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  assert.ok(!/fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|Math\.random|\brnd\s*\(/.test(jsCode), "overlay must not use network, storage, Math.random or rnd");
  const gWrites = [...jsCode.matchAll(/(^|[^\w.])G(?:\.[A-Za-z0-9_]+)*\s*(?:=(?!=)|\+\+|--)/g)].map(m => m[0].trim());
  assert.ok(gWrites.length > 0 && gWrites.every(x => x === "G.catV ="), "only the opt-in newGame wrapper may set G.catV: " + JSON.stringify(gWrites));
  const stripped = overlayCss.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/url\s*\(|@import/.test(stripped), "overlay CSS must not add external assets");
  const selectors = [...stripped.matchAll(/([^{}]+)\{/g)].map(m => m[1].trim()).filter(s => !s.startsWith("@media"));
  assert.ok(selectors.length > 30, "overlay CSS rules present");
  for (const sel of selectors) for (const part of sel.split(",")) assert.ok(part.trim().startsWith("html[data-ch57"), "every CH57 rule is scoped: " + part.trim().slice(0, 60));
});

test("CH57 catalog v2 is append-only, complete and matches the accepted artwork manifest", () => {
  assert.equal(catalog.schema, "republic-portrait-catalog/2");
  assert.equal(catalog.version, 2);
  assert.equal(catalog.baseVersion, 1);
  assert.deepEqual(catalog.added.map(e => e.i), newIds);
  assert.equal(new Set(catalog.added.map(e => e.i)).size, 12);
  for (const e of catalog.added) {
    assert.ok(!baseIds.includes(e.i), "new id must not collide with base: " + e.i);
    assert.deepEqual(e.b, [0, 1, 2, 3, 4]);
    assert.equal(e.n, 5);
    assert.ok(Array.isArray(e.sk) && e.sk.length > 0 && e.sk.every(x => x >= 0 && x <= 7));
    assert.ok([0, 1, 2].includes(e.g));
    assert.ok([0, 1, 2, 3, 4].includes(e.hc));
    assert.ok([0, 1].includes(e.fh) && [0, 1].includes(e.gl));
  }
  assert.equal(Object.keys(catalog.assets).length, 60);
  let bytes = 0;
  for (const id of newIds) for (const st of stages) {
    const name = id + st + ".webp";
    const p = path.join(root, "tools/qa/ch57/portraits", name);
    assert.ok(fs.existsSync(p), "missing accepted stage " + name);
    assert.equal(sha(p), catalog.assets[name].sha256, "catalog hash mismatch " + name);
    assert.equal(fs.statSync(p).size, catalog.assets[name].bytes);
    bytes += fs.statSync(p).size;
    assert.deepEqual(webpSize(p), [640, 800], "stage must be 640x800: " + name);
  }
  assert.equal(bytes, 1500646, "framed WebP total bytes");
  assert.equal(manifest.schema, "republic-ch57-pilot/1");
  assert.equal(manifest.framing_mode, "conservative-no-crop-resize");
  assert.match(manifest.framing_note, /OpenCV 5\.1 removed CascadeClassifier/);
  assert.equal(manifest.identities.length, 12);
  assert.equal(manifest.images.length, 60);
  assert.equal(manifest.flagged, 0);
  assert.equal(manifest.review.status, "author-reviewed-accepted");
  assert.equal(manifest.review.accepted, 12);
  assert.equal(manifest.review.rejected, 0);
  assert.ok(manifest.review.uncertainties.length >= 5);
  assert.equal(manifest.storage.raw_bytes, 53886794);
  assert.equal(manifest.storage.framed_bytes, 1500646);
  for (const id of newIds) {
    const e = catalog.added.find(x => x.i === id);
    assert.deepEqual(manifest.meta_tags[id], { g: e.g, sk: e.sk, hc: e.hc, fh: e.fh, gl: e.gl }, "manifest tags match catalog for " + id);
    for (const st of stages) {
      const rec = manifest.images.find(x => x.id === id && x.target_age === [28, 42, 57, 72, 85][stages.indexOf(st)]);
      assert.ok(rec, `manifest image ${id} ${st}`);
      assert.equal(rec.status, "author-reviewed-accepted");
      assert.equal(rec.framing, "conservative-no-crop-resize");
      assert.deepEqual(rec.flags, []);
    }
  }
  assert.equal(manifest.meta_tags.cast302.fh, 1, "cast302 rendered facial hair is tagged");
  assert.equal(manifest.meta_tags.cast309.hc, 1, "cast309 rendered brown hair is tagged");
  assert.equal(manifest.meta_tags.cast312.hc, 1, "cast312 rendered brown hair is tagged");
  assert.equal(catalog.provenance.framingMode, "conservative-no-crop-resize");
  assert.equal(catalog.provenance.factorySha256, manifest.factory_script_sha256);
  assert.match(catalog.provenance.pipeline, /existing local V6 factory/);
});

test("CH57 near-duplicate research check finds no exact duplicates and no new identity in the original top 60", () => {
  assert.equal(near.schema, "republic-ch57-near-report/1");
  assert.deepEqual(near.catalog, { total: 112, original: 100, added: 12 });
  assert.deepEqual(near.exactDuplicateFileHashes, []);
  assert.deepEqual(near.top60, { minMae: 17.68, maxMae: 24.16, newInvolved: 0 });
  assert.equal(Object.keys(near.newIdentities).length, 12);
  for (const id of newIds) {
    const r = near.newIdentities[id];
    assert.ok(r.minOriginalMae >= 24.16, `${id} nearest original ${r.minOriginalMae} must be above the original top-60 cutoff`);
    assert.ok(r.nearestOriginal.length === 3 && r.nearestOriginal[0].mae === r.minOriginalMae);
  }
  assert.equal(Math.min(...newIds.map(id => near.newIdentities[id].minOriginalMae)), 24.8);
  assert.equal(near.newIdentities.cast307.nearestOriginal[0].id, "cast135");
  assert.equal(near.thresholds["8"], 0);
  assert.equal(near.thresholds["10"], 0);
  assert.equal(near.thresholds["12"], 0);
  assert.ok(near.method.includes("not identity verification"));
});

test("CH57 12-seed panel: full unfiltered rosters, stable plan, dossier fallback and catalog v1/v2 receipts", () => {
  assert.equal(audit.schema, "republic-ch57-people-catalog-audit/2");
  assert.equal(audit.pass, true, "audit must pass");
  assert.equal(audit.failures, 0);
  assert.deepEqual(audit.errors, []);
  assert.deepEqual(audit.baselineSummary, { visiblePeople: 216, exactImageRepeatAssignments: 28, identityRepeatAssignments: 49 });
  for (const v of ["A", "B", "C"]) {
    const s = audit.overlaySummary[v];
    assert.equal(s.domRenderedPeople, 674, v + " CH53 baseline panel people");
    assert.equal(s.paintedFaces, 347, v + " painted");
    assert.equal(s.initialsFallback, 327, v + " initials");
    assert.equal(s.prepassFallback, 327, v + " prepass fallback");
    assert.equal(s.uniquePaintedIdentities, 347);
    assert.equal(s.exactImageRepeatAssignments, 0);
    assert.equal(s.exactIdentityRepeatAssignments, 0);
    assert.equal(s.crossPersonIdentityCollisionCases, 0);
    assert.equal(s.prepassRenderedParity, true);
  }
  assert.equal(audit.layoutDistinct, true);
  const c = audit.ch57;
  assert.equal(c.failures, 0);
  assert.equal(c.panel.length, 12);
  assert.equal(c.seeds.length, 12);
  assert.deepEqual(c.seeds.map(s => `${s.state}${s.seed}${s.party}`), ["OH42D", "OH417D", "PA42D", "TX42D", "CA42D", "NE42D", "FL77D", "NY131R", "WA223D", "GA307R", "MI401D", "AZ503R"]);
  for (const s of c.seeds) {
    assert.equal(s.chamberCount, s.paintedOwners + s.fallback, `${s.state}${s.seed}: painted + fallback = full roster`);
    assert.equal(s.invariant, true, `${s.state}${s.seed}: plan invariant`);
    assert.equal(s.renderedA.painted, s.paintedOwners);
    assert.equal(s.renderedA.initials, s.fallback);
    assert.equal(s.renderedA.uniqueIdns, s.paintedOwners, `${s.state}${s.seed}: unique painted identities`);
    assert.equal(s.catalog.version, 2);
    assert.equal(s.catalog.poolSize, 112);
    assert.deepEqual(s.errors, []);
  }
  assert.deepEqual(c.coverage, {
    seeds: 12, people: 1386, paintedOwners: 762, initialsFallback: 624,
    newIdentitySeedUses: { cast301: 10, cast302: 3, cast303: 8, cast304: 0, cast305: 0, cast306: 9, cast307: 6, cast308: 7, cast309: 4, cast310: 1, cast311: 7, cast312: 0 },
    newIdsSeen: ["cast301", "cast302", "cast303", "cast306", "cast307", "cast308", "cast309", "cast310", "cast311"],
    distinctNewIdsUsed: 9
  });
  assert.equal(c.stable.pass, true);
  assert.equal(c.stable.cases.length, 12);
  assert.ok(c.stable.cases.every(x => x.invariant === true));
  assert.equal(c.dossier.length, 48);
  assert.equal(c.dossier.filter(d => d.target === "fallback").length, 24);
  assert.equal(c.dossier.filter(d => d.target === "owner").length, 24);
  for (const d of c.dossier) {
    assert.equal(d.ok, true, `${d.state}${d.seed} ${d.variant} ${d.target}`);
    if (d.target === "fallback") {
      assert.equal(d.face, "initials"); assert.equal(d.hasInitials, true); assert.equal(d.imgDisplay, "none");
      assert.equal(d.snapFace, "initials"); assert.equal(d.owner, String(d.expectedOwner)); assert.equal(d.samePlan, true);
    } else {
      assert.notEqual(d.face, "initials"); assert.equal(d.hasInitials, false); assert.equal(d.snapFace, "painted"); assert.equal(d.samePlan, true);
    }
  }
  assert.equal(c.catalog.addedIds.length, 12);
  const [v1, v2] = c.catalog.checks;
  assert.equal(v1.check, "legacy v1 frozen when loaded in opt-in page");
  assert.deepEqual(v1.pre, { version: 2, pool: 112 });
  assert.equal(v1.samePicksAndPlan, true);
  assert.equal(v1.frozenPool, true);
  assert.equal(v1.sampleCount, 25);
  assert.deepEqual(v1.errors, []);
  assert.equal(v2.check, "v2 opt-in save loads without query, keeps picks/plan, 8-quarter age ticks");
  assert.equal(v2.beforeTicks.catV, 2);
  assert.equal(v2.beforeTicks.meAge, 36);
  assert.equal(v2.beforeTicks.meFile, "unique05b");
  assert.equal(v2.afterTicks.q, 8);
  assert.equal(v2.afterTicks.meAge, 38);
  assert.equal(v2.afterTicks.meFile, "unique05b");
  assert.equal(v2.afterTicks.pfEntries, 27);
  assert.equal(v2.afterTicks.recordedKept, true);
  assert.deepEqual(v2.loadPagePre, { version: 1, pool: 100 });
  assert.equal(v2.samePicksPlanPid, true);
  assert.equal(v2.activePool, true);
  assert.deepEqual(v2.errors, []);
});

test("CH57 interaction, keyboard, axe, default-off equality and save preservation receipts pass", () => {
  assert.deepEqual(audit.keyboard.cycle.map(s => s.v), ["off", "A", "B", "C", "off"]);
  assert.equal(audit.keyboard.cycle[0].ws, false);
  assert.equal(audit.keyboard.cycle[4].ws, false);
  assert.notEqual(audit.keyboard.cycle[4].layout, "none");
  assert.equal(audit.axe.length, 4);
  for (const ax of audit.axe) assert.deepEqual(ax.violations, [], ax.variant + " axe " + ax.scope);
  assert.equal(audit.interactions.length, 3);
  for (const it of audit.interactions) {
    assert.equal(it.search.active, "people-search");
    assert.equal(it.search.q, "Barlow");
    assert.equal(it.search.count, 3);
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
      assert.equal(it.dossierOpen.shellInert, false);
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
  assert.equal(audit.pixelEquality.length, 2);
  for (const pe of audit.pixelEquality) {
    assert.equal(pe.equal, true, pe.state + " default-off pixels equal");
    assert.equal(pe.differingPixels, 0);
    assert.equal(pe.baseSha, pe.candidateSha);
    assert.equal(pe.candidate.ws, false);
    assert.equal(pe.candidate.dt, null);
  }
  assert.equal(audit.savePreservation.length, 1);
  const sp = audit.savePreservation[0];
  assert.equal(sp.sameG, true);
  assert.equal(sp.samePf, true);
  assert.equal(sp.noStorage, true);
  assert.equal(audit.formerRich.painted, audit.formerRich.uniqueImages);
  assert.equal(audit.formerRich.initials, 8);
  assert.equal(audit.formerRich.overlayPresent, false);
});

test("CH57 four-size captures, extras and contact sheets are complete and clean", () => {
  assert.equal(captures.pass, true);
  assert.equal(captures.failures, 0);
  assert.equal(captures.captures.length, 32);
  assert.equal(captures.extras.length, 9);
  const combos = new Set(captures.captures.map(c => `${c.state}/${c.mode}/${c.size}`));
  assert.equal(combos.size, 32);
  for (const c of captures.captures) {
    assert.ok(exists(c.file), "screenshot exists: " + c.file);
    assert.equal(sha(c.file), c.sha256, "screenshot hash matches manifest: " + c.file);
    assert.ok(c.bytes > 50000, "screenshot is a real image: " + c.file);
    assert.deepEqual(c.pageErrors, []);
    assert.equal(c.docOverflow, 0);
    assert.equal(c.mainOverflow, 0);
    assert.deepEqual(c.clipped, []);
    if (c.mode === "baseline") assert.equal(c.overlay, false);
    else {
      assert.equal(c.overlay, true);
      assert.equal(c.rosterPainted, c.uniquePainted);
      const expPaint = c.mode === "B" ? c.prepass.paintedInView : c.prepass.paintedOwners;
      assert.equal(c.rosterPainted, expPaint);
      const expInit = c.mode === "B" ? c.prepass.fallbackInView : c.prepass.fallback;
      assert.equal(c.rosterInitials, expInit);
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
      else { assert.equal(e.overlay, false); assert.equal(e.formerInitials, 8); assert.equal(e.formerPainted, 43); }
    }
    if (e.kind === "modal") assert.equal(e.modal, true);
  }
  for (const f of [
    "docs/ch57/contact-sparse.jpg", "docs/ch57/contact-rich.jpg", "docs/ch57/contact-1440.jpg", "docs/ch57/contact-extras.jpg",
    "docs/ch57/catalog-original-1.jpg", "docs/ch57/catalog-original-4.jpg", "docs/ch57/catalog-new-1.jpg", "docs/ch57/catalog-new-4.jpg",
    "docs/ch57/catalog-new-anchors.jpg", "docs/ch57/catalog-all-1.jpg", "docs/ch57/catalog-all-5.jpg", "docs/ch57/near-pairs.jpg",
    "docs/ch57/sheets/pilot-01.jpg", "docs/ch57/sheets/pilot-04.jpg", "docs/ch57/README.md", "docs/research/ch57-portrait-catalog.md"
  ]) assert.ok(exists(f), "evidence doc exists: " + f);
  const readme = read("docs/ch57/README.md");
  for (const phrase of ["Catalog selection", "Stable People plan", "Near-duplicate research check", "Framing limitation", "Limitations"]) assert.ok(readme.includes(phrase), "README covers " + phrase);
  assert.ok(read("DEVELOPMENT.md").includes("CH57"), "DEVELOPMENT.md records CH57");
  assert.ok(read("docs/COMPLETION.md").includes("CH57"), "COMPLETION.md records CH57");
});

test("CH57-R1 publishes hash, holdout, before/after, age-sheet and coverage receipts", () => {
  const r1 = JSON.parse(read("docs/ch57-r1/holdout.json"));
  assert.equal(r1.schema, "republic-ch57-r1-holdout/1");
  assert.equal(r1.baseCommit, "19db7c22c7e88b038b233197378abb31356a45cb");
  assert.equal(r1.fullTest.node22_23_5.base.fail, 1);
  assert.equal(r1.fullTest.node22_23_5.candidate.fail, 1);
  assert.match(r1.fullTest.node22_23_5.candidate.error, /1 of 5 hold one/);
  assert.deepEqual(r1.fullTest.node26_14_0.base, { pass: 4, fail: 0, exit: 0 });
  assert.deepEqual(r1.fullTest.node26_14_0.candidate, { pass: 4, fail: 0, exit: 0 });
  assert.equal(r1.probe.node22_23_5.identicalRuns, true);
  assert.equal(r1.probe.node26_14_0.identicalRuns, true);
  assert.equal(r1.probe.node22_23_5.base.holding, 1);
  assert.equal(r1.probe.node22_23_5.candidate.holding, 1);
  assert.equal(r1.probe.node26_14_0.base.holding, 4);
  assert.equal(r1.probe.node26_14_0.candidate.holding, 4);
  assert.equal(r1.probe.node22_23_5.base.pass, false);
  assert.equal(r1.probe.node26_14_0.candidate.pass, true);
  assert.deepEqual(r1.probe.node22_23_5.base.runs.map(r => r.job.strategy), ["cautious", "chaos", "idle", "statesman", "grassroots"]);
  for (const key of ["base", "candidate"]) {
    assert.equal(r1.probe.node22_23_5[key].runs.length, 5);
    assert.equal(r1.probe.node26_14_0[key].runs.length, 5);
  }
  for (const f of [
    "docs/ch57-r1/README.md", "docs/ch57-r1/coverage.json", "docs/ch57-r1/before-after-sparse-1440.jpg", "docs/ch57-r1/before-after-rich-1440.jpg",
    "docs/ch57-r1/before/sparse-A-1440x900.jpg", "docs/ch57-r1/after/sparse-A-1440x900.jpg", "docs/ch57-r1/before/rich-C-1440x900.jpg", "docs/ch57-r1/after/rich-C-1440x900.jpg",
    "docs/ch57-r1/age-sheets/pilot-01.jpg", "docs/ch57-r1/age-sheets/pilot-04.jpg"
  ]) assert.ok(exists(f), "R1 evidence exists: " + f);
  for (const v of ["A", "B", "C"]) for (const state of ["sparse", "rich"]) {
    const id = `${state}-${v}-1440x900.jpg`;
    assert.ok(exists("docs/ch57-r1/before/" + id) && exists("docs/ch57-r1/after/" + id), "before/after pair " + id);
    assert.notEqual(sha("docs/ch57-r1/before/" + id), sha("docs/ch57-r1/after/" + id), "after capture changed " + id);
  }
  const cov = JSON.parse(read("docs/ch57-r1/coverage.json"));
  assert.equal(cov.schema, "republic-ch57-r1-portrait-coverage/1");
  assert.deepEqual(cov.coverage, audit.ch57.coverage);
  assert.equal(cov.seeds.length, 12);
  assert.equal(cov.totals.newIdentities, 12);
  assert.equal(cov.totals.stageFiles, 60);
  assert.deepEqual(cov.ageSheets, ["docs/ch57-r1/age-sheets/pilot-01.jpg", "docs/ch57-r1/age-sheets/pilot-02.jpg", "docs/ch57-r1/age-sheets/pilot-03.jpg", "docs/ch57-r1/age-sheets/pilot-04.jpg"]);
  assert.equal(cov.catalog.baseIndexSha256, catalog.baseIndexSha256);
  assert.equal(cov.catalog.baseIndexGitBlob, catalog.baseIndexGitBlob);
  const r1readme = read("docs/ch57-r1/README.md");
  for (const phrase of ["Hosted hash failure", "Inherited career holdout failure", "Same-size before/after", "canonical-lf", "No new portraits were generated"]) assert.ok(r1readme.includes(phrase), "R1 README covers " + phrase);
  assert.equal(overlayJs.includes("Select a colleague to pin their dossier here."), true, "empty-dossier copy is shortened");
  assert.equal(overlayJs.includes("Select a colleague to pin their political dossier here. It is the same record"), false);
  assert.equal(overlayJs.includes("The same reservation holds in every layout, filter, sort and selection; saved faces are unchanged."), false, "long plan note is not shown inline");
  assert.equal(overlayJs.includes("Each painted portrait is reserved for one colleague per chamber"), true, "full plan explanation is kept as tooltip");
  assert.match(overlayCss, /html\[data-ch57="C"\] \.view\[data-screen="People"\] > header\.scene \{ height: 72px/);
  assert.match(overlayCss, /html\[data-ch57="B"\] \.view\[data-screen="People"\] > header\.scene \{ height: 96px/);
});
