"use strict";
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]||"desktop-preview"),parent=path.resolve(process.argv[3]),shots=process.env.STUDIO_SHOTS||"studio-shots";
const launch=require(path.join(root,"tools/runtime-profile/launch.cjs"));
const server=launch.start(root,{desktop:true,testPort:47996});
const matrix=[[1280,800],[1440,900],[1920,1080],[2560,1440]];
(async()=>{await server.listen();const b=await chromium.launch({headless:true,args:["--no-sandbox"]}),rows=[];
try{
 fs.mkdirSync(shots,{recursive:true});
 for(const [width,height] of matrix)for(const mode of ["before","after"]){
  const p=await b.newPage({viewport:{width,height}}),errors=[];
  try{
   if(mode==="before")await p.route("**/src/opening.css",route=>route.fulfill({status:200,contentType:"text/css",body:fs.readFileSync(path.join(parent,"src/opening.css"))}));
   p.on("pageerror",e=>errors.push(String(e)));p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
   await p.goto(server.url);await p.waitForFunction(()=>typeof startFresh==="function"&&(!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
   await p.evaluate(()=>{startFresh();ngPid("studio2031");NG.nm="Alexandra Morgan";wzSet(1)});
   const slider=p.locator("#ng-age");await slider.focus();await slider.press("Home");
   await p.locator("#ng-timeline img").evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
   const m=await p.evaluate(()=>{const q=s=>document.querySelector(s),px=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},stage=q("#stp"),identity=q(".pfidentity"),timeline=q("#ng-timeline"),label=[...timeline.querySelectorAll("figcaption")],imgs=[...timeline.querySelectorAll("img")],name=q("#ng-nm"),range=q("#ng-age");return {grid:getComputedStyle(identity).display,identity:px(identity),preview:px(q("#pf-identity-preview .pt")||q("#pv .op-person>img")),inline:!!q("#pf-identity-preview"),name:px(name),range:px(range),stage:px(stage),timeline:px(timeline),labelSizes:label.map(x=>parseFloat(getComputedStyle(x).fontSize)),labelClipped:label.filter(x=>x.scrollWidth>x.clientWidth+2).length,stageOverflow:stage.scrollWidth-stage.clientWidth,rootOverflow:document.documentElement.scrollWidth-innerWidth,frames:imgs.map(x=>[x.getAttribute("src"),x.naturalWidth,x.naturalHeight]),active:q("#ng-timeline .age-current")?.innerText.trim()}});
   assert.equal(m.frames.length,7);assert.ok(m.frames.every(([f,w,h],i)=>f.endsWith("studio2031"+"abcdefg"[i]+".webp")&&w>=640&&h>=800));
   assert.equal(m.active,"18–24");assert.deepEqual(errors,[]);
   console.log("CREATOR_MEASURE",JSON.stringify({width,height,mode,...m}));
   await p.screenshot({path:path.join(shots,"creator-"+width+"-"+mode+".jpg")});
   if(mode==="after"){assert.equal(m.grid,m.inline?"grid":"block");assert.ok(m.labelSizes.every(v=>v>=12));assert.equal(m.labelClipped,0);assert.ok(m.stageOverflow<=3);assert.ok(m.rootOverflow<=3);assert.ok(m.inline?m.name.x>=m.preview.x+m.preview.w-2:m.preview.x>=m.name.x+m.name.w-2);assert.ok(m.name.w>=150);assert.ok(m.range.w>=120)}
   await slider.press("End");assert.equal(await p.locator("#ng-timeline .age-current").innerText(),"65–74");
   rows.push({width,height,mode,...m});
  }finally{await p.close()}
 }
 console.log("CREATOR_GEOMETRY",JSON.stringify(rows));fs.writeFileSync("creator-geometry-receipt.json",JSON.stringify(rows,null,2));
}finally{await b.close();await new Promise(r=>server.server.close(r))}})().catch(e=>{console.error(e);server.server.close();process.exitCode=1});
