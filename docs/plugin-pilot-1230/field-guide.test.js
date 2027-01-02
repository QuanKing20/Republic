"use strict";
const path=require("node:path"),assert=require("node:assert/strict"),test=require("node:test");
const {chromium}=require("playwright");
const root=path.resolve(process.env.FIELD_ROOT||path.join(__dirname,"../../desktop-preview"));
test("Campaign desks, keyboard filing and political reactions",{timeout:480000},async t=>{
 const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:31048});
 await game.listen();t.after(()=>game.server.close());t.diagnostic(JSON.stringify(game.receipt));
 const browser=await chromium.launch();t.after(()=>browser.close());
 const p=await browser.newPage({reducedMotion:"reduce"});p.setDefaultTimeout(15000);
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(game.origin);await p.waitForFunction(()=>typeof newGame==="function"&&SB.ready&&!SB.busy);
 await p.evaluate(()=>{
  MN.on=0;ST.music=1;ST.musicVolume=45;ST.soundtrack="auto";
  window.cues=[];
  const start=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(time){
    if(new Error().stack.includes("at answer ("))window.cues.push(this.frequency.value);
    return start.call(this,time);
  };
 });
 await p.keyboard.press("Shift");
 for(const [width,height] of [[1280,720],[960,600],[1440,900],[1706,919]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{
    startFresh();newGame({st:"PA",pt:"D",sd:31,start:"citizen",ix:-15,age:40,se:"comp",nm:"Jordan Ellis",bg:"teacher",pri:["edu","hlt"]});
    G.intro=0;G.mm=[];tab="Elections";ST.elx=1;CD.open=false;CD.ask=null;CD.sel=null;render();syncScore();
   });
   const shot=async(name,selector)=>{
     console.log(name,width);const el=p.locator(selector).first();
     await el.waitFor({state:"visible"});
     await p.waitForTimeout(200);await el.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
     await p.waitForTimeout(310);
     const sizes=await el.evaluate(e=>{const r=e.getBoundingClientRect();return [r.left,r.right,e.scrollWidth-e.clientWidth,e.querySelector(".fg-etch").clientWidth]});
     assert.ok(sizes[0]>=0&&sizes[1]<=width+1&&sizes[2]<=3&&sizes[3]>45,name+JSON.stringify(sizes));
     if(process.env.PILOT_SHOTS)await el.screenshot({path:path.join(process.env.PILOT_SHOTS,name+width+".png"),animations:"disabled"});
   };
   await shot("Petition",".fd-head");
   await p.locator(".fd-grid button:enabled").first().press("Enter");
   assert.ok(await p.evaluate(()=>petHave("seat")>0));
   const snap=()=>p.evaluate(()=>[G.n.q,G.cap,G.cash,G.cr,petHave("seat"),R]);
   const before=await snap();
   await p.evaluate(()=>cdSel("uss"));
   await shot("Senate",".cdp-detail .fg-band");
   assert.equal(await p.locator(".fg-row").count(),2);
   await p.evaluate(()=>cdSel("gov"));assert.equal(await p.locator(".cdp-off .fg-band").count(),0);
   assert.deepEqual(await snap(),before);
   await p.evaluate(()=>{CD.sel="seat";G.me.gr.sig=grSigNeed()-1;G.cap=3;render();syncScore();cues.length=0});
   await p.locator(".fd-grid button:enabled").first().press("Enter");
   const cue=async expected=>{
     const pair=await p.evaluate(()=>{syncScore();const count=cues.length;cues.length=0;syncScore();return [count,cues.length]});
     assert.deepEqual(pair,[expected,0]);
   };
   await cue(10);
   await p.locator("button[onclick*=cdAsk][onclick*=seat]:visible").first().press("Enter");
   await p.locator(".cd-step button[onclick*=cdFile]").press("Enter");
   await cue(11);
   await shot("Primary",".rk-phase");
   const crew=p.locator("summary").filter({hasText:"Your campaign team"}).first();
   if(!await crew.evaluate(el=>el.closest("details").open))await crew.press("Enter");
   await shot("Staff",".rk-crew .fg-band");
   await p.evaluate(()=>{const e=document.querySelector('[data-plate="record"]');for(let a=e;a;a=a.parentElement)if(a.tagName==="DETAILS")a.open=true});
   await shot("Record",'[data-plate="record"]');
   // Stage the two mutually exclusive nominee records, then render using the normal screen.
   await p.evaluate(()=>{const c=G.camp;c.ph="gen";c.nom.D=G.me;c.nom.R=c.hop.R[0];render()});
   await cue(12);
   await shot("General",".rk-phase");
   await p.evaluate(()=>{const c=G.camp;c.ph="prim";render();syncScore();cues.length=0;primStage(c);render()});
   if(await p.evaluate(()=>G.camp.out==="primary")){
     await cue(10);await shot("Concession",".rk-out");
   }
   await p.evaluate(()=>{
    startFresh();newGame({st:"IN",pt:"D",sd:31,start:"citizen",ix:-15,age:40,se:"comp",nm:"Jordan Ellis",bg:"teacher",pri:["edu","hlt"]});
    G.intro=0;G.mm=[];tab="Elections";ST.elx=1;render();cdSel("gov");
   });
   await shot("Governor",".cdp-detail .fg-band");
   t.diagnostic("passed "+width);
 }
 assert.deepEqual(errors,[]);
});
