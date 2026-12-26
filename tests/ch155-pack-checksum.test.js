"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../desktop-preview/src/pack.js"),"utf8");
const c=vm.createContext({TextEncoder}); vm.runInContext(source,c);
const reference=b=>{let h=0x811c9dc5;for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,0x01000193)>>>0}return h>>>0};
test("FNV-1a matches the unsigned legacy checksum for boundary sizes and high bits",()=>{
  for(const len of [0,1,2,3,15,16,63,64,255,256,4096,65535,65536,500000]){
    const b=Uint8Array.from({length:len},(_,i)=>(i*113+(i>>>5)*17+255)&255);
    c.bytes=b; assert.equal(vm.runInContext("pkSum(bytes)",c),reference(b),"length "+len);
  }
  c.bytes=Uint8Array.from(Buffer.from("hello"));assert.equal(vm.runInContext("pkSum(bytes)",c),0x4f9f2cab);
});
test("packed payload checksum stays compatible and corruption is rejected",()=>{
  for(const txt of ["Republic 🎉 judicial simulation ".repeat(500),JSON.stringify({arr:Array.from({length:5000},(_,i)=>({id:i,p:i%2?"D":"R",name:"Member "+i}))})]){
    c.txt=txt;const p=vm.runInContext("packText(txt)",c);assert.ok(p.startsWith("RPP1:"));c.p=p;
    assert.equal(vm.runInContext("unpackText(p)",c),txt);
    const raw=Uint8Array.from(vm.runInContext("pkUtf8(txt)",c));const bytes=Uint8Array.from(vm.runInContext("pkUn15(p.slice(5))",c));
    assert.equal(new DataView(bytes.buffer).getUint32(4,true),reference(raw));
    bytes[4]^=1;c.bytes=bytes;assert.equal(vm.runInContext("pkUnLz(bytes,p.length-5)",c),null);
  }
});
