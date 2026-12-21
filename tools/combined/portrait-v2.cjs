"use strict";
const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),assert=require("assert/strict");
const root=path.resolve(process.argv[2]),crypto=require("crypto"),hash=x=>crypto.createHash("sha256").update(x).digest("hex"),archiveSha256=hash(fs.readFileSync(process.argv[4])),manifestSha256=hash(fs.readFileSync(path.join(root,"tools/runtime-profile/inventory.json"))),{start}=require(path.join(root,"tools/runtime-profile/launch.cjs"));
(async()=>{const lab=start(root,{testPort:47735});await lab.listen();const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:["--no-sandbox"]});const rows=[],errors=[];try{
 for(const [st,pt,sd] of [["OH","D",7],["OH","R",19],["TX","R",43],["TX","D",55],["CA","D",17],["CA","R",71],["NE","R",43],["AL","D",95]]){
 const c=await b.newContext({viewport:{width:1440,height:900}}),p=await c.newPage();p.on("pageerror",e=>errors.push(String(e)));await c.route("**/*",r=>r.request().url().startsWith(new URL(lab.url).origin+"/")?r.continue():r.abort());await p.goto(lab.url);await p.waitForFunction(()=>SB.ready&&!SB.pending&&!SB.busy);
 await p.evaluate(cfg=>{newGame({...cfg,ix:-40,se:"comp",nm:"Cast audit fixture",start:"office",pri:["edu","hlt"]});G.intro=0;MN.on=0;tab="Office";render()}, {st,pt,sd});
 for(let i=0;i<2;i++){
 if(i){await p.locator("nav button.nv").filter({hasText:"Office"}).first().click();await p.getByRole("button",{name:/Advance a quarter/}).click();await p.waitForFunction(()=>!SB.pending&&!SB.busy)}
 await p.locator("nav button.nv").filter({hasText:"People"}).first().click();
 const v=await p.evaluate(async()=>{const all=[...document.querySelectorAll(".r80-row")],painted=all.filter(e=>e.querySelector(".r80-face")?.dataset.r80Face==="painted"),imgs=painted.map(e=>e.querySelector("img")),decoded=await Promise.all(imgs.map(async im=>{try{im.loading="eager";await Promise.race([im.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error("decode timeout")),5000))]);return im.naturalWidth>0}catch{return false}})),files=imgs.map(im=>im.getAttribute("src"));const roster=pid75Roster().map(([tier,id,m])=>{const e=pfPick(m);return{id,face:e?.i||null,compatible:e?pfCompatible(lookOf(m),e):false,tier}});return {q:G.n.q,rows:all.length,painted:painted.length,decoded:decoded.filter(Boolean).length,duplicateFiles:files.length-new Set(files).size,sharedPeople:pid75Stats().sharedPeople,assigned:roster.filter(x=>x.face).length,metadataIncompatible:roster.filter(x=>x.face&&!x.compatible).map(x=>({id:x.id,face:x.face,tier:x.tier})),fallback:roster.filter(x=>!x.face).length}});rows.push({st,pt,sd,...v});console.log(st,sd,i,v.painted,v.rows,v.duplicateFiles,v.metadataIncompatible.length,v.fallback);
 }
 await c.close();
 }fs.writeFileSync(process.argv[3],JSON.stringify({archiveSha256,manifestSha256,rows,errors},null,2));assert.equal(errors.length,0);
 }finally{await b.close();await new Promise(r=>lab.server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
