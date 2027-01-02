// Start menu, save and load, handbook, files, reports and an opened newspaper story, in the real launcher at 1280x720.
const { test: nodeTest } = require("node:test"); const assert = require("node:assert/strict");
const { openLauncher } = require("./helpers/launcher.js");
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { chromium = null; }
const test = (n, f) => nodeTest(n, { skip: chromium ? false : "playwright is not installed", timeout: 110000 }, f);
async function game(fn) {
  const g = await openLauncher(), b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), faults = []; p.on("pageerror", e => faults.push(e.message));
    await p.goto(g.url); await p.waitForFunction(() => typeof newGame === "function" && SB.ready, null, { timeout: 30000 }); await p.waitForTimeout(500);
    await fn(p); assert.deepEqual(faults, []);
  } finally { await b.close(); await g.close(); }
}
const career = p => p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 7, ix: 0, se: "comp", nm: "Walter Haas", age: 45, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; PRO = null; render(); });
test("start menu: an empty Load page says so and starts a career; Settings names the layouts really in use before any page was opened", () => game(async p => {
  await p.evaluate(() => mnGo("load"));
  assert.match(await p.locator(".load-none").innerText(), /No saved careers yet/); assert.equal(await p.locator(".slotc").count(), 0, "no rows of empty slots");
  await p.evaluate(() => { SETADV = 1; mnGo("set"); });
  const r = await p.evaluate(() => ({ elx: $("elx-view").selectedOptions[0].text, ofx: $("ofx-view").selectedOptions[0].text }));
  assert.match(r.elx, /standard/, "Settings said the first design was on while the game used the race board"); assert.match(r.ofx, /standard/);
  await p.evaluate(() => { SETADV = 0; mnGo("load"); }); await p.locator(".load-none button:not(.s)").click(); assert.equal(await p.evaluate(() => MN.v), "new");
}));
test("save and load: the autosave is not a slot to save into, and replacing a career shows both careers", () => game(async p => {
  await career(p); await p.evaluate(() => { sv("1"); }); await p.waitForTimeout(900); await p.evaluate(() => { G.me.nm = "Later Name"; sv("A", 1); }); await p.waitForTimeout(900);
  await p.evaluate(() => mnGo("load")); const rows = await p.evaluate(() => [...document.querySelectorAll(".slotc")].map(e => [/Autosave/.test(e.textContent), [...e.querySelectorAll("button")].map(b => b.textContent)]));
  assert.ok(rows.some(r => r[0]) && rows.filter(r => r[0]).every(r => !r[1].includes("Save here")), JSON.stringify(rows)); assert.ok(rows.some(r => r[1].includes("Save here")));
  await p.evaluate(() => mnLoad("1")); await p.waitForTimeout(400);
  const t = await p.locator(".ask-pane").innerText(); assert.match(t, /Later Name\s+is open now/); assert.match(t, /about to open\s+Walter Haas/); assert.ok(await p.locator(".ask-face img, .ask-face svg").count());
  const b = await p.evaluate(() => Math.max(...[...document.querySelectorAll(".ask-pane button")].map(e => e.getBoundingClientRect().bottom))); assert.ok(b <= 720, "every choice is on screen: " + b);
}));
test("your bill: the groups add up to the same count as the committee strip, and a colleague's button shows the whole title", () => game(async p => {
  await career(p);
  const r = await p.evaluate(() => { tab = "Draft"; render(); TXT = "Build 500 homes over 3 years at $200,000 each."; an(); DRC = 1; intro(); const b = G.bills.find(b => b.sp && b.sp.id === 0); G.foc = b.id; CHV = b.ch; tab = "Legislature"; render();
    const C = cmte(b.ch, b.cm).mem.map(who).filter(m => m && !m.P), bb = bv(b, b.ver[b.ch] || b.p), n = {}; C.forEach(m => n[m.fac || "none"] = (n[m.fac || "none"] || 0) + 1);
    const expected = group => [group.filter(m => vote(m, bb) >= .12).length, group.filter(m => Math.abs(vote(m, bb)) < .12).length, group.filter(m => vote(m, bb) <= -.12).length];
    const totals = blocs => ["y", "u", "n"].map(k => blocs.reduce((a, x) => a + x[k], 0));
    const full = coalOf(b, true), big = C.filter(m => n[m.fac || "none"] >= 3), out = {
      got: totals(full), want: expected(C), groups: Object.values(n).filter(x => x >= 3).length,
      named: totals(coalOf(b)), namedExpected: expected(big), others: totals(full.filter(x => !x.f)), othersExpected: expected(C.filter(m => !big.includes(m)))
    };
    openPro(G.ld.SH.lead); return out; });
  assert.ok(r.groups <= 5); assert.deepEqual(r.got, r.want); assert.deepEqual(r.named, r.namedExpected); assert.deepEqual(r.others, r.othersExpected); await p.waitForTimeout(400);
  const t = await p.locator(".pro-act").innerText(); assert.match(t, /“Home Building Act”/); assert.ok((await p.locator(".pro-act").boundingBox()).y < 600, "what you can do is in the first view");
}));
test("reports and papers: what waits on the desk stands beside the buttons; an opened story shows its state and not the search form", () => game(async p => {
  await career(p); await p.evaluate(() => { for (let i = 0; i < 3; i++) { tick(1); G.mm = []; } QREP = null; tab = "Office"; render(); }); await p.evaluate(() => { nq(1); if (ADV) advGo(); G.mm = []; render(); }); await p.waitForSelector(".qr");
  const q = await p.evaluate(() => { const d = document.querySelector(".qr footer .qr-desk"), r = d && d.getBoundingClientRect(); return { t: d && d.textContent, b: r && r.bottom, snub: (document.querySelector(".qr").textContent.match(/read it as a snub/g) || []).length }; });
  assert.match(q.t || "", /waiting on your desk|desk is clear/); assert.ok(q.b <= 720); assert.ok(q.snub <= 1);
  await p.evaluate(() => { QREP = null; tab = "News"; render(); }); await p.waitForTimeout(400);
  const n = await p.locator(".mp [data-mp=story]").count(); let seen = 0;
  for (let i = 1; i < n; i++) { await p.locator(".mp [data-mp=story]").nth(i).click(); await p.waitForTimeout(250); assert.equal(await p.locator(".mp .c105-search").count(), 0, "the search form belongs to the front page"); if (await p.locator(".mp-more dl").count()) seen++; await p.locator(".mp-back button").click(); await p.waitForTimeout(250); }
  assert.ok(n > 1 && seen >= 1, `${seen} of ${n} stories showed the state they are about`); assert.equal(await p.locator(".mp .c105-search").count(), 1);
}));

