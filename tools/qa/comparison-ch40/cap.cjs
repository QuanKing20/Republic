// Usage: node cap.cjs <gameRoot> <outDir> <label> [sizes comma] [query]
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),out=process.argv[3],label=process.argv[4]||"v81";
const sizes=(process.argv[5]||"1280x720,1440x900,1920x1080").split(",").map(s=>s.split("x").map(Number));
const query=process.argv[6]||"";
fs.mkdirSync(out,{recursive:true});
const cit=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"citizen"});G.intro=0;MN.on=0;`;
(async()=>{
 const b=await chromium.launch({args:["--disable-gpu"]});
 const log={errors:[],shots:[]};
 for(const [w,h] of sizes){
  const p=await b.newPage({viewport:{width:w,height:h},offline:true});p.setDefaultTimeout(20000);
  p.on("pageerror",e=>log.errors.push(w+": "+e.message));
  await p.goto(pathToFileURL(path.join(root,"index.html")).href+query);
  await p.waitForTimeout(500);
  await p.screenshot({path:`${out}/${label}-${w}-00-opening.jpg`,quality:85,type:"jpeg"});
  // creator: open wizard
  await p.evaluate(()=>{try{MN.v="new";NG=NGD();render()}catch(e){}}).catch(()=>{});
  await p.waitForTimeout(400);
  await p.screenshot({path:`${out}/${label}-${w}-01-creator.jpg`,quality:85,type:"jpeg"});
  await p.evaluate(cit);
  for(const t of ["Office","People","History","Stories"]){
   await p.evaluate(t=>{tab=t;render();for(const el of document.querySelectorAll("*"))if(el.scrollTop)el.scrollTop=0},t).catch(e=>log.errors.push(t+" "+e.message));
   await p.waitForTimeout(500);
   const f=`${label}-${w}-${t}.jpg`;
   await p.screenshot({path:`${out}/${f}`,quality:85,type:"jpeg"});log.shots.push(f);
   await p.screenshot({path:`${out}/${label}-${w}-${t}-full.jpg`,quality:80,type:"jpeg",fullPage:true}).catch(()=>{});
  }
  await p.close();
 }
 fs.writeFileSync(`${out}/${label}-capture.json`,JSON.stringify(log,null,1));
 console.log(JSON.stringify(log).slice(0,500));
 await b.close();
})();
