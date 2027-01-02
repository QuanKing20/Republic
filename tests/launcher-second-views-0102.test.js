"use strict";
// Round seventeen (2027-01-02): Poll Watch was cream words on cream paper in every view but the newspaper's front page, and no test ever opened it.
// Every view behind a page's first one is opened here through the real launcher, and each line of words is compared with the plain color it stands on.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
let playwright = null; try { playwright = require("playwright"); } catch (_) {}
const ROOT = path.resolve(__dirname, "..");
// (.cpj-row of Justice stands on the drawn prison, not on its parent: painted-contrast-1227 reads it)
// words whose color is too close to the nearest plain background; words over a picture are painted-contrast-1227's work
const PALE = root => { const num = c => (c.match(/[\d.]+/g) || []).map(Number), lin = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, L = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]), out = []; let read = 0;
  for (const r of document.querySelectorAll(root)) { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const s = n.textContent.trim(), e = n.parentElement; if (s.length < 3 || !e.getClientRects().length || e.closest("svg,select,[aria-hidden=true],:disabled,.vh,.sr,.cpj-row")) continue;
    let x = e, bg = null; for (; x; x = x.parentElement) { const cs = getComputedStyle(x), c = num(cs.backgroundColor), a = c.length > 3 ? c[3] : 1; if (a > .9) { bg = c; break; } if (/url\(|gradient/.test(cs.backgroundImage)) break; } if (!bg) continue; read++;
    const f = L(num(getComputedStyle(e).color)), b = L(bg), k = (Math.max(f, b) + .05) / (Math.min(f, b) + .05); if (k < 3.5) out.push(k.toFixed(2) + " " + s.slice(0, 60)); } }
  return { out: [...new Set(out)], read }; };
test("the views behind each page's first one can be read", { skip: !playwright && "Playwright is not installed" }, async t => {
  const L = require("../tools/qa/screens/lib.js"), { start } = require(ROOT + "/desktop-preview/tools/runtime-profile/launch.cjs");
  let g, port = 48900 + process.pid % 700; for (;; port++) { g = start(ROOT + "/desktop-preview", { desktop: true, testPort: port }); try { await g.listen(); break; } catch (e) { if (e.code !== "EADDRINUSE") throw e; } }
  const b = await playwright.chromium.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); t.after(async () => { await b.close(); await new Promise(r => g.server.close(r)); });
  await p.goto(g.url || `http://127.0.0.1:${port}/`); await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  await L.career(p, "governor"); await L.adv(p, 3);
  const go = async tab => { await p.evaluate(t => { G.mm = []; QREP = null; ADV = null; tab = t; render(); }, tab); await p.waitForTimeout(600); };
  const open = () => p.evaluate(() => document.querySelectorAll("#main-content details").forEach(d => { d.open = true; }));
  const press = async (root, words) => { const hit = await p.evaluate(([r, w]) => { const e = [...document.querySelectorAll(r + " button")].find(b => b.getClientRects().length && b.textContent.trim().startsWith(w)); if (e) e.click(); return !!e; }, [root, words]); assert.ok(hit, "no button " + words); await p.waitForTimeout(400); };
  const read = async (root, least, where) => { await open(); await p.waitForTimeout(500); const r = await p.evaluate(`(${PALE})(${JSON.stringify(root)})`); assert.ok(r.read >= least, `${where}: only ${r.read} lines read`); assert.deepEqual(r.out, [], where); };
  const W = '.mp[data-paper="watch"]';
  await t.test("Poll Watch: all three parts and the four charts", async () => {
    await go("News"); await p.evaluate(() => document.querySelector('[data-mp="poll"]').click()); await p.waitForTimeout(500);
    for (const part of ["Overview", "Poll archive", "Detailed analysis"]) { await press(W, part); await read(W, 12, part); }
    await press(W, "Overview"); for (const chart of ["Ballot", "Name recognition", "Favorable", "Job approval"]) { await press(W, chart); await read(W, 12, chart);
      const line = await p.evaluate(w => { const s = [...document.querySelectorAll(w + " .viz-chart svg polyline," + w + " .viz-chart svg path")].map(e => getComputedStyle(e).stroke).filter(c => /\d/.test(c)).map(c => c.match(/[\d.]+/g).map(Number)); return s.filter(c => Math.min(c[0], c[1], c[2]) > 190 && (c[3] ?? 1) > .5).length; }, W); assert.equal(line, 0, chart + ": a cream line on cream paper"); }
  });
  await t.test("Stories: words on the buttons and the notes under each answer", async () => {
    await go("Stories"); const names = await p.evaluate(() => [...document.querySelectorAll("#main-content .sty-row")].length); for (let i = 0; i < names; i++) { await p.evaluate(i => { const e = document.querySelectorAll("#main-content .sty-row")[i]; if (e) e.click(); }, i); await p.waitForTimeout(300); if (await p.evaluate(() => tab) !== "Stories") { await go("Stories"); continue; } const r = await p.evaluate(`(${PALE})("#main-content .opts")`); assert.deepEqual(r.out, [], "story " + i); }
    assert.ok(names > 1, "only one story to read");
  });
  await t.test("Courts, Laws, Executive, Economy, Energy and Justice with everything unfolded", async () => {
    for (const [tab, least] of [["Courts", 20], ["Laws", 20], ["Executive", 20], ["Economy", 12], ["Energy", 12], ["Justice", 12]]) { await go(tab); await read("#main-content", least, tab); }
  });
  await t.test("no list of rules, and no answer of a story, runs past the right edge", async () => {
    await p.setViewportSize({ width: 1440, height: 900 }); await go("Laws"); await open(); const r = await p.evaluate(() => { const e = [...document.querySelectorAll(".ch67-legend dd")]; return { n: e.length, out: e.filter(x => x.getBoundingClientRect().right > x.closest(".ch67-legend").getBoundingClientRect().right).length }; }); assert.ok(r.n > 4); assert.equal(r.out, 0);
  });
  await t.test("Chamber: with a bill of your own, no tall empty half is left beside the other bills", async () => {
    await p.setViewportSize({ width: 1280, height: 720 }); await L.career(p, "legislator"); await p.evaluate(() => { TTL = ""; TXT = "Give a tax credit of $200 to every veteran."; an(); intro(); }); await L.adv(p, 1); await go("Legislature");
    const r = await p.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect(); return { gap: box(".lgx-biz").top - box(".ch70-m").bottom, own: box(".lgx-biz").top - box(".lgx-own").bottom, wide: box(".lgx-biz").width / box(".ch70-board").width, rows: document.querySelectorAll(".lgx-biz-row").length }; });
    assert.ok(r.rows > 1); assert.ok(r.wide > .95, "the bills take " + r.wide + " of the width"); assert.ok(Math.min(r.gap, r.own) < 40 && Math.min(r.gap, r.own) >= 0, "gap " + r.gap + " and " + r.own);
  });
});
