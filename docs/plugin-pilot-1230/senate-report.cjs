"use strict";
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
const dir=path.resolve(process.argv[2]||"../Federalis-Senate-QA");
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f)));
const stats=[],races=[];
for(const f of fs.readdirSync(path.join(dir,"runs")).sort()){
 const r=read("runs/"+f),{cfg:c,opening:o}=r;
 assert.equal(o.state,c.st); assert.equal(o.party,c.pt);
 assert.equal((c.pt==="D"?1:-1)*o.lean>0,c.group==="favored");
 assert.equal(r.snapshots.at(-1).q,120);
 const meta={state:c.st,group:c.group,seed:c.sd,start:c.start,party:c.pt,route:c.route,
   leanD:o.lean,homeLeanD:o.dl};
 const held=off=>r.office.some(l=>l.off===off);
 const first=r.office.find(l=>l.off===5);
 // Only count attempts to enter the Senate, never incumbent defenses or returns to office.
 const entered=r.campaigns.filter(l=>l.k==="uss"&&(!first||l.q<first.q));
 const results=[];
 for(const e of entered){
   const night=r.returns.find(x=>x.yr===e.yr);
   const general=night?.[c.pt]===c.nm;
   const margin=general?night.v[c.pt]-Math.max(night.v[c.pt==="D"?"R":"D"],night.v.I||0):null;
   const outcome=general?(night.w===c.nm?"win":"loss"):e.nom&&e.nom!==c.nm?"primary":e.yr>2056?"pending":"unresolved";
   if(general)assert.equal(margin>0,outcome==="win",f);
   const row={...meta,year:e.yr,quarter:e.q,outcome,margin:margin===null?"":+margin.toFixed(3)};
   results.push(row);races.push(row);
 }
 const finals=results.filter(x=>x.margin!=="");
 const lost=finals.filter(x=>x.outcome==="loss");
 assert.equal(finals.some(x=>x.outcome==="win"),!!first,f);
 const route=held(3)||held(4);
 stats.push({...meta,anyOffice:+r.office.some(x=>x.off>=0),feederOffice:+route,
   senateAttempts:entered.length,primaryLosses:results.filter(x=>x.outcome==="primary").length,
   generalElections:finals.length,firstMargin:finals[0]?.margin??"",closestLoss:lost.length?Math.max(...lost.map(x=>x.margin)):"",
   senate:+!!first,firstSenateQ:first?.q??"",president:+held(2),
   stage:first?"Senator":finals.length?"General loss":results.some(x=>x.outcome==="primary")?"Primary loss":entered.length?"Pending":route?"No Senate bid":"Earlier office"});
}
const partial=process.argv.includes("--partial");
if(!partial){
 assert.equal(stats.length,300);assert.equal(races.filter(x=>x.outcome==="unresolved").length,0);
 const states=new Set(stats.map(x=>x.state));assert.equal(states.size,50);
 for(const state of states){
   const rows=stats.filter(r=>r.state===state);assert.equal(rows.length,6);
   assert.equal(new Set(rows.map(x=>x.seed)).size,3);
   for(const x of rows)assert.ok(rows.some(y=>y.seed===x.seed&&y.start===x.start&&y.party!==x.party&&y.route===x.route));
 }
}
function summary(rows){
 const count=fn=>rows.filter(fn).length;
 const starts=rows.filter(x=>x.firstMargin!=="").map(x=>x.firstMargin).sort((a,b)=>a-b);
 const n=starts.length;
 return {careers:rows.length,office:count(r=>r.anyOffice),feeder:count(r=>r.feederOffice),entered:count(r=>r.senateAttempts),
 general:n,firstWins:starts.filter(x=>x>0).length,senate:count(r=>r.senate),president:count(r=>r.president),
 medianFirst:n?+((starts[(n-1)>>1]+starts[n>>1])/2).toFixed(2):null,
 nearMiss:count(r=>!r.senate&&r.closestLoss!==""&&r.closestLoss>=-5),
 stages:Object.fromEntries([...new Set(rows.map(r=>r.stage))].map(k=>[k,count(r=>r.stage===k)]))};
}
const report={receipt:read("receipt.json"),partial};
for(const g of ["underdog","favored"]){
 const rows=stats.filter(x=>x.group===g);
 const subset=fn=>summary(rows.filter(fn));
 const states=[...new Set(rows.map(x=>x.state))];
 const wins=n=>states.filter(st=>rows.filter(r=>r.state===st&&r.senate).length===n);
 report[g]={...summary(rows),bySeed:[2,3,4].map(i=>subset(x=>Math.floor(x.seed/10000)===i)),
   byLean:[subset(x=>Math.abs(x.leanD)<5),subset(x=>Math.abs(x.leanD)>=5&&Math.abs(x.leanD)<15),subset(x=>Math.abs(x.leanD)>=15)],
   never:wins(0),always:wins(3),variable:[...wins(1),...wins(2)].sort()};
 console.log(g,summary(rows),report[g].byLean.map(r=>[r.careers,r.general,r.senate,r.medianFirst]));
}
if(!partial){
 for(const [file,rows] of [["careers",stats],["attempts",races]]){
   const fields=Object.keys(rows[0]);
   fs.writeFileSync(path.join(dir,file+".csv"),[fields.join(","),...rows.map(x=>fields.map(k=>x[k]).join(","))].join("\n")+"\n");
 }
 fs.writeFileSync(path.join(dir,"summary.json"),JSON.stringify(report,null,2));
}
module.exports={stats,races,report};
