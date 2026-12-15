"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
 for(const mode of ["original","A","B","C"]){
  const p=await b.newPage({viewport:{width:1440,height:900},offline:true,reducedMotion:"reduce"});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const url=pathToFileURL(require("node:path").resolve("dist/FirstImpressions/index.html"));
  url.searchParams.set("opening",mode);await p.goto(url.href);
  if(mode!=="original"){
   await p.keyboard.press("Tab");await p.keyboard.press("Enter");
   assert.equal(await p.locator(".op-switch button[aria-pressed=true]").innerText(),"A Civic");
   await p.locator('[data-k=op-'+mode+']').press("Enter");
   await p.locator('[onclick="mnNew()"]').press("Enter");
   await p.locator(".pfo").first().press("Enter");await p.locator("#wnext").press("Enter");
   await p.fill("#ng-nm","Jordan Brooks");await p.locator("#ng-nm").press("Enter");
   assert.equal(await p.evaluate(()=>MN.step),2);
   await p.locator(".op-route button").nth(1).press("Enter");
   assert.equal(await p.locator("#ng-nm").inputValue(),"Jordan Brooks");
  }
  const rows=await p.evaluate(()=>{
   startFresh();ngPid(PFL[4].i);NG.nm="Jordan Brooks";NG.age=36;
   const rows=[];
   for(const i of [0,3,4,5]){
    wzSet(i);
    const samples=[];
    for(let j=0;j<42;j++){
      const start=performance.now(),html=stepH(),done=performance.now();
      document.getElementById("stp").innerHTML=html;void document.body.offsetHeight;
      if(j>=5)samples.push([done-start,performance.now()-done]);
    }
    const med=k=>+samples.map(r=>r[k]).sort((a,b)=>a-b)[18].toFixed(2);
    rows.push({i,templateMs:med(0),insertLayoutMs:med(1)});
   }return rows;
  });
  console.log(JSON.stringify({mode,rows,errors}));assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
