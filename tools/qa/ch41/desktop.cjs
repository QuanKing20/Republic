"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const hash=s=>require("node:crypto").createHash("sha256").update(s).digest("hex");
const read=k=>fs.readFileSync(process.env.CH41_DIR+"/"+k,"utf8");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
 const errors=[],out={browser:browser.version(),errors};
 const page=async t=>{
  const p=await browser.newPage({viewport:{width:1440,height:900},offline:true});
  p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(3000);
  await p.goto(require("node:url").pathToFileURL(process.cwd()+"/index.html").href);
  assert(await p.evaluate(s=>{if(!loadText(s))return false;const exact=saveText()===s;render();return exact},t));
  return p;
 };
 const status=p=>p.evaluate(()=>({q:G.n.q,office:G.off,ICH,eligible:introOpts(),tab}));
 async function draft(p){
  while(await p.locator(".mm button").count())await p.click(".mm button");
  await p.click('nav button[title="Drafting"]');
  return status(p);
 }
 const live=await page(read("pre"));
 out.initial=await draft(live);
 await live.click('nav button[title="Office"]');
 await live.evaluate(()=>{tick(1);if(G.en&&!G.en.seen){enSkip();enClose()}render()});
 out.promoted=await status(live);
 const t=await live.evaluate(()=>saveText());out.promotionHash=hash(t);
 out.postHash=hash(read("post"));
 for(const [name,p] of [["live",live],["reload",await page(t)],["q16",await page(read("post"))]]){
  const before=await draft(p);
  await p.fill("#tx","Title: Sales Tax Relief Act\nCut sales tax by 0.3 points.");
  await p.click('button[onclick="an()"]');
  const analysis=await p.evaluate(()=>({ch:DR.ch,ready:dfReady(),next:G.bid}));
  await p.click("#dbtn");await p.click('button[onclick="intro()"]');
  const filed=await p.evaluate(id=>{const b=G.bills.find(b=>b.id===id);return b&&{id:b.id,ch:b.ch,t:b.t,sp:b.sp.id}},analysis.next);
  out[name]={before,analysis,filed,hash:hash(await p.evaluate(()=>saveText()))};
  assert.equal(filed?.ch,"USH");assert.equal(filed.sp,0);
 }
 console.log(JSON.stringify(out,null,2));
 assert.equal(out.initial.ICH,"SH");assert.equal(out.promoted.office,4);
 assert.deepEqual(out.live,out.reload);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
