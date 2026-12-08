// Defects from docs/BACKLOG.md that must stay fixed.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
test("BL-003: a member who resigns amid scandal remains a person (they still resolve as a bill sponsor)", () => {
  const g = newGame("OH", "D", 95); g.run("render=function(){};lbills=function(){}");
  const id = g.run("(()=>{const m=members('SH').find(x=>!x.P);const b=mkB('Sponsored Act',[{t:'sp',k:'inf',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'SH',false);m.int=0;scandal(m,'SH');return m.id})()");
  g.run(`(()=>{const s=G.sto.find(x=>x.k=='scandal'&&x.mid==${id});let q=0;while(hn(s.mid,q)>=.1)q++;s.q=q;scandalEnd(s)})()`);
  assert.equal(g.run(`!!who(${id})`), true, "still resolves");
  assert.equal(g.run(`members('SH').some(m=>m.id==${id})`), false, "they left the chamber");
  assert.equal(g.run(`who(${id}).out.how`), "retired"); // retired into the pool, not deleted
  assert.equal(g.run("G.bills.every(b=>!b.sp.id||!!who(b.sp.id))"), true);
});
test("BL-003: when the player takes a seat, the incumbent is retired into the pool, not deleted", () => {
  const g = newGame("OH", "D", 96); g.run("render=function(){}");
  const r = JSON.parse(g.run(`(()=>{G.off=1;syncSeat();const before=G.leg.map(m=>m.id);G.off=0;syncSeat();const after=G.leg.map(m=>m.id),gone=before.filter(x=>!after.includes(x)),w=gone.length==1?who(gone[0]):null;
    return JSON.stringify({gone,players:G.leg.filter(m=>m.P).length,len:G.leg.length,resolves:!!w,how:w&&w.out&&w.out.how,inPool:gone.length==1&&!!pool()[gone[0]]})})()`));
  assert.equal(r.players, 1, "the player holds exactly one seat");
  assert.equal(r.gone.length, 1, "exactly one incumbent made room: " + JSON.stringify(r.gone));
  assert.equal(r.resolves, true, "the displaced incumbent is still a person"); assert.equal(r.how, "retired"); assert.equal(r.inPool, true, "kept in the pool, not deleted");
  assert.equal(r.len, 99, "the chamber keeps its size");
});
test("BL-004: companion bills with identical provisions are set aside when the other chamber's bill arrives", () => {
  const g = newGame("OH", "D", 97); g.run("render=function(){};lbills=function(){};G.bills=[]");
  const ids = JSON.parse(g.run(`(()=>{const a=members('SH').find(m=>!m.P),b2=members('SS').find(m=>!m.P);const P=[{t:'sp',k:'inf',d:1}];const x=mkB('House Roads',P,{id:a.id,p:a.p},h0(),G.bid++);fileBill(x,'SH',false);const y=mkB('Senate Roads',P.map(p=>({...p})),{id:b2.id,p:b2.p},h0(),G.bid++);fileBill(y,'SS',false);afterPass(x,'SH',x.p);return JSON.stringify([x.id,y.id,x.ch,y.st])})()`));
  assert.equal(ids[2], "SS"); assert.equal(ids[3], "dead", "the Senate's own identical bill was set aside");
  assert.equal(g.run(`G.bills.find(b=>b.id==${ids[0]}).st`), "committee");
});
test("BL-009: every memory has text", () => {
  const g = newGame("OH", "D", 98); g.run("render=function(){}");
  const m = g.run("members('SH').find(x=>!x.P).id");
  g.run(`remember(who(${m}),'note',-1,'',0);remember(who(${m}),'slight',0,'',0)`);
  const mem = JSON.parse(g.run(`JSON.stringify(who(${m}).mem)`));
  assert.equal(mem.length, 1, "a weightless memory with no text is dropped"); assert.ok(mem[0].t.length > 5);
  for (let i = 0; i < 12; i++) g.run("tick(1)");
  assert.equal(g.run("CHALL.flatMap(members).filter(x=>!x.P).every(x=>(x.mem||[]).every(e=>e.t&&e.t.length))"), true);
});
test("BL-008: other states' governors keep their next-election quarter apart from the terms-served counter", () => {
  const g = newGame("OH", "D", 99); g.run("render=function(){}");
  const r = JSON.parse(g.run("JSON.stringify(Object.values(G.sx.gv).map(id=>{const m=who(id);return[m.gq,m.tm||null]}))"));
  assert.ok(r.length >= 40); assert.ok(r.every(([gq, tm]) => gq > 0 && tm === null), "no terms-served value is borrowed for the election date");
  for (let i = 0; i < 30; i++) g.run("tick(1)");
  assert.equal(g.run("Object.values(G.sx.gv).every(id=>{const m=who(id);return m.tm==null})"), true);
});
test("BL-001: losing a U.S. House seat seats the winner in that seat, so the state's delegation stays at its apportionment", () => {
  const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies");
  const S = STRATEGIES.congress; let bot = null;
  /* the scenario needs a lost election; which seed loses depends on the whole world, so the first seed that does is used */
  for (const sd of [122, 123, 124, 125, 126, 127, 128, 129]) { bot = new Bot({ st: "TX", pt: "R", sd, start: S.start, se: S.se || "comp" }, { label: "t", controlled: S.controlled }); if (S.setup) S.setup(bot);
    for (let i = 0; i < 8; i++) { try { S.quarter(bot, i); } catch (e) {} bot.tick(); } if (bot.g.run("G.off") == -1) break; }
  assert.equal(bot.g.run("G.off"), -1, "the scenario ends with the player out of the House");
  assert.equal(bot.g.run("members('USH').filter(m=>m.st=='TX').length"), bot.g.run("G.ap.TX"));
  assert.equal(bot.g.run("members('USH').every(m=>m.st)"), true, "no seated member has lost their state");
});
test("BL-003/BL-005: long-retired people are shrunk, never deleted, so sponsors and caucus rosters keep resolving", () => {
  const g = newGame("OH", "D", 100); g.run("render=function(){}");
  const id = g.run("(()=>{const m=members('SH').find(x=>!x.P);remember(m,'help',.5,'a small favor',0);retire(m,'retired','Retired');m.out.q=-60;G.n.q=40;prunePool();return m.id})()");
  assert.equal(g.run(`!!who(${id})`), true); assert.equal(g.run(`who(${id}).mem.length`), 0, "the memories were dropped to save space");
  assert.equal(g.run(`who(${id}).pz`), 1); assert.match(g.run(`proH(who(${id}))`), /<div/, "the dossier of a shrunk person still renders");
});
test("elec.night: a landslide jurisdiction (District of Columbia, lean 78) never reports a share above 100 percent", () => {
  const g = newGame("CA", "R", 145); g.run("render=function(){}");
  const r = JSON.parse(g.run(`(()=>{const C=buildContest('pres',2028);const x=shareOf(C,{st:'DC',dl:200}),y=shareOf(C,{st:'DC',dl:-200});return JSON.stringify({a:x.sh,b:y.sh,v:x.V.D+x.V.R+x.V.I})})()`));
  assert.ok(r.a === 99.5, "strongly Democratic share is capped at 99.5: " + r.a);
  assert.ok(r.b === .5, "strongly Republican share is floored: " + r.b);
  assert.ok(Math.abs(r.v - 1) < 1e-9, "vote fractions sum to one");
});
test("BL-022: a special-election candidacy lapses when the player is already back in office, so they are never seated twice", () => {
  const g = newGame("OH", "D", 61); g.run("render=function(){};lbills=function(){}");
  const r = JSON.parse(g.run(`(()=>{G.n.q=8;const t=STY.spe.mk();if(!t)return JSON.stringify({err:'no story'});t.d.run=1;t.t0=0;
   const before=members('SH').filter(m=>m.P).length;STY.spe.step(t);
   return JSON.stringify({before,after:members('SH').filter(m=>m.P).length,run:t.d.run,off:G.off,meSeats:members('SH').filter(m=>m===G.me).length})})()`));
  assert.equal(r.err, undefined); assert.equal(r.before, 1); assert.equal(r.after, 1, "the player still holds exactly one seat"); assert.equal(r.run, 0, "the candidacy lapsed");
  assert.equal(g.run("members('SH').filter(m=>m.id==G.me.id).length"), 1);
});
test("BL-024: justices never become candidates for another office", () => {
  const g = newGame("OH", "D", 62); g.run("render=function(){}");
  const r = JSON.parse(g.run(`(()=>{const j=Object.values(pool()).concat(G.ct.sc.F.map(who)).find(m=>m&&m.jlv);if(!j)return JSON.stringify({err:'no justice'});j.amb=.99;j.hi=3;j.yrs=20;j.out=null;
   return JSON.stringify({id:j.id,elig:['pres','gov','uss','ush'].map(k=>eligible(j,k)),hop:['pres','gov'].map(k=>hopefuls(k,j.p,200,false).includes(j))})})()`));
  assert.equal(r.err, undefined); assert.deepEqual(r.elig, [false, false, false, false]); assert.deepEqual(r.hop, [false, false]);
});
test("BL-028: a U.S. Representative keeps the same district after saving and loading", () => {
  const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies");
  const S = STRATEGIES.congress, bot = new Bot({ st: "TX", pt: "R", sd: 122, start: S.start, se: S.se || "comp" }, { label: "t", controlled: S.controlled }); if (S.setup) S.setup(bot);
  for (let i = 0; i < 4 && bot.g.run("G.off") != 4; i++) { try { S.quarter(bot, i); } catch (e) {} bot.tick(); }
  assert.equal(bot.g.run("G.off"), 4, "the scenario seats the player in the U.S. House");
  const before = bot.g.run("JSON.stringify(G.me.dst)"); bot.g.run("loadText(saveText())");
  assert.equal(bot.g.run("JSON.stringify(G.me.dst)"), before);
});
test("BL-029: building a story's cast list does not change saved state", () => {
  const g = newGame("OH", "D", 63); g.run("render=function(){};lbills=function(){}");
  const r = JSON.parse(g.run(`(()=>{const j=G.sx.jr[0],b=sxNewBiz(G.home,0);j.mem=[{q:1,k:'help',w:3,t:'x',b:0}];j.rel=0;b.rel=0;b.mem=[{q:1,k:'help',w:3,t:'x',b:0}];
   const s0=JSON.stringify([j.rel,b.rel]);sxEnt({k:'j',id:j.id});sxEnt({k:'b',id:b.id});return JSON.stringify({s0,s1:JSON.stringify([j.rel,b.rel])})})()`));
  assert.equal(r.s1, r.s0);
});
test("BL-028b: the player's U.S. House seat keeps its state and district after save and load", () => {
  const { Bot } = require("../tools/qa/play/bot"), { STRATEGIES } = require("../tools/qa/play/strategies");
  const S = STRATEGIES.congress, bot = new Bot({ st: "OH", pt: "D", sd: 107, start: S.start, se: S.se || "comp" }, { label: "t", controlled: S.controlled }); if (S.setup) S.setup(bot);
  assert.equal(bot.g.run("G.off"), 4);
  const seat = () => bot.g.run("JSON.stringify((m=>({st:m.st,dist:m.dist,cls:m.cls}))(members('USH').find(m=>m.P)))"), n = () => bot.g.run("members('USH').filter(m=>m.st==G.home).length");
  const s0 = seat(), n0 = n(); assert.match(s0, /"st":"OH"/); bot.g.run("loadText(saveText())");
  assert.equal(seat(), s0, "seat record intact"); assert.equal(n(), n0, "the delegation count is unchanged");
  assert.equal(bot.g.run("(()=>{const a=saveText();loadText(a);return saveText()==a})()"), true, "a second save is identical to the first");
});
test("BL-032: bills that lose their sponsor leave the live calendar and are archived", () => {
  const g = newGame("OH", "D", 1); g.run("render=function(){}");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const b=G.bills.find(x=>x.sp.id!=0);const mine=JSON.parse(JSON.stringify(b));mine.id=990001;mine.sp={id:0,p:G.me.p};mine.st="committee";mine.org=G.off==0?'SH':'SS';mine.ch=mine.org;mine.ver=mine.ver||{};mine.log=mine.log||[];
    G.bills.push(mine);const was=G.bills.includes(mine);G.off=-1;abandonBills();return{was,live:G.bills.some(x=>x.id==990001),done:G.done.some(x=>x.id==990001),st:(G.done.find(x=>x.id==990001)||{}).st}})())`));
  assert.equal(r.was, true); assert.equal(r.live, false, "not left on the calendar"); assert.equal(r.done, true); assert.equal(r.st, "dead");
});
test("BL-031: a person who becomes President or governor leaves the seat they held, even when the winner is a copy of the member", () => {
  const g = newGame("OH", "D", 3); g.run("render=function(){}");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=G.USH.find(x=>!x.P&&ageOf(x)>=35);const copy={...m};setExec('pres',copy,'defeated');
    return{held:CHALL.some(c=>members(c).some(o=>o.id===m.id)),pres:G.prs.id===m.id}})())`));
  assert.equal(r.pres, true); assert.equal(r.held, false, "no one holds a seat and the presidency");
});

