"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview");
const server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:31942});
(async()=>{
 await server.listen();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]});
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const ready=()=>page.waitForFunction(()=>SB.ready&&!SB.busy&&!SB.pending);
  await page.goto(server.url);await ready();
  const before=await page.evaluate(async()=>{
   newGame({st:"OH",pt:"D",sd:45123,nm:"Archive timing",start:"office",age:37});G.intro=0;MN.on=0;render();
   if(!await saveBrowserWrite("A",1))throw Error("save failed");
   const row=await SB.store.peek("A");
   return [row.revision,row.text.length,G.me.nm,G.n.q,R]
  });
  // Delay delivery of one real successful open past the launcher's five-second
  // budget. A second open succeeds normally. Never intercept a database write.
  await page.addInitScript(()=>{
   const open=IDBFactory.prototype.open;window.archiveOpens=0;
   IDBFactory.prototype.open=function(...args){
    const req=open.apply(this,args);
    if(args[0]!=="federalis-careers-v1"||++archiveOpens!==1)return req;
    return new Proxy(req,{
     get(t,k){return Reflect.get(t,k,t)},
     set(t,k,v){return Reflect.set(t,k,k==="onsuccess"?function(e){setTimeout(()=>v.call(t,e),5300)}:v,t)}
    });
   };
  });
  await page.reload();await ready();
  const menu=await page.evaluate(()=>({available:!!bestSlot(),errors:SB.errors,opens:archiveOpens,continued:[...document.querySelectorAll("button")].some(x=>/^Continue/.test(x.textContent.trim()))}));
  console.log(JSON.stringify(menu));
  assert(menu.available&&menu.continued&&menu.opens===2);
  const after=await page.evaluate(async()=>{
   if(!await saveBrowserContinue())throw Error("Continue failed");
   const row=await SB.store.peek("A");
   return [row.revision,row.text.length,G.me.nm,G.n.q,R]
  });
  assert.deepEqual(after,before);assert.deepEqual(errors,[]);
  console.log("PASS delayed archive opening, Continue and unchanged save revision")
 }finally{if(browser)await browser.close();await new Promise(done=>server.server.close(done))}
})().catch(e=>{console.error(e);process.exitCode=1});
