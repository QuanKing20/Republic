"use strict";
// Preview only. Run in an isolated checkout; never publish the generated library or alter reviewed source images.
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../..");
const source=path.resolve(process.argv[2]||"art-preview-source");
const target=path.join(root,"assets","portraits");
const index=path.join(target,"index.js");
const ages=[28,42,57,72,85];
// Hand-curated preview tags based on the visible fictional anchor portraits, NOT a demographic classifier.
// Skin indices are the game's 0..7 paint swatches; tags are approximate and need final visual review.
const samples=[
 ["cast121",11,0,[0,1],1,0,1],
 ["cast127",11,0,[2,3],0,0,0],
 ["cast129",11,0,[3,4],1,0,1],
 ["cast135",12,0,[2,3],0,0,0],
 ["cast139",12,0,[5,6,7],0,0,0],
 ["cast141",12,0,[0,1],1,0,0],
 ["cast124",11,2,[2,3],1,1,1],
 ["cast126",11,2,[3,4],0,0,0],
 ["cast128",11,2,[4,5],0,1,0],
 ["cast130",11,2,[5,6],0,1,0],
 ["cast138",12,2,[5,6,7],0,0,0],
 ["cast142",12,2,[0,1],1,0,0]
];
const vm=require("node:vm"),ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(index,"utf8"),ctx,{timeout:1000});
const existing=vm.runInContext("PLIB",ctx);
if(!Array.isArray(existing))throw Error("Invalid portrait catalog");
if(existing.length){
 const ids=new Set();
 for(const e of existing){
  if(typeof e.i!=="string"||!/^[-_a-zA-Z0-9]+$/.test(e.i)||ids.has(e.i)||!Array.isArray(e.b)||!e.b.length)throw Error("Invalid or duplicate portrait identity");
  ids.add(e.i);
  for(const b of e.b)if(!Number.isInteger(b)||b<0||b>4||!fs.statSync(path.join(target,e.i+"abcde"[b]+".webp")).size)throw Error("Missing or invalid catalog stage: "+e.i);
 }
 console.log(JSON.stringify({previewOnly:true,existingLibrary:true,identities:existing.length}));
 process.exit(0);
}
// Empty library: prepare the isolated sample only; never overwrite an existing catalog.
const copies=[],lib=[];
for(const [id,batch,g,sk,hc,fh,gl] of samples){
 const dir=path.join(source,"review-v6","batch-"+batch),m=JSON.parse(fs.readFileSync(path.join(dir,"manifest.json"),"utf8"));
 if(!m.identities.some(x=>x.id===id))throw Error("Missing manifest identity "+id);
 for(let j=0;j<ages.length;j++){
  const age=ages[j],from=path.join(dir,"portraits",id+"-"+age+".webp"),to=path.join(target,id+"abcde"[j]+".webp");
  if(!m.images.some(x=>x.id===id&&x.target_age===age)||!fs.existsSync(from)||fs.existsSync(to))throw Error("Missing or conflicting stage "+from);
  copies.push([from,to]);
 }
 lib.push({i:id,g,sk,hc,fh,gl,b:[0,1,2,3,4],n:5});
}
for(const [from,to] of copies)fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);
fs.writeFileSync(index,"// TEMPORARY REVIEW LIBRARY. DO NOT COMMIT.\nconst PLIB="+JSON.stringify(lib)+";\n");
console.log(JSON.stringify({previewOnly:true,identities:lib.length,images:copies.length,ids:lib.map(x=>x.i)}));
