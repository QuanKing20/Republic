"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {load}=require("./harness");
function start(kind){
 const g=load();
 g.run('newGame({st:"OH",pt:"D",sd:8,nm:"Tester",ix:-40,start:__qaData,pri:["edu","hlt"],se:"comp"})',kind);
 return g;
}
for(const kind of ["citizen","organizer"])test(kind+" first run, lost race and first win",()=>{
 const g=start(kind);
 g.run('const s41=sxOpen().find(s=>s.k==="out");G.me.lost=1');
 const text=g.run('sxCaseH(s41,1)+Array.from({length:5},(_,n)=>ooLead({...s41,act:Array(n)})).join(" ")');
 assert.match(text,/Grassroots/);assert.match(text,/Building your base/);
 assert.doesNotMatch(text,/rebuild|comeback|out of office|successor|used to someone else/i);
 g.run("G.off=0;G.me.held=1;STY.out.step(s41)");
 assert.match(g.run("G.sx.hist[0].out"),/first time/);
 assert.match(g.run("sxCaseH(s41,0)"),/Grassroots/);
});
test("legacy opening and pending decision render without rewriting the save",()=>{
 const g=start("citizen");
 const s=g.run(`const old=sxOpen().find(s=>s.k==="out");delete old.d.firstBase;
 old.t="Out of office: what now?";old.why="You have never held office and a comeback is never guaranteed.";
 G.inbox.find(i=>i.sid===old.id).body=old.why;saveText()`);
 const h=load();assert(h.run("loadText(__qaData)",s));
 const text=h.run('const s41=sxOpen().find(s=>s.k==="out");sxCaseH(s41,1)+itemH(G.inbox.find(i=>i.sid===s41.id))');
 assert.match(text,/Building your base/);assert.doesNotMatch(text,/rebuilding|comeback|out of office/i);
 assert(h.run("saveText()")===s);
});
test("a former citizen who served and lost keeps the comeback route",()=>{
 const g=start("citizen");
 g.run(`G.me.held=1;G.me.lost=1;G.off=-1;sxOpen().find(s=>s.k==="out").open=0;
 const comeback=STY.out.mk();sxAsk(comeback,0)`);
 const text=g.run("sxCaseH(comeback,1)+vOf()");
 for(const label of ["Your comeback","Rebuilding","Out of office: what now?","Rebuild while out of office"])assert(text.includes(label),label);
 g.run("G.off=0;STY.out.step(comeback)");
 assert.equal(g.run("G.sx.hist[0].out"),"You are back in office.");
});
test("Office and Stories agree on a legacy first run without changing the record",()=>{
 const g=start("organizer");
 g.run('const initial=sxOpen().find(s=>s.k==="out");delete initial.d.firstBase;initial.t="Out of office: what now?"');
 const before=g.run("saveText()");
 const h=g.run('vOf()+sxCaseH(initial,1)');
 assert.match(h,/Grassroots/);assert.match(h,/Building your base/);
 assert.doesNotMatch(h,/Rebuilding|Out of office: what now\?/i);
 assert(g.run("saveText()")===before);
});
