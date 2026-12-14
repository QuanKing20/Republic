"use strict";
// Contest engine: every race (player or NPC) is a contest with named candidates, a primary, a general election and real campaign activity.
// Money is only ever spent on activities (ads, field work, staff). Activities build stocks (exposure, organization, recognition, favorability) that feed the vote model.
const ISSN={hou:"housing costs",wel:"poverty and welfare",edu:"schools",hlt:"health care",inf:"roads and infrastructure",jobs:"jobs",tax:"taxes"},ISSD={hou:.6,wel:.7,edu:.5,hlt:.6,inf:0,jobs:0,tax:-.7},BLN={u:"urban voters",s:"suburban voters",r:"rural voters"},FS={seat:1,ss:1.4,ush:2,uss:3,gov:3,pres:14},TIERS=[.6,1.6,4];
const HQN={mgr:["Campaign manager","Spends your last dollars where they matter and keeps you on message; fewer gaffes.",6],pol:["Pollster","Sharper polls, and reveals what local voters actually care about.",4],fld:["Field director","Every field dollar builds a stronger ground game.",5],com:["Communications director","Ads land harder and debate prep is worth more.",5]};
// How much of a national swing reaches each office. Federal races are nationalized; state legislative races less so
// (docs/research/electoral-competition.md).
const TWS={pres:1,uss:.85,ush:.85,gov:.6,ss:.5,seat:.45};
// The national tide: the party holding the White House loses ground when the country is unhappy, and midterm elections cost
// the president's party more. Returns the swing in points toward the party out of the White House. Pure (no random stream).
function natTide(){const n=G.n,pp=n.pp||"R",un=cl((n.u-4.4)/1.1,-1,1.4),mo=cl(n.mood,-1.2,1.2),mid=Y0()%4===2?1:0,
 s=cl(1.2+1.8*mid+1.6*Math.max(0,un)+1.1*Math.max(0,-mo),0,7);return{s:+s.toFixed(1),pp,mid}};
const totPop=()=>Object.values(G.S).reduce((a,s)=>a+s.pop,0),A_=x=>2.2*Math.log10(1+x);
const UNT=(k,st)=>k=="seat"?18:k=="ss"?30:k=="ush"?60:k=="pres"?2.5*(G.S[st||G.home].pop):4*(G.S[st||G.home].pop);
function issuesOf(st){const s=G.S[st]||h0(),v={hou:(s.h-5)*.9,wel:(s.pov-11)/3,edu:.2,hlt:.3,inf:.15,jobs:(s.u-4.5)*.8,tax:.35};
 return Object.keys(v).map(k=>[k,v[k]+hn(st.charCodeAt(0)+st.charCodeAt(1)*7,k.charCodeAt(0))*.9]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>({k:x[0],sal:cl(.5+x[1]*.25,.35,1.4)}))}
function blocsOf(st){const s=G.S[st]||h0(),u=cl(.14+s.pop/45+hn(st.charCodeAt(0)+st.length,3)*.22,.12,.6),r=cl(.52-u*.7+(hn(st.charCodeAt(1),9)-.5)*.2,.08,.6);return{u,r,s:1-u-r}}
function csNew(C,c){const inc=C.seat===c;return{nid:cl(10+(c.hi||0)*16+(c.yrs||0)*1.5+(inc?32:0)+(c.P?(G.me.nid||0)*.5:0)+rnd()*10,4,97),fav:Math.round(gs()*5)-(c.sc?14:0),ad:0,gnd:cl(15+rnd()*18,0,100),pr:{u:.1,s:.1,r:.1},end:0,deb:0,prep:0,cash:c.P?G.cash:Math.round((c.cash||30)*FS[C.k]*(inc?1.3:1)*(.7+(c.amb||.5)*.6)),sp:0,st:c.rsk>.62?"attack":c.loy>.62||(c.cash||30)<28?"ground":inc?"frontrunner":"air"}}
const cs=(C,c)=>C.cs[c.id]||(C.cs[c.id]=csNew(C,c)),cand=(C,p)=>C.nom[p]||(C.hop[p]||[]).slice().sort((a,b)=>pScore(C,b,p)-pScore(C,a,p))[0]||null,STRAT={attack:"hard-hitting attack campaign",ground:"grassroots organization",frontrunner:"cautious front-runner campaign",air:"heavy television advertising"};
function regCand(C,c){if(c.P||chOf(c)||c.now||pool()[c.id])return c;c.out={q:G.n.q,how:"candidate"};c.lv=c.lv||C.ch;pool()[c.id]=c;return c}
function weak(C,c){const o=[];if(c.sc)o.push([.9,"an ethics scandal"]);if(c.P){if((C.abs||0)>=3)o.push([.35+(C.abs||0)*.1,"missing votes to campaign"]);if(G.trk<-1)o.push([.6,"bills that failed"]);if(appr()<45)o.push([.5,"low approval"])}
 else{const mis=Math.abs(c.ideo+C.dl/40*.6);if(mis>.6)o.push([.6,"positions out of step with the district"]);if((c.yrs||0)<1&&!C.seat)o.push([.4,"never having held office"]);if((c.yrs||0)>10&&(c.int||.5)<.4)o.push([.5,"a career politician with a spotty word"]);if((c.cash||30)<25)o.push([.3,"a thin war chest"])}
 return o.sort((a,b)=>b[0]-a[0])[0]||[.25,""]}
