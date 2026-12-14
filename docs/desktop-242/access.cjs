const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path"),fs=require('node:fs'),{pathToFileURL}=require("node:url");
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--disable-gpu"]});
 const rows=[],errors=[];
 try{
 for(const [width,height,scale] of [[1440,900,1],[1280,720,2]]){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:scale,offline:true,reducedMotion:"reduce"});
 p.on('pageerror',e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push("network")});
 await p.goto(pathToFileURL(path.resolve("Republic/index.html")).href);
 await p.addScriptTag({path:process.env.AXE_PATH||"package/axe.min.js"});
 async function audit(view){
  const data=await p.evaluate(async()=>{
    const a=await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});
    return {axe:axe.version,passes:a.passes.length,manual:a.incomplete.map(x=>x.id),violations:a.violations.map(x=>[x.id,x.impact,x.nodes.length,x.nodes.slice(0,2).map(n=>n.target)]),overflow:document.documentElement.scrollWidth-innerWidth};
  });
  rows.push({width,height,scale,view,...data});
 }
 await audit('Title');
 await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:42,nm:"Offline QA",ix:-40,start:"office",se:"comp",pri:["edu","hlt"]});G.intro=0;tab="Office";render()});
 for(const view of ["Office","Chamber","Drafting","Executive","Courts","Justice","Elections","Laws","History"]){
  const ctl=p.locator('.rail nav button[aria-label="'+view+'"]').first();
  await ctl.focus({timeout:4000});await p.keyboard.press("Enter");
  await p.waitForTimeout(180);await audit(view);
  if(view==="Office"&&scale===1)await p.screenshot({path:"office.png"});
 }
 const btn=p.getByRole("button",{name:"Save and load",exact:true});
 await btn.focus();await p.keyboard.press("Enter");await audit("Save");
 const modal=()=>p.evaluate(()=>!!document.activeElement.closest('[role=dialog]'));
 for(const key of ["Tab","Shift+Tab"])for(let i=0;i<22;i++){await p.keyboard.press(key);assert.ok(await modal(),key+" escaped");}
 await p.keyboard.press("Escape");assert.ok(await btn.evaluate(e=>e===document.activeElement));
 await p.evaluate(()=>{for(let i=0;i<12&&!G.en?.fr?.length;i++)tick(1);G.mm=[];render()});
 await audit("Election");await p.getByRole("button",{name:"Skip to results",exact:true}).press('Enter');await audit('Winner');
 assert.ok(await modal());await p.keyboard.press('Enter');await p.locator('.night').waitFor({state:"detached",timeout:3000});
 await p.close();
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,26);
 console.log("completed",rows.length,"violations",rows.filter(r=>r.violations.length).length);
 if(rows.some(r=>r.violations.length||r.overflow>2))process.exitCode=1;
 }finally{fs.writeFileSync('access.json',JSON.stringify({browser:b.version(),errors,rows},null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
