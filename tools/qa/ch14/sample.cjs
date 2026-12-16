"use strict";
// Same seven skepticism scores as the observed CH12 roster. Synthetic event IDs only.
const {choice}=require("./rules.cjs"),assert=require("node:assert/strict");
const roster=require("../../../docs/ch12/results.json").oh.decisions[22].roster.map(([id,skep])=>({id,skep}));
const agencies=["hlt","inf","wel","hou","com","jus"].map(id=>({id}));
const impl=choice("portable",41317),tally={},borrow={},n=20000;
function increment(map,id){map[id]=(map[id]||0)+1}
for(let i=0;i<n;i++){
 increment(tally,impl.press(roster,i).id);
 const donors=impl.shift(agencies,i,"S",i,"edu");
 assert.equal(new Set(donors).size,2);
 donors.forEach(x=>increment(borrow,x.id));
}
const total=roster.reduce((s,x)=>s+Math.round(x.skep*100),0);
console.log(JSON.stringify({n,tally,borrow,expected:roster.map(x=>[x.id,n*Math.round(x.skep*100)/total])},null,1));
