"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {previewLoader}=require("../tools/qa/play/preview-load");
const load=previewLoader();
function career(){
 const g=load();
 g.run('newGame({st:"OH",pt:"R",sd:21,nm:"Shortlist QA",start:"office",age:45});G.intro=0;MN.on=0;render=function(){};tick();tick();G.off=1;G.gov=G.me;G.inbox=[]');
 return g;
}
function scenario(action){
 const g=career();
 return JSON.parse(g.run(`JSON.stringify((()=>{
  const sen=members("USS").find(x=>!x.P&&x.st===G.home);
  if(!senAppOpen(sen))throw Error("shortlist not opened");
  const it=G.inbox.find(i=>i.sub==="senapp"),first=who(it.cands[0].id),second=who(it.cands[1].id),n=members("USS").length;
  const from=chOf(first),source=members(from),at=source.indexOf(first);
  retire(first,"retired","QA retired before appointment");source[at]=heir(first,from);IX=null;
  ${action}
  return {state:it.st,incumbent:members("USS").includes(sen),second:members("USS").filter(x=>x.id===second.id).length,first:members("USS").some(x=>x.id===first.id),n,count:members("USS").length,result:it.res,appointed:second.appt};
 })())`));
}
test("an unavailable manual choice does not close the governor's remaining options",()=>{
 const r=scenario('inboxAct(it.id,"c0");');
 assert.equal(r.state,"open");assert.equal(r.incumbent,true);assert.equal(r.first,false);assert.match(r.result,/no longer available/i);
});
test("the governor can choose another candidate after a stale choice",()=>{
 const r=scenario('inboxAct(it.id,"c0");inboxAct(it.id,"c1");');
 assert.equal(r.state,"done");assert.equal(r.incumbent,false);assert.equal(r.second,1);assert.equal(r.appointed,1);assert.equal(r.count,r.n);
});
test("expiry uses the next available shortlisted candidate",()=>{
 const r=scenario('G.n.q+=5;expireInbox();');
 assert.equal(r.state,"expired");assert.equal(r.incumbent,false);assert.equal(r.second,1);assert.equal(r.appointed,1);assert.equal(r.count,r.n);
});
test("expiry refreshes a wholly stale shortlist, maintaining the seat count",()=>{
 const r=scenario('const oldIds=it.cands.map(o=>o.id);for(const o of it.cands.slice(1)){const w=who(o.id),ch=chOf(w),arr=members(ch),j=arr.indexOf(w);retire(w,"retired","QA stale shortlist");arr[j]=heir(w,ch);IX=null}G.n.q+=5;expireInbox();');
 assert.equal(r.state,"expired");assert.equal(r.incumbent,false);assert.equal(r.second,0);assert.equal(r.count,r.n);
});
test("expiry recruits a qualified same-party successor when no current candidates remain",()=>{
 const g=career();
 const r=JSON.parse(g.run(`JSON.stringify((()=>{
  SVAC.OH="P";const sen=members("USS").find(x=>!x.P&&x.st===G.home);
  if(!senAppOpen(sen))throw Error("no shortlist");
  const it=G.inbox.find(i=>i.sub==="senapp"),slot=members("USS").indexOf(sen),n=members("USS").length;
  for(const w of members("SS").concat(G.USH.filter(x=>x.st===G.home)))if(!w.P)w.sc=1;
  G.n.q+=5;expireInbox();const successor=members("USS")[slot];
  return {state:it.st,changed:successor.id!==sen.id,party:successor.p,required:sen.p,age:ageOf(successor),appointed:successor.appt,n,count:members("USS").length};
 })())`));
 assert.equal(r.state,"expired");assert.equal(r.changed,true);assert.equal(r.party,r.required);assert.ok(r.age>=30);assert.equal(r.appointed,1);assert.equal(r.n,r.count);
});
for(const rule of ["A","P"])test("a successor governor fills an empty recruitment pool under rule "+rule,()=>{
 const g=career();
 const r=JSON.parse(g.run(`JSON.stringify((()=>{
  SVAC.OH="${rule}";const sen=members("USS").find(x=>!x.P&&x.st===G.home);
  if(!senAppOpen(sen))throw Error("no shortlist");
  const it=G.inbox.find(i=>i.sub==="senapp"),slot=members("USS").indexOf(sen),n=members("USS").length,cls=sen.cls;
  for(const w of members("SS").concat(G.USH.filter(x=>x.st===G.home)))if(!w.P)w.sc=1;
  G.gov=mkExec("Governor",sen.p==="D"?"R":"D",h0().lean);G.off=-1;
  expireInbox();const successor=members("USS")[slot];
  return {state:it.st,changed:successor.id!==sen.id,party:successor.p,required:"${rule}"==="A"?G.gov.p:sen.p,age:ageOf(successor),appointed:successor.appt,n,count:members("USS").length,cls,actual:successor.cls};
 })())`));
 assert.equal(r.state,"expired");assert.equal(r.changed,true);assert.equal(r.party,r.required);assert.ok(r.age>=30);assert.equal(r.appointed,1);assert.equal(r.n,r.count);assert.equal(r.actual,r.cls);
});
