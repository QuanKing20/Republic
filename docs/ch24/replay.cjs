"use strict";
// Use a trusted, untouched ch24-fresh capture in a clean #304 checkout.
// The modified exhibits are isolated under new task IDs. Never ship them.
const path=require("node:path"),assert=require("node:assert/strict");
const load=name=>require(path.resolve("tools/foundry",name));
const {clean,folder,fs,hash}=load("core"), ev=load("evidence"),{command,demos}=load("index");
const runner=clean();
assert.equal(runner,"cbd62dcad577d9a47996fa868a2e64d05be1f07d");
const id="ch24-fresh",src=folder(id),receipt=process.argv[2];
const input=ev.planFor("visual",id,...demos.visual);
ev.inspect(src,input,receipt);
async function challenge(suffix,change,reason){
 const task="ch24-"+suffix,dir=folder(task,true);
 const plan=ev.planFor("visual",task,...demos.visual);
 for(const file of fs.readdirSync(src)) fs.copyFileSync(path.join(src,file),path.join(dir,file),fs.constants.COPYFILE_EXCL);
 const manifest=path.join(dir,"manifest.json"),obs=path.join(dir,"observations.json");
 const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+"\n");
 const m=JSON.parse(fs.readFileSync(manifest)),rows=JSON.parse(fs.readFileSync(obs));
 m.plan=plan;save(manifest,m);
 const good=hash(fs.readFileSync(manifest));
 ev.inspect(dir,plan,good);
 change(rows);
 save(obs,rows);
 assert.throws(()=>ev.inspect(dir,plan,good),/^Error: Artifact mismatch$/);
 m.files=ev.inventory(dir,"visual");save(manifest,m);
 const forged=hash(fs.readFileSync(manifest));
 assert.throws(()=>ev.inspect(dir,plan,good),/^Error: Untrusted receipt$/);
 const offline=await command("check-demo","visual",task,forged,"--offline");
 assert.equal(offline.verification.mode,"consistency-only");
 let refused=null;
 try{await command("check-demo","visual",task,forged)}catch(e){refused=e.message}
 assert.equal(refused,reason);
 console.log(JSON.stringify({runner,task,good,forged,offline:offline.verification.mode,refused}));
}
(async()=>{
 await challenge("identity",rows=>{
  const targets=rows.head[3].audit.incomplete.find(r=>r[0]==="color-contrast")[2];
  assert(targets.length>1);
  targets[1]=[".ch24-replaced"];
 },"Reproduction differs at head 2560: accessibility incomplete");
 await challenge("zoom",rows=>{
  for(const side of ["base","head"]){
   assert.equal(rows[side][3].measure.zoom,"1.333");
   rows[side][3].measure.zoom="1.334";
  }
 },"Reproduction differs at base 2560: zoom");
 ev.inspect(src,input,receipt);
})().catch(e=>{console.error(e);process.exitCode=1});
