"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(process.argv[2]||"desktop-preview","src/world.js"),"utf8");
const game={bills:[],done:[],arch:[]};
const record=new Function("G",source.slice(source.indexOf("function billBy("),source.indexOf("\n}",source.indexOf("function recOf("))+2)+";return recOf")(game);
function reference(m){
 const out=[];
 for(const [q,id,y,t,u] of m.vr.slice().reverse()){
  const b=game.bills.find(x=>x.id==id)||game.done.find(x=>x.id==id)||game.arch.find(x=>x.id==id);
  if(b)out.push({q,id,y,u,t:b.t,sp:b.sp,own:b.sp.id==m.id,law:b.st==="law",st:b.st});
  else if(t)out.push({q,id,y,u,t,sp:null,own:false,law:false,st:"gone"});
 }
 return out;
}
const m={id:1};
for(let i=0;i<900;i++)(i<40?game.bills:i<100?game.done:game.arch).push({id:i,t:"Measure "+i,sp:{id:i%4},st:i%3?"law":"dead"});
game.arch.push({id:"1",t:"Older version",sp:{id:2}});
for(const n of [0,1,15,16,120,159,160,800]){
 m.vr=Array.from({length:n},(_,i)=>[i,i%2?String((i*47)%950):(i*47)%950,i%4,i%3?"Original":"",i%2]);
 assert.deepEqual(record(m),reference(m));
}
game.bills[0].t="Amended";assert.deepEqual(record(m),reference(m));
game.arch=[];assert.deepEqual(record(m),reference(m));
console.log("PASS sizes 0–800, first match, numeric/string IDs, archived titles, amendment, reload");
