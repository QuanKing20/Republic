"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const source=fs.readFileSync(path.join(__dirname,"../desktop-preview/src/util.js"),"utf8");
function fingerprint(fn){
 const c=vm.createContext({});vm.runInContext(source,c);
 const h=crypto.createHash("sha256"),b=Buffer.alloc(8);let n=0;
 const bases=[0,-0,1,-1,2,-2,Number.MIN_VALUE,2.2250738585072014e-308,Number.MAX_VALUE,Infinity,NaN,.01,.1,.5,.99,1.0000000000000002,1.4142135623730951,1.5,10,100];
 const exps=[0,-0,1,-1,2,-2,3,-3,.1,.2,.25,.35,.5,.6,.9,1.25,1.5,-.12,-.25,1023,1024,-1022,-1023,1e20,Infinity,NaN];
 function entry(x,y){
   c.x=x;c.y=y;
   try{const out=vm.runInContext(fn+"(x,y)",c);b.writeDoubleBE(out);h.update("v").update(b)}
   catch(e){h.update("e"+e.name+":"+e.message+"\n")}
   n++;
 }
 for(const x of bases)for(const y of exps)entry(x,y);
 let seed=155;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<3000;i++)entry((rnd()+.01)*100,(rnd()-.5)*20);
 return {n,digest:h.digest("hex")};
}
test("deterministic power raw and scalar preserve exact #855 IEEE-754 results and error messages",()=>{
 assert.deepEqual(fingerprint("RULE_RAW_POWER"),{n:3520,digest:"3d3da0489e504e652b1942704639b174ce41e44661f05b34088d2a440412e597"});
 assert.deepEqual(fingerprint("TN_SCALAR_POWER"),{n:3520,digest:"3d3da0489e504e652b1942704639b174ce41e44661f05b34088d2a440412e597"});
});
