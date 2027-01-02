"use strict";
// Answers that are a real choice: what a card says about a vote, a promise, an endorsement or a deal must match what the game then does, and what was promised must come back.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader(), J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const start = (st, pt, sd, how = "office") => { const g = load(); g.run(`MN.on=0;newGame({st:"${st}",pt:"${pt}",sd:${sd},nm:"QA",start:"${how}",age:44});G.intro=0`); return g; };
// A person who meets the card under test is looked for in several careers, so a change elsewhere in the world does not break the test.
const CAREERS = [["OH", "R", 3], ["OH", "R", 5], ["PA", "D", 11], ["GA", "R", 21], ["OH", "D", 5], ["NC", "R", 5]];
const next = "tick();if(G.en)G.en.seen=1";
const ALLBILLS = `()=>G.bills.filter(b=>b.sp.id>0&&b.ch==pch()&&["committee","calendar"].includes(b.st))`;

for (const c of [["PA", "D", 11], ["GA", "R", 21]]) test(`a vote called settled is settled, and only a close one is called close: ${c.slice(0, 2).join(" ")}`, () => {
  const O = []; // an idle member may lose the seat early, so careers are read until enough votes were announced
  for (let sd = c[2]; sd < c[2] + 8 && !(O.length >= 4 && O.some(o => o.k !== "close")); sd++) { const g = start(c[0], c[1], sd); g.run(`var ZW={},ZO=[],zp=post,zd=decisiveVote;post=function(k,o){if(k=="vote"&&o.bill){const b=G.bills.find(x=>x.id==o.bill);ZW[o.bill]={k:voteLook(b,o.ch,whipN(b,o.ch)).k,t:o.t,b:o.body,w:o.why}}return zp(k,o)};
   decisiveVote=function(M,b){const w=ZW[b.id];if(w){delete ZW[b.id];ZO.push({...w,y:M.filter(m=>!m.P&&m.v===1).length,need:Math.floor(M.length/2)+1})}return zd(M,b)}`);
  for (let q = 0; q < 30; q++) g.run(next); O.push(...J(g, "ZO")); }
  const S = O.filter(o => o.k !== "close"); assert.ok(O.length >= 4 && S.length >= 1, `${O.length} votes, ${S.length} settled`);
  for (const o of O) { assert.equal(/^Close vote/.test(o.t), o.k === "close", o.t); assert.match(o.b, o.k === "close" ? /your vote decides it|a few members changing their minds (?:would|could) flip it/ : o.k === "pass" ? /likely to pass without you/ : /likely to fail whatever you do/); }
  // the player's vote could not have changed any roll call that was said to be settled, and it went the way that was said
  for (const o of S) { if (o.k === "pass") assert.ok(o.y >= o.need, JSON.stringify(o)); else assert.ok(o.y < o.need - 1, JSON.stringify(o)); }
});

test("a promise on an issue already promised, or after broken promises, is worth less with voters, and the letter says so", () => {
  const g = start("OH", "R", 3); assert.equal(g.run(`plWorth("hou")`), .6);
  g.run(`mkDeal({k:"pledge",by:"me",mid:0,cid:G.con[0].id,iss:"hou",t:"act on housing",due:G.n.q+6})`);
  assert.equal(g.run(`plWorth("hou")`), 0); assert.equal(g.run(`plWorth("edu")`), .6); assert.match(g.run(`plSays("hou",G.con[0])`), /already have an open pledge.*gain nothing new/);
  g.run(`const d=G.dl[G.dl.length-1];closeDeal(d,false,"test")`); const w = g.run(`plWorth("edu")`); assert.ok(w > 0 && w < .6, String(w)); assert.match(g.run(`plSays("edu",G.con[0])`), /You broke your word once/);
});

