"use strict";
// The national race marks down a President with little public service (the Experience term in termsOf); this says so in plain words.
// Presidential experience: years as governor or U.S. Senator count 1.6 times (the Presidency is an executive job and a national one). Saves without the per-office record use the current stint.
function expYrs(){const me=G.me,h=me.hy,y=G.yrs||0,x=h?(h[1]||0)+(h[5]||0):(G.off==1||G.off==5?me.yrs||0:0);return y+.6*Math.min(y,x)}
function expLine(){const w=expYrs(),v=cl(w,0,16)*.3-4,n=Math.floor(G.yrs||0),ys=n+" year"+(n==1?"":"s"),x=Math.abs(w-(G.yrs||0))>.05?`, with years as governor or U.S. Senator counting extra (${w.toFixed(1)} in all)`:"";return v<-.05?`Experience: after ${ys} of public service${x}, voters mark you down ${Math.abs(v).toFixed(1)} points in the national race; the penalty ends at about 13 years.`:`Experience: with ${ys} of public service${x}, voters no longer mark you down${v>.05?` and it adds ${v.toFixed(1)} points`:""}.`}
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
// "seat" selects the held district. Rules follow the contest's recorded
// chamber, even after a loss has cleared the player's current office.
function contestOffice(C){
 if(C.k!=="seat")return C.k;
 switch(C.ch){case "SS":return "ss";case "USH":return "ush";case "USS":return "uss";default:return "seat"}
}
// Real-dollar display of campaign money. The game keeps its internal units (so win odds, difficulty and saves are unchanged); every campaign dollar on screen is shown at the real scale of the office
// being run for. Real winning-campaign anchors: U.S. House $2.79M (2022 average winner, Wikipedia "Campaign finance in the United States"); Senate about $3.96 per resident ($26.53M over the average
// state of 6.7M); President $1.175B (Harris campaign, FEC 2024); statehouse $1.7 and state senate $1.4 per resident of the district and governor $4 per resident are documented ESTIMATES
// (Michigan incumbents $173k and $337k, Wyoming $13k and $18k, Nebraska over $100k; Wisconsin's record 2022 governor race cost $164M). Game winner baselines (thousand game dollars, Ohio): see docs/research/campaign-money.md.
const MNYG={seat:37,ss:92,ush:63,uss:180/11.8,gov:193/11.8,pres:560};
// Real cost of an average winning campaign, in thousands of dollars (the figure the game's baseline winner spending is mapped onto).
// Senate and governor: $26.5 million at the average state (6.7 million people) times (population / 6.7 million) to the power 0.47. The exponent is a fit to FEC disbursements of the 59 Senate winners with data in 2022 and 2024
// (docs/research/campaign-money.md): cost grows with the square root of population, not in proportion, so California is about $61 million (Schiff 2024: $62.8 million) and Wyoming about $8 million (Barrasso: $6.9 million).
// The governor curve reuses the shape (ESTIMATE) and the $4 per resident anchor at the average state.
function mreal(k,st){const h=G.S[st||G.home],P=h.pop*1e6,z=SIZES[h.id]||[100,40],sq=Math.pow(h.pop/6.7,.47);
 return k=="seat"?1.7*P/z[0]/1000:k=="ss"?1.4*P/z[1]/1000:k=="ush"?2790:k=="uss"?26530*sq:k=="gov"?26800*sq:1074000}
function mfac(k,st){const h=G.S[st||G.home],game=k=="uss"||k=="gov"?MNYG[k]*h.pop:MNYG[k];return mreal(k,st)/game}
function moneyK(){if(G.camp)return contestOffice(G.camp);return MNYG[G.run]!=null?G.run:"seat"}
// One money format for the whole game: usdM (util.js, takes millions) when it exists; the older local spelling is only the fallback for a build without it.
function mnyF(d){if(typeof usdM==="function"&&Math.abs(d)>=1e6)return usdM(d/1e6);const a=Math.abs(d),t=(v,n)=>String(+v.toFixed(n));return a>=1e9?"$"+t(d/1e9,2)+" billion":a>=1e6?"$"+t(d/1e6,a>=1e7?1:2)+" million":a>=1e3?"$"+Math.round(d/1e3)+"k":"$"+Math.round(d)}
// Office funds, salaries and the staff budget are shown in dollars too. The game's quarterly figures are "funds you direct", the part of a real office allowance a member
// controls beyond the standing staff, so they sit at the scale of a congressional staff salary: one staffer-quarter (SAL = 5 game thousands) is about $19k, a staffer paid about $75k a year (ESTIMATE; a congressional staff pay source is still to verify).
const OFS=3.8;
function omny(x){return mnyF(x*1000*OFS)}
function mny(x,k,st){const h=typeof G!=="undefined"&&G&&G.S&&G.S[st||G.home];return h?mnyF(x*1000*mfac(k||moneyK(),st)):"$"+Math.round(x)+"k"}
const UNT=(k,st)=>k=="seat"?18:k=="ss"?30:k=="ush"?60:k=="pres"?2.5*(G.S[st||G.home].pop):4*(G.S[st||G.home].pop);
function issuesOf(st){const s=G.S[st]||h0(),v={hou:(s.h-5)*.9,wel:(s.pov-11)/3,edu:.2,hlt:.3,inf:.15,jobs:(s.u-4.5)*.8,tax:.35};
 return Object.keys(v).map(k=>[k,v[k]+hn(st.charCodeAt(0)+st.charCodeAt(1)*7,k.charCodeAt(0))*.9]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>({k:x[0],sal:cl(.5+x[1]*.25,.35,1.4)}))}
