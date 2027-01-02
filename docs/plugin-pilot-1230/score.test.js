"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const {chromium} = require("playwright");
const desktop=process.env.FEDERALIS_ENGINE||path.resolve(__dirname,"../../desktop-preview");
const {start}=require(path.join(desktop,"tools/runtime-profile/launch.cjs"));
test("instrumental score is opt-in, audible and continuous across the menu and all 15 screens", {timeout:120000},async t=>{
  const game=start(desktop,{testPort:30665,desktop:true});
  await game.listen();
  t.after(()=>game.server.close());
  const b=await chromium.launch();
  t.after(()=>b.close());
  const p=await b.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.addInitScript(()=>{
    window.engines=[];
    window.notes=[];
    window.titles=[];
    window.samples=0;
    const pitches=[31,36,42,49,47,53,57,64,55,62,69,76,69,76,83,48,55,62,69,76,36,43,48,55,60,67,72,79,84,41,48,55,62,69,76,93,53,58,62,65,70,74,60,64,69,76,81,43,50,53,57,60,74,55,65,72,79];
    const play=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.duration>225){
        samples++;
        notes.push([Math.round(pitches[args[1]/4]+12*Math.log2(this.playbackRate.value)),args[0]]);
      }else if(this.buffer?.duration>150)titles.push(this);
      return play.apply(this,args);
    };
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(time) {
      notes.push([Math.round(69+12*Math.log2(this.frequency.value/440)),time]);
      return start.call(this,time);
    };
    const Native=window.AudioContext;if(!Native)return;
    window.AudioContext=class extends Native {
      constructor(){
        super(); engines.push(this);
        window.meter=this.createAnalyser();
        const gain=super.createGain();
        gain.connect(meter);
        this.createGain=Native.prototype.createGain.bind(this);
        window.masterGain=gain;
        const base=this.createGain;
        this.createGain=()=>{this.createGain=base;return gain;};
      }
    };
  });
  await p.goto(game.origin);
  await p.waitForFunction(()=>typeof syncScore==="function" && typeof MN!=="undefined");
  await p.evaluate(()=>mnGo("set"));
  const toggle=p.getByRole("switch",{name:"Instrumental music",exact:true});
  const volume=p.getByRole("slider",{name:"Music volume",exact:true});
  assert.equal(await toggle.getAttribute("aria-checked"),"false");
  assert.equal(await volume.inputValue(),"35");
  assert.equal(await p.evaluate(()=>engines.length),0);
  await toggle.press("Space");
  assert.equal(await toggle.getAttribute("aria-checked"),"true");
  const running=()=>p.waitForFunction(()=>engines.length===1 && engines[0].state==="running");
  const silent=()=>p.waitForFunction(()=>engines[0].state==="suspended");
  await running();
  await p.waitForFunction(()=>{
    const data=new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(data);
    return data.some(v=>Math.abs(v)>.003);
  });
  assert.ok(await p.evaluate(()=>titles.length===1 && titles[0].loop && !notes.length));
  const mute=p.getByRole("switch",{name:"Streamer mute",exact:true});
  await mute.press("Space");await silent();
  assert.equal(await toggle.getAttribute("aria-checked"),"true");
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.rpsSet).streamMute),1);
  await mute.press("Space");await running();
  // A new selection starts with its own tonic, timing and audible output.
  const select=p.getByRole("combobox",{name:"Soundtrack",exact:true});
  assert.equal(await select.inputValue(),"auto");
  for(const [piece,tonic] of [["canvass",33],["river",31],["hours",36],["oath",41],["edition",40],["porch",34],["chambers",37],["record",38]]) {
    await p.evaluate(()=>notes.length=0);
    await select.selectOption(piece);
    await running();
    if(piece==="record")await p.waitForFunction(()=>titles.length===3 && titles.at(-1).loop);
    else await p.waitForFunction(tonic=>notes.some(([note])=>note===tonic),tonic);
    // Sample on the audio clock after the old bus has faded. Sparse phrases
    // can include rests, so allow another note to arrive before failing.
    const switched=await p.evaluate(()=>engines[0].currentTime);
    await p.waitForFunction(switched=>{
      if(engines[0].currentTime-switched<1.1)return false;
      const signal=new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(signal);
      return signal.some(v=>Math.abs(v)>.001);
    },switched);
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.rpsSet).soundtrack),piece);
  }
  assert.ok(await p.evaluate(()=>samples>0),"recorded instruments performed the score");
  await select.selectOption("hours");
  await volume.press("Home");await silent();
  await volume.press("ArrowRight");await running();
  assert.equal(await volume.inputValue(),"5");
  await p.locator(".set-mn .back").click();await running();
  await p.reload(); await p.waitForFunction(()=>typeof ST!=="undefined");
  assert.deepEqual(await p.evaluate(()=>[ST.music,ST.musicVolume,engines.length]),[1,5,0]);
  await p.keyboard.press("Shift"); await running();
  await p.waitForFunction(()=>notes.length>0);
  assert.equal(await p.evaluate(()=>notes[0][0]),36);
  await p.evaluate(()=>mnGo("set"));
  assert.equal(await select.inputValue(),"hours");
  await select.selectOption("auto");
  await p.evaluate(()=>{
    startFresh();MN.on=0;
    newGame({st:"OH",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:40,se:"comp",ix:-40,bg:"teacher",pri:["edu","hlt"]});
    G.intro=0; G.run="seat"; render();
  });
  const names=await p.evaluate(()=>TABS.map(row=>row[0]));
  assert.equal(names.length,15);
  const started=await p.evaluate(()=>engines[0].currentTime);
  for (const name of names) {
    assert.equal(await p.evaluate(name=>{
      tab=name;render();render();
      return document.querySelector("#main-content")?.dataset.screen;
    },name),name);
    await running();
  }
  assert.ok(await p.evaluate(started=>engines[0].currentTime>started,started));
  for(const [screen,tonic] of [["Elections",33],["Stories",34],["Courts",37],["Executive",41],["News",40],["State",31],["History",36],["Office",38],["People",34],["Economy",40],["Justice",37]]) {
    await p.evaluate(screen=>{notes.length=0;tab=screen;render();render()},screen);
    await p.waitForFunction(()=>notes.length>0);
    assert.equal(await p.evaluate(()=>notes[0][0]),tonic);
  }
  await p.evaluate(()=>{ST.amb=1;tab="Legislature";render()});
  await p.waitForFunction(()=>masterGain.gain.value===0 && engines[0].state==="running");
  await p.waitForFunction(()=>{
    const samples=new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(samples);
    return samples.every(v=>Math.abs(v)<.00001);
  });
  await p.evaluate(()=>{tab="Office";render()});await running();
  await p.waitForFunction(()=>masterGain.gain.value>.001);
  await p.evaluate(()=>{
    Object.defineProperty(document,"hidden",{value:true,configurable:true});
    document.dispatchEvent(new Event("visibilitychange"));
  });await silent();
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event("visibilitychange"))});await running();
  await p.evaluate(()=>{
    for(let i=0;i<12 && !(G.en && !G.en.seen && G.en.fr?.length);i++){G.inbox=[];tick(1)}
    G.mm=[];render();
  });
  await p.locator(".night").waitFor();await running();
  await p.locator("#night-theme").click();await silent();
  await p.locator("#night-theme").click();await running();
  await p.evaluate(()=>{ST.soundtrack="hours";syncScore()});await silent();
  await p.evaluate(()=>{ST.soundtrack="auto";syncScore()});await running();
  await p.evaluate(()=>enClose());await running();
  await p.evaluate(()=>mnGo("set"));await toggle.click();await silent();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.rpsSet).music),0);
  await p.addInitScript(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;});
  await p.reload();
  await p.waitForFunction(()=>typeof MN!=="undefined");
  await p.evaluate(()=>mnGo("set"));
  await toggle.click();
  assert.match(await p.locator("#score-status").innerText(),/unavailable/);
  await toggle.click();
  assert.deepEqual(errors,[]);
  t.diagnostic(JSON.stringify(game.receipt));
});
