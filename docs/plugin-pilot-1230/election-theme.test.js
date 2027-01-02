"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const { chromium } = require("playwright");
const desktop=process.env.FEDERALIS_ENGINE||path.resolve(__dirname,"../../desktop-preview");
const {start}=require(path.join(desktop,"tools/runtime-profile/launch.cjs"));

test("Election orchestra follows published phases, survives redraws and yields to Chamber", {timeout: 90000}, async t => {
  const game = start(desktop, { testPort: 30661, desktop: true });
  await game.listen();
  t.after(() => game.server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  p.setDefaultTimeout(12000);
  const errors = [], requests = [], types = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("request", r => { if (r.url().endsWith("election-orchestra.ogg")) requests.push(r.url()); });
  p.on("response", r => { if (r.ok() && r.url().endsWith("election-orchestra.ogg")) types.push(r.headers()["content-type"]); });
  await p.goto(game.origin);
  await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined");
  await p.evaluate(() => {
    window.themes = [];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      themes.push(this);
      this.addEventListener("ended",()=>this.finished=true);
      return start.apply(this,args);
    };
    const play = Audio.prototype.play;
    Audio.prototype.play = function() {
      if (this.src.endsWith(".ogg")) window.room = this;
      return play.call(this);
    };
    MN.on = 0; startFresh();
    newGame({st:"OH",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:40,se:"comp",ix:-40,bg:"teacher",pri:["edu","hlt"]});
    G.intro = 0; G.run = "seat"; ST.amb = 1; tab = "Legislature"; render();
  });
  await p.waitForFunction(() => window.room && !room.paused);
  await p.evaluate(() => {
    for (let i=0; i<12 && !(G.en && !G.en.seen && G.en.fr?.length); i++) { G.inbox=[]; tick(1); }
    G.mm=[]; tab="Legislature"; render();
  });
  const play = p.getByRole("button",{name:"Play theme",exact:true});
  const stop = p.getByRole("button",{name:"Stop theme",exact:true});
  const playing = () => p.waitForFunction(()=>themes.length && !themes.at(-1).finished && themes.at(-1).context.state==="running");
  await play.waitFor();
  assert.ok(await p.evaluate(() => room.paused));
  assert.deepEqual(requests,[]);
  await play.press("Enter"); await playing();
  assert.ok(types.length && types.every(type => type==="audio/ogg"));
  assert.ok(await p.evaluate(()=>themes[0].loop));
  await p.evaluate(()=>{render();render()});
  assert.equal(await p.evaluate(()=>themes.length),1);
  await p.locator("#election-step").press("Enter");
  await stop.waitFor();
  await stop.press("Space");
  await p.waitForFunction(()=>themes.at(-1).context.state==="suspended");
  const stopped=await p.evaluate(()=>themes.length);
  await p.evaluate(()=>{ST.streamMute=1;render();toggleNightTheme()});
  assert.ok(await p.locator("#night-theme").isDisabled());
  assert.equal(await p.evaluate(()=>themes.length),stopped);
  await p.evaluate(()=>{ST.streamMute=0;render()});
  await play.press("Space");
  await p.waitForFunction(n=>themes.length>n,stopped);
  const phases=await p.evaluate(async()=>{
    const e=G.en,frames=e.fr,t=e.t,results=[];
    for(const [phase,D,R,pct] of [["count",55,45,25],["close",51,49,50],["turn",43,57,55],["late",60,40,80]]){
      e.fr=[{D:55,R:45,pct:10},{D,R,pct},frames.at(-1)];e.t=2;render();
      await new Promise(requestAnimationFrame);
      const src=themes.at(-1),buf=src.buffer,data=buf.getChannelData(0);
      const actual=document.querySelector(".rd-count").dataset.mix;
      e.fr[2]={D:0,R:100,pct:100};render();
      await new Promise(requestAnimationFrame);
      results.push([actual,src.loop,Math.round(buf.duration*100),src===themes.at(-1),
        Math.abs(data.at(-1)-data[0])<.02,data.some(x=>Math.abs(x)>.005)]);
    }
    e.t=t;e.fr=frames;render();
    return results;
  });
  assert.deepEqual(phases,[["count",true,1000,true,true,true],["close",true,1000,true,true,true],
    ["turn",true,500,true,true,true],["late",true,1000,true,true,true]]);
  assert.equal(requests.length,1);
  assert.ok(await p.evaluate(()=>themes.every(src=>src.loop)));
  if (process.env.PILOT_SHOTS) await p.screenshot({path:path.join(process.env.PILOT_SHOTS,"election-desk.png")});
  await p.locator("#election-skip").click();
  await p.waitForFunction(()=>!themes.at(-1).loop);
  assert.ok(await p.evaluate(()=>Math.abs(themes.at(-1).buffer.duration-12.1)<.01));
  await p.setViewportSize({width:390,height:844});
  assert.ok(await stop.evaluate(el => el.getBoundingClientRect().right<=innerWidth));
  assert.ok(await p.locator("#broadcast-winner").evaluate(el => {
    const node = el.firstChild, start = node.textContent.indexOf("Whitfield");
    if (start < 0) return false;
    const range = document.createRange();
    range.setStart(node,start);
    range.setEnd(node,start+"Whitfield".length);
    return range.getClientRects().length === 1;
  }), "the winner's surname fits on one line at 390px");
  if (process.env.PILOT_SHOTS) await p.screenshot({path:path.join(process.env.PILOT_SHOTS,"election-desk-narrow.png")});
  await play.waitFor({timeout:16000});
  assert.equal(await p.evaluate(()=>themes.filter(src=>!src.loop).length),1);
  await play.click(); await playing();
  await p.evaluate(() => {
    Object.defineProperty(document,"hidden",{value:true,configurable:true});
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.waitForFunction(()=>themes.at(-1).context.state==="suspended" && room.paused);
  await p.evaluate(() => {delete document.hidden;document.dispatchEvent(new Event("visibilitychange"));});
  await play.click(); await playing();
  await p.locator('.night button[onclick="enClose()"]').click();
  await p.waitForFunction(() => themes.at(-1).context.state==="suspended" && room.paused);
  await p.setViewportSize({width:1440,height:900});
  await p.getByRole("button",{name:"Chamber",exact:true}).click();
  await p.waitForFunction(() => !room.paused);
  assert.deepEqual(errors,[]);
  t.diagnostic(JSON.stringify(game.receipt));
});