function blocsOf(st){const s=G.S[st]||h0(),u=cl(.14+s.pop/45+hn(st.charCodeAt(0)+st.length,3)*.22,.12,.6),r=cl(.52-u*.7+(hn(st.charCodeAt(1),9)-.5)*.2,.08,.6);return{u,r,s:1-u-r}}
// Campaign-depth v1 applies only to newly declared player races. Legacy
// active campaigns and background elections retain their original calibration.
const persona=c=>{const g=(v,d)=>v==null?d:v,m=g(c.cash,30)/60;return{hawk:cl(g(c.rsk,.5)+.4*g(c.amb,.5)-.3*g(c.int,.5),0,1.2),field:cl(g(c.loy,.5)+.25*(1-m),0,1.3),purse:cl(m,0,1.5)}};
function openStyle(c,inc){const z=persona(c);return z.hawk>.78&&!inc?"attack":inc&&z.hawk<.7?"frontrunner":z.purse>.62&&z.field<.62?"air":z.field>=.62||z.purse<.45?"ground":inc?"frontrunner":"air"}
function csNew(C,c){const inc=C.seat===c;return{nid:cl(10+(c.hi||0)*16+(c.yrs||0)*1.5+(inc?32:0)+(c.P?(G.me.nid||0)*.5:0)+rnd()*10,4,97),fav:Math.round(gs()*5)-(c.sc?14:0),ad:0,gnd:cl(15+rnd()*18,0,100),pr:{u:.1,s:.1,r:.1},end:0,deb:0,prep:0,cash:c.P?G.cash:Math.round((c.cash||30)*FS[contestOffice(C)]*(inc?1.3:1)*(.7+(c.amb||.5)*.6)),sp:0,st:C.depth===1&&!c.P?openStyle(c,inc):c.rsk>.62?"attack":c.loy>.62||(c.cash||30)<28?"ground":inc?"frontrunner":"air"}}
// Old saves could contain an independent entrant with no stock. Repair once during
// career loading on a contest-local seeded stream, preserving the career's RNG.
function restoreIndependentStock(C){const c=C.ind,keep=R;
 R=(Math.imul((C.id|0)^0x51ed270b,0x9e3779b1)^Math.imul((c.id|0)^0x85ebca6b,0xc2b2ae35))|0;
 try{C.cs[c.id]=csNew(C,c)}finally{R=keep}}
const cs=(C,c)=>C.cs[c.id]||(C.cs[c.id]=csNew(C,c)),cand=(C,p)=>C.nom[p]||(C.hop[p]||[]).slice().sort((a,b)=>pScore(C,b,p)-pScore(C,a,p))[0]||null,STRAT={attack:"hard-hitting attack campaign",ground:"grassroots organization",frontrunner:"cautious front-runner campaign",air:"heavy television advertising"};
function regCand(C,c){if(c.P||chOf(c)||c.now||pool()[c.id])return c;c.out={q:G.n.q,how:"candidate"};c.lv=c.lv||C.ch;pool()[c.id]=c;return c}
function weak(C,c){const o=[];if(c.sc)o.push([.9,"an ethics scandal"]);if(c.P){if((C.abs||0)>=3)o.push([.35+(C.abs||0)*.1,"missing votes to campaign"]);if(G.trk<-1)o.push([.6,"bills that failed"]);if(appr()<45)o.push([.5,"low approval"])}
 else{const mis=Math.abs(c.ideo+C.dl/40*.6);if(mis>.6)o.push([.6,"positions out of step with the district"]);if((c.yrs||0)<1&&!C.seat)o.push([.4,"never having held office"]);if((c.yrs||0)>10&&(c.int||.5)<.4)o.push([.5,"a career politician with a spotty word"]);if((c.cash||30)<25)o.push([.3,"a thin war chest"])}
 return o.sort((a,b)=>b[0]-a[0])[0]||[.25,""]}
function strengths(C,c){const o=[],s=cs(C,c);if(s.nid>60)o.push("well known");if(C.seat===c)o.push("the incumbent");if(s.cash>(UNT(contestOffice(C),C.st)*8))o.push("well funded");if(c.int>.7)o.push("trusted to keep their word");if(s.gnd>45)o.push("a strong ground organization");if((c.hi||0)>=2)o.push("a statewide profile");return o.slice(0,3)}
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
 // Rank only seats actually up this cycle when possible (North Dakota staggers its lower house).
 // If none are up, retain the reference seat so availability can explain its next election.
 const ballot=M.filter(m=>seatUpC(G.home,"SH",yr,m));
 return (ballot.length?ballot:M).sort((a,b)=>rank(a)-rank(b)||Math.abs(a.dl-dl)-Math.abs(b.dl-dl)||a.id-b.id)[0]}
