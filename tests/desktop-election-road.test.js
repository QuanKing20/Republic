"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runtime,ROOT}=require("./lib/desktop-runtime");
function game(st,start="office"){
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.camp=null;G.cash=1e6",{st,pt:"D",sd:42,nm:"Road QA",start,age:45,se:"comp"});
 return run;
}
const years=(html,title)=>{
 const row=html.split('<th scope="row">'+title+'<small>')[1];
 assert.ok(row,title+" absent");
 return [...row.split("</tr>")[0].matchAll(/title="[^"]+?, (\d{4}):/g)].map(x=>+x[1]);
};
test("State Senate appears for a House member and follows the actual target district",()=>{
 const run=game("OH");
 const before=run("saveText()"),rng=run("R");
 const html=run("cpRoadH()");
 const expected=JSON.parse(run('JSON.stringify(Array.from({length:10},(_,i)=>NEXTY()+i).filter(y=>avail("ss",y).ok))'));
 assert.deepEqual(years(html,"State Senate"),expected);
 assert.equal(run("saveText()"),before);assert.equal(run("R"),rng);
 assert.doesNotMatch(game("NE")("cpRoadH()"),/scope="row">State Senate/);
});
test("A North Dakota citizen sees the eligible recruited district each election",()=>{
 const run=game("ND","citizen");
 const expected=JSON.parse(run('JSON.stringify(Array.from({length:10},(_,i)=>NEXTY()+i).filter(y=>avail("seat",y).ok))'));
 assert.equal(expected.length,5);
 assert.deepEqual(years(run("cpRoadH()"),"State legislative seat"),expected);
});
test("An incumbent senator sees only their own class, not the other seat or a blocked House race",()=>{
 const run=game("OH");
 run('G.off=5;G.USS.find(m=>m.st===G.home).P=1');
 const html=run("cpRoadH()");
 assert.doesNotMatch(html,/scope="row">U.S. House/);
 const expected=JSON.parse(run('JSON.stringify(Array.from({length:10},(_,i)=>NEXTY()+i).filter(y=>avail("seat",y).ok))'));
 assert.deepEqual(years(html,"U.S. Senate"),expected);
});
test("A term-capped year is announced and marked consistently",()=>{
 const run=game("OH");
 assert.match(run("cpRoadH()"),/cp-barred" title="[^"]+term limit reached"><\/i><span class="cp-sr">[Tt]erm limit reached/);
});

test("The static roadmap follows a change of state and scope without caching eligibility",()=>{
 const run=game("OH");
 const markup=run('cpRoadH()');
 assert.match(markup,/Ohio is where you would run/);
 assert.match(run('cpRoadMap({r:{k:"pres"}})'),/A presidential race is national/);
 assert.match(run('G.home="TX";cpRoadMap({r:{k:"gov"}})'),/Texas is where you would run/);
 assert.equal(run('G.home="OH";cpRoadH()'),markup);
});

test("a governor who cannot succeed themselves never gets a contradictory next race",()=>{
 for(const [st,terms,year] of [["VA",1,2029],["OH",2,2030]]){
  const run=game(st);
  run(`G.n.q=8;G.off=1;G.me.tm=G.me.gn=${terms}`);
  assert.equal(run('legal("gov").ok'),false);
  assert.equal(run('legal("gov").perm'),false);
  const before=run("saveText()"),rng=run("R");
  const html=run("cpRoadH()");
  assert.doesNotMatch(html,/Your next chance: Governor/);
  const row=html.split('<th scope="row">Governor')[1].split("</tr>")[0];
  assert.match(row,/You hold this office/);
  assert.match(row,new RegExp('cp-barred" title="Governor, '+year+': Cannot run yet'));
  assert.match(row,/cp-wait" title="Governor, \d{4}:/,"a later election is conditional, not a lifetime ban");
  assert.doesNotMatch(row,/cp-held"|cp-open"/);
  assert.equal(run("saveText()"),before);assert.equal(run("R"),rng);
 }
});
test("the calendar distinguishes a lifetime cap from an eligible incumbent",()=>{
 for(const [st,terms,limited] of [["CA",2,true],["OH",1,false],["TX",2,false]]){
  const run=game(st);
  run(`G.n.q=8;G.off=1;G.me.tm=G.me.gn=${terms}`);
  const html=run("cpRoadH()");
  const row=html.split('<th scope="row">Governor')[1].split("</tr>")[0];
  if(limited){
   assert.match(row,/cp-barred"/);assert.doesNotMatch(row,/cp-wait"|cp-held"/);
   assert.doesNotMatch(html,/Your next chance: Governor/);
  }else{
   assert.match(row,/cp-held"/);assert.doesNotMatch(row,/cp-barred"|cp-wait"/);
   assert.match(html,/Your next chance: Governor, 2030/);
  }
 }
});
