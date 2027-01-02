// Verify the packaged game by file URL, including a real election and the Office.
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..");
const ENTRY = path.join(ROOT, "dist", "Federalis", "index.html");
const SCREENSHOTS = path.join(ROOT, "qa", "screenshots", "build");

async function capture(page, name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => image.decode().catch(() => {})));
  });
  await page.screenshot({ path: path.join(SCREENSHOTS, name) });
}

async function main() {
  assert.ok(fs.existsSync(ENTRY), "Missing packaged build. Run node tools/package.js.");
  assert.ok(!fs.existsSync(path.join(path.dirname(ENTRY), "assets", "portraits_wip")),
    "The desktop package includes experimental portraits");
  fs.mkdirSync(SCREENSHOTS, { recursive: true });
  const width = Number(process.env.FEDERALIS_BUILD_WIDTH || 1440);
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  try {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(String(error)));
    await page.goto(pathToFileURL(ENTRY).href);
    await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
    await page.evaluate(() => {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0;
      for (let i = 0; i < 9; i++) tick(1);
      tab = "Office";
      render();
    });

    const election = page.getByRole("dialog", { name: "Election night" });
    await election.waitFor();
    const dates = await page.evaluate(() => ({ year: G.en.yr, edition: dt() }));
    const title = await election.getByRole("heading", { level: 2 }).innerText();
    assert.ok(title.startsWith(String(dates.year)), "Race title must use the election year");
    assert.equal(await election.locator(".broadcast-edition").innerText(), dates.year + " · Election coverage");
    assert.equal(await election.getByText(/current edition|domestic affairs/i).count(), 0);
    await election.getByRole("button", { name: "Next report" }).click();
    const reporting = Number(await election.getByRole("progressbar").getAttribute("aria-valuenow"));
    assert.ok(reporting > 0 && reporting < 100, "Next report must reveal a partial count");
    await capture(page, "dist-election-night.png");
    await election.getByRole("button", { name: "Skip to results" }).click();
    assert.equal(await election.getByRole("progressbar").getAttribute("aria-valuenow"), "100");
    await election.getByRole("button", { name: "Continue" }).click();
    await election.waitFor({ state: "hidden" });

    await page.getByRole("navigation").getByRole("button", { name: "Office", exact: true }).click();
    const portrait = page.locator("main.view .office-head-portrait img");
    await portrait.waitFor();
    await capture(page, "dist-office.png");
    const image = await portrait.evaluate(img => ({ src: img.getAttribute("src"), w: img.naturalWidth }));
    assert.ok(image.w > 0, "Office portrait did not decode");
    assert.deepEqual(errors, [], "Packaged Chromium runtime errors");
    const files = await page.locator("script[src]").count();
    console.log("BUILD OK", JSON.stringify({ width, election: { title, ...dates, reporting }, office: true, portrait: image, files, errors }));
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error("BUILD FAILED", error);
  process.exitCode = 1;
});