test("a resident whose pledge was broken writes again, believes less, and silence then costs", () => {
  const g = start("OH", "R", 3), id = g.run(`G.con[1].id`);
  g.run(`G.sal={};mkDeal({k:"pledge",by:"me",mid:0,cid:${id},iss:G.con[1].iss,t:"act for them",due:G.n.q});G.n.q+=1;pledgesDue()`); assert.equal(g.run(`G.con[1].let`), 1);
  let it = null; for (let i = 0; i < 12 && !it; i++) { g.run(`G.inbox.forEach(i=>i.st="done");genCon()`); it = J(g, `G.inbox.find(i=>i.k=="con"&&i.st=="open"&&i.cid==${id})||null`); }
  assert.ok(it, "no second letter"); assert.match(it.t, /writes again$/); assert.match(it.opts[0].l, /^Promise again/); assert.match(it.why, /You broke a pledge to them/); assert.match(g.run(`optL(G.inbox.find(i=>i.id==${it.id}),{id:"ign",l:"x"})`), /had your word/); assert.ok(J(g, `chxNow("i:${it.id}:~").sure`).some(f => f.t === "pub" && f.w < 0), "leaving it unanswered costs the same as not replying");
  const m0 = g.run(`G.con[1].mood`); g.run(`var ZP=[],zq=pub;pub=function(k,w,t){ZP.push([k,w]);return zq(k,w,t)};var ZG=structuredClone(G);inboxAct(${it.id},"pledge")`);
  assert.ok(g.run(`G.con[1].mood`) - m0 < .5); assert.deepEqual(J(g, "ZP"), [], "a second promise is not news to voters");
  g.run(`G=ZG;ZP=[];inboxAct(${it.id},"ign")`); assert.ok(g.run(`G.con[1].mood`) <= m0 - .9); assert.deepEqual(J(g, "ZP").map(x => x[0]), ["silence"]);
});

test("a promised vote is heard by the groups and the leader the card names, and an honest no costs less when they knew you were against it", () => {
  let found = 0, plain = 0;
  for (const [i, c] of [["PA", "D", 11], ["GA", "R", 21], ["OH", "R", 3], ["NC", "R", 5], ["OH", "D", 5], ["PA", "D", 12]].entries()) { if (i > 2 && found >= 5 && plain >= 3) break; /* how often the player opposes an open bill is chance, so after the first three, careers are read until enough were seen; every case read must hold */ const g = start(...c);
    for (let q = 0; q < 14; q++) { g.run(next);
      for (const id of J(g, `(${ALLBILLS})().map(b=>b.id)`)) {
        const r = J(g, `(()=>{const b=G.bills.find(x=>x.id==${id}),m=who(b.sp.id);if(!m)return null;const A=voteGrps(b).a,[L,d]=leadSays(b,b.ch),t=voteMind(b,b.ch),own=V(G.me,bv(b,b.ver[b.ch]||b.p)),run=o=>{const K=G;G=structuredClone(G);try{const it=post("ask",{key:"zz"+b.id,mid:m.id,bill:b.id,ch:b.ch,sub:"trade",t:"x",body:"x",dl:2,opts:[{id:"yes",l:"y"},{id:"no",l:"n"}]});const g0=A.map(g=>G.grp[g].rel),l0=L&&who(L.id).mem.length;inboxAct(it.id,o);const mm=who(m.id).mem.slice(-1)[0];return{g:A.map((g,i)=>G.grp[g].rel-g0[i]),l:L?who(L.id).mem.length-l0:0,w:mm.w}}finally{G=K}};return{A:A.map(GNAME),d,ln:L&&L.nm,t,own,y:run("yes"),n:run("no"),sp:L&&L.id==m.id}})()`);
        if (!r) continue; for (const a of r.A.slice(0, 3)) assert.ok(r.t.includes(a.replace(/^The /, "")), r.t); if (r.d) assert.ok(r.t.includes(r.ln));
        if (r.A.length) { found++; assert.ok(r.y.g.some(x => x < 0), JSON.stringify(r)); } if (r.d < 0) assert.ok(r.y.l >= 1);
        /* the person's temper scales what they feel, so the two sizes are compared as bands */ if (r.own < -.2) { plain++; assert.ok(r.n.w < 0 && r.n.w >= -.8, String(r.n.w)); } else assert.ok(r.n.w <= -.85, String(r.n.w)); } } }
  assert.ok(found >= 5 && plain >= 3, `${found} ${plain}`);
});

