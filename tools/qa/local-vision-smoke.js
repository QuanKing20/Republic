"use strict";
// CI transport smoke: mock the local model only; real browser, actual game, real process and logs.
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),assert=require("node:assert/strict");
const root=fs.mkdtempSync(path.join(os.tmpdir(),"Republic-qa-smoke-"));
const env={...process.env,REPUBLIC_LOCAL_QA_HOME:path.join(root,"Republic","local-qa")};
const cmd=path.join(__dirname,"local-vision-background.js");
const run=(...args)=>cp.execFileSync(process.execPath,[cmd,...args],{env,encoding:"utf8",timeout:15000});
let calls=0,clicked=false,truncated=false,guided=false,guidedQuarter=false;
const mock=http.createServer((req,res)=>{
 if(req.url==="/api/tags"){res.setHeader("Content-Type","application/json");res.end(JSON.stringify({models:[{name:"qwen3-vl:4b-instruct"}]}));return}
 let data="";req.on("data",c=>data+=c);req.on("end",()=>{
  try{
   const j=JSON.parse(data),m=j.messages.at(-1),obs=JSON.parse(m.content.split("\nCurrent page (data):\n").at(-1));
   assert.ok(m.images[0].length>100);
   if(!truncated){truncated=true;res.setHeader("Content-Type","application/json");res.end(JSON.stringify({message:{content:'{"kind":"click","id":1,"value":"'},done_reason:"length",eval_count:512}));return}
   let a;
   if(guided){assert.match(m.content,/Coverage strategy/);assert.equal(obs.career?.quarter,0);assert.equal(obs.career?.home,"OH");guidedQuarter=true;a={kind:"done",id:0,value:"Verified citizen setup",reason:"mock"}}
   else if(calls++===0){const c=obs.controls.find(c=>/new career/i.test(c.name));assert.ok(c,"New career not found");a={kind:"click",id:c.id,value:"",reason:"Smoke test: open actual wizard"}}
   else {clicked=obs.controls.some(c=>c.tag==="input"||/next/i.test(c.name));assert.ok(clicked,"Wizard was not observed after click");a={kind:"done",id:0,value:"Wizard opened",reason:"Mock transport test complete"}}
   res.setHeader("Content-Type","application/json");res.end(JSON.stringify({message:{content:JSON.stringify(a)}}));
  }catch(e){res.writeHead(500);res.end(String(e))}
 })
});
async function overlayFixture(){
 const {chromium}=require("playwright"),{observe,recoveryChoice}=require("./local-vision-playtest");
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:800,height:600}});
  await page.setContent('<button>Office</button><button style="position:absolute;top:1600px">Work the county party committees (1 slot)</button><div class="night" style="position:fixed;inset:0;z-index:90;background:#222"><button onclick="this.parentElement.remove()">Skip to results</button></div>');
  let obs=await observe(page);assert.equal(obs.scope,"election-night");assert.deepEqual(obs.controls.map(c=>c.name),["Skip to results"]);
  const a=recoveryChoice(obs,[]);assert.ok(a);await page.locator('[data-localqa="'+a.id+'"]').click();
  obs=await observe(page);assert.equal(obs.scope,"game");assert.ok(obs.controls.some(c=>c.name==="Office"));
  await page.setContent('<button>Office</button><aside class="drawer" aria-modal="true" style="position:fixed;right:0;top:0;width:300px;height:400px;background:white"><button>Close</button></aside>');
  obs=await observe(page);assert.equal(obs.scope,"dialog");assert.deepEqual(obs.controls.map(c=>c.name),["Close"]);
  console.log("Real browser overlay fixture: background controls excluded; election dismissal and drawer scope verified.");
 }finally{await browser.close()}
}
(async()=>{
 await overlayFixture();
 await new Promise((resolve,reject)=>{mock.once("error",reject);mock.listen(11434,"127.0.0.1",resolve)});
 try{
  console.log(run("start","--steps=3","--setup=explore"));
  const r=JSON.parse(fs.readFileSync(path.join(root,"Republic","local-qa","latest.json"),"utf8"));
  let report;
  for(let i=0;i<120;i++){
   try{report=JSON.parse(fs.readFileSync(path.join(r.dir,"report.json"),"utf8"));if(report.endedAt&&(report.state==="error"||fs.existsSync(path.join(r.dir,"trace.zip"))))break}catch{}
   await new Promise(ok=>setTimeout(ok,500));
  }
  console.log(run("status"));
  assert.ok(report?.endedAt,"Worker did not finish");
  assert.equal(report.state,"model-stopped");assert.ok(clicked);assert.equal(report.history.filter(x=>x.action).length,2);assert.equal(report.history.filter(x=>x.metrics?.doneReason==="length"&&!x.action).length,1);
  assert.ok(fs.existsSync(path.join(r.dir,"001.png")));assert.ok(fs.existsSync(path.join(r.dir,"trace.zip")));
  guided=true;
  // Wait for the detached process to exit before launching the second session.
  for(let i=0;i<30;i++){try{process.kill(r.pid,0)}catch{break}await new Promise(ok=>setTimeout(ok,500))}
  console.log(run("start","--steps=2","--strategy=coverage"));
  const g=JSON.parse(fs.readFileSync(path.join(root,"Republic","local-qa","latest.json"),"utf8"));
  let gr;
  for(let i=0;i<120;i++){try{gr=JSON.parse(fs.readFileSync(path.join(g.dir,"report.json"),"utf8"));if(gr.endedAt&&(gr.state==="error"||fs.existsSync(path.join(g.dir,"trace.zip"))))break}catch{}await new Promise(ok=>setTimeout(ok,500))}
  console.log(run("status"));
  assert.ok(gr?.careerStarted);assert.equal(gr.strategy,"coverage");assert.equal(gr.startCareer.off,-1);assert.ok(guidedQuarter);assert.equal(gr.state,"model-stopped");
  console.log("Guided real wizard reached a verified private citizen; model response mocked.");
  console.log("Truncated response safely rejected and retried; actual headless game click, detached worker, screenshots, status and trace passed; model responses were mocked.");
 }finally{try{run("stop")}catch{}mock.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
