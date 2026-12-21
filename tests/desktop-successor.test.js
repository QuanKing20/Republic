"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {newGame} = require("./harness");

function read(g, body) {
  return JSON.parse(g.run("JSON.stringify((()=>{" + body + "})())"));
}

// Preserve the elected officials and the generated chamber, only supply a particular vacancy.
for (const [state, seed, lv] of [["PA",1,"S"],["PA",8,"S"],["FL",20,"S"],["CA",1,"S"],["OH",3,"F"],["NE",1,"S"]]) {
  test("judicial retry follows real chamber control and roll call " + [state,seed,lv], () => {
    const g = newGame(state,"D",seed);
    for (const f of [0,1,2]) {
      const row = read(g, `
        const l="${lv}", up=l==="F"?"USS":G.home==="NE"?"SH":"SS", seats=members(up), chiefParty=chief(l).p;
        const seat=${f}, court=CT(), v={i:seat,lv:l,f:${f},q:G.n.q};
        court.sc[l][seat]=null; court.vac.push(v); ctNom(l,v);
        const n=G.ex.nom.at(-1), candidates=n.cands, leader=G.ld[up];
        const tally=candidates.map(m=>seats.filter(s=>nomV(s.P?{...s,ideo:G.me.ideo,p:G.me.p,rel:0,id:9999}:s,m,l,true).x>0).length);
        const closest=candidates.slice().sort((a,b)=>Math.abs(a.ph-chief(l).ideo)-Math.abs(b.ph-chief(l).ideo))[0];
        const chosen=${f}<2?closest:candidates[tally.indexOf(Math.max(...tally))];
        return {n:seats.length, majority:leader.maj,chiefParty,parties:candidates.map(m=>m.p), median:seats.map(s=>s.ideo).sort((a,b)=>a-b)[Math.floor(seats.length/2)],ideo:candidates[2].ideo,
          projections:n.proj,tally,shouldSeat:tally[candidates.indexOf(chosen)]>seats.length/2,chosen:chosen.id,actual:court.sc[l][seat],vacancy:court.vac.find(x=>x.lv===l&&x.i===seat)?.f,done:n.st};
      `);
      assert.ok(row.n>0);
      if(state==="NE") assert.equal(row.n,49);
      assert.equal(row.done,"done");
      assert.deepEqual(row.parties,[row.chiefParty,row.chiefParty,f<2?row.chiefParty:row.majority]);
      if(f===2&&row.chiefParty!==row.majority) assert.equal(row.ideo,row.median);
      assert.deepEqual(row.projections,row.tally.map(y=>({y,n:row.n-y,ok:2*y>row.n})));
      assert.equal(row.actual,row.shouldSeat?row.chosen:null);
      assert.equal(row.vacancy,row.shouldSeat?undefined:f+1);
    }
  });
}

test("an elected player still controls the third judicial nomination",()=>{
  const g=newGame("PA","D",1);
  const r=read(g,`G.off=1;syncSeat();setExec("gov",G.me);
    const v={lv:"S",i:0,f:2,q:0},c=CT();c.sc.S[0]=null;c.vac.push(v);ctNom("S",v);
    const n=G.ex.nom.at(-1);return [n.st,c.sc.S[0],G.inbox.some(x=>x.nid===n.id&&x.st==="open")]`);
  assert.deepEqual(r,["pick",null,true]);
});

