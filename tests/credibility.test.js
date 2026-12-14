"use strict";
// Credibility: colleagues weigh the share of promises you kept in the last 24 quarters (credOf, src/office.js).
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const setup=(record)=>JSON.parse(newGame("OH","D",3).run(`JSON.stringify((()=>{render=function(){};
 G.dl=G.dl||[];${JSON.stringify(record)}.forEach((st,i)=>G.dl.push({id:9000+i,by:"me",st,end:G.n.q,mid:0,t:"x"}));
 const ch=pch(),b=G.bills.find(x=>x.ch==ch&&x.st=="committee"),m=members(ch).find(x=>!x.P&&x.id>0&&x.p!=G.me.p);
 const mine={...b,id:778001,sp:{id:0,p:G.me.p},cos:[],st:"committee",ch,req:0,hist:[],ver:{},cmt:{}};G.bills.push(mine);
 const w=cosWill(m,mine),cr=credOf();return{c:+cr.c.toFixed(2),b:cr.b,k:cr.k,need:+(w.v-0).toFixed(2),ok:w.ok,why:w.why}})())`));
test("credibility is neutral for a new member, falls with broken promises and recovers with kept ones",()=>{
 assert.equal(setup([]).c,.5);
 const bad=setup(["broken","broken","broken","broken"]);assert.ok(bad.c<.2&&bad.b==4,"broken record: "+bad.c);
 const mixed=setup(["broken","broken","kept","kept","kept","kept","kept","kept"]);assert.ok(mixed.c>.6,"a repaired record is trusted again: "+mixed.c);
});
test("a known promise-breaker is turned down for a co-sponsorship that a neutral member would get (negative control)",()=>{
 // find a state of the world where the colleague is only just willing: v between the neutral and the raised bar
 let found=null;
 for(const sd of [1,2,3,4,5,6,7,8]){
  const run=(rec)=>JSON.parse(newGame("OH","D",sd).run(`JSON.stringify((()=>{render=function(){};G.dl=G.dl||[];${JSON.stringify(rec)}.forEach((st,i)=>G.dl.push({id:9000+i,by:"me",st,end:G.n.q,mid:0,t:"x"}));
   const ch=pch(),b=G.bills.find(x=>x.ch==ch&&x.st=="committee");const mine={...b,id:778002,sp:{id:0,p:G.me.p},cos:[],st:"committee",ch,req:0,hist:[],ver:{},cmt:{}};G.bills.push(mine);
   return members(ch).filter(x=>!x.P&&x.id>0).map(m=>{const w=cosWill(m,mine);return{id:m.id,ok:w.ok,why:w.why,v:w.v}})})())`));
  const a=run([]),z=run(["broken","broken","broken","broken"]);
  for(let i=0;i<a.length;i++)if(a[i].ok&&!z[i].ok&&/follow through/.test(z[i].why)){found={sd,i};break}
  if(found)break}
 assert.ok(found,"some colleague agrees for a neutral member and declines a known promise-breaker, saying why");
});
