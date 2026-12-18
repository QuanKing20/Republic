"use strict";
// Run in an idle browser. Timings include synchronous style/layout, not GPU presentation.
const { chromium } = require("playwright");
const { fixture } = require("./legislature-combined");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
async function measure() {
  const browser = await chromium.launch();
  try {
    const rows = [];
    for (const dir of process.argv.length > 2 ? process.argv.slice(2) : ["."]) {
      const revision = execFileSync("git", ["rev-parse", "HEAD"], {
        cwd: dir,
        encoding: "utf8",
      }).trim();
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      await page.goto(pathToFileURL(resolve(dir, "index.html")).href);
      for (const setup of [
        ["OH", 0, 8],
        ["TX", 4, 712],
      ]) {
        await page.evaluate(fixture, setup);
        for (const mode of [0, 1, 2]) {
          const result = await page.evaluate((mode) => {
            stSet("lg", mode);
            const before = saveText(),
              samples = [];
            for (let i = 0; i < 18; i++) {
              const start = performance.now();
              render();
              document.querySelector("main.view").getBoundingClientRect();
              if (i >= 3) samples.push(+(performance.now() - start).toFixed(2));
            }
            if (!document.querySelector(mode ? ".lgs-M" + mode : "main .tabs"))
              throw Error("Layout missing");
            const ordered = [...samples].sort((a, b) => a - b);
            return {
              chamber: CHV,
              seats: members(CHV).length,
              mode,
              median: ordered[7],
              samples,
              unchanged: before === saveText(),
            };
          }, mode);
          assert(result.unchanged);
          rows.push({ revision, ...result });
        }
      }
      await page.close();
    }
    console.log(
      JSON.stringify(
        { chromium: browser.version(), unit: "ms", warmups: 3, rows },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
  }
}
measure().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
