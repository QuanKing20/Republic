"use strict";
// Localize an observed mismatch. Do not normalize or repair either career.
const {jobs,start,act,hash}=require("./run.cjs"),{Bot}=require("../play/bot"),assert=require("node:assert/strict");
function compare(a,b){
 const left=a.g.run("saveText()"),right=b.g.run("saveText()");
 const paths=[];
 function walk(x,y,path){
  if(paths.length>=6||x===y)return;
  if(!x||!y||typeof x!=="object"||typeof y!=="object"){
   paths.push(path);return;
  }
  for(const k of new Set([...Object.keys(x),...Object.keys(y)])){
   walk(x[k],y[k],path+"."+k);if(paths.length>=6)break;
  }
 }
 if(left!==right)walk(JSON.parse(left),JSON.parse(right),"$");
 return {same:left===right,paths,live:hash(left),reload:hash(right),
  streams:[a,b].map(t=>t.g.run("[R,G.sx.r]"))};
}
function reproduce(i,arm,reset=false){
 const {st,pt,sd,se,strategy}=jobs[i],age=["statesman","selective"].includes(strategy)?45:undefined;
 const a=new Bot({st,pt,sd,se,start:"office",age});
 start(a.g,arm);
 for(let j=0;j<16;j++){act(a,j,strategy);a.tick()}
 const b=new Bot({...a.cfg});start(b.g,arm);
 assert(b.g.run("loadText(__qaData)",a.g.run("saveText()")));
 b.lastEn=b.g.run("G.en&&{yr:G.en.yr,k:G.en.k}");
 const result={i,arm,reset,load:compare(a,b),filings:[]};
 // Mechanism control only. Reset only the volatile chamber selection in the live VM
 // as loadText does. This separate run never replaces panel measurements.
 if(reset)a.g.run('ICH=""');
 for(const bot of [a,b]){
  const file=bot.file;
  bot.file=function(...args){
   const before=bot.g.run("[ICH,draftCh(),introOpts(),G.cap,G.bid]");
   const ok=file.apply(this,args);
   result.filings.push({before,ok,after:bot.g.run("[G.cap,G.bid]")});
   return ok;
  };
 }
 for(const bot of [a,b])act(bot,16,strategy);
 result.afterActions=compare(a,b);
 for(const bot of [a,b]){bot.tick();assert(!bot.errors.length&&bot.q===17)}
 result.afterTick=compare(a,b);
 result.later=[];
 for(let j=17;j<=18;j++){
  for(const bot of [a,b]){act(bot,j,strategy);bot.tick();assert(!bot.errors.length&&bot.q===j+1)}
  result.later.push(compare(a,b));
 }
 return result;
}
if(require.main===module)console.log(JSON.stringify(process.argv.slice(2).flatMap(i=>[0,2].flatMap(arm=>[false,true].map(reset=>reproduce(Number(i),arm,reset)))),null,1));
