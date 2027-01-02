"use strict";
// Everything before the first quarter (docs/research/opening.md): ready-made people, the player's own face at every moment, and a "what this changes" bar that tells the truth.
const nodeTest = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const wiz = () => { const run = runtime(ROOT, "?pid75=1&ch102=1&ch57cat=1"); run("render=()=>{};startFresh();MN.on=1"); return run; };
const J = (run, code) => JSON.parse(run("JSON.stringify(" + code + ")"));
nodeTest("the four ready-made people are complete and different from each other", () => {
  const run = wiz(), L = J(run, "PR_PEOPLE");
  assert.equal(L.length, 4);
  for (const x of L) {
    assert.equal(run(`!!pfKnown("${x.pid}")&&IDN["${x.pa}"].some(y=>y[0]==="${x.idn}")&&BGS.some(b=>b.id==="${x.bg}")&&!!G===false&&"${x.st}" in STN`), true, x.nm);
    assert.ok(x.pri.length && x.pri.every(k => run(`"${k}" in CATS`)), x.nm);
    assert.ok(x.age >= run("MINAGE.seat"), x.nm);
  }
  for (const k of ["pid", "nm", "bg", "st", "hard"]) assert.equal(new Set(L.map(x => x[k])).size, 4, k);
});
nodeTest("one click opens the review of a ready-made person, a second begins that career with that face", () => {
  for (const k of ["nora", "tessa", "marcus", "owen"]) {
    const run = wiz(); run(`prStart("${k}")`);
    assert.equal(run("MN.step"), 5); const x = J(run, `PR_PEOPLE.find(y=>y.k==="${k}")`);
    assert.equal(run("prChosen().nm"), x.nm);
    run("wzBegin()");
    assert.equal(run("G.me.nm"), x.nm); assert.equal(run("G.home"), x.st); assert.equal(run("pfPick(G.me).i"), x.pid);
    assert.equal(run("G.off"), x.start === "office" ? 0 : -1);
    if (x.se === "safe") assert.ok(run("G.me.dl") * (x.pa === "D" ? 1 : -1) > 8, "a gentle start is a safe seat");
    if (x.se === "up") assert.ok(run("G.me.dl") * (x.pa === "D" ? 1 : -1) < 0, "a hard start is a seat that leans away");
  }
});
nodeTest("the bar under each step says what the game then does: goodwill, seats, money, name recognition", () => {
  for (const [start, st, pa, idn, bg, pri] of [["office", "OH", "D", "mainD", "teacher", "['edu']"], ["office", "PA", "R", "fisc", "cpa", "[]"], ["organizer", "AZ", "D", "prog", "advocate", "['hou','wel']"],
    ["organizer", "VA", "R", "modR", "nurse", "['hlt']"], ["organizer", "TX", "I", "icent", "owner", "[]"], ["citizen", "CA", "I", "icent", "owner", "['inf']"]]) {
    const run = wiz();
    run(`(()=>{const id=IDN.${pa}.find(x=>x[0]==="${idn}");Object.assign(NG,{nm:"Dana Reyes",age:40,pa:"${pa}",cp:"${pa === "I" ? "D" : pa}",idn:"${idn}",pos:id[3].slice(),sty:stOf(id),bg:"${bg}",st:"${st}",start:"${start}",pri:${pri}});ngPid("pilot3001")})()`);
    const said = J(run, "Object.fromEntries(prGoodwill().map(x=>[x[2],x[1]]))"), walk = run("prEffects(4)[1].join(' ')"), raw = J(run, `LEGSPLIT.${st}.H`), split = [raw[0], raw[1] + raw[3] + raw[4]];
    run("wzBegin()");
    for (const g of J(run, "Object.keys(G.grp)")) assert.equal(run(`G.grp["${g}"].rel||0`), said[g] || 0, start + " " + pa + " " + g);
    const have = run(`members("SH").filter(m=>m.p==="${split[0]}").length`);
    if (start === "office") assert.ok(walk.includes(`about <b>${split[1]} of `), "the seat you take may have been held by either party"), assert.ok(Math.abs(have - split[1]) <= 1);
    else { assert.ok(/about <b>|almost evenly/.test(walk)); assert.ok(Math.abs(have - split[1]) <= 2); assert.ok(walk.includes(`<b>${run("G.me.nid")}%</b>`)); assert.ok(walk.includes(`<b>${run("mny(G.cash)")}</b>`), start + " " + st + " is told the balance the career shows"); }
  }
});
nodeTest("the starting balance quoted in creation is the one the career shows, in every state", () => {
  const run = wiz(), said = J(run, 'RAW.split(",").map(a=>a.split(":")[0]).flatMap(st=>["organizer","citizen"].map(k=>[st,k,prStartMoney(k,st)]))');
  assert.equal(said.length, 100); assert.ok(new Set(said.map(x => x[2])).size > 10, "the amount follows the size of the state's districts");
  run('Object.assign(NG,{nm:"Dana Reyes",age:40,start:"citizen",st:"OH"});ngPid("pilot3001");wzBegin()');
  for (const [st, k, money] of said) assert.equal(money, run(`mny(CITSTART.${k}.cash,"seat","${st}")`), st + " " + k);
});
nodeTest("the player keeps their own painting while the newer sets are out of the library", () => {
  const run = wiz(); run("ngPid('c102_25');NG.nm='Dana Reyes';NG.age=56;wzBegin()");
  const m = J(run, "metaOf()"), full = run("pfFile(G.me)"); assert.match(full, /^c102_25/);
  run("G=null;PFL=PFL.filter(e=>!/^c102_/.test(e.i))");
  assert.equal(run("pfIdx().has('c102_25')"), false);
  assert.ok(run(`metaPort(${JSON.stringify(m)},640)`).includes("assets/portraits-new/" + full + ".webp"), "the title and the save list show the chosen face");
  assert.equal(run("pfPick({id:9,P:0,p:'D'})&&!/^c102_/.test(pfPick({id:9,P:0,p:'D'}).i)"), true, "nobody else can be given a face that is not in the library");
});
nodeTest("on every page of the wizard a chosen painting is the same painting, for all of them and at every age", () => {
  const run = wiz();
  assert.deepEqual(J(run, "(()=>{const bad=[];for(const e of PFL)for(const a of [20,30,40,50,60,70]){NG.age=a;ngPid(e.i);const f='portraits-new/'+e.i+pfBand(a,e)+'.webp';if(!cwStage().includes(f)||!prPersonH().includes(f)||!pfImg(ngMe(),100,'').includes(f))bad.push(f)}return bad})()"), []);
});
nodeTest("looking at the opening changes nothing: no seeded random draw, no change to an open career", () => {
  const run = wiz(); run("ngPid('pilot3001');NG.nm='Dana Reyes';wzBegin();var before=JSON.stringify(G)");
  run("prTitleH({wings:'',switcher:''});prChoiceH({wings:'',switcher:''});for(let i=0;i<6;i++){prEffects(i)};stMany();stArriveText()");
  assert.equal(run("JSON.stringify(G)===before"), true);
});
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
nodeTest("launcher: no word is cut off on the ready-made cards, from a narrow window to a wide one", { skip: chromium ? false : "playwright is not installed", timeout: 180000 }, async () => {
  const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30914, desktop: true }); await game.listen();
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await browser.newPage();
    for (const width of [1440, 1181, 1100, 960, 901, 900, 840, 839, 700, 600, 480, 390]) {
      await p.setViewportSize({ width, height: 800 }); await p.goto(game.origin + "/"); await p.waitForSelector(".pr-pp b"); await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => [...document.querySelectorAll(".pr-ppt")].map(t => { const R = document.createRange(); const q = [...t.querySelectorAll("b,small")].flatMap(e => { R.selectNodeContents(e); return [...R.getClientRects()]; }).filter(x => x.width); /* the longer line opens on pointing */ return q.length > 2 && Math.max(...q.map(x => x.right)) <= innerWidth && Math.min(...q.map(x => x.left)) >= 0 && Math.max(...q.map(x => x.bottom)) <= innerHeight; }));
      assert.deepEqual(r, [true, true, true, true], width + " pixels wide");
      const over = await p.evaluate(() => { const B = [...document.querySelectorAll(".pr-ppt b,.pr-ppt small,.op-foot button,.op-play button")].map(e => { const R = document.createRange(); R.selectNodeContents(e); return [e.textContent, R.getBoundingClientRect(), e.closest("button")]; }), out = []; B.forEach(([a, x, p], i) => B.slice(i + 1).forEach(([b, y, q]) => { if (p !== q && x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) out.push(a + " / " + b); })); return out; });
      assert.deepEqual(over, [], width + " pixels wide: no name lies on another or on a button");
    }
  } finally { await browser.close(); game.server.close(); if (game.server.closeAllConnections) game.server.closeAllConnections(); }
});
nodeTest("launcher: two clicks from the title to the first day, the same face throughout, and pointing at a face shows it large", { skip: chromium ? false : "playwright is not installed", timeout: 180000 }, async () => {
  const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30917, desktop: true }); await game.listen();
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } }), errs = []; page.on("pageerror", e => errs.push(String(e)));
    await page.goto("http://127.0.0.1:30917/"); await page.waitForSelector(".pr-new .pr-pp");
    assert.equal(await page.locator(".pr-pp").count(), 4);
    assert.equal(await page.evaluate(() => document.querySelector(".pr-ready").getBoundingClientRect().bottom <= innerHeight), true, "all four people are on screen in a small window");
    await page.locator(".pr-pp").first().click();
    assert.match(await page.locator("#stp h2").innerText(), /^Meet Nora Whitlock$/);
    assert.match(await page.evaluate(() => { Opening.begin(); const b = document.querySelector("#wnext"); return b ? b.textContent + b.className : ""; }), /^Starting your career….*busy/, "the button says it is working, instead of only turning grey");
    await page.waitForFunction(() => typeof G !== "undefined" && G && !document.querySelector(".op"));
    const faces = await page.evaluate(() => [...document.querySelectorAll('img[alt="Portrait of Nora Whitlock"]')].map(i => i.getAttribute("src")));
    assert.ok(faces.length && faces.every(s => /c102_25/.test(s)), "the first page shows the chosen face: " + faces);
    assert.match(await page.locator("#st-arr").innerText(), /Nora Whitlock/, "the arrival names them"); await page.locator("#st-go").click(); await page.locator("#st-arr").waitFor({ state: "detached", timeout: 3000 });
    await page.evaluate(() => { sv("1"); mnGo("main"); }); await page.waitForSelector(".pr-has");
    assert.match(await page.locator(".pr-heroface img").getAttribute("src"), /c102_25/);
    await page.evaluate(() => startFresh()); await page.waitForSelector(".cw-t");
    await page.locator(".cw-t").nth(1).focus(); assert.equal(await page.locator("#pv .cw-peek").count(), 1, "focus shows the face large");
    await page.keyboard.press("Enter"); await page.waitForSelector("#pv .cw-years"); assert.equal(await page.locator("#pv .cw-peek").count(), 0);
    assert.equal(await page.locator("#wnext").isEnabled(), true);
    // The face with the check mark is the face on the next step, for every seventh person on the wall.
    await page.evaluate(() => startFresh()); await page.waitForSelector(".cw-t");
    for (let i = 0, n = await page.locator(".cw-t").count(); i < n; i += 7) {
      const t = page.locator(".cw-t").nth(i); await t.click(); const src = await t.locator("img").getAttribute("src"); await page.locator("#wnext").click();
      assert.equal(await page.locator("#pv img").first().getAttribute("src"), src, "the same picture"); await page.locator(".op-prev").click();
    }
    assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".cw-t")).backgroundImage), /svg/, "a tile shows a figure until its painting has loaded");
    assert.deepEqual(errs, []);
  } finally { await browser.close(); game.server.close(); if (game.server.closeAllConnections) game.server.closeAllConnections(); }
});

nodeTest("in every state the seat count said in creation is the career's, within one seat", () => {
  const run = wiz(); run("Object.assign(NG,{nm:'Dana Reyes',age:40});ngPid('pilot3001')");
  for (const st of J(run, "Object.keys(LEGSPLIT)")) { run(`G=null;ngParty("D");NG.st="${st}";NG.start="office"`); const said = run("prEffects(4)[1][0]"); run("newGame(cfgOf())"); const n = J(run, "['D','R'].map(p=>members('SH').filter(m=>m.p===p).length)"), m0 = said.match(/about <b>(\d+) of (\d+)/), m = m0 && [0, st === "AK" || /Democrat/.test(said) ? "Democrats" : "Republicans", m0[1], m0[2]];
    if (m) { assert.ok(Math.abs(n[m[1] === "Democrats" ? 0 : 1] - m[2]) <= 1, st + ": " + said + " / " + n); assert.equal(n[0] + n[1], +m[3], st); } else assert.ok(Math.abs(n[0] - n[1]) < 6, st + ": " + said + " / " + n); }
});
