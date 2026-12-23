// Actual community-project and crew rules, with a controlled story/office fixture.
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=["util","crew","projects"].map(x=>fs.readFileSync(path.join(__dirname,"..","src",x+".js"),"utf8"));
const deps='const STY={}, DK=[{}, {k:"town",pri:["edu"]}], OOG={edu:"lab"}, CATS={edu:"education"}; const oo=()=>G.me.oo,ooC=(k,v)=>G.me.oo[k]=(G.me.oo[k]||0)+v; const sxSlot=()=>{if(G.cap<1){msg="Your schedule is full this quarter.";return false}G.cap--;return true},sxLock=(c,t)=>c?null:t,who=()=>null,GNAME=x=>x,remember=()=>{},sxEnd=(s,t)=>{s.open=0;s.out=t},digest=()=>{},fame=()=>5;';
function play(body){
  return JSON.parse(vm.runInNewContext(source[0]+"\n"+deps+"\n"+source.slice(1).join("\n")+"\n"+
    'G={n:{q:8},cap:0,home:"OH",cash:7,grp:{lab:{rel:0}},me:{oo:{org:14},crew:{ld:[{m:{id:11,nm:"A Leader"},pr:"fund",sk:.9,fat:2.5,loy:.8,rest:0},{m:{id:12,nm:"B Leader"},pr:"door",sk:.9,fat:2.5,loy:.8,rest:0}],hist:[],ev:{},cm:0}}};R=601;'+
    'const project=stg=>({stg,d:{pk:"edu",gap:5,q:0,done:0,tt:"Project",sh:"the program"},open:1});const rest=id=>crewAct({d:{kd:"burn",i:id},open:1},"rest");const option=(s,id)=>STY.prj.ask(s).opts.find(o=>o.id===id).l;const snap=s=>JSON.stringify({G,R,s});'+
    "JSON.stringify((()=>{"+body+"})())",{}));
}
for(const [st,id,leader] of [[1,"fund",11],[2,"rally",12]]){
  test("resting "+id+" leader cannot bypass a full schedule",()=>{
    const a=play('const s=project('+st+');rest('+leader+');const before=snap(s);const label=option(s,"'+id+'");const result=STY.prj.act(s,"'+id+'");return {label,result,unchanged:before===snap(s)};');
    assert.match(a.label,/\(1 slot\)/);assert.equal(a.result,false);assert.equal(a.unchanged,true);
  });
  test("resting "+id+" leader uses the existing personal action when a slot is available",()=>{
    const body='G.cap=1;const s=project('+st+');const result=STY.prj.act(s,"'+id+'");return {result,cap:G.cap,q:s.d.q,done:s.d.done,oo:G.me.oo,R};';
    const a=play('rest('+leader+');'+body);
    const b=play('G.me.crew.ld=G.me.crew.ld.filter(l=>l.m.id!=='+leader+');'+body);
    assert.deepEqual(a,b);assert.equal(a.cap,0);assert.equal(a.done,1);
  });
}
test("active and legacy crew without a rest field can delegate without a slot",()=>{
  for(const st of [1,2]){
    const id=st===1?"fund":"rally";
    const body='const s=project('+st+');return {label:option(s,"'+id+'"),result:STY.prj.act(s,"'+id+'"),cap:G.cap,q:s.d.q,done:s.d.done,R};';
    const current=play(body),legacy=play("for(const l of G.me.crew.ld)delete l.rest;"+body);
    assert.deepEqual(current,legacy);assert.match(current.label,/Have /);assert.equal(current.cap,0);assert.equal(current.done,1);
  }
});
test("quarter maintenance ends rest and permits delegation again",()=>{
  const a=play('rest(11);rest(12);crewQuarter();const s=project(1);return {label:option(s,"fund"),result:STY.prj.act(s,"fund"),rest:G.me.crew.ld.map(l=>l.rest),fat:G.me.crew.ld.map(l=>l.fat),done:s.d.done,cap:G.cap};');
  assert.deepEqual(a.rest,[0,0]);assert.deepEqual(a.fat,[1,1]);assert.match(a.label,/Have /);assert.equal(a.done,1);assert.equal(a.cap,0);
});
test("serialized rest state and seeded outreach replay match uninterrupted action",()=>{
  const body='const result=STY.prj.act(s,"rally");return {result,G,R,s};';
  for(const seed of [601,602,603,604]){
    const setup='R='+seed+';rest(12);G.cap=1;let s=project(2);';
    assert.deepEqual(play(setup+body),play(setup+'G=JSON.parse(JSON.stringify(G));s=JSON.parse(JSON.stringify(s));'+body));
  }
});
test("exhausted non-resting and missing crews still require a personal slot",()=>{
  for(const setup of ['G.me.crew.ld[0].fat=7;','G.me.crew.ld=[];']){
    const a=play(setup+'const s=project(1);const before=snap(s);return {label:option(s,"fund"),result:STY.prj.act(s,"fund"),unchanged:before===snap(s)};');
    assert.match(a.label,/\(1 slot\)/);assert.equal(a.result,false);assert.equal(a.unchanged,true);
  }
});
