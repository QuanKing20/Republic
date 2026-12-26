// CH153: a signed order stayed on the desk with a Sign button, and signing again stacked another copy of the same order and law.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("a signed order is not signable again until revoked", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    p.setDefaultTimeout(10000);
    await p.goto(pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href);
    await p.locator('button[onclick="mnNew()"]').click();
    const fresh = p.locator('button[onclick="startFresh()"]');
    await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({ state: "visible" });
    if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({ state: "visible" }); }
    if (await p.locator("#pfg").isVisible()) { await p.locator('#pfg button[data-g="pid"]').first().click(); await p.locator("#wnext").click(); }
    await p.locator("#ng-nm").fill("Dana Whitfield"); await p.locator("#wnext").click();
    await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
    await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("OH"); await p.locator("#wnext").click();
    await p.locator("#ng-sd").fill("80"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" });
    await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 9; render(); });
    await p.click("#bar button.big"); await p.waitForTimeout(500);
    await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(300);
    const count = () => p.evaluate(() => ({ ords: G.ex.ord.filter(o => o.st == "active").length, laws: (G.S[G.home].laws || []).length, sign: [...document.querySelectorAll(".main button")].filter(b => /^Sign/.test(b.textContent.trim())).length }));
    const before = await count();
    assert.ok(before.sign >= 1, "the desk must offer an order to sign");
    await p.getByRole("button", { name: /^Sign/ }).first().click(); await p.waitForTimeout(400);
    const one = await count();
    assert.equal(one.ords, before.ords + 1); assert.equal(one.laws, before.laws + 1);
    assert.equal(one.sign, before.sign - 1, "the signed order must leave the Sign list");
    // the central guard: a second signature is refused with a reason and changes nothing
    const r = await p.evaluate(() => { G.cap = 9; const n0 = G.ex.ord.length, r0 = render; let m = ""; render = () => { m = msg; }; try { xOrder("permit", null); } finally { render = r0; } return { n: G.ex.ord.length - n0, msg: m }; });
    assert.equal(r.n, 0); assert.match(r.msg, /already in force/);
    assert.equal((await count()).laws, one.laws);
  } finally { await b.close(); }
});

test("vacancies leave orders accessible and all three desks reflect signing and revocation",()=>{
 const {runtime,ROOT:desktop}=require("./lib/desktop-runtime");
 const run=runtime(desktop);
 run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:80,nm:"Order QA",age:45,start:"office"});G.intro=0;MN.on=0;G.off=1;syncSeat();setExec("gov",G.me);if(!G.ex)exInit();G.ex.nom=[];ags("S")[0].head=0;G.cap=4');
 const desk='officeDeskH({inbox:[],dec:[],sig:[],other:[],total:0})';
 const views=()=>[run(desk),run('ordCatH("S")'),run('EXPROTO.renderString("L2")')];
 const sign=/onclick="xOrder\('permit',null\)"/;
 const initial=views();
 assert.match(initial[0],/has no confirmed head/);
 assert.ok(initial[0].indexOf("has no confirmed head")<initial[0].indexOf("What only you can sign"));
 for(const html of initial)assert.match(html,sign);
 assert.ok(run('xOrder("permit",null)'));
 const after=run("saveText()"),rng=run("R");
 for(const html of views()){
  assert.doesNotMatch(html,sign);
  assert.match(html,/Already in force/);
 }
 assert.equal(run("saveText()"),after);
 assert.equal(run("R"),rng);
 assert.equal(run('xOrder("permit",null)'),false);
 assert.equal(run("G.cap"),3);
 run('xRevoke(G.ex.ord.find(o=>o.st==="active"&&o.nm===ORD.permit.nm(null)).id)');
 for(const html of views())assert.match(html,sign);
 run('G.cap=0');
 for(const html of views())assert.match(html,/<button[^>]*disabled[^>]*onclick="xOrder\('permit',null\)"|<button[^>]*onclick="xOrder\('permit',null\)"[^>]*disabled/);
});
