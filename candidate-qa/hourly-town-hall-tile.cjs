"use strict";
// The shipped desktop-preview runtime: the campaign "Meet voters" tile must keep its description to three lines.
const assert=require("node:assert/strict");const path=require("node:path");
const {chromium}=require(require.resolve("playwright",{paths:[process.env.NODE_PATH||""]}));
const root=path.resolve(process.argv[2]||"desktop-preview");
(async()=>{const b=await chromium.launch({args:["--allow-file-access-from-files"]});
for(const size of [[1440,900],[2560,1600]]){
 const p=await b.newPage({viewport:{width:size[0],height:size[1]}});const errs=[];p.on("pageerror",e=>errs.push(e.message));
 await p.goto("file://"+path.join(root,"index.html"));await p.waitForTimeout(1200);
 await p.evaluate(()=>{startFresh();newGame({st:"OH",pt:"D",sd:21,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;MN.on=0;G.plat=["edu","hlt"];G.foc=null;for(let i=0;i<5;i++)tick(1);tab="Elections";PRO=null;render0()});
 await p.waitForTimeout(500);
 const r=await p.evaluate(()=>[...document.querySelectorAll(".view .career-task")].map(t=>{const s=t.querySelector("small");return {txt:s?s.textContent:"",lines:s?Math.round(s.getBoundingClientRect().height/parseFloat(getComputedStyle(s).lineHeight)):0}}));
 assert.ok(r.some(x=>/Next town hall/.test(x.txt)),"the town hall tile is shown at "+size.join("x")+": "+JSON.stringify(r.map(x=>x.txt.slice(0,30))));
 for(const x of r)assert.ok(x.lines<=3,`description runs ${x.lines} lines at ${size.join("x")}: ${x.txt}`);
 assert.deepEqual(errs,[]);await p.close()}
await b.close();console.log("Town hall tile checks passed")})().catch(e=>{console.error(e);process.exit(1)})