// ---- building a contest
function buildContest(k,yr,o={}){const me=G.me,h=h0(),C={id:G.cid=(G.cid||0)+1,k,yr,st:G.home,dl:h.lean,ch:null,seat:null,hop:{D:[],R:[]},nom:{D:null,R:null},ind:null,ph:"prim",cs:{},sa:{},log:[],rev:0,abs:0,res:null,prim:null,player:!o.npc,qs:0};
 if(C.player)C.depth=1;
 const cl2=(a,b)=>Math.abs(a.dl-me.dl)-Math.abs(b.dl-me.dl);
 if(k=="seat"){const c=pch();C.ch=c||"SH";C.seat=c?members(c).find(m=>m.P):(G.off==0?me:recruitSeat(me,yr));if(c&&c!="SH")C.st=G.home;C.dl=c==="USS"?h.lean:C.seat?C.seat.dl:me.dl}
 else if(k=="ss"){C.ch="SS";C.seat=raceSeat("ss",yr);C.dl=C.seat.dl}
 else if(k=="ush"){C.ch="USH";C.seat=G.USH.filter(m=>m.st==G.home&&!m.P).sort(cl2)[0];C.dl=C.seat.dl}
 else if(k=="uss"){C.ch="USS";C.seat=G.USS.find(m=>m.st==G.home&&m.cls==clsOf(yr))||null;C.dl=h.lean}
 else if(k=="gov"){C.ch="GOV";C.seat=G.gov;C.dl=h.lean}else{C.ch="PRES";C.seat=G.prs;C.dl=0}
 if(C.seat&&C.seat.P)C.seat=me;const hd=o.npc&&C.seat&&C.seat.P?null:C.seat;let runs=true;if(o.npc&&C.seat&&C.seat.P)C.seat=null; if(hd&&!hd.P)runs=willRun(hd,k,yr,C.st);C.runs=runs;
 for(const p of["D","R"]){const L=C.hop[p];if(hd&&runs&&hd.p==p&&!hd.P&&hd.aff!="I")L.push(hd);
  if(!o.npc&&hd&&hd.P&&me.p==p&&me.aff!="I")L.push(me);
  if(!o.npc&&me.p==p&&me.aff!="I"&&!L.includes(me))L.push(me);
  const need=(k=="gov"||k=="pres")?(L.length?0:2):(L.length?0:1);
  if(k=="gov"||k=="pres"){for(const x of hopefuls(k,p,!runs&&hd&&hd.p===p?4:3)){if(L.length>=3)break;if(!L.includes(x)&&!(hd&&hd.P&&x===hd)&&!(!runs&&hd&&x.id===hd.id))L.push(x)}}
  else{for(let i=0;i<need;i++){const ex=p!=(hd&&hd.p)||!hd?mdChallenger(C.ch,p,hd&&hd.P?me:hd):null;if(ex){ex.w.cq=Y0();L.push(ex.w);continue}const cb=comebacks(p,C.ch,C.st);const c=cb.length&&rnd()<.3?(cb[0].q=.45+cb[0].amb*.4,cb[0]):freshFor(C.ch,C.dl,p);L.push(c)}
   if(L.length==1&&hd&&L[0]===hd&&hn(hd.id,yr+9)<(.1+(hd.sc?.3:0)+Math.abs(hd.ideo)*.1))L.push(freshFor(C.ch,C.dl,p))}
  // An open seat draws a field: a first-time candidate is not simply handed the party's nomination because the seat is
  // vacant. One credible rival joins the player's own primary (and only that: a sitting incumbent is not given a primary
  // opponent just to make the race look busy).
  if(!o.npc&&k=="seat"&&!runs&&p===me.p&&L.includes(me)&&L.length<2){const rv=freshFor(C.ch,C.dl,p);rv.q=.35+rnd()*.4;L.push(rv)}
  L.forEach(x=>regCand(C,x))}
 if(!o.npc&&me.aff=="I"){C.ind=me;C.indN="Independent";regCand(C,me)}
 if(hd&&runs&&hd.aff=="I"&&!hd.P){C.ind=hd;C.indN=hd.pl||"Independent";regCand(C,hd)}
 C.iss=issuesOf(C.st);C.bl=blocsOf(C.st);C.hid={nz:gs()*1.5,ld:gs()*.9,tu:gs()*.8,sw:gs()*1.3,sd:C.id*17+yr};
 [...C.hop.D,...C.hop.R].forEach(x=>cs(C,x));
 // Independent entrants also need a campaign stock at declaration, not on the first poll/read.
 if(C.ind)cs(C,C.ind);return C}
