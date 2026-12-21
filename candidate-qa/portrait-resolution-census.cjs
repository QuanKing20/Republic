"use strict";
// Full installed-art census: dimensions and bytes, not an aesthetic or source-resolution verdict.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const root=path.resolve(process.argv[2]||"desktop-preview"),out=process.argv[3]||"portrait-resolution-census.json",p=path.join(root,"assets/portraits");
// Read the actual assembled catalog; the base PLIB excludes overlay additions.
const calibration=fs.readFileSync(path.join(__dirname,"campaign-depth-calibration.cjs"),"utf8");
const runtime=new Function("require","process",calibration.slice(0,calibration.indexOf("const root="))+"\nreturn runtime;")(require,process);
const catalog=JSON.parse(runtime(root)("render=()=>{}; startFresh(); JSON.stringify(PFL)"));
const inventory=JSON.parse(fs.readFileSync(path.join(root,"tools/runtime-profile/inventory.json"))),seen=new Map(),rows=[];
function dims(b){
 assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");
 for(let i=12;i+8<=b.length;){const tag=b.toString("ascii",i,i+4),n=b.readUInt32LE(i+4),k=i+8;assert.ok(k+n<=b.length);
 if(tag==="VP8X"){assert.ok(n>=10);return [1+b.readUIntLE(k+4,3),1+b.readUIntLE(k+7,3)]}
 if(tag==="VP8 "){assert.ok(n>=10&&b.toString("hex",k+3,k+6)==="9d012a");return [b.readUInt16LE(k+6)&16383,b.readUInt16LE(k+8)&16383]}
 if(tag==="VP8L"){assert.equal(b[k],0x2f);const bits=b.readUInt32LE(k+1);return [1+(bits&16383),1+((bits>>>14)&16383)]}
 i=k+n+(n%2)}
 throw Error("No image chunk");
}
assert.equal(catalog.length,218);assert.equal(new Set(catalog.map(x=>x.i)).size,catalog.length);
for(const e of catalog)for(const s of "abcdefg"){const file=e.i+s+".webp",b=fs.readFileSync(path.join(p,file)),hash=crypto.createHash("sha256").update(b).digest("hex"),[width,height]=dims(b);assert.equal(hash,inventory["assets/portraits/"+file]);assert.ok(width>0&&height>0);if(!seen.has(hash))seen.set(hash,[]);seen.get(hash).push(file);rows.push({id:e.i,file,width,height,bytes:b.length,sha256:hash})}
const tiers=[[320,400],[512,640],[640,800]].map(([w,h])=>{const below=rows.filter(r=>r.width<w||r.height<h);return {minimum:w+"x"+h,below:below.length,identities:new Set(below.map(r=>r.id)).size,files:below.map(r=>r.file)}});
const dimensions={};for(const r of rows)dimensions[r.width+"x"+r.height]=(dimensions[r.width+"x"+r.height]||0)+1;
const report={identities:catalog.length,frames:rows.length,dimensions,tiers,exactDuplicateGroups:[...seen.values()].filter(g=>g.length>1),rows};
fs.writeFileSync(out,JSON.stringify(report,null,2)+"\n");console.log("PORTRAIT_RESOLUTION_CENSUS",JSON.stringify({...report,rows:undefined,tiers:tiers.map(({files,...v})=>v),exactDuplicateGroups:report.exactDuplicateGroups.length}));
assert.equal(rows.length,1526);assert.ok(report.exactDuplicateGroups.length===0,"duplicate bytes");
