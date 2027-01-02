"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path");
const root=path.resolve(process.env.FEDERALIS_ENGINE||process.env.RETURNS_ROOT||"desktop-preview");
test("Federal directories, rehearsals, debate outcome and live election music",{timeout:480000},async t=>{
 const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:31038});
 await game.listen();t.after(()=>game.server.close());t.diagnostic(JSON.stringify(game.receipt));
 const b=await chromium.launch();t.after(()=>b.close());
 const p=await b.newPage({reducedMotion:"reduce"});p.setDefaultTimeout(25000);
 const errors=[];p.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
 await p.evaluate(()=>{
   window.countNotes=0;window.cueNotes=0;
   const sample=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer.duration<15)countNotes++;
     if(this.buffer.duration>225 && new Error().stack.includes("at answer ("))cueNotes++;
     return sample.apply(this,args);
   };
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(time){
     const stack=new Error().stack;
     if(stack.includes("at Object.play ("))countNotes++;
     if(stack.includes("at answer ("))cueNotes++;
     return start.call(this,time);
   };
   ST.music=1;ST.musicVolume=42;ST.soundtrack="auto";ST.amb=0;
 });
 await p.keyboard.press("Shift");
 const init=()=>p.evaluate(()=>{
  MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"safe",nm:"Dana Whitfield",age:52,bg:"teacher",pri:["edu","hlt"],start:"office"});
  G.intro=0;G.mm=[];ST.elx=1;tab="Legislature";CHV="SH";render();
 });
 for(const [width,height] of [[1280,720],[960,600],[1440,900],[1706,919]]){
   await p.setViewportSize({width,height});await init();
   const capture=async(name,selector)=>{
     console.log(name,width);
     const loc=p.locator(selector).first();await loc.waitFor({state:"visible"});
     await loc.evaluate(e=>e.scrollIntoView({block:"start",behavior:"instant"}));
     await p.waitForTimeout(250);
     const [w,over]=await loc.evaluate(e=>[e.clientWidth,e.scrollWidth-e.clientWidth]);
     assert.ok(w>180&&over<=3,JSON.stringify({name,width,w,over}));
     if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,name+width+".png")});
   };
   for(const ch of ["USH","USS"]){
     await p.locator("#lgx-tab-"+ch).press("Enter");
     await p.locator(".rd-congress summary").press("Enter");
     await capture(ch,".rd-congress");
     const ok=await p.evaluate(ch=>{
       const desk=document.querySelector(".rd-congress");
       const ids=[G.ld[ch].lead,G.ld[ch].min,...G.cm[ch].flatMap(c=>[c.chair,c.rank])].filter(id=>id!=null&&who(id));
       return desk.open&&ids.every(id=>desk.querySelector('[onclick="openPro('+id+')"]'))&&desk.querySelectorAll(".rd-grid h4").length===G.cm[ch].length;
     },ch);
     assert.ok(ok,ch);
   }
   await p.evaluate(()=>{tab="Elections";setRun("seat");render();cueNotes=0});
   assert.equal(await p.locator(".rd-debate").count(),1);await p.locator(".rd-debate summary").press("Enter");await capture("Stage",".rd-debate");
   const cap=await p.evaluate(()=>G.cap);
   await p.locator(".rd-practice").press("Enter");
   assert.deepEqual(await p.evaluate(()=>[G.cap,G.camp.cs[0].prep,cueNotes]),[cap-1,1,10]);
   await p.locator(".rd-practice").press("Enter");assert.ok(await p.locator(".rd-practice").isDisabled());
   await p.evaluate(()=>{
    const c=G.camp;c.ph="gen";c.nom.D=G.me;c.nom.R=c.hop.R[0];render();cueNotes=0;
    debateRun(c);render();
   });
   await capture("Debate",".rd-debate");
   assert.ok(await p.evaluate(()=>[9,11].includes(cueNotes)&&/won\.|No clear winner/.test(document.querySelector(".rd-debate").innerText)));
   await init();
   await p.evaluate(()=>{
    G.run="seat";for(let i=0;i<12&&!(G.en&&!G.en.seen&&G.en.fr?.length);i++){G.inbox=[];tick(1)}
    G.mm=[];render();countNotes=0;
   });
   await p.waitForFunction(()=>countNotes>0);
   if(width===1280){
     const phases=await p.evaluate(()=>{
       const e=G.en,keep=e.fr;
       const observations=[];
       for(const [D,R,pct] of [[55,45,25],[51,49,50],[43,57,55],[60,40,80]]){
         e.fr=[{D:55,R:45,pct:10},{D,R,pct},keep.at(-1)];e.t=2;render();
         observations.push(document.querySelector(".rd-count").dataset.mix);
       }
       e.t=0;e.fr=keep;render();return observations;
     });
     assert.deepEqual(phases,["count","close","turn","late"]);
   }
   await p.locator("#election-step").press("Enter");
   await p.locator(".rd-count summary").press("Enter");
   assert.ok(await p.evaluate(()=>{
     const before=document.querySelector(".rd-count").outerHTML;
     const e=G.en,f=e.fr.at(-1),w=e.w;
     e.fr[e.fr.length-1]={D:0,R:100,pct:100};e.w="Future result";render();
     const after=document.querySelector(".rd-count").outerHTML;
     e.fr[e.fr.length-1]=f;e.w=w;render();return before===after;
   }));
   await p.locator("#election-step").press("Enter");
   await capture("Reports",".nva-desk");
   assert.equal(await p.locator(".rd-tape>div").count(),2);
   await p.locator(".rd-count summary").press("Enter");
   await p.locator("#election-skip").press("Enter");
   await capture("Result",".nva-desk");
   assert.equal(await p.locator(".rd-count").getAttribute("data-mix"),"final");
   await p.locator(".nva-actions button").first().press("Enter");
   await p.locator(".night").waitFor({state:"detached"});
 }
 assert.deepEqual(errors,[]);
});
