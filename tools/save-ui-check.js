// Player-seat check of the save interface at the localStorage limit (BL-040 hardening). Loads a real 100-year
// career, saves it through the actual buttons, and records what the player sees when the browser is full.
//   node tools/save-ui-check.js
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright-core");
const { career } = require("./fixtures");
const ROOT = path.resolve(__dirname, ".."), SHOTS = path.join(ROOT, "reports", "screenshots", "save-hardening");
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const save400 = career(400), save140 = career(140);

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; page.on("pageerror", e => errors.push(String(e)));
  await page.goto("file://" + path.join(ROOT, "index.html").replace(/\\/g, "/"));
  await page.waitForFunction("typeof loadText==='function'");
  await page.evaluate(() => localStorage.clear());

  await page.evaluate(t => loadText(t), save400);
  await page.evaluate("mnGo('load')");
  await page.waitForSelector("text=Load career");
  const saves = [];
  for (const i of [1, 2, 3]) {
    const k = String(i);
    // slots are listed A, 1, 2, 3; the player clicks the same "Save here" button they see
    await page.getByRole("button", { name: "Save here" }).nth(i).click();
    saves.push(await page.evaluate(k => ({ k, msg, has: localStorage.getItem("rps" + k) != null, size: (localStorage.getItem("rps" + k) || "").length, shown: document.body.innerText.includes("This save could not") }), k));
  }
  await page.screenshot({ path: path.join(SHOTS, "01-four-slots-at-limit.png"), fullPage: false });

  // A failed save must not destroy the previous save in that slot, and the drawer must say so.
  await page.evaluate("localStorage.clear()");
  await page.evaluate(t => loadText(t), save140);
  await page.evaluate("sv('1')");
  const firstSize = await page.evaluate("localStorage.getItem('rps1').length");
  const firstText = await page.evaluate("slotText('1')");
  // leave just under one more full-career save of room, then try to overwrite the old save
  await page.evaluate(() => { const unit = "x".repeat(65536); for (let i = 0; i < 63; i++) localStorage.setItem("fill" + i, unit); });
  await page.evaluate(t => loadText(t), save400);
  await page.evaluate("mnGo('load')");
  await page.waitForSelector("text=Load career");
  await page.getByRole("button", { name: "Save here" }).nth(1).click();
  const after = await page.evaluate(() => ({ shown: document.body.innerText.match(/Could not save[^\n]*/)?.[0] || "", size: localStorage.getItem("rps1").length, loads: (() => { try { return slotText("1") != null; } catch (e) { return "throw"; } })() }));
  const oldIntact = await page.evaluate(t => slotText("1") === t, firstText);
  await page.screenshot({ path: path.join(SHOTS, "02-failed-save.png"), fullPage: false });

  // narrow layout
  await page.setViewportSize({ width: 420, height: 900 });
  await page.evaluate(() => { localStorage.clear(); });
  await page.evaluate(t => loadText(t), save140);
  await page.evaluate("sv('1');sv('2');mnGo('load')");
  await page.waitForSelector("text=Load career");
  await page.screenshot({ path: path.join(SHOTS, "03-drawer-420.png"), fullPage: false });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  console.log(JSON.stringify({ saves, firstSize, failed: after, oldIntact, overflowAt420: overflow, errors }, null, 2));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
