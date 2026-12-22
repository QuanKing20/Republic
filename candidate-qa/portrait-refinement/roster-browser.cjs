"use strict";
// Focused NPC presentation probe. It never edits runtime files or reassigns a portrait.
// One deterministic baseline world supplies naturally assigned NPC identities.
// Only bornAt() may adjust a selected NPC's age inside a disposable saved fixture.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { preparePlan, screenshot, settle } = require("./browser.cjs");
const { verifyCandidate } = require("./verify-candidate.cjs");
const hash = value => crypto.createHash("sha256").update(value).digest("hex");
const fileHash = file => hash(fs.readFileSync(file));
const VIEWS = [{ width: 1280, height: 900, scale: 100, textScale: 100 }, { width: 1440, height: 1000, scale: 125, textScale: 120 }];

// Executed inside the game page; these are existing production read paths.
function readWorldState(ids) {
  return {
    rng: R, quarter: G.n.q,
    portraitMaps: JSON.stringify({ pf: G.pf, pf75: G.pf75 }),
    assignments: JSON.stringify(pid75Roster().map(([,id,m]) => [id, pfPick(m)?.i || null])),
    subjects: ids.map(id => { const m = who(id); return { id, name: m.nm, player: !!m.P, chamber: chOf(m), age: ageOf(m), birthYear: m.birthYear, family: pfPick(m)?.i, portrait: pfFile(m) }; })
  };
}
function stateEvidence(state) {
  return { rng: state.rng, quarter: state.quarter, portraitMapsSha256: hash(state.portraitMaps), assignmentsSha256: hash(state.assignments), assignmentCount: JSON.parse(state.assignments).length, subjects: state.subjects };
}
function compareWorld(actual, expected, label) {
  assert.equal(actual.rng, expected.rng, label + " changed RNG");
  assert.equal(actual.quarter, expected.quarter, label + " changed quarter");
  assert.equal(actual.portraitMaps, expected.portraitMaps, label + " changed portrait maps");
  assert.equal(actual.assignments, expected.assignments, label + " changed effective NPC assignments");
  assert.deepEqual(actual.subjects, expected.subjects, label + " changed selected NPC identity/age");
  return { rng: true, quarter: true, portraitMaps: true, allEffectiveNpcAssignments: true, selectedNpcIdentityAndAge: true };
}

async function makeFixture(page, scenarios) {
  await page.evaluate(() => {
    startFresh(); ngPid("unique05"); NG.age = 38; NG.start = "office";
    NG.nm = "Roster Review"; NG.st = "OH"; NG.sd = "45123";
    newGame(cfgOf()); G.intro = 0; MN.on = 0; tab = "People"; render();
  });
  await settle(page);
  const naturalState = await page.evaluate(readWorldState, []);
  const result = await page.evaluate(scenarios => {
    const naturalSave = saveText();
    const roster = CHALL.flatMap(ch => members(ch).filter(m => !m.P).map(m => ({ ch, m })));
    const used = new Set();
    const subjects = scenarios.map(scenario => {
      const choices = roster.filter(({m}) => pfPick(m)?.i === scenario.id && !used.has(m.id));
      choices.sort((a,b) => Number(pfFile(b.m) === scenario.id + scenario.stage) - Number(pfFile(a.m) === scenario.id + scenario.stage) || Math.abs(ageOf(a.m) - scenario.displayAge) - Math.abs(ageOf(b.m) - scenario.displayAge) || a.m.id - b.m.id);
      if (!choices.length) throw Error("No naturally assigned sitting NPC for " + scenario.id);
      const {ch,m} = choices[0]; used.add(m.id);
      const originalAge = ageOf(m), originalBirthYear = m.birthYear, originalPortrait = pfFile(m);
      const naturalStage = originalPortrait === scenario.id + scenario.stage;
      if (!naturalStage) bornAt(m, scenario.displayAge);
      if (pfFile(m) !== scenario.id + scenario.stage) throw Error("Existing age function did not select requested stage: " + scenario.id);
      return { id: scenario.id, stage: scenario.stage, ageBand: scenario.ageBand, path: scenario.path, npcId: m.id, name: m.nm, chamber: ch, originalAge, originalBirthYear, originalPortrait, age: ageOf(m), birthYear: m.birthYear, fixtureKind: naturalStage ? "natural-identity-and-stage" : "natural-identity-with-explicit-age-only-fixture", operation: naturalStage ? "none" : "bornAt(existing NPC, " + scenario.displayAge + ")" };
    });
    render();
    return { naturalSave, fixtureSave: saveText(), subjects };
  }, scenarios.map(s => ({ id: s.id, stage: s.stage, ageBand: s.ageBand, path: s.path, displayAge: s.displayAge })));
  const expected = await page.evaluate(readWorldState, result.subjects.map(s => s.npcId));
  assert.equal(naturalState.rng, expected.rng, "Age-only fixture changed RNG");
  assert.equal(naturalState.portraitMaps, expected.portraitMaps, "Age-only fixture changed recorded portrait maps");
  assert.equal(naturalState.assignments, expected.assignments, "Age-only fixture changed effective NPC portrait assignment");
  return { ...result, naturalState, expected };
}

