"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path");
const root=path.resolve(process.env.STUDIO_ROOT||"desktop-preview");
test("Lobbying, drafting, voting and Automatic feedback",{timeout:480000},async t=>{
 const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:31154});
 await game.listen();t.after(()=>game.server.close());t.diagnostic(JSON.stringify(game.receipt));
 const b=await chromium.launch();t.after(()=>b.close());
 const p=await b.newPage({reducedMotion:"reduce"});p.setDefaultTimeout(20000);
 const errors=[];p.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
 await p.evaluate(()=>{
   window.cueNotes=0;
   window.lastCueEnd=0;
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(time){
     if(new Error().stack.includes("at answer (")){cueNotes++;window.clockCtx=this.context;lastCueEnd=Math.max(time+1.25,lastCueEnd)}
     return start.call(this,time);
   };
   ST.music=1;ST.musicVolume=42;ST.soundtrack="auto";ST.amb=0;
 });
 await p.keyboard.press("Shift");
 for(const [width,height] of [[1280,720],[960,600],[1440,900],[1706,919]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{
    MN.on=0;startFresh();newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"safe",nm:"Dana Whitfield",age:52,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;G.mm=[];tab="Legislature";CHV="SH";G.cap=4;render();cueNotes=0;
   });
   const capture=async(key,sel)=>{
    const el=p.locator(sel).first();await el.evaluate(e=>e.scrollIntoView({block:"start",behavior:"instant"}));
    await p.waitForTimeout(350);
    console.log(key,width,await el.innerText());
    if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,key+width+".png")});
    assert.ok(await el.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   };
   const old=await p.evaluate(()=>[G.cap,G.n.q,R]);
   const picker=p.getByLabel("Bill to lobby").first();
   for(let i=0;i<await picker.locator("option").count();i++){
    await picker.selectOption({index:i});
    if(await p.locator(".sess-contact button").count())break;
   }
   assert.deepEqual(await p.evaluate(()=>[G.cap,G.n.q,R]),old);
   await capture("Lobby",".sess-call");
   await p.locator(".sess-contact button").first().press("Enter");
   assert.ok(await p.evaluate(()=>G.cv&&cueNotes>0));
   await p.evaluate(()=>{cvAct("leave");tab="Draft";render();cueNotes=0});
   const tx=p.locator("#tx");
   await tx.fill(await p.evaluate(()=>dfEx()));await p.waitForFunction(()=>clockCtx.currentTime>lastCueEnd);
   await capture("Draft",".sess-draft");
   await p.getByRole("button",{name:"Analyze bill",exact:true}).first().press("Enter");
   console.log(await p.evaluate(()=>[DR?.P.length,cueNotes]));assert.ok(await p.evaluate(()=>DR?.P.length&&cueNotes>0));
   await capture("Review",".sess-draft");
   await tx.fill((await tx.inputValue())+" More text.");
   assert.match(await p.locator("#session-steps").innerText(),/Analysis needed/i);
   await p.evaluate(()=>{
    startFresh();newGame({st:"OH",pt:"D",sd:9,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;for(let n=0;n<6;n++){if(G.en)enClose();G.inbox=[];tick(1)}G.mm=[];tab="Office";render();cueNotes=0;
   });
   await capture("Vote",".dk-staged .sess-vote");
   await p.locator(".dk-staged .sess-vote summary").first().press("Enter");
   await p.locator(".dk-staged button").filter({hasText:/Yea/i}).first().press("Enter");
   assert.ok(await p.evaluate(()=>cueNotes>0&&Object.keys(G.act).some(k=>/^v\d+$/.test(k))));
 }
 assert.deepEqual(errors,[]);
});
