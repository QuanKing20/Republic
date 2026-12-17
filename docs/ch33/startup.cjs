"use strict";
// Untimed Q0 diagnostic. Real offline Chromium and the same WI player.
const fs=require("node:fs"),assert=require("node:assert/strict");
const adapter=require("../../tools/qa/ch32/adapter.cjs"),install=require("./cache.cjs");
const {hash}=require("../../tools/qa/ch20-lib.cjs");
process.argv.push("--ch32");
const driver=require("../ch28/run.cjs");
(async()=>{
 let browser;
 try{
  driver.verify();driver.prepare();
  adapter.script+="\nwindow.counts=("+install.toString()+")(Math,4096);";
  browser=await require("playwright").chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
  for(let i=0;i<4;i++)await driver.web(browser,driver.jobs[2],null,async(run,p)=>{
   const r=await run(0,false);
   assert.equal(hash(r.text),require("../ch32/careers.json").rows[2].direct[0].node.sha256);
   console.log(await p.evaluate(()=>window.counts.sin));
  });
 }finally{
  if(browser)await browser.close();
  fs.rmSync(driver.tmp,{recursive:true,force:true});
 }
})();
