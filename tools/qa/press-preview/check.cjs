"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const dir=path.resolve(process.argv[2]),g=require("../../../tests/harness").load();
const states={},results=[],errors=[];
g.run('render=function(){};newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Brooks",ix:-45})');
for(let i=0;i<=80;i++){
  if(i)g.run("tick(1);if(G.en&&!G.en.seen){enSkip();enClose()}");
  if([0,1,3,12,80].includes(i))states[i]=g.run("saveText()");
}
async function check(browser,width,height,mode){
 const custom=mode!=="original",out=path.join(dir,String(width));
 fs.mkdirSync(out,{recursive:true});
 const p=await browser.newPage({viewport:{width,height},offline:true});
 p.setDefaultTimeout(3600);
 p.on("pageerror",e=>errors.push(String(e)));
 p.on("console",e=>{if(e.type()==="error")errors.push(e.text().slice(0,140))});
 p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const url=pathToFileURL(path.resolve("dist/"+(custom?"Press/sample":"Republic/index")+".html")).href;
 await p.goto(url+(custom?"?press="+mode:""));
 const load=async i=>p.evaluate(t=>{
   if(!loadText(t))throw Error("load");
   MN.on=0;tab="News";NWS="led";PWV=0;render();
 },states[i]);
 if(!custom)await load(12);
 const row={width,height,mode,shots:[],wcag:[],cases:[]};results.push(row);
 const cd=await p.context().newCDPSession(p);
 async function bench(key){
  row[key]=await p.evaluate(()=>{
   const times=[];
   for(let i=0;i<36;i++){
    const t=performance.now();render();void document.body.offsetHeight;
    if(i>=5)times.push(performance.now()-t);
   }
   times.sort((a,b)=>a-b);
   return {p50: +times[15].toFixed(2),p95:+times[29].toFixed(2),nodes:document.querySelectorAll("*").length};
  });
  await cd.send("HeapProfiler.collectGarbage");
  row[key].heapBytes=(await cd.send("Runtime.getHeapUsage")).usedSize;
 }
 const ctrl=(cmd,v)=>p.locator('[data-mp="'+cmd+'"][data-value="'+v+'"]').first();
 async function click(cmd,v){await ctrl(cmd,v).click()}
 const outlet=async k=>{
  if(custom)await click("outlet",k);
  else await p.locator(".press-tabs button").nth(["led","her","dis"].indexOf(k)).click();
  assert(await p.evaluate(k=>NWS===k&&!PWV&&document.getElementById("main-content").innerText.includes(OUT[k].n),k));
  if(custom)assert(await p.evaluate(()=>document.querySelector("#mp-headline").textContent===framed(pressOf(NWS).lead,NWS).h));
 };
 const poll=async()=>{
  if(custom)await click("poll",1);else await p.locator(".press-tabs button").last().click();
  assert(await p.evaluate(()=>!!PWV));
  if(custom)assert(await p.evaluate(()=>{
    const last=pwHere(pwRace()).at(-1),box=document.querySelector(".mp-ballot");
    return last?box.innerText.includes(PWF[last.p][0])&&box.querySelector(".mine strong").textContent===last.you+"%":box.innerText.includes("Model estimate");
  }));
 };
 async function snap(name){
  await p.mouse.move(1,1);
  const ok=await p.evaluate(async custom=>{
   const el=document.getElementById("main-content");
   appMain().scrollTop=0;await document.fonts.ready;
   await Promise.all([...el.querySelectorAll("img")].filter(x=>x.width).map(x=>{x.loading="eager";return x.decode()}));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
   return !document.querySelector(".night")&&(!custom||!!document.querySelector(".mp")&&el.scrollWidth<=el.clientWidth+1&&![...el.querySelectorAll(".mp button,.mp h3,.mp-lead,.mp-nav,.mp-table")].some(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+2));
  },custom);
  assert(ok,mode+width+name+" layout");
  await p.screenshot({path:path.join(out,mode+"-"+name+".jpg"),quality:88,animations:"disabled"});
  row.shots.push(name);
  if(custom&&width===1280){
   const issues=await p.evaluate(async()=> (await axe.run(".mp",{preload:false,runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,220)]));
   if(issues.length){console.log(name,issues);errors.push(name+" axe")}
   row.wcag.push(name);
  }
 }
 assert(await p.evaluate(t=>{
   const ref=JSON.parse(t).G;
   return G.n.q===12&&JSON.stringify(G.news)===JSON.stringify(ref.news)&&JSON.stringify(G.pw)===JSON.stringify(ref.pw);
 },states[12]));
 await p.evaluate(()=>{window.before=saveText()});
 await bench("press");await poll();await bench("poll");await outlet("led");
 if(custom&&width===1280)await p.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
 for(const [id,name] of [["led","ledger"],["her","herald"],["dis","dispatch"]]){
  await outlet(id);await snap(name);
 }
 await outlet("led");
 if(custom){
  await ctrl("story",1).focus();await p.keyboard.press("Enter");
  assert(await p.evaluate(()=>document.activeElement.id==="mp-headline"));
  for(const k of ["home","national","all"]){
   await click("filter",k);assert(await ctrl("story",0).count(),k);
   await click("story",0);assert(await p.evaluate(()=>appMain().scrollTop===0));
  }
  await click("more",0);assert(await ctrl("story",7).count());
  await click("filter","edition");await click("poll","open");
 }
 await poll();await snap("poll");
 if(custom){
  await p.locator(".mp-chart summary").click();
  for(const m of ["nid","fav","job","you"]){await click("metric",m);assert.equal(await ctrl("metric",m).getAttribute("aria-pressed"),"true")}
  await click("section","records");await p.locator(".mp-archive summary").click();
  assert(await p.evaluate(()=>document.querySelectorAll(".mp-archive tbody tr").length===G.pw.length));
  await click("section","detail");
 }
 await p.locator(".pwold summary").click();await snap("detail");
 assert(await p.evaluate(()=>before===saveText()),"view changed save");
 await p.evaluate(()=>{sv("1",1);sessionStorage.setItem("expected",saveText())});
 await p.goto(pathToFileURL(path.resolve("dist/"+(custom?"Press":"Republic")+"/index.html")).href+(custom?"?press="+mode:""));
 await p.evaluate(()=>mnLoad("1"));
 assert(await p.evaluate(()=>!!G&&sessionStorage.expected===saveText()),"slot reload");
 await p.locator('[aria-label="Press"]').first().click();
 if(custom&&width===1280)await p.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
 for(const [q,name] of [[0,"early"],[1,"estimate"],[3,"single"],[80,"late"]]){
  await load(q);row.cases.push(await p.evaluate(()=>[G.n.q,pwRace().ph,pwHere(pwRace()).length,G.off]));
  if(q===80)await snap("late");
  await poll();await snap(name+"-poll");
  if(custom&&q===3){
   assert.equal(await p.locator(".mp-ballot .rival,.mp-rating").count(),0);
   await click("section","detail");
   assert.equal(await p.locator('.mp-native .rate,.mp-native .c:has(.pwr) > .pwr + p:text("Average of this race")').count(),0);
  }
 }
 if(custom){
  await load(0);await p.evaluate(()=>{G.news=[];G.buzz=[];G.pw=[];render()});
  assert(await p.locator(".mp-empty").count());await poll();assert.equal(await p.locator(".mp-chart svg").count(),0);
  await click("view",mode==="A"?"B":"A");await click("view","original");
  assert(await p.locator(".press-tabs").isVisible());await p.locator(".press-tabs button").first().click();
  assert.equal(await p.locator(".mp").count(),0);
 }
 console.log(width,mode,row.cases,row.press,row.poll,errors.slice(0,2));await p.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
  for(const [w,h] of [[1280,720],[1440,900],[1920,1080],[2560,1600]])for(const m of ["original","A","B"])await check(browser,w,h,m);
  assert.deepEqual(errors,[]);
 }finally{
  fs.writeFileSync(path.join(dir,"checks.json"),JSON.stringify({browser:browser.version(),results,errors},null,2));
  await browser.close();
 }
})().catch(e=>{console.error(e,errors.slice(0,3));process.exitCode=1});
