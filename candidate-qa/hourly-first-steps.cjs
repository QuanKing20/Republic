"use strict";
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const mk=(st,start)=>{const g=runtime(process.argv[2]||"desktop-preview");g(`render=()=>{};startFresh();newGame({st:${JSON.stringify(st)},pt:"D",sd:45231,nm:"First QA",start:${JSON.stringify(start)},age:28});MN.on=0;G.intro=0`);return g};
// AL citizen: the seat is not up in 2028, so local work is the highlighted first step.
let g=mk("AL","citizen");
const html=g("citizenBriefH()");
const first=html.match(/class="office-career-action"[^>]*>([^<]*)</);
assert(first,"a primary action exists");
assert.equal(first[1],"Build local relationships");
assert.match(html,/Your seat is next up in 2030/);
assert.match(html,/>Plan for the 2030 election</);
// OH citizen: the seat is up, the primary action still leads to the ballot.
g=mk("OH","citizen");
const oh=g("citizenBriefH()").match(/class="office-career-action"[^>]*>([^<]*)</);
assert.notEqual(oh[1],"Build local relationships");
assert.match(g("citizenBriefH()"),/Build local relationships/);
// Advance message agrees with the bar: no 'inbox is clear' while decisions wait.
// The trajectory depends on everything merged around it, so look for a quarter with story decisions and an empty inbox across several careers.
let seen=null,gap=[];
for(const sd of [45231,1,2,3,4,5,6,7]){
 g=runtime(process.argv[2]||"desktop-preview");g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:${sd},nm:"First QA",start:"office",age:28});MN.on=0;G.intro=0`);
 seen=JSON.parse(g(`(()=>{const o=[];for(let q=0;q<24;q++){G.cap=3;if(G.mm)G.mm=[];msg="";try{nq(1)}catch(e){o.push(["error",e.message]);break}
  const c=G.inbox.filter(officeInboxItem).length,w=officeWork().total;o.push([c,w,msg])}return JSON.stringify(o)})()`));
 assert(!seen.some(x=>x[0]==="error"),JSON.stringify(seen.find(x=>x[0]==="error")));
 gap=seen.filter(x=>x[0]===0&&x[1]>0);if(gap.length)break;
}
assert(gap.length>=1,"reached a quarter with story decisions and an empty inbox");
for(const [c,w,m] of seen){
 if(c===0&&w>0)assert.match(m,new RegExp("\\b"+w+" decisions? (?:is|are) waiting on your desk"),m);
 if(w>c&&c>0)assert.match(m,new RegExp("\\b"+w+" decisions are waiting in all"),m);
 if(c===0&&w===0&&m)assert.match(m,/Your inbox is clear/);
 if(w>c&&c>0)assert.match(m,/decisions are waiting in all/);
 assert(!(w>0&&/Your inbox is clear/.test(m)),m);
}
console.log("First-step ordering and advance message checks passed");
