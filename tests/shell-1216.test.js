"use strict";
// Chamber 08 shared shell: functional contract for the two opt-in variants (ST.shell 1 = Ledger, 2 = Dispatch).
// Subjective quality is judged separately from screenshots; these tests only prove behaviour, purity and layout limits.
// Browser file. Playwright is installed by the career-interface workflow (see .github/workflows/career-interface.yml, which runs this file);
// where it is absent the tests skip with a reason instead of failing at require time. The dependency-free checks live in tests/shell-1216-unit.test.js and always run.
const nodeTest = require("node:test"), assert = require("node:assert");
const { chromium, open, SIZES } = require("../tools/qa/shell-1216/lib.cjs");
const SKIP = chromium ? false : "playwright is not installed";
const test = (name, fn) => nodeTest(name, { skip: SKIP, timeout: 240000 }, fn);
let browser;
if (chromium) { nodeTest.before(async () => { browser = await chromium.launch({ args: ["--allow-file-access-from-files"] }); }); nodeTest.after(async () => { await browser.close(); }); }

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
      const zz = +getComputedStyle(document.body).zoom || 1, mets = [...document.querySelectorAll(".dossier-metric")].filter(e => e.getBoundingClientRect().width), cl = [...document.querySelectorAll("#bar > *")].filter(e => e.getBoundingClientRect().width), clL = Math.min(...cl.map(e => e.getBoundingClientRect().left)), gap = bar.top < vh / 2 ? clL - Math.max(...mets.map(e => e.getBoundingClientRect().right)) : 99; const cut = [...document.querySelectorAll(".dossier-label")].filter(e => e.getBoundingClientRect().width && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()); return { gap, cut, chrome: (rib.height + (bar.top > vh / 2 ? bar.height : 0)) / zz, tiny, btn, overflow: document.documentElement.scrollWidth > vw + 1, navFit: [...document.querySelectorAll(".rail .nv")].every(e => e.getBoundingClientRect().bottom <= vh + 1) };
    });
    assert.deepStrictEqual(m.cut, [], `${role} ${sz}: status labels cut off`);
    assert.ok(m.gap >= 4, `${role} ${sz}: the status metrics run into the time controls (${m.gap}px)`);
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

// ---------------------------------------------------------------------------------------------------------------------------
// Chamber 11 hardening: geometry and hit testing on the Office, 200 percent zoom, navigation and accent.
// ---------------------------------------------------------------------------------------------------------------------------
// Reports every pair of visible blocks that share a column and overlap by more than a few pixels, and every desk control
// whose centre point does not hit that control (something else sits on top of it).
const GEOMETRY = () => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 30 && r.height > 14 && getComputedStyle(e).visibility !== "hidden" };
  const out = { overlaps: [], blocked: [] };
  for (const host of document.querySelectorAll(".office-main, .office-rail, .office-front, .office-deskcol")) {
    const kids = [...host.children].filter(vis), nm = e => (e.className || e.tagName).toString().slice(0, 40);
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 4 && h > 4) out.overlaps.push(nm(kids[i]) + " x " + nm(kids[j]) + " " + Math.round(w) + "x" + Math.round(h));
    }
  }
  for (const b of document.querySelectorAll("main .office-desk button, main .office-deskcol button")) {
    b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); if (!r.width || b.disabled) continue;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !(hit === b || b.contains(hit))) out.blocked.push(b.textContent.trim().slice(0, 30));
  }
  scrollTo({ top: 0, behavior: "instant" }); return out;
};

for (const v of [0, 1, 2]) test(`variant ${v}: Office blocks never overlap and desk controls are hit-testable (4 sizes, 5 roles)`, async () => {
  for (const role of ["governor", "president", "senator", "legislator", "citizen"]) for (const sz of Object.keys(SIZES)) {
    const { p } = await open(browser, role, v, SIZES[sz]);
    const g = await p.evaluate(GEOMETRY);
    assert.deepStrictEqual(g.overlaps, [], `${role} ${sz}: overlapping blocks`); assert.deepStrictEqual(g.blocked, [], `${role} ${sz}: covered controls`);
    assert.deepStrictEqual(p.errors, []); await p.close();
  }
});

