"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function career() {
  const g = load();
  g.run('newGame({st:"OH",pt:"R",sd:21,nm:"Appointment QA",start:"office",age:45});G.intro=0;MN.on=0;render=function(){};tick();tick();G.off=1;G.gov=G.me;G.inbox=[]');
  return g;
}
const json = (g, expr) => JSON.parse(g.run("JSON.stringify("+expr+")"));
for (const moved of [false,true]) test("Senate appointment: "+(moved?"candidate changes chambers after shortlist":"unchanged chamber"), () => {
  const g = career();
  const r = json(g, `(()=>{
    const sen=members("USS").find(x=>!x.P&&x.st===G.home);
    if(!senAppOpen(sen))throw Error("shortlist not opened");
    const it=G.inbox.find(i=>i.sub==="senapp"),pick=it.cands[0],w=who(pick.id);
    const from=${moved}?(pick.ch==="SS"?"USH":"SS"):pick.ch;
    if(${moved}){
      const M=members(from),i=M.findIndex(x=>!x.P&&(from==="SS"||x.st===G.home)),dest=M[i];
      if(!dest)throw Error("no destination seat");
      retire(dest,"retired","QA vacancy");
      seatIn(M,i,{w,from:{ch:pick.ch}},{st:dest.st||G.home,dist:dest.dist,cls:dest.cls,dl:dest.dl},from);
    }
    if(chOf(w)!==from)throw Error("fixture chamber");
    const before=members(from).length,n=members("USS").length;
    inboxAct(it.id,"c0");
    return {count:CHALL.flatMap(c=>members(c)).filter(x=>x.id===w.id).length,
      source:members(from).some(x=>x.id===w.id),sourceSize:members(from).length,before,
      senateSize:members("USS").length,n,appointed:members("USS").some(x=>x.id===w.id&&x.appt===1),
      retired:!members("USS").includes(sen),status:it.st};
  })()`);
  assert.equal(r.count,1);
  assert.equal(r.source,false);
  assert.equal(r.sourceSize,r.before);
  assert.equal(r.senateSize,r.n);
  assert.equal(r.appointed,true);
  assert.equal(r.retired,true);
  assert.equal(r.status,"done");
});
