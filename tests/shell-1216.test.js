"use strict";
// Chamber 08 shared shell: functional contract for the two opt-in variants (ST.shell 1 = Ledger, 2 = Dispatch).
// Subjective quality is judged separately from screenshots; these tests only prove behaviour, purity and layout limits.
const test = require("node:test"), assert = require("node:assert");
const { chromium, open, SIZES } = require("../tools/qa/shell-1216/lib.cjs");
let browser;
test.before(async () => { browser = await chromium.launch({ args: ["--allow-file-access-from-files"] }); });
test.after(async () => { await browser.close(); });

test("default shell is untouched: no variant attribute, no decision chip, original button text", async () => {
  const { p } = await open(browser, "legislator", 0);
  const r = await p.evaluate(() => ({ a: document.body.dataset.shell || null, dec: !!document.querySelector("#bar .dec"), year: document.querySelector("#bar button.s").textContent, sel: document.getElementById("shell-sel")?.value }));
  assert.strictEqual(r.a, null); assert.strictEqual(r.dec, false); assert.strictEqual(r.year, "Advance a year"); await p.close();
});

for (const v of [1, 2]) test(`variant ${v}: every tab renders, state and random stream are untouched by rendering`, async () => {
  const { p } = await open(browser, "governor", v);
  const r = await p.evaluate(() => {
    const out = { bad: [], tabs: 0 }, g0 = JSON.stringify(G), r0 = R;
    for (const t of TABS) { tab = t[0]; PRO = null; try { render(); out.tabs++; if (!document.querySelector(".rail .nv.on")) out.bad.push("no active " + t[0]); } catch (e) { out.bad.push(t[0] + ":" + e.message); } }
    out.same = JSON.stringify(G) === g0; out.rnd = R === r0; out.navItems = document.querySelectorAll(".rail nav .nv").length; return out;
  });
  assert.deepStrictEqual(r.bad, []); assert.strictEqual(r.tabs, 15); assert.strictEqual(r.navItems, 15); assert.ok(r.same, "G changed during render"); assert.ok(r.rnd, "rnd consumed during render");
  assert.deepStrictEqual(p.errors, []); await p.close();
});

for (const v of [1, 2]) test(`variant ${v}: keyboard shortcuts, tab order, advance and decision button work`, async () => {
  const { p } = await open(browser, "legislator", v);
  await p.keyboard.press("5"); assert.strictEqual(await p.evaluate(() => tab), "Legislature");
  await p.keyboard.press("]"); assert.strictEqual(await p.evaluate(() => tab), "Draft");
  await p.keyboard.press("1"); assert.strictEqual(await p.evaluate(() => tab), "Office");
  // the rail comes before the status strip and the main content in tab order; the skip link stays first
  const order = await p.evaluate(() => { const f = [...document.querySelectorAll("a,button,[tabindex='0']")].filter(e => e.getBoundingClientRect().width); const idx = s => f.findIndex(e => e.matches(s) || e.closest(s)); return { skip: idx(".skip-link"), rail: idx(".rail"), cmd: idx("#bar") } });
  assert.ok(order.skip < order.rail); assert.ok(order.rail < order.cmd);
  const q0 = await p.evaluate(() => G.n.q); await p.keyboard.press("n"); await p.waitForTimeout(200);
  assert.ok(await p.evaluate(q => G.n.q > q, q0), "N did not advance a quarter");
  const dec = await p.evaluate(() => { const d = document.querySelector("#bar .dec"); return d && { label: d.getAttribute("aria-label"), n: +d.querySelector("b").textContent, open: officeWork().total } });
  assert.ok(dec && dec.label && dec.n === dec.open, "decision chip must mirror the desk count");
  await p.click("#bar .dec"); assert.strictEqual(await p.evaluate(() => tab), "Office"); await p.close();
});

for (const v of [1, 2]) test(`variant ${v}: rail, strip and time controls fit at four desktop sizes and three roles`, async () => {
  for (const role of ["citizen", "governor", "president"]) for (const sz of Object.keys(SIZES)) {
    const { p } = await open(browser, role, v, SIZES[sz]);
    const m = await p.evaluate(() => {
      const R = s => document.querySelector(s).getBoundingClientRect(), vh = innerHeight, vw = innerWidth, bar = R("#bar"), rib = R(".dossier-ribbon");
      const tiny = [...document.querySelectorAll(".rail *,.dossier-ribbon *,#bar *")].filter(e => !e.children.length && e.textContent.trim() && e.getBoundingClientRect().width > 0 && parseFloat(getComputedStyle(e).fontSize) * (+getComputedStyle(document.body).zoom || 1) < 11.9 && !e.matches(".ng")).map(e => e.textContent.trim());
      const btn = [...document.querySelectorAll("#bar button")].map(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= vw && r.top >= 0 && r.bottom <= vh });
      const zz = +getComputedStyle(document.body).zoom || 1; return { chrome: (rib.height + (bar.top > vh / 2 ? bar.height : 0)) / zz, tiny, btn, overflow: document.documentElement.scrollWidth > vw + 1, navFit: [...document.querySelectorAll(".rail .nv")].every(e => e.getBoundingClientRect().bottom <= vh + 1) };
    });
    assert.ok(m.chrome <= 110, `${role} ${sz} chrome ${m.chrome}`); assert.deepStrictEqual(m.tiny, [], `${role} ${sz} small text`); assert.ok(m.btn.every(Boolean), `${role} ${sz} control off-screen`); assert.ok(!m.overflow && m.navFit, `${role} ${sz} overflow`);
    await p.close();
  }
});

for (const v of [1, 2]) test(`variant ${v}: interface scale 125 percent and 150 percent keep every control reachable`, async () => {
  for (const sc of [125, 150]) {
    const { p } = await open(browser, "governor", v, [1920, 1080]); await p.evaluate(sc => stSet("sc", sc), sc); await p.waitForTimeout(300);
    const m = await p.evaluate(() => [...document.querySelectorAll("#bar button")].map(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && (e === b || b.contains(e)) && r.width > 20 }));
    assert.ok(m.length >= 2 && m.every(Boolean), `scale ${sc}: ${JSON.stringify(m)}`); await p.close();
  }
});

test("shell choice persists in settings and switching back restores the original shell", async () => {
  const { p } = await open(browser, "legislator", 0);
  await p.evaluate(() => { mnGo("set"); }); await p.selectOption("#shell-sel", "2");
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem("rpsSet")).shell), 2);
  await p.evaluate(() => { mnClose(); }); await p.waitForTimeout(200);
  assert.strictEqual(await p.evaluate(() => document.body.dataset.shell), "b");
  await p.evaluate(() => { stSet("shell", 0); }); assert.strictEqual(await p.evaluate(() => document.body.dataset.shell || null), null); await p.close();
});
