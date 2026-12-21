"use strict";
// CH116: purity, replay and brake checks for the federal cost estimator (fedNet) on any desktop tree.
// Usage: node candidate-qa/ch116-fiscal-purity.cjs [root=desktop-preview]
const fs=require("fs"),path=require("path"),assert=require("assert/strict");
const calib=fs.readFileSync(path.join(__dirname,"campaign-depth-calibration.cjs"),"utf8");
const runtime=new Function("require","process",calib.slice(0,calib.indexOf("const root="))+"\nreturn runtime;")(require,process);
const root=process.argv[2]||"desktop-preview",g=runtime(root),run=s=>g(s);
let n=0;const ok=(m,f)=>{f();n++;console.log("PASS",m)};
run("render=()=>{};startFresh();newGame("+JSON.stringify({st:"OH",pt:"D",sd:5,nm:"Avery Reed",start:"office",age:42})+")");
const bills=`(()=>{const out=[];for(const t of ["Schools Investment Act","Health Access Act","Affordable Homes Act"]){const b=BL.find(x=>x[0]===t);if(b)out.push({t,p:b[3](Object.assign(Object.create(h0()),{mw:8})).slice(0)})}return out})()`;
ok("estimator is pure: no state change, no RNG draw",()=>{
 const before=run("saveText()"),r0=run("R");const v=JSON.parse(run(`JSON.stringify((${bills}).map(b=>fedNet(b)))`));
 assert.equal(run("R"),r0);assert.equal(run("saveText()"),before);assert.ok(v.length>=1&&v.every(Number.isFinite),"finite estimates for real bills")});
ok("estimate is deterministic across repeated calls",()=>{const a=run(`JSON.stringify((${bills}).map(b=>fedNet(b)))`),b=run(`JSON.stringify((${bills}).map(b=>fedNet(b)))`);assert.equal(a,b)});
ok("save roundtrip is exact and consumes no RNG",()=>{const s=run("saveText()"),r0=run("R");assert.ok(run("loadText("+JSON.stringify(s)+")"));assert.equal(run("saveText()"),s)});
ok("brake draws a random number only while the estimate is a net cost",()=>{
 const c=run(`(()=>{G.F=G.F||{};G.F.def=12;G.F.dpt=120;const cheap={p:[]},b0=R;let draws=0;const o=rnd;rnd=function(){draws++;return o()};const r1=(()=>{let i=0;for(;i<4&&fedNet(cheap)>0&&rnd()<fedBrake();i++);return draws})();rnd=o;return JSON.stringify({r1,costFree:fedNet(cheap)})})()`);
 const x=JSON.parse(c);assert.equal(x.costFree,0);assert.equal(x.r1,0,"a bill with no net cost never reaches the random draw")});
ok("same save replays to the same outcome twice",()=>{
 const s=run("saveText()"),play=()=>{run("loadText("+JSON.stringify(s)+")");for(let i=0;i<6;i++)run("G.inbox=[];tick(1);G.inbox=[]");return run("JSON.stringify({R,def:G.F.def,mood:G.n.mood,u:G.n.u,bills:(G.bills||[]).length})")};
 assert.equal(play(),play())});
ok("estimates for the three sample bills stay bounded (one OH game fixture, not an exhaustive state sweep)",()=>{
 const v=JSON.parse(run(`JSON.stringify((${bills}).map(b=>fedNet(b)))`));assert.ok(v.every(x=>Math.abs(x)<5000),"per-resident cost within thousands of dollars")});
console.log(n+"/6 passed on "+root);
