"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const desktop=process.env.FEDERALIS_ENGINE||path.resolve(__dirname,"../../desktop-preview");
const {start}=require(path.join(desktop,"tools/runtime-profile/launch.cjs"));
test("Continue after the finale produces campaign audio without restarting output", {timeout:150000},async t=>{
  const game=start(desktop,{testPort:31944,desktop:true});
  await game.listen();
  t.after(()=>game.server.close());
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(()=>{
    const q=window.checkAudio={contexts:0,starts:0,stops:0,notes:0,finals:0};
    window.AudioContext=class extends window.AudioContext{
      constructor(...args){
        super(...args);
        q.ctx=this;q.contexts++;
        const meter=this.createAnalyser(),master=this.createGain();
        meter.fftSize=1024;
        master.connect(meter);q.master=master;
        this.createGain=()=>{delete this.createGain;return master};
        const data=new Float32Array(meter.fftSize);
        q.signal=()=>{meter.getFloatTimeDomainData(data);return data.some(v=>Math.abs(v)>.0005)};
      }
      resume(){q.starts++;return super.resume()}
      suspend(){q.stops++;return super.suspend()}
    };
    const begin=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer.duration>225){
        q.notes++;
        if(q.click)q.noteMs=Math.min(q.noteMs??Infinity,Math.round(1000*(args[0]-q.clock)));
      }else if(!this.loop && Math.abs(this.buffer.duration-12.1)<.02)q.finals++;
      return begin.apply(this,args);
    };
    document.addEventListener("click",e=>{
      if(!e.target.closest('.night button[onclick="enClose()"]'))return;
      q.click=performance.now();q.clock=q.ctx.currentTime;
      const timer=setInterval(()=>{
        if(q.signal()){
          q.audibleMs=Math.round(performance.now()-q.click);
          clearInterval(timer);
        }
      },8);
    },true);
  });
  // Detect the first output sample on the audio thread, even while the UI
  // thread is occupied rebuilding the campaign screen.
  const meterSource=`
    registerProcessor("meter",class extends AudioWorkletProcessor{
      process(inputs){
        const channel=inputs[0][0];
        if(channel && channel.some(v=>Math.abs(v)>.0005))this.port.postMessage(currentTime);
        return true;
      }
    });`;
  const serve=game.server.listeners("request");
  game.server.removeAllListeners("request");
  game.server.on("request",(req,res)=>{
    if(req.url==="/qa-signal.js"){
      res.writeHead(200,{"Content-Type":"text/javascript"});res.end(meterSource);
    }else for(const fn of serve)fn.call(game.server,req,res);
  });
  await p.goto(game.origin);
  await p.getByRole("button",{name:"Settings",exact:true}).press("Enter");
  await p.getByRole("switch",{name:"Instrumental music",exact:true}).press("Space");
  await p.waitForFunction(()=>checkAudio.signal());
  await p.evaluate(()=>{
    MN.on=0;startFresh();
    newGame({st:"OH",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:40,se:"comp",ix:-40,bg:"teacher",pri:["edu","hlt"]});
    G.intro=0;G.run="seat";tab="Office";render();
  });
  await p.waitForFunction(()=>checkAudio.notes>0);
  const counts=()=>p.evaluate(()=>[checkAudio.contexts,checkAudio.starts,checkAudio.stops]);
  const baseline=await counts();
  await p.evaluate(()=>{
    for(let i=0;i<12 && !(G.en && !G.en.seen && G.en.fr?.length);i++){G.inbox=[];tick(1)}
    G.mm=[];render();
  });
  await p.locator("#election-skip").press("Enter");
  await p.waitForFunction(()=>checkAudio.finals===1);
  await p.getByRole("button",{name:"Play theme",exact:true}).waitFor({timeout:25000});
  await p.waitForTimeout(750);
  await p.evaluate(async()=>{
    const q=checkAudio;
    await q.ctx.audioWorklet.addModule("/qa-signal.js");
    const meter=q.worklet=new AudioWorkletNode(q.ctx,"meter");
    q.master.connect(meter).connect(q.ctx.destination);
    q.blocks=[];
    meter.port.onmessage=e=>{
      q.blocks.push(e.data);
      if(q.click && e.data>=q.clock && q.outputMs==null)q.outputMs=Math.round(1000*(e.data-q.clock));
    };
  });
  await p.evaluate(()=>{render();render()});
  assert.deepEqual(await p.evaluate(()=>[checkAudio.ctx.state,checkAudio.signal(),checkAudio.finals]),["running",false,1]);
  await p.locator('.night button[onclick="enClose()"]').press("Enter");
  await p.waitForFunction(()=>checkAudio.audibleMs!=null && checkAudio.outputMs!=null,null,{timeout:3000});
  const timing=await p.evaluate(()=>({firstNoteMs:checkAudio.noteMs,audioThreadSignalMs:checkAudio.outputMs,mainThreadObservationMs:checkAudio.audibleMs}));
  t.diagnostic(JSON.stringify({receipt:game.receipt,...timing}));
  assert.deepEqual(await counts(),baseline);
  assert.ok(timing.firstNoteMs<100 && timing.audioThreadSignalMs<200,JSON.stringify(timing));
  // Confirm a full circuit without a device restart or silent desk.
  const desks=await p.evaluate(()=>TABS.map(row=>row[0]));
  assert.equal(desks.length,15);
  const quiet=[];
  for(const name of desks){
    const edge=await p.evaluate(k=>{
      const start=checkAudio.ctx.currentTime;
      tab=k;render();render();return start;
    },name);
    assert.equal(await p.locator("#main-content").getAttribute("data-screen"),name);
    await p.waitForTimeout(520);
    await p.waitForFunction(()=>checkAudio.signal(),null,{timeout:4500});
    const ms=await p.evaluate(edge=>{
      const times=[edge,...checkAudio.blocks.filter(t=>t>edge && t<edge+.5),edge+.5];
      return Math.round(1000*Math.max(...times.slice(1).map((v,i)=>v-times[i])));
    },edge);
    quiet.push([name,ms]);
  }
  assert.deepEqual(await counts(),baseline);
  await p.evaluate(()=>{tab="Legislature";render()});
  t.diagnostic(JSON.stringify({longestIntervalBetweenSignalsMs:quiet}));
  assert.ok(quiet.every(([,ms])=>ms<250),JSON.stringify(quiet));
  const ambience=()=>p.evaluate(()=>toggleAmbience(document.createElement("button")));
  await ambience();
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(()=>checkAudio.signal()),false);
  await ambience();
  await p.waitForFunction(()=>checkAudio.signal());
  assert.deepEqual(await counts(),baseline);
  assert.deepEqual(errors,[]);
});
