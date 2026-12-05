"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
test("BL-042: cross-chamber promotion updates the source roster immediately (controlled vacancy)",()=>{
 const g=newGame("OH","D",1);
 const result=JSON.parse(g.run(`JSON.stringify((()=>{render=function(){};const from="SH",to="SS",old=members(to).find(m=>!m.P),id=G.cm[from].flatMap(c=>c.mem).find(id=>id!==0&&members(from).some(m=>m.id===id)),promoted=members(from).find(m=>m.id===id);if(!old||!promoted)throw Error("fixture unavailable");const i=members(to).indexOf(old),seat={st:old.st,dist:old.dist,cls:old.cls,dl:old.dl};retire(old,"retired","Controlled vacancy");seatIn(members(to),i,{w:promoted,from:{ch:from}},seat,to);organize(to);const ids=new Set(members(from).map(m=>m.id));return {left:!ids.has(id),arrived:members(to).some(m=>m.id===id),resolved:who(id)===members(to)[i],stale:G.cm[from].flatMap(c=>c.mem).filter(x=>!ids.has(x)),chairs:G.cm[from].every(c=>ids.has(c.chair)&&c.mem.includes(c.chair)),leader:ids.has(G.ld[from].lead)&&ids.has(G.ld[from].min)};})())`));
 assert.deepEqual(result,{left:true,arrived:true,resolved:true,stale:[],chairs:true,leader:true});
});
