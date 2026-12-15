"use strict";
// Run the same read-only probe from the root of each frozen checkout.
const path=require("path"),fs=require("fs"),assert=require("assert/strict");
const {Bot}=require(process.cwd()+"/tools/qa/play/bot"),{STRATEGIES}=require(process.cwd()+"/tools/qa/play/strategies");
const rev=require("child_process").execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();
const expected=JSON.parse(fs.readFileSync(path.join(__dirname,"../../docs/comparison-1215/trace.json")));
const key=rev==="145e968aa46f916a3ae4a51c2b2bff29cf031a03"?"frozen264":"campaign267";
assert(["492597cce11ba748ed824009bbaba12601126968","145e968aa46f916a3ae4a51c2b2bff29cf031a03"].includes(rev));
require("child_process").execFileSync("git",["diff","--exit-code","HEAD","--","src","tools/qa/play","index.html"]);
const controls=[];
for(const [strategy,st,pt,sd] of [["cautious","OH","D",301],["idle","NE","D",303],["statesman","KY","R",304],["grassroots","VT","D",305]]){
 const S=STRATEGIES[strategy],b=new Bot({st,pt,sd,start:S.start,se:S.se||"comp",...(S.age?{age:S.age}:{})},{label:strategy,controlled:S.controlled});
 S.setup?.(b);
 for(let i=0;i<4;i++){S.quarter(b,i);b.tick()}
 const t=b.g.run("saveText()");
 assert(!b.errors.length&&b.g.run("loadText(__qaData)&&saveText()===__qaData",t));
 controls.push({st,sd,q:b.q,exact:true});
}
let saved,policy;
const bot=new Bot({st:"TX",pt:"R",sd:302,start:"office",se:"comp"},{label:"comparison",controlled:false});
const call=bot.call.bind(bot),trace=[];
bot.call=function(k,...args){
 if(this.q===14&&/^(inboxAct|sxDo|fund|climb)/.test(k))trace.push([k,args[1]||null]);
 return call(k,...args);
};
const read=()=>bot.g.run('JSON.stringify({q:G.n.q,run:G.run,phase:G.camp?.ph,out:G.camp?.out,live:!!inRace(G.camp),cash:G.cash,cap:G.cap,seed:R,filing:filingOpen(),offers:openI().filter(x=>x.k==="run").map(x=>x.id)})');
for(let i=0;i<=14;i++){
 if(i===14)trace.push(JSON.parse(read()));
 if(i===14){policy=bot.state().camp;saved=bot.g.run("saveText()")}
 STRATEGIES.chaos.quarter(bot,i);
 if(i===14)trace.push(JSON.parse(read()));
 bot.tick();
}
if(bot.errors.length)throw Error("bot error");
trace.push(JSON.parse(read()));
assert.deepEqual(trace,expected[key]);
(async()=>{
 const b=await require("playwright").chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}}),errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(require("url").pathToFileURL(path.resolve("index.html")).href);
  const result=await p.evaluate(t=>{
   if(!loadText(t))throw Error("bad save");
   const exact=saveText()===t;
   MN.on=0;if(G.en&&!G.en.seen){enSkip();enClose()}
   tab="Elections";render();
   const body=document.querySelector("main").innerText;
   return {exact,q:G.n.q,live:!!inRace(G.camp),lost:G.camp?.out,filing:filingOpen(),text:body.slice(0,340)};
  },saved);
  const button=p.locator('main button[onclick="fund()"]:visible');
  result.fundButtons=await button.count();
  if(result.fundButtons){await button.first().click();result.afterClick=await p.evaluate(()=>({cash:G.cash,cap:G.cap}))}
  if(!result.exact||result.fundButtons||result.filing||result.lost!=="primary")throw Error("Unexpected UI or reload");assert.deepEqual(errors,[]);assert.equal(result.q,14);assert.equal(result.live,false);
  console.log(JSON.stringify({rev,controls,traceMatched:true,policyCampaign:policy,result},null,2));
 }finally{await b.close()}
})();
