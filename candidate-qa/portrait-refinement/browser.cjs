"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { sourceManifest } = require("./package.cjs");

const hash = value => crypto.createHash("sha256").update(value).digest("hex");
const fileHash = file => hash(fs.readFileSync(file));
const STATE_KEYS = ["pid", "map", "legacy", "rng", "age", "birthYear"];
const VIEWPORTS = [[1280,900,100,100],[1920,1080,100,100],[1440,1000,125,120]];
const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

function ageRange(label) {
  const match = /^(\d+)(?:[–-](\d+)|\+)$/.exec(label);
  assert(match, "Unrecognized age band: " + label);
  return { min: Number(match[1]), max: match[2] ? Number(match[2]) : Infinity };
}
function changedStageAge(stage) {
  const range = ageRange(stage.ageBand);
  return range.min + (Number.isFinite(range.max) ? Math.min(3, range.max - range.min) : 0);
}
function boundaryCases(family, changedStage) {
  const ranges = family.stages.map(stage => ({ ...ageRange(stage.ageBand), suffix: stage.suffix }));
  const changed = ranges[changedStage.bandIndex];
  const ages = new Set(ranges.map(range => range.min));
  if (changed.min > ranges[0].min) ages.add(changed.min - 1);
  if (Number.isFinite(changed.max)) ages.add(changed.max);
  return [...ages].sort((a,b) => a-b).map(age => {
    const range = ranges.find(range => age >= range.min && age <= range.max);
    assert(range, "Missing chronological age range: " + age);
    return { age, suffix: range.suffix };
  });
}
function compareState(actual, expected, label) {
  for (const state of [actual, expected]) {
    assert(state && typeof state.pid === "string" && typeof state.map === "string", label + " missing portrait state");
    assert(Number.isFinite(state.rng) && Number.isInteger(state.age) && Number.isInteger(state.birthYear), label + " missing RNG, age or birth year");
  }
  const checks = {};
  for (const key of STATE_KEYS) {
    assert(actual[key] === expected[key], label + " changed " + key);
    checks[key] = true;
  }
  return checks;
}
function stateEvidence(state) {
  return {
    pid: state.pid, portraitMapSha256: hash(state.map ?? "undefined"),
    legacyMapSha256: hash(state.legacy ?? "undefined"),
    rng: state.rng, age: state.age, birthYear: state.birthYear
  };
}
function verifyInventory(root, inventory) {
  for (const [relative, expected] of Object.entries(inventory)) {
    assert(relative && !relative.includes("\\") && relative.split("/").every(p => p && p !== "." && p !== ".."), "Unsafe inventory path");
    assert.equal(fileHash(path.join(root, relative)), expected, "Runtime source mismatch: " + relative);
  }
}
function preparePlan(candidate, baseline, repairsPath) {
  const repairsBytes = fs.readFileSync(repairsPath);
  const repairs = JSON.parse(repairsBytes);
  assert.equal(repairs.schema, "republic.portrait-refinement-candidates/1");
  assert(Array.isArray(repairs.changes) && repairs.changes.length, "No explicit candidate changes");
  const manifest = sourceManifest(baseline);
  assert.equal(repairs.baseCommit, manifest.sourceCommit, "Repair source pin differs");
  const inventoryPath = "tools/runtime-profile/inventory.json";
  const baselineInventory = readJson(path.join(baseline, inventoryPath));
  const candidateInventory = readJson(path.join(candidate, inventoryPath));
  assert.equal(fileHash(path.join(baseline, inventoryPath)), repairs.originalInventorySha256, "Baseline inventory differs");
  assert.equal(fileHash(path.join(candidate, inventoryPath)), repairs.candidateInventorySha256, "Candidate inventory differs");
  assert.deepEqual(Object.keys(candidateInventory).sort(), Object.keys(baselineInventory).sort(), "Runtime file set changed");
  verifyInventory(baseline, baselineInventory);
  verifyInventory(candidate, candidateInventory);
  const declared = new Set();
  const idCounts = {};
  for (const change of repairs.changes) idCounts[change.id] = (idCounts[change.id] || 0) + 1;
  const scenarios = repairs.changes.map(change => {
    assert.match(change.id, /^[a-zA-Z0-9_]+$/);
    const family = manifest.families.find(f => f.id === change.id);
    assert(family, "Uncatalogued candidate: " + change.id);
    const stage = family.stages.find(stage => stage.suffix === change.stage);
    assert(stage, "Uncatalogued candidate stage: " + change.id + change.stage);
    assert.equal(change.path, stage.file);
    assert.equal(change.ageBand, stage.ageBand, "Wrong candidate age band");
    assert.equal(change.originalSha256, stage.sha256, "Stale original image");
    assert.equal(baselineInventory[change.path], change.originalSha256);
    assert.equal(candidateInventory[change.path], change.candidateSha256);
    assert.notEqual(change.candidateSha256, change.originalSha256, "No byte change in candidate");
    assert(!declared.has(change.path), "Duplicate candidate path");
    declared.add(change.path);
    const displayAge = changedStageAge(stage);
    return {
      ...change, family, stageRecord: stage,
      key: idCounts[change.id] > 1 ? change.id + "-" + change.stage : change.id,
      displayAge, creatorAge: Math.min(displayAge, 70),
      name: change.id === "new09" ? "Morgan Ellis" : change.id === "new23" ? "Alexandra Reed" : "Portrait " + change.id,
      ageCases: boundaryCases(family, stage)
    };
  });
  const changed = Object.keys(baselineInventory).filter(file => baselineInventory[file] !== candidateInventory[file]).sort();
  assert.deepEqual(changed, [...declared].sort(), "Undeclared runtime inventory changes");
  return {
    repairs, repairsSha256: hash(repairsBytes), manifest, baselineInventory, candidateInventory, scenarios,
    preservation: {
      runtimeFileCount: Object.keys(baselineInventory).length,
      unchangedInventoryEntries: Object.keys(baselineInventory).length - changed.length,
      declaredChangedImagePaths: changed, sameRuntimeFileSet: true,
      everyBaselineAndCandidateInventoryFileHashVerified: true,
      allUnchangedRuntimeFilesByteIdentical: true
    }
  };
}

