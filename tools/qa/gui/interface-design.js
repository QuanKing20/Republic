"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const arg = (key, fallback) => process.argv.find(a => a.startsWith("--" + key + "="))?.slice(key.length + 3) ?? fallback;
const root = path.resolve(arg("root", path.join(__dirname, "../../..")));
const output = path.resolve(arg("out", path.join(root, "qa-report/interface-design")));
const comparison = arg("compare");
const measureOnly = process.argv.includes("--baseline");
const configurations = [
  { id: "desktop", width: 1440, height: 900, text: 100 },
  { id: "mobile", width: 390, height: 844, text: 100 },
  { id: "text140", width: 1440, height: 900, text: 140 },
  { id: "narrow", width: 320, height: 844, text: 100 },
  { id: "text200", width: 1440, height: 900, text: 200 }
];
const examples = new Set(["Office", "Elections", "Legislature", "Draft", "Economy", "News"]);

async function inspect(page) {
  return page.evaluate(() => {
    const view = document.querySelector("main.view"), scene = view.querySelector(":scope > .scene");
    const caption = scene?.querySelector(".cap");
    const title = caption?.querySelector("h2") ?? view.querySelector("h1,h2,h3");
    const bar = document.querySelector("#bar"), status = document.querySelector(".shell .top");
    const r = el => el.getBoundingClientRect(), outside = (child, parent) => Math.max(0, child.right - parent.right, parent.left - child.left);
    return {
      screen: tab,
      title: title.textContent,
      sharedScene: Boolean(caption),
      sceneKind: scene?.dataset.k ?? null,
      titleFont: parseFloat(getComputedStyle(title).fontSize),
      sceneHeight: scene ? Math.round(r(scene).height) : null,
      sceneOverflow: Math.ceil(outside(r(title), r(caption ?? view))),
      statusTitleCovered: Boolean(status && !status.classList.contains("dossier-ribbon") && (() => {
        const name = r(status.querySelector(".who h2")), chips = r(status.querySelector(".chips"));
        return name.right > chips.left && name.left < chips.right && name.bottom > chips.top && name.top < chips.bottom;
      })()),
      commandClearance: parseFloat(getComputedStyle(document.querySelector(".shell > .main")).paddingBottom),
      viewOverflow: Math.max(0, view.scrollWidth - view.clientWidth),
      documentOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      barOverflow: Math.max(0, bar.scrollWidth - bar.clientWidth),
      barHeight: Math.round(r(bar).height),
      barTargets: [...bar.querySelectorAll("button")].map(el => ({
        label: el.textContent.trim(), height: Math.round(r(el).height),
        outside: Math.ceil(outside(r(el), r(bar)))
      }))
    };
  });
}

async function run() {
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch(), rows = [], pageErrors = [], quarterChecks = [];
  const baseline = comparison ? JSON.parse(await fs.readFile(comparison, "utf8")) : null;
  try {
    for (const { id, width, height, text } of configurations) {
      const page = await browser.newPage({ viewport: { width, height } });
      page.on("pageerror", error => pageErrors.push(id + ": " + error.message));
      await page.goto(pathToFileURL(path.join(root, "index.html")).href);
      await page.evaluate(size => {
        stSet("ts", size, 1); stSet("rm", 1, 1);
        newGame({ st: "OH", pt: "D", sd: 42, nm: "Dana Whitfield", age: 36, bg: "teacher", se: "comp", start: "office", pri: ["edu", "hlt"] });
        G.intro = 0; render();
      }, text);
      const screens = await page.evaluate(() => TABS.map(([key, , label]) => ({ key, label })));
      assert.equal(screens.length, new Set(screens.map(s => s.label)).size, "duplicate navigation labels");
      for (const { key, label } of screens) {
        const nav = page.locator(".rail nav").getByRole("button", { name: label, exact: true });
        await nav.focus();
        if (!measureOnly) assert.equal(await nav.evaluate(el => getComputedStyle(el).outlineStyle), "solid", key + " keyboard focus");
        await page.keyboard.press("Enter");
        assert.equal(await page.evaluate(() => tab), key);
        assert.ok(await nav.evaluate(el => el.classList.contains("on")));
        assert.equal(await page.locator("main.view").count(), 1);
        await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement.blur(); });
        const row = { viewport: id, width, height, text, ...await inspect(page) };
        rows.push(row);
        assert.ok(row.title.trim(), key + " is missing its heading");
        if (examples.has(key) && ["desktop", "mobile", "text140"].includes(id)) {
          await page.screenshot({ path: path.join(output, id + "-" + key + ".png"), animations: "disabled" });
        }
      }
      if (!measureOnly) {
        const before = await page.evaluate(() => G.n.q);
        const advance = page.locator("#bar").getByRole("button", { name: "Advance a quarter", exact: true });
        if (width <= 700) await advance.click();
        else {
          await advance.focus();
          await page.keyboard.press("Enter");
        }
        const after = await page.evaluate(() => G.n.q);
        assert.equal(after, before + 1, id + " advance quarter");
        quarterChecks.push({ viewport: id, input: width <= 700 ? "pointer" : "keyboard", before, after });
      }
      await page.close();
    }
  } finally { await browser.close(); }

  await fs.writeFile(path.join(output, "report.json"), JSON.stringify({ revision: arg("revision", null), rows, quarterChecks, pageErrors }, null, 2) + "\n");
  assert.deepEqual(pageErrors, []);
  if (!measureOnly) {
    for (const row of rows) {
      const label = row.viewport + " " + row.screen;
      if (row.sharedScene) assert.ok(row.sceneOverflow <= 1, label + " heading overflows");
      assert.ok(!row.statusTitleCovered, label + " status chips cover the player name");
      assert.ok(row.barOverflow <= 1 && row.barTargets.every(t => t.outside <= 1 && t.height >= 44), label + " command targets are clipped or undersized");
      assert.ok(row.commandClearance >= row.barHeight, label + " command bar exceeds the reserved space");
    }
    for (const row of rows.filter(r => r.text === 200 && r.sharedScene)) {
      const desktop = rows.find(r => r.viewport === "desktop" && r.screen === row.screen);
      assert.ok(row.titleFont >= 2 * desktop.titleFont - .1, row.screen + " heading failed 200% text scaling");
    }
  }
  if (baseline) {
    assert.deepEqual(rows.map(r => [r.viewport, r.screen]), baseline.rows.map(r => [r.viewport, r.screen]), "matrix changed");
    for (const [i, row] of rows.entries()) {
      const before = baseline.rows[i], label = row.viewport + " " + row.screen;
      assert.equal(row.title, before.title, label + " changed the institutional heading");
      assert.ok(row.viewOverflow <= Math.max(1, before.viewOverflow), label + " introduced view overflow");
      assert.ok(row.documentOverflow <= Math.max(1, before.documentOverflow), label + " introduced page overflow");
    }
  }
  console.log("Interface design QA:", rows.length, "screen/layout checks,", pageErrors.length, "page errors");
}

run().catch(error => { console.error(error); process.exitCode = 1; });
