"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
 const dirs=["ch132-age-corrections","ch133-age-corrections","ch134-age-correction"].map(s=>path.join(__dirname,"../tools/combined",s));
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage(),seen=new Set();
  for(const dir of dirs){
   const {proposals}=JSON.parse(fs.readFileSync(path.join(dir,"manifest.json"),"utf8"));
   for(const f of proposals){
    const data=fs.readFileSync(path.join(dir,f.file)).toString("base64");
    const dims=await page.evaluate(async b=>{const im=new Image();im.src="data:image/webp;base64,"+b;await im.decode();return [im.naturalWidth,im.naturalHeight]},data);
    assert.deepEqual(dims,[f.width,f.height],f.file);assert(!seen.has(f.file));seen.add(f.file);
    console.log("Staged native decode",f.file,dims);
   }
  }
  assert.equal(seen.size,6);console.log("PASS all six held-age proposals decoded; no runtime overwrite");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
