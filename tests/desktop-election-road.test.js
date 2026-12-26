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
