"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),cp=require("node:child_process");
const archive=path.resolve(process.argv[2]),temp=fs.mkdtempSync(path.join(os.tmpdir(),"republic-ch110-v10-")),out=path.join(temp,"Game");
async function verify(){
 try{
  cp.execFileSync(process.env.PYTHON||"python", [path.join(__dirname,"build-v10.py"),archive,out],{stdio:"inherit"});
  const tests=path.join(out,"tests");
  fs.cpSync(path.join(__dirname,"tests"),tests,{recursive:true});
  fs.cpSync(path.join(__dirname,"v2-tests"),tests,{recursive:true});
  fs.cpSync(path.join(__dirname,"v3-tests"),tests,{recursive:true});
  // Retain the source harness and assertions; CH110's DOM render is exercised
  // by the separate real-browser suites, not the isolated simulation VM.
  let harness=fs.readFileSync(path.join(__dirname,"../../tests/harness.js"),"utf8");
  harness=harness.replace('document: { getElementById: el }','document: { getElementById: el, addEventListener(){}, querySelector(){return null}, documentElement:{dataset:{}} }, window: {addEventListener(){}}, location:{search:""}, URLSearchParams')
    .replace('g.run("newGame()")','g.run("render=function(){};newGame()")');
  fs.writeFileSync(path.join(tests,"harness.js"),harness);
  const files=fs.readdirSync(tests).filter(n=>n.endsWith(".test.js"));
  assert.equal(files.length,20);
  cp.execFileSync(process.execPath,["--test",...files.map(n=>path.join(tests,n))],{stdio:"inherit",cwd:out});
  const {start,snapshot}=require(path.join(out,"tools/runtime-profile/launch.cjs"));
  const profile=path.join(out,"tools/runtime-profile");
  const snap=snapshot(out,profile);
  assert.equal(snap.receipt.files,852);
  assert.equal(snap.receipt.hash,"077f837aba145b85cdc537110ab8b5a7f1dc1e4067bc380b923b7c52a3ab3d44");
  assert.ok(snap.files.has("/src/vw-civic.css"));
  assert.ok(snap.files.get("/src/scenes.js").bytes.toString().includes('SSEL&&G.S[SSEL]?SSEL:G.home'));
  for(const mode of [true,false]){
   const game=start(out,{desktop:true,worker:mode,ui:mode,testPort:mode?47898:47899});
   try{
    await game.listen();
    for(const tail of ["/","/index.html?storage=idb&tfpower=hybrid","/index.html?nat=2","/index.html?look=original&leg=original"]){
     const r=await fetch(game.origin+tail,{redirect:"manual",headers:{Connection:"close"}});
     assert.equal(r.status,302);
     const url=new URL(r.headers.get("location"));
     assert.equal(url.searchParams.get("storage"),"idb");
     assert.equal(url.searchParams.get("saveworker"),mode?"1":"0");
     assert.equal(url.searchParams.has("tfui"),mode);
     assert.equal(url.searchParams.has("tfpower"),false);
     assert.equal(url.searchParams.get("ch109"),"1");
     assert.equal(url.searchParams.get("ch70c"),"B");
     if(tail.includes("nat="))assert.equal(url.searchParams.get("nat"),"2");
     if(tail.includes("look=")){assert.equal(url.searchParams.get("look"),"original");assert.equal(url.searchParams.get("leg"),"original")}
     assert.equal((await fetch(url,{headers:{Connection:"close"}})).status,200);
    }
   }finally{await new Promise(resolve=>game.server.close(resolve))}
  }
  fs.appendFileSync(path.join(out,"src/congress.js")," ");
  assert.throws(()=>snapshot(out,profile),/changed package file/);
  console.log("Exact package, both desktop profiles, bookmark activation and tamper rejection verified");
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
verify().catch(e=>{console.error(e);process.exitCode=1});
