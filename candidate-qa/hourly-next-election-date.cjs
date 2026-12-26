"use strict";
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const root=process.argv[2]||"desktop-preview";
const mk=(st,pt,sd,start,se)=>{const g=runtime(root);g(`render=()=>{};startFresh();newGame({st:${JSON.stringify(st)},pt:${JSON.stringify(pt)},sd:${sd},nm:"Date QA",start:${JSON.stringify(start)},age:34${se?`,se:${JSON.stringify(se)}`:""}});MN.on=0;G.intro=0`);return g};
// Independent oracle: the first year at or after the coming November in which the seat is on the ballot, counting this cycle only while filing is open.
const oracle=`(()=>{const ey=NEXTY();for(let y=ey;y<ey+12;y++){if(seatUpC(G.home,"SH",y,calSeatM("seat",y))&&(y>ey||filingOpen()))return y}return null})()`;
const check=(g,tag)=>{
 const e=JSON.parse(g(`JSON.stringify(calendar().find(x=>x.k==="elect"))`)),want=g(oracle),year=Number((/(\d{4})$/.exec(e.t)||[])[1]);
 assert.equal(year,want,`${tag}: ${e.t} vs oracle ${want}`);
 return e;
};
// Organizers and citizens: the date must not flip with the quarter and must match the oracle at every quarter.
for(const [st,pt,start] of [["WA","R","organizer"],["OH","D","organizer"],["AL","D","citizen"],["TX","R","citizen"],["NV","D","organizer"],["LA","R","citizen"],["MD","D","citizen"]]){
 const g=mk(st,pt,77,start),years=[];
 for(let q=0;q<14;q++){const e=check(g,`${st}/${start} q${q}`);years.push(Number(/(\d{4})$/.exec(e.t)[1]));g("G.cap=3;if(G.mm)G.mm=[];tick(1)")}
 for(let i=1;i<years.length;i++)assert(years[i]>=years[i-1],`${st} date moved backwards: ${years}`);
 // It may advance once when the filing period closes, never back and forth with the quarter.
 for(let i=2;i<years.length;i++)assert(!(years[i-2]<years[i-1]&&years[i-1]>years[i]),`${st} flips: ${years}`);
}
// Defeated members: after a lost race the same oracle applies (two- and four-year chambers).
let lost=0;
for(const [st,pt,sd] of [["OH","D",51],["NV","R",52],["AL","D",53],["WA","R",54],["TX","D",55],["LA","D",56],["MD","R",57],["PA","D",58]]){
 const g=mk(st,pt,sd,"office","up");
 let seen=false;
 for(let q=0;q<16;q++){
  g("G.cap=3;if(G.mm)G.mm=[];if(G.en)G.en.seen=1;tick(1)");
  if(g("G.off")<0&&g("!!G.me")){seen=true;check(g,`${st} after loss q${g("G.n.q")}`)}
 }
 if(seen)lost++;
}
assert(lost>=3,"at least three careers were defeated and checked: "+lost);
console.log("Next-election date checks passed ("+lost+" defeated careers)");
