"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const root=process.argv[2]||path.resolve(__dirname,"../../../docs/ch45");
const read=k=>JSON.parse(fs.readFileSync(path.join(root,k+".json"),"utf8"));
const [base,bot,pledge,story]=["base","bot","pledge","story"].map(read);
for(const arm of [base,bot,pledge,story]){
 assert.equal(arm.node,"v22.24.0");
 assert.deepEqual(arm.rows.map(x=>[x.st,x.sd,x.n]),[["OH",9001,60],["TX",122,64],["FL",174,64]]);
}
const results=base.rows.map((a,i)=>{
 const b=bot.rows[i],c=pledge.rows[i],d=story.rows[i];
 // The typed event payload changes the save. Compare all observed behavior separately.
 const {sha256:oldHash,...old}=b,{sha256:newHash,...now}=c;
 assert.deepEqual(old,now);assert.deepEqual(c,d);
 const j=a.attempts.findIndex((v,k)=>v.ok!==b.attempts[k]?.ok);
 assert(j>=0);
 const before=a.attempts[j],after=b.attempts[j];
 for(const k of ["q","off","title","cap","r","eligible"])assert.deepEqual(before[k],after[k]);
 assert.equal(before.ok,false);assert.equal(after.ok,true);
 assert(!before.eligible.includes(before.ICH));assert(after.eligible.includes(after.after));
 assert.match(before.reason,/cannot introduce bills/);
 const totals=x=>({filed:x.attempts.filter(t=>t.ok).length,governor:x.changes.some(t=>t.off===1),memories:x.memories.total});
 return {st:a.st,sd:a.sd,firstChangedFiling:before.q,title:before.title,from:before.ICH,to:after.after,
   rngBefore:before.r,base:totals(a),desktop:totals(b),typedSaveChanged:oldHash!==newHash};
});
console.log(JSON.stringify(results,null,2));
