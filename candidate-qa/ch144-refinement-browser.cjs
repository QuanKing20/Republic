"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47993});
(async()=>{await server.listen();const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});const rows=[];
try{for(const [width,height,scale,ts] of [[1280,800,100,100],[1440,900,125,120],[1600,1000,100,100],[1920,1080,125,120]]){
 const p=await b.newPage({viewport:{width,height}});const errors=[];p.on("pageerror",e=>errors.push(String(e)));p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
 try{await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
 await p.evaluate(([scale,ts])=>{newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"CH144 QA",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;stSet("sc",scale,true);stSet("ts",ts,true);tab="Office";render()},[scale,ts]);
 await p.evaluate(()=>document.fonts.ready);
 const toggle=async enabled=>{await p.evaluate(enabled=>{const sheet=[...document.styleSheets].find(s=>s.href?.endsWith("/src/ch144-refinement.css"));if(!sheet)throw Error("CH144 CSS missing");sheet.disabled=!enabled},enabled);await p.waitForTimeout(150)};
 for(const [t,i] of [["Elections",3],["News",13]]){
  await p.locator("nav button.nv").nth(i).click();await p.locator('main.view[data-screen="'+t+'"]').waitFor();await p.waitForTimeout(120);
  const snap=()=>p.evaluate(t=>{const m=document.querySelector('main.view[data-screen="'+t+'"]'),h=m.querySelector(".rk-none > .rk-pane:first-child > header h2"),f=m.querySelector(".mp .c105-search");
   const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
   const form=f&&rect(f),controls=f?[...f.querySelectorAll("input,select,button")].map(e=>({name:e.name||e.textContent,x:rect(e).x,y:rect(e).y,h:rect(e).h,w:rect(e).w})):[],lead=m.querySelector(".mp .mp-lead");
   return {text:m.innerText,save:saveText(),rng:R,root:document.documentElement.scrollWidth-innerWidth,header:rect(h),font:h?parseFloat(getComputedStyle(h).fontSize):null,rail:h?h.closest(".rk-pane").clientWidth:null,form,formCols:f?getComputedStyle(f).gridTemplateColumns:null,controls,lead:rect(lead)}},t);
  await toggle(false);const before=await snap();fs.mkdirSync("studio-shots/ch144",{recursive:true});const shot="studio-shots/ch144/"+t+"-"+width+"-"+scale;await p.screenshot({path:shot+"-before.png"});
  await toggle(true);const after=await snap();await p.screenshot({path:shot+"-after.png"});
  assert.equal(after.save,before.save);assert.equal(after.rng,before.rng);assert.equal(after.text,before.text);assert(after.root<=3);
  if(t==="Elections"){assert(after.header,"filing rail must exist");if(after.font<before.font)assert(after.header.h<before.header.h,"compact header must expose more office choices");}
  else{assert(after.form,"press search must exist");assert.equal(after.controls.length,6);assert.deepEqual(after.controls.map(x=>x.name),before.controls.map(x=>x.name));
   for(const c of after.controls)assert(c.w>=70&&c.h>=34,"usable control geometry "+JSON.stringify(c)+" at "+width+"/"+scale);
   const countColumns=s=>s.formCols.trim().split(/\s+/).length;
   const rowCount=s=>new Set(s.controls.map(c=>Math.round(c.y+c.h))).size;
   assert(after.form.h<=before.form.h,"search form must never grow taller");
   if(countColumns(after)!==countColumns(before)){
    assert.equal(countColumns(before),2);assert.equal(countColumns(after),3);
    assert(rowCount(after)<rowCount(before),"compact form must use fewer control rows");
    assert(after.form.h<before.form.h,"compact search should reveal lead earlier");
   }}
  delete before.text;delete before.save;delete after.text;delete after.save;rows.push({t,width,height,scale,ts,before,after});
 }
 assert.deepEqual(errors,[]);
 }finally{await p.close()}
}
assert(rows.some(r=>r.t==="Elections"&&r.after.font<r.before.font),"must exercise compact filing rail");
assert(rows.some(r=>r.t==="News"&&r.after.form.h<r.before.form.h),"must exercise compact search layout");
fs.writeFileSync("ch144-refinement-receipt.json",JSON.stringify(rows,null,2));console.log("PASS four desktop configurations: compact filing rail, compact press search, exact save/RNG/text parity");
}finally{await b.close();await new Promise(r=>server.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