// ---- the vote model (always explainable; hidden terms exist but are not shown)
function recT(C,c,k){if(c.P){const L=(G.me.acc||[]).filter(a=>a.iss.includes(k)).length,E=(G.me.eff||{})[k]||0;return Math.min(1,L*.45)+Math.min(.24,E*.06)}return c.cat==k?.3:0}
// Voters weigh a candidate's age: no penalty up to 72, then a growing doubt about stamina (about 0.18 points of vote share per year, at most 5; party leaders weigh it in primaries too, at 0.4 of that), applied
// to both nominees by the same rule. Positive favours the Democrat. Public information, so it is part of polls. (docs/research/career-progression.md)
const AGE_FROM=72,ageDoubt=c=>{const a=c&&typeof ageOf=="function"?ageOf(c):0;return a>AGE_FROM?cl(Math.min(a-AGE_FROM,8)*.18+Math.max(a-80,0)*.5,0,12):0};
const ageGap=(D,R)=>+(ageDoubt(R)-ageDoubt(D)).toFixed(2);
// The campaign message: the issue the player chooses to run on. Voters already weigh each salient issue by who owns it and whose record backs it (isT above); running on
// an issue counts it a second time, so it helps where your party owns the issue and you can point to a record, and it backfires where the opponent has the stronger claim.
// An issue that is not salient in this race moves few votes. Changing the message after it was set reads as inconsistency (C.flip). Pure: no random numbers, nothing written.
function msgIssue(C,iss,k){const x=(iss||[]).find(y=>y.k==k);return x?x.sal:.3}
function msgPts(C,D,R,iss,k){return msgIssue(C,iss,k)*(ISSD[k]*.9+recT(C,D,k)-recT(C,R,k))*.9}
function msgTerms(C,D,R,iss,s1){if(!C.msg||!ISSN[C.msg])return[];const o=[["Campaign message ("+ISSN[C.msg]+")",+msgPts(C,D,R,iss,C.msg).toFixed(2)]];if(C.flip>0)o.push(["Message discipline",+(-s1*.4*C.flip).toFixed(2)]);return o}
function termsOf(C,o={}){const k=contestOffice(C),st=o.st||C.st,S=G.S[st]||h0(),D=cand(C,"D"),R=cand(C,"R"),d=cs(C,D),r=cs(C,R),fq=k=="pres"||k=="uss"||k=="ush",mood=fq?.6*S.mood+.4*G.n.mood:.6*h0().mood+.4*G.n.mood,ps=fq?G.n.pp:G.gov.p,dl=o.dl!=null?o.dl:C.dl,sa=C.sa[st]||{D:0,R:0},bl=blocsOf(st),iss=k=="pres"?issuesOf(st):C.iss,s1=G.me.p=="D"?1:-1;
 const pb=["u","s","r"].reduce((a,b)=>a+bl[b]*(d.pr[b]-r.pr[b]),0)*2.4,isT=iss.reduce((a,x)=>a+x.sal*(ISSD[x.k]*.9+recT(C,D,x.k)-recT(C,R,x.k))*.9,0);
 const ex=[["Name recognition",1.8*(d.nid-r.nid)/100],["Favorability",3*(d.fav-r.fav)/100],["Advertising",A_(d.ad+(sa.D||0))-A_(r.ad+(sa.R||0))],["Ground game",1.8*(d.gnd-r.gnd)/100],["Local presence",pb],["Endorsements",cl(d.end-r.end,-3,3)],["Local issues",isT]];
 {const ag=ageGap(D,R);if(ag)ex.push(["Age and stamina",ag])}
 if(D&&R){const td=natTide();ex.push(["National tide",+((D.p===td.pp?-1:1)*td.s*(TWS[k]||.45)).toFixed(2)]);
  const ic=C.seat&&(C.seat===D||C.seat===R)?C.seat:null;
  if(ic){const sg=ic.p==="D"?1:-1;ex.push(["Incumbent’s record",+(-sg*1.5*cl(mdVuln(ic),-1,1)).toFixed(2)])}}
 if(C.ph!="prim"||o.late)ex.push(["Debate",cl(d.deb-r.deb,-3,3)]);
 if(D.P||R.P||C.ind&&C.ind.P){const pe=pollEx(k);ex.push(...pe,...wrTerms(C,s1),...msgTerms(C,D,R,iss,s1),["Experience",s1*(cl(k=="pres"?expYrs():G.yrs,0,k=="pres"?16:12)*.3-(k=="pres"?4:2)+(G.me.cit&&!G.me.held&&G.me.gr&&k=="seat"?cl((G.me.gr.acc||[]).reduce((a,x)=>a+(x.lost?.15:x.part?.35:.6),0),0,1.7):0))])}
 if(!o.poll){ex.push(["Late deciders",C.hid.ld],["Turnout",C.hid.tu*(d.gnd-r.gnd)/60])}
 const nz=o.poll?0:(k=="pres"?C.hid.sw+(hn(st.charCodeAt(0)*31+st.charCodeAt(1),C.hid.sd)-.5)*3.4:C.hid.nz);
 return{D,R,x:vs({dl,ci:D.ideo,oi:R.ideo,mood,ps,iD:C.seat===D,iR:C.seat===R,sD:0,sR:0,ex,nz})}}
function indT(C,x,D,R,st=C.st){const I=C.ind,i=cs(C,I),sa=C.k==="pres"?(C.sa?.[st]?.I||0):0,dis=cl(-(cs(C,D).fav+cs(C,R).fav)/60,0,1),t=cl(.012+.0011*i.nid+.0006*i.gnd+.012*A_(i.ad+sa)+.025*dis+.2*dis*i.nid/100*(i.gnd/100+.4)+(I.P?.015:0)+(C.seat===I?.1:0),.01,I.P||I===G.me?.62:.42),pD=1/(.2+Math.abs(I.ideo-D.ideo)),pR=1/(.2+Math.abs(I.ideo-R.ideo));return{t:I.mnr?cl(t*.25,.004,.03):t,wD:pD/(pD+pR)}}
// An independent or minor-party candidate draws from each party's voters in proportion to the votes that party would have had and to how close
// the candidate stands to it, and a party's nominee always keeps a core of its own voters (partisans who vote the party line): real
// governor races show it. Colorado 2010: the Republican nominee kept 11% against a 36% independent; no nominee has finished near 2% in a statewide race.
const CORE=.4;
function indV(a,z){const wD=z.wD,wa=wD*a,wr=(1-wD)*(1-a),sD=wa/Math.max(1e-9,wa+wr);let lD=Math.min(z.t*sD,a*(1-CORE)),lR=Math.min(z.t*(1-sD),(1-a)*(1-CORE));return{D:a-lD,R:1-a-lR,I:lD+lR}}
function shareOf(C,o={}){const T=termsOf(C,o),d=cl(T.x.sh,.5,99.5),P=T.x.P.filter(p=>p[0]!="Campaign money"&&Math.abs(p[1])>.001);let V={D:d/100,R:1-d/100,I:0};
 if(C.ind){const z=indT(C,T.x,T.D,T.R,o.st),a=cl(d/100,.005,.995),V0=indV(a,z);V=V0;if(V.I>0&&rcvOn(C,o.st||C.st)&&C.nom.D&&C.nom.R&&C.ind)V.w=rcvWin(V,z,C)}return{sh:d,P,V,D:T.D,R:T.R}}
