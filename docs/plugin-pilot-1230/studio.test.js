"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path");
const root=path.resolve(process.env.STUDIO_ROOT||"desktop-preview");
test("Campaign operations and Automatic feedback",{timeout:240000},async t=>{
 const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:31047});
 await game.listen();t.after(()=>game.server.close());t.diagnostic(JSON.stringify(game.receipt));
 const b=await chromium.launch();t.after(()=>b.close());
 const p=await b.newPage({reducedMotion:"reduce"});p.setDefaultTimeout(20000);
 const errors=[];p.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
 await p.evaluate(()=>{
   window.cueNotes=0;
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(time){
     if(new Error().stack.includes("at answer ("))cueNotes++;
     return start.call(this,time);
   };
   ST.music=1;ST.musicVolume=42;ST.soundtrack="auto";ST.amb=0;
 });
 await p.keyboard.press("Shift");
 for(const [width,height] of [[1280,720],[960,600],[1440,900],[1706,919]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{
    MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"safe",nm:"Dana Whitfield",age:52,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;G.mm=[];ST.elx=1;tab="Elections";setRun("seat");G.cap=4;G.cash=adAmt(G.camp,2,"nat")*2;
    who(endTargets()[0].id).rel=22;render();cueNotes=0;
   });
   const open=async key=>{
    const button=p.locator('[data-studio="'+key+'"]');
    const snap=()=>p.evaluate(()=>[G.n.q,G.cap,G.cash,R]);
    const old=await snap();await button.press("Enter");
    assert.ok(await button.evaluate(e=>e===document.activeElement&&e.ariaExpanded==="true"));
    await p.locator(".cs-desk").evaluate(e=>e.scrollIntoView({block:"start",behavior:"instant"}));
    await p.waitForTimeout(280);assert.deepEqual(await snap(),old);
    assert.ok(await p.locator(".cs-desk").evaluate(e=>e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll("button")].every(x=>x.scrollWidth<=x.clientWidth+2)));
    if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,key+width+".png")});
    console.log(key,width);
   };
   const cue=async n=>assert.equal(await p.evaluate(()=>{render();let n=cueNotes;cueNotes=0;return n}),n);
   await open("support");
   await p.locator("#cs-panel button:enabled").first().press("Enter");await cue(10);
   assert.equal(await p.evaluate(()=>G.camp.cs[0].el.length),1);
   await p.locator("#cs-panel button:enabled").first().press("Enter");await cue(9);
   await open("funds");
   const cash=await p.evaluate(()=>G.cash);await p.locator("#cs-panel button").press("Enter");await cue(11);
   assert.ok(await p.evaluate(()=>G.cash)>cash);
   await open("ads");await p.locator('#cs-panel button[onclick*=rec]').first().press("Enter");await cue(10);
   await p.evaluate(()=>{G.cash=adAmt(G.camp,1,"nat");adBuy("rec",1,"nat")});
   assert.equal(await p.evaluate(()=>G.cash),0);await cue(10);
   await p.evaluate(()=>adBuy("rec",1,"nat"));await cue(0);
   if(width===1280){
     await p.evaluate(()=>{
      const c=G.camp;c.ph="gen";c.nom.D=G.me;c.nom.R=c.hop.R[0];G.cash=adAmt(c,1,"nat")*4;
      Object.assign(c.nom.R,{sc:1,yrs:4,ideo:0,cash:90});render();cueNotes=0;
     });
     await p.locator('#cs-panel button[onclick*=att]').first().press("Enter");await cue(12);
     await p.evaluate(()=>{const c=G.camp,m=c.nom.R;Object.assign(m,{sc:0,yrs:4,ideo:-c.dl/40*.6,cash:90});render()});
     await p.locator('#cs-panel button[onclick*=att]').first().press("Enter");await cue(10);
   }
   await p.evaluate(()=>{ST.soundtrack="hours";syncScore();G.cap=2;fund();ST.soundtrack="auto";syncScore()});await cue(0);
 }
 assert.deepEqual(errors,[]);
});
