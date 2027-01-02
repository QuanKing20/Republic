"use strict";
// Every portrait is cut out of its blue backdrop when it stands in a scene. On 2027-01-02 eleven people lost a jacket or their hair: their own dark edge, or clothes as blue as the backdrop, were taken for backdrop.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"); let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const { openLauncher } = require("./helpers/launcher");
const DIR = path.join(__dirname, "..", "desktop-preview", "assets", "portraits-new");
// turned sideways or close up, so backdrop really shows beside the chest (looked at one by one); the number is the most of the chest, or for a face in profile of the head, that may be open
const OPEN = { cast309: .2, cast179: .09, cast131: .06 }, PROFILE = { cast305: .04 };
const RISK = /^(cast(309|207|111|130|228|195|146|282|179|131|305)|studio(2009|0002|4101)|c102_(26|21|05)|pilot3017)[a-g]/;
test("every person in the cast stands whole: chest, hair and face", { skip: chromium ? false : "playwright is not installed", timeout: 240000 }, async () => {
  const all = fs.readdirSync(DIR).filter(f => /[a-g]\.webp$/.test(f)); assert.ok(all.length > 1800, all.length + " portraits");
  // one age of everybody, and every age of those who once came apart or stand sideways; all 1,951 pictures were compared by hand on 2027-01-02, and 1,887 came out exactly as before
  const files = all.filter(f => /b\.webp$/.test(f) || RISK.test(f)); assert.ok(files.length > 330, files.length + " looked at");
  const g = await openLauncher(), b = await chromium.launch(), bad = [];
  try {
    await Promise.all([0, 1, 2, 3].map(async n => {
      const p = await (await b.newContext()).newPage(); await p.goto(g.url); await p.waitForFunction(() => typeof stCut === "function" && document.querySelector(".pr-title"), null, { timeout: 30000 }); const mine = files.filter((_, i) => i % 4 === n);
      for (let i = 0; i < mine.length; i += 20) for (const [f, chest, head] of await p.evaluate(async F => { const o = [];
        for (const f of F) { const im = new Image(); im.src = "assets/portraits-new/" + f; await im.decode(); const c = stCut(im); if (!c) { o.push([f, 1, 1]); continue; } const W = c.width, H = c.height, d = c.getContext("2d").getImageData(0, 0, W, H).data, gone = (x0, x1, y0, y1) => { let h = 0, n = 0; for (let y = Math.round(H * y0); y < H * y1; y++) for (let x = Math.round(W * x0); x < W * x1; x++) { n++; h += d[(y * W + x) * 4 + 3] < 128; } return h / n; }; o.push([f, gone(.22, .78, .84, 1), gone(.42, .58, .12, .5)]); }
        return o; }, mine.slice(i, i + 20))) { const who = f.replace(/[a-g]\.webp$/, ""); if (chest > (OPEN[who] || .02) || head > (PROFILE[who] || .02)) bad.push(`${f}: ${Math.round(chest * 100)}% of the chest and ${Math.round(head * 100)}% of the head are gone`); }
    }));
    assert.deepEqual(bad, []);
  } finally { await b.close(); await g.close(); }
});
