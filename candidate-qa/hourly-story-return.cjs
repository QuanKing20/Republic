"use strict";
// A story decision that was put off must say so when it comes back, and say what has been recorded since.
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Return QA",start:"office",age:40,se:"safe"});MN.on=0;G.intro=0;G.sx||sxInit&&sxInit();for(let i=0;i<4;i++){G.cap=3;tick(1)}`);
const mk=()=>g(`(()=>{const b=G.sx.biz.find(x=>x.st==G.home)||sxNewBiz(G.home,1);const s=sxMake("clo",G.home,{b:{k:"b",id:b.id},g:{k:"p",id:G.gov.id},u:{k:"g",id:"lab"}},{i:0,jobs:1000,drv:"tax",inc:0,meet:0,pr:0,pa:0},"test",{});s.due=0;G.sx.mk=s.id;return s.id})()`);
const bodies=sid=>JSON.parse(g(`JSON.stringify(G.inbox.filter(i=>i.k=="sx"&&i.sid==${sid}).map(i=>i.body))`));
// 1. the player chooses the wait option
let sid=mk();g(`sxAsk(G.sx.st.find(x=>x.id==${sid}))`);
let b=bodies(sid);assert.equal(b.length,1);assert(!/put this off/.test(b[0]),"first offer must not claim it was put off");
g(`(()=>{const s=G.sx.st.find(x=>x.id==${sid});sxDo(s.id,"ign",s.stg,s.due,s.askId)})()`);
g(`G.cap=3;tick(1)`);
g(`(()=>{const s=G.sx.st.find(x=>x.id==${sid});sxLog(s,"The company filed notice of a hearing.");s.pend=0;G.cap=3;sxAsk(s)})()`);
b=bodies(sid);assert.equal(b.length,2,"the decision must come back");
assert.match(b[1],/^You put this off on Q\d \d{4}\. Since then: The company filed notice of a hearing\. /,b[1]);
// 2. the deadline passes unanswered, nothing new recorded
sid=mk();g(`sxAsk(G.sx.st.find(x=>x.id==${sid}))`);
g(`(()=>{const s=G.sx.st.find(x=>x.id==${sid});const it=G.inbox.find(i=>i.id===s.askId);sxExpire(it)})()`);
g(`G.cap=3;tick(1)`);g(`(()=>{const s=G.sx.st.find(x=>x.id==${sid});sxAsk(s)})()`);
b=bodies(sid);assert.equal(b.length,2);
assert.match(b[1],/^You put this off on Q\d \d{4}\. Nothing new has been recorded since\. /,b[1]);
// 3. a decision you acted on is not described as put off
sid=mk();g(`sxAsk(G.sx.st.find(x=>x.id==${sid}))`);
g(`(()=>{const s=G.sx.st.find(x=>x.id==${sid});s.pend=0;sxAsk(s)})()`);
b=bodies(sid);assert(!b.some(x=>/put this off/.test(x)),"a re-ask without a put-off must not say so");
console.log("Story return checks passed");
