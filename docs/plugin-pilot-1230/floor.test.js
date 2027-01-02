"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),{chromium}=require("playwright"),path=require("node:path");
const root=path.resolve(process.env.STUDIO_ROOT||"desktop-preview");
test("Committee hearings and negotiations and Automatic feedback",{timeout:240000},async t=>{
 const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:31053});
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
    G.intro=0;G.mm=[];tab="Legislature";CHV="SH";G.cap=4;render();cueNotes=0;
   });
   const capture=async(key,sel)=>{
     const el=p.locator(sel).first();await el.evaluate(e=>e.scrollIntoView({block:"start",behavior:"instant"}));
     await p.waitForTimeout(300);
     if(process.env.PILOT_SHOTS)await p.screenshot({path:path.join(process.env.PILOT_SHOTS,key+width+".png")});
     assert.ok(await el.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   };
   console.log(width,await p.evaluate(()=>[G.bills.length,document.querySelectorAll(".hearing-docket").length,ST.lg]));
   await p.locator(".hearing-docket summary").filter({hasText:/[1-9] pending/}).first().press("Enter");
   await capture("committee",".hearing-docket");
   assert.equal(await p.locator(".hearing-docket").count(),1);
   await p.locator(".lgx-rosters>summary").press("Enter");
   assert.ok(await p.locator(".lgx-committee").first().isVisible());
   const sel=p.getByLabel("Committee seat preference 1").first();
   await sel.selectOption({index:1});
   const notes=()=>p.evaluate(()=>{const n=cueNotes;cueNotes=0;return n});
   assert.ok(await notes()>0);
   console.log(await p.evaluate(()=>{
    const b=G.bills.find(b=>b.ch===CHV&&b.st==="committee")||G.bills.find(b=>b.ch===CHV);
    const m=members(CHV).find(m=>!m.P&&m.id!==b.sp.id);
    talk(m.id,b.id);return [b.t,G.cv?.opts.map(o=>o.id)];
   }));
   assert.ok(await notes()>0);
   await capture("meeting",".meeting-room");
   await p.locator('.meeting-room button[onclick*="ch:owe"]').press("Enter");
   assert.ok(await notes()>0);
   assert.match(await p.locator(".fd-count").innerText(),/Vote promised/i);
   await p.locator('.meeting-room button[onclick*="leave"]').first().press("Enter");
   assert.equal(await p.evaluate(()=>G.cv),null);
 }
 assert.deepEqual(errors,[]);
});
