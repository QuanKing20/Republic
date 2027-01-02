"use strict";
// The closing page of a career in the real window (ending.js, ending.css). On 2027-01-02 the front page of a President ran under the
// bottom bar at 1280x720 and 1138x613, and a letter from somebody without a painted portrait had its name squeezed under the picture.
const test = require("node:test"), assert = require("node:assert/strict");
let skip = false; try { require("playwright"); } catch (e) { skip = "playwright is not installed"; }
const L = skip ? null : require("../tools/qa/screens/lib.js");

const LIVES = {
  President: `G.n.q=88;G.off=-1;epx().op=[[0,0],[15,-1],[23,0],[31,-1],[39,5],[55,2],[87,-1]];G.me.hy={0:6,5:4,2:8};for(let i=0;i<9;i++)G.me.acc.push({q:i*9,t:["Roads and Bridges Act","Classroom Funding Act","Transit Renewal Act"][i%3],iss:["inf"],ch:"SH"});`,
  member: ``,
};
for (const [who, set] of Object.entries(LIVES)) test(`closing page, ${who}: every page of the paper fits the window, nothing runs off or is squeezed`, { skip, timeout: 180000 }, async () => {
  const x = await L.boot(1706, 919, {}), { p } = x;
  try {
    await p.evaluate(set => {
      newGame({ st: "MI", pt: "D", sd: 14, nm: "Tessa Monroe", start: "office", age: 38, se: "safe" }); MN.on = 0; for (let i = 0; i < 3; i++) tick(1); if (G.en) G.en.seen = 1; G.mm = [];
      (0, eval)(set); const M = CHALL.flatMap(members).filter(m => !m.P).slice(0, 3); M.forEach((m, i) => { m.rel = 70; m.mem = [{ q: i, k: "help", w: 6, t: "you voted for their Clean Water Act" }]; });
      epDo("now"); render();
    }, set);
    for (const [W, H] of [[1706, 919], [1440, 900], [1280, 720], [1138, 613], [778, 745]]) {
      await p.setViewportSize({ width: W, height: H }); await p.evaluate(() => { EPN = 0; render(); }); await L.settle(p, 500);
      for (let n = 1, more = true; more; n++) {
        const at = `${who} ${W}x${H} page ${n}`, r = await p.evaluate(() => {
          const P = document.querySelector(".ep-page"), box = e => e.getBoundingClientRect(), vis = e => box(e).height > 0, S = box(document.querySelector(".ep-sheet")), bar = box(document.querySelector(".ep-bar")).top;
          const off = [...P.querySelectorAll("h1,h2,p,li,td,th,figcaption,blockquote,figure")].filter(vis).filter(e => box(e).right > S.right + 1 || box(e).left < S.left - 1 || box(e).bottom > S.bottom + 1 || e.scrollWidth > e.clientWidth + 2 && e.matches("h1,h2,p,li,figcaption,blockquote")).map(e => e.tagName + " " + e.textContent.slice(0, 40));
          const slim = [...P.querySelectorAll(".ep-mail figcaption,.ep-mail blockquote")].filter(vis).filter(e => box(e).width < 150).map(e => e.textContent.slice(0, 40));
          return { scroll: P.scrollHeight - P.clientHeight, under: S.bottom - bar, off, slim, words: P.innerText.length, count: document.querySelector(".ep-count").textContent, next: vis(document.querySelector(".ep-next")), fresh: vis(document.querySelector(".ep-new")) };
        });
        assert.ok(r.words > 120, at + " is nearly empty"); assert.ok(r.scroll <= 1, `${at} needs scrolling by ${r.scroll}`); assert.ok(r.under <= 0, `${at} runs under the bar by ${r.under}`);
        assert.deepEqual(r.off, [], at); assert.deepEqual(r.slim, [], at); assert.match(r.count, new RegExp(`^Page ${n} of \\d$`), at); assert.notEqual(r.next, r.fresh, at); assert.ok(n < 6, at);
        more = r.next; if (more) { await p.locator(".ep-next").click(); await L.settle(p, 200); }
      }
    }
    assert.deepEqual(x.errs, []);
  } finally { await x.close(); }
});
