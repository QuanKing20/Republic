"use strict";
// 2027-01-02, build 24f9b00dd: in a 1138 by 613 window the first person on the title stood over the right end of New career and Load career, and the see-through edge of that picture took the press.
// Every button on every page before the first day is pressed here along its whole width, in six windows, with no saves and with a saved career.
const test = require("node:test"), assert = require("node:assert/strict"); let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const { openLauncher } = require("./helpers/launcher");
const SIZES = [[1138, 613], [1280, 720], [1440, 900], [1706, 919], [778, 745], [1024, 700]];
// the buttons whose face is not theirs to press somewhere along three lines across them; what a scrolling box hides does not count
const covered = p => p.evaluate(() => { const out = []; let seen = 0;
  const top = document.querySelector("#st-arr") || document; for (const e of top.querySelectorAll("button,a[href],summary,select,input:not([type=hidden]):not([type=file])")) { const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (r.width < 8 || r.height < 8 || c.visibility === "hidden" || c.pointerEvents === "none" || +c.opacity === 0 || e.disabled || e.closest("[aria-hidden=true],[inert]") || (e.tagName !== "SUMMARY" && e.closest("details:not([open])"))) continue;
    let [l, t, R, b] = [r.left, r.top, r.right, r.bottom]; for (let a = e.parentElement; a; a = a.parentElement) { const k = getComputedStyle(a); if (k.overflowX !== "visible" || k.overflowY !== "visible") { const q = a.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); b = Math.min(b, q.bottom); } }
    t = Math.max(t, 0); b = Math.min(b, innerHeight); if (b - t < 8 || R - l < 8) continue; seen++; let bad = 0, n = 0, who = "";
    for (const f of [.3, .5, .7]) for (let x = l + 5; x < R - 4; x += 6) { const h = document.elementFromPoint(x, t + (b - t) * f); n++; if (!h || !(e.contains(h) || (e.matches(".pr-pp") && h.closest(".op-act")) /* a starter's button reaches up behind the two main ones, which rightly come first */ || (e.id && h.closest("label")?.htmlFor === e.id) || h.closest("label")?.contains(e))) { bad++; who = h ? h.tagName + "." + h.getAttribute("class") : "nothing"; } }
    if (bad) out.push(`${(e.textContent.trim() || e.getAttribute("aria-label") || e.id || e.tagName).slice(0, 30)} ${Math.round(100 * bad / n)}% under ${who}`); }
  return { out, seen }; });
test("no person or picture stands over a button before the first day", { skip: chromium ? false : "playwright is not installed", timeout: 240000 }, async t => {
  const g = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); await g.close(); });
  const c0 = await b.newContext(), s = await c0.newPage(); await s.goto(g.url); await s.waitForFunction(() => typeof prStart === "function" && document.querySelector(".pr-title"));
  const bad = []; let pages = 0;
  const run = async saved => Promise.all([0, 1].map(async half => { const p = await (await b.newContext({ viewport: { width: 1138, height: 613 } })).newPage();
    const ready = async () => { await p.goto(g.url); await p.waitForFunction(() => typeof prStart === "function" && document.querySelector(".pr-title")); };
    for (const [width, height] of SIZES.filter((_, i) => i % 2 === half)) { await p.setViewportSize({ width, height });
      const at = async name => { await p.waitForFunction(() => document.fonts.status === "loaded" && ![...document.querySelectorAll("img[data-cut]")].some(i => i.offsetParent && !i.complete)); await p.waitForTimeout(600); let r = null; for (let i = 0; i < 12; i++) { r = await covered(p); if (r.seen && !r.out.length) break; await p.waitForTimeout(400); } /* a page comes in over a second or so */ pages++; assert.ok(r.seen > 0, name + " has buttons"); for (const o of r.out) bad.push(`${width}x${height} ${name}${saved ? " with a save" : ""}: ${o}`); };
      await ready(); await at("title"); await p.evaluate(() => mnGo("load")); await at("load"); if (saved) continue;
      await p.evaluate(() => { mnGo("main"); mnNew(); }); await at("faces");
      await p.evaluate(() => { startFresh(); ngPid("c102_25"); NG.nm = "Robin Pryor"; NG.age = 56; NG.st = "PA"; ngParty("D"); NG.start = "office"; }); for (const k of [1, 2, 3, 4, 5]) { await p.evaluate(k => wzSet(k), k); await at("step " + k); }
      for (const start of ["office", "organizer", "citizen"]) { await ready(); await p.evaluate(start => { startFresh(); ngPid("cast184"); NG.nm = "Paul Brandt"; NG.age = 47; ngParty("D"); NG.st = "PA"; NG.start = start; MN.step = 5; Opening.begin(); }, start); await p.waitForSelector("#st-go"); await at("arrival " + start); } } }));
  await run(false);
  await s.evaluate(() => { startFresh(); prStart("tessa"); newGame(cfgOf()); MN.on = 0; render(); sv("1"); }); await s.waitForFunction(() => !SB.pending, null, { timeout: 30000 });
  await run(true);
  assert.ok(pages >= 6 * 11 + 12, pages + " pages looked at"); assert.deepEqual(bad, []);
});
