"use strict";
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"NV",pt:"R",sd:41,nm:"Race QA",start:"office",age:35,se:"up"});MN.on=0;G.intro=0`);
// Pure wording: campaign levers are separated from circumstances, with the net and the weakest lever after a loss.
const P=[["Partisan lean",-4.3],["Incumbency",2.5],["Economic mood",1.7],["Advertising",1.2],["Ground game",-1.4],["Name recognition",-.3],["National tide",-.9]];
const lost=g(`whyRace(${JSON.stringify(P)},1,false)`);
assert.equal(lost,"Circumstances: Partisan lean −4.3, Incumbency +2.5, Economic mood +1.7. Your campaign: Advertising +1.2, Ground game −1.4, Name recognition −0.3, −0.5 in all (points, from your side). Your weakest lever was ground game.");
const won=g(`whyRace(${JSON.stringify(P)},1,true)`);assert(!/weakest/.test(won));
// Republican perspective flips the sign.
assert.match(g(`whyRace([["Advertising",2],["Partisan lean",3]],-1,false)`),/Circumstances: Partisan lean −3\.0\. Your campaign: Advertising −2\.0, −2\.0 in all.*weakest lever was advertising/);
// No campaign lever in play: the original wording is kept.
assert.equal(g(`whyRace([["Partisan lean",-4.3]],1,false)`),g(`why([["Partisan lean",-4.3]],1)`));
assert.equal(g(`whyRace([],1,false)`),g(`why([],1)`));
// The real election result carries the new text and consumes no extra rnd().
for(let q=0;q<8&&!g("!!(G.en&&!G.en.none&&G.en.mine)");q++)g("G.cap=3;if(G.mm)G.mm=[];tick(1)");
const sum=JSON.parse(g("JSON.stringify(G.en.sum)")).map(x=>x[1]).join(" ");
assert.match(sum,/Circumstances: .*Your campaign: .*\(points, from your side\)\./);
console.log("Race explanation checks passed");
