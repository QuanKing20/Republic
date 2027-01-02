"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const desktop=process.env.FEDERALIS_ENGINE||path.resolve(__dirname,"../../desktop-preview");
test("the instrument bank serves all 15 screens, responds to an election and falls back if absent",{timeout:120000},async t=>{
  const b=await chromium.launch();t.after(()=>b.close());
  const p=await b.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  let requests=0;
  await p.route("http://ensemble.test/**",r=>{
    if(r.request().url().endsWith("ensemble.ogg")){
      requests++;
      return requests===1?r.fulfill({path:path.join(desktop,"assets/audio/ensemble.ogg"),contentType:"audio/ogg"}):r.fulfill({status:404,body:""});
    }
    return r.fulfill({contentType:"text/html",body:"<main></main>"});
  });
  async function setup(){
    await p.goto("http://ensemble.test/");
    await p.evaluate(()=>{
      Object.assign(window,{tab:"Office",ST:{music:1,musicVolume:35,soundtrack:"auto",streamMute:1},
        MN:{on:0},G:{me:{nm:"Player"},al:{ev:[]}},samples:[],synth:0});
      const start=AudioBufferSourceNode.prototype.start,osc=OscillatorNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(t,offset,length){
        samples.push([this.buffer.duration,offset,length]);
        return start.call(this,t,offset,length);
      };
      OscillatorNode.prototype.start=function(...args){synth++;return osc.apply(this,args)};
    });
    await p.addScriptTag({path:path.join(desktop,"src/score.js")});
    await p.keyboard.press("Shift");
  }
  await setup();
  assert.equal(requests,0);
  await p.evaluate(()=>{ST.streamMute=0;syncScore()});
  await p.waitForFunction(()=>samples.length);
  const before=await p.evaluate(()=>{synth=0;return JSON.stringify(G)});
  for(const screen of ["Office","Draft","Legislature","Laws","Executive","People","Stories","News","Economy","Courts","Justice","State","Energy","History","Elections"]){
    await p.evaluate(screen=>{samples.length=0;tab=screen;syncScore();syncScore()},screen);
    await p.waitForFunction(()=>samples.length);
    assert.ok(await p.evaluate(()=>samples.every(([duration,offset,length])=>Math.abs(duration-228)<.01 &&
      offset%4===0 && offset>=0 && length>0 && offset+length<=duration)),screen);
  }
  assert.equal(before,await p.evaluate(()=>JSON.stringify(G)));
  assert.equal(await p.evaluate(()=>synth),0);
  const events=await p.evaluate(()=>{
    G.en={mine:true,myShare:52,w:"Player",seen:0};samples.length=0;syncScore();
    const hidden=samples.length;
    G.en.seen=1;syncScore();const published=samples.length;syncScore();
    return [hidden,published,samples.length];
  });
  assert.deepEqual(events,[0,9,9]);
  assert.equal(requests,1);
  await setup();
  const failed=p.waitForResponse("**/ensemble.ogg");
  await p.evaluate(()=>{ST.streamMute=0;syncScore()});
  assert.equal((await failed).status(),404);
  await p.waitForFunction(()=>synth>6);
  assert.equal(await p.evaluate(()=>samples.length),0);
  assert.deepEqual(errors,[]);
});
