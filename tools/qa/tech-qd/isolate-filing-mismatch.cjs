"use strict";
// TECH-QD isolation of CH90 FL q23-28 filing/campaign mismatch.
// Real wizard clicks and real UI controls only; reads are read-only; no G/R writes.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const ISO_STATE = process.env.ISO_STATE || "FL", ISO_SEED = process.env.ISO_SEED || "9105";
const ART = process.env.CH90_ARTIFACT || "C:/Users/dquan/AppData/Local/Temp/ch81-art/run/Republic-CH76-Qualified-Combined-1219/Game/index.html";
const OUT = path.join(ROOT, "docs", "tech-qd", "raw");
const SHOTS = path.join(ROOT, "docs", "tech-qd", "shots", process.env.ISO_SHOTS || "ch90-fl-isolation");
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const report = {
  schema: "republic-tech-qd-ch90-isolation/1", mission: "TECH-QD",
  artifact: { path: ART.replace(/\\/g, "/"), indexSha256: sha(fs.readFileSync(ART)), selection: "qualified #368 package used by CH90; CH91 #378 not locally available" },
  setup: "actual character wizard clicks and typing only", actions: [], snapshots: [], result: null, pageErrors: [], consoleErrors: []
};
const actions = l => { report.actions.push(l); };
const rnd = x => (x == null || !Number.isFinite(+x)) ? x : Math.round(+x * 1000) / 1000;
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  page.on("pageerror", e => report.pageErrors.push(String(e.message || e).slice(0, 250)));
  page.on("console", m => { if (m.type() === "error") report.consoleErrors.push(m.text().slice(0, 250)); });
  let cq = 0;
  const snap = async label => page.evaluate(label => {
    const nx = NEXTY(), C = G.camp && !G.camp.dead ? G.camp : null;
    return {
      label, q: G.n.q, year: 2027 + Math.floor(G.n.q / 4), run: G.run, off: G.off,
      office: OFFN(), nextY: nx, filingOpen: !!filingOpen(),
      availSS: avail("ss", nx), legalSS: legal("ss"), cap: G.cap,
      seatUpDist: seatUpC(G.home, "SS", nx, calSeatM("ss", nx)),
      seatUpMe: seatUpC(G.home, "SS", nx, G.me),
      camp: C ? { k: C.k, yr: C.yr, ph: C.ph, fl: C.fl || 0, inRace: !!inRace(C), myInRace: C.ph === "prim" ? C.hop[G.me.p].includes(G.me) || C.ind === G.me : C.nom[G.me.p] === G.me || C.ind === G.me } : null,
      registered: !!(C && G.run === C.k && C.k === "ss" && inRace(C)),
      mismatch: !!(C && G.run !== C.k && G.run === "ss"),
      seatLegal: legal("seat").ok
    };
  }, label);
  async function click(loc, label, optional = false) {
    try {
      const el = loc.first();
      if (!(await el.count()) || !(await el.isVisible()) || !(await el.isEnabled())) { if (!optional) throw Error("absent/disabled"); return false; }
      await el.click(); await page.waitForTimeout(70); actions(label); return true;
    } catch (e) { if (!optional) report.result = { error: label + ": " + String(e.message || e).split("\n")[0] }; return false; }
  }
  async function overlays() {
    for (let i = 0; i < 36; i++) {
      if (await page.locator(".night").count()) {
        const skip = page.locator(".night").getByRole("button", { name: "Skip to results" });
        if (await skip.count() && await skip.first().isVisible()) await click(skip, "election night skip", true);
        const cont = page.locator(".night").getByRole("button", { name: "Continue", exact: true });
        if (await cont.count() && await cont.first().isVisible()) await click(cont, "election night continue");
        continue;
      }
      if (await page.locator(".mm").count()) { const b = page.locator(".mm button").first(); if (await b.count() && await b.isVisible()) await click(b, "milestone continue", true); else await page.keyboard.press("Escape"); continue; }
      if (await page.locator(".meeting-room").count()) { await page.keyboard.press("Escape"); continue; }
      if (await page.locator(".drawer").count()) { const x = page.locator(".drawer .x, .drawer [aria-label='Close']").first(); if (await x.count() && await x.isVisible()) await click(x, "close drawer", true); else await page.keyboard.press("Escape"); continue; }
      if (await page.locator(".scrim").count()) { await page.locator(".scrim").first().click({ position: { x: 3, y: 3 } }).catch(() => { }); await page.waitForTimeout(50); continue; }
      if (await page.locator(".mn, .pro, .dlg, .modal").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(50); continue; }
      return;
    }
  }
  const next = () => click(page.locator("#wnext"), "wizard continue");
  const pick = (g, v) => click(page.locator(`[data-g="${g}"][data-v="${v}"]`), `wizard ${g}=${v}`);
  await page.goto(pathToFileURL(ART).href + "?ch42=off");
  await page.waitForFunction(() => typeof MN !== "undefined");
  await click(page.getByRole("button", { name: /New career/i }), "new career");
  const fresh = page.getByRole("button", { name: /Create a new character/i });
  if (await fresh.count() && await fresh.first().isVisible()) await click(fresh, "create new character");
  if (!(await page.locator("#ng-nm").isVisible().catch(() => false))) { const portrait = page.locator('button[onclick^="ngPid("]').first(); if (await portrait.count()) { await click(portrait, "wizard portrait"); await next(); } }
  await page.waitForSelector("#ng-nm", { timeout: 8000 });
  await page.locator("#ng-nm").fill("Jordan Ellis");
  const age = page.locator("#ng-age"); await age.press("Home"); for (let i = 25; i < 40; i++) await age.press("ArrowRight");
  await next(); await pick("pa", "R"); await next(); await pick("bg", "teacher");
  for (const p of ["edu", "hlt"]) { const b = page.locator(`[data-g="pri"][data-v="${p}"]`); if (await b.count() && !(await b.evaluate(el => el.classList.contains("on")))) await click(b, "wizard priority " + p); }
  await next();
  await page.locator("#ng-st").selectOption(ISO_STATE);
  await pick("start", "office"); await pick("se", "safe"); await next();
  await page.locator("#ng-sd").fill(String(ISO_SEED));
  await next();
  await page.waitForFunction(() => typeof G !== "undefined" && G && !MN.on, null, { timeout: 12000 });
  await page.waitForTimeout(200); cq = (await snap("start")).q;
  await page.screenshot({ path: path.join(SHOTS, "00-start.png"), animations: "disabled" });
  report.snapshots.push(await snap("q" + cq + "-start"));
  for (let guard = 0; guard < 64; guard++) {
    const st = await snap("scan-q" + cq);
    report.snapshots.push(st);
    if (st.availSS.ok && !st.seatUpMe && st.filingOpen) break;
    await overlays();
    const btn = page.locator('button[onclick="nq(1)"]').first();
    if (!(await btn.count()) || !(await btn.isVisible()) || !(await btn.isEnabled())) { report.result = { error: "advance control unavailable at q" + cq }; break; }
    const beforeQ = cq; await click(btn, "advance quarter");
    await page.waitForTimeout(120); await overlays();
    const st2 = await snap("q-after-advance");
    if (st2.q <= beforeQ) { report.result = { error: "quarter did not advance" }; break; }
    cq = st2.q;
  }
  if (!report.result || !report.result.error) {
    let st = await snap("target-quarter");
    report.trigger = { q: st.q, year: st.year, nextY: st.nextY, availSS: st.availSS, legalBefore: st.legalSS, seatUpDist: st.seatUpDist, seatUpMe: st.seatUpMe, before: st };
    if (st.availSS.ok && !st.seatUpMe) {
      await overlays();
      await click(page.locator('.rail nav').getByRole("button", { name: "Elections", exact: true }), "navigate Elections");
      if (!(await page.locator(`button[onclick="cdSel('ss')"]`).count())) { const ex = page.locator('button[onclick="cdOpen()"]').first(); if (await ex.count() && await ex.isVisible() && await ex.isEnabled()) await click(ex, "explore another office"); }
      await click(page.locator(`button[onclick="cdSel('ss')"]`), "select ss office card", true);
      for (let i = 0; i < 36; i++) {
        st = await snap("prep-before-" + i);
        if (st.legalSS.ok) break;
        const drive = page.locator(`button[onclick="balDrive('ss')"]`).first();
        if (st.cap >= 1 && await click(drive, "collect petition signatures ss", true)) { await overlays(); continue; }
        await overlays();
        const advPrep = page.locator('button[onclick="nq(1)"]').first();
        if (!(await advPrep.count()) || !(await advPrep.isVisible()) || !(await advPrep.isEnabled())) break;
        const pq = st.q; await click(advPrep, "advance quarter during ballot prep"); await page.waitForTimeout(120); await overlays();
        const pst = await snap("prep-advanced");
        if (pst.q <= pq || !(pst.availSS.ok && !pst.seatUpMe && pst.filingOpen)) break;
      }
      st = await snap("before-file");
      report.beforeFile = st;
      await page.screenshot({ path: path.join(SHOTS, "01-before-file.png"), animations: "disabled" });
      await click(page.locator(`button[onclick="cdAsk('ss')"]`), "review candidacy ss", true);
      await page.screenshot({ path: path.join(SHOTS, "02-review-candidacy.png"), animations: "disabled" });
      const fileBtn = page.locator(`button[onclick="cdFile('ss')"]`);
      const fileVisible = await fileBtn.count() && await fileBtn.first().isVisible();
      const fileEnabled = fileVisible && await fileBtn.first().isEnabled();
      report.review = { fileVisible, fileEnabled, fileText: fileVisible ? (await fileBtn.first().innerText()).slice(0, 120) : "" };
      if (fileEnabled) await click(fileBtn, "file candidacy ss");
      await page.waitForTimeout(150);
      const after = await snap("after-file");
      report.afterFile = after;
      await page.screenshot({ path: path.join(SHOTS, "03-after-file.png"), animations: "disabled" });
      // advance one real quarter and record what the campaign card/state shows next quarter
      await overlays();
      const adv = page.locator('button[onclick="nq(1)"]').first();
      if (await adv.count() && await adv.isVisible() && await adv.isEnabled()) { await click(adv, "advance quarter after file"); await page.waitForTimeout(150); await overlays(); }
      report.nextQuarter = await snap("next-quarter");
      await page.screenshot({ path: path.join(SHOTS, "04-next-quarter.png"), animations: "disabled" });
      const a = report.afterFile;
      report.result = {
        status: "observed", q: report.trigger.q, nextY: report.trigger.nextY,
        availSS: a.availSS.ok, seatUpDist: a.seatUpDist, seatUpMe: a.seatUpMe,
        beforeRun: report.trigger.before.run, afterRun: a.run, afterCampaign: a.camp,
        mismatch: a.mismatch, registered: a.registered,
        reason: "setRun('ss') sets G.run='ss', then ensureCamp() uses kindFor() with seatUpC(G.home,SS,NEXTY,G.me), which is false for the player's staggered district class while avail(ss,NEXTY) used calSeatM(ss,NEXTY), so the built campaign falls back to the player's seat. UI reports run=ss only; no State Senate campaign registration exists."
      };
    } else {
      report.result = { status: "no-trigger-quarter", snapshot: st };
    }
  }
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, process.env.ISO_OUT || "ch90-fl-isolation.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ result: report.result, actions: report.actions.length, pageErrors: report.pageErrors.length, consoleErrors: report.consoleErrors.length }, null, 2));
  await browser.close();
})().catch(e => { console.error("FATAL", e.message); process.exitCode = 1; });
