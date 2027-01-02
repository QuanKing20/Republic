"use strict";
// Faults found by playing a presidential race by hand from filing to election night (2026-12-30).
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./desktop-hourly-harness.js");
// A sitting governor files for president and, when asked, is carried to the general election.
const start=(sd,pt="D")=>{const g=newGame("PA",pt,sd);g.run(`(()=>{const me=G.me,ix=G.leg.findIndex(m=>m.P);retire(G.gov,"left");seatIn(G.leg,ix,{w:freshFor("SH",me.dl,me.p)},G.leg[ix],"SH");setExec("gov",me,"left");me.tm=1;G.off=1;me.nid=40;tick(1);G.inbox=[]})()`);return g};
const general=g=>g.run(`(()=>{setRun("pres");for(let i=0;i<8&&G.camp&&G.camp.ph==="prim"&&!G.camp.dead;i++){const s=cs(G.camp,G.me);s.end=3;s.nid=95;s.gnd=90;G.inbox=[];G.mm=[];tick(1)}return !!(G.camp&&G.camp.k==="pres"&&inRace(G.camp)&&!G.camp.dead&&G.camp.ph!=="prim"&&!G.camp.res)})()`);// a nomination can be lost since 2027-01-02, so callers try several careers

test("one figure for how many voters nationwide know a governor, before and after filing",()=>{
 const g=start(5),a=JSON.parse(g.run(`JSON.stringify([pwNidFor("pres"),viab("pres").items.find(i=>i.t==="National name recognition").have])`));
 assert.equal(a[1],Math.round(a[0]));
 assert.match(g.run(`consequences("pres").join(" ")`),/of voters nationwide/);
 assert.doesNotMatch(g.run(`consequences("pres").join(" ")`),/statewide race/);
 const fore=/About (\d+)% know you nationally/.exec(g.run(`consequences("pres").join(" ")+(primFore("pres",2028)||{does:[]}).does.map(d=>d.t).join(" ")`));assert.ok(fore,"the forecast names the figure");assert.equal(+fore[1],Math.round(a[0]));
 g.run(`setRun("pres")`);assert.ok(Math.abs(g.run("cs(G.camp,G.me).nid")-a[0])<.5);
});
test("leaving a presidential race says nothing about signatures or fees; another office still does",()=>{
 const g=start(6);assert.doesNotMatch(g.run(`setAsideTxt("pres")`),/signature|fee|the President/);assert.match(g.run(`setAsideTxt("gov")`),/signatures and any filing fee/);
 g.run(`setRun("pres")`);assert.doesNotMatch(g.run(`CD.ask="none",cdStepH()`),/filing fee/);
});
test("a primary never says that supporters are voting for the party",()=>{
 const g=start(7);g.run(`setRun("pres");ST.elx=1;cs(G.camp,G.me).nid=20`);const h=g.run("rkHero()");assert.match(h,/20% nationwide/);assert.match(h,/primary voters rarely/);assert.doesNotMatch(h,/voting for your party/);
});
test("the general election shows both candidates and electoral votes that add to 538",()=>{
 let n=0;for(let sd=8;sd<20&&n<2;sd++){const g=start(sd);if(!general(g))continue;n++;
  const h=g.run("precinctMatch(rkData())"),opp=g.run(`G.camp.nom.R.nm`),v=[...h.matchAll(/<strong>(\d+)<\/strong><\/div><\/div>/g)].map(x=>+x[1]);
  assert.ok(h.includes(g.run(`esc(G.camp.nom.R.nm)`)),opp+" is named");assert.equal(v.length,2);assert.equal(v[0]+v[1],538);assert.match(h,/270 needed to win/);assert.doesNotMatch(h,/Winning threshold/);
  assert.equal(g.run("qrStand().lab"),"Projected electoral votes");assert.equal(g.run("qrStand().v"),v[0])}
 assert.equal(n,2);
});
test("the published poll of a presidential race is taken after the debate, like every other race",()=>{
 let n=0;for(let sd=1;sd<16&&n<4;sd++){const g=start(sd);if(!general(g))continue;
  const r=JSON.parse(g.run(`(()=>{for(let i=0;i<4&&G.camp&&!G.camp.res;i++){let last=null;const f=pwRecord;pwRecord=function(){const x=f();try{last=snapTerms(G.camp).t.Debate||0}catch(e){}return x};G.inbox=[];G.mm=[];tick(1);pwRecord=f;const now=G.camp&&!G.camp.res&&snapTerms(G.camp).t.Debate||0;if(now)return JSON.stringify([last,now])}return "null"})()`));
  if(!r)continue;n++;assert.ok(Math.abs(r[0]-r[1])<1e-9,`poll saw ${r[0]}, the race holds ${r[1]}`)}
 assert.ok(n>=3,"only "+n+" races had a debate");
});
test("bills on the desk are counted and named in the warning before time moves",()=>{
 const g=start(9);g.run(`(()=>{const b=JSON.parse(JSON.stringify(G.bills.find(x=>x.lvl!=="F")));b.id=999999;b.t="A Bridge Repair Act";b.st="exec";b.lvl="S";G.bills.push(b);G.inbox=[];const br=advBrief(1);ADV={sig:br.sig,k:1}})()`);
 const h=g.run("advBar()"),n=g.run("deskOpen().length");assert.ok(n>=1);assert.ok(h.includes(n===1?"One matter is":n+" matters are"),h);assert.match(h,/A Bridge Repair Act/);assert.doesNotMatch(h,/0 matters|<p>\.<\/p>/);
});
test("meeting voters goes where a visit moves the most votes",()=>{
 const g=start(10);g.run(`setRun("pres")`);const r=JSON.parse(g.run(`(()=>{const C=G.camp,s=cs(C,G.me);s.pr={u:.9,s:1,r:.95};const b=roadStop(C),v=k=>campaignOutlook(C,X=>{const c=cs(X,G.me);c.pr[k]=cl(c.pr[k]+.4,0,1)},null,quartersToElection(C)).fin;return JSON.stringify([b,{u:v("u"),s:v("s"),r:v("r")}])})()`));
 assert.ok(r[1][r[0]]>=Math.max(...Object.values(r[1]))-.0051,JSON.stringify(r));
});
test("a winner who already held the office is not called new",()=>{
 const g=start(11);g.run(`setRun("pres")`);const txt=w=>g.run(`(()=>{const C=G.camp;return consq(C,{winner:${w}})})()`);
 assert.match(txt("C.seat"),/stays in office/);assert.match(txt("C.hop.R.concat(C.hop.D).find(x=>x!==C.seat&&x!==G.me)"),/takes office in January/);assert.doesNotMatch(txt("C.seat"),/new face/);
});
test("the bottom bar never names another election while the player is running, or one the law bars",()=>{
 const g=start(12);assert.match(g.run("ownElecLab(calendar()[0])"),/^Q4 20/);// Pennsylvania's governor, first term, next general election is not their own
 g.run("G.me.tm=2");assert.equal(g.run("ownElecLab(calendar()[0])"),"");g.run(`G.me.tm=1;setRun("pres")`);assert.equal(g.run("ownElecLab(calendar()[0])"),"");
});
test("the quarter report keeps the race standing when it has not moved, and tells the campaign in the past tense",()=>{
 let g=null;for(let sd=13;sd<25&&!g;sd++){const x=start(sd);if(general(x))g=x}assert.ok(g,"one of twelve careers is nominated");
 const r=JSON.parse(g.run(`(()=>{const s0=qrSnap();G.camp.log.unshift({q:G.n.q,t:"you pitch local papers, radio and stations"},{q:G.n.q,t:"volunteers knock on doors for you"},{q:G.n.q,t:"Ann Example attacks you on low approval"});const r=qrBuild(s0,1,0,[],"");return JSON.stringify([r.rows.map(x=>x.lab),r.camp])})()`));
 assert.ok(r[0].includes("Projected electoral votes"),r[0].join());assert.match(r[1],/You pitched local/);assert.match(r[1],/Volunteers knocked on doors/);assert.match(r[1],/attacked you on low approval/);
});
test("a presidential poll asks as many people as the national polls of 2024 did (docs/research/presidential-poll-miss.md)",()=>{
 const g=start(14);g.run(`setRun("pres")`);const s=JSON.parse(g.run("JSON.stringify(pwSample())"));assert.equal(s.n,1300);assert.equal(s.moe,2.7);
 assert.equal(g.run(`pwSample({k:"gov"}).n`),800);
 const t=g.run(`pollMoved({k:"pres",pn:1300,myPoll:56.4,myShare:49.5,mv:[["Local factors",-2.1],["Local presence",-0.7]]})`);assert.match(t,/other 4\.1 points is chance in the poll itself, which asked 1,300 people/);
 assert.doesNotMatch(g.run(`pollMoved({k:"pres",pn:1300,myPoll:50.4,myShare:47.5,mv:[["Local factors",-2.1],["Local presence",-0.7]]})`),/chance/);
});
test("approval since last quarter is the same number on the Office page and in the quarter report",()=>{
 const g=start(15);let n=0;for(let i=0;i<10;i++){const r=JSON.parse(g.run(`(()=>{const s0=qrSnap();G.inbox=[];G.mm=[];tick(1);if(G.en)enClose();const r=qrBuild(s0,1,0,[],"").rows.find(x=>x.lab==="Job approval"),A=G.apH;return JSON.stringify([r&&r.b-r.a,A.at(-1)-A.at(-2),Math.abs(A.at(-1)-appr())])})()`));if(r[0]==null)continue;n++;assert.ok(Math.abs(r[0]-r[1])<=1,JSON.stringify(r));assert.ok(r[2]<1e-9)}
 assert.ok(n>=5);
});
test("campaign money keeps its dollars in the report when a race ends and the units change",()=>{
 const g=start(16);g.run(`setRun("pres")`);const r=JSON.parse(g.run(`(()=>{G.cash=5;const s0=qrSnap(),usd=5*cashF();G.camp=null;G.run="none";G.cash=0;const x=qrBuild(s0,1,0,[],"").rows.find(x=>x.lab==="Campaign funds");return JSON.stringify([usd,x.a*cashF()])})()`));
 assert.ok(Math.abs(r[0]-r[1])<1e-6*r[0],JSON.stringify(r));
});
test("the Office page counts only cases against the government the player runs, and staff choices report the vote",()=>{
 const g=start(17);g.run(`G.ct.cs=[{id:1,lv:"S",st:"trial",own:0},{id:2,lv:"F",st:"inj",own:0},{id:3,lv:"F",st:"closed"}]`);
 assert.match(g.run("officeExecH()"),/Court cases<\/small><b>1<\/b><span>against this government/);
 const m=g.run(`(()=>{const a=ags("S")[0];vacate("S",a,"resigned");exTick&&0;for(let i=0;i<3&&!G.ex.nom.some(n=>n.l==="S"&&n.st==="pick"&&!n.jud);i++){G.inbox=[];tick(1)}xNomAll("S");return msg})()`);assert.match(m,/Senate (confirmed|rejected)/);
});
test("a matter left unanswered is named in the quarter report, and an appointment promises no later answer",()=>{
 const g=start(18);g.run(`G.inbox=[{id:9901,k:"zz",t:"Your last day as Governor",body:"x",opts:[["a","A"],["b","B"]],st:"open",due:G.n.q,q:G.n.q}];G.dig=[]`);
 g.run(`expireInbox()`);assert.match(g.run("JSON.stringify(G.dig)"),/No answer on “Your last day as Governor”: the deadline passed/);
 assert.equal(g.run(`(()=>{G.sx.st.push({id:9902,k:"pns",open:1,d:{res:1,c:[]},cast:{},log:[]});CXR={src:"s",id:9902};return chxNext()})()`),"");
});
test("a foreign crisis card never pictures the former President",()=>{
 const g=start(19);const t=g.run(`(()=>{const p=Object.values(G.pool).find(x=>x&&x.nm&&!x.P&&(!frPres()||x.id!==frPres().id));const s={id:9903,k:"frc",open:1,t:"Clash on a disputed frontier",d:{},cast:{p:{k:"p",id:p.id}},log:[{q:0,t:"x"}]};G.sx.st.push(s);return p.nm+"~"+officeStoryRow(s,true)})()`),i=t.indexOf("~");
 assert.ok(!t.slice(i).includes(t.slice(0,i)));
});
test("a President's bill is costed for the nation everywhere on the desk, and offers no sales tax",()=>{
 const g=start(20);g.run(`G.off=2;syncSeat();setExec("pres",G.me)`);
 assert.doesNotMatch(g.run("TPLO.map(i=>tplOf(i).join()).join()"),/sales tax/i);
 assert.equal(g.run(`TPLO.filter(i=>i!==9).every(i=>{const r=parse(tplOf(i)[0],h0(),1);return r.P.length===1&&!r.bad.length})`),true,"every sample is understood");
 assert.equal(g.run(`parse("Raise federal excise taxes by 1 point.",h0(),1).P[0].k`),"sal");assert.equal(g.run(`parse("Raise excise taxes by 1 point.",h0(),0).P.length`),0);
 const L=JSON.parse(g.run(`(()=>{const P=parse("Increase healthcare spending by 5%. Raise the corporate tax by 1 point.",h0(),1).P,b={id:1,t:"x",p:P,sp:{id:0,p:G.me.p},ver:{USH:P},ch:"USH",lvl:"F"};return JSON.stringify([splitNoteH(b,"USH",P),D(P[0],h0(),1),D(P[0],h0(),0),JSON.stringify(bx(bv(b,P)).bad)])})()`));
 assert.notEqual(L[1],L[2]);const cap=t=>t.replace(/^./,c=>c.toUpperCase());assert.ok(L[0].includes(cap(L[1])),L[0]);assert.ok(!L[0].includes(cap(L[2])));assert.ok(!L[3].includes(L[2]),L[3]);
 g.run(`h0().laws.push({id:1,title:"Child Care Access Act",q:0,st:"active",items:[{p:{t:"sp",k:"hlt",d:5},st:"active"}]},...[2,3].map(i=>({id:i,title:"[Federal] Health Access Act",fed:1,q:0,st:"active",items:[{p:{t:"sp",k:"hlt",d:5},st:"active"}]})));TXT="Increase healthcare spending by 5%.";an()`);
 const t=g.run("dfLegal()");assert.match(t,/Already in force here: Health Access Act\./);assert.match(g.run("draftHelp()"),/the other chamber, then the President/);
});
test("a request to Congress is the President's own work on every page, from the moment it is sent",()=>{
 const g=start(21);g.run(`G.off=2;syncSeat();setExec("pres",G.me);G.me.car=[{q:15,t:"Elected: Governor, 2030"},{q:G.n.q-1,t:"Elected: President, 2032"}];G.yrs=6`);
 assert.match(g.run("officeSituation()"),/^This is your first year in office/);
 g.run(`G.me.car=[{q:G.n.q-21,t:"Elected: President, 2032"},{q:G.n.q-5,t:"Elected: President, 2036"}]`);assert.match(g.run("officeSituation()"),/^5 years in office/);
 g.run(`TXT="Increase healthcare spending by 5%. Raise the corporate tax by 1 point.";an();DRC=1`);assert.match(g.run("dfFileH(dfScratch())"),/U\.S\. House · requested by /);
 g.run("intro()");assert.match(g.run("msg"),/filed your “.+” in the U\.S\. House\. It goes first to the Ways and Means Committee/);
 assert.equal(g.run("dkMine().length"),1);const L=g.run("LGX.render('A')"),i=L.indexOf("You asked for this."),a=L.indexOf("<article class=\"lgx-biz-row");assert.ok(i>a&&a>0);const nx=L.indexOf("<article class=\"lgx-biz-row",a+20);assert.ok(nx<0||nx>i,"it stands first");assert.match(L,/Who decides this bill next/);
});
test("a President's desk follows a request from chamber to chamber and explains an empty seat on the Court",()=>{
 const g=start(22);g.run(`G.off=2;syncSeat();setExec("pres",G.me);G.inbox=[];TXT="Increase healthcare spending by 5%. Raise the corporate tax by 1 point.";an();DRC=1;intro();globalThis.B=dkMine()[0];STY.pcn.mk(B);globalThis.C=G.sx.st.find(s=>s.k==="pcn"&&s.open)`);
 assert.equal(g.run("!!STY.pcn.ask(C)"),true);g.run(`log(B,"USH","passage","Passed the U.S. House: Yeas 248, Nays 172 (14 Not Voting).");B.ch="USS"`);
 assert.equal(g.run("STY.pcn.ask(C)"),null,"no calls about a vote that is over");assert.match(g.run("JSON.stringify(G.dig)"),/Yeas 248/,"the President hears of it");
 g.run("STY.pcn.step(C)");assert.equal(g.run("C.open"),0);assert.match(g.run("C.log.at(-1).t"),/passed the U\.S\. House, 248 to 172, and is now in the U\.S\. Senate/);assert.match(g.run("dkBillRows(3)"),/In the U\.S\. Senate\./);
 g.run(`(()=>{const id=G.ct.sc.F[0],j=who(id);j.out={q:G.n.q,how:"retired"};G.ct.sc.F[0]=null;G.ct.vac.push({lv:"F",i:0,q:G.n.q});G.cap=4;G.sx.st.length=0;globalThis.JN=j.nm})()`);
 const Q=JSON.parse(g.run("JSON.stringify(dkQueue(officeWork()).map(x=>[x.tag,x.t,x.h]))")),v=Q.find(x=>x[0]==="Court vacancy");assert.ok(v[2].includes(g.run("JN")));assert.match(v[2],/The 8 justices still on the bench: /);assert.match(v[2],/U\.S\. Senate approval is needed/);assert.doesNotMatch(v[2],/What only you can sign/);assert.ok(Q.some(x=>x[1]==="Orders you may sign"));
});
test("a ruling against a rule on business goes to the department that runs it, and the press counts laws a President signed",()=>{
 const g=start(23);g.run(`G.off=2;syncSeat();setExec("pres",G.me);G.sx.st.length=0;globalThis.L={id:99002,title:"[Federal] Fast-track permits",fed:1,q:1,st:"active",items:[{p:{t:"reg",d:-1,len:12},st:"void"}]};h0().laws.push(L);globalThis.RUL=STY.crt.mk(L);G.me.xr=[{q:1,t:"A",k:"s"},{q:1,t:"B",k:"s"}]`);
 assert.equal(g.run("RUL.cast.a.id"),"com");const a=JSON.parse(g.run("JSON.stringify(STY.crt.ask(RUL))"));assert.doesNotMatch(a.body,/\[Federal\]|enrolled/);assert.ok(!a.opts.find(o=>o.id==="fix").lock);
 assert.match(g.run(`STY[Object.keys(STY).find(k=>/The profile will cover/.test(String(STY[k].ask)))].ask({d:{j:G.sx.jr[0].id},cast:{}}).body`),/2 laws you signed/);
});