test("an endorsement has another side: the rival can be backed instead, and the other party costs you at home", () => {
  let g, done = 0; for (const c of CAREERS) { if (done) break; g = start(...c);
  for (let q = 0; q < 24 && !done; q++) { g.run(next);
    const it = J(g, `G.inbox.find(i=>i.sub=="endorse"&&i.st=="open"&&i.rv)||null`); if (!it) continue; done = 1;
    assert.ok(it.body.includes(g.run(`who(${it.rv}).nm`))); assert.ok(it.opts.some(o => o.id === "riv"));
    const run = o => J(g, `(()=>{const K=G;G=structuredClone(G);try{const a=who(${it.mid}).mem.length,b=who(${it.rv}).mem.length;inboxAct(${it.id},"${o}");return{a:who(${it.mid}).mem.slice(a).map(e=>Math.sign(e.w)),b:who(${it.rv}).mem.slice(b).map(e=>Math.sign(e.w)),d:G.dl.filter(d=>d.k=="endorse"&&d.st=="open").map(d=>d.mid)}}finally{G=K}})()`);
    const y = run("yes"), r = run("riv"), n = run("no"); assert.deepEqual([y.a, y.b, y.d.includes(it.mid)], [[1], [-1], true]); assert.deepEqual([r.a, r.b, r.d.includes(it.rv)], [[-1], [1], true]); assert.deepEqual([n.a, n.b], [[-1], [1]]); } }
  assert.ok(done, "no contested endorsement in six careers"); g = start("OH", "R", 3);
  const x = J(g, `(()=>{const m=members("SH").find(m=>m.p=="D"),ZP=[],k=pub;pub=(a,w)=>ZP.push([a,w]);try{const e=endorseMinds(m),L=myLeader("SH"),n=L.mem.length;G.me.dl=-20;endorseHeard(m,null);G.me.dl=20;endorseHeard(m,null);return{c:e.cross,L:L&&L.p,n:L.mem.length-n,ZP,s:endorseSays(m)}}finally{pub=k}})()`);
  assert.deepEqual([x.c, x.L], [true, "R"]); assert.ok(x.ZP[0][1] < 0 && x.ZP[1][1] > 0); assert.match(x.s, /other party/);
});

test("only a governor spends the state's money on a plant agreement", () => {
  for (const off of [0, 1]) { const g = start("NC", "R", 5); g.run(`if(${off}){G.off=1;syncSeat();setExec("gov",G.me)}`); g.run(next);
    const r = J(g, `(()=>{G.cap=4;const s=sxRng(()=>{const j=enStart(G.S[G.home],"gas",.6,"util","demand");j.opp=.5;const s=STY.plant.mk(j.id);sxAsk(s,0);return s}),r=G.S[G.home].res,j=enHome().pj.find(x=>x.id==s.d.jid),c=j.cost;sxDo(s.id,"meet");return{res:G.S[G.home].res-r,up:j.cost/c,t:s.act[0].r}})()`);
    assert.equal(r.res < 0, !!off); assert.ok(r.up > 1.01); assert.match(r.t, off ? /The state pays/ : /The utility pays for it/); }
});

test("contracting scandals come one at a time and are not copies", () => {
  const S = []; for (const c of [["OH", "R", 3], ["TX", "D", 9]]) { const g = start(...c); let L = [];
    for (let q = 0; q < 44; q++) { g.run(next); L = L.concat(J(g, `sxOpen().filter(s=>s.k=="cor").map(s=>({id:s.id,q:s.q,l:s.d.loss,w:s.d.wh}))`)); assert.ok(J(g, `sxOpen().filter(s=>s.k=="cor").length`) <= 1); }
    const U = [...new Map(L.map(x => [x.id, x])).values()]; U.forEach((x, i) => { assert.ok(x.w); if (i) assert.ok(x.q - U[i - 1].q >= 10); }); assert.equal(new Set(U.map(x => x.w)).size, U.length, "never the same purchase twice: " + JSON.stringify(U)); assert.ok(new Set(U.map(x => x.l)).size >= U.length - 1, "two of five may cost the same by chance, never more"); S.push(U.length); }
  assert.ok(S.reduce((a, b) => a + b) >= 2, S.join());
  // the sum differs from one department to the next, for the same state in the same quarter
  const g = start("OH", "R", 3), L = J(g, `(()=>{const K=G;G=structuredClone(G);try{return sxRng(()=>G.ex.ag.S.filter(headOf).slice(0,6).map(a=>STY.cor.mk("S",a,headOf(a)).d.loss))}finally{G=K}})()`);
  assert.ok(L.length >= 4 && new Set(L).size >= L.length - 1 && Math.max(...L) > 1.5 * Math.min(...L), L.join());
});

