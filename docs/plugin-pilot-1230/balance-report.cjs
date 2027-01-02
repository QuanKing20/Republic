"use strict";
const fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
const {configs,plans}=require("./balance.cjs");
const out=path.resolve(process.argv[2]||"../Federalis-Returns-QA"),dir=path.join(out,"balance");
const partial=process.argv.includes("--partial");
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"));
const rows=[],attempts=[];
for(const cfg of configs()){
 const file=[cfg.st,cfg.sd,cfg.plan].join("-")+".json";
 if(partial&&!fs.existsSync(path.join(dir,file)))continue;
 const r=read(file),o=r.opening;
 assert.deepEqual(r.cfg,cfg);
 assert.equal(o.state,cfg.st);assert.equal(o.party,cfg.pt);
 assert.equal(r.snapshots.length,40);assert.equal(r.snapshots.at(-1).q,160);
 assert.equal((o.lean*(cfg.pt==="D"?1:-1)>0),cfg.group==="favored");
 assert.equal(o.cit,cfg.start==="citizen"?1:2);
 const key={state:cfg.st,seed:cfg.sd,strategy:cfg.plan,party:cfg.pt,group:cfg.group,start:cfg.start,
   ideology:cfg.ix,stateLeanD:o.lean,districtLeanD:+o.dl.toFixed(3)};
 const held=k=>+r.office.some(x=>x.off===k);
 const senate=r.office.find(x=>x.off===5),gov=r.office.find(x=>x.off===1);
 const bids=r.campaigns.filter(x=>x.k==="uss"&&(!senate||x.q<senate.q));
 const outcomes=bids.map(c=>{
   const en=r.returns.find(e=>e.yr===c.yr),general=en?.[cfg.pt]===cfg.nm;
   const margin=general?en.v[cfg.pt]-Math.max(en.v[cfg.pt==="D"?"R":"D"],en.v.I||0):null;
   const outcome=general?(en.w===cfg.nm?"won":"lost"):c.nom&&c.nom!==cfg.nm?"primary":c.yr>2066?"pending":"other";
   return {...key,year:c.yr,quarter:c.q,outcome,margin:margin===null?"":+margin.toFixed(3)};
 });
 attempts.push(...outcomes);
 const generals=outcomes.filter(x=>x.margin!=="");
 const losing=generals.filter(x=>x.outcome==="lost");
 const first=generals[0];
 const won=generals.some(x=>x.outcome==="won");
 const senateEntry=senate?"served":first?"general loss":outcomes.some(x=>x.outcome==="primary")?"primary exit":bids.length?"unresolved":"no bid";
 rows.push({...key,quarters:160,office:+r.office.some(x=>x.off>=0),stateSenate:held(3),usHouse:held(4),
  governor:held(1),governorToSenate:+!!(senate&&gov&&gov.q<senate.q),bids:bids.length,
  nominationLosses:outcomes.filter(x=>x.outcome==="primary").length,senateGeneral:generals.length,
  firstSenateMargin:first?.margin??"",firstWon:+(first?.outcome==="won"),closestLoss:losing.length?Math.max(...losing.map(x=>x.margin)):"",
  senate:held(5),senateQ:senate?.q??"",senateEntry,entryRecordMismatch:+(won!==!!senate),
  presidentialBids:r.campaigns.filter(x=>x.k==="pres").length,president:held(2),presidentQuarters:r.presQ});
}
const count=(rs,fn)=>rs.filter(fn).length;
const median=a=>{a.sort((x,y)=>x-y);return a.length?Number(((a[(a.length-1)>>1]+a[a.length>>1])/2).toFixed(2)):null};
function metrics(rs){
 const n=k=>count(rs,x=>x[k]);
 return {n:rs.length,office:n("office"),governor:n("governor"),governorToSenate:n("governorToSenate"),senateBids:n("bids"),senateGeneral:n("senateGeneral"),
   firstWon:n("firstWon"),senate:n("senate"),presidentialBids:n("presidentialBids"),president:n("president"),
   firstMargin:median(rs.filter(x=>x.firstSenateMargin!=="").map(x=>x.firstSenateMargin)),
   nearMiss:count(rs,x=>!x.senate&&x.closestLoss!==""&&x.closestLoss>=-5),recordMismatches:n("entryRecordMismatch")};
}
const sets=new Map();
for(const r of rows){
 const k=r.state+r.seed;if(!sets.has(k))sets.set(k,{});
 const group=sets.get(k);assert.ok(!group[r.strategy]);group[r.strategy]=r;
}
const pairs=[...sets.values()].filter(g=>plans.every(p=>g[p]));
for(const g of pairs)for(const k of plans)for(const fld of ["party","start","districtLeanD","group"])assert.equal(g.standard[fld],g[k][fld]);
if(!partial){
 assert.equal(rows.length,3000);assert.equal(pairs.length,500);
 assert.equal(new Set(rows.map(x=>x.state)).size,50);
 for(const state of new Set(rows.map(x=>x.state))){
  const local=rows.filter(x=>x.state===state);
  assert.equal(local.length,60);assert.equal(new Set(local.map(x=>x.seed)).size,10);
  assert.equal(count(local,x=>x.group==="favored"),30);
 }
}
const compare=rs=>Object.fromEntries(plans.map(k=>[k,{...metrics(rs.map(s=>s[k])),
 senateGain:count(rs,g=>g[k].senate&&!g.standard.senate),senateLoss:count(rs,g=>!g[k].senate&&g.standard.senate),
 presidentGain:count(rs,g=>g[k].president&&!g.standard.president),presidentLoss:count(rs,g=>!g[k].president&&g.standard.president)}]));
const summary={partial,receipt:read("receipt.json"),completeSets:pairs.length,quarters:rows.length*160,total:metrics(rows),
 all:compare(pairs),underdog:compare(pairs.filter(g=>g.standard.group==="underdog")),
 favored:compare(pairs.filter(g=>g.standard.group==="favored")),
 strongOpposition:compare(pairs.filter(g=>g.standard.group==="underdog"&&Math.abs(g.standard.stateLeanD)>=15)),
 unclassifiedAttempts:count(attempts,x=>x.outcome==="other")};
console.log(JSON.stringify({total:summary.total,sets:pairs.length,unclassified:summary.unclassifiedAttempts}));
if(!partial){
 const csv=(name,arr)=>{const fields=Object.keys(arr[0]);fs.writeFileSync(path.join(out,name+".csv"),[fields.join(","),...arr.map(r=>fields.map(k=>r[k]).join(","))].join("\n")+"\n")};
 csv("careers",rows);csv("senate-attempts",attempts);
 csv("states",[...new Set(rows.map(r=>r.state))].sort().flatMap(state=>plans.map(strategy=>({state,strategy,...metrics(rows.filter(r=>r.state===state&&r.strategy===strategy))}))));
 fs.writeFileSync(path.join(out,"summary.json"),JSON.stringify(summary,null,2));
}
module.exports={rows,summary,plans};
