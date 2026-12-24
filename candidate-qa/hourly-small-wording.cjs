"use strict";
// Two small wording faults: "1 years in the U.S. House" and a debate "won by 0.0 points".
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Wording QA",start:"office",age:40,se:"safe"});MN.on=0;G.intro=0;G.sx||sxInit&&sxInit()`);
// 2. a debate that ends level is a draw, not a win by 0.0 points; a real margin keeps the old wording
const d=JSON.parse(g(`JSON.stringify([debateNote(.02,{nm:"A"},{nm:"B"},true,true,"jobs",2),debateNote(1.1,{nm:"A"},{nm:"B"},true,true,"jobs",1),debateNote(.5,{nm:"A"},{nm:"B"},false,true,"jobs",1)])`));
assert.equal(d[0].t,"Debate night");assert.match(d[0].body,/^A and B finished within a tenth of a point of spin of each other on jobs\. Commentators called it a draw\.$/);
assert.equal(d[1].t,"You won the debate");assert.match(d[1].body,/^A took the debate by 1\.1 points of spin: your preparation \(1 session\) and command of jobs showed\. Commentators called it narrow\.$/);
assert.equal(d[2].t,"You lost the debate");
// 1. the election-night news for a death or retirement pluralises the member's years, read from the source the game ships
const src=require("node:fs").readFileSync((process.argv[2]||"desktop-preview")+"/src/campaign.js","utf8");
assert(!/\$\{m\.yrs\} years in the/.test(src),"campaign.js still says \"N years\" without a plural check");
assert(!/after \$\{m\.yrs\} years`/.test(src));
console.log("Small wording checks passed");