test("BL-025: inactive laws referenced by open or queued proceedings survive other-state pruning", () => {
  const g = newGame("OH", "D", 95);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.S.AL;
    s.laws=[{id:90001,st:"struck",items:[]},{id:90002,st:"expired",items:[]},{id:90003,st:"active",items:[]},{id:90004,st:"repealed",items:[]},{id:90005,st:"struck",items:[]}];
    G.ct.cs=[{st:"appeal",refs:[["AL",90001]]},{st:"closed",refs:[["AL",90005]]}];
    G.ct.pend=[{src:"law",refs:[["AL",90002]]}];
    pruneOtherStateLaws();const first=s.laws.map(l=>l.id);
    G.ct.cs[0].st="closed";G.ct.pend=[];pruneOtherStateLaws();
    return{first,after:s.laws.map(l=>l.id)};
  })())`));
  assert.deepEqual(r.first,[90001,90002,90003]);
  assert.deepEqual(r.after,[90003]);
});
test("BL-025: an appeal can restore a provision previously struck in another state", () => {
  const g = newGame("OH", "D", 96);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.S.AL;
    const L={id:99001,st:"struck",items:[{p:{t:"sp",k:"inf",d:1},st:"void",was:"active",blk:[{c:999,m:"void"}]}]};
    s.laws=[L];const c={id:999,st:"appeal",refs:[["AL",99001]]};G.ct.cs=[c];G.ct.pend=[];
    pruneOtherStateLaws();ctSet(c,[0],"act");
    return{exists:s.laws.includes(L),law:L.st,item:L.items[0].st,blocks:L.items[0].blk.length};
  })())`));
  assert.deepEqual(r,{exists:true,law:"active",item:"active",blocks:0});
});
test("save roundtrip keeps the player's own seat record in every chamber (state senate seat has no st but carries dist and cls)", () => {
  for (const off of [0, 3, 4, 5]) {
    const g = newGame("OH", "D", 5); g.run("render=function(){}");
    g.run(`G.off=${off};syncSeat();G.me.nid=60;G.me.hi=2`); for (let i = 0; i < 4; i++) g.run("tick(1);G.inbox=[]");
    const seat = x => x.run("JSON.stringify(CHALL.flatMap(c=>members(c).filter(m=>m.P)))"), a = seat(g), txt = g.run("saveText()");
    const g2 = newGame("OH", "D", 9); g2.run("render=function(){}"); assert.equal(g2.run(`loadText(${JSON.stringify(txt)})`), true);
    assert.equal(seat(g2), a, "seat record for office " + off + " is unchanged by load"); assert.equal(g2.run("saveText()"), txt, "a second save is identical for office " + off);
  }
});
test("no two live bills in one chamber carry identical provisions, including bills waiting for the executive and bills sent over from the other chamber", () => {
  const g = newGame("OH", "D", 3); g.run("render=function(){}");
  const dups = () => JSON.parse(g.run(`JSON.stringify((()=>{const S=b=>JSON.stringify(((b.ver&&b.ver[b.ch])||b.p||[]).map(p=>{const q={...p};delete q.o;delete q.id;return JSON.stringify(Object.keys(q).sort().map(k=>[k,q[k]]))}).sort()),seen=new Map(),out=[];
    for(const b of G.bills){if(b.st=='dead'||b.st=='law'||!b.p||!b.p.length)continue;const k=b.ch+'|'+S(b),f=seen.get(k);if(f)out.push([f.id,b.id,f.st,b.st,b.ch]);else seen.set(k,b)}return out})())`));
  const all = []; for (let q = 0; q < 45; q++) { g.run("tick(1);G.inbox=[];G.cap=4"); all.push(...dups()); }
  assert.deepEqual(all, [], "duplicate live bills: " + JSON.stringify(all.slice(0, 3)));
});
test("BL-026: election prompts end with their election and run prompts end when office is held again", () => {
  const g = newGame("TX", "R", 118); g.run("render=function(){}"); g.run("G.off=-1;G.me.held=1");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const a=post('run',{key:'runA',yr:NEXTY(),t:'Supporters urge you to run again',dl:30}),b=post('run',{key:'runB',yr:NEXTY()+4,t:'later',dl:30}),c=(G.off=0,post('ask',{key:'enX',mid:1,sub:'endorse',yr:NEXTY(),t:'x wants your endorsement',dl:30}));G.off=-1;
    staleInbox();const s0=[a.st,b.st,c.st];G.n.q+=8;staleInbox();const s1=[a.st,b.st,c.st,a.res];G.off=0;staleInbox();return{s0,s1,s2:b.st,res:b.res}})())`));
  assert.deepEqual(r.s0, ["open", "open", "open"], "nothing ends while its election is ahead");
  assert.deepEqual(r.s1.slice(0, 3), ["expired", "open", "expired"]); assert.equal(r.s1[3], "That election has passed.");
  assert.equal(r.s2, "expired"); assert.equal(r.res, "You hold office again.");
});
test("a loaded game continues exactly like the game that was never saved, including members who moved up from the state senate (no undefined keys in records)", () => {
  const { determinism } = require("../tools/qa/play/determinism");
  const r = determinism({ strategy: "grassroots", st: "TX", pt: "R", sd: 4, quarters: 12 });
  assert.deepEqual(r.findings.map(f => f.check + ": " + f.actual.slice(0, 120)), []);
  const g = newGame("OH", "D", 5); g.run("render=function(){}");
  const k = JSON.parse(g.run(`JSON.stringify((()=>{const M=members('USH'),i=3,sen=G.sen.find(m=>!m.P);const o=Object.assign(sen,{st:undefined,dist:5,cls:2});seatIn(M,i,{w:o,from:{ch:'SS'}},{st:'OH',dist:7,cls:undefined,dl:.1},'USH');return Object.keys(M[i]).filter(k=>M[i][k]===undefined)})())`));
  assert.deepEqual(k, [], "no key keeps an undefined value");
});
test("nobody is both President and governor, and the governor of another state cannot run for this state's governorship", () => {
  const g = newGame("VT", "D", 161); g.run("render=function(){}");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const x=Object.values(G.sx.gv).map(id=>who(id)).find(m=>m&&m.p=='D');x.amb=1;const before={now:x.now,el:eligible(x,'gov')};
    setExec('pres',x,'defeated');const pid=G.prs.id;setExec('gov',G.prs,'defeated');return{before,pres:G.prs.id===x.id,govSame:G.gov.id===pid,gov:G.gov.nm!=null}})())`));
  assert.match(r.before.now, /^Governor of /); assert.equal(r.before.el, false, "a sitting governor of another state is not eligible for this state's governorship");
  assert.equal(r.pres, true); assert.equal(r.govSame, false, "the President was not also installed as governor"); assert.equal(r.gov, true);
});
test("BL-031b: two NPC bills that committees amend into the same text are merged (the later one is set aside)", () => {
  const g = newGame("OH", "D", 97); g.run("render=function(){};lbills=function(){}");
  const r = g.run(`(()=>{const m=members('SH').filter(x=>!x.P);const P=()=>[{t:'sp',k:'inf',d:77,o:1}];
   const a=mkB('Roads Act',P(),{id:m[0].id,p:m[0].p},h0(),G.bid++),b=mkB('Roads Act',[{t:'sp',k:'inf',d:99,o:1}],{id:m[1].id,p:m[1].p},h0(),G.bid++);
   fileBill(a,'SH',false);fileBill(b,'SH',false);G.bills.forEach(x=>{x.age=0});
   const before=[a.st,b.st];b.ver.SH=P();mergeTwins();return {before,a:a.st,b:b.st,why:b.why}})()`);
  assert.deepEqual(r.before, ["committee", "committee"]);
  assert.equal(r.a, "committee"); assert.equal(r.b, "dead"); assert.match(r.why, /Set aside/);
});
test("BL-031b: the player's own bill is never merged away", () => {
  const g = newGame("OH", "D", 98); g.run("render=function(){};lbills=function(){}");
  const st = g.run(`(()=>{const m=members('SH').find(x=>!x.P);const P=()=>[{t:'sp',k:'inf',d:77,o:1}];
   const a=mkB('Roads Act',P(),{id:m.id,p:m.p},h0(),G.bid++),b=mkB('My Roads Act',P(),G.me,h0(),G.bid++);fileBill(a,'SH',false);fileBill(b,'SH',false);mergeTwins();return [a.st,b.st]})()`);
  assert.deepEqual(st, ["committee", "committee"]);
});
test("BL-033: reintroducing a failed bill closes its prompt, files it once, and refuses an identical live twin (an amended text is allowed)", () => {
  const g = newGame("OH", "D", 99); g.run("render=function(){};lbills=function(){};G.cap=9;G.stf=3");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const P=[{t:'sp',k:'inf',d:44,o:1}];const b=mkB('Road Safety Act',P,G.me,h0(),G.bid++);fileBill(b,'SH',false);kill(b,'SH','Failed on the House floor: Yeas 30, Nays 60.');
   const it=G.inbox.find(i=>i.k=='fail'&&i.bill==b.id);const live=()=>G.bills.filter(x=>x.t=='Road Safety Act'&&x.st!='dead').length;const l0=live();
   inboxAct(it.id,'refile');const st1=it.st,l1=live(),res1=it.res;inboxAct(it.id,'refile');inboxAct(it.id,'refile');const l2=live();
   // the same failed bill again (a second prompt for the same text) must not file a twin of the live one
   const c=mkB('Road Safety Act',P.map(p=>({...p})),G.me,h0(),G.bid++);c.org='SH';c.b2=1;const msgBefore=G.bills.length;const out=refile(c);const twinAdded=G.bills.length-msgBefore;
   // an amended text is a different bill and is accepted
   const d=mkB('Road Safety Act',[{t:'sp',k:'inf',d:20,o:1}],G.me,h0(),G.bid++);d.org='SH';const out2=refile(d);
   return{l0,st1,l1,res1,l2,twin:out,twinAdded,amended:out2,after:G.bills.filter(x=>x.t=='Road Safety Act'&&x.st!='dead').length}})())`));
  assert.equal(r.l0, 0); assert.equal(r.st1, "done"); assert.equal(r.l1, 1); assert.match(r.res1, /reintroduced/); assert.equal(r.l2, 1, "later clicks and quarters never file it again");
  assert.match(r.twin, /already does exactly this/); assert.equal(r.twinAdded, 0, "no twin was filed");
  assert.match(r.amended, /reintroduced/); assert.equal(r.after, 2, "the amended version is a legitimate new bill");
});
test("BL-033: with no room in the schedule the prompt stays open and nothing is filed", () => {
  const g = newGame("OH", "D", 99); g.run("render=function(){};lbills=function(){}");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const b=mkB('Road Safety Act',[{t:'sp',k:'inf',d:44,o:1}],G.me,h0(),G.bid++);fileBill(b,'SH',false);kill(b,'SH','Failed on the House floor.');const it=G.inbox.find(i=>i.k=='fail'&&i.bill==b.id);G.fl=99;inboxAct(it.id,'refile');return{st:it.st,live:G.bills.filter(x=>x.t=='Road Safety Act'&&x.st!='dead').length}})())`));
  assert.equal(r.st, "open"); assert.equal(r.live, 0);
});