function strengths(C,c){const o=[],s=cs(C,c);if(s.nid>60)o.push("well known");if(C.seat===c)o.push("the incumbent");if(s.cash>(UNT(C.k,C.st)*8))o.push("well funded");if(c.int>.7)o.push("trusted to keep their word");if(s.gnd>45)o.push("a strong ground organization");if((c.hi||0)>=2)o.push("a statewide profile");return o.slice(0,3)}
// ---- who stands again, and where a first-time candidate runs
// Does the sitting holder seek another term? The same test the NPC chamber elections use to retire a member, so an open seat
// in the player's race and an open seat in the world are the same event. Pure: no random stream, so it is safe while rendering.
function willRun(hd,k,yr,st){if(!hd||hd.P)return true;const amb=hd.amb==null?.5:hd.amb,
 pr=k=="gov"||k=="pres"?((hd.tm||1)>=(k=="gov"?govCap(st||G.home):2)?1:.1*(1-amb)):cl(.011*Math.max(0,(hd.yrs||0)-4)+(1-amb)*.05+(hd.sc?.1:0),0,.3);
 return eligible(hd,k)&&hn(hd.id,yr)>pr}
// The seat a newcomer contests. A party recruits for its own openings before it asks a first-time candidate to take on a
// sitting member of the same party, and it recruits near where that candidate is already known (the last tie-break is the
// distance from the candidate's own district). Pure, so the candidacy screen shows the race that will actually be run.
function recruitSeat(me,yr){const M=G.leg.filter(m=>!m.P);if(!M.length)return null;const p=me.p,dl=me.dl==null?0:me.dl,
 rank=m=>{const open=!willRun(m,"seat",yr,G.home),own=m.p==p;return open?(own?0:1):(own?2:3)};
 return M.slice().sort((a,b)=>rank(a)-rank(b)||Math.abs(a.dl-dl)-Math.abs(b.dl-dl)||a.id-b.id)[0]}
// ---- Experiment PCX (not saved, off by default): a record-driven primary challenge for the player when they are the incumbent.
// PCX 0 = the shipped rule (hn(id, yr+9), the same years in every game). PCX 1 = the chance is built from named terms, the draw is fixed per
// game and year (hn of a game key), so a better record can only remove a challenge that a worse record would have drawn. State legislative
// contests only (docs/research/primary-challenge-pilot.md). Pure except for what the caller does with the result: no rnd(), no G writes.
const pcxOn=k=>typeof PCX!="undefined"&&PCX&&(k=="seat"||k=="ss");
function pcxKey(){const me=G.me,d=me.dst||{},s=String(d.nm||"")+String(me.nm||"")+G.home+Math.round((d.dl||0)*1e4)+"/"+(d.no||0)+"/"+Math.round((d.inc||0)*100);let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%99991;return h}
function pcxTerms(C,hd,yr){const T=[],add=(l,v)=>{if(Math.abs(v)>=.0005)T.push([l,+v.toFixed(4)])};
 add("Base rate",.15);
 add("Public approval",cl((43-appr())*.004,-.08,.1));
 add("Bills that passed or failed",cl(-(G.trk||0)*.012,-.06,.06));
 add("Laws enacted",-.03*cl(recordPts(),-1.5,3));
 {let bad=0,good=0;for(const x of G.snap||[]){if(G.n.q-x.q>16||typeof lgStory!="function")continue;const kk=((lgStory(x)||{}).v||{}).k;if(kk=="bad")bad++;else if(kk=="good")good++}add("Laws that backfired or worked",cl(bad*.03,0,.09)-cl(good*.015,0,.045))}
 {const c=typeof credOf=="function"?credOf():{k:0,b:0};add("Broken or kept promises",cl(c.b*.035,0,.12)-cl(c.k*.01,0,.04))}
 {const v=hd.vu||[0,0],n=v[0]+v[1];if(n>=10)add("Votes against the party",.2*cl(v[1]/n-.2,-.2,.4))}
 {const co=CHALL.flatMap(members).filter(m=>!m.P&&m.p==hd.p);if(co.length){const f=co.filter(m=>m.rel<-15).length/co.length,a=co.filter(m=>m.rel>15).length/co.length;add("Party standing",.12*cl(f-a,-.5,.5))}}
 {const mis=Math.abs((hd.ideo||0)+C.dl/40*.6);add("Out of step with the district",cl((mis-.35)*.12,0,.08))}
 add("Standing with interest groups",-.012*cl(Object.values(G.grp||{}).reduce((a,g)=>a+g.rel/100*1.4,0),-3.5,3.5));
 if(hd.sc)add("Ethics scandal",.25);
 add("Long tenure",cl(.01*((G.yrs||0)-10),0,.05));
 const p=cl(T.reduce((a,t)=>a+t[1],0),.03,.55),u=hn(pcxKey()+7,yr*7+3);
 return{p:+p.toFixed(3),u:+u.toFixed(3),hit:u<p,terms:T}}
