"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const {runtime,ROOT}=require("./lib/desktop-runtime");
function start(){
 const run=runtime(ROOT);
 run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:21,nm:"QA",start:"organizer",pri:["edu"],se:"comp"});MN.on=0;G.intro=0');
 return run;
}
test("story overview resolves each file once, includes quarter zero and refreshes on change",()=>{
 const g=start();
 const result=g(`(()=>{
  const files=Array.from({length:12},(_,i)=>({id:i+1,k:"prj",t:"Example "+i,open:1,sc:G.home,due:11-i}));
  G.sx.st=files;
  let calls=0;
  sxStatus=s=>{calls++;return {k:"decide",left:s.due}};
  const ids=()=>Array.from(cpStoriesH().matchAll(/data-story-id="(\\d+)"/g),m=>Number(m[1]));
  const first=ids();
  files[11].open=0;
  return JSON.stringify([first,ids(),calls]);
 })()`);
 assert.deepEqual(JSON.parse(result),[[12,11,10,9,8,7,6,5],[11,10,9,8,7,6,5,4],23]);
});
test("roster input preserves every chamber's member order and excludes the player",()=>{
 const g=start();
 assert.ok(g(`CHALL.every(ch=>{
  PCH=ch;
  const source=members(ch), before=source.map(m=>m.id).join();
  const rows=peopleChamber().chamber;
  const same=rows.map(m=>m.id).join()===peopleResults().chamber.map(m=>m.id).join();
  rows.reverse();
  return same && !rows.some(m=>m.P) && source.map(m=>m.id).join()===before;
 })`));
});
test("career background changes preserve all three platform choices",()=>{
 const g=start();
 assert.equal(g(`NG.pri=["edu","hlt","inf"];ngBg(BGS.find(b=>!NG.pri.includes(b.x)).id);NG.pri.join()`),"edu,hlt,inf");
});
