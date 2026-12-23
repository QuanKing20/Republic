"use strict";
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Profile QA",start:"office",age:35});MN.on=0;G.intro=0`);
// The press profile ending says what the player did, or that they stayed out of it.
const prof=oid=>JSON.parse(g(`(()=>{const X=G.sx,j=X.jr[0];if(!j)return JSON.stringify({err:"no journalist"});G.cap=3;
 const s=sxMake("int",G.home,{j:{k:"j",id:j.id}},{j:j.id,top:null},"A journalist is writing about your record and wants to hear from you.");s.t=STY.int.title(s);sxAsk(s,0);
 ${oid?`const r=sxDo(s.id,${JSON.stringify(oid)},s.stg,s.askDue,s.askId);`:""}s.t0=G.n.q-4;STY.int.step(s);
 const h=X.hist.find(x=>x.id===s.id);return JSON.stringify({open:s.open,out:h&&h.out,acts:s.act.length})})()`));
const idle=prof(null);
assert(!idle.err,idle.err);
assert.equal(idle.open,0);
assert.equal(idle.out,"The profile ran without your input; the reporter worked from the public record.");
const off=prof("off");
assert.equal(off.acts,1,"the decline was recorded as an action");
assert.match(off.out,/^The profile ran\. .+ wrote that you “declined to comment\.”$/,off.out);
const open=prof("open");assert.match(open.out,/^The profile was fair/,open.out);
console.log("Press profile ending checks passed:",off.out);