// A strategic challenger (Jacobson and Kernell): the weaker the incumbent looks, the better the person who files. Quality is set from the same chance.
function pcxChallenger(C,hd,yr,p){const r=pcxTerms(C,hd,yr);C.pcx=r;if(!r.hit)return null;const f=freshFor(C.ch,C.dl,p),ql=cl(.3+1.4*(r.p-.15)+.3*(hn(pcxKey()+11,yr+5)-.5),.1,.95);
 f.yrs=Math.round(ql*ql*9);f.hi=ql>.55?1:0;f.q=+(.25+.6*ql).toFixed(2);f.amb=+(.45+.4*ql).toFixed(2);f.cash=Math.round(25+50*ql);r.ql=+ql.toFixed(2);return f}
// ---- building a contest
function buildContest(k,yr,o={}){const me=G.me,h=h0(),C={id:G.cid=(G.cid||0)+1,k,yr,st:G.home,dl:h.lean,ch:null,seat:null,hop:{D:[],R:[]},nom:{D:null,R:null},ind:null,ph:"prim",cs:{},sa:{},log:[],rev:0,abs:0,res:null,prim:null,player:!o.npc,qs:0};
 const cl2=(a,b)=>Math.abs(a.dl-me.dl)-Math.abs(b.dl-me.dl);
 if(k=="seat"){const c=pch();C.ch=c||"SH";C.seat=c?members(c).find(m=>m.P):(G.off==0?me:recruitSeat(me,yr));if(c&&c!="SH")C.st=G.home;C.dl=C.seat?C.seat.dl:me.dl}
 else if(k=="ss"){C.ch="SS";C.seat=G.sen.filter(m=>!m.P).sort(cl2)[0];C.dl=C.seat.dl}
 else if(k=="ush"){C.ch="USH";C.seat=G.USH.filter(m=>m.st==G.home&&!m.P).sort(cl2)[0];C.dl=C.seat.dl}
 else if(k=="uss"){C.ch="USS";C.seat=G.USS.find(m=>m.st==G.home&&m.cls==clsOf(yr))||null;C.dl=h.lean}
 else if(k=="gov"){C.ch="GOV";C.seat=G.gov;C.dl=h.lean}else{C.ch="PRES";C.seat=G.prs;C.dl=0}
 if(C.seat&&C.seat.P)C.seat=me;const hd=o.npc&&C.seat&&C.seat.P?null:C.seat;let runs=true;if(o.npc&&C.seat&&C.seat.P)C.seat=null; if(hd&&!hd.P)runs=willRun(hd,k,yr,C.st);C.runs=runs;
 for(const p of["D","R"]){const L=C.hop[p];if(hd&&runs&&hd.p==p&&!hd.P&&hd.aff!="I")L.push(hd);
  if(!o.npc&&hd&&hd.P&&me.p==p&&me.aff!="I")L.push(me);
  if(!o.npc&&me.p==p&&me.aff!="I"&&!L.includes(me))L.push(me);
  const need=(k=="gov"||k=="pres")?(L.length?0:2):(L.length?0:1);
  if(k=="gov"||k=="pres"){for(const x of hopefuls(k,p,3)){if(L.length>=(L.includes(me)||p!=me.p?3:3))break;if(!L.includes(x)&&!(hd&&hd.P&&x===hd))L.push(x)}}
  else{for(let i=0;i<need;i++){const ex=p!=(hd&&hd.p)||!hd?mdChallenger(C.ch,p,hd&&hd.P?me:hd):null;if(ex){ex.w.cq=Y0();L.push(ex.w);continue}const cb=comebacks(p,C.ch,C.st);const c=cb.length&&rnd()<.3?(cb[0].q=.45+cb[0].amb*.4,cb[0]):freshFor(C.ch,C.dl,p);L.push(c)}
   if(L.length==1&&hd&&L[0]===hd){if(hd.P&&pcxOn(k)){const x=pcxChallenger(C,hd,yr,p);if(x)L.push(x)}else if(hn(hd.id,yr+9)<(.1+(hd.sc?.3:0)+Math.abs(hd.ideo)*.1))L.push(freshFor(C.ch,C.dl,p))}}
  // An open seat draws a field: a first-time candidate is not simply handed the party's nomination because the seat is
  // vacant. One credible rival joins the player's own primary (and only that: a sitting incumbent is not given a primary
  // opponent just to make the race look busy).
  if(!o.npc&&k=="seat"&&!runs&&p===me.p&&L.includes(me)&&L.length<2){const rv=freshFor(C.ch,C.dl,p);rv.q=.35+rnd()*.4;L.push(rv)}
  L.forEach(x=>regCand(C,x))}
 if(!o.npc&&me.aff=="I"){C.ind=me;C.indN="Independent";regCand(C,me)}
 if(hd&&runs&&hd.aff=="I"&&!hd.P){C.ind=hd;C.indN=hd.pl||"Independent";regCand(C,hd)}
 C.iss=issuesOf(C.st);C.bl=blocsOf(C.st);C.hid={nz:gs()*1.5,ld:gs()*.9,tu:gs()*.8,sw:gs()*1.3,sd:C.id*17+yr};
 [...C.hop.D,...C.hop.R].forEach(x=>cs(C,x));return C}
