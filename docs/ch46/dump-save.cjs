"use strict";
const fs=require("fs");
const {Bot}=require("../../tools/qa/play/bot.js");
const {STRATEGIES}=require("../../tools/qa/play/strategies.js");
const [out,strategy,st,pt,sdRaw,qRaw]=process.argv.slice(2);
const sd=+sdRaw,q=+(qRaw||0),S=STRATEGIES[strategy];
const bot=new Bot({st,pt,sd,start:S.start,se:S.se||"comp",...(S.age?{age:S.age}:{})},{label:`${strategy}/${st}/${pt}/${sd}`,controlled:S.controlled});
if(S.setup)S.setup(bot);
for(let i=0;i<q&&!bot.dead&&!bot.crashed;i++){try{S.quarter(bot,i)}catch(e){bot.exception("strategy "+strategy,e)} bot.tick();}
const raw=bot.call("dump","saveText()");
fs.writeFileSync(out, raw);
console.log(JSON.stringify({out,bytes:raw.length,sha:require("crypto").createHash("sha256").update(raw).digest("hex"),errors:bot.errors.length}));