test("someone from the neighborhood meeting comes back the next quarter, whatever you did", () => {
  const seen = {};
  for (const [oid, sd] of [["me", 3], ["me", 8], ["me", 12], ["ign", 4], ["send", 5]]) { const g = start("OH", "D", sd, "organizer");
    g.run(`${next};G.me.oo.org=14;crewS();sxOpen().filter(s=>s.k=="crw").forEach(s=>s.open=0);G.cap=4;sxRng(()=>{const c=G.me.crew;c.ld=[crewMk("vet","door")];c.riv=null;const d={kd:"fight",pk:"hou"},t=sxMake("crw",G.home,{},d,crewWhy(d));d.tt=crewTitle(t);sxAsk(t,0);t.zz=1})`);
    // reading the card must not schedule anything
    const id = g.run(`sxOpen().find(s=>s.zz).id`); g.run(`chxNow("s:${id}:${oid}")`); assert.ok(!g.run(`!!G.me.crew.fu`));
    const cap = g.run("G.cap"); g.run("G.cap=0"); if (oid === "me") { g.run(`sxDo(${id},"me")`); assert.ok(!g.run(`!!G.me.crew.fu`), "a refusal schedules nothing"); } g.run(`G.cap=${cap}`);
    g.run(`sxDo(${id},"${oid}")`); assert.ok(g.run(`!!G.me.crew.fu`)); g.run("G=JSON.parse(JSON.stringify(G))"); g.run(next);
    const b = J(g, `(()=>{const s=sxOpen().find(s=>s.k=="crw"&&s.d.kd=="back");return s?{id:s.id,ok:s.d.ok,n:s.d.vol.m.nm,t:sxAskOf(s).t,b:sxAskOf(s).body,o:sxAskOf(s).opts.filter(o=>!o.lock).map(o=>o.id)}:null})()`);
    assert.ok(b, `${oid} ${sd}: nobody came back`); assert.ok(b.b.includes(b.n) && b.o.length >= 2); assert.doesNotMatch(b.b + b.t, /undefined|former official/); if (oid === "ign") assert.equal(b.ok, 0); seen[b.ok] = 1;
    if (b.o.includes("brun")) { g.run(`sxDo(${b.id},"brun")`); assert.ok(J(g, `G.me.crew.ld.map(l=>l.m.nm)`).includes(b.n)); } else { g.run(`G.cap=4;sxDo(${b.id},"${b.ok ? "bstr" : "bans"}")`); assert.ok(!g.run(`G.sx.st.some(s=>s.id==${b.id}&&s.open)`)); } }
  assert.ok(seen[0] && seen[1], "both a pleased and a let-down neighbor were seen");
});

test("the word for a chance matches the chance: casework, stuck cases, projects and the party's backing", () => {
  const band = p => p <= .1 ? 1 : p <= .35 ? 2 : p < .65 ? 3 : p < .9 ? 4 : 5; let cases = 0;
  const g = start("OH", "R", 3); g.run(next);
  for (const stf of [0, 1, 2, 3]) for (const sd of [1, 2, 3]) { const id = g.run(`G.inbox.forEach(i=>i.st="done");G.stf=${stf};G.bud=50;G.cap=4;R=${sd * 7919};post("con",{key:"zz${stf}${sd}",cid:G.con[${sd}].id,t:"x",body:"x",dl:3,opts:[{id:"help",l:"h"},{id:"ign",l:"i"}]}).id`);
    const lv = J(g, `chxNow("i:${id}:help").aim.lv`), p = Math.min(1, .5 + .12 * stf); assert.equal(lv, band(p), `staff ${stf}: ${p}`); cases++; }
  assert.equal(cases, 12); assert.equal(g.run("CXO"), null, "nothing is noted in the real game");
  // the same count of tries must not turn an even chance into "unlikely", and a lopsided one still gets its word
  assert.equal(g.run(`cxaLevel(0,1,[1,1,1,1,1,0,0,0,0,0,0,0])`), 3); assert.equal(g.run(`cxaLevel(0,1,[0,0,0,0,0,0,0,0,0,0,0,0])`), 1); assert.equal(g.run(`cxaLevel(0,0,[0,0,0,0,0])`), 0); assert.equal(g.run(`cxaLevel(0,1,[.45,.45,.45,.45,.45])`), 3);
  // sampling: an even question asked many times is called unlikely or likely only rarely
  const bad = g.run(`(()=>{let bad=0;for(let t=0;t<400;t++){const f=[];while(cxaMore(0,1,f))f.push(hn(t+1,f.length+.5)<.47?1:0);if(cxaLevel(0,1,f)!=3)bad++}return bad/400})()`); assert.ok(bad < .2, `${bad} of even questions got a lopsided word`);
});

