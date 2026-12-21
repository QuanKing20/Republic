"use strict";
const path=require("node:path"),assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]||"desktop-preview"),server=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:47995});
(async()=>{await server.listen();const b=await chromium.launch({headless:true,args:["--no-sandbox"]});try{
const p=await b.newPage({viewport:{width:1440,height:900}});const errors=[];p.on("pageerror",e=>errors.push(String(e)));
await p.goto(server.url);await p.waitForFunction(()=>typeof newGame==="function"&&(typeof SB==="undefined"||!SB.enabled||(SB.ready&&!SB.pending&&!SB.busy)));
const fixture=await p.evaluate(()=>{newGame({st:"OH",pt:"D",sd:1,nm:"Avery Reed",start:"office",age:42});G.intro=0;MN.on=0;G.me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;G.me.hi=2;G.me.nid=60;G.run="pres";G.camp=null;ensureCamp(1);const C=G.camp,t=endTargets()[0],r=C.hop[G.me.p].find(c=>!c.P);if(!r||!t)throw Error("contested fixture missing");C.en={[t.id]:r.id};tab="Elections";render();return {id:t.id,name:t.nm,rival:r.nm}});
const row=p.locator(".rk-end,.el-endorse-row").filter({hasText:fixture.name});
assert.ok(await row.count()>0,"actual campaign screen has endorsement row");
const text=await row.first().innerText();assert.ok(text.includes("already endorsed "+fixture.rival),text);
assert.ok(await row.first().locator("button[onclick^='askEnd']").isDisabled(),"committed endorser cannot be asked");
const face=row.first().locator("img.pt.pf");assert.equal(await face.count(),1);assert.ok(await face.evaluate(async i=>{i.loading="eager";await i.decode();return i.naturalWidth>0}));
const geometry=await row.first().evaluate(e=>{const f=e.querySelector('.studio-endorser-face').getBoundingClientRect(),n=e.querySelector('.studio-endorser b').getBoundingClientRect(),c=e.querySelector('.studio-endorser');return {fx:f.x,fr:f.right,fy:f.y,fb:f.bottom,nx:n.x,ny:n.y,nb:n.bottom,dir:getComputedStyle(c).flexDirection}});assert.equal(geometry.dir,"row");assert.ok(geometry.fr+3<=geometry.nx&&geometry.ny<geometry.fb&&geometry.nb>geometry.fy,"portrait must sit beside name, not above it: "+JSON.stringify(geometry));
const before=await p.evaluate(()=>({raw:saveText(),rng:R}));
await row.first().locator("button.studio-endorser-face").click();await p.waitForFunction(()=>PRO!==null);
assert.equal(await p.evaluate(()=>PRO),fixture.id);await p.evaluate(()=>closeDw());
assert.deepEqual(await p.evaluate(()=>({raw:saveText(),rng:R})),before);
assert.deepEqual(errors,[]);if(process.env.STUDIO_SHOTS){fs.mkdirSync(process.env.STUDIO_SHOTS,{recursive:true});await row.first().screenshot({path:path.join(process.env.STUDIO_SHOTS,"campaign-endorsement.png")})}
console.log("PASS real campaign portrait, rival refusal, profile navigation, exact save/RNG",fixture);
}finally{await b.close();await new Promise(r=>server.server.close(r))}})().catch(e=>{console.error(e);try{server.server.close()}catch{};process.exitCode=1});
