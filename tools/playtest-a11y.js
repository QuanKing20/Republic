// Real-browser check of dialog keyboard behavior: focus moves into a dialog, Tab and Shift+Tab stay inside, Escape closes, focus returns to the opener.
// Run: NODE_PATH=$(npm root -g) node tools/playtest-a11y.js   (exits 1 on any failure)
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } }), errs = [], bad = [];
  p.on("pageerror", e => errs.push(e.message));
  const ok = (c, m) => { if (!c) bad.push(m); console.log(c ? "ok  " : "FAIL", m); };
  await p.goto("file://" + path.resolve(__dirname, "../index.html")); await p.waitForTimeout(400);
  await p.click("text=New career"); await p.waitForTimeout(250);
  // The opening now begins with the painted portrait gallery; walk whatever step it shows, as a player does.
  for (let i = 0; i < 12; i++) {
    if (await p.locator('[data-screen="Office"]').count()) break;
    if (await p.locator('.pf-gallery .pfo').count() && !(await p.locator('.pf-gallery .pfo.on').count())) await p.locator('.pf-gallery .pfo').first().click().catch(() => {});
    if (await p.locator("#ng-nm").count()) await p.fill("#ng-nm", "Dana Whitfield");
    if (await p.locator("#ng-st").count()) { await p.selectOption("#ng-st", "OH").catch(() => {}); await p.click('[data-g="se"][data-v="comp"]').catch(() => {}); }
    if (await p.locator('[data-g="bg"]').count()) await p.locator('[data-g="bg"]').first().click().catch(() => {});
    const next = p.locator("#wnext"); if (!(await next.count())) break;
    if (await next.isDisabled().catch(() => false)) { if (await p.locator("#ng-nm").count()) await p.fill("#ng-nm", "Dana Whitfield"); }
    await next.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(280);
  }
  await p.waitForTimeout(300); await p.click("text=Got it").catch(() => {});
  const st = () => p.evaluate(() => { const a = document.querySelector("aside.drawer"); return a ? { role: a.getAttribute("role"), modal: a.getAttribute("aria-modal"), inside: a.contains(document.activeElement) } : null; });
  // opened with the mouse from the rail: focus must return to that button
  await p.click('button.nv[aria-label="Save and load"]'); await p.waitForTimeout(250);
  let s = await st(); ok(s && s.role === "dialog" && s.modal === "true", "save and load is a modal dialog"); ok(s && s.inside, "focus moved into the dialog");
  for (let i = 0; i < 40; i++) await p.keyboard.press("Tab"); s = await st(); ok(s && s.inside, "40 Tab presses stay inside the dialog");
  for (let i = 0; i < 40; i++) await p.keyboard.press("Shift+Tab"); s = await st(); ok(s && s.inside, "40 Shift+Tab presses stay inside the dialog");
  await p.keyboard.press("Escape"); await p.waitForTimeout(250); ok(!(await st()), "Escape closes the dialog");
  const back = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute("aria-label")); ok(back === "Save and load", "focus returns to the control that opened it (got " + back + ")");
  // the guide
  await p.keyboard.press("h"); await p.waitForTimeout(300); s = await st(); ok(s && s.role === "dialog" && s.inside, "the guide opens as a dialog with focus inside");
  for (let i = 0; i < 60; i++) await p.keyboard.press("Tab"); s = await st(); ok(s && s.inside, "the guide traps Tab");
  // the active tab shows a focus outline
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  await p.focus("button.nv.on"); await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Tab");
  const ol = await p.evaluate(() => { const e = document.activeElement; return e && getComputedStyle(e).outlineStyle + " " + getComputedStyle(e).outlineWidth; });
  ok(/solid 2px/.test(ol || ""), "the active tab shows a visible focus outline when reached by keyboard (" + ol + ")");
  ok(errs.length === 0, "no script errors " + errs.join("; "));
  await b.close(); process.exit(bad.length ? 1 : 0);
})();