const winP=V=>V.w?V.w:V.I>V.D&&V.I>V.R?"I":V.D>V.R?"D":"R";
// An exact tie for first place is settled by a fair draw, as the law of most states provides (NCSL, "Resolving Tied Elections for Legislative Offices": drawing lots or a coin toss in many states, a recount first in some).
// The draw is a fixed hash of the race, so it never consumes the random stream and a reloaded game draws the same name.
function tieDraw(C,V){if(!V||V.w)return null;const e=["D","R","I"].filter(p=>V[p]>0).sort((a,b)=>V[b]-V[a]);if(e.length<2||V[e[0]]-V[e[1]]>1e-9)return null;const t=e.filter(p=>V[e[0]]-V[p]<=1e-9);return t[Math.floor(hn(C.id||1,(C.yr||0)*31+7)*t.length)]}
function pollOf(C,o={}){const x=shareOf(C,{...o,poll:1}),moe=cl(6-(G.hq&&G.hq.pol?2.2:0)-Math.min(2,C.rev)*.5,2.2,7),sd=o.st?o.st.charCodeAt(0)+o.st.charCodeAt(1):0,noise=(hn(C.hid.sd*3+sd,G.n.q)-.5)*2*moe*.5;return{...x,sh:x.sh+noise,moe}}
// ---- primaries and nominations
// What holding the seat is worth inside the party: a clean freshman is a wall; a scandal-hit, long-serving member in a
// hostile year is not. mdVuln is +1 when an incumbent looks weak, -1 when strong. Pure.
function incHold(c){const v=cl(typeof mdVuln=="function"?mdVuln(c):0,-1,1);return +cl(.5-.45*v,.05,.95).toFixed(2)}
// Party leaders and primary voters read the same checklist the candidacy screen shows (years in office, laws, allies, standing with leaders, a higher office or a national
// profile); viab() already caps the score at the weakest requirement plus one half, so the label the player sees is the standing used here. The screen promises that an unready run "will be uphill"; this is where that is true. Only the player is judged this way (NPC hopefuls carry their office in
// `hi` and their record in primScore). Statewide and presidential nominations weigh it most. Cached per quarter because the checklist scans every chamber.
const STDK={gov:2.5,uss:5,pres:5};
function stdTerm(C){const k=C&&contestOffice(C),w=STDK[k];if(!w||typeof ready!="function"||typeof viab!="function"||!G||!G.me)return 0;
 let v=0;try{v=cl((viab(k).s-.85)*w,-4,1);if((G.me.hi||0)>=2)v=Math.max(v,0)/* a governor, senator or president who has held office is already a recognised figure in the party */}catch(e){v=0}return v}
function pScore(C,c,p){const s=cs(C,c);return primScore(c,p)*.8+s.nid/100*1.4+s.fav/50+Math.log10(1+s.ad)*1.2+s.gnd/100*1.3+s.end*.5+(C.seat===c?incHold(c):0)+(c.P?(appr()-50)/40+(G.me.acc||[]).length*.15+stdTerm(C):0)+(c.mo||0)-ageDoubt(c)*.4-(psys(C)?1.2*Math.abs(c.ideo+C.dl/40*.6):0)}
// The primary, explained: the same factors pScore weighs, without the quarterly noise, so a player can see what to change.
// A row's `gain` is a counterfactual on the real model: the player's share if they were level with the leader on that measure today.
const PTERM={fit:["Fit with the whole electorate","In a top-two or top-four primary every voter chooses, so a candidate close to the district's center does better than the party's base favorite."],nid:["Name recognition","Town halls and appearances put your name in front of voters."],fav:["Favorability","Voters who like you turn out for you."],ad:["Advertising","Ads buy exposure, and it fades each quarter."],gnd:["Organization","Field work and volunteer leaders build a ground game."],end:["Endorsements","Officials and groups who back you lend their people."],party:["Party standing","Your votes and your platform decide how the party sees you."],inc:["Holding the seat","An incumbent starts with the party's advantage."],rec:["Record in office","Your approval and enacted laws are your record."],age:["Age","Past 72, party leaders doubt a nominee's stamina; the doubt grows each year."],std:["Qualifications","Party leaders weigh the offices you have held, your laws, your allies, your standing with leaders and your national profile: the checklist on the candidacy screen."],mo:["Momentum","A won round or a good headline carries into the next."]};
function pTerms(C,c,p){const s=cs(C,c);return{nid:s.nid/100*1.4,fav:s.fav/50,ad:Math.log10(1+s.ad)*1.2,gnd:s.gnd/100*1.3,end:s.end*.5,party:(primScore(c,p)-hn(c.id,G.n.q)*.7)*.8,inc:C.seat===c?incHold(c):0,rec:c.P?(appr()-50)/40+(G.me.acc||[]).length*.15:0,std:c.P?stdTerm(C):0,age:-ageDoubt(c)*.4,fit:-(psys(C)?1.2*Math.abs(c.ideo+C.dl/40*.6):0),mo:c.mo||0}}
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
// Share of the vote a primary winner needs to avoid a runoff, by state (Alabama, Arkansas, Georgia, Mississippi, Oklahoma, South Carolina and Texas: a majority; North Carolina 30%; South Dakota 35% for its federal and governor primaries). Source: The Downballot's 2026 election calendar; docs/research/primary-rules.md
// Primary and general-election systems (docs/research/primary-rules.md). In a top-two or top-four primary every voter chooses from one ballot of all candidates, so a candidate close to the whole
// electorate does better than the party's pure base choice; the game still ends with one nominee per party (the real November pair can be two of one party, a documented simplification).
// Alaska counts ranked choices in November, and Maine in November federal races. Louisiana's governor and legislature are marked "to verify" in the research note.
const PSYS={CA:{k:"t2",no:["pres"]},WA:{k:"t2",no:["pres"]},AK:{k:"t4",no:["pres"]},LA:{k:"t2",only:["gov","seat","ss"]},NE:{k:"t2",only:["seat","ss"]}};
const RCVG={AK:["seat","ss","ush","uss","gov","pres"],ME:["ush","uss","pres"]};
function psys(C){const e=PSYS[C&&C.st];if(!e||!C)return null;const k=contestOffice(C);if(e.no&&e.no.includes(k))return null;if(e.only&&!e.only.includes(k))return null;return e.k}
function rcvOn(C,st){const l=RCVG[st||C.st];return !!l&&l.includes(contestOffice(C))}
// Instant runoff among three candidates: with no majority the weakest is eliminated and its voters go to the other two in proportion to how close each stands to them (ideology; the independent's own pull on both parties is z.wD).
function rcvWin(V,z,C){const m=["R","D","I"].sort((a,b)=>V[b]-V[a]);/* an exact tie after the transfers is drawn by lot (tieDraw) */if(V[m[0]]>.5)return m[0];const lo=m[2],a=m[0],b=m[1],id=x=>x=="I"?C.ind.ideo:C.nom[x].ideo;
 let w;if(lo=="I"){w=a=="D"?z.wD:1-z.wD}else{const pa=1/(.2+Math.abs(id(lo)-id(a))),pb=1/(.2+Math.abs(id(lo)-id(b)));w=pa/(pa+pb)}
 const x=V[a]+V[lo]*w,y=V[b]+V[lo]*(1-w);return Math.abs(x-y)<1e-9?tieDraw(C,{[a]:1,[b]:1}):x>y?a:b}
