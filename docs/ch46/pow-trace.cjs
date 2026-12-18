"use strict";
// CH46 Math.pow call tracer: wraps the runtime Math.pow (same object visible to tests/harness vm context) and logs every call with caller site.
// Usage: <node> docs/ch46/pow-trace.cjs <output.json> [strategy st pt sd q]
const fs=require("fs"),path=require("path"),os=require("os"),crypto=require("crypto");
const [out,strategy="cautious",st="OH",pt="D",sdRaw="301",qRaw="32"]=process.argv.slice(2);
if(!out)throw Error("Supply output path");
const orig=Math.pow; let n=0; const calls=[]; const MAX=200000;
Math.pow=function pow(a,b){
  const v=orig.call(Math,a,b);
  if(n<MAX){
    let site="?"; const stack=new Error().stack; if(stack){const lines=stack.split("\n"); for(const l of lines.slice(2)){if(/\.js:\d+/.test(l)&&!/pow-trace\.cjs/.test(l)){const m=l.match(/([A-Za-z0-9_.-]+\.js):(\d+)/); if(m){site=m[1]+":"+m[2];break;}}}}
    calls.push({n,a:String(a),b:String(b),out:String(v),site});
  }
  n++; return v;
};
const {Bot}=require("../../tools/qa/play/bot.js");
const {STRATEGIES}=require("../../tools/qa/play/strategies.js");
const sd=+sdRaw,q=+qRaw,S=STRATEGIES[strategy];
const bot=new Bot({st,pt,sd,start:S.start,se:S.se||"comp",...(S.age?{age:S.age}:{})},{label:`${strategy}/${st}/${pt}/${sd}`,controlled:S.controlled});
if(S.setup)S.setup(bot);
for(let i=0;i<q&&!bot.dead&&!bot.crashed;i++){try{S.quarter(bot,i)}catch(e){bot.exception("strategy "+strategy,e)} bot.tick();}
const box={schema:"republic-ch46-powtrace/1",runtime:{node:process.version,v8:process.versions.v8,platform:process.platform,arch:process.arch,os:`${os.type()} ${os.release()}`},job:{strategy,st,pt,sd,q},totalCalls:n,logged:calls.length,calls};
fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
fs.writeFileSync(out,JSON.stringify(box)+"\n");
console.log(JSON.stringify({runtime:box.runtime,totalCalls:n,logged:calls.length,errors:bot.errors.length,bytes:fs.statSync(out).size}));
