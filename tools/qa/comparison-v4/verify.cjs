"use strict";
// Verify the extracted single-folder V4 copy itself without a server.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{pathToFileURL}=require("node:url");
const root=path.resolve(process.argv[2]),m=JSON.parse(fs.readFileSync(path.join(root,"MANIFEST.json")));
assert.equal(m.schema,"federalis-graphics-comparison-v4");
assert.match(m.revision,/^[0-9a-f]{40}$/);
assert.equal(m.inputs.pins["273"],"f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f");
assert.equal(m.inputs.pins["274"],"b24a51ba4a0dc5ec372cd41e6d6800541801fc90");
assert.equal(m.inputs.pins["277"],"7b9081342c17b983a06c089bed1fee769e2ca600");
assert.equal(m.inputs.pins["279"],"46a26c2a475d695bd3ae1c12295c306f1a5f65be");
assert.equal(m.inputs.pins["283"],"aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df");
assert.equal(m.inputs.pins["281"],"c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96");
assert.equal(m.inputs.pins["284"],"79e732ca06a77dc5ec2020216ad8f72ecd5db10e");
assert.equal(m.inputs.securityClosure.pr,284);
assert.equal(m.inputs.securityClosure.head,"79e732ca06a77dc5ec2020216ad8f72ecd5db10e");
assert.equal(m.inputs.securityClosure.status,"released_external");
assert.equal(m.inputs.pending["272"].status,"superseded_by_277");
assert.equal(m.inputs.pending["278"].status,"superseded_by_281");
assert.equal(m.inputs.pending["281"].status,"integrated_preview_only_runtime");
assert.equal(m.inputs.namespace.preview,"federalis.compare08.");
assert.deepEqual(m.inputs.namespace.previousPreviews,["federalis.compare07.","federalis.compare06.","federalis.compare05."]);
assert.equal(m.inputs.nightIntegration.pin,"281");
assert.deepEqual(m.inputs.nightIntegration.files,["src/night.css","src/nightview.js"]);
for(const [k,hash] of Object.entries(m.sha256)){
 const bytes=fs.readFileSync(path.join(root,k));
 assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),hash);
 assert(!k.toLowerCase().endsWith(".zip")&&bytes.subarray(0,4).toString("hex")!=="504b0304");
}
assert.equal(m.payloadFiles,Object.keys(m.sha256).length+1);
assert.ok(m.sha256["Game/src/nightview.js"]&&m.sha256["Game/src/night.css"],"Night runtime is in the extracted package");
assert.ok(!Object.keys(m.sha256).some(k=>/old-save\.js|courts-judicial-classification/.test(k)),"flagged base tooling is excluded");
const {runToNight}=require("./election-night-fixtures.js");
const nightSave=runToNight(1,"OH","D","ush","strong").save;
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu"]});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("console",e=>{if(e.type()==="error")errors.push(e.text())});
  p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const file=pathToFileURL(path.join(root,m.entry)).href;
  await p.goto(file);
  const scenes=["title","office","elections","press","poll","executive","legislature","night"];
  for(const size of ["1440","1280"])for(const scene of scenes){
   await p.selectOption("#size",size);await p.selectOption("#scene",scene);
   assert(await p.evaluate(async()=>{const imgs=[...document.querySelectorAll("#presets .shot img")];await Promise.all(imgs.map(i=>i.decode()));const legs=[...document.querySelectorAll("#leg-grid .shot img")];await Promise.all(legs.map(i=>i.decode()));const ex=[...document.querySelectorAll("#exec-grid .shot img")];await Promise.all(ex.map(i=>i.decode()));const nights=[...document.querySelectorAll("#night-grid .shot img")];await Promise.all(nights.map(i=>i.decode()));return imgs.length===4&&legs.length===5&&ex.length===3&&nights.length===3&&document.body.scrollWidth<=innerWidth}),`gallery ${size} ${scene}`);
  }
  await p.locator(".shot").first().click();await p.keyboard.press("ArrowRight");
  assert(await p.locator("dialog[open]").count()===1,"lightbox opens");
  await p.keyboard.press("Escape");
  assert(await p.locator("dialog[open]").count()===0,"Escape closes the lightbox");
  assert.equal(await p.locator("a.primary").count(),1);
  assert.equal(await p.locator("a[data-look]").count(),4);
  assert.equal(await p.locator("a[data-leg]").count(),5);
  assert.equal(await p.locator("a[data-exec]").count(),3);
  assert.equal(await p.locator("a[data-night]").count(),3);
  for(const key of ["original","ink","studio","dusk"]){
   await p.goto(file);await p.locator(`a[data-look="${key}"]`).click();await p.waitForURL(new RegExp("look="+key));
   assert(await p.evaluate(k=>MN.on&&Preview.fields.every((f,i)=>Preview[f]===Preview.presets[k][i]),key),`preset ${key}`);
   assert(await p.evaluate(()=>Preview.fields.length===7&&window.__NIGHT_VARIANT__===(Preview.night==="original"?"":Preview.night)),"seven fields and Night adapter active");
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
  for(const key of ["original","a","b"]){
   await p.goto(file);await p.locator(`a[data-night="${key}"]`).click();await p.waitForURL(new RegExp("night="+(key==="original"?"original":key.toUpperCase())));
   const expect=key==="original"?"original":key.toUpperCase();
   assert.equal(await p.evaluate(()=>Preview.night),expect);
   await p.evaluate(t=>{
    const r0=render;render=function(){};
    try{if(!loadText(t))throw Error("night fixture");G.en.seen=0;G.en.t=99;tab="Elections";MN.on=0;}finally{render=r0}
    render();if(typeof ENT!=="undefined"&&ENT){clearInterval(ENT);ENT=null}
   },nightSave);
   const info=await p.evaluate(()=>({variant:document.querySelector(".night")?.getAttribute("data-night-variant")||null,shipped:!!document.querySelector(".night.broadcast-night"),done:!!document.querySelector(".night .broadcast-result button"),text:document.querySelector(".night")?.textContent||""}));
   if(key==="original"){assert.equal(info.variant,null);assert.ok(info.shipped);}
   else {assert.equal(info.variant,key.toUpperCase());assert.ok(!info.shipped);assert.ok(info.text.includes("wins"));}
   assert.ok(info.done,"Night Continue button present");
   await p.keyboard.press("Alt+g");
   await p.locator('#designs [name="night"]').selectOption(key==="a"?"B":"A");
   await p.click('#designs [value="apply"]');
   const changed=await p.evaluate(()=>document.querySelector(".night")?.getAttribute("data-night-variant")||null);
   assert.equal(changed,key==="a"?"B":"A","dialog applies Election night change in place");
  }
  assert.deepEqual(errors,[]);
  console.log(m.revision,Object.keys(m.sha256).length,"hashes, 86 images, 15 links, 5 Legislature choices, 3 Executive choices, 3 Election night choices and live switches OK");
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
