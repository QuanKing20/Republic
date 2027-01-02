// The Courts page through the real launcher: each judge under the right heading, a true headline, and what each case has done to the law.
const nodeTest = require("node:test"), assert = require("node:assert/strict"), path = require("path");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const test = (n, f) => nodeTest(n, { skip: chromium ? false : "playwright is not installed", timeout: 300000 }, f);
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
let GAME = null, B = null;
nodeTest.after(async () => { if (B) await B.close(); if (GAME) { GAME.server.close(); if (GAME.server.closeAllConnections) GAME.server.closeAllConnections(); } });
async function court(w, h) {
  if (!GAME) { GAME = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30876, desktop: true }); await GAME.listen(); B = await chromium.launch({ args: ["--disable-gpu"] }); }
  const p = await (await B.newContext({ viewport: { width: w, height: h } })).newPage();
  await p.goto(GAME.origin + "/"); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined"); await p.waitForTimeout(600);
  await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 12, ix: -40, se: "comp", nm: "Hugo Murphy", age: 40, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; tab = "Courts"; render(); });
  await p.waitForTimeout(600); return p;
}
// A real law with two parts and a real lawsuit against it, opened by the game's own functions.
const sue = (p, own) => p.evaluate(own => {
  const s = h0(), P = parse("Raise the minimum wage by $2. Raise the income tax by 1 point.", s).P; if (P.length !== 2) throw Error("sample bill: " + P.length);
  const L = enact(s, { t: "Fair Pay Act", p: P }, "Fair Pay Act", G.n.q); if (L.items.some(x => x.st !== "active")) throw Error("not in force: " + L.items.map(x => x.st));
  ctOpen({ lv: "S", src: "law", t: "Fair Pay Act", P, refs: [[s.id, L.id]], own, pl: "state" }, null); window.__c = G.ct.cs[G.ct.cs.length - 1]; window.__L = L; render(); return P.length;
}, own);
const caseText = p => p.evaluate(() => { render(); return [...document.querySelectorAll(".judicial-case")].find(a => a.textContent.includes("Fair Pay Act")).querySelector(".ct-eff").textContent; });

test("every judge sits under the heading that names their philosophy, all in one row, once each, at every window size", async () => {
  for (const [w, h] of [[1440, 900], [1280, 720], [960, 600]]) {
    const p = await court(w, h);
    for (const lv of ["F", "S"]) for (const vac of [0, 1]) {
      const r = await p.evaluate(([lv, vac]) => {
        CTV = lv; const keep = G.ct.sc[lv][1]; if (vac) G.ct.sc[lv][1] = null; render();
        const want = { lib: [], mid: [], con: [] }; for (const m of benchOf(lv)) if (m) want[phBand(m.ph)].push(m.id);
        const got = {}, bad = [], main = document.querySelector(".judicial-bench").getBoundingClientRect();
        for (const b of document.querySelectorAll(".bench > .judicial-band")) {
          const c = b.nextElementSibling, k = ["lib", "mid", "con", "vac"].find(x => b.classList.contains(x)), x = b.getBoundingClientRect(), y = c.getBoundingClientRect(), t = b.querySelector("span");
          got[k] = [...c.querySelectorAll(".jus h4 button")].map(e => +e.getAttribute("onclick").match(/\d+/)[0]);
          if (+b.querySelector("strong").textContent !== c.querySelectorAll(".jus").length) bad.push(k + " count"); if (!c.querySelector(".jus")) continue; if (x.bottom > y.top + 1 || Math.abs(x.left - y.left) > 1 || Math.abs(x.right - y.right) > 1) bad.push(k + " not above its judges"); if (new Set([...c.querySelectorAll(".jus")].map(e => Math.round(e.getBoundingClientRect().top))).size !== 1) bad.push(k + " not in one row");
          if (t.getBoundingClientRect().height > 26) bad.push(k + " heading breaks"); if (y.right > main.right + 1) bad.push(k + " runs out");
        }
        const n = document.querySelectorAll(".judicial-bench .vac.jus").length; G.ct.sc[lv][1] = keep; return { want, got, bad, n };
      }, [lv, vac]);
      const at = `${w} ${lv} vacancy ${vac}`; for (const k of ["lib", "mid", "con"]) assert.deepEqual(r.got[k], r.want[k], at + " " + k); assert.deepEqual(r.bad, [], at); assert.equal(r.n, vac, at);
    }
    await p.context().close();
  }
});

test("a case says what it has done to the law at every step, and agrees with the law itself", async () => {
  const p = await court(1440, 900); assert.equal(await sue(p, 1), 2);
  const D = await p.evaluate(() => __c.provs.map(x => x.desc)), has = (t, a, b) => { const i = t.indexOf(a); assert.ok(i >= 0, `"${a}" in: ${t}`); const end = t.indexOf(": ", i + a.length + 2); assert.ok(t.slice(i, end < 0 ? undefined : end).includes(b), `${a}: ${b} in: ${t}`); };
  let t = await caseText(p); has(t, "In force while the case runs", D[0]); has(t, "In force while the case runs", D[1]);
  await p.evaluate(() => { ctSet(__c, [0], "enj"); __c.inv = [0]; __c.st = "trial"; }); t = await caseText(p);
  assert.equal(await p.evaluate(() => __L.items[0].st), "enj"); has(t, "Paused until the next ruling", D[0]); has(t, "In force while the case runs", D[1]);
  await p.evaluate(() => { ctSet(__c, [0], "void"); __c.st = "appeal"; }); t = await caseText(p);
  assert.equal(await p.evaluate(() => __L.items[0].st), "void"); has(t, "Struck down so far; a higher court could restore it", D[0]); has(t, "In force while the case runs", D[1]);
  await p.evaluate(() => ctClose(__c, [0])); t = await caseText(p); has(t, "The court ended", D[0]); has(t, "It left in place", D[1]);
  await p.evaluate(() => { ctSet(__c, [0], "act"); __c.inv = []; ctClose(__c, []); }); assert.match(await caseText(p), /What the court changed: nothing; it upheld the law as written/);
  await p.context().close();
});

test("the headline counts the player's own laws, never someone else's, and drawing the page changes nothing", async () => {
  for (const [own, want] of [[1, /^One law of yours is being challenged$/], [0, /^One case could change Ohio law$/]]) {
    const p = await court(960, 600); await p.evaluate(() => { CTV = "S"; render(); });
    assert.equal(await p.locator("#ct-lead-t").textContent(), "No law is being challenged now"); await sue(p, own);
    const r = await p.evaluate(() => { const a = JSON.stringify(G); render(); render(); const L = document.querySelector(".ct-lead"), d = document.querySelector(".court-docket"); return { same: JSON.stringify(G) === a, h: document.querySelector("#ct-lead-t").textContent, above: L.getBoundingClientRect().bottom <= d.getBoundingClientRect().top, wide: document.documentElement.scrollWidth <= innerWidth }; });
    assert.match(r.h, want); assert.equal(r.same, true); assert.equal(r.above, true, "the headline comes before the docket"); assert.equal(r.wide, true); await p.context().close();
  }
});