// ---- the vote model (always explainable; hidden terms exist but are not shown)
function recT(C,c,k){if(c.P){const L=(G.me.acc||[]).filter(a=>a.iss.includes(k)).length,E=(G.me.eff||{})[k]||0;return Math.min(1,L*.45)+Math.min(.24,E*.06)}return c.cat==k?.3:0}
// Voters weigh a candidate's age: no penalty up to 72, then a growing doubt about stamina (about 0.18 points of vote share per year, at most 5; party leaders weigh it in primaries too, at 0.4 of that), applied
// to both nominees by the same rule. Positive favours the Democrat. Public information, so it is part of polls. (docs/research/career-progression.md)
const AGE_FROM=72,ageDoubt=c=>{const a=c&&typeof ageOf=="function"?ageOf(c):0;return a>AGE_FROM?cl(Math.min(a-AGE_FROM,8)*.18+Math.max(a-80,0)*.5,0,12):0};
const ageGap=(D,R)=>+(ageDoubt(R)-ageDoubt(D)).toFixed(2);
function termsOf(C,o={}){const k=C.k,st=o.st||C.st,S=G.S[st]||h0(),D=cand(C,"D"),R=cand(C,"R"),d=cs(C,D),r=cs(C,R),fq=k=="pres"||k=="uss"||k=="ush",mood=fq?.6*S.mood+.4*G.n.mood:.6*h0().mood+.4*G.n.mood,ps=fq?G.n.pp:G.gov.p,dl=o.dl!=null?o.dl:C.dl,sa=C.sa[st]||{D:0,R:0},bl=blocsOf(st),iss=k=="pres"?issuesOf(st):C.iss,s1=G.me.p=="D"?1:-1;
 const pb=["u","s","r"].reduce((a,b)=>a+bl[b]*(d.pr[b]-r.pr[b]),0)*2.4,isT=iss.reduce((a,x)=>a+x.sal*(ISSD[x.k]*.9+recT(C,D,x.k)-recT(C,R,x.k))*.9,0);
 const ex=[["Name recognition",1.8*(d.nid-r.nid)/100],["Favorability",3*(d.fav-r.fav)/100],["Advertising",A_(d.ad+sa.D)-A_(r.ad+sa.R)],["Ground game",1.8*(d.gnd-r.gnd)/100],["Local presence",pb],["Endorsements",cl(d.end-r.end,-3,3)],["Local issues",isT]];
 {const ag=ageGap(D,R);if(ag)ex.push(["Age and stamina",ag])}
 if(D&&R){const td=natTide();ex.push(["National tide",+((D.p===td.pp?-1:1)*td.s*(TWS[k]||.45)).toFixed(2)]);
  const ic=C.seat&&(C.seat===D||C.seat===R)?C.seat:null;
  if(ic){const sg=ic.p==="D"?1:-1;ex.push(["Incumbent’s record",+(-sg*1.5*cl(mdVuln(ic),-1,1)).toFixed(2)])}}
 if(C.ph!="prim"||o.late)ex.push(["Debate",cl(d.deb-r.deb,-3,3)]);
 if(D.P||R.P||C.ind&&C.ind.P){const pe=pollEx(k);ex.push(...pe,...wrTerms(C,s1),["Experience",s1*(cl(G.yrs,0,k=="pres"?16:12)*.3-(k=="pres"?4:2)+(G.me.cit&&!G.me.held&&G.me.gr&&k=="seat"?cl((G.me.gr.acc||[]).reduce((a,x)=>a+(x.lost?.15:x.part?.35:.6),0),0,1.7):0))])}
 if(!o.poll){ex.push(["Late deciders",C.hid.ld],["Turnout",C.hid.tu*(d.gnd-r.gnd)/60])}
 const nz=o.poll?0:(k=="pres"?C.hid.sw+(hn(st.charCodeAt(0)*31+st.charCodeAt(1),C.hid.sd)-.5)*3.4:C.hid.nz);
 return{D,R,x:vs({dl,ci:D.ideo,oi:R.ideo,mood,ps,iD:C.seat===D,iR:C.seat===R,sD:0,sR:0,ex,nz})}}
