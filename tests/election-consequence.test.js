"use strict";
// Experiment switch ELX (src/office.js): stronger electoral weight for approval, relative to what peers in the office have.
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
const pr=(elx,k,a)=>+newGame("OH","D",3).run(`(()=>{ELX=${elx};G.pub=[];pub("law",${a-50});const v=pollEx("${k}").find(t=>t[0]=="Public record")[1];ELX=0;return v})()`);
test("the default build is unchanged: approval counts (appr-50)/9 and nothing else",()=>{
 assert.equal(pr(0,"pres",23),+((23-50)/9));
 assert.equal(pr(0,"ush",80),+((80-50)/9));
});
test("with the switch on, approval above the office norm helps and below it hurts, more at higher office",()=>{
 const b=pr(0,"pres",23),hi=pr(2,"pres",43)-pr(0,"pres",43),lo=pr(2,"pres",3)-pr(0,"pres",3);
 assert.equal(pr(2,"pres",23),b,"a player at the norm is unchanged");
 assert.ok(hi>5&&lo<-5,"pres +20/-20 around the norm: "+hi+" / "+lo);
 const seat=pr(2,"seat",63)-pr(0,"seat",63),pres=pr(2,"pres",43)-pr(0,"pres",43);
 assert.ok(pres>seat,"presidency "+pres+" outweighs a legislative seat "+seat);
 assert.ok(pr(1,"pres",43)-pr(0,"pres",43)<hi,"moderate is weaker than strong");
});
test("the extra weight is bounded so no record alone decides a race",()=>{
 const x=pr(2,"pres",100)-pr(0,"pres",100),y=pr(2,"pres",0)-pr(0,"pres",0);
 assert.ok(x<=12.1&&y>=-12.1,x+" "+y);
});
