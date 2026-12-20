"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const source=name=>fs.readFileSync(path.join(__dirname,"..","src",name),"utf8");
// Real executive disaster dispatch and seeded RNG; controlled revenue and inbox sink.
const boot=new Function("seed","off","home",source("util.js")+"\n"+
 "const CATS={edu:'Education'};const rev=s=>s.revenue;const post=(k,o)=>G.inbox.push({k,...o});\n"+
 source("exec.js")+String.raw`
 R=seed;
 G={off,home,n:{q:8},S:{AL:{sh:0,res:1000,revenue:5000},OH:{sh:0,res:2000,revenue:6000}},
    ex:{dis:[],aid:{y:0,n:0}},inbox:[]};
 return {
  hit(id,a){G.S[id].sh+=a;exDisaster(id,"Flood",a)},
  oracle(id,a){G.S[id].sh+=a;npcDisaster({st:id,a})},
  state(id){return G.S[id]}, rng(){return R}, inbox(){return G.inbox}, history(){return G.ex.dis},
  snap(){return JSON.stringify({G,R})},
  load(s){const v=JSON.parse(s);G=v.G;R=v.R},
  quarter(){G.n.q++}
 };
`);
function npcCase(seed,off,home,id,a){
 const actual=boot(seed,off,home),expected=boot(seed,off,home);
 actual.hit(id,a);expected.oracle(id,a);
 assert.equal(JSON.stringify(actual.state(id)),JSON.stringify(expected.state(id)));
 assert.equal(actual.rng(),expected.rng());
 assert.equal(actual.inbox().length,0);
 assert.equal(actual.history().length,1);
 assert.equal(actual.history()[0].st,id);
}
test("home-state legislators still receive NPC disaster relief",()=>{
 for(const off of [0,3,4,5])for(const seed of [1,17,177,601])npcCase(seed,off,"AL","AL",3);
 const s=boot(1,3,"AL");s.hit("AL",3);
 assert.ok(Math.abs(s.state("AL").sh-1.05)<1e-9);assert.equal(s.state("AL").res,850);
});
test("a president's below-threshold home disaster still receives ordinary relief",()=>{
 for(const seed of [1,17,177,601])npcCase(seed,2,"AL","AL",2.59);
});
test("a president's below-threshold remote disaster still receives ordinary relief",()=>{
 for(const seed of [1,17,177,601])npcCase(seed,2,"AL","OH",2.59);
});
test("governor's home disaster remains an exclusive player decision",()=>{
 const s=boot(1,1,"AL");s.hit("AL",3);
 assert.equal(s.inbox().length,1);assert.equal(s.inbox()[0].sub,"dis");
 assert.equal(s.state("AL").sh,3);assert.equal(s.state("AL").res,1000);assert.equal(s.rng(),1);
});
test("president's qualifying disaster remains an exclusive player decision",()=>{
 for(const id of ["AL","OH"]){const s=boot(1,2,"AL"),reserve=s.state(id).res;s.hit(id,2.6);
 assert.equal(s.inbox().length,1);assert.equal(s.inbox()[0].sub,"fda");
 assert.equal(s.state(id).sh,2.6);assert.equal(s.state(id).res,reserve);assert.equal(s.rng(),1);}
});
test("existing NPC relief outside a governor's jurisdiction and private citizen cases unchanged",()=>{
 for(const seed of [1,17,177,601]){
 npcCase(seed,1,"AL","OH",3);npcCase(seed,-1,"AL","AL",3);npcCase(seed,3,"AL","OH",3);}
});
test("newly covered NPC events can still randomly receive no relief",()=>{
 let none=0;
 for(let seed=1;seed<=100;seed++){const s=boot(seed,3,"AL"),o=boot(seed,3,"AL");o.oracle("AL",3);
 if(o.state("AL").sh===3){none++;s.hit("AL",3);assert.equal(s.state("AL").res,1000);assert.equal(s.state("AL").sh,3);assert.equal(s.rng(),o.rng());}}
 assert.ok(none>0);
});
test("seeded next-quarter replay preserves disaster history, finances and RNG across JSON reload",()=>{
 for(const seed of [1,17,177,601])for(const off of [3,2]){
 const a=boot(seed,off,"AL");a.hit("AL",2.5);const saved=a.snap(),b=boot(seed,off,"AL");b.load(saved);
 assert.equal(b.snap(),saved);
 for(let q=0;q<24;q++){a.quarter();b.quarter();const id=q%2?"OH":"AL";a.hit(id,2.5);b.hit(id,2.5);assert.equal(a.snap(),b.snap());}
 assert.equal(a.history().length,20);
 }
});
