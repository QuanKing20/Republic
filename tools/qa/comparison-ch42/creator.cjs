// node creator.cjs <gameRoot> <outDir> <label> [WxH,...] [query]
// Drives the real creator with clicks (no state shortcuts): unselected Portrait step, choose portrait 2, name, then every step.
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),out=process.argv[3],label=process.argv[4]||"v81";
const sizes=(process.argv[5]||"1440x900").split(",").map(s=>s.split("x").map(Number));const query=process.argv[6]||"";
fs.mkdirSync(out,{recursive:true});
const names=["Portrait","Identity","Politics","Background","Homestate","Review"];
(async()=>{const b=await chromium.launch({args:["--disable-gpu"]});const log=[];
for(const [w,h] of sizes){const p=await b.newPage({viewport:{width:w,height:h},offline:true});p.setDefaultTimeout(8000);
 p.on("pageerror",e=>log.push("ERR "+e.message));
 await p.goto(pathToFileURL(root+"/index.html").href+query);await p.waitForTimeout(400);
 await p.evaluate(()=>{MN.v="new";NG=NGD();render()});await p.waitForTimeout(500);
 const shot=async(n)=>{await p.waitForTimeout(350);await p.screenshot({path:`${out}/${label}-${w}-creator-${n}.jpg`,quality:78,type:"jpeg"})};
 await shot("1a-Portrait-unselected");
 await p.locator('#pfg button.pfo').nth(1).click();
 await shot("1b-Portrait-selected");
 for(let i=1;i<6;i++){
  if(i==2){await p.fill("#ng-nm","Dana Whitfield");}
  await p.locator("#wnext").click();await shot(`${i+1}-${names[i]}`);
 }
 const ok=await p.evaluate(()=>({step:MN.step,pid:NG.app.pid,nm:NG.nm}));log.push(w+" "+JSON.stringify(ok));
 await p.close();}
fs.writeFileSync(`${out}/${label}-creator.json`,JSON.stringify(log,null,1));console.log(log.join("\n"));await b.close()})();