function indT(C,x,D,R){const I=C.ind,i=cs(C,I),sa=0,dis=cl(-(cs(C,D).fav+cs(C,R).fav)/60,0,1),t=cl(.012+.0011*i.nid+.0006*i.gnd+.012*A_(i.ad)+.025*dis+.2*dis*i.nid/100*(i.gnd/100+.4)+(I.P?.015:0)+(C.seat===I?.1:0),.01,.62),pD=1/(.2+Math.abs(I.ideo-D.ideo)),pR=1/(.2+Math.abs(I.ideo-R.ideo));return{t,wD:pD/(pD+pR)}}
function shareOf(C,o={}){const T=termsOf(C,o),d=cl(T.x.sh,.5,99.5),P=T.x.P.filter(p=>p[0]!="Campaign money"&&Math.abs(p[1])>.001);let V={D:d/100,R:1-d/100,I:0};
 if(C.ind){const z=indT(C,T.x,T.D,T.R),a=cl(d/100,.005,.995),D0=Math.max(.001,a-z.t*z.wD),R0=Math.max(.001,1-a-z.t*(1-z.wD)),k=(1-z.t)/(D0+R0);V={D:D0*k,R:R0*k,I:z.t}}return{sh:d,P,V,D:T.D,R:T.R}}
const winP=V=>V.I>V.D&&V.I>V.R?"I":V.D>V.R?"D":"R";
function pollOf(C,o={}){const x=shareOf(C,{...o,poll:1}),moe=cl(6-(G.hq&&G.hq.pol?2.2:0)-Math.min(2,C.rev)*.5,2.2,7),sd=o.st?o.st.charCodeAt(0)+o.st.charCodeAt(1):0,noise=(hn(C.hid.sd*3+sd,G.n.q)-.5)*2*moe*.5;return{...x,sh:x.sh+noise,moe}}
// ---- primaries and nominations
// What holding the seat is worth inside the party: a clean freshman is a wall; a scandal-hit, long-serving member in a
// hostile year is not. mdVuln is +1 when an incumbent looks weak, -1 when strong. Pure.
function incHold(c){const v=cl(typeof mdVuln=="function"?mdVuln(c):0,-1,1);return +cl(.5-.45*v,.05,.95).toFixed(2)}
// Party leaders and primary voters read the same checklist the candidacy screen shows (years in office, laws, allies, standing with leaders, a higher office or a national
// profile); viab() already caps the score at the weakest requirement plus one half, so the label the player sees is the standing used here. The screen promises that an unready run "will be uphill"; this is where that is true. Only the player is judged this way (NPC hopefuls carry their office in
// `hi` and their record in primScore). Statewide and presidential nominations weigh it most. Cached per quarter because the checklist scans every chamber.
const STDK={gov:2.5,uss:5,pres:5};
function stdTerm(C){const k=C&&C.k,w=STDK[k];if(!w||typeof ready!="function"||typeof viab!="function"||!G||!G.me)return 0;
 let v=0;try{v=cl((viab(k).s-.85)*w,-4,1);if((G.me.hi||0)>=2)v=Math.max(v,0)/* a governor, senator or president who has held office is already a recognised figure in the party */}catch(e){v=0}return v}
