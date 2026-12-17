// node creator.cjs <gameRoot> <outDir> <label> [WxH,...] [query]
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),out=process.argv[3],label=process.argv[4]||"v81";
const sizes=(process.argv[5]||"1440x900").split(",").map(s=>s.split("x").map(Number));const query=process.argv[6]||"";
fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:["--disable-gpu"]});const log=[];
for(const [w,h] of sizes){const p=await b.newPage({viewport:{width:w,height:h},offline:true});p.setDefaultTimeout(8000);
 p.on("pageerror",e=>log.push("ERR "+e.message));
 await p.goto(pathToFileURL(root+"/index.html").href+query);await p.waitForTimeout(400);
 await p.evaluate(()=>{MN.v="new";NG=NGD();render()});await p.waitForTimeout(400);
 await p.evaluate(()=>ngPid("new22"));await p.waitForTimeout(300);
 const names=["Portrait","Identity","Politics","Background","Home state","Review"];
 for(let i=0;i<6;i++){
  await p.evaluate(i=>{if(i==1){const e=document.getElementById("ng-nm");}wzSet(i)},i).catch(e=>log.push("ERR "+e.message));
  if(i==1){await p.evaluate(()=>{NG.nm="Dana Whitfield";render()}).catch(()=>{})}
  await p.waitForTimeout(400);
  await p.screenshot({path:`${out}/${label}-${w}-creator-${i+1}-${names[i].replace(/\W+/g,"")}.jpg`,quality:85,type:"jpeg"});
 }
 await p.close();}
fs.writeFileSync(`${out}/${label}-creator.json`,JSON.stringify(log,null,1));console.log(log.join("\n"));await b.close()})();
