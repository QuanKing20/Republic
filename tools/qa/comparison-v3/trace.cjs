"use strict";
// Run from either the frozen or integrated checkout. Observe, never override strategic choices.
const {Bot}=require(process.cwd()+"/tools/qa/play/bot"),{STRATEGIES}=require(process.cwd()+"/tools/qa/play/strategies");
const bot=new Bot({st:"TX",pt:"R",sd:302,start:"office",se:"comp"},{label:"comparison",controlled:false});
const call=bot.call.bind(bot),trace=[];
bot.call=function(k,...args){
 if(this.q===14&&/^(inboxAct|sxDo|fund|climb)/.test(k))trace.push([k,args[1]||null]);
 return call(k,...args);
};
const read=()=>bot.g.run('JSON.stringify({q:G.n.q,run:G.run,phase:G.camp?.ph,out:G.camp?.out,live:!!inRace(G.camp),cash:G.cash,cap:G.cap,seed:R,filing:filingOpen(),offers:openI().filter(x=>x.k==="run").map(x=>x.id)})');
for(let i=0;i<=14;i++){
 if(i===14)trace.push(JSON.parse(read()));
 STRATEGIES.chaos.quarter(bot,i);
 if(i===14)trace.push(JSON.parse(read()));
 bot.tick();
}
if(bot.errors.length)throw Error("bot error");
trace.push(JSON.parse(read()));
console.log(JSON.stringify(trace,null,2));
