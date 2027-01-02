"use strict";
// The main screen with a saved career: the painting ends at its own edge, so the shoulder has to be drawn on (stPad). The reviewer found it cut straight on 2027-01-02.
const test = require("node:test"), assert = require("node:assert/strict"); let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const { openLauncher } = require("./helpers/launcher");
test("the shoulder of a saved career's portrait falls away to the bottom bar at every window size, and is never cut straight", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const g = await openLauncher(), b = await chromium.launch();
  try {
    await Promise.all([[1706, 919], [1440, 900], [1280, 720], [1138, 613], [778, 745]].map(async ([width, height]) => {
      const p = await (await b.newContext({ viewport: { width, height } })).newPage(), at = `${width} by ${height}`;
      await p.goto(g.url); await p.waitForFunction(() => typeof metaPort === "function" && document.querySelector(".pr-title"), null, { timeout: 30000 });
      for (const f of ["pilot3012d", "cast184c", "studio2042d"]) {
        await p.evaluate(f => { window.OMP = window.OMP || metaPort; metaPort = (m, z) => window.OMP(m, z).replace(/portraits-new\/\w+\.webp/, `portraits-new/${f}.webp`); const M = { nm: "Ann Lee", ts: 1, off: "State Representative", home: "OH", when: "Q1 2027", age: 45, p: "D", app: { pid: "c102_18" } }; slotMeta = k => String(k) === "1" ? M : null; bestSlot = () => ["1", M]; render(); }, f);
        await p.waitForFunction(f => { const e = document.querySelector(".pr-heroface"); return e && e.querySelector("canvas") && e.querySelector("img").getAttribute("src").includes(f); }, f, { timeout: 15000 });
        const m = await p.evaluate(() => { const c = document.querySelector(".pr-heroface canvas"), W = c.width, H = c.height, d = c.getContext("2d").getImageData(0, 0, W, H).data, edge = y => { for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) return x; return W; };
          // the longest run of rows, in the lower half, whose left edge stands in the same column
          let run = 0, best = 0; for (let y = H >> 1, last = -9; y < H - 2; y++) { const x = edge(y); run = Math.abs(x - last) < 1 ? run + 1 : 0; if (x !== last) last = x; best = Math.max(best, run); }
          const s = c.getBoundingClientRect(), f = document.querySelector(".pr-heroface"), r = f.getBoundingClientRect(); return { best: best / H, ratio: (s.width / s.height) / (W / H), over: getComputedStyle(f).overflowX, left: s.left < r.left }; });
        assert.ok(m.best < .09, `${at}, ${f}: the left edge stands straight for ${Math.round(m.best * 100)}% of the height`); assert.ok(Math.abs(m.ratio - 1) < .02, `${at}, ${f}: the face keeps its proportions, ${m.ratio}`); assert.equal(m.over, "visible", at);
      }
    }));
  } finally { await b.close(); await g.close(); }
});