test("a price is never folded away behind the gains, and a swap is offered only with a bill to swap for", () => {
  let g = start("OH", "R", 3), n = 0, tr = 0, sw = 0;
  assert.deepEqual(J(g, `chxTop([{t:"who",w:3},{t:"deal",w:0},{t:"grp",w:-1},{t:"who",w:-2}],2).map(f=>f.w)`), [3, 0, -1]); assert.equal(g.run(`chxTop([{t:"who",w:-3},{t:"deal",w:0},{t:"grp",w:-1}],2).length`), 2);
  for (const c of CAREERS) { if (n && tr) break; g = start(...c); for (let q = 0; q < 26; q++) { g.run(next);
    for (const it of J(g, `G.inbox.filter(i=>i.st=="open"&&i.sub=="trade"&&!i.ob&&i.q==G.n.q)`)) { tr++; const has = g.run(`G.bills.some(b=>b.sp.id==0&&b.st!="dead"&&b.st!="law"&&b.ch==pch())`), s = it.opts.some(o => o.id === "swap"); if (s) sw++; if (!has) assert.ok(!s && !/swap/.test(it.why)); }
    for (const it of J(g, `G.inbox.filter(i=>i.st=="open"&&i.sub=="endorse"&&i.rv)`)) { const h = g.run(`chxBodyH(chxNow("i:${it.id}:yes"),"x")`).split("<details")[0]; n++; assert.ok(h.includes(g.run(`who(${it.rv}).nm`)), h); } } }
  assert.ok(n >= 1 && tr >= 1, `${n} ${tr}`);
});

test("out of office the desk asks once a year for a plan, the plan works every quarter, and a change makes it ask again", () => {
  const g = start("PA", "D", 21); g.run(`G.off=-1;G.run="none";G.me.held=1;syncSeat();oo()`);
  const S = () => J(g, `(()=>{const s=sxOpen().find(x=>x.k=="out");return s?{k:sxStatus(s).k,p:s.plan||"",nw:s.nw||"",cap:G.cap,open:!!(sxStatus(s).a),mail:G.inbox.some(i=>i.st=="open"&&i.k=="sx"&&i.sid==s.id),org:G.me.oo.org}:null})()`);
  g.run(next); let s = S(); assert.equal(s.k, "decide"); assert.ok(s.mail);
  g.run(`sxDo(sxOpen().find(x=>x.k=="out").id,"party")`); assert.equal(S().p, "party"); const org = S().org;
  let quiet = 0; for (let q = 0; q < 3; q++) { g.run(next); s = S(); if (s.k === "read") { quiet++; assert.ok(!s.mail && s.open, "no card, desk open"); assert.equal(s.cap, 3, "the plan took one slot"); } }
  assert.equal(quiet, 3); assert.ok(S().org > org, "the plan did its work");
  g.run(`G.me.lost=(G.me.lost||0)+1`); g.run(next); s = S(); assert.equal(s.k, "decide"); assert.match(s.nw, /lost another race/);
  g.run(`sxDo(sxOpen().find(x=>x.k=="out").id,"paper")`); g.run(next); assert.equal(S().k, "read"); g.run(`sxDo(sxOpen().find(x=>x.k=="out").id,"replan")`); assert.equal(S().k, "decide"); assert.equal(S().p, "");
});

