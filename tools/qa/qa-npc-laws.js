// Graphical check of the laws the player did not carry: the Laws screen lists them with their measured checkpoints,
// and a constituent letter about one opens the drafting desk on that law. State is injected once (labelled); the
// screen, the letter and the drafting desk are the game's own.
//   node tools/qa/qa-npc-laws.js
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const url = "file://" + path.resolve(__dirname, "../../index.html");
const out = path.resolve(__dirname, "../../qa-report/npc-laws"); fs.mkdirSync(out, { recursive: true });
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
    const h = G.S[G.home];
    const law = { id: 77001, title: "Fair Wages Act", q: G.n.q - 6, st: "active", items: [{ p: { t: "mw", d: 1.25 }, st: "active", start: G.n.q - 6, end: null, rt: { qa: 0 }, out: {} }] };
    h.laws = (h.laws || []).filter(l => l.id != 77001).concat([law]);
    const c = G.con && G.con[0]; if (!c) return "no constituents";
    c.iss = "wel";
    G.nlaws = (G.nlaws || []).filter(r => r.id != 77002).concat([{
      q: G.n.q - 6, t: "Fair Wages Act", id: 77002, iss: ["wel"], sp: { id: c.id, p: c.party || "R" }, state: G.home, scope: "S",
      lawRef: 77001, done: 1, mine: 1, lg: { 6: { q: 6, du: .6, dp: .7, dh: .5, ev: { n: 3, why: [] }, cx: { matched: true, impl: 1, court: 0, ov: [] } } }
    }]);
    G.inbox = G.inbox.filter(i => i.k !== "con");
    for (let n = 0; n < 80; n++) { G.con = [c]; genCon(); if (G.inbox.some(i => i.k === "con" && i.sid == 77002)) break; G.inbox = G.inbox.filter(i => i.k !== "con"); }
    tab = "Laws"; render();
    return true;
  });
  await p.waitForTimeout(250);
  const lawsText = await p.evaluate(() => (document.querySelector("main") || document.body).innerText);
  const hasHead = /Laws the legislature passed without you/.test(lawsText);
  const hasLaw = /Fair Wages Act/.test(lawsText);
  await p.screenshot({ path: path.join(out, "laws-screen.png"), fullPage: true });
  await p.evaluate(() => { tab = "Office"; render(); });
  await p.waitForTimeout(200);
  const letter = await p.evaluate(() => (document.querySelector("main") || document.body).innerText);
  const hasLetter = /Fair Wages Act/.test(letter) && /Whoever wrote it should answer/.test(letter);
  const label = await p.evaluate(() => { const e = [...document.querySelectorAll("main button")].find(x => /Pledge to amend the Fair Wages Act/.test(x.textContent || "")); return e ? e.textContent.trim() : null; });
  await p.screenshot({ path: path.join(out, "npc-letter.png"), fullPage: true });
  await p.getByText("Pledge to amend the Fair Wages Act").first().click().catch(() => { });
  await p.waitForTimeout(300);
  const after = await p.evaluate(() => ({ tab, ttl: TTL, txt: (document.querySelector("textarea") || {}).value || TXT }));
  await p.screenshot({ path: path.join(out, "npc-draft.png"), fullPage: true });
  const ok = { made, hasHead, hasLaw, hasLetter, label, tab: after.tab, ttl: after.ttl, startsAmend: /^Amend the Fair Wages Act: /.test(String(after.txt)), errors: errs };
  console.log(JSON.stringify(ok, null, 1));
  await b.close();
  process.exit(made === true && hasHead && hasLaw && hasLetter && after.tab === "Draft" && ok.startsAmend && !errs.length ? 0 : 1);
})();