async function createFixture(page, scenario, age, name = scenario.name) {
  return page.evaluate(({ id, age, name }) => {
    startFresh(); ngPid(id);
    const startingAge = Math.min(age, 70);
    NG.age = startingAge; NG.start = age < 21 ? "citizen" : "office";
    NG.nm = name; NG.st = "OH"; NG.sd = "45123";
    newGame(cfgOf());
    G.n.q = (age - startingAge) * 4;
    // Match the production quarter path before comparing an artificially aged fixture.
    // The earlier omitted synchronization failure is retained as separate evidence.
    if (G.n.q) pid75Sync("quarter");
    G.intro = 0; MN.on = 0; tab = "Office"; render();
    const state = { pid: pfFile(G.me), map: JSON.stringify(G.pf75), legacy: JSON.stringify(G.pf), rng: R, age: plAge(), birthYear: G.me.birthYear };
    return { raw: saveText(), state };
  }, { id: scenario.id, age, name });
}
async function reloadFixture(page, raw) {
  return page.evaluate(raw => {
    const loaded = loadText(raw);
    G.intro = 0; MN.on = 0; tab = "Office"; render();
    return { loaded, state: { pid: pfFile(G.me), map: JSON.stringify(G.pf75), legacy: JSON.stringify(G.pf), rng: R, age: plAge(), birthYear: G.me.birthYear } };
  }, raw);
}
async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const animation of document.getAnimations()) {
      if (Number.isFinite(animation.effect?.getComputedTiming().endTime)) {
        try { animation.finish(); } catch (_) {}
      }
    }
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
function paintedStatsPass(stats) {
  return stats.inBounds && stats.samples >= 64 && stats.uniqueColors >= 16 && stats.luminanceStdDev > 2;
}
async function paintedPortraitPixels(page, png, bindings) {
  // Decode the captured PNG offscreen in Chromium. This reads evidence pixels;
  // it does not touch the app's image sources, styles, or visible DOM.
  return page.evaluate(async ({ png, bindings, viewport }) => {
    const image = new Image(); image.src = "data:image/png;base64," + png; await image.decode();
    const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight);
    const ctx = canvas.getContext("2d", { willReadFrequently: true }); ctx.drawImage(image, 0, 0);
    const sx = canvas.width / viewport.width, sy = canvas.height / viewport.height;
    return bindings.map(binding => {
      const r = binding.rect, inset = Math.max(3, Math.min(r.width, r.height) * .1);
      const x = Math.ceil((r.x + inset) * sx), y = Math.ceil((r.y + inset) * sy);
      const width = Math.floor((r.width - inset * 2) * sx), height = Math.floor((r.height - inset * 2) * sy);
      const inBounds = width > 0 && height > 0 && x >= 0 && y >= 0 && x + width <= canvas.width && y + height <= canvas.height;
      if (!inBounds) return { path: binding.path, inBounds: false, samples: 0, uniqueColors: 0, luminanceStdDev: 0 };
      const pixels = ctx.getImageData(x, y, width, height).data, colors = new Set(); let sum = 0, squares = 0, samples = 0;
      const stepX = Math.max(1, Math.floor(width / 64)), stepY = Math.max(1, Math.floor(height / 64));
      for (let py = 0; py < height; py += stepY) for (let px = 0; px < width; px += stepX) {
        const i = (py * width + px) * 4, red = pixels[i], green = pixels[i+1], blue = pixels[i+2];
        const luminance = .2126 * red + .7152 * green + .0722 * blue;
        colors.add((red << 16) | (green << 8) | blue); sum += luminance; squares += luminance * luminance; samples++;
      }
      return { path: binding.path, inBounds, insetRectangle: { x, y, width, height }, samples, uniqueColors: colors.size, luminanceStdDev: Math.sqrt(Math.max(0, squares / samples - (sum / samples) ** 2)) };
    });
  }, { png: png.toString("base64"), bindings, viewport: page.viewportSize() });
}
async function screenshot(page, out, name, context, locator, inventory, receipt) {
  await locator.evaluateAll(images => Promise.all(images.map(async image => { image.loading = "eager"; await image.decode(); })));
  await settle(page);
  const file = path.join(out, name);
  assert(!fs.existsSync(file), "Refusing to overwrite screenshot evidence");
  const deadline = Date.now() + 3000;
  for (let attempt = 1; attempt <= 8; attempt++) {
    const bindings = await locator.evaluateAll(images => images.map(image => {
      const rect = image.getBoundingClientRect(), style = getComputedStyle(image);
      let effectiveOpacity = 1; for (let element = image; element; element = element.parentElement) effectiveOpacity *= Number(getComputedStyle(element).opacity);
      return { path: image.getAttribute("src"), natural: [image.naturalWidth, image.naturalHeight], rendered: [rect.width, rect.height], rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, objectFit: style.objectFit, complete: image.complete, display: style.display, visibility: style.visibility, effectiveOpacity };
    }));
    assert(bindings.length, "Screenshot contains no expected portrait binding");
    for (const binding of bindings) {
      assert.match(inventory[binding.path] || "", /^[0-9a-f]{64}$/, "Unbound screenshot source: " + binding.path);
      binding.sourceSha256 = inventory[binding.path];
    }
    const bytes = await page.screenshot({ animations: "disabled" });
    const paintChecks = await paintedPortraitPixels(page, bytes, bindings);
    const visible = bindings.every(b => b.complete && b.natural.every(n => n > 0) && b.effectiveOpacity >= .95 && b.display !== "none" && b.visibility === "visible");
    if (visible && paintChecks.every(paintedStatsPass)) {
      fs.writeFileSync(file, bytes, { flag: "wx" }); assert.equal(fileHash(file), hash(bytes));
      receipt.screenshots.push({
        ...context, path: name, sha256: hash(bytes), bytes: bytes.length,
        viewport: page.viewportSize(), animations: "disabled", devicePixelRatio: await page.evaluate(() => devicePixelRatio),
        sourceImages: bindings, paintGate: "portrait-painted-pixels/1", paintAttempts: attempt, paintChecks,
        sourceBindingMethod: "Observed DOM source path bound to independently verified runtime inventory bytes",
        artisticStatus: "unreviewed; nonblank painted pixels are not artistic acceptance"
      });
      return;
    }
    const failedName = name.replace(/\.png$/, "-attempt-" + String(attempt).padStart(3, "0") + "-unpainted.png");
    fs.writeFileSync(path.join(out, failedName), bytes, { flag: "wx" });
    (receipt.unpaintedAttempts ||= []).push({ ...context, requestedPath: name, path: failedName, sha256: hash(bytes), attempt, visible, sourceImages: bindings, paintChecks });
    assert(Date.now() < deadline && attempt < 8, "Portrait pixels remained blank/hidden after bounded capture retries: " + name);
    // Only wait for normal compositor frames. Never alter CSS or image sources.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
}

async function run(candidate, baseline, out, repairsPath) {
  const plan = preparePlan(candidate, baseline, repairsPath);
  assert(!fs.existsSync(out), "Use a new evidence directory; existing receipts and screenshots must not be overwritten");
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.mkdirSync(out); fs.mkdirSync(path.join(out, "fixtures"));
  const expectedCases = plan.scenarios.reduce((n,s) => n + s.ageCases.length * 2, 0);
  const receipt = {
    schema: "republic.portrait-browser-receipt/2", sourceCommit: plan.manifest.sourceCommit,
    originalInventorySha256: plan.repairs.originalInventorySha256, candidateInventorySha256: plan.repairs.candidateInventorySha256,
    repairsSha256: plan.repairsSha256, runnerSha256: fileHash(__filename),
    scope: plan.scenarios.length + " explicitly declared portrait payloads; no full-art acceptance",
    runtimePreservation: plan.preservation, candidateBindings: plan.scenarios.map(s => ({
      id: s.id, stage: s.stage, ageBand: s.ageBand, path: s.path, originalSha256: s.originalSha256,
      candidateSha256: s.candidateSha256, chronology: s.family.order
    })),
    expected: { ageBoundaryAndReloadCases: expectedCases, dossierGeometryCases: plan.scenarios.length * VIEWPORTS.length * 2, originalSaveFixtures: plan.scenarios.length, screenshots: plan.scenarios.length * (VIEWPORTS.length * 2 + 1) * 2 },
    cases: [], geometry: [], errors: [], saveFixtures: [], screenshots: [], crossArmBoundaryChecks: [],
    artisticStatus: "unreviewed; independent native, game and family review required"
  };
  const historicalFailure = path.join(path.dirname(out), "browser-fixture-initial-failure.json");
  if (fs.existsSync(historicalFailure)) receipt.preservedHistoricalFixtureFailure = { path: historicalFailure, sha256: fileHash(historicalFailure) };
  const servers = [baseline, candidate].map((root, i) => require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 47980 + i }));
  let browser;
  try {
    await Promise.all(servers.map(server => server.listen()));
    const { chromium } = require("playwright");
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"] });
    receipt.browser = browser.version();
    const contexts = [];
    for (let arm = 0; arm < 2; arm++) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
      const page = await context.newPage(); contexts.push({ context, page });
      page.on("pageerror", error => receipt.errors.push({ arm: arm ? "after" : "before", type: "page", message: String(error) }));
      page.on("response", response => { if (response.status() >= 400) receipt.errors.push({ arm: arm ? "after" : "before", type: "http", status: response.status(), url: response.url() }); });
      await page.goto(servers[arm].url);
      await page.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || SB.ready && !SB.pending && !SB.busy));
    }
    for (const scenario of plan.scenarios) {
      const before = contexts[0].page, after = contexts[1].page;
      const fixture = await createFixture(before, scenario, scenario.displayAge);
      assert.equal(fixture.state.pid, scenario.id + scenario.stage);
      assert.equal(fixture.state.age, scenario.displayAge);
      const baselineReload = await reloadFixture(before, fixture.raw);
      const candidateLoad = await reloadFixture(after, fixture.raw);
      assert(baselineReload.loaded && candidateLoad.loaded, "Source save failed to load");
      const baselineChecks = compareState(baselineReload.state, fixture.state, scenario.key + " baseline reload");
      const candidateChecks = compareState(candidateLoad.state, fixture.state, scenario.key + " candidate load");
      const fixtureFile = "fixtures/" + scenario.key + "-baseline.save.txt";
      fs.writeFileSync(path.join(out, fixtureFile), fixture.raw, { flag: "wx" });
      receipt.saveFixtures.push({
        id: scenario.id, stage: scenario.stage, path: fixtureFile, saveSha256: hash(fixture.raw),
        original: stateEvidence(fixture.state), baselineReload: stateEvidence(baselineReload.state), candidateLoaded: stateEvidence(candidateLoad.state),
        baselineChecks, candidateChecks, exactSourceSavePreserved: true
      });
      const boundaryBefore = new Map();
      for (let arm = 0; arm < 2; arm++) {
        const page = contexts[arm].page, label = arm ? "after" : "before";
        const inventory = arm ? plan.candidateInventory : plan.baselineInventory;
        for (const [width, height, scale, textScale] of VIEWPORTS) {
          await page.setViewportSize({ width, height });
          await page.evaluate(([scale, textScale]) => { closeDw(); stSet("sc", scale, true); stSet("ts", textScale, true); tab = "Office"; render(); }, [scale, textScale]);
          const hero = page.getByRole("button", { name: "Open your own dossier", exact: true }); await hero.waitFor();
          const common = { id: scenario.id, stage: scenario.stage, arm: label, scale, textScale };
          assert.equal(await hero.locator("img").getAttribute("src"), scenario.path);
          await screenshot(page, out, scenario.key + "-" + label + "-office-" + width + "-" + scale + ".png", { ...common, route: "Office" }, hero.locator("img"), inventory, receipt);
          await hero.click();
          const profile = page.locator(".profile-identity"); await profile.waitFor();
          const image = profile.locator("img.pt.pf"); await image.evaluate(async image => { image.loading = "eager"; await image.decode(); }); await settle(page);
          const geometry = await image.evaluate(image => {
            const rect = image.getBoundingClientRect(), parent = image.closest(".profile-portrait").getBoundingClientRect();
            return { src: image.getAttribute("src"), natural: [image.naturalWidth, image.naturalHeight], rendered: [rect.width, rect.height], objectFit: getComputedStyle(image).objectFit, contained: rect.left >= parent.left - 1 && rect.right <= parent.right + 1 && rect.top >= parent.top - 1 && rect.bottom <= parent.bottom + 1, viewportOverflow: document.documentElement.scrollWidth - innerWidth };
          });
          assert.equal(geometry.src, scenario.path); assert(geometry.natural.every(x => x > 0));
          assert(geometry.contained && geometry.viewportOverflow <= 3); assert(geometry.rendered[0] >= 80 && geometry.rendered[1] >= 96);
          receipt.geometry.push({ ...common, route: "Office → Open your own dossier", viewport: [width, height], sourceSha256: inventory[scenario.path], ...geometry });
          await screenshot(page, out, scenario.key + "-" + label + "-dossier-" + width + "-" + scale + ".png", { ...common, route: "Office → Open your own dossier" }, image, inventory, receipt);
          await page.getByRole("button", { name: "Close", exact: true }).last().click();
        }
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.evaluate(() => { stSet("sc", 100, true); stSet("ts", 100, true); });
        for (const { age, suffix } of scenario.ageCases) {
          const ageFixture = await createFixture(page, scenario, age, "Portrait Boundary");
          const reloaded = await reloadFixture(page, ageFixture.raw); assert(reloaded.loaded);
          const checks = compareState(reloaded.state, ageFixture.state, scenario.key + " " + label + " age " + age);
          assert.equal(reloaded.state.pid, scenario.id + suffix); assert.equal(reloaded.state.age, age);
          if (arm === 0) boundaryBefore.set(age, reloaded.state);
          else receipt.crossArmBoundaryChecks.push({ id: scenario.id, stage: scenario.stage, age, checks: compareState(reloaded.state, boundaryBefore.get(age), scenario.key + " before/after age " + age) });
          receipt.cases.push({ id: scenario.id, stage: scenario.stage, arm: label, age, suffix, saveReload: true, checks, snapshot: stateEvidence(reloaded.state), saveSha256: hash(ageFixture.raw) });
        }
        await page.evaluate(({ id, name, age }) => { startFresh(); ngPid(id); NG.nm = name; NG.age = age; wzSet(1); }, { id: scenario.id, name: scenario.name, age: scenario.creatorAge });
        const timelineImages = page.locator("#ng-timeline img");
        const timeline = await timelineImages.evaluateAll(images => images.map(image => image.getAttribute("src")));
        assert.deepEqual(timeline, scenario.family.stages.map(stage => stage.file), "Creator chronology differs from source manifest");
        await screenshot(page, out, scenario.key + "-" + label + "-creator.png", { id: scenario.id, stage: scenario.stage, arm: label, route: "Character creator → Identity", creatorAge: scenario.creatorAge, scale: 100, textScale: 100 }, timelineImages, inventory, receipt);
      }
    }
    assert.deepEqual(receipt.errors, []);
    assert.equal(receipt.cases.length, receipt.expected.ageBoundaryAndReloadCases);
    assert.equal(receipt.geometry.length, receipt.expected.dossierGeometryCases);
    assert.equal(receipt.saveFixtures.length, receipt.expected.originalSaveFixtures);
    assert.equal(receipt.screenshots.length, receipt.expected.screenshots);
    assert.equal(receipt.crossArmBoundaryChecks.length * 2, receipt.cases.length);
    // Reject a run if a coordinator changes art or manifests while capture is in progress.
    assert.equal(fileHash(repairsPath), plan.repairsSha256, "Repair manifest changed during run");
    assert.equal(fileHash(path.join(baseline, "tools/runtime-profile/inventory.json")), plan.repairs.originalInventorySha256);
    assert.equal(fileHash(path.join(candidate, "tools/runtime-profile/inventory.json")), plan.repairs.candidateInventorySha256);
    verifyInventory(baseline, plan.baselineInventory); verifyInventory(candidate, plan.candidateInventory);
    receipt.runtimePreservation.sourceReverifiedAfterCapture = true;
    receipt.summary = {
      candidatePayloads: plan.scenarios.length, ageBoundaryAndReloadCases: receipt.cases.length,
      crossArmBoundaryChecks: receipt.crossArmBoundaryChecks.length, dossierGeometryCases: receipt.geometry.length,
      originalSaveFixtures: receipt.saveFixtures.length, hashedScreenshots: receipt.screenshots.length, pageAndHttpErrors: receipt.errors.length
    };
    for (const { context } of contexts) await context.close();
  } catch (error) {
    receipt.failure = String(error.stack || error);
    throw error;
  } finally {
    if (browser) await browser.close();
    await Promise.all(servers.map(server => new Promise(resolve => server.server.close(resolve))));
    fs.writeFileSync(path.join(out, "browser-receipt.json"), JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
  }
  console.log(JSON.stringify(receipt.summary));
  return receipt;
}
if (require.main === module) {
  if (!process.argv[2] || !process.argv[3]) {
    console.error("Usage: node browser.cjs <candidate-desktop> <frozen-desktop> <new-output-directory> [repairs.json]");
    process.exitCode = 1;
  } else {
    run(path.resolve(process.argv[2]), path.resolve(process.argv[3]), path.resolve(process.argv[4] || "portrait-refinement-shots"), path.resolve(process.argv[5] || path.join(__dirname, "../../docs/portrait-refinement/repairs.json"))).catch(error => { console.error(error.stack || error); process.exitCode = 1; });
  }
}
module.exports = { ageRange, changedStageAge, boundaryCases, compareState, stateEvidence, preparePlan, run, createFixture, reloadFixture, settle, paintedStatsPass, paintedPortraitPixels, screenshot };
