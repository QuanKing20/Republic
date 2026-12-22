"use strict";
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const {baseline,exercise,compare,fixtures}=require("./portrait-ranking-2049-parity.cjs");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47979});
(async()=>{await server.listen();const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]}),rows=[];
try{
 const code=baseline(fs.readFileSync(path.join(root,"src/pid75.js"),"utf8"));
 async function once(f,old){
  const c=await browser.newContext({viewport:{width:1440,height:900}}),p=await c.newPage(),errors=[];
  try{
   if(old)await p.route("**/src/pid75.js",route=>route.fulfill({status:200,contentType:"application/javascript",body:code}));
   p.on("pageerror",e=>errors.push(String(e)));p.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url())});
   await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
   const data=await p.evaluate(exercise,f);
   assert.deepEqual(errors,[],"browser errors");
   return data;
  }finally{await c.close()}
 }
 for(const f of [fixtures[0],fixtures[2],fixtures[3]]){const a=await once(f,true),b=await once(f,false);const row=compare(a,b);rows.push(row);console.log("BROWSER_RANKING",JSON.stringify(row))}
 fs.writeFileSync(process.argv[3]||"portrait-ranking-browser.json",JSON.stringify(rows,null,2));console.log("PASS actual Chromium runtime, save parity, zero gaps; timing is observational (not flaky threshold)");
}finally{await browser.close();await new Promise(r=>server.server.close(r))}
})().catch(e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});

