"use strict";
// One synthetic, prior-build 20-year career. Export, import and reload it
// through fresh browser profiles and different loopback save origins.
const H=require("../../candidate-qa/ch151-save-helpers.cjs");
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict"),os=require("node:os");
const [previous,candidate,receipt]=process.argv.slice(2);
async function main(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"Republic recovery – "));
 const file=path.join(tmp,"résumé.json"),passes=[],errors=[];
 let backup;
 try{
  for(let i=0;i<4;i++){
   const root=path.resolve(i?candidate:previous);
   const app=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:49640+i});
   let profile;
   try{
    await app.listen();
    profile=await H.freshCtx("carry");
    const ctx=profile.ctx;
    await ctx.route("**/*",r=>{
     if(new URL(r.request().url()).origin===app.origin)return r.continue();
     errors.push(r.request().url());return r.abort();
    });
    const p=ctx.pages()[0]||await ctx.newPage();
    p.on("pageerror",e=>errors.push(String(e)));
    p.on("dialog",d=>d.accept());
    await H.installRawIdb(p);
    await p.goto(app.origin+"/");await H.ready(p);
    if(!i){
     await H.startCareer(p);
     await p.evaluate(()=>{for(let j=0;j<80;j++)tick(true);render()});
     await H.ready(p);
     backup=await p.evaluate(()=>saveText());
    }else{
     await p.clock.setFixedTime(new Date("2026-12-19T14:00:00Z"));
     await H.openLoadScreen(p);
     await p.setInputFiles("#imp",file);
     await H.waitUntil(p,()=>G&&!MN.on&&SB.ready&&!SB.busy&&!SB.pending);
     assert.ok(await p.evaluate(async text=>(await __rawGet("A")).text===text&&saveText()===text,backup),"import mismatch");
     await H.reloadReady(p);await H.clickContinue(p);
    }
    assert.equal(await p.evaluate(()=>G.n.q),80);
    assert.ok(await H.exportToFile(p,file)===backup,"re-export mismatch");
    assert.deepEqual(errors,[]);
    passes.push({origin:app.origin,inventory:app.receipt.hash,sha256:H.sha(backup),quarter:80});
   }finally{
    app.server.close();app.server.closeAllConnections();
    if(profile){await profile.ctx.close();fs.rmSync(profile.dir,{recursive:true,force:true})}
   }
  }
  fs.writeFileSync(receipt,JSON.stringify(passes,null,2));
  console.log("20-year save transferred intact",passes.length-1,H.sha(backup));
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