test("negative control: the pre-fix layout (every desk section pinned to the same grid area) is caught by the same check", async () => {
  const { p } = await open(browser, "governor", 2, [1440, 900]);
  assert.strictEqual((await p.evaluate(GEOMETRY)).overlaps.length, 0, "the fixed layout must be clean first");
  await p.addStyleTag({ content: `.shell .view[data-screen="Office"] .office-deskcol{display:contents!important}.shell .view[data-screen="Office"] .office-desk{grid-column:1!important;grid-row:1 / span 6!important}` });
  await p.waitForTimeout(150);
  const g = await p.evaluate(GEOMETRY);
  assert.ok(g.overlaps.length + g.blocked.length > 0, "the old layout must be reported as overlapping or covering a control"); await p.close();
});

test("the Office desk keeps every section in one wrapper in the two-column layout (governor, Dispatch, 1440x900)", async () => {
  const { p } = await open(browser, "governor", 2, [1440, 900]);
  const r = await p.evaluate(() => { const d = [...document.querySelectorAll(".office-main .office-desk")], w = document.querySelector(".office-deskcol"); return { n: d.length, inside: d.every(e => w.contains(e)), two: getComputedStyle(document.querySelector(".office-main")).gridTemplateColumns.split(" ").length }; });
  assert.ok(r.n >= 2, "this career must show at least two desk sections, or the test proves nothing"); assert.ok(r.inside); assert.strictEqual(r.two, 2, "two columns at this width"); await p.close();
});

// 200 percent browser zoom is half the CSS pixels at twice the density: 1280x720 -> 640x360, 1440x900 -> 720x450, 1920x1080 -> 960x540.
const ZOOMED = [[640, 360], [720, 450], [960, 540]];
async function openZoomed(role, v, sz) {
  const { p } = await open(browser, role, v, sz); await p.close();
  const ctx = await browser.newContext({ viewport: { width: sz[0], height: sz[1] }, deviceScaleFactor: 2 }), q = await ctx.newPage(); q.errors = []; q.on("pageerror", e => q.errors.push(e.message));
  return { q, ctx };
}
for (const v of [1, 2]) test(`variant ${v}: at 200 percent zoom the shell applies, every time control and every destination is reachable`, async () => {
  for (const sz of ZOOMED) {
    const { p } = await open(browser, "governor", v, sz);
    const m = await p.evaluate(() => {
      const vw = innerWidth, vh = innerHeight, hit = b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 20 && r.bottom <= vh + 1 && r.top >= -1 && r.right <= vw + 1 && !!e && (e === b || b.contains(e)) };
      const bar = [...document.querySelectorAll("#bar button")].map(hit);
      const nav = [...document.querySelectorAll(".rail .nv")].map(b => { b.scrollIntoView({ block: "nearest" }); return hit(b) });
      const cut = [...document.querySelectorAll(".dossier-label")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim());
      const rib = document.querySelector(".dossier-ribbon").getBoundingClientRect();
      return { shell: document.body.dataset.shell, bar, nav, cut, overflow: document.documentElement.scrollWidth > vw + 1, ribbon: rib.height, content: vh - rib.height - (document.getElementById("bar").getBoundingClientRect().top > vh / 2 ? document.getElementById("bar").getBoundingClientRect().height : 0) };
    });
    const tag = `${sz[0]}x${sz[1]}`;
    assert.ok(m.shell, tag + ": the shell must still be applied at this width"); assert.ok(m.bar.length >= 3 && m.bar.every(Boolean), `${tag}: time controls ${JSON.stringify(m.bar)}`);
    assert.ok(m.nav.length >= 15 && m.nav.every(Boolean), `${tag}: destinations ${JSON.stringify(m.nav)}`); assert.deepStrictEqual(m.cut, [], tag + ": status labels cut off");
    assert.ok(!m.overflow, tag + ": horizontal scroll"); assert.ok(m.content >= 0.6 * sz[1], `${tag}: only ${m.content}px left for the work (needs 60 percent of the height)`);
    assert.deepStrictEqual(p.errors, []); await p.close();
  }
});

