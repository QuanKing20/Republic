"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {previewLoader}=require("../tools/qa/play/preview-load");
const load=previewLoader();
function game(st){
 const g=load();g.run(`newGame({st:"${st}",pt:"R",sd:21,nm:"Confirmation QA",start:"office",age:45});G.intro=0;MN.on=0;render=function(){};G.off=1;syncSeat();setExec("gov",G.me)`);return g;
}
test("Nebraska cabinet objections describe legislators, not senators",()=>{
 const g=game("NE");const r=JSON.parse(g.run(`JSON.stringify((()=>{
 const m=xcand("S","jus","R");m.ideo=.95;m.cmp=.01;m.int=.01;
 for(const v of members(confirmationCh("S")))if(!v.P){v.p="D";v.ideo=-.95}
 return {ch:confirmationCh("S"),why:cfWhy(m,"S",false)};
 })())`));
 assert.equal(r.ch,"SH");assert.match(r.why,/^Legislators objected/);assert.doesNotMatch(r.why,/Senators/);
});
test("state judicial confirmation prompt names the actual chamber",()=>{
 const g=game("MA");
 const r=JSON.parse(g.run(`JSON.stringify((()=>{ctNom("S",{i:0,q:G.n.q,f:0});return {ch:upN("S"),why:G.inbox.find(x=>x.sub==="nom"&&x.st==="open").why}})())`));
 assert.equal(r.ch,"State Senate");assert.match(r.why,/State Senate’s middle/);
});
