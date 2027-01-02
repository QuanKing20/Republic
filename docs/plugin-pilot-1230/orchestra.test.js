"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), path=require("node:path");
const {chromium}=require("playwright");
const root=process.env.FEDERALIS_ENGINE||path.resolve(__dirname,"../../desktop-preview");
test("only the latest visible phase starts after a slow decode, with synthesis on missing media", {timeout:90000}, async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const p=await browser.newPage();
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  let release;
  const held=new Promise(resolve=>release=resolve);
  let requests=0;
  await p.route("http://score.test/**",async r=>{
    if(r.request().url().endsWith(".ogg")){
      requests++;
      if(requests===1){
        await held;
        return r.fulfill({path:path.join(root,"assets/audio/election-orchestra.ogg"),contentType:"audio/ogg"});
      }
      return r.fulfill({status:404,body:""});
    }
    return r.fulfill({contentType:"text/html",body:'<div class="night"><div class="rd-count" data-mix="opening"></div></div>'});
  });
  await p.goto("http://score.test/");
  await p.evaluate(()=>{
    window.ST={music:1,musicVolume:40,soundtrack:"auto"};
    window.G={me:{},al:{ev:[]}};window.MN={on:0};window.tab="Elections";
    window.nightThemePlaying=()=>true;
    window.sources=[];window.notes=0;
    const play=AudioBufferSourceNode.prototype.start,osc=OscillatorNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...a){sources.push(this);return play.apply(this,a)};
    OscillatorNode.prototype.start=function(...a){notes++;return osc.apply(this,a)};
  });
  await p.addScriptTag({path:path.join(root,"src/score.js")});
  const wait=p.waitForRequest("**/election-orchestra.ogg");
  await p.keyboard.press("Shift");
  await wait;
  await p.evaluate(()=>{
    for(const phase of ["count","close","turn","late","final"]){
      document.querySelector(".rd-count").dataset.mix=phase;
      syncScore();
    }
  });
  release();
  await p.waitForFunction(()=>sources.length);
  assert.deepEqual(await p.evaluate(()=>[sources.length,sources[0].loop,notes]),[1,false,0]);
  assert.equal(requests,1);
  await p.evaluate(()=>{
    document.querySelector(".night").remove();MN.on=1;syncScore();
  });
  await p.waitForFunction(()=>notes>0);
  assert.equal(requests,2);
  assert.deepEqual(errors,[]);
});

test("live music covers a delayed election master until the latest visible phase is ready",async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const p=await browser.newPage();
  let release;
  const held=new Promise(resolve=>release=resolve);
  await p.route("http://transition.test/**",async r=>{
    if(r.request().url().endsWith("election-orchestra.ogg")){
      await held;
      return r.fulfill({path:path.join(root,"assets/audio/election-orchestra.ogg"),contentType:"audio/ogg"});
    }
    if(r.request().url().endsWith(".ogg"))return r.fulfill({status:404,body:""});
    return r.fulfill({contentType:"text/html",body:"<main></main>"});
  });
  await p.goto("http://transition.test/");
  await p.evaluate(()=>{
    window.ST={music:1,musicVolume:35,soundtrack:"auto"};
    window.G={me:{},al:{ev:[]}};window.MN={on:0};window.tab="Office";
    window.nightThemePlaying=()=>true;
    window.clips=[];window.liveNotes=0;
    const play=AudioBufferSourceNode.prototype.start,osc=OscillatorNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...a){clips.push(this.buffer.duration);return play.apply(this,a)};
    OscillatorNode.prototype.start=function(...a){liveNotes++;return osc.apply(this,a)};
  });
  await p.addScriptTag({path:path.join(root,"src/score.js")});
  await p.keyboard.press("Shift");
  await p.waitForFunction(()=>liveNotes>0);
  await p.evaluate(()=>{
    document.body.innerHTML='<div class="night"><div class="rd-count" data-mix="opening"></div></div>';
    tab="Elections";syncScore();liveNotes=0;
  });
  await p.waitForFunction(()=>liveNotes>0,null,{timeout:2500});
  await p.evaluate(()=>{document.querySelector(".rd-count").dataset.mix="late";syncScore()});
  release();
  await p.waitForFunction(()=>clips.length===1);
  assert.deepEqual(await p.evaluate(()=>clips),[10]);
});