function pScore(C,c,p){const s=cs(C,c);return primScore(c,p)*.8+s.nid/100*1.4+s.fav/50+Math.log10(1+s.ad)*1.2+s.gnd/100*1.3+s.end*.5+(C.seat===c?incHold(c):0)+(c.P?(appr()-50)/40+(G.me.acc||[]).length*.15+stdTerm(C):0)+(c.mo||0)-ageDoubt(c)*.4}
// The primary, explained: the same factors pScore weighs, without the quarterly noise, so a player can see what to change.
// A row's `gain` is a counterfactual on the real model: the player's share if they were level with the leader on that measure today.
const PTERM={nid:["Name recognition","Town halls and appearances put your name in front of voters."],fav:["Favorability","Voters who like you turn out for you."],ad:["Advertising","Ads buy exposure, and it fades each quarter."],gnd:["Organization","Field work and volunteer leaders build a ground game."],end:["Endorsements","Officials and groups who back you lend their people."],party:["Party standing","Your votes and your platform decide how the party sees you."],inc:["Holding the seat","An incumbent starts with the party's advantage."],rec:["Record in office","Your approval and enacted laws are your record."],age:["Age","Past 72, party leaders doubt a nominee's stamina; the doubt grows each year."],std:["Qualifications","Party leaders weigh the offices you have held, your laws, your allies, your standing with leaders and your national profile: the checklist on the candidacy screen."],mo:["Momentum","A won round or a good headline carries into the next."]};
function pTerms(C,c,p){const s=cs(C,c);return{nid:s.nid/100*1.4,fav:s.fav/50,ad:Math.log10(1+s.ad)*1.2,gnd:s.gnd/100*1.3,end:s.end*.5,party:(primScore(c,p)-hn(c.id,G.n.q)*.7)*.8,inc:C.seat===c?incHold(c):0,rec:c.P?(appr()-50)/40+(G.me.acc||[]).length*.15:0,std:c.P?stdTerm(C):0,age:-ageDoubt(c)*.4,mo:c.mo||0}}
function primShares(C,L,p){const sc=L.map(c=>[c,pScore(C,c,p)]),T=sc.reduce((a,x)=>a+Math.exp(x[1]/1.5),0);return Object.fromEntries(sc.map(x=>[x[0].id,100*Math.exp(x[1]/1.5)/T]))}
function whyPrimary(C,p){const me=G.me,L=(C.hop[p]||[]).filter(x=>x!==me);if(!L.length)return null;
 const lead=L.slice().sort((a,b)=>pScore(C,b,p)-pScore(C,a,p))[0],base=primShares(C,C.hop[p],p)[me.id]||0,mine=pTerms(C,me,p),theirs=pTerms(C,lead,p),rows=[];
 for(const k in mine){const d=theirs[k]-mine[k];if(d<=.05||k==="mo")continue;const v=pScore(C,me,p)+d,sc=C.hop[p].map(c=>[c,c===me?v:pScore(C,c,p)]),T=sc.reduce((a,x)=>a+Math.exp(x[1]/1.5),0);
  rows.push({k,label:PTERM[k][0],help:PTERM[k][1],gain:100*Math.exp(v/1.5)/T-base})}
 return{lead,base,rows:rows.sort((a,b)=>b.gain-a.gain).slice(0,3)}}
// After a lost primary: the measured terms (the same ones shown before the vote) where the winner stood ahead of the player, largest first.
// The unmeasured part of a primary (late deciders, local turnout, the random draw) is never itemized; the text says so.
function primLoss(C,p,w){const me=G.me;if(!w||w===me)return"";let a,b;try{a=pTerms(C,me,p);b=pTerms(C,w,p)}catch(e){return""}
 const rows=Object.keys(a).filter(k=>k!=="mo"&&PTERM[k]&&b[k]-a[k]>.15).sort((x,y)=>(b[y]-a[y])-(b[x]-a[x])).slice(0,2).map(k=>PTERM[k][0].toLowerCase());
 return rows.length?` The measures that separated you were ${rows.join(" and ")}; part of any primary result cannot be measured in advance.`:` No measured advantage separated you from ${w.nm}; the margin came from what cannot be measured in advance.`}
function primStage(C){C.prim={};for(const p of["D","R"]){const L=C.hop[p];if(!L.length)continue;if(L.length==1){C.nom[p]=L[0];continue}
  let alive=L.slice();const rounds=[],nR=C.k=="pres"?3:1;
  for(let r=0;r<nR;r++){const sc=alive.map(c=>[c,pScore(C,c,p)+(hn(c.id,C.hid.sd+r*7)-.5)*2.2]),T=sc.reduce((a,x)=>a+Math.exp(x[1]/1.5),0),res=sc.map(x=>({id:x[0].id,sh:100*Math.exp(x[1]/1.5)/T})).sort((a,b)=>b.sh-a.sh);
   rounds.push({n:nR>1?["Early states","Super Tuesday","Convention"][r]:"Primary",res});const w=alive.find(c=>c.id==res[0].id);w.mo=(w.mo||0)+.7;cs(C,w).nid=cl(cs(C,w).nid+6,0,100);
   if(r<nR-1&&alive.length>2){const drop=alive.filter(c=>c.id==res[res.length-1].id)[0];alive=alive.filter(c=>c!==drop);rounds[r].drop=[drop.id]}}
  const w=alive.find(c=>c.id==rounds[rounds.length-1].res[0].id);C.nom[p]=w;C.prim[p]={rounds,win:w.id};
  for(const c of L)if(c!==w){if(!c.P){chron(c,`Lost the ${PN(p)} nomination for ${kn(C.k)}`);if(c.rsk>.8&&c.amb>.7&&!C.ind&&C.k!="seat"&&rnd()<.18){C.ind=c;C.indN="Independent"}}else C.out="primary"}}
 if(!C.ind&&C.k!="seat"&&C.k!="ss"&&rnd()<(C.k=="pres"?.45:.3)){const o=Object.assign(freshFor(C.ch=="PRES"||C.ch=="GOV"?"USS":C.ch,0,rnd()<.5?"D":"R"),{p:"I",ideo:gs()*.55,amb:.5,yrs:1,q:.3});o.pl=pick(["Libertarian","Green","Forward Alliance","Reform"]);o.nm=o.nm;C.ind=regCand(C,o);C.indN=o.pl}
 if(C.ind)cs(C,C.ind);C.ph="gen";C.log.unshift({q:G.n.q,t:"nominations settled: "+["D","R"].map(p=>C.nom[p]?`${C.nom[p].nm} (${p})`:"").join(" vs ")})}
