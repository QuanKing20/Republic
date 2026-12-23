"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=name=>fs.readFileSync(path.join(process.argv[2]||"desktop-preview","src",name+".js"),"utf8");
const office=read("office"),sim=read("sim");
const run=new Function("opts",[
 office.split("\n").find(s=>s.startsWith("function digest(")),
 office.slice(office.indexOf("const OFFK="),office.indexOf("\n",office.indexOf("const openI="))),
 sim.slice(sim.indexOf("function nqStop("),sim.indexOf("function stress(")),
 `let G={n:{q:0},off:opts.off??0,inbox:opts.inbox||[],dig:Array.from({length:opts.old??40},()=>({t:"STALE"}))};
 let msg="",saves=0,paints=0;
 function pch(){return G.off===0?"SH":null}
 function dt(){return "Q"+G.n.q}
 function sv(k){if(k!=="A")throw Error(k);saves++}
 function render(){paints++}
 function tick(){G.n.q++;if(opts.news)digest("Fresh "+G.n.q);if(opts.election)G.en={}}
 nq(opts.steps||1);
 return {msg,saves,paints,quarters:G.n.q};`
].join("\n"));
let passed=0;
function test(name,opts,pattern,quarters=opts.steps||1){
 const r=run(opts);
 try{assert.equal(r.saves,1);assert.equal(r.paints,1);assert.equal(r.quarters,quarters);
 assert.doesNotMatch(r.msg,/STALE/);assert.match(r.msg,pattern);passed++}
 catch(e){console.error(name,r.msg);process.exitCode=1}
}
test("full history",{},/inbox is clear/);
test("rollover",{old:39,news:true},/Fresh 1/);
test("quiet year",{steps:4,old:2},/4 quarters/);
test("fresh year",{steps:4,news:true},/Fresh 4.*Fresh 1/);
const mail=[{st:"open",k:"vote",q:1,t:"Vote today"},{st:"open",k:"other"},{st:"done"}];
test("citizen",{old:0,off:-1,inbox:mail},/1 item in your inbox/);
test("legislator",{old:0,inbox:mail},/2 items in your inbox/);
test("vote stop",{steps:4,inbox:mail},/Vote today.*1 of 4 quarters/,1);
test("election stop",{steps:4,election:true},/election night.*1 of 4 quarters/,1);
console.log(passed+"/8 passed");
