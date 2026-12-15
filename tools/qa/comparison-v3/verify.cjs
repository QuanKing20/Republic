"use strict";
// Verify the extracted single-folder V3 copy itself without a server.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{pathToFileURL}=require("node:url");
const root=path.resolve(process.argv[2]),m=JSON.parse(fs.readFileSync(path.join(root,"MANIFEST.json")));
assert.equal(m.schema,"republic-graphics-comparison-v3");
assert.match(m.revision,/^[0-9a-f]{40}$/);
assert.equal(m.inputs.pins["273"],"f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f");
assert.equal(m.inputs.pins["274"],"b24a51ba4a0dc5ec372cd41e6d6800541801fc90");
assert.equal(m.inputs.pins["277"],"7b9081342c17b983a06c089bed1fee769e2ca600");
assert.equal(m.inputs.pins["279"],"46a26c2a475d695bd3ae1c12295c306f1a5f65be");
assert.equal(m.inputs.pending["278-successor"].status,"excluded_pending_release_and_review");
assert.equal(m.inputs.namespace.preview,"republic.compare07.");
for(const [k,hash] of Object.entries(m.sha256)){
 const bytes=fs.readFileSync(path.join(root,k));
 assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),hash);
 assert(!k.toLowerCase().endsWith(".zip")&&bytes.subarray(0,4).toString("hex")!=="504b0304");
}
assert.equal(m.payloadFiles,Object.keys(m.sha256).length+1);
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu"]});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("console",e=>{if(e.type()==="error")errors.push(e.text())});
  p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const file=pathToFileURL(path.join(root,m.entry)).href;
  await p.goto(file);
  const scenes=["title","office","elections","press","poll","executive","legislature"];
  for(const size of ["1440","1280"])for(const scene of scenes){
   await p.selectOption("#size",size);await p.selectOption("#scene",scene);
   assert(await p.evaluate(async()=>{const imgs=[...document.querySelectorAll("#presets .shot img")];await Promise.all(imgs.map(i=>i.decode()));const legs=[...document.querySelectorAll("#leg-grid .shot img")];await Promise.all(legs.map(i=>i.decode()));const ex=[...document.querySelectorAll("#exec-grid .shot img")];await Promise.all(ex.map(i=>i.decode()));return imgs.length===4&&legs.length===5&&ex.length===3&&document.body.scrollWidth<=innerWidth}),`gallery ${size} ${scene}`);
  }
  for(const size of ["1440","1280"]){
   await p.selectOption("#size",size);
   assert(await p.evaluate(async()=>{const c=[...document.querySelectorAll("#chamber-grid .shot img")];await Promise.all(c.map(i=>i.decode()));return c.length===6&&document.querySelectorAll("#chamber-grid a[data-chamber]").length===6&&document.body.scrollWidth<=innerWidth}),`chamber gallery ${size}`);
  }
  await p.locator(".shot").first().click();await p.keyboard.press("ArrowRight");
  assert(await p.locator("dialog[open]").count()===1,"lightbox opens");
  await p.keyboard.press("Escape");
  assert(await p.locator("dialog[open]").count()===0,"Escape closes the lightbox");
  assert.equal(await p.locator("a.primary").count(),1);
  assert.equal(await p.locator("a[data-look]").count(),4);
  assert.equal(await p.locator("a[data-leg]").count(),5);
  assert.equal(await p.locator("a[data-exec]").count(),3);
  assert.equal(await p.locator("a[data-chamber]").count(),6);
  for(const key of ["original","ink","studio","dusk"]){
   await p.goto(file);await p.locator(`a[data-look="${key}"]`).click();await p.waitForURL(new RegExp("look="+key));
   assert(await p.evaluate(k=>MN.on&&Preview.fields.every((f,i)=>Preview[f]===Preview.presets[k][i]),key),`preset ${key}`);
   await p.keyboard.press("Alt+g");await p.click('#designs [value="original"]');await p.click('#designs [value="apply"]');
   assert(await p.locator(".mn-title").isVisible(),`${key} original switch`);
   await p.click(".baseline-look");await p.click('#designs [value="dusk"]');await p.click('#designs [value="apply"]');
   assert(await p.locator(".op-C").isVisible(),`${key} dusk switch`);
  }
  for(const leg of ["original","M1","M2","A","B"]){
   await p.goto(file);await p.locator(`a[data-leg="${leg}"]`).click();await p.waitForURL(new RegExp("leg="+leg));
   assert.equal(await p.evaluate(()=>Preview.legislature),leg);
   await p.evaluate(()=>{
    newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Extract Check",age:36,app:lkRand(42,2),bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;G.off=0;syncSeat();G.cap=4;MN.on=0;tab="Legislature";CHV="SH";HM="party";render();
   });
   const info=await p.evaluate(()=>{
    const v=document.querySelector("main.view");
    return {lgx:v.querySelector(".lgx")?.getAttribute("data-lg")||null,m1:!!v.querySelector(".lgs-M1"),m2:!!v.querySelector(".lgs-M2"),tabs:v.querySelectorAll(".tabs").length,seats:v.querySelectorAll("g.seat").length};
   });
   if(leg==="original")assert(info.tabs===1&&!info.lgx&&!info.m1&&!info.m2);
   if(leg==="M1")assert(info.m1&&!info.m2&&!info.lgx);
   if(leg==="M2")assert(info.m2&&!info.m1&&!info.lgx);
   if(leg==="A")assert.equal(info.lgx,"institutional");
   if(leg==="B")assert.equal(info.lgx,"operations");
   assert.equal(info.seats,99,`${leg} seats`);
   await p.keyboard.press("Alt+g");
   await p.locator('#designs [name="legislature"]').selectOption(leg==="A"?"B":"A");
   await p.click('#designs [value="apply"]');
   assert(await p.evaluate(()=>!!document.querySelector(".lgx")),"dialog applies Legislature change in place");
  }
  for(const ex of ["original","a","b"]){
   await p.goto(file);await p.locator(`a[data-exec="${ex}"]`).click();await p.waitForURL(new RegExp("executive="+ex));
   assert.equal(await p.evaluate(()=>Preview.executive),ex);
   await p.evaluate(()=>{
    newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;tab="Executive";render();
   });
   const info=await p.evaluate(()=>{
    const v=document.querySelector("main.view");
    return {xg:v.querySelector(".xg")?.getAttribute("data-xg")||null,a:!!v.querySelector(".xg-a"),b:!!v.querySelector(".xg-b"),hero:v.querySelectorAll(".xhero").length,banner:!!v.querySelector("header.scene"),stexg:ST.exg};
   });
   if(ex==="original")assert(!info.xg&&!info.a&&!info.b&&info.hero>=1);
   if(ex==="a")assert(info.a&&!info.b&&info.xg==="a"&&info.hero===1&&!info.banner&&info.stexg==="a");
   if(ex==="b")assert(info.b&&!info.a&&info.xg==="b"&&info.hero===1&&!info.banner&&info.stexg==="b");
   await p.keyboard.press("Alt+g");
   await p.locator('#designs [name="executive"]').selectOption(ex==="a"?"b":"a");
   await p.click('#designs [value="apply"]');
   assert(await p.evaluate(()=>!!document.querySelector(".xg")),"dialog applies Executive change in place");
  }
  const gameUrl=pathToFileURL(path.join(root,"Game/index.html")).href;
  await p.goto(gameUrl+"?look=original&elections=D&press=C&poll=1");
  assert(await p.evaluate(()=>Preview.elections==="D"&&Preview.press==="C"&&PWV===1),"chamber deep links");
  await p.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Extract Check",start:"citizen",pri:["edu","hlt"]});
   G.intro=0;MN.on=0;G.plat=["edu","hlt"];G.me.gr.sig=grSigNeed()+50;G.cash=60;setRun("seat");G.cap=4;tab="Elections";render();
  });
  assert(await p.evaluate(()=>!!document.querySelector(".ca-el-console")&&!document.querySelector(".ca-el img.ca-plate-img")),"chamber Elections Console is plate-free");
  await p.evaluate(()=>{Preview.elections="E";tab="Elections";render()});
  assert(await p.evaluate(()=>!!document.querySelector(".ca-el-folio")&&!document.querySelector(".ca-el img.ca-plate-img")),"chamber Elections Folio is typographic");
  await p.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Extract Check",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
   G.intro=0;MN.on=0;G.inbox=[];for(let i=0;i<6;i++)tick(1);tab="News";NWS="led";Preview.press="C";PWV=1;render();
  });
  assert(await p.evaluate(()=>!!document.querySelector(".ca-press-C .ca-ballot")),"chamber Poll Gallery ballot");
  await p.evaluate(()=>{Preview.press="D";tab="News";PWV=1;render()});
  assert(await p.evaluate(()=>!!document.querySelector(".ca-press-D .ca-ballot")&&!document.querySelector(".ca-press-D .ca-plate-img")),"chamber Poll Folio is typographic");
  assert.deepEqual(errors,[]);
  console.log(m.revision,Object.keys(m.sha256).length,"hashes, 84 images, 18 links, 5 Legislature choices, 3 Executive choices, 6 Chamber treatments and live preset switches OK");
 }finally{await b.close()}
})();