const RUNOFF={AL:50,AR:50,GA:50,MS:50,NC:30,OK:50,SC:50,SD:35,TX:50};
function primStage(C){C.prim={};for(const p of["D","R"]){const L=C.hop[p];if(!L.length)continue;if(L.length==1){C.nom[p]=L[0];continue}
  let alive=L.slice();const rounds=[],nR=C.k=="pres"?3:1;
  for(let r=0;r<nR;r++){const sc=alive.map(c=>[c,pScore(C,c,p)+(hn(c.id,C.hid.sd+r*7)-.5)*2.2]),T=sc.reduce((a,x)=>a+Math.exp(x[1]/1.5),0),res=sc.map(x=>({id:x[0].id,sh:100*Math.exp(x[1]/1.5)/T})).sort((a,b)=>b.sh-a.sh);
   rounds.push({n:nR>1?["Early states","Super Tuesday","Convention"][r]:psys(C)=="t2"?"Top-two primary":psys(C)=="t4"?"Top-four primary":"Primary",res});const w=alive.find(c=>c.id==res[0].id);w.mo=(w.mo||0)+.7;cs(C,w).nid=cl(cs(C,w).nid+6,0,100);
   if(r<nR-1&&alive.length>2){const drop=alive.filter(c=>c.id==res[res.length-1].id)[0];alive=alive.filter(c=>c!==drop);rounds[r].drop=[drop.id]}}
  // Runoff states: without a majority (or the state's lower threshold) on the first ballot the top two meet again. docs/research/primary-rules.md
  if(nR==1&&alive.length>2&&C.k!="pres"){const th=RUNOFF[C.st],r0=rounds[0].res;if(th&&r0[0].sh<th){const two=r0.slice(0,2).map(x=>alive.find(c=>c.id==x.id)),sc2=two.map(c=>[c,pScore(C,c,p)+(hn(c.id,C.hid.sd+31)-.5)*2.2]),T2=sc2.reduce((a,x)=>a+Math.exp(x[1]/1.5),0),res2=sc2.map(x=>({id:x[0].id,sh:100*Math.exp(x[1]/1.5)/T2})).sort((a,b)=>b.sh-a.sh);
   rounds[0].drop=r0.slice(2).map(x=>x.id);rounds[0].n="First ballot";rounds.push({n:"Runoff",res:res2});const rw=two.find(c=>c.id==res2[0].id);rw.mo=(rw.mo||0)+.4}}
  const w=alive.find(c=>c.id==rounds[rounds.length-1].res[0].id);C.nom[p]=w;C.prim[p]={rounds,win:w.id};
  for(const c of L)if(c!==w){if(!c.P){chron(c,`Lost the ${PN(p)} nomination for ${kn(contestOffice(C))}`);if(c.rsk>.8&&c.amb>.7&&!C.ind&&C.k!="seat"&&rnd()<.04){C.ind=c;C.indN="Independent";c.mnr=0}}else C.out="primary"}}
 if(!C.ind&&C.k!="seat"&&C.k!="ss"&&rnd()<(C.k=="pres"?.45:.3)){const o=Object.assign(freshFor(C.ch,0,rnd()<.5?"D":"R"),{p:"I",ideo:gs()*.55,amb:.5,yrs:1,q:.3});o.mnr=hn(o.id||0,C.yr+7)<(C.k=="pres"?.7:.92)?1:0;o.pl=pick(["Libertarian","Green","Forward Alliance","Reform"]);o.nm=o.nm;C.ind=regCand(C,o);C.indN=o.pl}
 if(C.ind)cs(C,C.ind);C.ph="gen";C.log.unshift({q:G.n.q,t:"nominations settled: "+["D","R"].map(p=>C.nom[p]?`${C.nom[p].nm} (${p})`:"").join(" vs ")})}
// The ledger is read-only on screen render, seeded from older saves on an
// action or quarter. A previously banked endorsement is never credited twice.
function endBacking(C,id){if(!C)return null;const v=C.en&&C.en[id];if(v!=null)return v;return C.cs?.[G.me.id]?.el?.some(x=>String(x)===String(id))?G.me.id:null}
function endLedger(C){const en=C.en||(C.en={});for(const id of C.cs?.[G.me.id]?.el||[])if(en[id]==null)en[id]=G.me.id;return en}
function endRival(C,m){const id=m&&endBacking(C,m.id);if(id==null||String(id)===String(G.me.id))return null;return who(id)||{id,nm:"another candidate"}}
function endorsers(C){const o=[],add=(m,t,v)=>{if(m&&!m.P&&m.id!=null&&!o.some(x=>x.m.id===m.id))o.push({m,t,v})};
 if(!["seat","ss"].includes(contestOffice(C)))add(G.gov,"Governor",1.2);
 for(const c of CHALL){const l=G.ld&&G.ld[c];if(l){add(who(l.lead),CHN[c]+" "+LEADN[c],.8);add(who(l.min),CHN[c]+" minority leader",.8)}}
 CHALL.flatMap(members).filter(m=>!m.P&&m.id!=null).sort((a,b)=>(b.yrs||0)-(a.yrs||0)||a.id-b.id).slice(0,6).forEach(m=>add(m,"Senior colleague",.4));return o}
