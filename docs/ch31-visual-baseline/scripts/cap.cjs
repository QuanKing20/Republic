// Paired capture: node cap.cjs <label> <gameRoot> <outDir> [look]
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),{chromium}=require("playwright");
const [label,root,out,look="dusk",nat=""]=process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
const gov=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;`;
const leg=`newGame({st:"PA",pt:"D",sd:417,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(417,2),bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.off=0;syncSeat();G.cap=4;G.inbox=[];MN.on=0;PRO=null;G.cash=120;G.bud=120;const ch=pch(),others=members(ch).filter(m=>!m.P),o1=others[0],o2=others[1];let b=mkB("Rural Broadband Act",[{t:"sp",k:"inf",d:60,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";b=mkB("Clean Schools Bond Act",[{t:"sp",k:"edu",d:48,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";b=mkB("Water Systems Bond Act",[{t:"sp",k:"inf",d:70,o:1}],{id:o1.id,p:o1.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";chamberVote(b,ch,b.ver[ch]||b.p,"passage");tab="Legislature";CHV=ch;HM="party";`;
const sizes=[[1280,720,1],[1440,900,1],[1920,1080,1],[2560,1600,1.25]];
const tabs=["Office","Stories","People","Elections","Legislature","Draft","Laws","Executive","Courts","Justice","State","Economy","Energy","News","History"];
(async()=>{
 const b=await chromium.launch({args:["--disable-gpu"]});const rec={label,look,nat,shots:[],errors:[]};
 for(const [w,h,dpr] of sizes){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,offline:true});const p=await ctx.newPage();p.setDefaultTimeout(20000);
  p.on("pageerror",e=>rec.errors.push(w+": "+e.message));p.on("console",e=>{if(e.type()==="error")rec.errors.push(w+": "+e.text())});
  await p.goto(pathToFileURL(path.join(root,"index.html")).href+"?look="+look+(nat?"&nat="+nat:""));await p.waitForTimeout(1200);
  const shot=async n=>{await p.mouse.move(w-2,h-2);await p.waitForTimeout(200);const f=`${n}-${w}.png`;await p.screenshot({path:path.join(out,f),animations:"disabled"});rec.shots.push(f)};
  if(look==="dusk"&&!nat)await shot("00-opening");
  await p.evaluate(e=>{(0,eval)("(function(){"+e+"})")();},gov);await p.waitForTimeout(500);
  for(const t of tabs){await p.evaluate(t=>{tab=t;render();for(const el of document.querySelectorAll("*"))if(el.scrollTop)el.scrollTop=0},t);await p.waitForTimeout(450);await shot("g-"+t);
   // scrolled lower portion for long screens
   const sc=await p.evaluate(()=>{const m=document.querySelector(".shell > .main");if(!m)return 0;m.scrollTop=m.scrollHeight;return m.scrollHeight-m.clientHeight});
   if(sc>200&&w===1440){await p.waitForTimeout(250);await shot("g-"+t+"-lower")}}
  await p.evaluate(e=>{(0,eval)("(function(){"+e+"})")();},leg);await p.waitForTimeout(500);
  for(const t of ["Legislature","Draft"]){await p.evaluate(t=>{tab=t;render()},t);await p.waitForTimeout(450);await shot("l-"+t)}
  await ctx.close();
 }
 await b.close();fs.writeFileSync(path.join(out,"capture.json"),JSON.stringify(rec,null,1));console.log(label,look,nat,rec.shots.length,"errors",rec.errors.length,rec.errors.slice(0,3));
})();
