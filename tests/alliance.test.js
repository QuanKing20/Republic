"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness");
const game = seed => { const g = newGame("OH", "D", seed); g.run("G.cap=9"); return g; };
const J = (g, code) => JSON.parse(g.run(`JSON.stringify((()=>{${code}})())`));

test("service: cumulative public service is never reset by a defeat; the uninterrupted stint (seniority) is", () => {
  const g = game(51);
  const r = J(g, `G.off=0;for(let i=0;i<16;i++){G.yrs+=.25;svTick()}const a=svPeek();G.off=-1;svTick();const b=svPeek();G.off=0;for(let i=0;i<4;i++){G.yrs+=.25;svTick()}const c=svPeek();return{a,b,c,my:G.me.yrs}`);
  assert.ok(r.a.tot >= 4 && r.a.run >= 4, "four years in: " + JSON.stringify(r.a));
  assert.equal(r.b.run, 0, "seniority starts over after a loss"); assert.ok(r.b.tot >= r.a.tot, "service history is kept: " + JSON.stringify(r.b));
  assert.ok(r.b.lq != null, "the defeat is dated"); assert.ok(r.c.tot >= r.a.tot + .9 && r.c.run >= .9 && r.c.run < 1.5, "a comeback adds to the career but starts a new stint: " + JSON.stringify(r.c));
});
test("the player's seniority grows with consecutive time in the chamber (it was stuck at 0)", () => {
  const g = game(52);
  const r = J(g, `G.off=0;for(let i=0;i<24;i++){svTick()}return{my:G.me.yrs}`);
  assert.equal(r.my, 6);
});
test("a former officeholder keeps part of their name recognition, fading with time out of office", () => {
  const g = game(53);
  const r = J(g, `G.off=0;for(let i=0;i<24;i++){svTick()}G.off=-1;G.me.nid=2;svTick();const a=G.me.nid;return{a,f0:svFloor({tot:24,gap:0}),f1:svFloor({tot:24,gap:12}),none:svFloor({tot:0,gap:0})}`);
  assert.ok(r.a >= 10, "a six-year member is still known: " + r.a); assert.ok(r.f1 < r.f0 && r.f1 > 0, "fades, not erased"); assert.equal(r.none, 0);
});
test("co-sponsorship: a supportive colleague signs on, an opposed one explains why not; each tie is a lasting memory and enactment strengthens it", () => {
  const g = game(54);
  const r = J(g, `const P=[{t:'sp',k:'inf',d:44,o:1}];const b=mkB('Road Safety Act',P,G.me,h0(),G.bid++);fileBill(b,'SH',false);b.st='committee';b.fin=b.p;b.rcl={ch:'SH',y:[],n:[],p:[],nv:[]};
   const C=cosCands(b);const ok=C.find(x=>x.ok),no=members('SH').filter(m=>!m.P).map(m=>({m,w:cosWill(m,b)})).find(x=>!x.w.ok);
   const rel0=relOf(ok.m);cosAsk(b.id,ok.m.id);const signed=b.cos.slice();const e=ok.m.mem.filter(x=>x.k=='ally');
   const nay=no?(cosAsk(b.id,no.m.id),b.cos.includes(no.m.id)):null;
   const vNo=V(ok.m,bv(b,P));G.bills=G.bills.filter(x=>x!==b);lawOf(b,false);const e2=ok.m.mem.filter(x=>x.k=='ally');
   return{n:C.length,signed,e:e.map(x=>x.w),rel:ok.m.rel-rel0,nay,e2:e2.map(x=>x.w),msg}`);
  assert.ok(r.n >= 1 && r.signed.length === 1); assert.deepEqual(r.e.length, 1); assert.ok(r.rel > 0, "the tie is felt");
  assert.equal(r.nay, false, "a colleague who cannot support it does not sign");
  assert.equal(r.e2.length, 2); assert.ok(r.e2[1] > r.e2[0], "a shared law is remembered more than the signature: " + r.e2);
});
test("co-sponsors enter the vote model: the signer votes for their bill, and their party colleagues take the cue", () => {
  const g = game(55);
  const r = J(g, `const P=[{t:'sp',k:'inf',d:44,o:1}];const b=mkB('Road Safety Act',P,G.me,h0(),G.bid++);fileBill(b,'SH',false);
   const M=members('SH').filter(m=>!m.P);const s=M[0],mate=M.find(m=>m.p==s.p&&m!==s),other=M.find(m=>m.p!=s.p);
   const bb=()=>bv(b,P),v0=[V(s,bb()),V(mate,bb()),V(other,bb())];b.cos=[s.id];const v1=[V(s,bb()),V(mate,bb()),V(other,bb())];
   const parts=[];V(mate,bb(),parts);return{d:v1.map((x,i)=>x-v0[i]),k:parts.map(p=>p[0]).filter(k=>/cosponsor/.test(k))}`);
  assert.ok(r.d[0] > .8, "the signer: " + r.d[0]); assert.ok(r.d[1] > 0 && r.d[1] <= .3, "same-party colleague: " + r.d[1]); assert.equal(r.d[2], 0, "the other party gets no cue from a signer who is not theirs");
  assert.deepEqual(r.k, ["cosponsors"]);
});
test("signing on to a colleague's bill from the other party costs a slot, builds a tie with the sponsor, raises the cross-party record and annoys your own leaders", () => {
  const g = game(56);
  const r = J(g, `const sp=members('SH').find(m=>!m.P&&m.p!=G.me.p);const b=mkB('Rival Act',[{t:'sp',k:'inf',d:20,o:1}],sp,h0(),G.bid++);fileBill(b,'SH',false);b.st='committee';
   const c0=G.cap;cosJoin(b.id);const A=G.me.al,ld=who(G.ld.SH[G.ld.SH.maj==G.me.p?'lead':'min']);
   return{cap:c0-G.cap,cos:b.cos,xp:A.xp,tie:sp.mem.filter(x=>x.k=='ally').length,slight:ld.mem.filter(x=>x.k=='slight'&&/other party/.test(x.t)).length,again:(cosJoin(b.id),b.cos.length)}`);
  assert.equal(r.cap, 1); assert.deepEqual(r.cos, [0]); assert.ok(r.xp > 0); assert.equal(r.tie, 1); assert.equal(r.slight, 1); assert.equal(r.again, 1, "no double signing");
});
test("mentorship: a junior member can ask a senior colleague; the mentor vouches for them with leaders every second meeting; the tie is long-lived", () => {
  const g = game(57);
  const r = J(g, `const c=mtCands();if(!c.length)return{none:1};const m=c[0].m;G.cap=9;let tries=0;while(!(G.me.al&&G.me.al.mt)&&tries<4){G.me.al=G.me.al||{xp:0,mt:null,pr:[],cs:[],mq:-9};G.me.al.mq=-9;mtAsk(m.id);G.n.q+=1;tries++;if(tries>0)break}
   const mt=G.me.al.mt,p=mtP(m);if(!mt){return{none:0,p,tries}}
   const before=(G.cm.SH.length);mtMeet();mtMeet();G.n.q++;mtMeet();G.n.q++;mtMeet();const mem=m.mem.filter(x=>x.k=='mentor');return{n:mt.n,mem:mem.length,vouched:mt.in.length,decayHL:HL.mentor,p}`);
  assert.equal(r.none, undefined, "a senior colleague of the same party exists");
  assert.ok(r.n >= 3); assert.ok(r.mem >= 3); assert.ok(r.vouched >= 1, "vouching reached a party leader or chair"); assert.equal(r.decayHL, 40);
});
test("a protégé: after years in the chamber a junior colleague asks for guidance; accepting costs a slot and creates a mentor tie", () => {
  const g = game(58);
  const r = J(g, `G.off=0;for(let i=0;i<28;i++){svTick()}for(let i=0;i<30&&!G.inbox.some(x=>x.sub=='mentee');i++){G.n.q++;wrTick()}const it=G.inbox.find(x=>x.sub=='mentee'&&x.st=='open');if(!it)return{none:1,yrs:G.me.yrs};
   const c0=G.cap,m=who(it.mid);inboxAct(it.id,'yes');return{ok:it.st,cap:c0-G.cap,pr:G.me.al.pr.length,mem:m.mem.filter(x=>x.k=='mentor').length}`);
  assert.equal(r.none, undefined, "an invitation arrives within seven years: " + JSON.stringify(r)); assert.equal(r.ok, "done"); assert.equal(r.cap, 1); assert.equal(r.pr, 1); assert.equal(r.mem, 1);
});
test("cross-party record: it helps in a competitive general election and costs in a partisan primary; a recent defeat is a visible drag that fades", () => {
  const g = game(59);
  const r = J(g, `G.me.al={xp:4,mt:null,pr:[],cs:[],mq:-9};const gen=wrTerms({k:'ush',ph:'gen',dl:3},1),prim=wrTerms({k:'ush',ph:'prim',dl:20},1),safe=wrTerms({k:'ush',ph:'gen',dl:25},1);
   G.me.sv={tot:30,run:0,gap:1,lq:G.n.q,d:1};const d0=wrTerms({k:'ush',ph:'gen',dl:3},1).find(x=>x[0]=='Recent defeat');G.n.q+=6;const d1=wrTerms({k:'ush',ph:'gen',dl:3},1).find(x=>x[0]=='Recent defeat');G.n.q+=8;const d2=wrTerms({k:'ush',ph:'gen',dl:3},1).find(x=>x[0]=='Recent defeat');
   return{gen:gen[0][1],prim:prim[0][1],safe:safe[0][1],d0:d0[1],d1:d1[1],d2:d2||null}`);
  assert.ok(r.gen > 0 && r.prim < 0 && r.safe < r.gen); assert.ok(r.d0 < r.d1 && r.d1 < 0, "fading: " + [r.d0, r.d1]); assert.equal(r.d2, null, "gone after three years");
});
test("allies endorse a run for higher office: the slate is made of colleagues who trust you, strengthens the Endorsements term, and is capped", () => {
  const g = game(60);
  const r = J(g, `const M=members('SH').filter(m=>!m.P&&m.p==G.me.p).slice(0,6);M.forEach(m=>remember(m,'ally',25,'worked together',0));const x=members('SH').find(m=>!m.P&&m.p!=G.me.p);remember(x,'ally',30,'worked together',0);
   const C={},s={end:0};const out=wrSlate(C,s);G.me.al=G.me.al||{xp:0,mt:null,pr:[],cs:[],mq:-9};const C2={},s2={end:0};const out2=wrSlate(C2,s2);return{n:out.length,end:s.end,n2:out2.length,end2:s2.end,xe:C2.xe||[],ae:C2.ae||[]}`);
  assert.equal(r.n, 0, "no alliances recorded, no slate"); assert.ok(r.n2 >= 3, "allies speak for you"); assert.ok(r.end2 > 0 && r.end2 <= .8); assert.equal(r.xe.length, 1, "one cross-party endorser");
});
test("the screens render: the Working relationships card and the co-sponsor panel show real state and escape names", () => {
  const g = game(61);
  const r = J(g, `G.off=0;for(let i=0;i<28;i++){svTick()}const b=mkB('Road Safety Act',[{t:'sp',k:'inf',d:44,o:1}],G.me,h0(),G.bid++);fileBill(b,'SH',false);b.st='committee';
   const c=cosCands(b)[0];c.m.nm='<i>X</i>';const h1=coH(b),w1=wrCard();cosAsk(b.id,c.m.id);const h2=coH(b);mtAsk(mtCands()[0].m.id);const w2=wrCard();
   const sp=members('SH').find(m=>!m.P&&m.p!=G.me.p);const o=mkB('Other Act',[{t:'sp',k:'inf',d:20,o:1}],sp,h0(),G.bid++);fileBill(o,'SH',false);o.st='committee';const h3=coH(o);
   return{h1,w1,h2,w2,h3}`);
  assert.match(r.h1, /Ask/); assert.doesNotMatch(r.h1, /<i>X<\/i>/); assert.match(r.h1, /&lt;i&gt;X/); assert.match(r.h2, /1 of 4/);
  assert.match(r.w1, /Service record/); assert.match(r.w1, /7 years in public office in all/); assert.match(r.w1, /Ask \(1 slot\)/);
  assert.match(r.h3, /Sign on as a co-sponsor/); assert.match(r.h3, /step across the aisle/);
});
test("a close tie grows slowly: repeated mentor meetings add less each time, and the cross-party record is capped", () => {
  const g = game(62);
  const r = J(g, `const c=mtCands();const m=c[0].m;G.me.al={xp:0,mt:{id:m.id,q:0,n:0,mq:-9,in:[]},pr:[],cs:[],mq:-9};const w=[];for(let i=0;i<10;i++){G.n.q++;G.cap=9;const n=m.mem.length;mtMeet();w.push(m.mem[m.mem.length-1].w)}
   G.me.al.xp=7.9;const b=mkB('Rival Act',[{t:'sp',k:'inf',d:20,o:1}],members('SH').find(x=>!x.P&&x.p!=G.me.p),h0(),G.bid++);fileBill(b,'SH',false);b.st='committee';G.cap=9;cosJoin(b.id);return{w,xp:G.me.al.xp}`);
  assert.ok(r.w[0] > r.w[9], "the first meeting counts most: " + r.w); assert.ok(r.w.every((x, i) => i == 0 || x <= r.w[i - 1] + 1e-9), "each one counts a little less: " + r.w); assert.equal(r.xp, 8);
});
test("winning an executive office installs the player themself, not a partial copy: live play and a reloaded save continue identically (independent playtest 01)", () => {
  const g = newGame("PA", "D", 271); g.run("render=function(){};G.cap=9");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{G.n.q=7;G.off=0;const C=buildContest('gov',2030);C.player=true;C.res={winner:G.me};C.seat=G.gov;const was=G.gov;applyContest(C,[]);
   const a={me:G.gov===G.me,off:G.off,tm:G.me.tm,gn:G.me.gn,keys:Object.keys(G.gov).length,old:was!==G.gov,gz:!!G.me.gz};
   const C2=buildContest('gov',2034);C2.player=true;C2.res={winner:G.me};C2.seat=G.me;applyContest(C2,[]);
   return{a,again:{me:G.gov===G.me,tm:G.me.tm,gn:G.me.gn}}})())`));
  assert.equal(r.a.me, true, "G.gov is the player"); assert.equal(r.a.off, 1); assert.equal(r.a.gn, 1); assert.ok(r.a.keys > 20, "the whole record: " + r.a.keys); assert.equal(r.again.me, true); assert.equal(r.again.tm, 2); assert.equal(r.again.gn, 2);
  const t = g.run("saveText()"); const ok = g.run("loadText(" + JSON.stringify(t) + ")"); assert.equal(ok, true);
  assert.equal(g.run("saveText()"), t, "a saved game reloads byte-identically: there is nothing for the loader to repair");
});
