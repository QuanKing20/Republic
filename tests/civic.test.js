"use strict";
const assert=require("node:assert/strict");
const test=require("node:test");
const path=require("node:path");
const root=path.resolve(__dirname,"../desktop-preview");
const {start}=require(path.join(root,"tools/runtime-profile/launch.cjs"));
let engine;
try {engine=require("playwright")[process.env.CIVIC_ENGINE||"chromium"]} catch {}
test("Civic graphics through the desktop launcher",{skip:!engine,timeout:180000},async t=>{
  const game=start(root,{testPort:31993,desktop:true});
  await game.listen();
  t.after(()=>game.server.close());
  const browser=await engine.launch();
  t.after(()=>browser.close());
  const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  p.setDefaultTimeout(12000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(game.origin+"/");
  await p.waitForFunction(()=>typeof SB!=="undefined"&&SB.ready);
  await p.evaluate(()=>{
    MN.on=0;startFresh();
    newGame({st:"TX",pt:"D",sd:2,ix:-40,se:"safe",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;
    for(let i=0;i<3;i++){if(G.en)enClose();G.inbox=[];tick(1)}
    G.mm=[];
  });
  const open=async name=>{
    await p.evaluate(name=>{tab=name;render()},name);
  };
  // The joined game keeps one set of page pictures, the drawn scenes, so these pages are checked against those (docs/JOINED-COPIES.md).
  await t.test("every page shows its drawn scene, and the picture loads",async()=>{
    for(const name of ["Draft","Laws","Economy","Energy","News"]){
      await open(name);
      const ok=()=>p.evaluate(()=>[...document.querySelectorAll('#main-content img[src*="assets/scenes/"]')].some(i=>i.getClientRects().length&&i.complete&&i.naturalWidth>=1200)
        ||[...document.querySelectorAll("main.view,main.view *")].some(e=>["","::before","::after"].some(x=>/assets\/scenes\//.test(getComputedStyle(e,x).backgroundImage))));
      let seen=false;for(let i=0;i<40&&!seen;i++){seen=await ok();if(!seen)await p.waitForTimeout(100)}
      assert.ok(seen,name+" shows a drawn scene");
    }
  });
  await t.test("each proposal shows its own vote estimate",async()=>{
    await open("Draft");
    const votes=await p.locator(".dfs-vote").evaluateAll(nodes=>nodes.map(n=>[n.getAttribute("aria-label"),n.querySelector("small").dataset.share]));
    assert.equal(votes.length,3);
    for(const [label,share] of votes){
      const [yes,total]=label.match(/\d+/g).map(Number);
      assert.equal(share,Math.round(100*yes/total)+"%");
    }
    await p.locator(".dfstart-card button.s").first().click();
    assert.ok(await p.locator(".draft-editor").isVisible());
  });
  await t.test("law subject matches the register, including at phone width",async()=>{
    await p.setViewportSize({width:390,height:844});
    // The first law is enacted at different times in different simulation builds.
    await p.evaluate(()=>{
      for(let i=0;i<24&&!G.S[G.home].laws?.length;i++){
        if(G.en)enClose();
        G.inbox=[];tick(1);
      }
      if(G.en)enClose();
      G.mm=[];QREP=null;
    });
    await open("Laws");
    const row=p.locator(".ch67-row.on .ch67-art").first();
    assert.equal(await row.getAttribute("data-subject"),await p.locator(".bst-law .bst-print").getAttribute("data-subject"));
    assert.ok(await row.evaluate(e=>!!e.querySelector("svg,img")),"the row has its picture");
    assert.ok(await p.locator(".bst-law h2").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    const word=await p.locator(".ch67-row.on .ch67-t").evaluate(e=>e.textContent.match(/[a-z]{4,}/i)[0]);
    await p.locator("#ch67-q").fill(word);
    await row.waitFor();
  });
  await t.test("every indicator has matching plotted and tabular values",async()=>{
    await p.setViewportSize({width:1440,height:900});
    await open("Economy");
    const tiles=p.locator(".cp-econ .cp-tile");
    assert.ok(await tiles.count()>=4);
    for(const tile of await tiles.all()){
      await tile.click();
      const summary=p.locator(".econ-series summary");
      await summary.focus();await p.keyboard.press("Enter");
      await p.locator(".econ-series table").waitFor();
      const rows=await p.locator(".econ-series tr").evaluateAll(rr=>rr.map(r=>Array.from(r.cells,c=>c.textContent).join(" / ")));
      assert.ok(rows.length>=2);
      assert.deepEqual(await p.locator(".cp-bigchart circle title").allTextContents(),rows);
    }
  });
  await t.test("energy mix has labels for small sources and switches geography",async()=>{
    await open("Energy");
    const bar=p.locator(".ch76-sbar");
    assert.match(await bar.getAttribute("aria-label"),/Natural gas/);
    assert.ok(await p.locator(".ch76-legend li").count()>0);
    await p.locator(".subnav button").filter({hasText:"The nation"}).click();
    assert.match(await p.locator("main.view").innerText(),/Power across the nation/i);
    await p.locator(".subnav button").filter({hasText:"Your grid"}).click();
    await bar.waitFor();
  });
  await t.test("newspaper navigation clears the masthead in each edition",async()=>{
    for(const width of [1440,1138,390]){
      await p.setViewportSize({width,height:844});await open("News");
      for(const title of ["Commonwealth Herald","The Free Dispatch","The Capitol Ledger"]){
        await p.locator(".mp-nav button").filter({hasText:title}).click();
        const head=p.locator(".mp-mast h2");
        assert.ok((await head.textContent()).includes(title));
        assert.ok(await head.evaluate(e=>e.getBoundingClientRect().top>=document.querySelector(".mp-nav").getBoundingClientRect().bottom-1&&e.scrollWidth<=e.clientWidth+1),title+" "+width);
        assert.ok(await p.locator("#mp-headline").evaluate(e=>parseInt(getComputedStyle(e).color.match(/\d+/)[0])<100));
      }
      await p.locator(".mp-nav button").filter({hasText:"Poll Watch"}).click();
      assert.ok(await p.locator('.mp[data-paper="watch"]').isVisible());
    }
  });
  assert.deepEqual(errors,[]);
});
