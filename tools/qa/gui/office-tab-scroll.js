"use strict";
// Regression probe for the Office scroll defect: a tab change must start the new screen at its top,
// while a re-render of the same screen keeps the reader's scroll position.
// Evidence: docs/career-interface-recovery-1216/README.md. Requires Playwright (installed by career-interface.yml).
const { pathToFileURL } = require("node:url");
const path = require("node:path");

async function run() {
  const { chromium } = require("playwright");
  const root = path.resolve(__dirname, "../../..");
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  const main = () =>
    page.evaluate(() => {
      const m = document.querySelector(".shell > .main");
      const head = document.querySelector(".office-head, main h1");
      const active = document.activeElement;
      return {
        tab: document.querySelector("main")?.dataset.screen || null,
        top: m ? Math.round(m.scrollTop) : null,
        max: m ? Math.round(m.scrollHeight - m.clientHeight) : null,
        headY: head ? Math.round(head.getBoundingClientRect().top) : null,
        focus:
          active === document.body
            ? "body"
            : active && active.getAttribute
              ? active.getAttribute("aria-label") || active.textContent.trim()
              : null,
      };
    });
  const nav = (name) =>
    page.locator(".rail nav").getByRole("button", { name, exact: true }).click();
  const setScroll = (top) =>
    page.evaluate((top) => {
      const m = document.querySelector(".shell > .main");
      m.scrollTop = Math.min(top, m.scrollHeight - m.clientHeight);
    }, top);

  try {
    await page.goto(pathToFileURL(path.join(root, "index.html")).href);
    await page.evaluate(() => {
      newGame({
        st: "CA",
        pt: "D",
        sd: 12,
        nm: "Jordan Ellis",
        ix: -40,
        start: "citizen",
        pri: ["edu", "hlt"],
        se: "comp",
      });
      render();
    });
    await page.waitForTimeout(100);
    const checks = {};

    // 1. In-screen link (Open press -> News) from a scrolled Office.
    const press = page.locator(".office-press header button");
    await press.scrollIntoViewIfNeeded();
    await page.waitForTimeout(50);
    const officeBeforePress = await main();
    await press.click();
    await page.waitForTimeout(100);
    const newsAfterPress = await main();
    checks.inScreenLink = {
      before: officeBeforePress,
      after: newsAfterPress,
      ok:
        newsAfterPress.tab === "News" &&
        officeBeforePress.top > 100 &&
        newsAfterPress.top === 0,
    };

    // 2. Rail tab switch from a scrolled Elections screen to Office.
    await nav("Elections");
    await setScroll(900);
    await page.waitForTimeout(50);
    const electionsBefore = await main();
    await nav("Office");
    await page.waitForTimeout(100);
    const officeAfter = await main();
    checks.railSwitch = {
      before: electionsBefore,
      after: officeAfter,
      ok:
        officeAfter.tab === "Office" &&
        electionsBefore.top > 100 &&
        officeAfter.top === 0 &&
        officeAfter.headY != null &&
        officeAfter.headY >= 0 &&
        officeAfter.headY < 300 &&
        officeAfter.focus === "Office",
    };

    // 3. Same-tab re-render keeps the reader's place.
    await nav("Elections");
    await setScroll(700);
    await page.waitForTimeout(50);
    const beforeRender = await main();
    await page.evaluate(() => render());
    await page.waitForTimeout(100);
    const afterRender = await main();
    checks.sameTabRender = {
      before: beforeRender,
      after: afterRender,
      ok:
        afterRender.tab === "Elections" &&
        beforeRender.top > 100 &&
        Math.abs(afterRender.top - beforeRender.top) <= 2,
    };

    checks.errors = errors;
    checks.ok = Object.values(checks)
      .filter((c) => c && typeof c === "object" && "ok" in c)
      .every((c) => c.ok) && errors.length === 0;
    return { checks, node: process.version, chromium: browser.version(), errors };
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  run()
    .then((r) => {
      console.log(JSON.stringify(r, null, 2));
      if (!r.checks.ok) process.exitCode = 1;
    })
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    });
}
module.exports = { run };
