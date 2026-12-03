// Milestone 7 UI inspection (SCRIPTED SCENARIO, not a natural playtest): puts the player in the governor's mansion and the Oval Office
// so the Executive and Courts screens can be inspected, then plays a few quarters through the on-screen buttons.
// Usage: NODE_PATH=$(npm root -g) node tools/playtest-m7-exec.js
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = path.join(__dirname, "..", "qa", "screenshots", "m7", "exec"); fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html"), log = [], errs = [];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() == "error") errs.push("console: " + m.text()); });
  let n = 0; const shot = async name => { n++; const f = String(n).padStart(2, "0") + "-" + name + ".png"; await p.screenshot({ path: path.join(out, f), fullPage: true }); log.push("screenshot " + f); };
  const tab = async t => { await p.click(`.nv[title="${t}"]`); await p.waitForTimeout(250); };
  const adv = async k => { for (let i = 0; i < k; i++) { await p.click("#bar button.big"); await p.waitForTimeout(150); if (await p.locator(".night").count()) { await p.waitForTimeout(1900); if (await p.locator("text=Skip to results").count()) await p.click("text=Skip to results"); if (await p.locator("text=Continue").count()) await p.click("text=Continue"); } } };
  const inbox = async () => { for (let g = 0; g < 10; g++) { const ids = await p.evaluate(() => [...document.querySelectorAll("main button[onclick^='inboxAct(']")].map(b => b.getAttribute("onclick"))); if (!ids.length) break; const pick = ids.find(s => /'(approve|sign|yes|ok|go|help)'/.test(s)) || ids[0]; await p.evaluate(pick); await p.waitForTimeout(80); } };
  for (const [k, st, party] of [["gov", "PA", "Democrat"], ["pres", "OH", "Republican"]]) {
    await p.goto(url); await p.waitForTimeout(300); await p.click(`.usmap path[data-id="${st}"]`); await p.fill('input[maxlength="30"]', k == "gov" ? "Dana Whitfield" : "Alex Moreno"); await p.click(`text=${party}`); await p.fill("#sd", "14").catch(() => { });
    await p.click("text=Begin your career"); await p.waitForTimeout(500); await p.click("text=Got it").catch(() => { });
    await p.evaluate(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('${k}',w,"defeated");G.off=${k == "gov" ? 1 : 2}})()`);
    await adv(1); log.push(k + ": scripted into office"); await tab("Office"); await shot(k + "-office");
    await tab("Executive"); await shot(k + "-executive");
    for (let i = 0; i < 4; i++) { await adv(1); await tab("Office"); await inbox(); }
    await tab("Office"); await shot(k + "-office-after-4-quarters"); await tab("Executive"); await shot(k + "-executive-after-4-quarters");
    await tab("Courts"); await shot(k + "-courts");
    await tab("Laws"); await shot(k + "-laws"); await tab("Press"); await shot(k + "-press");
  }
  fs.writeFileSync(path.join(out, "playtest-log.txt"), log.join("\n") + "\nPAGE ERRORS: " + (errs.length ? errs.join("; ") : "none") + "\n");
  console.log(log.join("\n")); console.log("page errors:", errs.length ? errs : "none"); await b.close();
})();
