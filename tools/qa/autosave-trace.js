"use strict";
// In-memory timings only. The benchmark keeps real localStorage writes and packer output.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");
async function run(root, count) {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--disable-gpu"]});
  try {
    const p = await browser.newPage({viewport:{width:1440,height:900}});
    await p.goto(pathToFileURL(path.resolve(root,"index.html")).href);
    await p.evaluate(()=>{
      newGame({st:"OH",pt:"D",sd:42,nm:"Profile Tester",ix:-40,start:"office",se:"comp",pri:["edu","hlt"]});
      G.intro=0;tab="Office";render();
      window.trace={};
      for (const [obj,key] of [[JSON,"stringify"],[Storage.prototype,"setItem"],[window,"packText"],[window,"pkLz"],[window,"pk15"],[window,"pkUtf8"]]) {
        const fn=obj[key];
        obj[key]=function(...a){const t=performance.now();try{return fn.apply(this,a)}
          finally{trace[key]=(trace[key]||0)+performance.now()-t}};
      }
    });
    const rows=[];
    for(let i=1;i<=count;i++){
      const row=await p.evaluate(check=>{
        const start=performance.now();tick(1);
        window.trace={};const a=performance.now(),ok=sv("A",1),b=performance.now();
        const r={q:G.n.q,tick:a-start,save:b-a,ok,...trace};
        if(check)r.exact=slotText("A")===saveText();
        G.intro=0;if(G.en)G.en.seen=1;G.mm=[];render();
        return r;
      },i===1||i%20===0||i===count);
      assert.ok(row.ok&&row.q===i&&row.exact!==false,JSON.stringify(row));
      rows.push(row);
    }
    const stats=a=>Object.fromEntries(["tick","save","stringify","setItem","packText","pkLz","pk15","pkUtf8"].map(k=>{
      const v=a.map(r=>r[k]||0).sort((x,y)=>x-y);
      return [k,[.5,.95,1].map(q=>+v[Math.ceil(v.length*q)-1].toFixed(2))];
    }));
    console.log(JSON.stringify({browser:browser.version(),seed:42,quarters:count,units:"ms p50/p95/max, packText includes pk*",
      all:stats(rows),first40:stats(rows.slice(0,40)),last40:stats(rows.slice(-40)),exact:rows.filter(x=>x.exact).length,
      worst:rows.sort((a,b)=>b.save-a.save).slice(0,5)},null,2));
  } finally {await browser.close()}
}
run(process.argv[2]||".",200).catch(e=>{console.error(e);process.exitCode=1});