async function geometry(image, parentSelector) {
  return image.evaluate((image, parentSelector) => {
    const rect = image.getBoundingClientRect(), parent = image.closest(parentSelector).getBoundingClientRect(), style = getComputedStyle(image);
    return { src: image.getAttribute("src"), natural: [image.naturalWidth, image.naturalHeight], rendered: [rect.width, rect.height], objectFit: style.objectFit, objectPosition: style.objectPosition, contained: rect.left >= parent.left - 1 && rect.right <= parent.right + 1 && rect.top >= parent.top - 1 && rect.bottom <= parent.bottom + 1, insideViewport: rect.left >= -1 && rect.right <= innerWidth + 1 && rect.top >= -1 && rect.bottom <= innerHeight + 1, viewportOverflow: document.documentElement.scrollWidth - innerWidth };
  }, parentSelector);
}

async function run(candidate, baseline, out, repairsPath) {
  const plan = preparePlan(candidate, baseline, repairsPath);
  assert.equal(new Set(plan.scenarios.map(s => s.id)).size, plan.scenarios.length, "Focused roster fixture expects one changed stage per family");
  assert(!fs.existsSync(out), "Use a new roster-probe output directory; prior receipts are preserved");
  fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(path.join(out, "fixtures"));
  const receipt = {
    schema: "republic.portrait-npc-roster-probe/1", sourceCommit: plan.manifest.sourceCommit,
    originalInventorySha256: plan.repairs.originalInventorySha256, candidateInventorySha256: plan.repairs.candidateInventorySha256,
    repairsSha256: plan.repairsSha256, runnerSha256: fileHash(__filename), screenshotHelperSha256: fileHash(path.join(__dirname, "browser.cjs")),
    scope: "Actual normal-desktop CH80 unfiltered People roster and pinned NPC dossier at two scales; no gameplay expansion, portrait reassignment or runtime edits",
    fixturePolicy: "One deterministic baseline world; retain naturally allocated NPC identities. Existing bornAt() changes only selected ages when the required stage is absent. Import identical fixture save bytes into both isolated contexts. This does not claim natural allocation at the adjusted ages.",
    seed: "45123", views: VIEWS, screenshots: [], geometry: [], stateChecks: [], errors: [],
    artisticAcceptance: "unreviewed; machine capture and nonblank pixels cannot approve art"
  };
  const servers = [baseline, candidate].map((root,i) => require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 47984 + i }));
  let browser;
  try {
    await Promise.all(servers.map(server => server.listen()));
    const { chromium } = require("playwright");
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"] });
    receipt.browser = browser.version();
    const pages = [];
    for (let arm = 0; arm < 2; arm++) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
      const page = await context.newPage(); pages.push({ page, context });
      page.on("pageerror", error => receipt.errors.push({ arm: arm ? "after" : "before", type: "page", message: String(error) }));
      page.on("response", response => { if (response.status() >= 400) receipt.errors.push({ arm: arm ? "after" : "before", type: "http", status: response.status(), url: response.url() }); });
      await page.goto(servers[arm].url);
      await page.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || SB.ready && !SB.pending && !SB.busy));
      assert.equal(await page.evaluate(() => document.documentElement.dataset.ch80), "1", "Normal desktop People desk is not active");
    }
    const fixture = await makeFixture(pages[0].page, plan.scenarios), npcIds = fixture.subjects.map(s => s.npcId);
    fs.writeFileSync(path.join(out, "fixtures/natural-world.save.txt"), fixture.naturalSave, { flag: "wx" });
    fs.writeFileSync(path.join(out, "fixtures/roster-age-fixture.save.txt"), fixture.fixtureSave, { flag: "wx" });
    receipt.fixture = { naturalSave: "fixtures/natural-world.save.txt", naturalSaveSha256: hash(fixture.naturalSave), importedSave: "fixtures/roster-age-fixture.save.txt", importedSaveSha256: hash(fixture.fixtureSave), subjects: fixture.subjects, naturalState: stateEvidence(fixture.naturalState), expectedState: stateEvidence(fixture.expected), portraitAssignmentAndRngUnchangedByFixture: true };
    for (let arm = 0; arm < 2; arm++) {
      const {page} = pages[arm], label = arm ? "after" : "before", inventory = arm ? plan.candidateInventory : plan.baselineInventory;
      assert(await page.evaluate(raw => { const loaded = loadText(raw); G.intro = 0; MN.on = 0; tab = "People"; render(); return loaded; }, fixture.fixtureSave));
      receipt.stateChecks.push({ arm: label, step: "load exact baseline fixture", checks: compareWorld(await page.evaluate(readWorldState, npcIds), fixture.expected, label + " fixture import") });
      for (const view of VIEWS) {
        await page.setViewportSize({ width: view.width, height: view.height });
        await page.evaluate(({scale,textScale}) => { closeDw(); stSet("sc", scale, true); stSet("ts", textScale, true); }, view);
        for (const subject of fixture.subjects) {
          await page.evaluate(ch => { closeDw(); PCH = ch; PQ = ""; PPF = "all"; PRF = "all"; PSORT = "role"; tab = "People"; render(); }, subject.chamber);
          const row = page.locator('.r80-row[data-r80-row="' + subject.npcId + '"]'); await row.waitFor();
          await row.scrollIntoViewIfNeeded();
          const rowImage = row.locator(".r80-face img.pt.pf"); await rowImage.evaluate(image => image.decode()); await settle(page);
          assert.equal(await rowImage.getAttribute("src"), subject.path);
          const common = { id: subject.id, stage: subject.stage, npcId: subject.npcId, name: subject.name, age: subject.age, ageBand: subject.ageBand, chamber: subject.chamber, fixtureKind: subject.fixtureKind, arm: label, scale: view.scale, textScale: view.textScale };
          const stem = subject.id + "-" + label;
          const rowGeometry = await geometry(rowImage, ".r80-face");
          assert(rowGeometry.contained && rowGeometry.insideViewport && rowGeometry.rendered[0] >= 20 && rowGeometry.rendered[1] >= 25, "Roster portrait is clipped/too small: " + subject.id);
          receipt.geometry.push({ ...common, route: "People → unfiltered NPC roster", viewport: [view.width,view.height], sourceSha256: inventory[subject.path], ...rowGeometry });
          await screenshot(page, out, stem + "-roster-" + view.width + "-" + view.scale + ".png", { ...common, route: "People → unfiltered NPC roster" }, rowImage, inventory, receipt);
          await row.click();
          const profile = page.locator(".r80-doss .profile-identity"); await profile.waitFor();
          assert.equal(await page.evaluate(() => PRO), subject.npcId, "Roster click opened a different person");
          assert((await profile.locator("h2").textContent()).includes(subject.name));
          const dossierImage = profile.locator("img.pt.pf"); await dossierImage.scrollIntoViewIfNeeded(); await dossierImage.evaluate(image => image.decode()); await settle(page);
          assert.equal(await dossierImage.getAttribute("src"), subject.path);
          const dossierGeometry = await geometry(dossierImage, ".profile-portrait");
          assert(dossierGeometry.contained && dossierGeometry.insideViewport && dossierGeometry.rendered[0] >= 60 && dossierGeometry.rendered[1] >= 72, "NPC dossier portrait is clipped/too small: " + subject.id);
          receipt.geometry.push({ ...common, route: "People → clicked NPC pinned dossier", viewport: [view.width,view.height], sourceSha256: inventory[subject.path], ...dossierGeometry });
          await screenshot(page, out, stem + "-npc-dossier-" + view.width + "-" + view.scale + ".png", { ...common, route: "People → clicked NPC pinned dossier" }, dossierImage, inventory, receipt);
          receipt.stateChecks.push({ ...common, step: "after roster and NPC dossier", checks: compareWorld(await page.evaluate(readWorldState, npcIds), fixture.expected, subject.id + " " + label + " " + view.width) });
        }
      }
    }
    assert.deepEqual(receipt.errors, []);
    assert.equal(receipt.screenshots.length, plan.scenarios.length * VIEWS.length * 2 * 2);
    assert.equal(receipt.geometry.length, receipt.screenshots.length);
    assert.equal(fileHash(repairsPath), plan.repairsSha256, "Repair manifest changed during roster probe");
    const preservation = verifyCandidate({ sourceRoot: path.dirname(candidate), baselineRoot: baseline });
    fs.writeFileSync(path.join(out, "preservation-after-roster.json"), JSON.stringify(preservation, null, 2) + "\n", { flag: "wx" });
    receipt.preservationReceipt = { path: "preservation-after-roster.json", sha256: fileHash(path.join(out, "preservation-after-roster.json")) };
    receipt.summary = { candidateIdentities: fixture.subjects.length, naturalIdentityAndStage: fixture.subjects.filter(s => s.fixtureKind === "natural-identity-and-stage").length, naturalIdentityAgeOnlyFixtures: fixture.subjects.filter(s => s.fixtureKind !== "natural-identity-and-stage").length, portraitReassignments: 0, scales: VIEWS.length, rosterAndDossierCaptures: receipt.screenshots.length, geometryChecks: receipt.geometry.length, assignmentAndRngChecks: receipt.stateChecks.length, pageAndHttpErrors: receipt.errors.length, actualGameVisualAcceptance: "pending explicit image inspection" };
    for (const {context} of pages) await context.close();
  } catch (error) { receipt.failure = String(error.stack || error); throw error; }
  finally {
    if (browser) await browser.close();
    await Promise.all(servers.map(server => new Promise(resolve => server.server.close(resolve))));
    fs.writeFileSync(path.join(out, "roster-probe-receipt.json"), JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
  }
  console.log(JSON.stringify(receipt.summary));
  return receipt;
}

if (require.main === module) {
  if (!process.argv[2] || !process.argv[3] || !process.argv[4]) {
    console.error("Usage: node roster-browser.cjs <candidate-desktop> <frozen-desktop> <new-output-directory> [repairs.json]"); process.exitCode = 1;
  } else run(path.resolve(process.argv[2]), path.resolve(process.argv[3]), path.resolve(process.argv[4]), path.resolve(process.argv[5] || path.join(__dirname, "../../docs/portrait-refinement/repairs.json"))).catch(error => { console.error(error.stack || error); process.exitCode = 1; });
}
module.exports = { readWorldState, stateEvidence, compareWorld, makeFixture, geometry, run };