nodeTest("People: both first steps stand in the page title at every window, and groups without a view are cards", { timeout: 120000, skip: chromium ? false : "playwright is not installed" }, async () => {
  const l = await openLauncher(), b = await chromium.launch();
  try {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1500);
    await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 7, ix: -40, se: "comp", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: ["edu"], start: "office" }); G.intro = 0; MN.on = 0; G.mm = []; QREP = null; tab = "People"; render(); });
    for (const [w, h] of [[1440, 900], [1280, 720], [1138, 613], [1024, 768], [778, 745]]) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => render()); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), hd = R(document.querySelector("header.scene")), B = [...document.querySelectorAll("header.scene .r80-next button")].map(R), T = [...document.querySelectorAll("header.scene h2, header.scene h3, header.scene .pb-bal > span:last-child")].map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }).filter(x => x.width); return { n: document.querySelectorAll(".r80-next").length, b: B.filter(x => x.width > 60 && x.right <= hd.right && x.bottom <= hd.bottom + 1).length, hit: B.some(x => T.some(t => t.left < x.right && t.right > x.left && t.top < x.bottom && t.bottom > x.top)), q: document.querySelectorAll(".grp-q").length, rows: document.querySelectorAll(".grp-r").length }; });
      assert.equal(r.n, 1, w + ": one row of first steps"); assert.equal(r.b, 2, w + ": both buttons inside the title"); assert.equal(r.hit, false, w + ": no button on top of words"); assert.ok(r.q >= 3); assert.equal(r.q + r.rows, 8, "every group is shown once");
    }
  } finally { await b.close(); await l.close?.(); }
});

