"use strict";
// Run grassroots.cjs --union, then --union --direct AZ CT NJ.
// Set GRASS_OUT to the same evidence directory for both runs and this report.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const dir=process.env.GRASS_OUT||path.resolve(__dirname,"../../../Federalis-Union-QA/careers");
const read=key=>JSON.parse(fs.readFileSync(path.join(dir,key+".json"),"utf8"));
function check(batch,expected) {
  assert.equal(batch.horizons,180);
  assert.deepEqual(batch.errors,[]);
  assert.equal(batch.runs.length,expected);
  assert.equal(new Set(batch.runs.map(r=>r.cfg.st)).size,expected);
  return batch.runs.map(r=>{
    const wins=r.elections.filter(e=>e.office==="pres"&&e.won);
    const first=r.office.find(e=>e.off===2);
    assert.equal(r.office[0].off,-1);
    assert.equal(r.snapshots.length,45);
    assert.ok(r.snapshots.every((snap,i)=>snap.q===(i+1)*4&&snap.cash>=0));
    assert.ok(wins.length<=2);
    assert.equal(wins[0]?.q,first?.q);
    assert.equal(Boolean(first),r.presQ>0);
    return {state:r.cfg.st,seed:r.cfg.sd,party:r.cfg.pt,start:r.cfg.start,route:r.cfg.route||"ascender",
      quarters:batch.horizons,decisions:r.decisions,firstOffice:r.office.find(e=>e.off>=0)?.q||"",
      races:r.elections.filter(e=>e.office==="pres").length,wins:wins.length,
      firstWin:wins[0]?.yr||"",presidentQuarters:r.presQ,
      offices:r.office.slice(0,first?r.office.indexOf(first)+1:undefined).map(e=>e.name).join(" > ")};
  });
}
const initial=check(read("union"),50),direct=check(read("direct"),3);
assert.deepEqual(direct.map(r=>r.state),initial.filter(r=>!r.wins).map(r=>r.state));
const all=initial.concat(direct);
const summary=rows=>({careers:rows.length,states:new Set(rows.map(r=>r.state)).size,
  statesWon:new Set(rows.filter(r=>r.wins).map(r=>r.state)).size,...Object.fromEntries(
    ["quarters","races","wins","presidentQuarters","decisions"].map(k=>[k,rows.reduce((s,r)=>s+r[k],0)]))});
const totals={initial:summary(initial),direct:summary(direct),combined:summary(all)};
console.log(totals);
fs.writeFileSync(path.join(dir,"summary.json"),JSON.stringify(totals,null,2));
fs.writeFileSync(path.join(dir,"results.csv"),[Object.keys(all[0]).join(","),...all.map(r=>Object.values(r).map(x=>JSON.stringify(x)).join(","))].join("\n")+"\n");
fs.writeFileSync(path.join(dir,"data.js"),"const careers="+JSON.stringify(all)+";\n");
