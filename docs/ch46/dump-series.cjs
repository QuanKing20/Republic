"use strict";
const fs=require("fs"),path=require("path");
const {Bot}=require("../../tools/qa/play/bot.js");
const {STRATEGIES}=require("../../tools/qa/play/strategies.js");
const [outDir,strategy,st,pt,sdRaw,qRaw]=process.argv.slice(2);
const sd=+sdRaw,q=+(qRaw||32),S=STRATEGIES[strategy];
fs.mkdirSync(outDir,{recursive:true});
const bot=new Bot({st,pt,sd,start:S.start,se:S.se||"comp",...(S.age?{age:S.age}:{})},{label:`${strategy}/${st}/${pt}/${sd}`,controlled:S.controlled});
if(S.setup)S.setup(bot);
const dump=i=>{const raw=bot.call("dump","saveText()");fs.writeFileSync(path.join(outDir,`q${String(i).padStart(4,"0")}.json`),raw);};
dump(0);
for(let i=0;i<q&&!bot.dead&&!bot.crashed;i++){try{S.quarter(bot,i)}catch(e){bot.exception("strategy "+strategy,e)} bot.tick();dump(i+1);}
console.log(JSON.stringify({outDir,q,done:q,node:process.version,errors:bot.errors.length}));
