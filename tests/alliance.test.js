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
  assert.equal(r.n, 0, "no alliances recorded, no slate"); assert.ok(r.n2 >= 3, "allies speak for you"); assert.equal(r.end2, .9, "five allies and a cross-party friend hit the cap"); assert.equal(r.xe.length, 1, "one cross-party endorser");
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
test("serving together leaves a lasting bond: leaving a chamber converts working ties into long-lived memories (the 84 -> 5 -> 0 collapse)", () => {
  const g = game(63);
  const r = J(g, `const M=members('SH').filter(m=>!m.P);const warm=M.slice(0,10);warm.forEach(m=>remember(m,'vote',14,'voted together',0));const cold=M[20];
   G.off=0;svTick();const before=warm.map(relPeek);G.off=4;G.me.sv.pc='SH';svTick();const after=warm.map(relPeek);
   const bondsN=warm.filter(m=>m.mem.some(e=>e.k=='bond')).length;const cb=cold.mem.some(e=>e.k=='bond');
   const L=m=>{G.n.q+=40;const v=relPeek(m);G.n.q-=40;return v};const later=warm.map(L);
   return{before,after,bondsN,cb,later,ally:warm.filter(m=>L(m)>=8).length}`);
  assert.equal(r.bondsN, 10, "everyone with a working tie gets a bond"); assert.equal(r.cb, false, "strangers do not");
  assert.ok(r.after.every((x, i) => x > r.before[i]), "the bond is added to the tie"); assert.ok(r.ally >= 8, "after ten years most are still supporters: " + r.ally + " " + r.later);
  const plain = J(g, `const m=members('SH').filter(m=>!m.P)[25];remember(m,'vote',14,'voted together',0);G.n.q+=40;const v=relPeek(m);G.n.q-=40;return{v}`);
  assert.ok(plain.v < 2, "without the bond the same tie is gone after ten years: " + plain.v);
});
test("a governor can keep the national network warm: ties list, call round and personal visits all take slots, saturate, and have cool-downs", () => {
  const g = game(64);
  const r = J(g, `G.off=1;G.cap=9;const T0=wrTies();const m=T0[0]&&T0[0].m;const gv=Object.keys(G.sx.gv).slice(0,4).map(s=>who(G.sx.gv[s]));gv.forEach(x=>remember(x,'ally',12,'x',0));members('USS').filter(x=>!x.P).slice(0,5).forEach(x=>remember(x,'bond',10,'x',0));
   const T=wrTies();const top=T[0].m,r0=relPeek(top);const c0=G.cap;wrReach(top.id);const r1=relPeek(top);const c1=G.cap;wrReach(top.id);const same=G.cap==c1;
   const rr=relPeek(T[1].m);wrRound();const afterRound=G.cap;wrRound();const twice=G.cap==afterRound;
   return{n:T.length,roles:[...new Set(T.map(x=>x.role))],gain:r1-r0,cost:c0-c1,same,roundCost:c1-afterRound,twice,gov:T.filter(x=>x.role=='gov').length,ldr:T.filter(x=>x.role=='ldr').length}`);
  assert.ok(r.n >= 6); assert.ok(r.gain > 0 && r.cost == 1, "a visit costs a slot and warms the tie: " + JSON.stringify(r)); assert.equal(r.same, true, "no second visit within a year"); assert.equal(r.roundCost, 1); assert.equal(r.twice, true); assert.ok(r.gov >= 3, "other governors are part of the network");
});
test("executives get network opportunities (they never received any): summit, delegation meeting, an old colleague asks for a campaign appearance; each has a real cost and effect", () => {
  const g = game(65);
  const r = J(g, `G.off=1;G.cap=9;const seen={};for(let q=0;q<60;q++){G.n.q+=1;G.inbox=G.inbox.filter(x=>x.st!='open'||!x.sub);wrAsk();for(const it of G.inbox.filter(i=>i.st=='open'&&['summit','deleg','stump'].includes(i.sub)))seen[it.sub]=(seen[it.sub]||0)+1}
   const items=G.inbox.filter(i=>i.st=='open'&&['summit','deleg','stump'].includes(i.sub));return{seen,n:items.length}`);
  assert.ok(Object.keys(r.seen).length >= 2, "a governor is offered more than one kind of opportunity: " + JSON.stringify(r.seen));
  const a = J(g, `G.off=1;G.cap=9;G.inbox=[];G.n.q+=7;Object.keys(G.sx.gv).slice(0,4).forEach(k=>remember(who(G.sx.gv[k]),'ally',9,'x',0));const T=wrTies().filter(x=>x.role=='gov'||x.role=='ldr');post('ask',{key:'smx',sub:'summit',t:'t',body:'b',opts:[{id:'yes',l:'y'},{id:'no',l:'n'}]});const it=G.inbox.find(i=>i.sub=='summit'&&i.st=='open');const c0=G.cap;const before=T.map(x=>relPeek(x.m));inboxAct(it.id,'yes');return{cap:c0-G.cap,st:it.st,gain:T.slice(0,5).map((x,i)=>relPeek(x.m)-before[i]).filter(x=>x>0).length}`);
  assert.equal(a.cap, 1); assert.equal(a.st, "done"); assert.ok(a.gain >= 1, "attending warms real ties");
});
test("the endorsement slate draws on every chamber and the governors, not only the chamber you sit in (a governor running for president had none)", () => {
  const g = game(66);
  const r = J(g, `G.off=1;G.me.al={xp:0,mt:null,pr:[],cs:[],mq:-9};const sen=members('USS').filter(m=>!m.P&&m.p==G.me.p).slice(0,3);sen.forEach(m=>remember(m,'bond',14,'x',0));
   const C={},s={end:0};const out=wrSlate(C,s);return{out,end:s.end,n:out.length}`);
  assert.ok(r.n >= 3, "senators and others speak for a governor: " + JSON.stringify(r)); assert.ok(r.end > 0 && r.end <= .9);
});
test("a broken promise reaches the people it touched, not the world: audience is bounded by how public it was, and made of colleagues, the injured person's circle, the other party's leaders and the player's rivals (BL-039)", () => {
  const g = game(70);
  const r = J(g, `const all=CHALL.flatMap(c=>members(c)).filter(m=>!m.P),N=all.length;const heard=()=>all.filter(m=>(m.mem||[]).some(e=>/heard that you broke/.test(e.t)));
   const m=members('SH').find(x=>!x.P&&x.p==G.me.p);const d1=mkDeal({k:'trade',by:'me',mid:m.id,bill:0,t:'vote for x',side:1});closeDeal(d1,false,'');const a=heard().length;
   all.forEach(x=>{x.mem=(x.mem||[]).filter(e=>!/heard that you broke/.test(e.t))});
   const d2=mkDeal({k:'pledge',by:'me',mid:0,cid:1,iss:'edu',t:'act on education for the district'});closeDeal(d2,false,'');const hs=heard();const b=hs.length;
   const lead=G.ld.SH,opp=hs.filter(x=>x.p!=G.me.p).length;const inHome=hs.filter(x=>x.st==G.home).length,chs=[...new Set(hs.map(x=>chOf(x)))];
   const w=hs.map(x=>x.mem.find(e=>/heard that you broke/.test(e.t)).w);
   return{N,a,b,opp,inHome,chs,wmin:Math.min(...w),wmax:Math.max(...w),priv:a<b}`);
  assert.ok(r.N > 600 && r.b <= 12 && r.b >= 3, "a public pledge reaches a dozen people at most, out of " + r.N + ": " + r.b);
  assert.ok(r.a <= 6, "a private vote trade stays among a handful: " + r.a); assert.ok(r.priv, "the more public promise travels further");
  assert.ok(r.opp >= 1, "the other party makes sure it is heard"); assert.ok(r.wmin <= -1.4 && r.wmax >= -4, "weights depend on closeness: " + r.wmin + " " + r.wmax);
});
test("running against your party's nominee angers the party's leaders and home-state members, not every member of the party (BL-039)", () => {
  const g = game(71);
  const r = J(g, `const all=CHALL.flatMap(c=>members(c)).filter(m=>!m.P&&m.p==G.me.p);const L=repDefect();const hit=all.filter(m=>(m.mem||[]).some(e=>/ran against their party/.test(e.t)));
   return{party:all.length,hit:hit.length,leaders:L.filter(x=>{const ld=G.ld[chOf(x.x)];return ld&&(ld.lead==x.x.id||ld.min==x.x.id)}).length,off:hit.filter(m=>m.st!=G.home&&!["SH","SS"].includes(chOf(m))&&!(G.ld[chOf(m)]&&(G.ld[chOf(m)].lead==m.id||G.ld[chOf(m)].min==m.id))).length}`);
  assert.ok(r.party > 300 && r.hit >= 6 && r.hit < r.party / 2, "a fraction of the party: " + JSON.stringify(r)); assert.equal(r.off, 0, "only leaders and home-state members"); assert.ok(r.leaders >= 2);
});