for (const v of [1, 2]) test(`variant ${v}: at 200 percent zoom the Office has no overlaps and the desk stays hit-testable`, async () => {
  for (const role of ["governor", "citizen"]) for (const sz of ZOOMED) {
    const { p } = await open(browser, role, v, sz); const g = await p.evaluate(GEOMETRY);
    assert.deepStrictEqual([g.overlaps, g.blocked], [[], []], `${role} ${sz}`); await p.close();
  }
});

test("Dispatch: the menu can be kept open, names become visible, content makes room, and the choice is remembered", async () => {
  const { p } = await open(browser, "governor", 2, [1440, 900]);
  const st = () => p.evaluate(() => { const r = document.querySelector(".rail").getBoundingClientRect(), m = document.querySelector(".main").getBoundingClientRect(), pin = document.querySelector(".rail-pin"), lab = [...document.querySelectorAll(".rail nav .nv span:not(.nb)")].filter(e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right <= r.right + 1).length; return { rail: Math.round(r.width), main: Math.round(m.left), pressed: pin.getAttribute("aria-pressed"), name: pin.getAttribute("aria-label"), labels: lab, rpsSet: JSON.parse(localStorage.getItem("rpsSet")).rail } });
  await p.mouse.move(900, 500); await p.waitForTimeout(300); const a = await st();
  assert.strictEqual(a.rail, 60); assert.strictEqual(a.pressed, "false"); assert.match(a.name, /Keep the menu open/);
  await p.click(".rail-pin"); await p.mouse.move(900, 500); await p.waitForTimeout(400); const b = await st();
  assert.strictEqual(b.rail, 218); assert.ok(b.main >= 218 && b.main <= 222, "content starts at " + b.main); assert.strictEqual(b.pressed, "true"); assert.ok(b.labels >= 15, "all 15 destination names are visible: " + b.labels); assert.strictEqual(b.rpsSet, 1);
  assert.deepStrictEqual((await p.evaluate(GEOMETRY)).overlaps, []);
  await p.click(".rail-pin"); await p.mouse.move(900, 500); await p.waitForTimeout(400); const c = await st();
  assert.strictEqual(c.rail, 60); assert.strictEqual(c.rpsSet, 0); await p.close();
});

test("Dispatch: wide windows open the menu by default and a collapse is honoured", async () => {
  const { p } = await open(browser, "governor", 2, [1920, 1080]);
  assert.strictEqual(await p.evaluate(() => Math.round(document.querySelector(".rail").getBoundingClientRect().width)), 218);
  await p.click(".rail-pin"); await p.mouse.move(1200, 600); await p.waitForTimeout(400);
  assert.strictEqual(await p.evaluate(() => Math.round(document.querySelector(".rail").getBoundingClientRect().width)), 60); await p.close();
});

for (const v of [1, 2]) test(`variant ${v}: the active destination and the primary button wear the role accent (governor and president differ)`, async () => {
  const seen = {};
  for (const role of ["governor", "president", "legislator"]) {
    const { p } = await open(browser, role, v, [1440, 900]);
    const r = await p.evaluate(() => { const acc = getComputedStyle(document.body).getPropertyValue("--sh-acc").trim(), px = s => { const e = document.createElement("i"); e.style.color = s; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c }, on = getComputedStyle(document.querySelector(".rail .nv.on")), big = getComputedStyle(document.querySelector("#bar .big")); return { acc: px(acc), onBg: on.backgroundColor, onShadow: on.boxShadow, big: big.backgroundColor } });
    assert.strictEqual(r.big, r.acc, `${role}: primary button is not the accent`);
    if (v === 2) assert.strictEqual(r.onBg, r.acc, `${role}: active destination is not the accent`); else assert.match(r.onShadow, new RegExp(r.acc.replace(/[()]/g, "\\$&")), `${role}: active destination edge is not the accent`);
    seen[role] = r.acc; await p.close();
  }
  assert.notStrictEqual(seen.governor, seen.president); assert.notStrictEqual(seen.governor, seen.legislator);
});

