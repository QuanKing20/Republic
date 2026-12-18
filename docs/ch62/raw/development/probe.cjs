"use strict";
// CH62 probe: exact call counts / input uniqueness for CH62 CT portable math and CH23 power.
const path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const { loadCandidate } = require(path.join(ROOT, "docs/ch62/lib/harness.cjs"));
const jobs = require(path.join(ROOT, "docs/ch62/bench-jobs.json")).jobs;
const job = jobs.find(j => j.id === (process.argv[2] || "B60-2"));
const harness = require(path.join(ROOT, "tests/harness.js"));
harness.load = function () {
const g = loadCandidate("ct");
g.run("RepublicRouting.enable(__qaData)", { ruleset: "portable", version: "ch62-ct-1", seed: job.sd });
g.run(`(()=>{
  const stats={math:{},power:{}};
  for(const k of ["exp","log","log10","sin","cos","sqrt","tanh"]){
    const f=CH62_MATH[k], m=new Map(), o={calls:0,unique:0,repeat:0,maxSize:0,zeros:0,errors:0,sample:[]};
    stats.math[k]=o;
    CH62_MATH[k]=function(x){
      o.calls++;
      if(x===0){o.zeros++;return f(x);}
      if(m.has(x)){o.repeat++;return m.get(x);}
      let y; try{y=f(x)}catch(e){o.errors++;throw e}
      m.set(x,y); o.unique=m.size; if(m.size>o.maxSize)o.maxSize=m.size;
      if(o.sample.length<5)o.sample.push(x);
      return y;
    };
  }
  const pf=RULE_RAW_POWER, pm=new Map(), po=stats.power;
  Object.assign(po,{calls:0,unique:0,repeat:0,maxSize:0,errors:0,byY:{},sample:[]});
  rPower=function(x,y){
    po.calls++;
    const yk=String(y); po.byY[yk]=po.byY[yk]||{calls:0,unique:0,repeat:0}; const ys=po.byY[yk]; ys.calls++;
    const key=x+"|"+yk; // sufficient probe key for finite x and fixed y; collision check below
    if(pm.has(key)){ const e=pm.get(key); if(e.x===x&&Object.is(e.y,y)){po.repeat++;ys.repeat++;return e.r;} }
    let r; try{r=pf(x,y)}catch(e){po.errors++;throw e}
    if(!pm.has(key)){pm.set(key,{x,y,r}); po.unique=pm.size; ys.unique++; if(pm.size>po.maxSize)po.maxSize=pm.size;}
    if(po.sample.length<10)po.sample.push([x,y,r]);
    return r;
  };
  __probe=stats;
})()`);
return g;
};
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot.js"));
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies.js"));
const s = STRATEGIES[job.strategy];
const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age ? { age: s.age } : {}) }, { label: "probe/" + job.id, controlled: false });
const t0 = performance.now();
for (let q = 1; q <= job.q; q++) {
  s.quarter(bot, q - 1);
  bot.call("tick", "tick(1)");
  bot.after();
}
const ms = performance.now() - t0;
const stats = bot.g.run("this.__probe");
console.log(JSON.stringify({ job: job.id, ms: +ms.toFixed(1), stats }, null, 2));
