"use strict";
// Visual-regression contracts (issue #53). A screenshot is compared with a baseline that a PERSON reviewed and committed (baselines/). Nothing here ever accepts a change by itself:
//   * a baseline that does not exist is a failure (the gate reports it), not an automatic pass
//   * baselines are updated only with `node tools/qa/qa.js contracts --update-visual`, locally, followed by a human look at every changed image
//   * baselines are per platform; a different operating system or browser has no baseline and fails loudly instead of comparing against another machine's fonts
// Before a comparison the page must really have its pictures: a missing painted portrait is a failed contract of its own, never a "visual difference" someone might approve.
const { test, expect } = require("./lib/app"), { Creator } = require("./lib/creator");
async function ready(page) { await page.waitForFunction(() => [...document.images].every(i => i.complete)); const bad = await page.evaluate(() => [...document.images].filter(i => !i.naturalWidth && i.src && !i.hasAttribute("data-pf-fallback-done")).map(i => i.src.slice(-60))); expect(bad, "pictures that did not load (assets missing?)").toEqual([]); await page.evaluate(() => document.fonts && document.fonts.ready); }
async function snap(page, name, o = {}) { await ready(page); await expect(page).toHaveScreenshot(name + ".png", { fullPage: !!o.full, ...o }); }
async function gallery(app) { const c = new Creator(app.page); await app.goto(); await c.open(); test.exec("menu:new-career"); await app.page.waitForFunction(() => document.getElementById("pfg")); return c; }
const SIZES = { desktop: [1280, 800], tablet: [768, 1024], phone: [414, 896], small: [360, 640] };

test("[CR-500] screen: the boot menu looks as reviewed @visual", async ({ app }) => { await app.goto(); await snap(app.page, "menu-boot"); });
for (const [k, [w, h]] of Object.entries(SIZES)) {
  test(`[CR-50${Object.keys(SIZES).indexOf(k) + 1}] screen: portrait gallery page 1 at ${k} (${w}x${h}) looks as reviewed @visual`, async ({ app }) => { await app.page.setViewportSize({ width: w, height: h }); await gallery(app); await snap(app.page, "gallery-1-" + k); });
}
test("[CR-505] screen: the last gallery page (partly filled) looks as reviewed @visual", async ({ app }) => { const c = await gallery(app); const n = Math.ceil((await c.catalog()).length / 12); for (let i = 1; i < n; i++) await c.nextPage(); test.exec("gallery:next"); await snap(app.page, "gallery-last"); });
test("[CR-506] screen: identity step with the first portrait chosen looks as reviewed @visual", async ({ app }) => { const c = await gallery(app); await c.pickOnPage(0); test.exec("gallery:pick"); await c.continue(); test.exec("creator:continue"); await snap(app.page, "identity-first"); });
test("[CR-507] screen: the load screen with no saved careers looks as reviewed @visual", async ({ app }) => { await app.goto(); await app.page.getByRole("button", { name: /Load career/ }).first().click(); test.exec("menu:load-career"); await snap(app.page, "load-empty"); });
test("[CR-508] screen: settings looks as reviewed @visual", async ({ app }) => { await app.goto(); await app.page.getByRole("button", { name: /Settings/ }).first().click(); test.exec("menu:settings"); await snap(app.page, "settings"); });
