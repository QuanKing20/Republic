"use strict";
const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url"),assert=require("assert/strict");
const root=path.resolve(process.argv[2]||"dist/Comparison"),out=path.join(root,"Screens");
fs.mkdirSync(out,{recursive:true});
const log={runs:[],errors:[]},errors=log.errors;
const url=pathToFileURL(path.join(root,"Game/index.html")).href;
async function run(b,width,height,dpr,initial){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:dpr,offline:true});
 const row={width,height,dpr,initial,shots:[],timing:{},axe:[]};log.runs.push(row);
 const cd=await p.context().newCDPSession(p);
 p.setDefaultTimeout(12000);
 p.on("pageerror",e=>errors.push(e.message));p.on("console",e=>{if(e.type()==="error")errors.push(e.text().slice(0,160))});
 p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const loc=s=>p.locator(s),click=s=>loc(s).first().click(),act=s=>click('[onclick="'+s+'"]'),nav=s=>click('.rail [aria-label="'+s+'"]');
 await p.goto(url+"?look="+initial);
 await p.evaluate(()=>{for(const k of ["rpsA","rps1","rpm1","rpsSet","rpsLast"])localStorage.setItem(k,"protected")});
 if(width===1280)await p.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
 async function capture(name,scope){
  await p.mouse.move(1,1);await p.waitForTimeout(330);
  const layout=await p.evaluate(async()=>{
   await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.width&&x.complete).map(x=>x.decode()));
   const el=document.querySelector("#main-content")||document.documentElement;
   const nav=document.querySelector(".rail nav");
   return [document.documentElement.scrollWidth-innerWidth,el.scrollWidth-el.clientWidth,nav?nav.scrollWidth-nav.clientWidth:0];
  });
  if(layout.some(n=>n>2))errors.push([width,name,layout]);
  if(width===1440||width===1280)await p.screenshot({path:path.join(out,width+"-"+name+".jpg"),quality:88,animations:"disabled"});
  row.shots.push(name);
  if(width===1280&&scope){
   const issues=await p.evaluate(async s=>(await axe.run(s,{preload:false,runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,210)]),scope);
   row.axe.push([name,issues]);if(issues.length)console.log(name,JSON.stringify(issues).slice(0,700));
  }
 }
 async function choose(key){
  await p.keyboard.press("Alt+g");
  const values=await p.evaluate(k=>Preview.presets[k],key);
  for(const [i,f] of ["opening","shell","elections","press"].entries())await loc("#designs [name="+f+"]").selectOption(values[i]);
  await click("#designs [value=apply]");
  assert(await p.evaluate(k=>Preview.fields.every((f,i)=>Preview[f]===Preview.presets[k][i]),key));
 }
 const presets=["original","ink","studio","dusk"];
 for(const k of presets){await choose(k);await capture(k+"-title",k==="original"?null:".op")}
 await choose(initial);
 await loc('[onclick="mnNew()"]').first().press("Enter");
 await loc(".pfo").nth(4).press("Space");const pid=await p.evaluate(()=>NG.app.pid);
 await capture(initial+"-portrait");
 await click("#wnext");await loc("#ng-nm").fill("Jordan Brooks");
 for(let i=0;i<3;i++)await click("#wnext");
 await loc("#ng-st").selectOption("OH");await click("[data-g=start][data-v=office]");await click("#wnext");await loc("#ng-sd").fill("42");await click("#wnext");
 await p.waitForFunction(()=>!!G&&!MN.on);await p.waitForTimeout(500);
 assert.deepEqual(await p.evaluate(()=>[G.n.q,G.me.nm,G.me.app.pid]),[0,"Jordan Brooks",pid]);
 await nav("Elections");await click("#bar button.big");await p.waitForFunction(()=>G.n.q===1);
 assert(await p.evaluate(()=>G.camp?.ph==="prim"));
 await p.evaluate(()=>{window.startState=saveText()});
 for(const k of presets){
  await choose(k);await nav("Office");await capture(k+"-office",k==="original"?null:".rail");
  await nav("Elections");await capture(k+"-elections",k==="original"?null:".elw");
  assert.equal(await p.evaluate(()=>elVariant()),({ink:"A",studio:"B",dusk:"C",original:"base"})[k]);
  await nav("Press");await capture(k+"-press",k==="original"?null:".mp");
  await click(k==="original"?'.press-tabs button:last-of-type':'[data-mp=poll]');
  await capture(k+"-poll",k==="original"?null:".mp");
  await click(k==="original"?'.press-tabs button:first-child':'[data-mp=outlet]');
  assert(await p.evaluate(()=>saveText()===startState),"navigation mutated save");
 }
 await choose(initial);await nav("Elections");
 const cap=await p.evaluate(()=>G.cap);
 await click('[onclick="fund()"]');assert.equal(await p.evaluate(()=>G.cap),cap-1);
 for(const n of ["Chamber","Executive","Courts","People","Press"])await nav(n);
 await p.evaluate(()=>{sv("1",1);sessionStorage.verify=saveText()});
 await p.reload();await act("mnGo('load')");await act("mnLoad('1')");
 assert(await p.evaluate(()=>saveText()===sessionStorage.verify),"slot roundtrip");
 await p.reload();await act("mnGo('load')");await loc("#imp").setInputFiles(path.resolve(process.env.LEGACY));
 await p.waitForFunction(()=>!!G&&!MN.on);
 assert(await p.evaluate(t=>saveText()===t,fs.readFileSync(process.env.LEGACY,"utf8")),"legacy roundtrip");
 for(const k of presets){
  await choose(k);
  for(const tab of ["Elections","Press"]){
   await nav(tab);
   const stats=await p.evaluate(()=>{
    const a=[];for(let i=0;i<20;i++){let t=performance.now();render();void document.body.offsetHeight;if(i>=3)a.push(performance.now()-t)}
    a.sort((x,y)=>x-y);return {median:+a[8].toFixed(2),max:+a[16].toFixed(2)};
   });
   await cd.send("HeapProfiler.collectGarbage");stats.heap=(await cd.send("Runtime.getHeapUsage")).usedSize;
   row.timing[k+tab]=stats;
  }
 }
 assert(await p.evaluate(()=>["rpsA","rps1","rpm1","rpsSet","rpsLast"].every(k=>localStorage.getItem(k)==="protected")));
 console.log(width,"done",JSON.stringify(errors).slice(0,400));await p.close();
}
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu"]});
 log.chromium=b.version();
 try{
  for(const test of [[1280,720,1,"dusk"],[1440,900,1,"studio"],[1920,1080,1,"ink"],[2560,1600,1.25,"original"]]){
   if(!process.env.ONLY||process.env.ONLY.includes(String(test[0])))await run(b,...test);
  }
  assert.deepEqual(errors,[]);
 }finally{fs.writeFileSync(process.env.LOG||"/tmp/report.json",JSON.stringify(log,null,2));await b.close()}
})().catch(e=>{console.error(e.message.slice(0,700),e.stack.split("\n").slice(-4),errors.slice(0,3));process.exitCode=1});
