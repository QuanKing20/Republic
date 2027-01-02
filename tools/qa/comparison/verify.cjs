"use strict";
// Verify the extracted single-folder copy itself without a server.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{pathToFileURL}=require("node:url");
const root=path.resolve(process.argv[2]),m=JSON.parse(fs.readFileSync(path.join(root,"MANIFEST.json")));
assert.equal(m.schema,"federalis-graphics-comparison-v2");
assert.match(m.revision,/^[0-9a-f]{40}$/);
assert.equal(m.inputs.pins["273"],"f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f");
assert.equal(m.inputs.pins["274"],"b24a51ba4a0dc5ec372cd41e6d6800541801fc90");
assert.equal(m.inputs.pending["272"].status,"excluded_pending_review");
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
  const scenes=["title","office","elections","press","poll","legislature"];
  for(const size of ["1440","1280"])for(const scene of scenes){
   await p.selectOption("#size",size);await p.selectOption("#scene",scene);
   assert(await p.evaluate(async()=>{const imgs=[...document.querySelectorAll("#presets .shot img")];await Promise.all(imgs.map(i=>i.decode()));const legs=[...document.querySelectorAll("#leg-grid .shot img")];await Promise.all(legs.map(i=>i.decode()));return imgs.length===4&&legs.length===5&&document.body.scrollWidth<=innerWidth}),`gallery ${size} ${scene}`);
  }
  await p.locator(".shot").first().click();await p.keyboard.press("ArrowRight");
  assert(await p.locator("dialog[open]").count()===1,"lightbox opens");
  await p.keyboard.press("Escape");
  assert(await p.locator("dialog[open]").count()===0,"Escape closes the lightbox");
  assert.equal(await p.locator("a.primary").count(),1);
  assert.equal(await p.locator("a[data-look]").count(),4);
  assert.equal(await p.locator("a[data-leg]").count(),5);
  for(const key of ["original","ink","studio","dusk"]){
   await p.goto(file);await p.locator(`a[data-look="${key}"]`).click();await p.waitForURL(new RegExp("look="+key));
   assert(await p.evaluate(k=>MN.on&&Preview.fields.every((f,i)=>Preview[f]===Preview.presets[k][i]),key),`preset ${key}`);
   await p.keyboard.press("Alt+g");await p.click('#designs [value="original"]');await p.click('#designs [value="apply"]');
   assert(await p.locator(".mn-title").isVisible(),`${key} original switch`);
   await p.click(".baseline-look");await p.click('#designs [value="dusk"]');await p.click('#designs [value="apply"]');
   assert(await p.locator(".op-C").isVisible(),`${key} dusk switch`); // Chamber opening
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
   // Live Designs dialog still switches Legislature in place on the extracted copy.
   await p.keyboard.press("Alt+g");
   await p.locator('#designs [name="legislature"]').selectOption(leg==="A"?"B":"A");
   await p.click('#designs [value="apply"]');
   assert(await p.evaluate(()=>!!document.querySelector(".lgx")),"dialog applies Legislature change in place");
  }
  assert.deepEqual(errors,[]);
  console.log(m.revision,Object.keys(m.sha256).length,"hashes, 58 images, 9 links, 5 Legislature choices and live preset switches OK");
 }finally{await b.close()}
})();