nodeTest("History's four first cards keep their words inside at every width of the ledger, and the citizen's Choose button covers no title", { timeout: 120000, skip: chromium ? false : "playwright is not installed" }, async () => {
  const l = await openLauncher(), b = await chromium.launch();
  try {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1500);
    const start = (x = "") => p.evaluate(x => { newGame({ st: "OH", pt: "D", sd: 7, ix: -40, se: "comp", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: ["edu"], start: x || "office" }); G.intro = 0; MN.on = 0; G.mm = []; QREP = null; }, x);
    await start(); await p.evaluate(() => { setExec("gov", G.me, "defeated"); G.off = 1; syncSeat(); G.yrs = 5; tab = "History"; render(); }); await p.waitForSelector(".hs-start");
    for (const w of [998, 760, 620, 420]) { const over = await p.evaluate(async w => { document.querySelector(".hs-start").style.setProperty("width", w + "px", "important"); await new Promise(r => setTimeout(r, 200)); return [...document.querySelectorAll(".hs-card")].map(c => { const box = c.getBoundingClientRect(); return Math.max(...[...c.children].map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().right; })) - box.right; }); }, w); assert.equal(over.length, 4); assert.ok(Math.max(...over) <= 0, w + ": " + over); }
    assert.ok(await p.evaluate(() => [...document.querySelectorAll(".vrtile-v")].length && [...document.querySelectorAll(".vrtile-v")].every(e => getComputedStyle(e).whiteSpace === "nowrap")), "0 / 0 stays on one line");
    await start("citizen"); await p.evaluate(() => { tab = "Stories"; render(); });
    for (const [w, h] of [[778, 745], [960, 600], [1138, 613], [1280, 720]]) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => render()); await p.waitForTimeout(500);
      const gap = await p.evaluate(() => [...document.querySelectorAll(".ox-fit>.chx")].map(c => { const g = document.createRange(), t = [...c.querySelector("button").childNodes].find(n => n.nodeType === 3); g.selectNodeContents(t); const a = getComputedStyle(c, "::after"); if (a.position !== "absolute") return 0; /* the button stands under the text */ const left = c.getBoundingClientRect().right - parseFloat(a.right) - parseFloat(a.width) - (a.boxSizing === "border-box" ? 0 : parseFloat(a.paddingLeft) + parseFloat(a.paddingRight)), bottom = c.getBoundingClientRect().top + parseFloat(a.top) + 34; return Math.min(...[...g.getClientRects()].filter(r => r.top < bottom).map(r => left - r.right)); }));
      assert.ok(gap.length >= 4 && Math.min(...gap) >= 0, w + ": " + gap.map(Math.round)); }
  } finally { await b.close(); await l.close?.(); }
});
test("load page: one import button, always beside the sentence: with no careers, with free slots and with none free", () => game(async p => {
  await p.evaluate(() => mnGo("load"));
  const look = () => p.evaluate(() => [...document.querySelectorAll("button")].filter(b => b.textContent.trim() === "Import save file").map(b => b.getBoundingClientRect().height > 0 && (b.closest("p.m") ? "sentence" : b.closest(".slotc.empty")?.dataset.lab)));
  assert.deepEqual(await look(), ["sentence"]); await career(p); await p.evaluate(() => { sv("1"); }); await p.waitForTimeout(900);
  await p.reload(); await p.waitForFunction(() => typeof newGame === "function" && SB.ready); await p.evaluate(() => mnGo("load")); assert.deepEqual(await look(), ["sentence"]);
  await career(p); await p.evaluate(() => { sv("2"); sv("3"); }); await p.waitForTimeout(900);
  await p.reload(); await p.waitForFunction(() => typeof newGame === "function" && SB.ready); await p.evaluate(() => mnGo("load")); assert.deepEqual(await look(), ["sentence"]);
}));

test("the home state map: a close state still shows which party it leans to", () => {
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../desktop-preview/src/steps.js"), "utf8");
  const ink = new Function(src.match(/^const pzInk=.*$/m)[0] + "return pzInk")(), rgb = l => ink(l).match(/[0-9a-f]{2}/g).map(h => parseInt(h, 16));
  for (const l of [1, 3, 6, 9, 20]) {
    const d = rgb(l), r = rgb(-l);
    assert.ok(d[2] - d[0] >= 35, `D +${l} is not blue: ${d}`);
    assert.ok(r[0] - r[2] >= 35, `R +${l} is not red: ${r}`);
  }
  assert.match(src, /class="pz-key">Leans for president[\s\S]{0,200}pzInk\(l\)/, "the color key is drawn with the map's own colors");
});
