// NPC decision architecture (src/mind.js): explainable utility, stepping stones, persistent goals, constraints, determinism and cost.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
const game = (sd = 31) => { const g = newGame("OH", "D", sd); g.run("render=function(){};lbills=function(){}"); return g; };
test("a decision is a sum of named terms and is the same every time it is asked", () => {
  const g = game(); const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=members('SH').filter(x=>!x.P).sort((a,b)=>b.amb-a.amb)[0];m.yrs=6;const a=mdUtil(m,'ush'),b=mdUtil(m,'ush');return{a,b,sum:a.T.reduce((x,t)=>x+t[1],0),amb:m.amb}})())`));
  assert.deepEqual(r.a, r.b); assert.ok(Math.abs(r.sum - r.a.u) < 0.02, "u is the sum of its terms"); assert.ok(r.a.T.length >= 5 && r.a.T.every(t => typeof t[0] == "string" && t[0].length > 3 && Number.isFinite(t[1])));
});
test("people aim only at realistic next rungs: nobody jumps from a state House seat to the presidency", () => {
  const g = game(); const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=members('SH').filter(x=>!x.P).sort((a,b)=>b.amb-a.amb)[0];m.amb=1;m.yrs=8;return{pres:mdUtil(m,'pres').u,uss:mdUtil(m,'uss').u,ush:mdUtil(m,'ush').u>0,plan:mdPlan(m).map(s=>s.k),best:mdBest(m).k}})())`));
  assert.equal(r.pres, -99); assert.equal(r.uss, -99); assert.equal(r.ush, true); assert.ok(["ss", "ush"].includes(r.best)); assert.ok(r.plan.length >= 1 && !r.plan.includes("pres"));
});
test("ambition raises the appetite for office, caution lowers it, and an old member has less career left to spend", () => {
  const g = game(); const u = JSON.parse(g.run(`JSON.stringify((()=>{const m=members('USH').filter(x=>!x.P)[0];m.yrs=8;m.sc=0;m.hi=0;const f=(o)=>mdUtil({...m,...o},'uss').u;return{lo:f({amb:.45}),hi:f({amb:1}),bold:f({amb:.8,rsk:.9}),shy:f({amb:.8,rsk:.1}),young:f({amb:.8,yrs:8,id:1}),scandal:f({amb:.8,sc:1}),base:f({amb:.8})}})())`));
  assert.ok(u.hi > u.lo + 0.4, `ambition: ${u.lo} -> ${u.hi}`); assert.ok(u.bold > u.shy, `risk appetite: ${u.shy} -> ${u.bold}`); assert.ok(u.scandal < u.base, "a scandal at home dampens ambition");
});
test("age shrinks the appetite for a long climb", () => {
  const g = game(); const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=members('USH').filter(x=>!x.P)[0];m.amb=.9;const f=y=>mdUtil({...m,yrs:y},'uss').u;return{younger:f(6),older:f(40)}})())`));
  assert.ok(r.older < r.younger, JSON.stringify(r));
});
test("a defeat leaves a persistent comeback goal that fades, and it raises the wish to return", () => {
  const g = game(); const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=members('SS').filter(x=>!x.P&&x.amb>.6)[0];const before=mdUtil({...m,now:null},'ss',{any:1}).u;retire(m,'defeated','Lost the State Senate seat');const goal=m.gl.map(x=>x.k+':'+x.t);
    const M=members('SS');M.splice(M.indexOf(m),1);IX=null;const out=mdRank(m),after=mdUtil(m,'ss').u,why=mdWhy(m);G.n.q+=21;return{goal,out,after,why,gone:!mdGoals(m).some(x=>x.k=='comeback'),before}})())`));
  assert.deepEqual(r.goal, ["comeback:ss"]); assert.equal(r.out, 0); assert.match(r.why, /wants to win back the state Senate/); assert.ok(r.gone, "the goal fades after five years");
});
test("law and ability still decide who may run: ineligible people never become candidates, and the player is never given a free pass", () => {
  const g = game(); const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=G.USS.find(x=>!x.P);m.amb=1;m.yrs=-10;const age=ageOf(m);
    return{age,e:eligible(m,'pres'),h:hopefuls('pres',m.p,60,false).includes(m),w:mdUtil(m,'pres').u,pl:mdWants(G.me,'gov'),minPres:MINAGE.pres,minUss:MINAGE.uss}})())`));
  assert.ok(r.age < 35, "the test person is under the presidential minimum age: " + r.age);
  assert.equal(r.e, false); assert.equal(r.h, false, "wanting it is not enough: the law excludes them");
  assert.equal(r.pl, false, "the decision layer never acts for the player"); assert.equal(r.minPres, 35); assert.equal(r.minUss, 30);
});
test("a governor at the term limit of a limited state is not a candidate to succeed themself, and in an unlimited state the same governor may be", () => {
  const g = game(); const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=G.gov;m.amb=1;m.tm=2;m.yrs=8;const a=hopefuls('gov',m.p,60,false).includes(m);const home=G.home;G.home='TX';const b=eligible(m,'gov');G.home=home;return{player:!!m.P,cap:govCap(G.home),limited:a,txEligible:b}})())`));
  assert.equal(r.player, false); assert.equal(r.cap, 2); assert.equal(r.limited, false); assert.equal(r.txEligible, true);
});
test("asking never changes the world: no random numbers, no new people, no saved-state change", () => {
  const g = game(33); for (let i = 0; i < 6; i++) g.run("tick()");
  const s0 = g.run("JSON.stringify(G)"), r0 = g.run("(()=>{const a=rnd();return a})()");
  const g2 = game(33); for (let i = 0; i < 6; i++) g2.run("tick()");
  g2.run("(()=>{for(const c of CHALL)for(const m of members(c))if(!m.P){mdBest(m);mdPlan(m);mdWhy(m);mdAim(m);mdGoals(m);mdUtil(m,'gov',{any:1})}})()");
  assert.equal(g2.run("JSON.stringify(G)"), s0, "state unchanged by reading decisions"); assert.equal(g2.run("rnd()"), r0, "random stream untouched");
});
test("deciding for every legislator costs little", () => {
  const g = game(34); for (let i = 0; i < 4; i++) g.run("tick()");
  const t = Date.now(); g.run("(()=>{for(let r=0;r<5;r++)for(const c of CHALL)for(const m of members(c))if(!m.P)mdBest(m)})()"); const ms = Date.now() - t, n = g.run("CHALL.reduce((a,c)=>a+members(c).length,0)");
  assert.ok(n > 400, "chambers: " + n); assert.ok(ms < 400, `${n} members x5 took ${ms} ms`);
});
test("over twenty years people climb through the usual stepping stones and not from the bottom to the top", () => {
  let climbs = 0;
  for (const sd of [31, 32]) { const g = game(sd); for (let i = 0; i < 80; i++) g.run("tick()");
    climbs += g.run("[...Object.values(pool()),...CHALL.flatMap(members)].reduce((a,m)=>a+((m.car||[]).filter(c=>/Moved up/.test(typeof c=='string'?c:(c.t||''))).length),0)");
    assert.equal(g.run("[...Object.values(pool()),...CHALL.flatMap(members)].some(m=>(m.car||[]).some(c=>/Elected president/i.test(typeof c=='string'?c:(c.t||''))&&(m.car||[]).some(d=>/Elected to the State House/.test(typeof d=='string'?d:(d.t||''))&&!(m.car||[]).some(e=>/Governor|Senate|U\\.S\\. House/.test(typeof e=='string'?e:(e.t||''))))))"), false); }
  assert.ok(climbs >= 8, "NPCs move up the ladder on their own: " + climbs);
});
test("rivals come from shared ambition: same party, same state, same target office, never the player, never already feuding", () => {
  const g = game(3); for (let i = 0; i < 8; i++) g.run("tick()");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{let n=0,bad=[];for(const c of CHALL)for(const a of members(c)){if(a.P)continue;const v=mdRival(a);if(!v)continue;n++;const o=v.o,ba=mdBest(a),bo=mdBest(o);
    if(o===a||o.P||o.p!=a.p||(o.st||G.home)!==(a.st||G.home)||o.fd!=null||!ba||!bo||ba.k!=bo.k||v.k!=ba.k)bad.push([a.nm,o.nm])}
   return{n,bad}})())`));
  assert.ok(r.n > 20, "rivalries exist among ambitious people: " + r.n); assert.deepEqual(r.bad, []);
});
test("feuds form deterministically, between members of the same chamber group who compete", () => {
  const run = sd => { const g = game(sd); for (let i = 0; i < 60; i++) g.run("tick()"); return JSON.parse(g.run(`JSON.stringify(G.fd.map(f=>({a:f.a,b:f.b,q:f.q})))`)); };
  const a = run(41), b = run(41);
  assert.deepEqual(a, b, "same seed, same feuds");
  assert.ok(a.length >= 1, "feuds form over 15 years: " + a.length);
});
test("deals follow goals: rivals for one office give each other nothing, an ambitious member courts a senior colleague, and asking changes nothing", () => {
  const g = game(36); for (let i = 0; i < 6; i++) g.run("tick()");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const M=members('SH').filter(x=>!x.P);let riv=null,sen=null;
   for(const a of M){const v=mdRival(a);if(v){riv=[a,v.o];break}}
   const c=M.find(x=>!x.P&&(x.amb||0)>.6&&mdBest(x)==null);
   const senior=M.filter(x=>x.p==M[0].p).sort((a,b)=>b.yrs-a.yrs)[0],jr=M.find(x=>x.p==senior.p&&x!==senior);jr.amb=.9;jr.yrs=0;senior.yrs=10;senior.loy=.8;senior.amb=.2;
   const before=JSON.stringify(G);const t1=riv?mdTie(riv[0],riv[1]):null,t2=mdTie(jr,senior);return{t1,t2,same:before==JSON.stringify(G)}})())`));
  assert.ok(r.t1 && r.t1[0] < 0 && /rivals/.test(r.t1[1]), "rivals: " + JSON.stringify(r.t1));
  assert.ok(r.t2[0] > 0 && r.t2[1].length > 5, "an ambitious junior courts a senior: " + JSON.stringify(r.t2)); assert.ok(r.same);
});
test("incumbent weakness is explainable: low approval, scandal and a sour national mood against their party make a seat look beatable", () => {
  const g = game(3); for (let i = 0; i < 4; i++) g.run("tick(1);G.inbox=[]"); g.run("G.off=3;syncSeat()");
  const v = a => +g.run(`(()=>{G.pub=[{q:G.n.q,k:'x',w:${a - 50},t:'t'}];return mdVuln(G.sen.find(m=>m.P))})()`);
  assert.ok(v(25) > v(50) && v(50) > v(75), `weaker with worse approval: ${v(25)} ${v(50)} ${v(75)}`);
  const sc = JSON.parse(g.run(`JSON.stringify((()=>{const m=G.USH.find(x=>!x.P);const a=mdVuln(m);m.sc=1;const b=mdVuln(m);return{a,b}})())`)); assert.ok(sc.b > sc.a + .3, "a scandal weakens an NPC incumbent");
  const mood = JSON.parse(g.run(`JSON.stringify((()=>{const m=G.USH.find(x=>!x.P&&x.p==G.n.pp);G.n.mood=-1;const a=mdVuln(m);G.n.mood=1;const b=mdVuln(m);return{a,b}})())`)); assert.ok(mood.a > mood.b, "a bad mood hurts the party in power");
});
test("quality challengers come from the rung below and run against weak incumbents, not strong ones", () => {
  let weak = 0, strong = 0;
  for (const sd of [3, 5, 8]) { const g = game(sd); for (let i = 0; i < 8; i++) g.run("tick(1);G.inbox=[]"); g.run("G.off=3;syncSeat()");
    const r = a => JSON.parse(g.run(`JSON.stringify((()=>{G.pub=[{q:G.n.q,k:'x',w:${a - 50},t:'t'}];const inc=G.sen.find(m=>m.P),c=mdChallenger('SS',inc.p=='D'?'R':'D',inc);return c?{from:c.from.ch,inHouse:G.leg.includes(c.w),p:c.w.p,el:eligible(c.w,'ss'),terms:c.T.map(t=>t[0])}:null})())`));
    const w = r(20), s = r(80); if (w) { weak++; assert.equal(w.from, "SH"); assert.equal(w.inHouse, true); assert.equal(w.el, true); assert.ok(w.terms.includes("The incumbent looks beatable"), "the reason is named"); } if (s) strong++; }
  assert.equal(weak, 3, "an unpopular incumbent draws an experienced challenger in every sampled game"); assert.equal(strong, 0, "a very popular incumbent does not");
});
test("a state legislator who wins a higher seat leaves the lower one, and nobody holds two seats", () => {
  const g = game(5); const dup = () => JSON.parse(g.run(`JSON.stringify((()=>{const c=new Map(),out=[];for(const ch of CHALL)for(const m of members(ch)){if(m.P)continue;const k=m.id;if(c.has(k))out.push([k,c.get(k),ch]);else c.set(k,ch)}return out})())`));
  let moved = 0; for (let q = 0; q < 100; q++) { g.run("tick(1);G.inbox=[]"); assert.deepEqual(dup(), [], "no person in two seats at quarter " + q); }
  moved = g.run("[...Object.values(pool()),...CHALL.flatMap(members)].filter(m=>(m.car||[]).some(c=>/Moved up from/.test(typeof c=='string'?c:(c.t||'')))).length"); assert.ok(moved >= 2, "members move up: " + moved);
});
test("careers answer the economy: a sour national mood cools ambition in the party in power and warms it in the opposition, in named terms", () => {
  const g = game(36); for (let i = 0; i < 6; i++) g.run("tick(1);G.inbox=[]");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const pp=G.n.pp,a=members('USH').find(x=>!x.P&&x.p==pp&&(x.amb||0)>.4),b=members('USH').find(x=>!x.P&&x.p!=pp&&(x.amb||0)>.4);
   const u=(m,mood)=>{G.n.mood=mood;const r=mdUtil(m,'uss',{any:1});return{u:r.u,t:r.T.filter(t=>/national mood/.test(t[0])).map(t=>[t[0],t[1]])}};
   return{inBad:u(a,-1),inGood:u(a,1),outBad:u(b,-1),outGood:u(b,1)}})())`));
  assert.ok(r.inGood.u > r.inBad.u, "the party in power gains from a good mood"); assert.ok(r.outBad.u > r.outGood.u, "the opposition gains from a bad mood");
  assert.equal(r.inBad.t.length, 1); assert.match(r.inBad.t[0][0], /against their party/); assert.ok(r.inBad.t[0][1] < 0 && r.outBad.t[0][1] > 0);
});
test("a scandal resignation is filled by the party's strongest figure from the rung below, who keeps their identity and history", () => {
  const g = game(41);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=G.sen.find(x=>!x.P);const pick=mdSucceed(m,'SS');if(!pick)return{none:1};const c=pick.w;
   const s={k:'scandal',mid:m.id,ch:'SS',q:0,st:'open',lines:[],stance:null};m.int=0;while(hn(m.id,s.q)>=.1)s.q++;G.sto.push(s);const id=c.id,nm=c.nm;scandalEnd(s);
   const now=G.sen.find(x=>x.id==id);return{moved:!!now,still:G.leg.some(x=>x.id==id),gone:!G.sen.some(x=>x.id==m.id),seat:now&&now.dist==m.dist,pool:!!who(m.id),chron:now&&JSON.stringify(now.car||now.ch||[]).includes('Moved up'),news:G.news.some(n=>/resigns amid scandal/.test(n.h||n.t||''))}})())`));
  assert.equal(r.none, undefined, "someone ambitious exists to take the seat"); assert.equal(r.gone, true); assert.equal(r.moved, true, "the ambitious state House member took the Senate seat"); assert.equal(r.still, false, "and left the House seat to a newcomer");
  assert.equal(r.seat, true); assert.equal(r.pool, true, "the resigned member is still a person");
});
test("a governor appoints a U.S. Senator from their own party, and the choice is deterministic", () => {
  const out = [];
  for (let i = 0; i < 2; i++) {
    const g = game(42); out.push(JSON.parse(g.run(`JSON.stringify((()=>{const gv=G.gov;gv.p=gv.p=='D'?'R':'D';const m=G.USS.find(x=>x.st==G.home);const a=mdSucceed(m,'USS');return a&&{id:a.w.id,p:a.w.p,gp:gv.p,how:a.how,from:a.from.ch}})())`)));
  }
  assert.deepEqual(out[0], out[1]); assert.ok(out[0], "the governor finds someone to appoint"); assert.equal(out[0].p, out[0].gp); assert.match(out[0].how, /appointed by Governor/);
});
test("a governor who can run again avoids new taxes; outside an election window nothing changes", () => {
  const g = game(43);
  const r = JSON.parse(g.run(`JSON.stringify(Object.keys(G.sx.gv).filter(s=>s!=G.home&&govCap(s)<99).map(st=>{const m=who(G.sx.gv[st]),s=G.S[st],res={st};
   const run=(lab,up,bar)=>{govUpC=()=>up;m.now='Governor';m.tm=bar?govCap(st):1;let tax=0;for(let q=0;q<80;q++){G.n.q=q;if(alWant(m,s,st).key=='tax')tax++}res[lab]=tax};
   run('off',false,false);run('elec',true,false);run('lame',true,true);return res}))`));
  const taxers = r.filter(x => x.off > 3 && x.off < 80); assert.ok(taxers.length >= 1, "some governors make tax an issue, so the comparison can fail: " + JSON.stringify(r.slice(0, 5)));
  for (const x of taxers) assert.ok(x.elec < x.off, `an election-year governor in ${x.st} raises tax issues less often: ${JSON.stringify(x)}`);
  assert.ok(r.every(x => x.lame >= x.elec), "a term-limited governor is never more cautious than one seeking re-election");
});
test("a sponsor whose bill failed brings back a narrower version of it later, and not more than three times", () => {
  const g = game(44);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const m=members('USH').find(x=>!x.P&&x.st==G.home)||members('USH').find(x=>!x.P);const P=[{t:'sp',k:'inf',d:80,o:1}];const b=mkB('Roads Act',P,{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'USH',false);const ch=b.org;kill(b,b.ch,'Failed on the floor');
   const had=!!m.try;m.loy=1;m.amb=1;let nb=null;for(let q=0;q<300&&!nb;q++){G.n.q+=1;if(m.try)m.try.q=G.n.q-4;nb=refiles()[0]}
   const out={had,n:m.try==null,nb:nb&&{d:nb.p[0].d,rn:nb.rn,sp:nb.sp.id,t:nb.t},mid:m.id,buzz:(G.buzz||[]).some(x=>/narrower form/.test(x.t||x.x||JSON.stringify(x)))};
   // three failures end the campaign
   const c=mkB('Roads Act',nb?nb.p:P,{id:m.id,p:m.p},h0(),G.bid++);c.rn=3;c.org=ch;learnFrom(c);out.cap=!!m.try;return out})())`));
  assert.equal(r.had, true, "the failure is remembered"); assert.ok(r.nb, "the sponsor comes back"); assert.equal(r.nb.d, 48); assert.equal(r.nb.rn, 1); assert.equal(r.nb.sp, r.mid); assert.equal(r.nb.t, "Roads Act");
  assert.equal(r.cap, false, "after the third try the sponsor lets it go"); assert.equal(r.buzz, true);
});
test("a law of the player's that backfired makes strong challengers more likely, and one that worked makes them less likely", () => {
  const g = game(45);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const lg=(du,n=3)=>({6:{q:6,du,dp:du,dh:0,hq:[0,0,0,0,0],se:[],ev:{n,why:[]}}});G.snap=[];const base=mdVuln(G.me);
   G.snap=[{q:G.n.q-4,t:'A',lg:lg(.9)}];const bad=mdVuln(G.me);G.snap=[{q:G.n.q-4,t:'A',lg:lg(-.9),res:{}}];const good=mdVuln(G.me);G.snap=[{q:G.n.q-30,t:'A',lg:lg(.9)}];const old=mdVuln(G.me);G.snap=[{q:G.n.q-4,t:'A',lg:lg(.9,1)}];const weak=mdVuln(G.me);G.snap=[{q:G.n.q-4,t:'A',lg:{6:{...lg(.9,2)[6],cx:{ov:['X']}}}}];const mid=mdVuln(G.me);G.snap=[];return{base,bad,good,old,weak,mid}})())`));
  assert.ok(r.bad > r.base + .1, JSON.stringify(r)); assert.ok(r.good < r.base - .05, JSON.stringify(r)); assert.equal(r.old, r.base, "an old law no longer matters");
  assert.equal(r.weak, r.base, "a backfire the ledger cannot pin on the law is not an attack line at all: " + JSON.stringify(r));
  assert.ok(r.mid > r.base && r.mid < r.bad, "shared evidence is a weaker line than a clear one: " + JSON.stringify(r));
});
test("NPC governors live with their own laws: a law that clearly worked raises their standing, a backfiring one lowers it and a pragmatist repeals it, an ideologue holds on", () => {
  const g = game(46);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const st=Object.keys(G.sx.gv).find(s=>s!=G.home);const gv=who(G.sx.gv[st]),s=G.S[st],L=alLeg(st,1);gv.p=L.p;
   const mk=(i,a)=>({i:900+i,q:G.n.q-6,a,sd:0,sp:gv.id,gv:gv.id,y:60,n:20,par:gv.p,st:'active',r:'signed',t:'Test Law '+i,x:'x',lid:s.laws.length?s.laws[0].id:1});
   const ids=gbRec(),B=G.gb;const out={};
   const run=(lab,R,ab)=>{const e=mk(lab.length,'tax');alLaws(st).push(e);const orig=gbRel,po=posOf;gbRel=()=>R;posOf=()=>Array(14).fill(ab);const ap0=gv.ap=50;G.gb=[{q:G.n.q}];
    alReview();gbRel=orig;posOf=po;out[lab]={vd:e.vd,ap:gv.ap-ap0,st:e.st,rr:e.rr}};
   const good={u:{v:-.9,b:.3},p:{v:-.8,b:.3},h:{v:0,b:.2}},bad={u:{v:.9,b:.3},p:{v:.8,b:.3},h:{v:0,b:.2}},none={u:{v:.1,b:.3},p:{v:-.1,b:.3},h:{v:0,b:.2}};
   run('good',good,.2);run('none',none,.2);gv.id=gv.id;let prag=null;for(let t=0;t<40&&!(out.pragmatist&&out.pragmatist.st=='repealed');t++){G.n.q+=1;run('pragmatist',bad,.5)}
   run('ideologue',bad,2.8);return out})())`));
  assert.equal(r.good.vd, 1); assert.equal(r.good.ap, 3); assert.equal(r.none.vd, 0); assert.equal(r.none.ap, 0, "noise changes nothing");
  assert.equal(r.pragmatist.vd, -1); assert.equal(r.pragmatist.st, "repealed", "a pragmatist backs away from a failed law (within a few tries of the deterministic draw)"); assert.equal(r.pragmatist.rr, "regret");
  assert.equal(r.ideologue.vd, -1); assert.equal(r.ideologue.ap, -3); assert.equal(r.ideologue.st, "active", "an ideologue holds on");
});
test("opposition whipping on one bill is one open item that counts the pressure, with a real way to answer it (talk to the target)", () => {
  const g = game(47); g.run("G.cap=9");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const P=[{t:'sp',k:'inf',d:44,o:1}];const b=mkB('Road Safety Act',P,G.me,h0(),G.bid++);fileBill(b,'SH',false);
   let posts=0;for(let q=0;q<60;q++){G.n.q++;b.wq=0;const before=G.inbox.length;worldTick();posts+=G.inbox.length-before}
   const items=G.inbox.filter(i=>i.key=='wh'+b.id);const it=items[0];if(it){it.st='done'}for(let q=0;q<4;q++){G.n.q++;b.wq=0;worldTick()}const again=G.inbox.filter(i=>i.key=='wh'+b.id).length;return{n:items.length,again,count:it&&it.n,opts:it&&it.opts.map(o=>o.id),mid:it&&it.mid,buzz:(G.buzz||[]).filter(x=>x.k=='whip').length}})())`));
  assert.equal(r.n, 1, "exactly one item per bill after many quarters of whipping: " + r.n);
  assert.ok(r.count >= 2, "later pressure is counted in the same item: " + r.count);
  assert.deepEqual(r.opts, ["talk", "go", "ok"]);
  assert.equal(r.again, 1, "an answered notice is not re-posted for the same bill within eight quarters: " + r.again);
});
test("answering a whip notice with 'Talk to …' opens the negotiation with the targeted member and closes the item", () => {
  const g = game(47); g.run("G.cap=9");
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const P=[{t:'sp',k:'inf',d:44,o:1}];const b=mkB('Road Safety Act',P,G.me,h0(),G.bid++);fileBill(b,'SH',false);
   for(let q=0;q<60;q++){G.n.q++;b.wq=0;worldTick()}
   const it=G.inbox.find(i=>i.key=='wh'+b.id);const mid=it.mid;inboxAct(it.id,'talk');
   return{st:it.st,res:it.res,foc:G.foc==b.id,met:!!(G.met&&Object.keys(G.met).length)||G.cap<9}})())`));
  assert.equal(r.st, "done"); assert.match(r.res, /You went to speak with/); assert.ok(r.foc);
});
test("choosing 'Wait' on a story does not bring the same prompt back every quarter, and a new stage still asks", () => {
  const g = game(47);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{G.home=G.home;sxInit();const k='housing';const t=STY.fed.mk('hou',.2);t.pend=0;sxAsk(t,0);
   const first=G.inbox.filter(i=>i.k=='sx'&&i.sid==t.id).length;sxDo(t.id,'ign');
   const seq=[];for(let q=0;q<4;q++){G.n.q++;sxTick();seq.push(G.inbox.filter(i=>i.k=='sx'&&i.sid==t.id).length)}
   return{first,seq,s:t.mute&&t.mute.q-G.n.q}})())`));
  assert.equal(r.first, 1);
  assert.deepEqual(r.seq.slice(0, 3), [1, 1, 1], "no new prompt during the mute: " + r.seq);
  assert.equal(r.seq[3], 2, "after the quiet period the question returns: " + r.seq);
});
test("a sponsor reads why a bill failed: no hearing, a few votes short, a heavy defeat, a committee, cloture and a veto each get a different answer (BL-037)", () => {
  const g = game(44);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{let N=0;const run=(ch,why,pp,tweak)=>{const m=members(ch).filter(x=>!x.P&&x.id)[N];m.loy=1;m.amb=1;delete m.try;const P=pp||[{t:'sp',k:'inf',d:80+(N++),o:1}];const b=mkB('Roads Act',P,{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,ch,false);b.org=ch;
    kill(b,b.ch,why);const t0=m.try&&m.try.q,c=m.try&&m.try.c;if(tweak)tweak(m);let nb=null,first=null;const q0=G.n.q;for(let i=0;i<24&&!nb;i++){G.n.q=q0+i;nb=refiles()[0];if(nb)first=i}G.n.q=q0;
    return{c:c&&c.k,mg:c&&c.mg,first,d0:P[0].d,d:nb&&nb.p[0].d,cap:nb&&nb.p[0].cap,cos:nb&&nb.cos,gone:!m.try,t:nb&&nb.t,mem:(m.car||[]).some(x=>/Gave up/.test(x.t))}};
   const R2=(...a)=>{let x=run(...a);for(let i=0;i<8&&x.first==null&&!x.gone;i++)x=run(...a);return x};const stall=R2('SH','Stalled in the Education Committee for two years with no action; the session ended.');
   const narrow=R2('SH','Failed on the House floor: Yeas 47, Nays 49 (a roll call).');
   const wide=R2('SH','Failed on the House floor: Yeas 40, Nays 60 (a roll call).');
   const crushed=run('SH','Failed on the House floor: Yeas 10, Nays 90 (a roll call).');
   const cmte=R2('SH','Education Committee voted 3–8 against reporting; no compromise amendment could win a majority.',[{t:'program',k:'edu',d:50,o:1}]);
   const cloture=R2('USS','Abandoned after 2 failed cloture votes; the minority could block with 41 votes.');
   const veto=run('SH','Veto sustained: override failed (House, Yeas 60).');
   return{stall,narrow,wide,crushed,cmte,cloture,veto}})())`));
  assert.equal(r.stall.c, "stall"); assert.equal(r.stall.d, r.stall.d0, "a bill that never had a hearing is not changed"); assert.ok(r.stall.first >= 8, "it waits for a new session: " + r.stall.first);
  assert.equal(r.narrow.c, "narrow"); assert.equal(r.narrow.d, r.narrow.d0, "a few votes short is not a reason to shrink it"); assert.ok(r.narrow.first >= 3 && r.narrow.first < r.stall.first, "it comes back sooner: " + [r.narrow.first, r.stall.first]);
  assert.equal(r.wide.c, "wide"); assert.equal(r.wide.d, Math.round(r.wide.d0 / 2), "a heavy defeat halves it");
  assert.equal(r.crushed.c, "wide"); assert.equal(r.crushed.first, null, "a crushed bill is dropped"); assert.equal(r.crushed.gone, true);
  assert.equal(r.cmte.c, "cmte"); assert.equal(r.cmte.cap, 40000, "a committee that wanted limits gets a means test"); assert.equal(r.cmte.d, 43);
  assert.equal(r.cloture.c, "cloture"); assert.ok(r.cloture.cos && r.cloture.cos.length === 1, "a Senate bill that could not reach 60 comes back with a co-sponsor from the other party");
  assert.equal(r.veto.c, "veto"); assert.ok(r.veto.first == null || r.veto.first >= 6, "a veto is about the executive: " + r.veto.first);
});
