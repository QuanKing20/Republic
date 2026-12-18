// Usage: node cap.cjs <gameRoot> <outDir> <label> <WxH,..> <query> [citizen|office]
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright");
const [,,rootA,out,label,sz,query="",start="citizen"]=process.argv;const root=path.resolve(rootA);
const sizes=sz.split(",").map(s=>s.split("x").map(Number));fs.mkdirSync(out,{recursive:true});
const boot=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${start}"});G.intro=0;MN.on=0;`;
(async()=>{const b=await chromium.launch({args:["--disable-gpu"]});const log={errors:[],shots:[]};
for(const [w,h] of sizes){const p=await b.newPage({viewport:{width:w,height:h},offline:true});p.setDefaultTimeout(20000);
 p.on("pageerror",e=>log.errors.push(w+": "+e.message));
 await p.goto(pathToFileURL(path.join(root,"index.html")).href+query);await p.waitForTimeout(500);
 await p.evaluate(boot);
 for(const t of ["Office","People","Stories"]){
  await p.evaluate(t=>{tab=t;render();for(const el of document.querySelectorAll("*"))if(el.scrollTop)el.scrollTop=0},t).catch(e=>log.errors.push(t+" "+e.message));
  await p.waitForTimeout(600);
  const f=`${label}-${start}-${w}-${t}.jpg`;await p.screenshot({path:`${out}/${f}`,quality:78,type:"jpeg"});log.shots.push(f);}
 await p.close();}
fs.writeFileSync(`${out}/${label}-${start}-capture.json`,JSON.stringify(log,null,1));console.log(JSON.stringify(log.errors));await b.close()})();