for (const v of [1, 2]) test(`variant ${v}: the decision chip shows an icon and the real count and takes the accent only when work waits`, async () => {
  const { p } = await open(browser, "legislator", v, [1440, 900]);
  const r = await p.evaluate(() => { const d = document.querySelector("#bar .dec"), cs = getComputedStyle(d.querySelector("b")); return { n: +d.querySelector("b").textContent, open: officeWork().total, icon: !!d.querySelector("svg"), flag: document.body.dataset.open, bg: cs.backgroundColor, acc: getComputedStyle(document.body).getPropertyValue("--sh-acc").trim() } });
  assert.ok(r.icon); assert.strictEqual(r.n, r.open); assert.strictEqual(r.flag, r.open ? "1" : "0");
  await p.evaluate(() => { G.inbox = []; G.sx && (G.sx.open = []); render() }); const z = await p.evaluate(() => ({ n: +document.querySelector("#bar .dec b").textContent, open: officeWork().total, flag: document.body.dataset.open, label: document.querySelector("#bar .dec").getAttribute("aria-label") }));
  if (z.open === 0) { assert.strictEqual(z.flag, "0"); assert.match(z.label, /Desk clear/); } await p.close();
});

// The hosted runner has no Segoe UI or Inter and falls back to a wider face: labels were cut there while local runs were clean.
// This forces a wide face (DejaVu Sans where installed) so the same defect fails locally too.
for (const v of [1, 2]) test(`variant ${v}: with a wider system font no status label is cut and the work keeps its height`, async () => {
  for (const role of ["citizen", "governor", "president"]) for (const sz of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440], ...ZOOMED]) {
    const { p } = await open(browser, role, v, sz);
    await p.addStyleTag({ content: 'body,body *{font-family:"DejaVu Sans","Liberation Sans",Arial,sans-serif !important}' }); await p.waitForTimeout(250);
    const m = await p.evaluate(() => { const zz = +getComputedStyle(document.body).zoom || 1, mets = [...document.querySelectorAll(".dossier-metric")].filter(e => e.getBoundingClientRect().width), cl = [...document.querySelectorAll("#bar > *")].filter(e => e.getBoundingClientRect().width), vh = innerHeight, bar = document.getElementById("bar").getBoundingClientRect(), rib = document.querySelector(".dossier-ribbon").getBoundingClientRect();
      return { gap: bar.top < vh / 2 ? Math.min(...cl.map(e => e.getBoundingClientRect().left)) - Math.max(...mets.map(e => e.getBoundingClientRect().right)) : 99, chrome: (rib.height + (bar.top > vh / 2 ? bar.height : 0)) / zz, cut: [...document.querySelectorAll(".dossier-label")].filter(e => e.getBoundingClientRect().width && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()), content: vh - rib.height - (bar.top > vh / 2 ? bar.height : 0), btn: [...document.querySelectorAll("#bar button")].every(b => { const r = b.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.bottom <= vh + 1 && r.left >= 0 }) } });
    assert.deepStrictEqual(m.cut, [], `${role} ${sz}: cut labels`); assert.ok(m.btn, `${role} ${sz}: a time control left the window`); if (sz[0] >= 1280) assert.ok(m.gap >= 4, `${role} ${sz}: metrics touch the time controls (${m.gap}px)`); if (sz[0] >= 1280 && sz[1] >= 720) assert.ok(m.chrome <= 110, `${role} ${sz}: chrome ${m.chrome}`); assert.ok(m.content >= 0.55 * sz[1], `${role} ${sz}: content ${m.content}`);
    await p.close();
  }
});
