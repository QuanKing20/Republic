"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const {STRATEGIES}=require("../tools/qa/play/strategies");
// Reproduce the exact old ReferenceError inside an isolated page-like VM,
// where the Node strategy's loop index is not defined.
test("networker joins a colleague's bill only on its scheduled quarter, without a free page variable",()=>{
 const joined=[];
 const context=vm.createContext({G:{cap:3,n:{q:1},me:{p:"D",al:{mt:1}},bills:[{id:17,sp:{id:3},st:"committee",ch:"SH",cos:[]}]},wrCard(){},pch:()=>"SH",who:()=>({p:"D"}),mtMeet(){},cosJoin:id=>joined.push(id)});
 assert.equal(vm.runInContext("typeof i",context),"undefined");
 const b={cfg:{sd:1},answerInbox(){},answerStories(){},state:()=>({off:0,cap:3,camp:false}),file(){},act(){},call:(name,code)=>{if(name==="relationships")return vm.runInContext(code,context)}};
 const prev=process.env.QA_NO_RELATIONS;delete process.env.QA_NO_RELATIONS;
 try{STRATEGIES.networker.quarter(b,0);STRATEGIES.networker.quarter(b,1);STRATEGIES.networker.quarter(b,4);}
 finally{if(prev!==undefined)process.env.QA_NO_RELATIONS=prev}
 assert.deepEqual(joined,[17,17]);
});
