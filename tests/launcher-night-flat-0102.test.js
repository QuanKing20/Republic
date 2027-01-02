"use strict";
// Election night, the quarter report and the big moments in the flat style (2027-01-02): whole window, square portraits, solid sheets, buttons in reach.
const test = require("node:test"), assert = require("node:assert/strict"), { openLauncher } = require("./helpers/launcher.js");
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { chromium = null; }
const skip = chromium ? false : "playwright is not installed", SIZES = [[1706, 919], [1440, 900], [1138, 613], [778, 745]];
const look = p => p.evaluate(() => {
  const n = document.querySelector(".night,.mm,.qr-back"), B = [...n.querySelectorAll("button")].filter(b => b.offsetWidth && /Next report|Continue|Go to my desk/.test(b.textContent)), b = B[0], r = b && b.getBoundingClientRect(), hit = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  const face = [...n.querySelectorAll(".nva-face,.mmh-face")].filter(e => e.offsetWidth), cs = e => getComputedStyle(e);
  const words = [...n.querySelectorAll("*")].filter(e => e.offsetWidth && [...e.childNodes].some(t => t.nodeType === 3 && /\w{4}/.test(t.data)) && !e.closest("svg,.nv-sr,.fed-name"));
  return { wide: n.scrollWidth - n.clientWidth, inReach: !!hit && (hit === b || b.contains(hit)), round: face.filter(e => parseFloat(cs(e).borderTopLeftRadius) > 0).length, faces: face.length, tall: face.every(e => e.offsetHeight > e.offsetWidth),
    shade: [...n.querySelectorAll(".nva-wide i,.nva-split i,.nva-evbar span,.nva-meter i,.nv-btn,.nva-stage,.nva-result,.qr,.qr header,.mmc")].filter(e => e.offsetWidth && /gradient/.test(cs(e).backgroundImage)).map(e => e.className),
    small: words.filter(e => parseFloat(cs(e).fontSize) < 12).map(e => e.textContent.trim().slice(0, 20)), caps: words.filter(e => cs(e).textTransform === "uppercase").map(e => e.textContent.trim().slice(0, 20)) };
});
const good = (r, at) => { assert.ok(r.wide <= 1, `${at}: ${r.wide} px wider than the window`); assert.ok(r.inReach, at + ": its first button can be pressed without scrolling"); assert.equal(r.round, 0, at + ": portraits are square-cornered posters"); assert.ok(r.tall, at + ": and taller than wide"); assert.deepEqual(r.shade, [], at + ": flat colors only"); assert.deepEqual(r.small, [], at + ": no tiny words"); assert.deepEqual(r.caps, [], at + ": no lines in capitals"); };
test("election night fills the window with flat colors and poster portraits, for a legislator and a President", { skip, timeout: 240000 }, async t => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); l.close(); });
  for (const role of ["legislator", "president"]) {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); await p.goto(l.url); await p.waitForTimeout(1200); await p.emulateMedia({ reducedMotion: "reduce" }); /* the count waits for the button, so a slow machine cannot run past the middle */ await L.career(p, role); await L.toNight(p, 9);
    await p.evaluate(() => { window.enTimer = () => {}; G.en.t = Math.ceil(G.en.fr.length / 2); render(); });
    for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); const r = await look(p); good(r, `${role} live ${w}x${h}`); assert.ok(r.faces >= 2, "both candidates are shown"); }
    if (role === "legislator") { // the lines use the height of the chart: on a scale of 0 to 100 every race looked like two flat lines
      const c = await p.evaluate(() => { const s = document.querySelector(".nva-chart-svg"), e = [...s.querySelectorAll("circle")].map(x => +x.getAttribute("cy")), v = ["D", "R"].map(k => G.en.fr[G.en.t - 1][k]); return { gap: Math.abs(e[0] - e[1]), pts: Math.abs(v[0] - v[1]), axis: [...s.querySelectorAll("text")].map(x => x.textContent) }; });
      assert.ok(c.axis.includes("50%"), c.axis.join()); assert.ok(c.gap > c.pts * .96 * 1.3, JSON.stringify(c)); }
    await p.evaluate(() => enSkip());
    for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(1300); good(await look(p), `${role} result ${w}x${h}`); }
    assert.deepEqual(errs, []); await p.context().close();
  }
});
test("the quarter report and the big moments are solid sheets, readable at every size", { skip, timeout: 180000 }, async t => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); l.close(); });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1200); await L.career(p, "legislator"); await L.adv(p, 1);
  await p.evaluate(() => { QREP = null; G.mm = []; nq(1); if (ADV) advGo(); G.mm = []; render(); });
  for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); good(await look(p), `report ${w}x${h}`);
    const a = await p.evaluate(() => { const q = document.querySelector(".qr"), c = getComputedStyle(q); return [c.backgroundColor, c.opacity]; }); assert.match(a[0], /^rgb\(/, "the page behind does not show through"); assert.equal(a[1], "1"); }
  for (const [k, kick, title] of [["law12", "Signed into law", "Family Support Act"], ["veto3", "Vetoed", "Family Support Act"], ["lose9", "Election night", "You leave office"], ["office4", "A new office", "Governor of Ohio"]]) {
    await p.evaluate(([k, kick, title]) => { QREP = null; G.mm = []; moment(k, kick, title, [["Final vote", "62 to 37"], ["What changes", "Paid leave begins in Q1 2028."]]); render(); }, [k, kick, title]);
    for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700); good(await look(p), `${k} ${w}x${h}`);
      const o = await p.evaluate(() => { const f = document.querySelector(".mmh-face").getBoundingClientRect(), h = document.querySelector(".mmh-t h2").getBoundingClientRect(), d = document.querySelector(".mmt").getBoundingClientRect(), i = getComputedStyle(document.querySelector(".mmh"), "::before").backgroundImage; return { at: [f, h, d].map(x => [x.left, x.top, x.right, x.bottom].map(Math.round)), clear: (h.left >= f.right || h.top >= f.bottom) && d.top >= h.bottom, pic: /scenes\/wide-/.test(i) }; }); assert.ok(o.clear, k + " " + JSON.stringify(o.at) + ": the title stands clear of the portrait and of the lines under it"); assert.ok(o.pic, k + ": one drawn place opens it"); } }
});
