"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:48054});
const rows=[],errors=[];
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 for(const [width,height,scale,ts] of [[1280,800,100,100],[1280,800,125,120],[1920,1080,100,100]]){
  const p=await browser.newPage({viewport:{width,height}});p.on("pageerror",e=>errors.push(String(e)));
  try{
   await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
   await p.evaluate(([scale,ts])=>{newGame({st:"OH",pt:"D",sd:42,nm:"Avery Reed",start:"office",age:48});G.intro=0;MN.on=0;stSet("sc",scale,true);stSet("ts",ts,true);G.pw=[];G.camp=buildContest("pres",NEXTY());G.run="pres";G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom.R=G.camp.hop.R[0];tab="News";PWV=1;render()},[scale,ts]);
   for(const mode of ["original","A","B","C","D"]){
    await p.evaluate(mode=>{Preview.press=mode;PWV=1;render()},mode);
    if(mode!=="original")await p.getByRole("button",{name:"Detailed analysis",exact:true}).click();
    await p.locator(".pw-report .pwfact").first().waitFor();
    const capture=enabled=>p.evaluate(enabled=>{
      const sheet=[...document.styleSheets].find(s=>s.href?.endsWith("/ch141-poll-report.css"));if(!sheet)throw Error("Missing overlay");sheet.disabled=!enabled;
      const v=document.querySelector("main.view"),fact=v.querySelector(".pwfact"),value=fact.querySelector("small"),report=v.querySelector(".pw-report");
      return {save:saveText(),rng:R,text:report.textContent,columns:getComputedStyle(fact).gridTemplateColumns.split(" ").length,valueWidth:value.getBoundingClientRect().width,rootOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,viewOverflow:v.scrollWidth-v.clientWidth,reportWidth:report.getBoundingClientRect().width};
    },enabled);
    const before=await capture(false),after=await capture(true);
    assert.equal(after.text,before.text);assert.equal(after.save,before.save);assert.equal(after.rng,before.rng);
    assert.equal(after.columns,2,mode+" fact columns");assert(after.valueWidth>before.valueWidth,mode+" value width");assert(after.rootOverflow<=3&&after.viewOverflow<=3,mode+" fit");if(mode==="original"||mode==="C"||mode==="D")assert(after.text.includes("model estimate"),mode+" model estimate");
    if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.STUDIO_SHOTS,"ch141-poll-"+mode+"-"+width+"-"+scale+".png")});}
    rows.push({mode,width,height,scale,ts,beforeWidth:before.valueWidth,afterWidth:after.valueWidth,beforeColumns:before.columns,afterColumns:after.columns,rootOverflow:after.rootOverflow,viewOverflow:after.viewOverflow,reportWidth:after.reportWidth});
   }
  }finally{await p.close()}
 }
}finally{await browser.close();await new Promise(r=>server.server.close(r))}
assert.deepEqual(errors,[]);assert.equal(rows.length,15);fs.writeFileSync("ch141-poll-report-receipt.json",JSON.stringify({rows,errors},null,2));console.log("PASS 15 same-save detailed report comparisons");
})().catch(e=>{console.error(e);server.server.close();process.exitCode=1});
