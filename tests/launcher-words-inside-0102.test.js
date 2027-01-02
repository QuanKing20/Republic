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