test("an endorsement helps in the primary and a lost race is settled as lost, not as nothing", () => {
  const g = start("OH", "D", 3), r = J(g, `(()=>{const m=members("SH").find(x=>!x.P&&x.p==G.me.p&&mdBest(x)),n0=nomLine(m);mkDeal({k:"endorse",by:"me",mid:m.id,yr:Y0(),fromOffice:m.now||"",fromMove:m.mv??null,t:"x"});const n1=nomLine(m),d=G.dl[0].mid===m.id?G.dl[0]:G.dl.find(d=>d.mid===m.id);d.ran="prim";const p0=(G.pub||[]).length;endorseSettle(Y0()+1);return{up:n1/n0,st:d.st,why:d.why,pub:G.pub.length-p0,own:endorseStake(m)}})()`);
  assert.ok(Math.abs(r.up - 1.25) < 1e-9); assert.equal(r.st, "lost"); assert.match(r.why, /lost the primary/); assert.equal(r.pub, 1); assert.match(r.own, /(a fair chance in the \d{4} election|still a long shot)\. A win puts/);
});

test("the press can break a confidence, and the department remembers", () => {
  const g = start("OH", "D", 5), r = J(g, `(()=>{const out=[];for(let i=0;i<14;i++){let s;sxRng(()=>{s=STY.con.mk("S",G.ex.ag.S[i%4]);sxAsk(s,0)});const c=who(s.cast.c.id),a=agOf("S",s.d.aid),t=sxAskOf(s).body,pv=conPriv(c);G.cap=4;sxDo(s.id,"press");out.push({pv,said:/keep this out of the papers/.test(t),bad:c.mem.some(e=>/asked you not to/.test(e.t)),sore:conSore(a)});s.open=0}return out})()`);
  assert.ok(r.some(x => x.pv) && r.some(x => !x.pv)); for (const x of r) { assert.equal(x.said, x.pv); assert.equal(x.bad, x.pv); assert.ok(x.sore); }
});

test("a legislator's stand moves the state's offer, and changing sides is quoted back", () => {
  const g = start("OH", "D", 5), r = J(g, `(()=>{const f=p=>siteBid({pos:p,jobs:1000},100);G.me.ssd=null;const d={};siteStand(d,"opp");const n=G.pub.length;G.n.q+=4;const past=sitePast();siteStand({},"back");return{o:f("opp"),n:f(null),b:f("back"),flip:G.pub.length-n,t:G.pub[0].t,past}})()`);
  assert.deepEqual([r.o, r.n, r.b], [40, 100, 122]); assert.equal(r.flip, 1); assert.match(r.t, /corporate welfare/); assert.match(r.past, /In 20\d\d you called deals like this corporate welfare/);
});

test("a plant search says who is in front and why, and the law it offers really closes part of the gap", () => {
  const g = start("PA", "D", 5); g.run("for(let i=0;i<4;i++)tick()"); let way = 0, front = 0, bill = 0;
  for (let i = 0; i < 40; i++) { const r = J(g, `(()=>{const b=sxNewBiz(Object.keys(G.S)[${i}],[1,3,5,7][${i}%4]),s=sxRng(()=>STY.site.mk(b));if(!s.d.fin.includes(G.home)||s.sc!=G.home){s.open=0;return null}sxRng(()=>sxAsk(s,0));
    const a=sxStatus(s).a,w=siteWhy(s),o=a.opts.find(o=>o.id=="bill"),z=G.S[G.home];let up=null;if(o){const c=sxSite(G.home,b,0,s.d.jobs),e=structuredClone(z);for(const p of parse(w.fix,z).P)ap(z,p,1);up=sxSite(G.home,b,0,s.d.jobs)-c;G.S[G.home]=e}s.open=0;return{gap:w.gap,body:a.body,o:!!o,fix:w.fix,up,top:sn(w.top)}})()`);
    if (!r) continue; assert.doesNotMatch(r.body, /degree/);
    if (r.gap > .03) { way++; assert.ok(r.body.includes(`In the way: ${r.top} is in front`)); assert.match(r.body, /Money alone would have to be about \$/); assert.ok(r.o, "a way to act"); bill++; assert.ok(r.up > .02, r.fix + " " + r.up); } else { front++; assert.match(r.body, /Where it stands: Pennsylvania is/); assert.ok(!r.o); } }
  assert.ok(way >= 3 && front >= 1 && bill >= 3, `${way} ${front}`);
});

