"use strict";
// CH64 supplementary real-click probe: governor executive order + state court docket.
// Uses the same labelled synthetic governor start fixture as J3; every action after setup is a real click.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "docs", "ch64");
const URL = pathToFileURL(path.join(ROOT, "dist", "ChamberV84Consolidated", "Game", "index.html")).href + "?ch42=off";
const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const rec = { schema: "republic-ch64-order-probe/1", startedAt: new Date().toISOString(), fixture: "Same labelled synthetic governor start as J3: newGame(WI, R, seed 303, sitting legislator) then G.off=1; syncSeat(); setExec('gov', G.me); G.cap=4. All actions after setup are real Chromium clicks.", actions: [], quarters: [], errors: [], screenshots: [] };
const snap = p => p.evaluate(() => {
  const r = x => x == null || !Number.isFinite(+x) ? x : Math.round(+x * 100) / 100;
  const l = G.off === 1 ? "S" : "F";
  const orders = (G.ex.ord || []).map(o => ({ id: o.id, nm: o.nm, l: o.l, q: o.q, st: o.st, au: r(o.au), bs: o.bs, by: o.by, proc: o.proc || 0 }));
  const cases = (G.ct.cs || []).map(c => ({ id: c.id, nm: c.nm, lv: c.lv, st: c.st, res: c.res || null, src: c.src || null, ord: c.ord || null, q: c.q, due: c.due, sub: c.sub, hist: (c.hist || []).map(h => ({ k: h.k, tier: h.tier, vt: h.vt && h.vt[0] ? { y: h.vt[0].y, n: h.vt[0].n } : null })) }));
  return { q: G.n.q, date: typeof dt === "function" ? dt() : null, cap: G.cap, approval: (() => { try { return r(appr()) } catch (e) { return null } })(), state: G.S[G.home] ? { u: r(G.S[G.home].u), w: r(G.S[G.home].w), res: r(G.S[G.home].res), lawCount: G.S[G.home].lawCount } : null, orders, activeOrders: orders.filter(o => o.st === "active").length, cases, digest: (G.dig || []).slice(0, 4).map(x => x.t) };
});
async function shot(p, name) { const rel = "shots/" + name + ".jpg"; await p.screenshot({ path: path.join(OUT, rel), type: "jpeg", quality: 84, animations: "disabled" }); rec.screenshots.push(rel); }
async function nav(p, label) { const b = p.locator("nav button.nv").filter({ hasText: label }).first(); if (await b.count()) { await b.click(); await p.waitForTimeout(220); } }
async function overlays(p) {
  for (let i = 0; i < 12; i++) {
    const mm = p.locator(".mm button.big"); if (await mm.count()) { rec.moments = rec.moments || []; rec.moments.push(clean(await p.locator(".mm").first().innerText().catch(() => "")).slice(0, 400)); await mm.first().click(); await p.waitForTimeout(160); continue; }
    const skip = p.locator("#election-skip"); if (await skip.count()) { await skip.first().click(); await p.waitForTimeout(280); continue; }
    const cont = p.locator(".broadcast-result button, .nva-result-foot button, .nv-primary, .nvb-final-controls button").filter({ hasText: /Continue/i }); if (await cont.count()) { await cont.first().click(); await p.waitForTimeout(240); continue; }
    break;
  }
}
async function advance(p) {
  await overlays(p);
  const before = await snap(p);
  await p.locator(".cmd button.big").filter({ hasText: /Advance a quarter/i }).first().click();
  await p.waitForTimeout(700); await overlays(p);
  const after = await snap(p);
  rec.actions.push({ action: "advance_quarter", qBefore: before.q, qAfter: after.q, date: after.date, digest: after.digest });
  return after;
}
async function newCareer(p, o) {
  await p.getByRole("button", { name: /New career/i }).first().click(); await p.waitForTimeout(260);
  await p.locator("#pfg button.pfo").first().click(); await p.waitForTimeout(140);
  await p.locator("#wnext").click(); await p.waitForTimeout(200);
  await p.locator("#ng-nm").fill(o.name); await p.waitForTimeout(100);
  await p.locator("#wnext").click(); await p.waitForTimeout(200);
  const pb = p.locator(`[data-g="pa"][data-v="${o.party}"]`); if (await pb.count()) { if (!(await pb.evaluate(e => e.classList.contains("on")))) await pb.click(); }
  await p.waitForTimeout(150); await p.locator("#wnext").click(); await p.waitForTimeout(200);
  const all = ["edu", "hlt", "inf", "wel", "hou"], want = new Set(o.platform);
  for (const k of all) { const b = p.locator(`[data-g="pri"][data-v="${k}"]`); if (!(await b.count())) continue; const on = await b.evaluate(e => e.classList.contains("on")); if (want.has(k) !== on) { await b.click(); await p.waitForTimeout(90); } }
  await p.locator("#wnext").click(); await p.waitForTimeout(200);
  await p.locator(`[data-g="start"][data-v="${o.start}"]`).click(); await p.waitForTimeout(160);
  await p.locator("#ng-st").selectOption(o.state); await p.waitForTimeout(180);
  await p.locator(`[data-g="se"][data-v="${o.seat}"]`).click(); await p.waitForTimeout(160);
  await p.locator("#wnext").click(); await p.waitForTimeout(220);
  await p.locator("#ng-sd").fill(String(o.seed)); await p.waitForTimeout(100);
  await p.locator("#wnext").click(); await p.waitForTimeout(800);
  for (const re of [/Continue to your desk/i, /Continue with \d/i, /Close briefing/i]) { const b = p.getByRole("button", { name: re }).first(); if (await b.count()) { await b.click().catch(() => {}); await p.waitForTimeout(280); break; } }
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  p.on("pageerror", e => rec.errors.push(e.message)); p.on("dialog", d => d.accept());
  try {
    await p.goto(URL); await p.waitForTimeout(350);
    await newCareer(p, { name: "Elena Vasquez", party: "R", platform: ["edu", "inf", "wel"], start: "office", state: "WI", seat: "safe", seed: 303 });
    await p.evaluate(() => { G.intro = 0; G.inbox = G.inbox || []; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; MN.on = 0; tab = "Office"; render(); });
    await p.waitForTimeout(300);
    rec.start = await snap(p);
    await nav(p, "Executive"); await p.waitForTimeout(250);
    // Open the collapsed Executive orders fold with a real click on its summary.
    const sum = p.locator("main.view details > summary").filter({ hasText: /Executive orders/i }).first();
    rec.foldFound = await sum.count();
    if (await sum.count()) { await sum.click(); await p.waitForTimeout(300); }
    rec.ordersPanelText = clean(await p.locator("main.view").innerText()).slice(0, 1800);
    await shot(p, "j3-09-orders-panel");
    const cards = p.locator("main.view .ordc");
    rec.orderCards = [];
    for (let i = 0; i < await cards.count(); i++) rec.orderCards.push(clean(await cards.nth(i).innerText()).slice(0, 320));
    // Sign the first offered order with a real click.
    const sign = p.locator("main.view .ordc button").filter({ hasText: /Sign \(1 slot\)/i }).first();
    if (await sign.count()) {
      const before = await snap(p);
      const cardText = clean(await sign.locator("xpath=ancestor::div[contains(@class,'ordc')][1]").innerText().catch(() => ""));
      await sign.click(); await p.waitForTimeout(450); await overlays(p);
      const after = await snap(p);
      rec.actions.push({ action: "sign_order", q: before.q, card: cardText.slice(0, 420), toast: clean(await p.locator(".toast").first().textContent().catch(() => "")).slice(0, 300), cap: [before.cap, after.cap], ordersBefore: before.orders, ordersAfter: after.orders });
      await shot(p, "j3-10-order-signed");
    } else rec.errors.push("No visible Sign (1 slot) button after opening fold");
    // Play 8 quarters, checking state courts and order status after each.
    for (let step = 0; step < 8; step++) {
      await nav(p, "Office"); await p.waitForTimeout(180);
      await advance(p);
      await nav(p, "Courts"); await p.waitForTimeout(260);
      const wc = p.locator("main.view button").filter({ hasText: /Wisconsin courts/i }).first();
      if (await wc.count()) { await wc.click(); await p.waitForTimeout(260); }
      const courtText = clean(await p.locator("main.view").innerText()).slice(0, 2200);
      const cs = await snap(p);
      const closed = cs.cases.filter(c => c.st === "closed" || c.res);
      if (closed.length && !rec.courtShot) { rec.courtShot = true; await shot(p, "j3-11-state-court-ruling"); }
      await nav(p, "Executive"); await p.waitForTimeout(220);
      const s2 = p.locator("main.view details > summary").filter({ hasText: /Executive orders/i }).first();
      if (await s2.count() && !(await s2.evaluate(e => e.parentElement.open))) { await s2.click(); await p.waitForTimeout(220); }
      const execText = clean(await p.locator("main.view").innerText()).slice(0, 1800);
      const es = await snap(p);
      rec.quarters.push({ step, q: es.q, date: es.date, cap: es.cap, approval: es.approval, state: es.state, orders: es.orders, activeOrders: es.activeOrders, cases: es.cases, courtText, execText, digest: es.digest });
      if (step === 2) await shot(p, "j3-12-orders-after-3q");
      if (step === 7) await shot(p, "j3-13-orders-final");
      fs.writeFileSync(path.join(OUT, "order-probe-evidence.json"), JSON.stringify(rec, null, 2) + "\n");
    }
    rec.end = await snap(p);
    rec.endedAt = new Date().toISOString();
    fs.writeFileSync(path.join(OUT, "order-probe-evidence.json"), JSON.stringify(rec, null, 2) + "\n");
    console.log(JSON.stringify({ errors: rec.errors, actions: rec.actions.length, orders: rec.end.orders, active: rec.end.activeOrders, cases: rec.end.cases.map(c => ({ id: c.id, nm: c.nm, lv: c.lv, st: c.st, res: c.res, ord: c.ord, hist: c.hist })) }, null, 2));
  } finally { fs.writeFileSync(path.join(OUT, "order-probe-evidence.json"), JSON.stringify(rec, null, 2) + "\n"); await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