// ---- opposing campaigns act on their own
function buyAds(C,c,amt,scope,att){const s=cs(C,c),side=c.p,u0=C.k=="pres"?amt/(2.5*totPop()):amt/UNT(C.k,C.st);s.sp+=amt;s.cash-=c.P?0:amt;
 let u=u0;if(C.k=="pres"&&scope&&scope!="nat"){u=amt/UNT("pres",scope);const a=C.sa[scope]||(C.sa[scope]={D:0,R:0,I:0});a[side]+=u}else s.ad+=u0;
 s.nid=cl(s.nid+6*u0*(1-s.nid/100)+(scope&&scope!="nat"?u*1.5:0),0,100);return u}
function buyField(C,c,amt,bonus){const s=cs(C,c),u=C.k=="pres"?amt/(2.5*totPop())*8:amt/UNT(C.k,C.st);s.sp+=amt;s.cash-=c.P?0:amt;s.gnd=cl(s.gnd+22*u*(1+(bonus||0)),0,100)}
function hit(C,from,to,u){const w=weak(C,to),t=cs(C,to),f=cs(C,from);const g=u*6*w[0]*(w[0]<.4?.25:1);t.fav=cl(t.fav-g,-60,60);if(w[0]<.4){f.fav=cl(f.fav-u*3,-60,60);return{back:1,w}}return{w}}
// An opposing campaign changes method as the race moves: a front-runner protects a lead, a candidate well behind goes on
// the attack (or to the doors when there is no money for air), and a thin ground game is rebuilt. Pure: the caller
// supplies the current two-party position.
function aiStyle(sh,cash,gnd,cur){if(sh>=56)return"frontrunner";if(sh<=44)return cash>=8?"attack":"ground";if(gnd<28)return"ground";return cur||"air"}
function aiAct(C,f){const gen=C.ph=="gen",all=gen?[C.nom.D,C.nom.R,C.ind]:[...C.hop.D,...C.hop.R],poll=gen?shareOf(C,{poll:1}):null;
 for(const c of all){if(!c||c.P)continue;const s=cs(C,c),inc=C.seat===c;
  if(gen&&poll){const own=c.p=="D"?poll.sh:c.p=="R"?100-poll.sh:(poll.V.I||0)*100;s.st=aiStyle(own,s.cash,s.gnd,s.st)}
  s.cash+=Math.round((6+rnd()*8)*FS[C.k]*(.6+c.amb*.6)*(inc?1.3:1)*(f>.2?1:.5));
  const amt=Math.round(s.cash*f);if(amt<1)continue;s.cash-=amt;const opp=gen?(c.p=="D"?C.nom.R:c.p=="R"?C.nom.D:C.nom.D):(C.hop[c.p].filter(x=>x!==c)[0]);
  if(C.k=="pres"){const near=Object.keys(G.S).map(id=>[id,Math.abs(shareOf(C,{st:id,dl:G.S[id].lean,poll:1}).sh-50)]).sort((a,b)=>a[1]-b[1]).slice(0,6).map(x=>x[0]);
   const nat=s.st=="air"?.4:.6;buyAds(C,c,amt*nat*(s.st=="ground"?.5:.8),"nat");near.forEach(id=>buyAds(C,c,amt*(1-nat)/6*(s.st=="ground"?.5:.8),id));if(s.st=="ground"||s.st=="frontrunner")buyField(C,c,amt*.3)}
  else if(s.st=="ground"){buyField(C,c,amt*.55);buyAds(C,c,amt*.45)}else if(s.st=="frontrunner"){buyAds(C,c,amt*.45);buyField(C,c,amt*.25)}else buyAds(C,c,amt);
  if(s.st=="attack"&&opp&&gen){const r=hit(C,c,opp,amt/UNT(C.k==("pres")?"pres":C.k,C.st)/(C.k=="pres"?totPop()*.4:1));if(opp.P&&rnd()<.5)C.atk=(C.atk||0)+1}
  if(inc&&rnd()<.5)s.end=Math.min(3,s.end+.15)}}
