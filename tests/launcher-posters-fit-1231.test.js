// The campaign posters on every page: initials cards join the poster look, two people at odds fill their frame, and the bill opened from the desk leads the signing sheets.
const nodeTest = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skipped below, as in the other browser tests */ }
const SKIP = chromium ? false : "playwright is not installed", test = (name, run) => nodeTest(name, { skip: SKIP }, run);
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
let game, browser;
nodeTest.before(async () => { if (SKIP) return; game = start(path.join(__dirname, "../desktop-preview"), { testPort: 30899, desktop: true }); await game.listen(); browser = await chromium.launch(); });
nodeTest.after(async () => { await browser?.close(); game?.server.close(); });
async function open(viewport = { width: 1706, height: 919 }) {
  const p = await browser.newPage({ viewport }), errs = []; p.on("pageerror", e => errs.push(e.message)); p.errs = errs;
  await p.goto(game.origin + "/"); await p.waitForFunction(() => typeof castPlate === "function" && typeof SB !== "undefined" && SB.ready);
  await p.evaluate(() => { startFresh(); newGame({ sd: 7, st: "OH" }); G.intro = 0; MN.on = 0; tab = "People"; render(); });
  return p;
}
// background and ink of every initials card on the page, with the WCAG contrast between them
const plates = p => p.evaluate(() => {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = s => { c.clearRect(0, 0, 1, 1); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
  const lum = v => v.slice(0, 3).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
  return [...document.querySelectorAll("#main-content .pf-plate")].filter(e => e.getClientRects().length && e.querySelector("b")).map(e => {
    const s = getComputedStyle(e), bg = rgb(s.backgroundColor), a = lum(bg), b = lum(rgb(getComputedStyle(e.querySelector("b")).color));
    return { pp: e.dataset.pp || "", solid: bg[3] === 255 && s.backgroundImage === "none", bg: a, ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05) };
  });
});
test("an initials card is a pale poster card with dark, readable initials on every page that shows one", async () => {
  const p = await open(); let seen = 0;
  for (const t of ["People", "Office", "Legislature", "Executive", "Elections"]) {
    await p.evaluate(t => { tab = t; render(); }, t); const L = await plates(p); seen += L.length;
    for (const x of L) { assert.match(x.pp, /^[DRN]$/, t); assert.ok(x.solid && x.bg > .4, `${t}: pale card`); assert.ok(x.ratio >= 4.5, `${t}: ${x.ratio}`); }
  }
  assert.ok(seen >= 10, `cards seen: ${seen}`); assert.deepEqual(p.errs, []); await p.close();
});
test("with the painted portraits chosen, the initials cards keep the dark painted look", async () => {
  const p = await open(); await p.evaluate(() => { ST.pst = "old"; render(); });
  await p.waitForFunction(() => ST.pst === "old" && [...document.querySelectorAll("#main-content .pf-plate")].filter(e => e.getClientRects().length && e.querySelector("b")).length >= 5);
  await p.evaluate(() => document.fonts.ready.then(() => true));
  const L = await plates(p); assert.ok(L.length >= 5); for (const x of L) { assert.equal(x.pp, ""); assert.ok(!(x.solid && x.bg > .4), "dark card"); }
  await p.close();
});
test("two people at odds share their story picture half and half", async () => {
  const p = await open();
  const r = await p.evaluate(() => {
    const [a, b] = members("SH").filter(m => !m.P), d = document.createElement("div"); tab = "Stories"; render();
    d.className = "ch67-face"; d.style.cssText = "position:relative;width:240px;height:240px"; d.innerHTML = `<span class="ch67-pair">${portrait(a, 96)}${portrait(b, 96)}</span>`; document.querySelector("#main-content").append(d);
    const f = d.getBoundingClientRect(); return [...d.querySelector(".ch67-pair").children].map(e => { const q = e.getBoundingClientRect(); return [q.width / f.width, q.height / f.height]; });
  });
  assert.equal(r.length, 2); for (const [w, h] of r) { assert.ok(w > .42 && w <= .51, `width ${w}`); assert.ok(h > .9, `height ${h}`); }
  await p.close();
});
test("with two bills waiting, the one opened from the President's desk is the first sheet, with Sign and Veto on screen", async () => {
  const p = await open();
  await p.evaluate(() => {
    setExec("pres", G.me, "defeated"); G.off = 2; syncSeat(); exStale(); const sp = members("USH").find(m => !m.P);
    for (const i of [0, 1]) { const b = { id: 9000 + i, t: "Test Act " + i, p: parse("Raise the minimum wage by $1.", h0(), true).P, sp: { id: sp.id, p: sp.p, ideo: sp.ideo }, ch: "USH", org: "USH", lvl: "F", st: "exec", ver: {}, pass: { USH: 1, USS: 1 }, hist: [], rc: [], q0: G.n.q }; b.fin = b.p; G.bills.push(b); }
    tab = "Office"; render(); dkSel("b9001");
  });
  // the desk itself holds the signing sheet of the bill picked, with both buttons on screen
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll(".dk-read .sgn")].map(e => e.dataset.bill)), ["9001"]);
  const d = await p.evaluate(() => { const q = document.querySelector(".dk-read .sgn-c").getBoundingClientRect(), f = document.querySelector(".statusbar"); return [q.top, q.bottom, f ? f.getBoundingClientRect().top : innerHeight]; });
  assert.ok(d[0] > 0 && d[1] <= d[2], `on the desk, Sign and Veto at ${d}`);
  await p.evaluate(() => { tab = "Legislature"; CHV = "USH"; G.foc = 9001; render(); });
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll(".lgx-sign .sgn")].map(e => e.dataset.bill)), ["9001", "9000"]);
  const y = await p.evaluate(() => { const q = document.querySelector(".lgx-sign .sgn-c").getBoundingClientRect(), f = document.querySelector(".statusbar"); return [q.top, q.bottom, f ? f.getBoundingClientRect().top : innerHeight]; });
  assert.ok(y[0] > 0 && y[1] <= y[2], `Sign and Veto at ${y}`); assert.deepEqual(p.errs, []); await p.close();
});