test("out of office only four fitting choices are shown, none of them locked, and the rest are one click away", () => {
  const g = start("PA", "D", 21); g.run(`G.off=-1;G.run="none";G.me.held=1;syncSeat();oo()`); g.run(next);
  const r = J(g, `(()=>{const s=sxOpen().find(x=>x.k=="out"),a=sxStatus(s).a,h=sxOptsH(s,a),F=[...ooFour(a.opts)];return{F,lock:a.opts.filter(o=>o.lock).map(o=>o.id),all:a.opts.map(o=>o.id),h}})()`);
  assert.equal(r.F.length, 4); for (const id of r.F) assert.ok(!r.lock.includes(id)); const [top, rest] = r.h.split('<details class="ox-more"');
  for (const id of r.F) assert.ok(top.includes(`'${id}'`)); for (const id of r.all) assert.ok(r.h.includes(`'${id}'`) || r.lock.includes(id), id); assert.match(rest, /Other ways to spend the time/);
});

test("a promised vote costs you the colleague who is counting against the bill", () => {
  let n = 0; for (const c of CAREERS) { if (n) break; const g = start(...c);
  for (let q = 0; q < 26 && !n; q++) { g.run(next); for (const it of J(g, `G.inbox.filter(i=>i.st=="open"&&i.sub=="trade"&&!i.ob&&i.op&&i.q==G.n.q)`)) { n++;
    assert.ok(it.body.includes(g.run(`who(${it.op}).nm`) + " (")); const no = J(g, `(()=>{const c=chxNow("i:${it.id}:no");return (c.sure||[]).filter(f=>f.id==${it.op}).map(f=>f.w)})()`); assert.ok(no.length && no[0] > 0, "staying out is what they asked for");
    const r = J(g, `(()=>{const m=who(${it.op}),b=G.bills.find(x=>x.id==${it.bill}),v=V(m,bv(b,b.ver[b.ch]||b.p)),r0=m.rel;inboxAct(${it.id},"yes");return{v,mem:m.mem.some(e=>/asked you to stay out/.test(e.t)),hurt:relOf(m)<r0}})()`); assert.ok(r.v < 0 && r.mem); } } }
  assert.ok(n >= 1);
});

test("new plants are as large, and cost as much a job, as real ones in the source", () => {
  const g = start("OH", "D", 5), t = require("node:fs").readFileSync("docs/research/plant-deals.md", "utf8"); assert.match(t, /average 1,487 and median 810/); assert.match(t, /median \$65,678/); assert.match(t, /Opened 2026-12-28/);
  const L = J(g, "Array.from({length:2000},(_,i)=>siteJobs((i+.5)/2000))"), mean = L.reduce((a, b) => a + b) / L.length; assert.equal(L[1000], 810); assert.ok(mean > 1250 && mean < 1600, String(mean)); assert.ok(L[0] >= 150 && L[1999] <= 8000);
  const S = J(g, "SITE$"); assert.ok(S.bid < 65678 && S.max > 65678 && S.max < 119972); const mid = S.low + S.amb * .5; assert.ok(mid > 40000 && mid < 66000, String(mid));
  assert.ok(g.run("siteBig(8000)") > 2 * g.run("siteBig(810)"));
});

test("an answer settled in a later quarter is never called certain", () => {
  const g = start("PA", "D", 11); g.run(`setExec("gov",G.me,"elected");G.off=1;syncSeat();tick()`);
  const r = J(g, `(()=>{const out=[];for(let c=0;c<5;c++){let s;for(let k=0;k<80;k++){s=sxRng(()=>STY.site.mk(sxNewBiz(Object.keys(G.S)[(k*7+c)%50],[1,3,5,7][k%4])));if(s.d.fin.includes(G.home))break;s.open=0}G.cap=3;sxAsk(s,0);for(const o of sxAskOf(s).opts.filter(o=>!o.lock&&o.id!="bill")){const a=chxNow("s:"+s.id+":"+o.id).aim;if(a)out.push(a.lv)}s.open=0}
    const a=G.ex.ag.S[1],s=STY.con.mk("S",a);sxAsk(s,0);return{site:out,now:chxNow("s:"+s.id+":order").aim.lv}})()`);
  assert.ok(r.site.length >= 12); assert.ok(r.site.every(l => l >= 1 && l <= 5), JSON.stringify(r)); assert.ok(r.site.includes(1), "the lopsided ones are still told apart"); assert.equal(r.now, 6, "a direct order works at once");
});