function endAff(C,m,c){const s=C.cs[c.id];return .9-1.4*Math.abs((m.ideo||0)-(c.ideo||0))+(C.seat===c?.25:0)+.3*(c.int??.5)+.12*(c.hi||0)+.2*(s.nid||0)/100+.15*(s.gnd||0)/100+(c.P?cl((m.rel||0)/40,-.6,.8):(hn(m.id*7+c.id,3)-.5)*.5)-(c.sc?.6:0)}
function endMarket(C){endLedger(C);if(C.depth!==1||C.ph!=="prim")return;
 for(const {m,t,v} of endorsers(C)){if(endBacking(C,m.id)!=null)continue;const L=(C.hop[m.p]||[]).filter(c=>c&&c.id!==m.id&&C.cs[c.id]);if(L.length<2)continue;
  const scores=L.map(c=>[c,endAff(C,m,c)]).sort((a,b)=>b[1]-a[1]||a[0].id-b[0].id),best=scores[0][0];
  if(scores[0][1]<.2||hn(m.id*3+7,C.id*29+G.n.q)>.5)continue;
  if(L.some(c=>c.P)&&!best.P)continue; // do not silently handicap the player's primary.
  C.en[m.id]=best.id;const s=C.cs[best.id];s.end=Math.min(3,s.end+v*.5);
  if(best.P){s.el=(s.el||[]).concat(m.id);remember(m,"help",2,"endorsed your campaign",0)}
  C.log.unshift({q:G.n.q,t:m.nm+" ("+t+") endorses "+(best.P?"you":best.nm)})}}
function endSettle(C,w){if(!C.player||C.endSettled)return;endLedger(C);C.endSettled=1;
 for(const id of Object.keys(C.en)){const m=who(+id),cid=C.en[id];if(!m||m.P)continue;
  if(String(cid)===String(G.me.id))remember(m,w===G.me?"help":"note",w===G.me?2:-1.5,w===G.me?"your win vindicated their endorsement":"they spent their endorsement on you and you lost",0);
  else if(w===G.me)remember(m,"rival",-3,"you beat the candidate they endorsed",0)}}
// ---- opposing campaigns act on their own
function buyAds(C,c,amt,scope,att){const s=cs(C,c),side=c===C.ind?"I":c.p,u0=C.k=="pres"?amt/(2.5*totPop()):amt/UNT(contestOffice(C),C.st);s.sp+=amt;s.cash-=c.P?0:amt;
 let u=u0;if(C.k=="pres"&&scope&&scope!="nat"){u=amt/UNT("pres",scope);const a=C.sa[scope]||(C.sa[scope]={D:0,R:0,I:0});a[side]=(a[side]||0)+u}else s.ad+=u0;
 s.nid=cl(s.nid+6*u0*(1-s.nid/100)+(scope&&scope!="nat"?u*1.5:0),0,100);return u}
function buyField(C,c,amt,bonus){const s=cs(C,c),u=C.k=="pres"?amt/(2.5*totPop())*8:amt/UNT(contestOffice(C),C.st);s.sp+=amt;s.cash-=c.P?0:amt;s.gnd=cl(s.gnd+22*u*(1+(bonus||0)),0,100)}
function hit(C,from,to,u){const w=weak(C,to),t=cs(C,to),f=cs(C,from);const g=u*6*w[0]*(w[0]<.4?.25:1);t.fav=cl(t.fav-g,-60,60);if(w[0]<.4){f.fav=cl(f.fav-u*3,-60,60);return{back:1,w}}return{w}}
// An opposing campaign changes method as the race moves: a front-runner protects a lead, a candidate well behind goes on
// the attack (or to the doors when there is no money for air), and a thin ground game is rebuilt. Pure: the caller
// supplies the current two-party position.
function aiStyle(sh,cash,gnd,cur,z){const h=z?z.hawk:.5;if(sh>=56-6*(.5-h))return"frontrunner";if(sh<=44+4*(h-.5))return cash>=8&&h>=.35?"attack":cash>=8&&z&&z.purse>.5?"air":"ground";if(gnd<28&&!(z&&z.purse>.62&&z.field<.6))return"ground";return cur||"air"}
function campaignOwnShare(C,c,poll){return C.ind?100*poll.V[c===C.ind?"I":c===C.nom.D?"D":"R"]:c.p==="D"?poll.sh:c.p==="R"?100-poll.sh:(poll.V.I||0)*100}
function donorFactor(C,c,gen,poll){if(C.depth!==1)return 1;let sd=0;if(gen&&poll)sd=(campaignOwnShare(C,c,poll)-50)/120;else {const L=C.hop[c.p]||[];if(L.length>1&&L.every(x=>C.cs[x.id])){const p=primShares(C,L,c.p);sd=(p[c.id]*L.length/100-1)*.18}}return cl(1+sd+.04*Math.min(3,C.cs[c.id].end),.75,1.25)}
function aiAct(C,f){const gen=C.ph=="gen",all=gen?[C.nom.D,C.nom.R,C.ind]:[...C.hop.D,...C.hop.R],poll=gen?shareOf(C,{poll:1}):null;
 for(const c of all){if(!c||c.P)continue;const s=cs(C,c),inc=C.seat===c;
  if(gen&&poll){const own=campaignOwnShare(C,c,poll);s.st=aiStyle(own,s.cash,s.gnd,s.st,C.depth===1?persona(c):undefined)}
  s.cash+=Math.round((6+rnd()*8)*FS[contestOffice(C)]*(.6+c.amb*.6)*(inc?1.3:1)*(f>.2?1:.5)*donorFactor(C,c,gen,poll));
  // The purchase helpers debit actual NPC spending; reserving amt here would charge the campaign twice.
  const amt=Math.round(s.cash*f);if(amt<1)continue;const opp=gen?(c.p=="D"?C.nom.R:c.p=="R"?C.nom.D:C.nom.D):(C.hop[c.p].filter(x=>x!==c)[0]);
  if(C.k=="pres"){const near=Object.keys(G.S).map(id=>[id,Math.abs(shareOf(C,{st:id,dl:G.S[id].lean,poll:1}).sh-50)]).sort((a,b)=>a[1]-b[1]).slice(0,6).map(x=>x[0]);
   const nat=s.st=="air"?.4:.6;buyAds(C,c,amt*nat*(s.st=="ground"?.5:.8),"nat");near.forEach(id=>buyAds(C,c,amt*(1-nat)/6*(s.st=="ground"?.5:.8),id));if(s.st=="ground"||s.st=="frontrunner")buyField(C,c,amt*.3)}
  else if(s.st=="ground"){buyField(C,c,amt*.55);buyAds(C,c,amt*.45)}else if(s.st=="frontrunner"){buyAds(C,c,amt*.45);buyField(C,c,amt*.25)}else buyAds(C,c,amt);
  if(s.st=="attack"&&opp&&gen){const r=hit(C,c,opp,amt/UNT(contestOffice(C),C.st)/(C.k=="pres"?totPop()*.4:1));if(opp.P&&rnd()<.5)C.atk=(C.atk||0)+1}
  if(inc&&rnd()<.5)s.end=Math.min(3,s.end+.15)}}
