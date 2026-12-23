"use strict";
const {runtime}=require("./long-career-continuity.cjs"),assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Preflight QA",age:36,start:"office"});MN.on=0;G.intro=0;ST.nt="urgent";G.off=0;G.inbox=[];
 const mail=(t,opts={})=>post("con",{t,pri:5,dl:1,...opts});let writes=0,draws=0;
 render=()=>draws++;sv=()=>writes++;tick=()=>{G.n.q++;for(const i of G.inbox)if(i.st==="open"&&i.due<=G.n.q)i.st="expired"};
 function resetQA(){G.n.q=0;G.inbox=[];writes=draws=0;msg="";}`);
let passed=0,failed=0;const check=(n,f)=>{try{f();console.log("PASS "+n);passed++}catch(e){console.log("FAIL "+n+" — "+e.message);failed++}};
check("advance year preserves urgent decision already on last playable quarter",()=>{
 g("resetQA();mail('Urgent');");const s=g("saveText()"),r=g("R");g("nq(4)");assert.equal(g("G.n.q"),0);assert.equal(g("G.inbox[0].st"),"open");assert.equal(g("writes"),0);assert.equal(g("draws"),1);assert.match(g("msg"),/Urgent.*decide before advancing.*0 of 4/);assert.equal(g("saveText()"),s);assert.equal(g("R"),r);
});
check("advance a quarter still deliberately passes the deadline",()=>{
 g("resetQA();mail('Urgent');nq(1)");assert.equal(g("G.n.q"),1);assert.equal(g("G.inbox[0].st"),"expired");assert.equal(g("writes"),1);
});
check("not-yet-due decision retains the mid-year pause",()=>{
 g("resetQA();mail('Later',{dl:2});nq(4)");assert.equal(g("G.n.q"),1);assert.equal(g("G.inbox[0].st"),"open");assert.match(g("msg"),/1 of 4/);assert.equal(g("writes"),1);
});
check("routine or irrelevant deadlines do not block year advance",()=>{
 g("resetQA();mail('Routine',{pri:1});mail('Other chamber',{ch:'USS'});mail('Other office',{off:2});nq(4)");assert.equal(g("G.n.q"),4);assert.equal(g("writes"),1);
});
check("resolving the warning allows the year advance",()=>{
 g("resetQA();mail('Urgent');G.inbox[0].st='done';nq(4)");assert.equal(g("G.n.q"),4);assert.equal(g("writes"),1);
});
console.log(passed+"/"+(passed+failed));if(failed)process.exitCode=1;
