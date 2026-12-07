"use strict";
// Verify artwork without mutating any asset. Empty catalog is valid only in fallback mode.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),dir=path.join(root,"assets","scenes"),keys=["citizen-office","legislative-office","governor-office","president-office"],optional=["campaign-hq","legislative-chamber","judicial-chamber","news-room","archives","national-atlas","economic-office","power-grid","justice-institution","drafting-room","law-library","house-office","senate-office"];
const catalog=vm.runInNewContext(fs.readFileSync(path.join(dir,"index.js"),"utf8")+"\nSCENE_PAINT;",Object.create(null),{timeout:1000});
const names=Object.keys(catalog),required=process.env.REQUIRE_SCENE_PAINT==="1";
if(!names.length&&!required){console.log("Scene art: empty optional manifest; neutral fallback only.");process.exit(0)}
assert.ok(keys.every(k=>names.includes(k))&&names.every(k=>keys.includes(k)||optional.includes(k)),"Scene manifest must contain all four role assets and only approved optional scene keys");
let bytes=0;
for(const k of names){
 const m=catalog[k];assert.equal(m.file,k+".webp");assert.ok(Number.isSafeInteger(m.width)&&m.width>0&&Number.isSafeInteger(m.height)&&m.height>0);
 const b=fs.readFileSync(path.join(dir,m.file));assert.equal(b.subarray(0,4).toString(),"RIFF");assert.equal(b.subarray(8,12).toString(),"WEBP");assert.equal(b.length,m.bytes);assert.equal(crypto.createHash("sha256").update(b).digest("hex"),m.sha256);
 assert.ok(b.length<=(keys.includes(k)?180:350)*1024,"Individual scene exceeds size budget");bytes+=b.length;
}
assert.ok(bytes<=750*1024+optional.length*350*1024,"Scene art exceeds total budget");console.log("Scene art: verified "+names.length+" original WebP assets, "+bytes+" bytes.");
