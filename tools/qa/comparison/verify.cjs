"use strict";
// Verify the extracted copy itself without a server.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{pathToFileURL}=require("node:url");
const root=path.resolve(process.argv[2]),m=JSON.parse(fs.readFileSync(path.join(root,"MANIFEST.json")));
for(const [k,hash] of Object.entries(m.sha256)){
 const bytes=fs.readFileSync(path.join(root,k));
 assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),hash);
 assert(!k.toLowerCase().endsWith(".zip")&&bytes.readUInt32BE(0)!==0x504b0304);
}
(async()=>{
 const b=await require("playwright").chromium.launch({args:["--disable-gpu"]});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("console",e=>{if(e.type()==="error")errors.push(e.text())});
  p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const file=pathToFileURL(path.join(root,m.entry)).href;
  await p.goto(file);
  for(const size of ["1440","1280"])for(const scene of ["office","elections","press","poll","title"]){
   await p.selectOption("#size",size);await p.selectOption("#scene",scene);
   assert(await p.evaluate(async()=>{const imgs=[...document.querySelectorAll(".shot img")];await Promise.all(imgs.map(i=>i.decode()));return imgs.length===4&&document.body.scrollWidth<=innerWidth}));
  }
  await p.locator(".shot").first().click();await p.keyboard.press("ArrowRight");await p.keyboard.press("Escape");
  const links=await p.locator("a").evaluateAll(as=>as.map(a=>a.href));
  assert.equal(links.length,5);
  for(const [i,link] of links.entries()){
   await p.goto(file);await p.locator("a").nth(i).click();await p.waitForURL(link);
   assert(await p.evaluate(()=>MN.on&&Preview.fields.every((k,i)=>Preview[k]===Preview.presets[new URLSearchParams(location.search).get("look")][i])));
   await p.keyboard.press("Alt+g");await p.click('#designs [value="original"]');await p.click('#designs [value="apply"]');
   assert(await p.locator(".mn-title").isVisible());
   await p.click(".baseline-look");await p.click('#designs [value="dusk"]');await p.click('#designs [value="apply"]');
   assert(await p.locator(".op-C").isVisible());
  }
  assert.deepEqual(errors,[]);console.log(m.revision,Object.keys(m.sha256).length,"hashes, 40 images, 5 links and live preset switches OK");
 }finally{await b.close()}
})()
