"use strict";
// One real-time career on an assembled build. Only an isolated synthetic save.
// node portrait-music-session.cjs <assembled desktop> <new evidence directory>
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]),dir=path.resolve(process.argv[3]);
fs.mkdirSync(dir);
const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{testPort:31941,desktop:true});
const report={receipt:game.receipt,warmTransitions:true,seed:5,actions:[],errors:[],warnings:[],requests:[],portraits:0};
const store=()=>fs.writeFileSync(path.join(dir,"session.json"),JSON.stringify(report,null,2));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 await game.listen();
 const browser=await chromium.launch();
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 p.setDefaultTimeout(12000);
 p.on("pageerror",e=>report.errors.push(e.message));
 p.on("response",r=>{
   if(r.url().includes("portraits-new/")&&r.ok())report.portraits++;
   if(r.url().includes("/assets/audio/"))report.requests.push([r.url().split("/").pop(),r.status()]);
   if(r.status()>=400)report.errors.push(r.status()+" "+r.url().split("/").pop());
 });
 await p.exposeFunction("saveSoundChunk",s=>fs.appendFileSync(path.join(dir,"session.webm"),Buffer.from(s,"base64")));
 await p.addInitScript(()=>{
   const q=window.musicQA={events:[],levels:[],buffers:[],synth:0,notes:0,recording:"off"};
   const original=window.AudioContext;
   window.AudioContext=class extends original{
    constructor(){
     super(...arguments);q.ctx=this;
     q.transitions=[];
     const track=kind=>q.transitions.push([kind,performance.now()/1000,this.currentTime,this.state]);
     this.addEventListener("statechange",()=>track("state"));
     for(const key of ["suspend","resume"]){
       const fn=this[key].bind(this);
       this[key]=()=>{track(key);return fn()};
     }
     const master=this.createGain(),meter=this.createAnalyser();
     master.connect(meter);meter.fftSize=4096;
     this.createGain=()=>{delete this.createGain;return master};
     const samples=new Float32Array(meter.fftSize);
     setInterval(()=>{
       meter.getFloatTimeDomainData(samples);
       let peak=0,sum=0;
       for(const v of samples){peak=Math.max(peak,Math.abs(v));sum+=v*v}
       q.levels.push([+this.currentTime.toFixed(3),+Math.sqrt(sum/samples.length).toFixed(6),+peak.toFixed(6),this.state,performance.now()/1000]);
     },100);
     try{
       const tap=this.createMediaStreamDestination();master.connect(tap);
       q.rec=new MediaRecorder(tap.stream,{mimeType:"audio/webm;codecs=opus",audioBitsPerSecond:96000});
       q.writes=Promise.resolve();
       q.rec.ondataavailable=e=>{
         q.writes=q.writes.then(async()=>{
           const data=new Uint8Array(await e.data.arrayBuffer());let s="";
           for(let j=0;j<data.length;j+=32768)s+=String.fromCharCode(...data.subarray(j,j+32768));
           await window.saveSoundChunk(btoa(s));
         });
       };
       q.rec.start(5000);q.recording="on";
     }catch(e){q.recording=e.message}
    }
   };
   const sample=AudioBufferSourceNode.prototype.start, synth=OscillatorNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
    const now=+this.context.currentTime.toFixed(3);
    const phase=document.querySelector(".rd-count")?.dataset.mix;
    const desk=phase||document.querySelector("#main-content")?.dataset.screen||"Menu";
    if(this.buffer.duration>225){
     q.notes++;
     q.events.push([+(args[0]||now).toFixed(3),desk,args[1]/4,+this.playbackRate.value.toFixed(4)]);
    }else q.buffers.push([now,desk,+this.buffer.duration.toFixed(2),this.loop]);
    return sample.apply(this,args)
   };
   OscillatorNode.prototype.start=function(...args){q.synth++;return synth.apply(this,args)};
 });
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&typeof MN!=="undefined");
 await p.getByRole("button",{name:"Settings",exact:true}).press("Enter");
 const toggle=p.getByRole("switch",{name:"Instrumental music",exact:true});
 await toggle.press("Space");
 await p.waitForFunction(()=>musicQA.buffers.length && musicQA.ctx.state==="running");
 const started=performance.now();report.start=new Date().toISOString();
 const status=()=>p.evaluate(()=>{
   const q=musicQA;
   return {clock:q.ctx.currentTime,screen:document.querySelector(".rd-count")?.dataset.mix||document.querySelector("#main-content")?.dataset.screen||"Menu",state:q.ctx.state,notes:q.notes,synth:q.synth,buffers:q.buffers.slice(),recording:q.recording,transitions:q.transitions.slice(),quarter:typeof G!=="undefined"?G?.n?.q:null};
 });
 const mark=async label=>{
   const data=await status();report.last={label,wall:(performance.now()-started)/1000,...data};
   if(label!=="heartbeat"){report.actions.push(report.last);console.log(label,data.clock.toFixed(1),data.screen,data.notes)}
   store();
 };
 const wait=async target=>{
   for(;;){
     const now=(performance.now()-started)/1000;
     if(now>=target)return;
     await pause(Math.min(14000,(target-now)*1000));await mark("heartbeat");
   }
 };
 const fresh=()=>p.evaluate(()=>{
   MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:40,bg:"teacher",pri:["edu","hlt"],start:"office"});
   G.intro=0;tab="Office";render();
 });
 const go=async name=>{
   const button=p.locator(".rail nav .nv").nth(await p.evaluate(k=>TABS.findIndex(row=>row[0]===k),name));
   try{await button.press("Enter",{timeout:3000})}catch{await p.evaluate(k=>{tab=k;PRO=null;render()},name)}
   if(await p.evaluate(()=>tab)!==name)await p.evaluate(k=>{tab=k;PRO=null;render()},name);
 };
 const election=()=>p.evaluate(()=>{
   G.run="seat";for(let i=0;i<12&&!(G.en&&!G.en.seen&&G.en.fr?.length);i++){G.inbox=[];tick(1)}
   G.mm=[];render();if(!document.querySelector(".rd-count"))throw Error("No election overlay");
 });
 const actions=[
  [0,"Title",()=>p.locator(".set-mn .back").click()],
  [85,"New career",fresh],[139,"Stories"],[183,"People"],[222,"Elections"],
  [232,"Run for a seat",()=>p.evaluate(()=>{setRun("seat");render()})],
  [248,"Debate practice",async()=>{await p.locator(".rd-debate summary").press("Enter");await p.locator(".rd-practice").press("Enter")}],
  [275,"Office"],[315,"Legislature"],[372,"Draft"],[417,"Legislature"],[448,"Laws"],
  [485,"Executive"],[545,"State"],[579,"Energy"],[614,"Economy"],[656,"News"],
  [702,"Courts"],[758,"Justice"],[804,"History"],[852,"Elections"],[900,"Start returns",election],
  [926,"First report"],[943,"Second report"],[960,"Third report"],[978,"Fourth report"],
  [992,"Final call",()=>p.locator("#election-skip").press("Enter")],
  [1012,"Accept outcome",()=>p.locator('.night button[onclick="enClose()"]').press("Enter")],
  [1040,"Office"],[1095,"People"],[1135,"Stories"],[1170,"Legislature"],[1220,"Draft"],
  [1260,"Laws"],[1290,"Executive"],[1340,"News"],[1380,"Economy"],[1414,"State"],
  [1450,"Energy"],[1482,"Courts"],[1510,"Justice"],[1530,"History"],
  [1570,"Office"],[1760,"Elections"],[1790,"Office"]
 ];
 for(const [target,label,fn] of actions){
   await wait(target);
   try{
    if(fn)await fn();
    else if(label.endsWith("report"))await p.locator("#election-step").press("Enter");
    else await go(label);
   }catch(e){report.warnings.push([target,label,e.message.slice(0,180)])}
   await mark(label);
   if([85,248,900,992,1570].includes(target))await p.screenshot({path:path.join(dir,target+".png")});
 }
 await wait(1802);
 let end=await status();
 while(end.clock<1800 && performance.now()-started<1950000){await pause(5000);end=await status()}
 await mark("End");
 report.end=new Date().toISOString();
 const stats=await p.evaluate(async()=>{
   const q=musicQA;
   if(q.rec?.state==="recording"){
     await new Promise(resolve=>{q.rec.onstop=resolve;q.rec.stop()});
     await q.writes;
   }
   return {notes:q.events,levels:q.levels,buffers:q.buffers,transitions:q.transitions};
 });
 fs.writeFileSync(path.join(dir,"signal.json"),JSON.stringify(stats));
 store();
 assert.ok(report.last.wall>=1800 && report.last.clock>=1800 && report.portraits>0);
 assert.deepEqual(report.errors,[]);
 }finally{store();await browser.close();game.server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
