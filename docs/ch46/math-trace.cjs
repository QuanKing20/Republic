"use strict";
// CH46 Math-call tracer for cross-runtime numeric comparison (diagnostic only).
const fs=require("fs"),path=require("path"),os=require("os");
const [out,strategy="cautious",st="OH",pt="D",sdRaw="301",qRaw="2"]=process.argv.slice(2);
if(!out)throw Error("Supply output path");
const names=["sin","cos","tan","exp","log","log10","log2","log1p","expm1","sqrt","cbrt","tanh","sinh","cosh","asin","acos","atan","atan2","hypot","pow","fround","round","floor","ceil"];
const calls=[]; const MAX=400000;
for(const name of names){
  const orig=Math[name];
  if(typeof orig!=="function")continue;
  Math[name]=function(...args){
    const v=orig.apply(Math,args);
    if(calls.length<MAX){
      let site="?"; const stack=new Error().stack; if(stack){for(const l of stack.split("\n").slice(3)){if(/\.js:\d+/.test(l)&&!/math-trace\.cjs/.test(l)){const m=l.match(/([A-Za-z0-9_.-]+\.js):(\d+)/); if(m){site=m[1]+":"+m[2];break;}}}}
      calls.push({n:calls.length,fn:name,args:args.map(String),out:String(v),site});
    }
    return v;
  };
}
const {Bot}=require("../../tools/qa/play/bot.js");
const {STRATEGIES}=require("../../tools/qa/play/strategies.js");
const sd=+sdRaw,q=+qRaw,S=STRATEGIES[strategy];
const bot=new Bot({st,pt,sd,start:S.start,se:S.se||"comp",...(S.age?{age:S.age}:{})},{label:`${strategy}/${st}/${pt}/${sd}`,controlled:S.controlled});
if(S.setup)S.setup(bot);
for(let i=0;i<q&&!bot.dead&&!bot.crashed;i++){try{S.quarter(bot,i)}catch(e){bot.exception("strategy "+strategy,e)} bot.tick();}
const box={schema:"republic-ch46-mathtrace/1",runtime:{node:process.version,v8:process.versions.v8,platform:process.platform,arch:process.arch,os:`${os.type()} ${os.release()}`},job:{strategy,st,pt,sd,q},totalCalls:calls.length,logged:calls.length,calls};
fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
fs.writeFileSync(out,JSON.stringify(box)+"\n");
console.log(JSON.stringify({runtime:box.runtime,totalCalls:calls.length,bytes:fs.statSync(out).size,errors:bot.errors.length}));
