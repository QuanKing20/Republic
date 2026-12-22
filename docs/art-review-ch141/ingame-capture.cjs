const path=require("path"),fs=require("fs"),{chromium}=require("playwright");
const root="/tmp/qc/p587/desktop-preview",out="/tmp/qc/r587/shots";
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47998});
(async()=>{await server.listen();const b=await chromium.launch({headless:true,args:["--no-sandbox"]});const rep=[];
for(const [w,h,sc,ts,st,pt,sd] of [[1440,900,125,120,"OH","D",45123],[1280,800,100,100,"TX","R",43],[1920,1080,100,100,"CA","D",17]]){
 const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();const errs=[];p.on("pageerror",e=>errs.push(String(e)));p.on("response",r=>{if(r.status()>=400)errs.push(r.status()+" "+r.url())});
 await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
 await p.evaluate(([cfg,sc,ts])=>{newGame({...cfg,ix:-40,se:"comp",nm:"Republic review",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;tab="Office";stSet("sc",sc,true);stSet("ts",ts,true);render()},[{st,pt,sd},sc,ts]);
 const tabs=["Office","Stories","People","Elections"];
 for(const t of ["People","Elections","Legislature"]){
  await p.evaluate(t=>{tab=t;render()},t);await p.waitForTimeout(400);
  const d=await p.evaluate(async()=>{const imgs=[...document.querySelectorAll("main.view img.pt")];await Promise.all(imgs.map(i=>{i.loading="eager";return i.decode().catch(()=>0)}));
   const sizes={};imgs.forEach(i=>{const r=i.getBoundingClientRect();const k=Math.round(r.width)+"x"+Math.round(r.height);sizes[k]=(sizes[k]||0)+1});
   const hd=document.querySelector("main.view .r80-cols,main.view header,main.view h2");
   return {n:imgs.length,sizes,decoded:imgs.filter(i=>i.naturalWidth>0).length,pilot:imgs.map(i=>i.getAttribute("src")).filter(s=>/pilot30/.test(s)).length,srcs:[...new Set(imgs.map(i=>(i.getAttribute("src")||"").split("/").pop()))].slice(0,12),overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}});
  rep.push({w,h,sc,tab:t,errs:errs.length,...d});console.log(JSON.stringify(rep.at(-1)));
  await p.screenshot({path:`${out}/${t}-${w}.png`});
 }
 await c.close();}
await b.close();server.server.close();fs.writeFileSync(out+"/ingame.json",JSON.stringify(rep,null,1));})().catch(e=>{console.error(e);process.exit(1)});
