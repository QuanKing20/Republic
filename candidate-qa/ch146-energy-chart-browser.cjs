"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||"/usr/bin/chromium",args:["--no-sandbox"]});try{
const p=await b.newPage({viewport:{width:1440,height:900}});const errors=[];p.on("pageerror",e=>errors.push(String(e)));
await p.goto(process.argv[2]||"http://127.0.0.1:49123");await p.waitForFunction(()=>typeof newGame==="function");
const rows=await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:45123,nm:"QA",start:"office",age:35});G.intro=0;MN.on=0;const s=G.S[G.home];if(!s.en)enInit(s);const E=s.en, row=[0,12,0,5,0,3,12,20,4,8,0,0,0,0,0,0,0];
const host=document.createElement("div");document.body.append(host);
function probe(h){E.h=h;host.innerHTML=enStack(E);const svg=host.querySelector("svg"),ticks=[...svg.querySelectorAll("text")].filter(x=>x.getAttribute("y")==="184").map(x=>x.textContent);const rects=svg.querySelectorAll("rect");const bad=/NaN|Infinity/.test(svg.outerHTML);host.innerHTML=nvMix(E);const polygons=host.querySelectorAll("polygon").length;return {ticks,rects:rects.length,bad,polygons}}
const short=probe([row,row]),long=probe(Array.from({length:40},()=>row)),zero=probe([row.map(()=>0),row.map(()=>0)]);
E.P={...enBlank(),std:{kind:"coal",yr:2028}};E.c.coal=1.25;const planned=enWhy(s);E.c.coal=0;const done=enWhy(s);host.remove();return {short,long,zero,planned,done};});
assert.equal(rows.short.ticks.length,2);assert.equal(new Set(rows.short.ticks).size,2);assert.equal(rows.long.rects,120);assert.equal(rows.long.polygons,3);assert.equal(rows.zero.rects,0);assert.equal(rows.zero.polygons,0);assert(!rows.zero.bad);assert(rows.planned.includes("1.25 GW"));assert(rows.done.includes("phaseout is complete"));assert.deepEqual(errors,[]);console.log(JSON.stringify(rows));console.log("PASS energy chart and phaseout briefing browser checks");
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
