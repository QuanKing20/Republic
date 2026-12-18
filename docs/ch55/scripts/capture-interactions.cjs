"use strict";
// CH55 — isolated real-control interactions on the actual extracted V8.4.1 package.
// Each interaction uses a fresh page + fresh fixture so an open drawer cannot block later steps.
// Usage: node docs/ch55/scripts/capture-interactions.cjs <extractedRoot> <outDir>
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || process.env.CH55_ROOT || "");
const out = path.resolve(process.argv[3] || path.join(__dirname, "..", "raw"));
const screensDir = path.join(out, "screens");
fs.mkdirSync(screensDir, { recursive: true });
const FILE_URL = pathToFileURL(path.join(root, "Game", "index.html")).href;
const SPARSE = `newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];G.off=0;syncSeat();G.cap=4;MN.on=0;PRO=null;tab="Office";render();`;
const DENSE = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++) tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();`;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const log = { schema: "republic-ch55-interactions/1", interactions: [], skip: [], errors: [] };
async function open(browser, w, h, state, query = "") {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, offline: true });
  p.setDefaultTimeout(3000);
  p.on("pageerror", e => log.errors.push(`pageerror ${state}-${w}: ${e.message}`));
  p.on("console", m => { if (m.type() === "error") log.errors.push(`console ${state}-${w}: ${m.text().slice(0, 160)}`); });
  p.on("request", r => { if (/^https?:/i.test(r.url())) log.errors.push(`remote: ${r.url()}`); });
  await p.goto(FILE_URL + query); await p.waitForTimeout(350);
  await p.evaluate(expr => { (0, eval)("(function(){" + expr + "})")(); }, state === "dense" ? DENSE : SPARSE);
  await p.waitForTimeout(450);
  return p;
}
async function click(p, loc) {
  const el = loc.first();
  await el.waitFor({ state: "visible", timeout: 2000 });
  await el.evaluate(e => e.scrollIntoView({ block: "center", inline: "center" }));
  await p.waitForTimeout(120);
  await el.click({ timeout: 2500 });
}
async function run(browser, w, h, state, name, prep) {
  const p = await open(browser, w, h, state);
  const id = `${state}-${w}-${name}`;
  try {
    const res = await Promise.race([prep(p), new Promise((_, rej) => setTimeout(() => rej(Error("step timeout")), 12000))]);
    await p.waitForTimeout(250);
    const file = path.join(screensDir, `interaction-${id}.jpg`);
    await p.mouse.move(w - 2, h - 2);
    await p.waitForTimeout(70);
    await p.screenshot({ path: file, type: "jpeg", quality: 90, animations: "disabled" });
    const info = await p.evaluate(() => ({ tab, scroll: (() => { const m = document.querySelector(".shell > .main"); return m ? Math.round(m.scrollTop) : 0; })(), active: document.activeElement ? document.activeElement.tagName : null }));
    log.interactions.push({ id, state, viewport: [w, h], file: path.relative(out, file).replace(/\\/g, "/"), sha256: sha(fs.readFileSync(file)), bytes: fs.statSync(file).size, detail: res || null, ...info });
    console.log("OK", id);
  } catch (e) { log.skip.push({ id, reason: e.message.split("\n")[0].slice(0, 160) }); console.log("SKIP", id, e.message.split("\n")[0]); }
  await p.close();
}
async function shotNamed(p, w, h, file, logId, meta) {
  await p.mouse.move(w - 2, h - 2); await p.waitForTimeout(70);
  await p.screenshot({ path: file, type: "jpeg", quality: 90, animations: "disabled" });
  log.interactions.push({ id: logId, ...meta, file: path.relative(out, file).replace(/\\/g, "/"), sha256: sha(fs.readFileSync(file)), bytes: fs.statSync(file).size });
  console.log("OK", logId);
}
(async () => {
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    for (const [w, h] of [[1440, 900], [1920, 1080]]) {
      for (const state of ["sparse", "dense"]) {
        await run(browser, w, h, state, "people-dossier", async p => { await p.locator('.rail [aria-label="People"]').click(); await p.waitForTimeout(180); await click(p, p.locator(".person-card")); return { opened: await p.locator(".drawer, .dw, [role=dialog]").count() }; });
        await run(browser, w, h, state, "courts-case", async p => { await p.locator('.rail [aria-label="Courts"]').click(); await p.waitForTimeout(180); if (!(await p.locator(".judicial-case button:visible").count())) return { noCase: true }; await click(p, p.locator(".judicial-case button:visible")); return { caseShown: true }; });
        await run(browser, w, h, state, "laws-details", async p => { await p.locator('.rail [aria-label="Laws"]').click(); await p.waitForTimeout(180); const c = p.locator("main details summary:visible"); if (!(await c.count())) return { noDetails: true }; await click(p, c); return { details: await p.locator("main details[open]").count() }; });
        await run(browser, w, h, state, "stories-files", async p => { await p.locator('.rail [aria-label="Stories"]').click(); await p.waitForTimeout(180); const c = p.locator(".side-files>summary:visible"); if (!(await c.count())) return { noSideFiles: true }; await click(p, c); return { open: await p.locator(".side-files[open]").count() }; });
        await run(browser, w, h, state, "draft-analyzed", async p => { await p.locator('.rail [aria-label="Drafting"]').click(); await p.waitForTimeout(180); if (!(await p.locator("#ttl").count())) return { noDraft: true }; await p.fill("#ttl", "Tenant Protection Act"); await p.fill("#tx", "Cap rent increases at 3 percent a year. Protect tenants from retaliation for reporting unsafe housing."); await click(p, p.getByRole("button", { name: /Analyze bill/i })); return { analysis: (await p.locator("#dst").innerText().catch(() => "")).slice(0, 120) }; });
        await run(browser, w, h, state, "exec-cabinet", async p => { await p.locator('.rail [aria-label="Executive"]').click(); await p.waitForTimeout(180); const c = p.locator('.xg button, .xg [role="tab"]').filter({ hasText: /Cabinet room/i }); if (!(await c.count())) return { noCabinetTab: true }; await click(p, c); return { clicked: "Cabinet room" }; });
        await run(browser, w, h, state, "press-poll", async p => { await p.locator('.rail [aria-label="Press"]').click(); await p.waitForTimeout(180); const c = p.locator('[data-mp="poll"]:visible'); if (!(await c.count())) return { noPoll: true }; await click(p, c); return { clicked: "poll" }; });
        await run(browser, w, h, state, "chamber-names", async p => { await p.locator('.rail [aria-label="Chamber"]').click(); await p.waitForTimeout(180); const c = p.locator("main details summary").filter({ hasText: /Names by recorded vote/ }); if (!(await c.count())) return { noNames: true }; await click(p, c); return { opened: await p.locator("main details[open]").count() }; });
        await run(browser, w, h, state, "people-lower", async p => { await p.locator('.rail [aria-label="People"]').click(); await p.waitForTimeout(180); await p.evaluate(() => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = Math.round((m.scrollHeight - m.clientHeight) * 0.75); }); return { scrolled: true }; });
        await run(browser, w, h, state, "designs-dialog", async p => { const c = p.locator('.rail .looks, button[aria-label="Designs"]'); await click(p, c); return { open: await p.locator("#designs[open], dialog[open]").count() }; });
        await run(browser, w, h, state, "save-load-drawer", async p => { const c = p.locator('.rail button[aria-label="Save and load"]'); await click(p, c); return { clicked: "Save and load" }; });
      }
    }
    for (const [w, h] of [[1440, 900], [1920, 1080]]) {
      const p = await open(browser, w, h, "sparse");
      await p.goto(FILE_URL); await p.waitForTimeout(350);
      await p.getByRole("button", { name: /New career/i }).first().click(); await p.waitForTimeout(700);
      await p.locator('[aria-label="Choose portrait 1"]').click(); await p.waitForTimeout(200);
      await p.getByRole("button", { name: /Identity/ }).last().click(); await p.waitForTimeout(600);
      await shotNamed(p, w, h, path.join(screensDir, `creator-identity-${w}.jpg`), `creator-identity-${w}`, { state: "natural", viewport: [w, h] });
      await p.close();
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(out, "interactions.json"), JSON.stringify(log, null, 2) + "\n");
  console.log(JSON.stringify({ interactions: log.interactions.length, skip: log.skip.length, errors: log.errors.length }));
})().catch(e => { console.error(e.stack || e); process.exit(1); });
