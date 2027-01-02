// The Handbook as a player opens it from the packaged game: the first page asks a new player's questions, each answer is short, its buttons work, and every word on the cream page can be read.
const nodeTest = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skipped below, as in the other browser tests */ }
const SKIP = chromium ? false : "playwright is not installed", test = (name, run) => nodeTest(name, { skip: SKIP }, run);
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
const ROOT = path.join(__dirname, "../desktop-preview");
let game, browser;
nodeTest.before(async () => { if (SKIP) return; game = start(ROOT, { testPort: 30893, desktop: true }); await game.listen(); browser = await chromium.launch(); });
nodeTest.after(async () => { await browser?.close(); game?.server.close(); });
async function open(career, viewport = { width: 1706, height: 919 }) {
  const p = await browser.newPage({ viewport }), errs = []; p.on("pageerror", e => errs.push(e.message)); p.errs = errs;
  await p.goto(game.origin + "/"); await p.waitForFunction(() => typeof openGuide === "function" && typeof SB !== "undefined" && SB.ready);
  if (career) await p.evaluate(() => { startFresh(); newGame({ sd: 7, st: "OH" }); G.intro = 0; MN.on = 0; render(); });
  return p;
}
test("the first page answers eight questions, each on one short page", async () => {
  const p = await open(true);
  await p.evaluate(() => openGuide("welcome", 0));
  const ids = await p.$$eval(".gask [data-ask]", b => b.map(x => x.dataset.ask));
  assert.equal(ids.length, 8);
  for (const id of ids) {
    await p.evaluate(() => gHome()); await p.click(`[data-ask="${id}"]`);
    const r = await p.evaluate(id => { const b = $("gb"), t = GT.find(x => x.id === id); return { cur: GCUR, h: b.querySelector("h2").textContent, t: t.t, words: b.querySelector(".gbd").innerText.split(/\s+/).length, lead: !!b.querySelector(".glead"), pic: b.querySelector(".gph img").naturalWidth, over: b.scrollHeight - b.clientHeight }; }, id);
    assert.equal(r.cur, id); assert.equal(r.h, r.t); assert.ok(r.lead && r.pic > 0, id); assert.ok(r.words <= 130, `${id} is ${r.words} words`); assert.ok(r.over <= 120, `${id} needs ${r.over}px of scrolling`);
  }
  const bad = await p.evaluate(() => { const out = [], ids = new Set(GT.map(t => t.id)); for (const t of GT) { const d = document.createElement("div"); d.innerHTML = gBodyH(t.id, 0); d.querySelectorAll("[onclick^='gGo']").forEach(b => { const id = /gGo\('([^']+)'/.exec(b.getAttribute("onclick"))[1]; if (!ids.has(id)) out.push(t.id + "→" + id); }); d.querySelectorAll("[data-go]").forEach(b => { if (!TABS.some(x => x[0] === b.dataset.go)) out.push(t.id + "→" + b.dataset.go); }); } return out; });
  assert.deepEqual(bad, [], "every link leads to a page or a screen that exists");
  assert.deepEqual(p.errs, []); await p.close();
});
test("a page's button closes the handbook and opens that screen; without a career it is not offered", async () => {
  const p = await open(true);
  await p.evaluate(() => { openGuide("ask-law", 0); }); await p.click(".gdw [data-go=Draft]");
  assert.deepEqual(await p.evaluate(() => [HLP, tab, document.querySelector("#main-content").dataset.screen]), [0, "Draft", "Draft"]);
  await p.evaluate(() => openGuide("ask-save", 0)); await p.click(".gdw .ggo"); assert.equal(await p.locator(".drawer .svc[data-slot]").count() > 0, true);
  await p.close();
  const q = await open(false);
  const n = await q.evaluate(() => { const d = document.createElement("div"); d.innerHTML = helpH(); return [d.querySelectorAll(".gnog").length, (gOpen("Draft"), HLP)]; });
  assert.equal(n[0], 1); await q.close();
});
test("every handbook page can be read: 4.5 to 1 or better on the cream page and the index", async () => {
  const p = await open(true); await p.evaluate(() => openGuide("welcome", 0));
  const bad = await p.evaluate(() => {
    const rgb = s => (s.match(/[\d.]+/g) || []).map(Number), lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    const bg = e => { for (; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== "none") return null; const c = rgb(s.backgroundColor); if (c.length === 3 || c[3] === 1) return c; } return null; };
    const out = []; let n = 0;
    for (const t of GT) { gGo(t.id, 0); document.querySelectorAll("#gb details").forEach(d => d.open = true);
      for (const e of document.querySelectorAll("#gb .gbd *, #gb .gn *")) { if (![...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()) || !e.offsetParent) continue; const b = bg(e); if (!b) continue; n++; const a = lum(rgb(getComputedStyle(e).color)), z = lum(b), r = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); if (r < 4.5) out.push(`${t.id}: ${e.className || e.tagName} "${e.textContent.trim().slice(0, 30)}" ${r.toFixed(2)}`); } }
    return { n, out: out.slice(0, 12) };
  });
  assert.ok(bad.n > 500, "the scan must read real text, got " + bad.n); assert.deepEqual(bad.out, []); await p.close();
});
for (const [w, h] of [[1706, 919], [1440, 900], [1038, 993], [778, 745]]) test(`nothing runs off the side at ${w}×${h}`, async () => {
  const p = await open(true, { width: w, height: h }); await p.evaluate(() => openGuide("welcome", 0));
  const bad = await p.evaluate(() => { const out = []; for (const t of GT) { gGo(t.id, 0); document.querySelectorAll("#gb details").forEach(d => d.open = true); const b = $("gb"); if (b.scrollWidth > b.clientWidth + 1) out.push(t.id + " +" + (b.scrollWidth - b.clientWidth)); } return out; });
  assert.deepEqual(bad, []); await p.close();
});
test("a search with no match clears the old page and its highlights, and offers a way on", async () => {
  const p = await open(true, { width: 1440, height: 900 }); await p.evaluate(() => openGuide("welcome", 0));
  const see = () => p.evaluate(() => ({ h: document.querySelector("#gb h2").textContent, marks: document.querySelectorAll(".gdw mark").length, on: document.querySelectorAll(".gdw .gi.on").length, found: document.querySelectorAll("#gb .g-found").length, list: $("gl").innerText, q: $("gq").value, tags: document.querySelectorAll("#gb .gph i").length }));
  await p.fill("#gq", "veto"); const a = await see(); assert.ok(a.marks > 0 && a.on === 1, "a match is highlighted: " + JSON.stringify(a));
  await p.fill("#gq", "veto<i>zz"); const b = await see();
  assert.match(b.h, /No page about “veto<i>zz”/); assert.equal(b.tags, 0, "typed text is never markup"); assert.deepEqual([b.marks, b.on, b.found], [0, 0, 0]); assert.match(b.list, /No topic matches/);
  await p.click("#gb [data-ask=ask-law]"); const c = await see(); assert.equal(c.h, await p.evaluate(() => GT.find(t => t.id === "ask-law").t)); assert.equal(c.q, ""); assert.doesNotMatch(c.list, /No topic matches/);
  await p.fill("#gq", "zzzz"); await p.fill("#gq", ""); const d = await see(); assert.doesNotMatch(d.h, /No page about/); assert.equal(d.marks, 0);
  await p.fill("#gq", "budget"); const e1 = await see(); await p.fill("#gq", "vote"); const e2 = await see(); assert.ok(e1.marks && e2.marks); assert.deepEqual(p.errs, []); await p.close();
});