// ---- resolution
function stRes(C,id,dl){const x=shareOf(C,{st:id,dl}),w=winP(x.V);return{...x,w}}
function resolve(C){const res={k:C.k,yr:C.yr,D:C.nom.D,R:C.nom.R,I:C.ind,st:{}};
 if(C.k=="pres"){const ev={D:0,R:0,I:0},ids=Object.keys(G.S);for(const id of ids){const r=stRes(C,id,G.S[id].lean);ev[r.w]+=ev_(G.S[id]);res.st[id]={V:r.V,sh:r.sh,w:r.w};if(id==G.home)res.P=r.P}
  const r=stRes(C,"DC",78);ev[r.w]+=3;res.st.DC={V:r.V,sh:r.sh,w:r.w};res.ev=ev;const tot=ev.D+ev.R+ev.I,maj=ecMaj(tot),lead=ecWin(ev,maj);res.maj=maj;
  if(lead)res.w=lead;else{const ct=contingent(C,ev,res.st);res.cont=ct;res.w=ct.w}res.close=Object.entries(res.st).sort((a,b)=>Math.abs(a[1].sh-50)-Math.abs(b[1].sh-50)).slice(0,3).map(x=>x[0]+" "+f1(x[1].sh))}
 else{const r=shareOf(C,{});res.V=r.V;res.sh=r.sh;res.P=r.P;res.w=winP(r.V);res.bl=blocRes(C,r)}
 res.winner=res.w=="I"?C.ind:C.nom[res.w];C.res=res;return res}
// Electoral College: a majority of ALL electors is required; otherwise the House chooses among the top three, one vote per state delegation.
const ecMaj=tot=>Math.floor(tot/2)+1,ecWin=(ev,maj)=>["D","R","I"].find(p=>ev[p]>=maj)||null;
function contingent(C,ev,st){const top=["D","R","I"].filter(p=>(p=="I"?C.ind:C.nom[p])&&ev[p]>0).sort((a,b)=>ev[b]-ev[a]||(a<b?-1:1)).slice(0,3),dv={D:0,R:0,I:0},del=[];
 for(const id in G.S){const M=G.USH.filter(m=>m.st==id),n={D:0,R:0};M.forEach(m=>{if(m.p=="D"||m.p=="R")n[m.p]++});
  let w=n.D>n.R?"D":n.R>n.D?"R":null;if(!w||!top.includes(w)){const pv=st[id]&&top.includes(st[id].w)?st[id].w:top[0];if(!w||!top.includes(w))w=n.D==n.R?pv:top.includes("D")||top.includes("R")?pv:top[0]}
  dv[w]++;del.push([id,w])}
 const need=Math.floor(Object.keys(G.S).length/2)+1,lead=top.find(p=>dv[p]>=need);
 return{top,dv,need,w:lead||top[0],stalemate:!lead}}
const ev_=s=>typeof ev=="function"?ev(s):3;
function blocRes(C,r){const b=C.bl,P=["u","s","r"],d=r.V.D*100,sp={u:7,s:0,r:-8},t=P.reduce((a,k)=>a+b[k]*sp[k],0);return P.map(k=>({k,w:b[k],D:cl(d+sp[k]-t+ (cs(C,r.D).pr[k]-cs(C,r.R).pr[k])*3,5,95)}))}
function blitz(C){for(const c of[C.nom.D,C.nom.R,C.ind]){if(!c)continue;const s=cs(C,c),amt=c.P?G.cash:s.cash;if(amt<=0)continue;
  if(C.k=="pres"){const mg=c.P&&G.hq&&G.hq.mgr,near=Object.keys(G.S).map(id=>[id,Math.abs(shareOf(C,{st:id,dl:G.S[id].lean,poll:1}).sh-50)]).sort((a,b)=>a[1]-b[1]).slice(0,8).map(x=>x[0]);
   if(c.P){buyAds(C,c,amt*(mg?.35:1),"nat");if(mg)near.forEach(id=>buyAds(C,c,amt*.65/8,id))}else{buyAds(C,c,amt*.4,"nat");near.slice(0,6).forEach(id=>buyAds(C,c,amt*.6/6,id))}}
  else buyAds(C,c,amt);if(c.P)G.cash=0;else s.cash=0}}