// ---- resolution
// Maine and Nebraska give two electoral votes to the statewide winner and one to the winner of each congressional district. Offsets are each district's 2024 presidential
// margin minus its state's (points, Democratic minus Republican), from Wikipedia's 2024 results pages: ME-1 +21.60 and ME-2 -9.04 against Maine +6.94; NE-1 -12.97, NE-2 +4.59 and
// NE-3 -53.59 against Nebraska -20.46. docs/research/state-lean-2024.md
const EVSPLIT={ME:[14.66,-15.98],NE:[7.49,25.05,-33.13]};
function stEV(id,lean,statewide,winOf){const v={D:0,R:0,I:0};v[statewide]+=2;for(const off of EVSPLIT[id])v[winOf(lean+off)]+=1;return v}
function evAdd(ev,e,id){if(e.ev){for(const k in e.ev)ev[k]+=e.ev[k]}else ev[e.w]+=id=="DC"?3:ev_(G.S[id])}
// Apply the same deterministic tie rule as other contests, including split electoral districts.
function stRes(C,id,dl){const x=shareOf(C,{st:id,dl}),w=tieDraw(C,x.V)||winP(x.V);return{...x,w}}
function resolve(C){const res={k:contestOffice(C),yr:C.yr,D:C.nom.D,R:C.nom.R,I:C.ind,st:{}};
 if(C.k=="pres"){const ev={D:0,R:0,I:0},ids=Object.keys(G.S);for(const id of ids){const r=stRes(C,id,G.S[id].lean);res.st[id]={V:r.V,sh:r.sh,w:r.w};if(EVSPLIT[id]){res.st[id].ev=stEV(id,G.S[id].lean,r.w,dl=>stRes(C,id,dl).w)}evAdd(ev,res.st[id],id);if(id==G.home)res.P=r.P}
  const r=stRes(C,"DC",78);ev[r.w]+=3;res.st.DC={V:r.V,sh:r.sh,w:r.w};res.ev=ev;const tot=ev.D+ev.R+ev.I,maj=ecMaj(tot),lead=ecWin(ev,maj);res.maj=maj;
  if(lead)res.w=lead;else{const ct=contingent(C,ev,res.st);res.cont=ct;res.w=ct.w}res.close=Object.entries(res.st).sort((a,b)=>Math.abs(a[1].sh-50)-Math.abs(b[1].sh-50)).slice(0,3).map(x=>x[0]+" "+f1(x[1].sh))}
 else{const r=shareOf(C,{});res.V=r.V;res.sh=r.sh;res.P=r.P;const td=tieDraw(C,r.V);res.w=td||winP(r.V);if(td)res.tie=1;res.bl=blocRes(C,r)}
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
// Money held back for the last week buys air time at rush rates and into crowded airwaves: the same rule applies to every candidate, so saving a war chest for a final blitz is worth less per dollar than building recognition and organization through the campaign. (CH113 paired simulations showed banking was as good as spending.)
const RUSH=1.5;
const rushHint=()=> "Unspent funds buy election-week ads at "+Math.round((RUSH-1)*100)+"% higher rates.";
function blitz(C){for(const c of[C.nom.D,C.nom.R,C.ind]){if(!c)continue;const s=cs(C,c),amt=c.P?G.cash:s.cash;if(amt<=0)continue;const am=amt/RUSH;
  if(C.k=="pres"){const mg=c.P&&G.hq&&G.hq.mgr,near=Object.keys(G.S).map(id=>[id,Math.abs(shareOf(C,{st:id,dl:G.S[id].lean,poll:1}).sh-50)]).sort((a,b)=>a[1]-b[1]).slice(0,8).map(x=>x[0]);
   if(c.P){buyAds(C,c,am*(mg?.35:1),"nat");if(mg)near.forEach(id=>buyAds(C,c,am*.65/8,id))}else{buyAds(C,c,am*.4,"nat");near.slice(0,6).forEach(id=>buyAds(C,c,am*.6/6,id))}}
  else buyAds(C,c,am);s.sp+=amt-am; if(c.P)G.cash=0;else s.cash=0}}
