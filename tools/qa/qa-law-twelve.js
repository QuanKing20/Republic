// Graphical check of the twelve-quarter second reading: the ledger shows the twelve-quarter row, the sponsor's
// dossier carries "held at twelve quarters" or "did not hold", and the press has the second line. The ledger entries
// are injected once (labelled); the screens, the review and the wording are the game's.
//   node tools/qa/qa-law-twelve.js
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const url = "file://" + path.resolve(__dirname, "../../index.html");
const out = path.resolve(__dirname, "../../qa-report/law-twelve"); fs.mkdirSync(out, { recursive: true });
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
    h.laws = (h.laws || []).filter(l => l.id != 77101).concat([{ id: 77101, title: "Fair Wages Act", q, st: "active", items: [{ p: { t: "mw", d: 1.25 }, st: "active", start: q, end: null, rt: { qa: 0 }, out: {} }] }]);
    G.nlaws = (G.nlaws || []).filter(r => r.id != 77102).concat([{
      q, t: "Fair Wages Act", id: 77102, iss: ["wel"], sp: { id: sp.id, p: sp.p }, state: G.home, scope: "S", lawRef: 77101, done: 1, mine: 1,
      lg: {
        6: { q: 6, du: -.6, dp: -.7, dh: -.5, hq: [0, 0, 0, 0, 0], se: [], ev: { n: 3, why: [] }, cx: { matched: true, impl: 1, court: 0, ov: [], ovn: 0 } },
        12: { q: 12, du: -.5, dp: -.6, dh: -.4, hq: [0, 0, 0, 0, 0], se: [], ev: { n: 2, why: [] }, cx: { matched: true, impl: 1, court: 0, ov: [], ovn: 1 } }
      }
    }]);
    G.n.q = q + 12; npcLawTwelve(); tab = "Laws"; render();
    return { sponsor: sp.id, state: (() => { try { return lgTwelve(G.nlaws.find(r => r.id == 77102)).state } catch (e) { return "?" } })() };
  });
  await p.waitForTimeout(250);
  const lawsText = await p.evaluate(() => { tab = "Laws"; render(); return (document.querySelector("main") || document.body).textContent; });
  await p.screenshot({ path: path.join(out, "laws-twelve.png"), fullPage: true });
  const dossier = await p.evaluate((id) => { HLP = 0; openPro(id); return document.body.innerText; }, made && made.sponsor);
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(out, "dossier-twelve.png"), fullPage: true });
  const newsText = await p.evaluate(() => { tab = "News"; let t = ""; for (const k of Object.keys(OUT)) { NWS = k; render(); t += document.body.innerText; } NWS = "led"; render(); return t; });
  const ok = {
    made, state: made && made.state,
    twelveRow: /12 quarters/.test(lawsText),
    noPromise: !/checked again at 12 quarters/.test(lawsText),
    dossierHeld: /held at twelve quarters/.test(dossier),
    press: /Fair Wages Act twelve quarters on/.test(newsText),
    errors: errs
  };
  console.log(JSON.stringify(ok, null, 1));
  await b.close();
  process.exit(ok.made && ok.made !== "no colleague" && ok.state === "held" && ok.twelveRow && ok.noPromise && ok.dossierHeld && ok.press && !errs.length ? 0 : 1);
})();
