"use strict";
// Read-only baseline presentation probe. It creates only disposable test saves.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), crypto = require("node:crypto");
const { chromium } = require("playwright");
const { sourceManifest } = require("./package.cjs");
const { changedStageAge, createFixture, reloadFixture, compareState, screenshot, settle } = require("./browser.cjs");
const hash = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const root = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]);
const manifest = sourceManifest(root), family = manifest.families.find(f => f.id === "cast185");
const inventory = JSON.parse(fs.readFileSync(path.join(root, "tools/runtime-profile/inventory.json")));
assert(family); assert(!fs.existsSync(out), "Use a new framing-probe evidence directory");
fs.mkdirSync(out, { recursive: true });
const receipt = { schema: "republic.portrait-framing-probe/1", sourceCommit: manifest.sourceCommit, inventorySha256: manifest.inventorySha256, id: family.id, chronology: family.order, scope: "Original cast185 d/e actual Office and dossier presentation; no art modifications", screenshots: [], geometry: [], errors: [], artisticAcceptance: "none; image frame geometry does not measure painted-face scale" };
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 47982 });
let browser;
(async () => {
  try {
    await server.listen();
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"] });
    receipt.browser = browser.version();
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", error => receipt.errors.push(String(error)));
    page.on("response", response => { if (response.status() >= 400) receipt.errors.push(response.status() + " " + response.url()); });
    await page.goto(server.url);
    await page.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || SB.ready && !SB.pending && !SB.busy));
    for (const suffix of ["d", "e"]) {
      const stage = family.stages.find(stage => stage.suffix === suffix), age = changedStageAge(stage);
      const actualHash = hash(fs.readFileSync(path.join(root, stage.file))); assert.equal(actualHash, stage.sha256);
      const fixture = await createFixture(page, { id: family.id, name: "Framing Review" }, age);
      const loaded = await reloadFixture(page, fixture.raw); assert(loaded.loaded);
      compareState(loaded.state, fixture.state, "cast185 " + suffix + " reload");
      assert.equal(loaded.state.pid, family.id + suffix);
      await page.evaluate(() => { closeDw(); stSet("sc", 100, true); stSet("ts", 100, true); tab = "Office"; render(); });
      const hero = page.getByRole("button", { name: "Open your own dossier", exact: true }); await hero.waitFor();
      assert.equal(await hero.locator("img").getAttribute("src"), stage.file);
      const common = { id: family.id, stage: suffix, age, ageBand: stage.ageBand, scale: 100, textScale: 100, arm: "unchanged-baseline" };
      await screenshot(page, out, "cast185" + suffix + "-office-1280-100.png", { ...common, route: "Office" }, hero.locator("img"), inventory, receipt);
      await hero.click(); const image = page.locator(".profile-identity img.pt.pf"); await image.waitFor();
      await image.evaluate(image => image.decode()); await settle(page);
      const geometry = await image.evaluate(image => { const rect = image.getBoundingClientRect(); return { src: image.getAttribute("src"), rendered: [rect.width, rect.height], natural: [image.naturalWidth, image.naturalHeight], objectFit: getComputedStyle(image).objectFit }; });
      assert.equal(geometry.src, stage.file);
      receipt.geometry.push({ ...common, ...geometry, sourceSha256: actualHash });
      await screenshot(page, out, "cast185" + suffix + "-dossier-1280-100.png", { ...common, route: "Office → Own dossier" }, image, inventory, receipt);
      await page.getByRole("button", { name: "Close", exact: true }).last().click();
    }
    assert.deepEqual(receipt.errors, []); assert.equal(receipt.screenshots.length, 4);
    receipt.summary = { sourceImages: 2, actualGameScreenshots: 4, pageAndHttpErrors: 0, artworkChanged: false, visualAssessment: "pending separate inspection" };
    await context.close();
  } catch (error) { receipt.failure = String(error.stack || error); throw error; }
  finally {
    if (browser) await browser.close(); await new Promise(resolve => server.server.close(resolve));
    fs.writeFileSync(path.join(out, "framing-probe-receipt.json"), JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
  }
  console.log(JSON.stringify(receipt.summary));
})().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
