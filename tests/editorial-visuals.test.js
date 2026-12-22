const test=require("node:test"),assert=require("node:assert/strict"),{load}=require("./harness");
test("editorial charts display actual readings and do not connect gaps",()=>{const g=load();const h=g.run('lineChart([{n:"Growth",c:"#9ebaaa",d:[2,3,null,4,5]}],{title:"Growth",labels:["Q1","Q2","Q3","Q4","Q5"]})');assert.equal((h.match(/<polyline/g)||[]).length,2);assert.match(h,/Change: \+1/);assert.match(h,/Q5/);assert.doesNotMatch(h,/NaN|undefined/);const one=g.run('lineChart([{n:"Growth",c:"#9ebaaa",d:[2]}])');assert.match(one,/class="onept"/);assert.doesNotMatch(one,/<svg/);assert.match(g.run('lineChart([{n:"Growth",c:"#9ebaaa",d:[null]}])'),/chart fills in/);});
function begin(){const g=load();g.run('newGame({st:"OH",pt:"D",sd:8,nm:"Visual Test",ix:-40,start:"office",pri:["edu"],se:"comp"});render=function(){}');return g}
test("every chamber seat is an accessible tile with a unique actual politician",()=>{const g=begin(),h=g.run('hemi("SH")'),ids=[...h.matchAll(/onclick="openPro\((\d+)\)"/g)].map(m=>+m[1]);assert.equal(ids.length,g.run('members("SH").length'));assert.equal(new Set(ids).size,ids.length);assert.equal((h.match(/class="seat-tile"/g)||[]).length,ids.length);assert.doesNotMatch(h,/<circle/);assert.match(h,/aria-label=/);});
test("map retains census paths, neutral values and actual selection",()=>{const g=begin();g.run('MET="u";Object.values(G.S).forEach(s=>s.u=4)');assert.equal(g.run('mapCol("OH")'),"#52616b");assert.match(g.run('nationMapLegend("u")'),/same recorded value/);const h=g.run('usMap({sel:"OH",home:"AL",click:"selSt"})');assert.equal((h.match(/data-id=/g)||[]).length,g.run("Object.keys(MAPD).length"));assert.match(h,/data-id="OH"[^>]*aria-pressed="true"/);assert.match(h,/atlas-outline selected/);});
test("press uses dedicated dark editorial layout and leaves saves unchanged",()=>{const g=begin();const before=g.run("saveText()"),h=g.run("vN()");assert.match(h,/press-edition/);assert.match(h,/press-mast-kicker/);assert.doesNotMatch(h,/background:#d9cfb4|color:#1f1a10/);assert.equal(g.run("saveText()"),before)});


test("recorded roll call shows exact historical members without changing the save",()=>{
 const g=begin();
 assert.match(g.run('rollcallDeskH("SH")'),/No completed roll call/);
 g.run('(()=>{const p=[{t:"sp",k:"edu",d:44,o:1}],b=mkB("Record Test",p,G.me,h0(),G.bid++);fileBill(b,"SH",false);chamberVote(b,"SH",p,"passage")})()');
 const counts=g.run('(()=>{const r=G.bills.find(b=>b.t==="Record Test").rcl;return [r.y.length,r.n.length,r.p.length,r.nv.length]})()');
 const before=g.run("saveText()"),h=g.run('rollcallDeskH("SH")');
 assert.match(h,/Record Test/);assert.match(h,/Recorded vote/);assert.deepEqual([...h.matchAll(/data-count="(\d+)"/g)].map(m=>+m[1]),Array.from(counts));
 const ids=[...h.matchAll(/data-member="(\d+)"/g)].map(m=>+m[1]);assert.equal(ids.length,Array.from(counts).reduce((a,b)=>a+b,0));assert.equal(new Set(ids).size,ids.length);assert.equal(g.run("saveText()"),before);
});
