"use strict";
// Explicitly opt in on a trusted machine. Doctor itself must never execute an override.
const assert=require("node:assert/strict"),path=require("node:path");
const load=n=>require(path.resolve("tools/foundry",n));
const sha=load("core").clean();
assert.equal(sha,"cbd62dcad577d9a47996fa868a2e64d05be1f07d");
const real=process.env.CHROME;
assert(real);
async function probe(binary,expected){
 process.env.CHROME=binary;
 const ready=load("doctor").doctor().ready.visual;
 assert.equal(ready,true);
 const executablePath=load("browser").chromiumPath();
 let browser,issue;
 try{
  browser=await require("playwright").chromium.launch({executablePath,timeout:10000,args:["--disable-gpu"]});
 }catch(e){issue=e.message.split("\n")[0]}
 try{
  assert.equal(!!browser,expected,issue);
  if(!expected)assert.match(issue,/browserType.launch/);
  return {ready,launched:!!browser,version:browser?.version(),issue};
 }finally{await browser?.close()}
}
(async()=>{
 const chromium=await probe(real,true);
 const nodeExecutable=await probe(process.execPath,false);
 console.log(JSON.stringify({sha,chromium,nodeExecutable},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
