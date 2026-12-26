"use strict";
// A rival works against the player's bills: swing colleagues of their party pledge to oppose, once per bill, and a truce releases them.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const SETUP = `const ch=pch();const M=members(ch).filter(x=>!x.P);
 const r=M.find(x=>x.p!=G.me.p);const b=G.bills.find(x=>x.sp.id==0&&!x.req)||null;`;
function world() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Rival QA",start:"office",age:40});G.intro=0;MN.on=0;render=function(){}');
  for (let i = 0; i < 2; i++) g.run("tick()");
  return g;
}
const J = (g, c) => JSON.parse(g.run(`JSON.stringify(${c})`));
const CASE = `(()=>{const ch=pch();const r=members(ch).find(x=>!x.P&&x.p!=G.me.p);
  const b=fileBill(G.me,"Rival Act","A tax cut for working families",ch)||G.bills.find(x=>x.sp.id==0);return {ch,r,b}})()`;
test("rivalWork pledges swing colleagues of the rival's party against the bill, once", () => {
  const g = world();
  const out = J(g, `(()=>{const ch=pch();const r=members(ch).find(x=>!x.P&&x.p!=G.me.p);
    const src=G.bills.find(x=>x.p&&x.p.length&&x.lvl=="S");const b=mkB("Rival Act",JSON.parse(JSON.stringify(src.p)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);
    b.st="calendar";b.ch=ch;b.cmt={};b.rw=0;const n0=G.inbox.length;
    r.ideo=-b.i*3;rivalWork(r,{ch,esc:0});const first=(b.rwl||[]).slice();const neg=first.filter(id=>b.cmt[id]==-1).length;const n1=G.inbox.length;
    rivalWork(r,{ch,esc:0});return {first:first.length,neg,rw:b.rw,rid:r.id,inbox:n1-n0,again:G.inbox.length-n1,samep:first.every(id=>who(id).p==r.p)}})()`);
  assert.ok(out.first >= 1 && out.first <= 3, "one to three colleagues");
  assert.equal(out.neg, out.first, "every pledge is recorded as an opposition pledge");
  assert.equal(out.rw, out.rid);
  assert.equal(out.samep, true);
  assert.equal(out.inbox, 1);
  assert.equal(out.again, 0, "once per bill");
});
test("a truce releases the pledges", () => {
  const g = world();
  const out = J(g, `(()=>{const ch=pch();const r=members(ch).find(x=>!x.P&&x.p!=G.me.p);
    const src=G.bills.find(x=>x.p&&x.p.length&&x.lvl=="S");const b=mkB("Rival Act",JSON.parse(JSON.stringify(src.p)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);
    b.st="calendar";b.ch=ch;b.cmt={};b.rw=0;r.ideo=-b.i*3;rivalWork(r,{ch,esc:0});const had=(b.rwl||[]).length;rivalRelease(r.id);
    return {had,left:Object.values(b.cmt).filter(v=>v==-1).length}})()`);
  assert.ok(out.had >= 1);
  assert.equal(out.left, 0);
});

test("end to end: with an open rivalry the quarterly story step lines up opponents and warns the player", () => {
  const g = world();
  const out = J(g, `(()=>{const ch=pch();const r=members(ch).filter(x=>!x.P&&x.p!=G.me.p)[0];r.yrs=5;r.rel=-45;
    const src=G.bills.find(x=>x.p&&x.p.length&&x.lvl=="S");const s=STY.rvl.scan()[0].go();
    for(let i=1;i<=3;i++){const b=mkB("Rival Act "+i,JSON.parse(JSON.stringify(src.p)),{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";b.cal=0;b.sched=0}
    for(let i=0;i<4;i++){r.rel=-45;tick()}
    const all=G.bills.concat(G.done).filter(x=>x.sp.id==0&&x.rw!=null);
    return {story:!!s,rw:all.length,notice:G.inbox.filter(i=>/is working against/.test(i.t||"")).length,pledged:all.every(b=>(b.rwl||[]).every(id=>b.cmt[id]==-1||b.cmt[id]>0||b.cmt[id]===undefined))}})()`);
  assert.equal(out.story, true);
  assert.ok(out.rw >= 1, "at least one bill drew an organised opposition");
  assert.ok(out.notice >= 1, "the player was told");
});

test("a colleague whose standing has soured to -10 becomes a rivalry candidate; -9 does not, a campaign opponent at -5 does", () => {
  const g = world();
  const out = J(g, `(()=>{const ch=pch();const M=members(ch).filter(x=>!x.P);M.forEach(m=>{m.rel=0;m.mem=[];m.rv=0});
    const set=(m,v)=>{m.mem=[{q:G.n.q,k:"slight",w:v,t:"test",b:0}];m.yrs=5;m.rel=v;relOf(m)};
    const a=M[0],b=M[1],c=M[2];
    const ids=()=>STY.rvl.scan().map(x=>x.key);
    set(a,-9);const nine=ids().includes("rvl"+a.id);
    set(a,-10);const ten=ids().includes("rvl"+a.id);
    set(a,0);a.mem=[];a.rel=0;set(c,-5);const plain=ids().includes("rvl"+c.id);c.rv=1;const camp=ids().includes("rvl"+c.id);
    return {nine,ten,plain,camp}})()`);
  assert.deepEqual(out, { nine: false, ten: true, plain: false, camp: true });
});
