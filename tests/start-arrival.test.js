"use strict";
// The first picture of a career (startart.js) and the pages before it: true in every state, closed by every usual key, and without effect on the career.
const nodeTest = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const J = (run, c) => JSON.parse(run("JSON.stringify(" + c + ")"));
nodeTest("the arrival says the true size of every state's chamber and never uses a seeded draw", () => {
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "src/startart.js"), "utf8"), /\brnd\(|Math\.random/);
  const run = runtime(ROOT, "?pid75=1&ch102=1&ch57cat=1"); run("render=()=>{};startFresh();MN.on=1;ngPid('pilot3009');NG.nm='Dana Reyes';NG.age=40");
  const all = J(run, "Object.keys(LEGSPLIT)"); assert.equal(all.length, 50);
  for (const st of all) for (const k of ["office", "organizer", "citizen"]) {
    run(`NG.st="${st}";NG.start="${k}"`); const t = J(run, "stArriveText()"); assert.equal(t[2], run(`sn("${st}")`)); assert.ok(t.every(x => typeof x === "string" && x && !/undefined|NaN/.test(x)), st + k + t);
    if (k === "office") assert.ok(t[4].startsWith(run(`""+(SIZES.${st}.find(Boolean))`) + " "), st + ": " + t[4]); else assert.doesNotMatch(t[4], /\d/);
  }
});
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
nodeTest("launcher: the arrival closes by button, click, Enter, Space and Escape, keeps the focus, and changes nothing in the career", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const { openLauncher } = require("./helpers/launcher"), g = await openLauncher(), b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await b.newPage({ viewport: { width: 1138, height: 613 } }), errs = []; p.on("pageerror", e => errs.push(String(e))); await p.goto(g.url); await p.waitForSelector(".pr-pp");
    for (const how of ["button", "picture", "Enter", " ", "Escape"]) {
      await p.evaluate(() => { const o = document.querySelector("#st-arr"); if (o) o.remove(); G = null; prStart("nora"); wzBegin(); }); await p.waitForFunction(() => !!G);
      const was = await p.evaluate(() => { if (document.querySelector("#st-arr")) document.querySelector("#st-arr").remove(); const s = JSON.stringify(G); stArrive(); return s; });
      await p.waitForFunction(() => document.querySelector("#st-arr .st-fig.cut")); assert.equal(await p.evaluate(() => document.activeElement.id), "st-go", "Enter works at once");
      const fit = await p.evaluate(() => { const r = document.querySelector("#st-go").getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight && document.querySelectorAll("#st-arr .st-fig canvas").length === 1; }); assert.equal(fit, true, "the button is on screen and the figure stands there once");
      await p.keyboard.press("Tab"); assert.equal(await p.evaluate(() => !!document.activeElement.closest("#st-arr")), true, "the page behind is out of reach");
      if (how === "button") await p.locator("#st-go").click(); else if (how === "picture") await p.mouse.click(700, 200); else await p.keyboard.press(how);
      await p.locator("#st-arr").waitFor({ state: "detached", timeout: 3000 }); assert.equal(await p.evaluate(() => JSON.stringify(G)), was, how + ": the career is as it was");
    }
    assert.deepEqual(errs, []);
  } finally { await b.close(); await g.close(); }
});
nodeTest("the person at the nearest desk is a real member who works on the floor, by name and post, and looking changes nothing", () => {
  const run = runtime(ROOT, "?pid75=1&ch102=1&ch57cat=1"); run("render=()=>{}");
  for (const st of ["OH", "NE", "VA", "OH", "NE", "VA", "OH", "VA"]) {
    run(`G=null;startFresh();MN.on=1;ngPid('pilot3009');NG.nm='Dana Reyes';NG.age=40;ngParty('D');NG.st='${st}';NG.start='office';wzBegin()`);
    const was = run("JSON.stringify(G)"), h = run("stMates('start-chamber')"), me = run("effP()"), L = J(run, `(l=>[who(l.min),...G.cm.SH.map(c=>who(c.chair))].filter(Boolean).map(m=>[esc(m.nm),m.p,m.id===l.min,m.id===l.lead,ST_CASUAL.test(pfImg(m,300,""))]))(G.ld.SH)`), said = h.match(/<b>([^<]+)<\/b>/)[1], m = L.find(x => said.endsWith(x[0]));
    assert.equal((h.match(/class="st-mate"/g) || []).length, 1, st + " has one"); assert.ok(m && !m[3], st + ": not the Speaker, who stands at the front: " + said); assert.match(said, m[2] ? /^Minority Leader / : /^Chair /); // a leader whose portrait wears a hoodie or a T-shirt gives the desk to a chair in a suit, for as long as there is one
    if (L.some(x => !x[3] && !x[4])) assert.equal(m[4], false, st + ": nobody answers the roll in a hoodie while a colleague in a suit can: " + said);
    if (L[0][1] === me && !L[0][4]) assert.ok(m[2], st + ": your own party leads the minority, so its leader sits by you"); assert.equal(run("JSON.stringify(G)"), was);
  }
  // the other two evenings show people of the town: two faces that nobody in this career wears, the player included
  for (const k of ["start-hall"]) { const was = run("JSON.stringify(G)"), f = [...run(`stMates('${k}')`).matchAll(/portraits-new\/(\w+?)[a-g]\.webp/g)].map(x => x[1]), used = J(run, "Object.values(G.cast.f).map(String).concat(cwPid())"); assert.equal(f.length, 2, k); assert.equal(new Set(f).size, 2); for (const i of f) assert.ok(!used.includes(i), i + " is somebody in this career"); assert.equal(run("JSON.stringify(G)"), was); } run("G=null"); assert.equal(run("stMates('start-chamber')"), "");
});
nodeTest("the newest save stands first on the load page, and a first visit shows three open slots", () => {
  const run = runtime(ROOT, "?pid75=1&ch102=1&ch57cat=1"); run("render=()=>{}");
  assert.match(run("loadH()"), /No saved careers yet[^]*Slot 1 · empty<\/i>[^]*Slot 3 · empty<\/i>/);
  run("var M={1:{nm:'Old One',ts:1000,off:'Delegate',home:'VA',when:'Q1 2027'},2:{nm:'New One',ts:9000,off:'Delegate',home:'VA',when:'Q2 2027'}};slotMeta=k=>M[k]||null;bestSlot=()=>['2',M[2]]");
  const h = run("loadH()"); assert.equal((h.match(/class="slotc lead"/g) || []).length, 1); assert.match(h, /class="slotc lead" data-lab="Slot 2 · newest">(?:(?!class="slotc)[^])*New One/);
});
nodeTest("launcher: age labels can be read in a small window, and a step that takes the keyboard draws no frame across the page", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const { openLauncher } = require("./helpers/launcher"), g = await openLauncher(), b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await b.newPage({ viewport: { width: 778, height: 745 } }); await p.goto(g.url); await p.waitForSelector(".pr-pp");
    await p.evaluate(() => { startFresh(); ngPid("pilot3009"); NG.nm = "Dana Reyes"; ngParty("D"); render(); });
    const L = await p.evaluate(() => [...document.querySelectorAll("#pv button small")].map(e => { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); return [parseFloat(getComputedStyle(e).fontSize), q.left, q.right]; }));
    assert.equal(L.length, 7); L.forEach((x, i) => { assert.ok(x[0] >= 11, "at least 11 px"); if (i) assert.ok(x[1] >= L[i - 1][2], "labels do not touch"); });
    await p.evaluate(() => { wzSet(3); render(); [...document.querySelectorAll("button")].find(e => /^Home state →$/.test(e.textContent.trim())).focus(); }); await p.keyboard.press("Enter"); await p.waitForFunction(() => document.activeElement.id === "stp");
    assert.deepEqual(await p.evaluate(() => { const c = getComputedStyle(document.activeElement); return [c.outlineStyle, c.boxShadow]; }), ["none", "none"]);
  } finally { await b.close(); await g.close(); }
});

nodeTest("the start pages' style sheet is on while they are shown and off once a career is open", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const { openLauncher } = require("./helpers/launcher"), g = await openLauncher(), b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(g.url); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined");
    const off = () => p.evaluate(() => document.querySelector('link[href*="start.css"]').sheet.disabled);
    assert.equal(await off(), false, "title");
    await p.waitForSelector(".pr-pp"); await p.evaluate(() => { prStart("nora"); }); assert.equal(await off(), false, "last step");
    await p.evaluate(() => wzBegin()); await p.waitForFunction(() => !!G); await p.evaluate(() => { if (!document.querySelector("#st-arr")) { MN.on = 0; stArrive(); } }); await p.waitForSelector("#st-go"); assert.equal(await off(), false, "arrival");
    await p.click("#st-go"); await p.waitForFunction(() => !document.getElementById("st-arr")); assert.equal(await off(), true, "career open");
    await p.evaluate(() => mnGo("main")); assert.equal(await off(), false, "main menu from a career");
    await p.evaluate(() => mnClose()); assert.equal(await off(), true, "back in the career");
  } finally { await b.close(); await g.close(); }
});
