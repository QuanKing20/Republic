"use strict";
// 2027-01-02: every page's words end inside the page in the owner's small window and the narrow one, in the states that write the longest lines
// (West Virginia's and North Carolina's power headlines, the long department names of Kentucky and Illinois). Real launcher.
// A page clips what is too wide, so its scroll width says nothing: the words themselves are measured.
const test = require("node:test"), assert = require("node:assert/strict"), { openLauncher } = require("./helpers/launcher");
let playwright = null; try { playwright = require("playwright"); } catch (_) {}
test("no page lets its words run off the right edge", { skip: !playwright && "Playwright is not installed" }, async t => {
  const g = await openLauncher(), b = await playwright.chromium.launch(); t.after(async () => { await b.close(); await g.close(); });
  for (const [width, height] of [[1138, 613], [778, 745]]) await t.test(width + "x" + height, async () => {
    const p = await (await b.newContext({ viewport: { width, height } })).newPage(); await p.goto(g.url); await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function" && document.querySelector("#main-content, .pr-title"));
    for (const st of ["NC", "WV", "PA", "KY", "IL"]) {
      const r = await p.evaluate(async st => {
        startFresh(); newGame({ nm: "Dana Whitfield", pt: "D", start: "office", age: 45, se: "safe", st, sd: 5 }); G.intro = 0; MN.on = 0; tick(1); tick(1); QREP = null; ADV = null; G.mm = []; if (G.en) G.en.seen = 1;
        const out = [], seen = {}; for (const [x] of TABS) { tab = x; render(); await new Promise(r => setTimeout(r, 200));
          const m = document.querySelector("#main-content"), lim = m.getBoundingClientRect().right, W = document.createTreeWalker(m, NodeFilter.SHOW_TEXT); seen[x] = 0;
          for (let n; n = W.nextNode();) { const e = n.parentElement; if (!n.data.trim() || !e.offsetWidth || e.closest("svg,.sr-only,.vh")) continue; const g = document.createRange(); g.selectNodeContents(n); seen[x]++;
            if (![...g.getClientRects()].some(q => q.width > 1 && q.right > lim + .5)) continue; let inside = false; for (let a = e; a && a !== m; a = a.parentElement) { const c = getComputedStyle(a); if (/auto|scroll/.test(c.overflowX) || c.textOverflow === "ellipsis") inside = true; } if (!inside) out.push(x + ": " + n.data.trim().slice(0, 60)); } }
        return { out, seen };
      }, st);
      assert.ok(Object.keys(r.seen).length >= 14 && Object.values(r.seen).every(n => n > 5), "every page has words to measure: " + JSON.stringify(r.seen)); assert.deepEqual(r.out, [], st + " at " + width + "x" + height);
    }
    await p.close();
  });
});

test("Stories: every line of facts can be read over the picture behind it", { skip: !playwright && "Playwright is not installed" }, async t => {
  const g = await openLauncher(), b = await playwright.chromium.launch(); t.after(async () => { await b.close(); await g.close(); });
  for (const [width, height] of [[1138, 613], [1280, 720], [778, 745], [1440, 900], [1706, 919]]) await t.test(width + "x" + height, async () => {
    const p = await (await b.newContext({ viewport: { width, height } })).newPage(); await p.goto(g.url); await p.waitForFunction(() => typeof newGame === "function" && document.querySelector(".pr-title"));
    await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Jordan Ellis", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; for (let i = 0; i < 3; i++) { if (G.en) enClose(); tick(1); } G.mm = []; QREP = null; tab = "Stories"; render(); }); await p.waitForTimeout(2200);
    // where the words are, their color, and then the page without its words
    const L = await p.evaluate(() => { const top = document.querySelector("#bar").getBoundingClientRect().top, out = []; for (const e of document.querySelectorAll("#main-content .dec>.decision-body")) { if (!e.getClientRects().length) continue; const g = document.createRange(); g.selectNodeContents(e); for (const q of g.getClientRects()) if (q.width > 4 && q.bottom < top) out.push({ t: e.textContent.trim().slice(0, 30), x: q.left, y: q.top, w: q.width, h: q.height, c: getComputedStyle(e).color.match(/[\d.]+/g).slice(0, 3).map(Number) }); } return out; });
    assert.ok(L.length >= 3, "the facts are on the page: " + L.length); await p.addStyleTag({ content: "#main-content .dec>.decision-body{visibility:hidden!important}" });
    const png = (await p.screenshot()).toString("base64"), low = await p.evaluate(async ([png, L]) => { const i = new Image(); i.src = "data:image/png;base64," + png; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0);
      const lum = (r, g, b) => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      return L.map(l => { const d = x.getImageData(Math.round(l.x), Math.round(l.y), Math.round(l.w), Math.round(l.h)).data, a = lum(...l.c); let min = 99; for (let k = 0; k < d.length; k += 4) { const b = lum(d[k], d[k + 1], d[k + 2]), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); if (r < min) min = r; } return [l.t, +min.toFixed(2)]; }); }, [png, L]);
    assert.deepEqual(low.filter(l => l[1] < 4.5), [], "contrast at the brightest spot behind the words"); await p.close();
  });
});

test("Office: a name under a small face is never broken inside a word", { skip: !playwright && "Playwright is not installed" }, async t => {
  const g = await openLauncher(), b = await playwright.chromium.launch(); t.after(async () => { await b.close(); await g.close(); });
  for (const [width, height] of [[1138, 613], [778, 745], [1706, 919]]) { const p = await (await b.newContext({ viewport: { width, height } })).newPage(); await p.goto(g.url); await p.waitForFunction(() => typeof newGame === "function" && document.querySelector(".pr-title"));
    await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "TX", pt: "D", sd: 5, nm: "Jo Ramirez", start: "citizen", age: 45 }); G.intro = 0; G.mm = []; QREP = null; tab = "Office"; render(); }); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { const E = [...document.querySelectorAll("#main-content .office-face>.cps-who")].filter(e => e.offsetWidth), out = []; for (const e of E) for (const nm of ["Carrie Rasmussen", "Bartholomew Christopherson"]) { e.textContent = nm; const n = e.firstChild, box = e.closest(".office-row").getBoundingClientRect(); for (const m of nm.matchAll(/\w+/g)) { const q = document.createRange(); q.setStart(n, m.index); q.setEnd(n, m.index + m[0].length); const R = q.getClientRects(); if (R.length !== 1 || R[0].left < box.left - 1) out.push(m[0]); } } return { n: E.length, out }; });
    assert.ok(r.n, "a neighbor stands on the desk"); assert.deepEqual(r.out, [], width + "x" + height); await p.close(); }
});
