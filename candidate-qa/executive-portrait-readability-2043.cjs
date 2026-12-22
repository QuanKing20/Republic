"use strict";
// Real browser reversal: compare the same catalog/save with and without the
// final executive readability block. No fake humanoids or injected election outcomes.
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview");
const dest=path.resolve(process.argv[3]||"executive-portrait-receipt.json");
const shots=path.resolve(process.env.STUDIO_SHOTS||"studio-shots");
const original=fs.readFileSync(path.join(root,"src/graphics-office.css"),"utf8");
const marker="/* STUDIO-2026 EXECUTIVE PORTRAIT READABILITY";
assert.equal(original.split(marker).length,2,"one comparison boundary");
const before=original.split(marker)[0].replace(/\n\n$/,"\n");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47994});
const cases=[[1280,800,100,100],[1440,900,100,100],[1920,1080,100,100],[1440,900,125,120]];
const result={rows:[],errors:[]};
(async()=>{
 await server.listen();
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
 try{
  fs.mkdirSync(shots,{recursive:true});
  for(const [width,height,scale,ts] of cases) {
   const rows=[];
   for(const mode of ["before","after"]) {
    const context=await browser.newContext({viewport:{width,height},reducedMotion:"reduce",deviceScaleFactor:1});
    const p=await context.newPage();
    p.on("pageerror",e=>result.errors.push(String(e)));
    p.on("response",r=>{if(r.status()>=400)result.errors.push(r.status()+" "+r.url())});
    try{
     // Isolate the historical readability block from the newer CH131 comparative layer.
     // CH131 is tested separately on the complete candidate.
     await p.route("**/src/ch131-refinement.css",r=>r.fulfill({status:200,contentType:"text/css",body:"/* Historical comparison only. */"}));
     if(mode==="before")await p.route("**/src/graphics-office.css",r=>r.fulfill({status:200,contentType:"text/css",body:before}));
     await p.goto(server.url);
     await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
     await p.evaluate(([scale,ts])=>{
      newGame({st:"OH",pt:"D",sd:45123,nm:"Avery Reed",start:"office",age:30});G.intro=0;MN.on=0;tab="Office";render();stSet("sc",scale,true);stSet("ts",ts,true);
     },[scale,ts]);
     const start=await p.evaluate(()=>({raw:saveText(),rng:R}));
     await p.locator("nav button.nv").nth(7).click();
     await p.waitForSelector('main.view[data-screen="Executive"] .graphics-exec .xg-tbl');
     await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
     const row=await p.evaluate(async()=>{
      const v=document.querySelector('main.view[data-screen="Executive"]'),rect=v.getBoundingClientRect();
      const list=[...v.querySelectorAll(".graphics-exec .xg-tbl .xg-pf img")];
      const faces=await Promise.all(list.map(async i=>{i.loading="eager";await i.decode();const r=i.getBoundingClientRect();return {alt:i.alt,src:i.getAttribute("src"),width:r.width,height:r.height,decoded:i.naturalWidth>0&&i.naturalHeight>0}}));
      const controls=[...v.querySelectorAll(".graphics-exec .xg-tbl button")].filter(e=>e.getBoundingClientRect().width>0);
      const clipped=controls.filter(e=>{const r=e.getBoundingClientRect();return r.left<rect.left-2||r.right>rect.right+2||(!e.classList.contains("xg-pf")&&e.scrollWidth>e.clientWidth+3)}).map(e=>e.innerText||e.getAttribute("aria-label"));
      const e=v.querySelector(".graphics-exec .xg-nm"),small=v.querySelector(".graphics-exec .xg-tbl small"),heading=v.querySelector(".graphics-exec .xg-tbl thead th");
      return {faces,clipped,overflow:Math.max(0,v.scrollWidth-v.clientWidth),docOverflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),nameSize:parseFloat(getComputedStyle(e).fontSize),smallSize:parseFloat(getComputedStyle(small).fontSize),headSize:parseFloat(getComputedStyle(heading).fontSize)};
     });
     assert.ok(row.faces.length>=5&&row.faces.every(i=>i.decoded),"real painted cabinet faces");
     assert.equal(row.overflow,0);assert.ok(row.docOverflow<=3);assert.deepEqual(row.clipped,[]);
     const profile=p.locator(".graphics-exec .xg-tbl button.xg-pf").first();
     const label=await profile.getAttribute("aria-label");
     await profile.click();await p.waitForFunction(()=>typeof PRO!=="undefined"&&PRO!==null);
     assert.ok(label&&label.startsWith("Open profile of "));
     await p.evaluate(()=>closeDw());
     const end=await p.evaluate(()=>({raw:saveText(),rng:R}));
     assert.equal(end.raw,start.raw,"profile navigation preserves exact save");assert.equal(end.rng,start.rng);
     await p.evaluate(()=>{window.scrollTo(0,0);document.querySelector("main.view").scrollTop=0});
     await p.screenshot({path:path.join(shots,`executive-${width}-${scale}-${ts}-${mode}.png`)});
     rows.push({mode,width,scale,ts,profile:label,...row});
    }finally{await context.close()}
   }
   const [a,b]=rows;
   assert.deepEqual(a.faces.map(i=>i.src),b.faces.map(i=>i.src),"no portrait reassignment");
   assert.equal(a.faces.length,b.faces.length);
   assert.ok(b.faces.every((x,i)=>x.width>a.faces[i].width&&x.height>a.faces[i].height),"every rendered official portrait is larger");
   result.rows.push(...rows);
   assert.ok(b.nameSize>a.nameSize&&b.smallSize>a.smallSize&&b.headSize>a.headSize,"larger actual readable cabinet text: "+JSON.stringify({name:[a.nameSize,b.nameSize],small:[a.smallSize,b.smallSize],heading:[a.headSize,b.headSize]}));console.log("EXECUTIVE",JSON.stringify({width,scale,ts,before:a.faces[0],after:b.faces[0],name:[a.nameSize,b.nameSize],small:[a.smallSize,b.smallSize]}));
  }
  assert.deepEqual(result.errors,[]);
 }finally{await browser.close();await new Promise(r=>server.server.close(r));fs.writeFileSync(dest,JSON.stringify(result,null,2)+"\n")}
})().catch(e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
