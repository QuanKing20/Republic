"use strict";
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Label QA",age:36,start:"office"});MN.on=0;G.intro=0;`);
// A promise due soon sorts ahead of the general election; it must never be called the next election.
g(`G.dl.push({id:9001,by:"me",st:"open",due:G.n.q+1,t:"Road repair",q:G.n.q})`);
assert.match(g("calendar()[0].t"),/^Promise due/);
const before=g("saveText()"),seed=g("R");
const el=g("calendar().find(e=>e.k==='elect')");
assert.match(el.t,/election/i);
for(const f of ["chamber-ch59.js","chamber-ch67.js","chamber-ch70.js"]){
 const src=require("node:fs").readFileSync(require("node:path").join(process.argv[2]||"desktop-preview","src",f),"utf8");
 assert(!/\^Next:/.test(src),f+" must not scrape the shared Next: bar text");
 assert(/k === "elect"/.test(src),f+" must read the election from the calendar");
}
// Special-election victory moment: every line is a complete label/sentence pair, and queued legacy string lines render whole.
g(`G.mm=[];moment("t1","Special election","You won the special election",[["The result:","61% chose you over Smith."],["What it means:","You are back in office."]]);
 moment("t2","Special election","Old queued",["61% of a low-turnout electorate chose you over Smith.","You are back in office, ahead of the regular calendar."])`);
const h1=g("momentH()");
assert.match(h1,/<b>The result:<\/b> 61% chose you over Smith\./);
g("mmNext()");
const h2=g("momentH()");
assert.match(h2,/<p>61% of a low-turnout electorate chose you over Smith\.<\/p>/);
assert.match(h2,/<p>You are back in office, ahead of the regular calendar\.<\/p>/);
assert(!/<b>6<\/b> 1/.test(h2),"no character fragments");
assert.equal(g("saveText()").length>0,true);
console.log("Stories election label and special-election moment checks passed");