// Use the generated bill as a policy template. No forced cosWill, vote, or relationship result.
function recruit(cross) {
  const g=newGame("OH","D",3);
  const r=read(g,`render=()=>{};
    const b=G.bills.find(x=>x.ch===pch()&&x.st==="committee");
    const mine={...b,id:98765,sp:{id:0,p:G.me.p},req:0,cos:[],hist:[]};
    G.bills.push(mine);
    const m=members(pch()).find(y=>!y.P&&(y.p!==G.me.p)===${cross}&&cosWill(y,mine).ok);
    cosAsk(mine.id,m.id);
    return {joined:mine.cos.includes(m.id),m:m.id,notice:msg,n:(G.ob||[]).length};`);
  assert.equal(r.joined,true);
  assert.equal(r.n,Number(cross));
  return {g,r};
}
test("same-party minority recruitment does not advertise a nonexistent obligation",()=>{
  assert.doesNotMatch(recruit(false).r.notice,/expect you to return/i);
});
for(const answer of ["yes","no","expire"]) test("return request survives save and settles once via inbox "+answer,()=>{
  const {g,r}=recruit(true);
  assert.match(r.notice,/return/i);
  const x=read(g,`obTick(); const early=G.inbox.some(i=>i.ob);
    G.n.q+=4;obTick();obTick();const before=saveText(),ok=loadText(before),same=saveText()===before;
    const asks=G.inbox.filter(i=>i.ob),it=asks[0], target=bOf(it.bill);
    const sponsor=target.sp.id===it.mid;
    if("${answer}"==="expire"){G.n.q=it.due;expireInbox()}
    else inboxAct(it.id,"${answer}");
    inboxAct(it.id,"yes");
    return {early,ok,same,n:asks.length,wording:it.body,sponsor,ob:G.ob[0].st,
      joined:bOf(98765).cos.includes(it.mid),deals:G.dl.filter(d=>d.k==="trade"&&d.mid===it.mid&&d.bill===it.bill&&d.by==="me"&&d.st==="open").length};
  `);
  assert.deepEqual([x.early,x.ok,x.same,x.n],[false,true,true,1]);
  assert.equal(x.ob,({yes:"kept",no:"broken",expire:"lapsed"})[answer]);
  assert.equal(x.joined,answer!=="no");
  assert.equal(x.deals,Number(answer==="yes"));
  assert.equal(x.sponsor,false);
  assert.match(x.wording,/supports/);
});

test("old saves without a ledger load, malformed obligations cannot replace the career",()=>{
  const g=newGame("OH","D",3);
  const checks=read(g,`const before=saveText(), legacy=JSON.parse(before);delete legacy.G.ob;delete legacy.G.obId;
    const old=loadText(JSON.stringify(legacy)), text=saveText();
    const o={id:1,cr:1,db:0,q:0,bill:1,kind:"cosponsor",st:"open"};
    const bad=[{},[null],[{...o,cr:"1"}],[{...o,db:-1}],[{...o,st:"invalid"}],[o,o],[{...o,id:2}]];
    return [old,...bad.map(ob=>{const z=JSON.parse(text);z.G.ob=ob;z.G.obId=1;return !loadText(JSON.stringify(z))&&saveText()===text})];`);
  assert.deepEqual(checks,Array(8).fill(true));
});

test("NPC recruitment respects the same four-signature cap as player recruitment",()=>{
  const setup = count => read(newGame("OH","D",3),`
    const b=G.bills.find(b=>b.ch===pch()&&b.st==="committee"),same=members(b.ch).filter(m=>!m.P&&m.p===G.me.p);
    b.sp={id:same[0].id,p:same[0].p};b.cos=same.slice(1,1+${count}).map(m=>m.id);
    while(hn(b.id,G.n.q+41)>.3) G.n.q++;
    obTick();
    return [b.cos.length,(G.ob||[]).filter(o=>o.bill===b.id).length];`);
  assert.deepEqual(setup(3),[4,1]);
  assert.deepEqual(setup(4),[4,0]);
});

test("a Nebraska governor sees a 49-member confirmation vote, not an empty second chamber",()=>{
  const row=read(newGame("NE","D",1),`G.off=1;syncSeat();setExec("gov",G.me);
    const v={lv:"S",i:0,f:0,q:G.n.q},c=CT();c.sc.S[0]=null;c.vac.push(v);ctNom("S",v);
    const n=G.ex.nom.at(-1), it=G.inbox.find(i=>i.nid===n.id);
    return {why:it.why, projections:n.proj};`);
  assert.match(row.why,/Nebraska Legislature has 49 members and 25 votes confirm/);
  assert.equal(row.projections.length,3);
  for(const v of row.projections){assert.equal(v.y+v.n,49);assert.equal(v.ok,v.y>=25)}
});
