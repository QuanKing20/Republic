// Graphical check of what a law can be credited with: a colleague's law reviewed in a crowded window leaves an
// inconclusive record — the reason in the Laws tab, one press line, a note in the sponsor's dossier — and nobody is
// blamed. The scenario is set up with the game's own functions (enact, lawOf, tick); the screens are the game's.
//   node tools/qa/qa-law-evidence.js
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const url = "file://" + path.resolve(__dirname, "../../index.html");
const out = path.resolve(__dirname, "../../qa-report/law-evidence"); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(300);
  await p.click("text=New career"); await p.waitForTimeout(250);
  for (let i = 0; i < 10; i++) {
    if (await p.locator('[data-screen="Office"]').count()) break;
    if (await p.locator('.pf-gallery .pfo').count() && !(await p.locator('.pf-gallery .pfo.on').count())) await p.locator('.pf-gallery .pfo').first().click().catch(() => { });
    if (await p.locator("#ng-nm").count()) await p.fill("#ng-nm", "Laws Tester");
    if (await p.locator("#ng-st").count()) { await p.selectOption("#ng-st", "OH").catch(() => { }); await p.click('[data-g="se"][data-v="comp"]').catch(() => { }); }
    const nb = p.locator("#wnext"); if (!(await nb.count())) break;
    await nb.click({ timeout: 1500 }).catch(() => { }); await p.waitForTimeout(280);
  }
  await p.click("text=Got it").catch(() => { });
  const made = await p.evaluate(() => {
    const sp = members("SH").find(m => !m.P); if (!sp) return "no colleague";
    const h = G.S[G.home], q = G.n.q;
    // four other state laws take effect in the same seven quarters: no measurement can separate one law from the bundle
    for (let i = 0; i < 4; i++) enact(h, { t: "Measure " + (i + 1) + " Act", p: [{ t: "mw", d: .1 }], dl: 0 }, "Measure " + (i + 1) + " Act", q);
    lawOf({ id: 97001, t: "Fair Wages Act", sp: { id: sp.id, p: sp.p }, ch: "SH", lvl: "S", org: "SH", p: [{ t: "mw", d: 1.25 }], fin: [{ t: "mw", d: 1.25 }], hist: [{ q: "Q1 2027", ev: "passage", t: "Passed the House" }], qn: q }, false);
    for (let i = 0; i < 6; i++) tick(1);
    const r = (G.nlaws || []).find(x => x.id == 97001);
    return r && r.done ? { sponsor: sp.id, kind: (() => { try { return lgStory(r).v.k } catch (e) { return "?" } })(), ovn: (r.lg[6].cx || {}).ovn } : "no review";
  });
  await p.waitForTimeout(200);
  const lawsText = await p.evaluate(() => { tab = "Laws"; render(); return (document.querySelector("main") || document.body).textContent; });
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(out, "laws-why.png"), fullPage: true });
  const newsText = await p.evaluate(() => { tab = "News"; let t = ""; for (const k of Object.keys(OUT)) { NWS = k; render(); t += document.body.innerText; } NWS = "led"; render(); return t; });
  const newsState = await p.evaluate(() => (G.news || []).find(x => /Fair Wages Act six quarters on/.test(x.h || "")) || null);
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(out, "press-line.png"), fullPage: true });
  const dossier = await p.evaluate((id) => { HLP = 0; openPro(id); return document.body.innerText; }, made && made.sponsor);
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(out, "sponsor-dossier.png"), fullPage: true });
  const ok = {
    made, kind: made && made.kind, competing: made && made.ovn,
    whyListed: /other laws took effect in the same period/.test(lawsText),
    shareShown: /% of the measures that took effect in that period/.test(lawsText),
    pressHeadline: /Fair Wages Act six quarters on/.test(newsText),
    pressHonest: !!newsState && /cannot separate this law from them|No measure moved beyond the normal swing/.test(newsState.b || ""),
    noBlame: !!newsState && !/it failed|backfired/i.test(newsState.b || ""),
    dossierNote: /the record could not show what their Fair Wages Act did/.test(dossier),
    errors: errs
  };
  console.log(JSON.stringify(ok, null, 1));
  await b.close();
  process.exit(ok.made && ok.made !== "no review" && ok.whyListed && ok.pressHeadline && ok.pressHonest && ok.noBlame && ok.dossierNote && !errs.length ? 0 : 1);
})();
