// Graphical check of a controlled scenario: a resident writes about the measured result of the player's own law,
// and the amendment pledge opens the drafting desk with the law named. State is injected once (labelled); the
// button, the render and the drafting desk are the game's own.
//   node tools/qa/qa-record-letter.js
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const url = "file://" + path.resolve(__dirname, "../../index.html");
const out = path.resolve(__dirname, "../../qa-report/record-letter"); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(300);
  await p.click("text=New career"); await p.waitForTimeout(250);
  for (let i = 0; i < 10; i++) {
    if (await p.locator('[data-screen="Office"]').count()) break;
    if (await p.locator('.pf-gallery .pfo').count() && !(await p.locator('.pf-gallery .pfo.on').count())) await p.locator('.pf-gallery .pfo').first().click().catch(() => { });
    if (await p.locator("#ng-nm").count()) await p.fill("#ng-nm", "Letter Tester");
    if (await p.locator("#ng-st").count()) { await p.selectOption("#ng-st", "OH").catch(() => { }); await p.click('[data-g="se"][data-v="comp"]').catch(() => { }); }
    const nb = p.locator("#wnext"); if (!(await nb.count())) break;
    await nb.click({ timeout: 1500 }).catch(() => { }); await p.waitForTimeout(280);
  }
  await p.click("text=Got it").catch(() => { });
  const made = await p.evaluate(() => {
    const c = G.con && G.con[0]; if (!c) return "no constituents";
    c.iss = "hou";
    G.inbox = G.inbox.filter(i => i.k !== "con");
    G.snap.push({ id: 4242, q: G.n.q - 6, t: "Tenant Relief Act", iss: ["hou"], lg: { 6: { q: 6, du: .6, dp: .7, dh: .5, hq: [-2, -2, 0, 0, 0], ev: { n: 3, why: [] } } } });
    for (let n = 0; n < 80; n++) { G.con = [c]; genCon(); if (G.inbox.some(i => i.k === "con" && i.lawId == 4242)) break; G.inbox = G.inbox.filter(i => i.k !== "con"); }
    tab = "Office"; render();
    return !!G.inbox.find(i => i.k === "con" && i.lawId == 4242);
  });
  await p.getByText("Close briefing").click({ timeout: 1500 }).catch(() => { });
  await p.waitForTimeout(200);
  await p.evaluate(() => { const el = [...document.querySelectorAll("main button")].find(e => /Pledge to amend the Tenant Relief Act/.test(e.textContent || "") && e.offsetParent); if (el) { el.scrollIntoView({ block: "center" }); el.focus(); } });
  await p.waitForTimeout(200);
  const desk = await p.evaluate(() => (document.querySelector("main") || document.body).innerText);
  const hasText = /was supposed to fix housing/.test(desk), hasBtn = /Pledge to amend the Tenant Relief Act/.test(desk);
  await p.screenshot({ path: path.join(out, "letter-office.png"), fullPage: true });
  await p.getByText("Pledge to amend the Tenant Relief Act").first().click().catch(() => { });
  await p.waitForTimeout(300);
  const after = await p.evaluate(() => ({ tab, ttl: TTL, txt: (document.querySelector("textarea") || {}).value || TXT, done: (G.inbox.find(i => i.k === "con") || {}).st }));
  await p.screenshot({ path: path.join(out, "letter-draft.png"), fullPage: true });
  const ok = { made, hasText, hasBtn, tab: after.tab, ttl: after.ttl, startsAmend: /^Amend the Tenant Relief Act: /.test(String(after.txt)), done: after.done, errors: errs };
  console.log(JSON.stringify(ok, null, 1));
  await b.close();
  const pass = made && hasText && hasBtn && after.tab === "Draft" && ok.startsAmend && after.done === "done" && !errs.length;
  process.exit(pass ? 0 : 1);
})();
