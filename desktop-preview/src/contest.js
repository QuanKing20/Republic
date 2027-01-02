"use strict";
// The national race marks down a President with little public service (the Experience term in termsOf); this says so in plain words.
// Presidential experience: years as governor or U.S. Senator count 1.6 times (the Presidency is an executive job and a national one). Saves without the per-office record use the current stint.
function expYrs(){const me=G.me,h=me.hy,y=G.yrs||0,x=h?(h[1]||0)+(h[5]||0):(G.off==1||G.off==5?me.yrs||0:0);return y+.6*Math.min(y,x)}
function expLine(){const w=expYrs(),v=cl(w,0,16)*.3-4,n=Math.floor(G.yrs||0),ys=n+" year"+(n==1?"":"s"),x=Math.abs(w-(G.yrs||0))>.05?`, with years as governor or U.S. Senator counting extra (${w.toFixed(1)} in all)`:"";return v<-.05?`Experience: after ${ys} of public service${x}, voters mark you down ${Math.abs(v).toFixed(1)} points in the national race; the penalty ends at about 13 years.`:`Experience: with ${ys} of public service${x}, voters no longer mark you down${v>.05?` and it adds ${v.toFixed(1)} points`:""}.`}
// Contest engine: every race (player or NPC) is a contest with named candidates, a primary, a general election and real campaign activity.
// Money is only ever spent on activities (ads, field work, staff). Activities build stocks (exposure, organization, recognition, favorability) that feed the vote model.
const ISSN={hou:"housing costs",wel:"poverty and welfare",edu:"schools",hlt:"health care",inf:"roads and infrastructure",jobs:"jobs",tax:"taxes"},ISSD={hou:.6,wel:.7,edu:.5,hlt:.6,inf:0,jobs:0,tax:-.7},BLN={u:"urban voters",s:"suburban voters",r:"rural voters"},FS={seat:1,ss:1.4,ush:2,uss:3,gov:3,pres:14},TIERS=[.6,1.6,4,.04];
const HQN={mgr:["Campaign manager","Spends your last dollars where they matter and keeps you on message; fewer gaffes.",6],pol:["Pollster","Sharper polls, and reveals what local voters actually care about.",4],fld:["Field director","Every field dollar builds a stronger ground game.",5],com:["Communications director","Ads land harder and debate prep is worth more.",5]};
// How much of a national swing reaches each office. Federal races are nationalized; state legislative races less so
// (docs/research/electoral-competition.md).
const TWS={pres:1,uss:.85,ush:.85,gov:.6,ss:.5,seat:.45};
// The national tide: the party holding the White House loses ground when the country is unhappy, and midterm elections cost
// the president's party more. Returns the swing in points toward the party out of the White House. Pure (no random stream).
// Sizes (docs/research/national-tide.md): a midterm year costs the president's party 3.0 before the economy (state legislative seats:
// the president's party has lost seats in all but two midterms since 1902; 2018 swing about 5% of seats up). A presidential year carries
// no standing penalty: net seat swings were small and ran both ways (2020 +151 for the sitting president's party, 2024 +55 for the
// challenger's), so only unhappiness (unemployment above 4.4%, a negative mood) moves it. `n` and `yr` default to the live game.
const TIDE_MID=3.0;
function natTide(n=G.n,yr=Y0()){const pp=n.pp||"R",un=cl((n.u-4.4)/1.1,-1,1.4),mo=cl(n.mood,-1.2,1.2),mid=yr%4===2?1:0,
 s=cl(TIDE_MID*mid+1.6*Math.max(0,un)+1.1*Math.max(0,-mo),0,7);return{s:+s.toFixed(1),pp,mid}};
// Time for a change: a party that has held the White House for two terms or more running loses votes in the next presidential race, whoever it nominates.
// Size and record: docs/research/time-for-change.md. G.n.whn counts the terms the party has won in a row; a career saved before it existed starts from the sitting president's own terms. Pure.
const TFC={pts:3.5};
// Until a career's first presidential election the count is one: the Republicans won in 2024 after a Democratic term (the president's own two terms are not in a row).
const whTerms=()=>G.n.whn||(G.P?Math.max(1,(G.prs&&G.prs.tm)||1):1);
const changeTerm=k=>k==="pres"&&whTerms()>=2?(G.n.pp==="D"?-1:1)*TFC.pts:0;
// One plain sentence for the player: who the environment favors and by how much in this kind of race. Uses the same numbers as the vote model.
function tideNote(k="seat",n=G.n,yr=Y0()){const td=natTide(n,yr),pts=td.s*(TWS[k]||.45),to=td.pp==="R"?"Democrats":"Republicans",wh=td.pp==="R"?"Republicans":"Democrats",
 race=k==="pres"?"presidential":k==="gov"?"governor’s":k==="uss"?"Senate":k==="ush"?"House":"legislative";
 if(k==="pres"&&n===G.n&&changeTerm(k)){const t=whTerms();return`The ${wh} have held the White House for ${nn(t,"term")} running, and voters want a change: that costs their nominee about ${TFC.pts} points.${pts<.25?"":` Unemployment and the national mood cost them about ${pts.toFixed(1)} more.`}`}
 if(pts<.25)return`The national environment is about neutral for a ${race} race this year. It moves with unemployment and the national mood${yr%4===2?`, and in a midterm year like this one it turns against the ${wh}, who hold the White House`:""}.`;
 return`Voters are leaning toward ${to} this year: about ${pts.toFixed(1)} point${pts.toFixed(1)==="1.0"?"":"s"} in a ${race} race, against the ${wh} who hold the White House. It moves with unemployment and the national mood${yr%4===2?", and it is stronger in a midterm year like this one":""}.`}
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
function mreal(k,st,h=G.S[st||G.home]){const P=h.pop*1e6,z=SIZES[h.id]||[100,40],sq=Math.pow(h.pop/6.7,.47);
 return k=="seat"?1.7*P/z[0]/1000:k=="ss"?1.4*P/z[1]/1000:k=="ush"?2790:k=="uss"?26530*sq:k=="gov"?26800*sq:1074000}
// `h` is passed only by character creation, which shows the opening balance before there is a game.
function mfac(k,st,h=G.S[st||G.home]){const game=k=="uss"||k=="gov"?MNYG[k]*h.pop:MNYG[k];return mreal(k,st,h)/game}
// The campaign account is kept in real dollars (G.cr, thousands of dollars) and G.cash is a view of it in the units of the office being run (moneyK), so a dollar stays a dollar when the office changes.
// Old saves have only G.cash: it is converted once, keeping the dollar amount the player last saw. docs/research/campaign-money.md.
function cashF(){try{return mfac(moneyK(),G.home)||1}catch(e){return 1}}
function cashInit(g){g=g||G;if(!g||!g.S)return;const had=g.cr!=null&&Number.isFinite(+g.cr),cr0=had?+g.cr:(Number.isFinite(+g.cash)?+g.cash:0)*cashF();
 Object.defineProperty(g,"cr",{value:cr0,writable:true,enumerable:true,configurable:true});
 Object.defineProperty(g,"cash",{get(){return this.cr/cashF()},set(v){this.cr=(Number.isFinite(+v)?+v:0)*cashF()},enumerable:true,configurable:true})}
function moneyK(){if(G.camp)return contestOffice(G.camp);return MNYG[G.run]!=null?G.run:"seat"}
// One money format for the whole game: usdM (util.js, takes millions) when it exists; the older local spelling is only the fallback for a build without it.
function mnyF(d){if(typeof usdM==="function"&&Math.abs(d)>=1e6)return usdM(d/1e6);const a=Math.abs(d),t=(v,n)=>String(+v.toFixed(n));return a>=1e9?"$"+t(d/1e9,2)+" billion":a>=1e6?"$"+t(d/1e6,a>=1e7?1:2)+" million":a>=1e3?"$"+Math.round(d/1e3)+"k":"$"+Math.round(d)}
// Office funds, salaries and the staff budget are shown in dollars too. The game's quarterly figures are "funds you direct", the part of a real office allowance a member
// controls beyond the standing staff, so they sit at the scale of a congressional staff salary: one staffer-quarter (SAL = 5 game thousands) is about $19k, a staffer paid about $75k a year (an ESTIMATE for the scale only; no rule or shown figure rests on it).
const OFS=3.8;
function omny(x){return mnyF(x*1000*OFS)}
function mny(x,k,st){const h=typeof G!=="undefined"&&G&&G.S&&G.S[st||G.home];return h?mnyF(x*1000*mfac(k||moneyK(),st)):"$"+Math.round(x)+"k"}
const UNT=(k,st)=>k=="seat"?18:k=="ss"?30:k=="ush"?60:k=="pres"?2.5*(G.S[st||G.home].pop):4*(G.S[st||G.home].pop);
function issuesOf(st,local){const s=G.S[st]||h0(),v={hou:(s.h-5)*.9,wel:(s.pov-11)/3,edu:.2,hlt:.3,inf:.15,jobs:(s.u-4.5)*.8,tax:.35};
 // Local priorities compete with statewide shocks rather than displacing them.
 if(local){v[local.pri[0]]+=1;v[local.pri[1]]+=.35}
 return Object.keys(v).map(k=>[k,v[k]+hn(st.charCodeAt(0)+st.charCodeAt(1)*7,k.charCodeAt(0))*.9]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>({k:x[0],sal:cl(.5+x[1]*.25,.35,1.4)}))}
function blocsOf(st){const s=G.S[st]||h0(),u=cl(.14+s.pop/45+hn(st.charCodeAt(0)+st.length,3)*.22,.12,.6),r=cl(.52-u*.7+(hn(st.charCodeAt(1),9)-.5)*.2,.08,.6);return{u,r,s:1-u-r}}
// Campaign-depth v1 applies only to newly declared player races. Legacy
// active campaigns and background elections retain their original calibration.
const persona=c=>{const g=(v,d)=>v==null?d:v,m=g(c.cash,30)/60;return{hawk:cl(g(c.rsk,.5)+.4*g(c.amb,.5)-.3*g(c.int,.5),0,1.2),field:cl(g(c.loy,.5)+.25*(1-m),0,1.3),purse:cl(m,0,1.5)}};
function openStyle(c,inc){const z=persona(c);return z.hawk>.78&&!inc?"attack":inc&&z.hawk<.7?"frontrunner":z.purse>.62&&z.field<.62?"air":z.field>=.62||z.purse<.45?"ground":inc?"frontrunner":"air"}
function csNew(C,c){const inc=C.seat===c;const z=csNew0(C,c);if(typeof rvPressed=="function"&&C.nom&&!c.P)z.fav-=1.5*rvPressed(c);return z}
// `mean` gives the average start without drawing random numbers, for a look at a race nobody has entered yet.
// How well a sitting member is known at home. The same start for everyone who holds a district seat, the player included (docs/research/incumbents.md, "How well a sitting member is known").
const seatKnown=c=>42+(c.hi||0)*16+(c.yrs||0)*1.5;
// The player's figure in their own district, or 0 without a district seat. G.me.nid stays the wider figure that a run for another office starts from.
const ownKnown=()=>G.off===0||G.off===3||G.off===4?cl(seatKnown(G.me)+5,4,97):0;
// A district does not forget its former member the day the seat is lost: what it knew fades by 2% a quarter, about half in eight and a half years (docs/research/incumbents.md).
// Kept while the player holds the seat (homeKeep, each quarter) and used only for the same district; a wider race still starts from G.me.nid.
const HOMEFADE=.98,homeKeep=()=>{if(ownKnown()>0)G.me.hk={k:pwKey(),st:G.home,v:pwNid(),q:G.n.q}};
const homeKnown=k=>{const h=G.me.hk;return h&&G.off<0&&h.st===G.home&&(!k||k===h.k||k==="seat")?cl(h.v*Math.pow(HOMEFADE,Math.max(0,G.n.q-h.q)),0,97):0};
function csNew0(C,c,mean){const inc=C.seat===c,rnd_=mean?()=>.5:rnd,gs_=mean?()=>0:gs;return{nid:cl(Math.max(seatKnown(c)-(inc?0:32)+(c.P?(G.me.nid||0)*.5:0)+rnd_()*10,inc&&!c.P&&contestOffice(C)=="uss"?SENFLOOR+hn(c.id||0,C.yr+3)*14:0),4,97),fav:Math.round(gs_()*5)-(c.sc?14:0),ad:0,gnd:cl(15+rnd_()*18,0,100),pr:{u:.1,s:.1,r:.1},mo:c.P?0:Math.min(.3,c.mo||0),end:0,deb:0,prep:0,cash:c.P?G.cash:Math.round((c.cash||30)*FS[contestOffice(C)]*(inc?1.3:1)*(.7+(c.amb||.5)*.6)),sp:0,st:C.depth===1&&!c.P?openStyle(c,inc):c.rsk>.62?"attack":c.loy>.62||(c.cash||30)<28?"ground":inc?"frontrunner":"air"}}
// Old saves could contain an independent entrant with no stock. Repair once during
// career loading on a contest-local seeded stream, preserving the career's RNG.
function restoreIndependentStock(C){initLateStock(C,C.ind)}
// Late entrants missed buildContest's initial pass. Never let reading a poll
// decide when the career draws random numbers, or reset an existing campaign.
function initLateStock(C,c){if(C.cs[c.id])return;const keep=R;
 R=(Math.imul((C.id|0)^0x51ed270b,0x9e3779b1)^Math.imul((c.id|0)^0x85ebca6b,0xc2b2ae35))|0;
 try{C.cs[c.id]=csNew(C,c)}finally{R=keep}}
const cs=(C,c)=>C.cs[c.id]||(C.cs[c.id]=csNew(C,c)),cand=(C,p)=>C.nom[p]||(C.hop[p]||[]).slice().sort((a,b)=>pScore(C,b,p)-pScore(C,a,p))[0]||null,STRAT={attack:"hard-hitting attack campaign",ground:"grassroots organization",frontrunner:"cautious front-runner campaign",air:"heavy television advertising"};
// Somebody who has held office keeps the year they first won it when they run again: it used to be counted back from the last race they lost, so a second loss moved it.
function regCand(C,c){if(c.P)return c;if(!(chOf(c)||c.now||pool()[c.id])){c.out={q:G.n.q,how:"candidate"};c.lv=c.lv||C.ch;pool()[c.id]=c}if(c.fw==null&&c.yrs>0)c.fw=firstYr(c);return c}
function weak(C,c){const o=[];if(c.sc)o.push([.9,"an ethics scandal"]);if(c.P){if((C.abs||0)>=3)o.push([.35+(C.abs||0)*.1,"missing votes to campaign"]);if(G.trk<-1)o.push([.6,"bills that failed"]);if(appr()<45)o.push([.5,"low approval"])}
 else{// In a party primary the voters are the party's own (primScore rewards positions on the party's side of the center), so only leaning the other way is a weakness there; a top-two primary and November use the whole electorate.
  const prim=C.ph==="prim"&&(c.p==="D"||c.p==="R")&&c.aff!=="I"&&!psys(C),mis=prim?c.ideo*sgn(c.p):Math.abs(c.ideo+C.dl/40*.6);if(mis>.6)o.push([.6,prim?"positions out of step with primary voters":"positions out of step with the district"]);if((c.yrs||0)<1&&!C.seat)o.push([.4,"never having held office"]);if((c.yrs||0)>10&&(c.int||.5)<.4)o.push([.5,"a career politician with a spotty word"]);if((c.cash||30)<25)o.push([.3,"a thin war chest"])}
 return o.sort((a,b)=>b[0]-a[0])[0]||[.25,""]}
function strengths(C,c){const o=[],s=cs(C,c);if(s.nid>60)o.push("well known");if(C.seat===c)o.push("the incumbent");if(s.cash>(UNT(contestOffice(C),C.st)*8))o.push("well funded");if(c.int>.7)o.push("trusted to keep their word");if(s.gnd>45)o.push("a strong ground organization");if((c.hi||0)>=2)o.push("a statewide profile");return o.slice(0,3)}
// ---- who stands again, and where a first-time candidate runs
// Does the sitting holder seek another term? The same test the NPC chamber elections use to retire a member, so an open seat
// in the player's race and an open seat in the world are the same event. Pure: no random stream, so it is safe while rendering.
// How often members of Congress leave on their own: 9.9% of House seats (258 of 2,610) and 17% of Senate seats on the ballot (36 of 208) had no sitting member running for them in 2012 to 2022 (Brookings Vital Statistics, tables 2-7
// and 2-8, opened 2026-12-28; docs/research/moving-up.md). The base brings the player's own state to those rates.
const LEAVEB={ush:.01,uss:.065};
// How many years of service the U.S. House is short of the real one when a career opens. Real members had served 8.6 years on average in January 2025 (Congressional Research Service, R48535); a new career's have served 3.5,
// so few of them would be old hands ready to go and only about 5 seats in 100 came open, against a real 9.9 (Brookings, table 2-7). The missing years count toward leaving until the game's own members have served them.
// Only in careers begun with this rule (G.opn): nobody in an older career decides to leave because of it. Their shown years, ages and faces do not change. docs/research/moving-up.md
const TENGAP=5.1,tenGap=(k,yr)=>k==="ush"&&typeof G!=="undefined"&&G&&G.opn?Math.max(0,TENGAP-Math.max(0,yr-2028)):0;
function willRun(hd,k,yr,st){if(!hd||hd.P)return true;if(hd.rt===yr||typeof cnLast=="function"&&cnLast(hd))return false;const amb=hd.amb==null?.5:hd.amb;
 // a state legislator: the very chance election night used to draw (retirePr), with the years they will have served by then (servTick counts one just before the vote), so the answer does not change as the year goes on
 if(k==="seat"||k==="ss")return eligible(hd,k)&&!tlRace(hd,k,yr)&&hn(hd.id,yr)>=retirePr(hd,Math.max(0,yr-Y0()+(G.n.q%4===3?0:1)));
 const pr=k=="gov"||k=="pres"?((hd.tm||1)>=(k=="gov"?govCap(st||G.home):2)?1:.1*(1-amb)):(w=>cl((LEAVEB[k]||0)+(.011*Math.max(0,(hd.yrs||0)+tenGap(k,yr)-4)+(1-amb)*.05)*w[0]+w[1]+(hd.sc?.1:0),0,.5))(mdLeave(hd));
 return eligible(hd,k)&&!tlRace(hd,k,yr)&&hn(hd.id,yr)>pr}
// the sitting state legislator is barred by the state's term limit from running again in year yr
// Why a seat is open. No count of years beside it: the page shows full years served so far, the limit counts to the end of this term, and the two read as a contradiction.
function tlSay(m){const n=tlimOf(G.home,chOf(m));return n?`must leave when this term ends: ${sn(G.home)} limits members to ${n} years`:"must leave under the term limit"}
function tlRace(hd,k,yr){const c=k=="ss"?"SS":k=="seat"?chOf(hd):"";return(c=="SH"||c=="SS")&&tlOut(hd,c,yr)}
// The seat a newcomer contests. A party recruits for its own openings before it asks a first-time candidate to take on a
// sitting member of the same party, and it recruits near where that candidate is already known (the last tie-break is the
// distance from the candidate's own district). Pure, so the candidacy screen shows the race that will actually be run.
// The person who beat you for an office is still in it. When you run for that office again and they will be on the ballot, the race is for their seat:
// a comeback is a rematch, not a different district (so what you did to them out of office, stories.js rvPressed/rvTruceWith, applies).
// The person who beat you for an office is still in it. When you run for that office again and they will be on the ballot, the race is for their seat:
// a comeback is a rematch, not a different district (so what you did to them out of office, stories.js rvPressed/rvTruceWith, applies).
function nemSeat(k,L,yr){const n=G.me&&G.me.nem;if(!n||n.k!==k)return null;const m=(L||[]).find(x=>x.id===n.id&&!x.P);return m&&willRun(m,k,yr,G.home)?m:null}
// Which seat a run for the State Senate or the U.S. House is for. The Constitution asks a House member to live in the state, not in the district (Article I, section 2; in 1807 the House seated William McCreery although Maryland
// law asked for a year's residence in the district: Hinds' Precedents, vol. 1, section 414), so the player may pick any House district in the state (G.me.hdp). Without a pick it is the open seat that suits them best (bestOpen), and only when there is none the district they live in,
// where the sitting member is usually of their own party.
// A State Senate race goes to an open seat in a district like the player's own when there is one. Pure, so the office page shows the race that will really be run. Sources: docs/research/moving-up.md.
const OPENNEAR=20,AWAYNID=.5,AWAYPTS=2.5,AWAYPRIM=.35;
const seatsNear=L=>{const dl=G.me.dl==null?0:G.me.dl;return L.filter(m=>!m.P).sort((a,b)=>Math.abs(a.dl-dl)-Math.abs(b.dl-dl)||a.id-b.id)};
const homeHD=()=>seatsNear(G.USH.filter(m=>m.st==G.home))[0]||null;
// The open House seat to offer first: the one where they live, or else the one whose voters are most like their own, never one that leans clearly to the other party. Pure.
const OPENSIDE=-5;
function bestOpen(M,yr){const sg=G.me.p==="D"?1:-1,O=M.filter(m=>!willRun(m,"ush",yr,G.home));return O.find(m=>m===homeHD())||O.find(m=>(m.dl||0)*sg>=OPENSIDE)||null}
function moveUpSeat(k,L,yr){const M=seatsNear(L);
 if(k==="ush"){const h=G.me.hdp;return h&&h.yr===yr&&h.st===G.home&&M.find(m=>m.dist===h.d)||nemSeat(k,L,yr)||bestOpen(M,yr)||M[0]}
 return nemSeat(k,L,yr)||M.find(m=>Math.abs(m.dl-(G.me.dl||0))<=OPENNEAR&&!willRun(m,k,yr,G.home))||M[0]}
// In a state that elects half its house at a time (North Dakota), only a seat on this year's ballot can be recruited for.
function recruitSeat(me,yr){const A=G.leg.filter(m=>!m.P);if(!A.length)return null;const up=A.filter(m=>seatUpC(G.home,"SH",yr,m)),M=up.length?up:A;const p=me.p,dl=me.dl==null?0:me.dl,
 rank=m=>{const open=!willRun(m,"seat",yr,G.home),own=m.p==p;return open?(own?0:1):(own?2:3)};
 return nemSeat("seat",M,yr)||M.slice().sort((a,b)=>rank(a)-rank(b)||Math.abs(a.dl-dl)-Math.abs(b.dl-dl)||a.id-b.id)[0]}
// ---- building a contest
// Who else wants the party's U.S. Senate nomination: the state's own House members and former statewide officials who want to move up. 45 of the 100 senators of January 2025 came from the House
// (CRS R48535; docs/research/road-to-the-presidency.md). Nobody takes on a sitting senator of their own party this way. Pure.
function senateRivals(p,n){return[...G.USH.filter(m=>m.st==G.home&&(m.yrs||0)>=3),...Object.values(pool()).filter(m=>m.out&&m.out.q<G.n.q-1&&m.st==G.home&&(m.hi||0)>=1)]
 .filter((m,i,a)=>!m.P&&m.p===p&&m.aff!="I"&&a.indexOf(m)===i&&eligible(m,"uss")&&mdWants(m,"uss")).sort((a,b)=>hopeScore(b)-hopeScore(a)||a.id-b.id).slice(0,n)}
function buildContest(k,yr,o={}){const me=G.me,h=h0(),C={id:G.cid=(G.cid||0)+1,k,yr,st:G.home,dl:h.lean,ch:null,seat:null,hop:{D:[],R:[]},nom:{D:null,R:null},ind:null,ph:"prim",cs:{},sa:{},log:[],rev:0,abs:0,res:null,prim:null,player:!o.npc,qs:0};
 if(C.player)C.depth=1;
 const cl2=(a,b)=>Math.abs(a.dl-me.dl)-Math.abs(b.dl-me.dl);
 if(k=="seat"){const c=pch();C.ch=c||"SH";C.seat=c?members(c).find(m=>m.P):(G.off==0?me:recruitSeat(me,yr));if(c&&c!="SH")C.st=G.home;C.dl=c==="USS"?h.lean:C.seat?C.seat.dl:me.dl}
 else if(k=="ss"){C.ch="SS";C.seat=moveUpSeat("ss",G.sen.filter(m=>seatUpC(G.home,"SS",yr,m)).length?G.sen.filter(m=>seatUpC(G.home,"SS",yr,m)):G.sen,yr);C.dl=C.seat.dl}
 else if(k=="ush"){C.ch="USH";C.seat=moveUpSeat("ush",G.USH.filter(m=>m.st==G.home),yr);C.dl=C.seat.dl;if(!o.npc&&!C.seat.P&&C.seat!==homeHD())C.away=1}
 else if(k=="uss"){C.ch="USS";C.seat=G.USS.find(m=>m.st==G.home&&m.cls==clsOf(yr))||null;C.dl=h.lean}
 else if(k=="gov"){C.ch="GOV";C.seat=G.gov;C.dl=h.lean}else{C.ch="PRES";C.seat=G.prs;C.dl=0}
 if(C.seat&&C.seat.P)C.seat=me;const hd=o.npc&&C.seat&&C.seat.P?null:C.seat;let runs=true;if(o.npc&&C.seat&&C.seat.P)C.seat=null; if(hd&&!hd.P)runs=willRun(hd,k,yr,C.st);C.runs=runs;
 for(const p of["D","R"]){const L=C.hop[p];if(hd&&runs&&hd.p==p&&!hd.P&&hd.aff!="I")L.push(hd);
  if(!o.npc&&hd&&hd.P&&me.p==p&&me.aff!="I")L.push(me);
  if(!o.npc&&me.p==p&&me.aff!="I"&&!L.includes(me))L.push(me);
  const need=(k=="gov"||k=="pres")?(L.length?0:2):(L.length?0:1);
  if(k=="gov"||k=="pres"){const most=k=="pres"&&!o.npc&&p===me.p&&L.includes(me)?5:3;for(const x of hopefuls(k,p,most+(!runs&&hd&&hd.p===p?1:0))){if(L.length>=most)break;if(!L.includes(x)&&!(hd&&hd.P&&x===hd)&&!(!runs&&hd&&x.id===hd.id))L.push(x)}hoField(C,p,L,hd)}
  else{for(let i=0;i<need;i++){const ex=p!=(hd&&hd.p)||!hd?mdChallenger(C.ch,p,hd&&hd.P?me:hd):null;if(ex){ex.w.cq=Y0();L.push(ex.w);continue}const cb=comebacks(p,C.ch,C.st);const c=cb.length&&rnd()<.3?(cb[0].q=.45+cb[0].amb*.4,cb[0]):freshFor(C.ch,C.dl,p,C.st);L.push(c)}
   if(L.length==1&&hd&&L[0]===hd&&hn(hd.id,yr+9)<(.1+(hd.sc?.3:0)+Math.abs(hd.ideo)*.1))L.push(freshFor(C.ch,C.dl,p,C.st))}
  // An open seat draws a field: a first-time candidate is not simply handed the party's nomination because the seat is
  // vacant. One credible rival joins the player's own primary (and only that: a sitting incumbent is not given a primary
  // opponent just to make the race look busy).
  // A Senate nomination is not handed to a first-time statewide candidate either: the party that does not hold the seat draws a credible rival in its primary, as governor races already do.
  if(!o.npc&&k=="uss"&&p===me.p&&L.includes(me)){if(!(runs&&hd&&hd.p===p))for(const m of senateRivals(p,2))if(L.length<3&&!L.includes(m)&&m!==hd)L.push(m);
   while(L.length<(runs&&hd&&hd.p===p?2:3)){const rv=freshFor(C.ch,C.dl,p,C.st);rv.q=.35+rnd()*.4;if(!L.some(x=>!x.P&&(x.hi||0)>=1)){rv.amb=.9;rv.cash=80;rv.hi=1}L.push(rv)}}
  if(!o.npc&&k=="seat"&&!runs&&p===me.p&&L.includes(me)&&L.length<2){const rv=freshFor(C.ch,C.dl,p,C.st);rv.q=.35+rnd()*.4;L.push(rv)}
  // An open House seat is the one ambitious people wait for, so two credible rivals join the player's primary, one of them well known and well funded.
  if(!o.npc&&k=="ush"&&!runs&&p===me.p&&L.includes(me))while(L.length<3){const rv=freshFor(C.ch,C.dl,p,C.st);rv.q=.35+rnd()*.4;if(L.length===1){rv.amb=.9;rv.cash=80;rv.hi=1}L.push(rv)}
  L.forEach(x=>regCand(C,x))}
 if(!o.npc&&me.aff=="I"){C.ind=me;C.indN="Independent";regCand(C,me)}
 if(hd&&runs&&hd.aff=="I"&&!hd.P){C.ind=hd;C.indN=hd.pl||"Independent";regCand(C,hd)}
 const district=C.player&&C.k==="seat"&&C.ch==="SH"&&C.st==="MI"&&!C.away&&
  (C.seat===me||G.off<0&&!me.dst?.lv&&(!C.seat?.dst?.miSite||C.seat.dst.miSite===me.dst?.miSite))&&districtProfile(me.dst);
 C.bl=blocsOf(C.st);
 if(district?.local){
  C.miSite=me.dst.miSite;
  const focus={core:"u",inner:"s",outer:"s",town:"u",farm:"r",resort:"r"}[me.dst.ar];
  for(const key of ["u","s","r"])C.bl[key]=C.bl[key]*.6+(key===focus?.4:0)
 }
 C.iss=issuesOf(C.st,C.miSite?district:null);C.hid={nz:cl(gs()*1.5,-LOCALCAP,LOCALCAP),ld:gs()*.9,tu:gs()*.8,sw:gs()*1.3,sd:C.id*17+yr+(G.pws||0)};natCap(C);
 [...C.hop.D,...C.hop.R].forEach(x=>cs(C,x));
 // Independent entrants also need a campaign stock at declaration, not on the first poll/read.
 if(C.ind)cs(C,C.ind);homeBacking(C);hoBacked(C);return C}
// ---- the vote model (always explainable; hidden terms exist but are not shown)
function recT(C,c,k){if(c.P){const L=(G.me.acc||[]).filter(a=>a.iss.includes(k)).length,E=(G.me.eff||{})[k]||0;return Math.min(1,L*.45)+Math.min(.24,E*.06)}return(c.cat==k?.3:0)+(C.k==="pres"?Math.min(.3,(c.yrs||0)*.03):0)}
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
// Election-week money. Every campaign spends what it has left in the last days (blitz, at the rush rate), and the filings that show each side's cash on hand are public, so a published
// poll of a general election carries the advertising still to come. Without it the polls looked back at spending that had already happened and every passive candidate whose
// opponent held the money read about three points better in the poll than at the count (measured on 14 passive Ohio careers: advertising moved 0.75 points against the player after the last poll).
// Pure: same arithmetic as blitz() and buyAds(), no state changed.
function lateAds(C,D,R){const k=contestOffice(C);if(k=="pres")return 0;const ad=c=>{if(!c)return 0;const s=cs(C,c),amt=c.P?(C.forecastCash??G.cash):s.cash;return amt>0?amt/RUSH/UNT(k,C.st):0};
 const sa=C.sa[C.st]||{D:0,R:0},d=cs(C,D),r=cs(C,R);return A_(d.ad+(sa.D||0)+ad(D))-A_(r.ad+(sa.R||0)+ad(R))-(A_(d.ad+(sa.D||0))-A_(r.ad+(sa.R||0)))}
// Recognition beyond about 65% adds little: everyone has an opinion by then, and for an incumbent the votes follow approval (Cuomo in Sept 2021 was known to 89% of New Yorkers and rated 34% favorable, 55% unfavorable: Siena College Poll). The weight of approval is calibrated in candidate-qa/reelection-calibration.cjs.
// A sitting U.S. senator is known to about 78% of voters in the state: Marquette Law School Poll, Wisconsin, Oct 2021 (Johnson and Baldwin 22% did not know enough), Siena College Poll, New York, Sep 2021 (Schumer 85%, Gillibrand 67%). The game's own senators start a race between 67 and 81.
const SENFLOOR=67;
const nidV=x=>x>65?65+(x-65)*.25:x,APPRW=.3;
// Hidden local factors are bounded: a swing the player could not have seen stays inside what late polls really miss by (about 5 points of margin).
const LOCALCAP=3;
// The two hidden national factors of a presidential race together stay inside the same bound. National polls missed the margin by 6.0 points in 1980 and 3.9 in 2020
// (AAPOR task force, docs/research/presidential-poll-miss.md), and 3 points of share is 6 of margin; before this a run could lose more than 4 of share to things no poll had shown.
function natCap(C){if(C.k==="pres"&&C.hid){const h=C.hid;h.ld=cl(h.ld,-LOCALCAP,LOCALCAP);h.sw=cl(h.sw,-LOCALCAP-h.ld,LOCALCAP-h.ld)}}
// The terms of a presidential race averaged over the country, weighted by population: what a national result is made of, where one state's terms would mislead. Pure.
function natTerms(C,o={}){const T={};let W=0;for(const id in G.S){const w=G.S[id].pop;W+=w;for(const p of termsOf(C,{st:id,dl:G.S[id].lean,...o}).x.P)T[p[0]]=(T[p[0]]||0)+p[1]*w}return Object.keys(T).map(k=>[k,T[k]/W]).filter(x=>Math.abs(x[1])>.001)}
// A candidate for a legislature can meet a real share of the voters in person. Voters a candidate met at the door were about 21 points likelier to vote for that candidate (Barton, Castillo and Petrie 2014, one local race,
// large margin of error); studies in Britain and Italy found less, so the game uses 10. What a visit adds fades, so half is gone each quarter. Sources and the arithmetic: docs/research/small-races.md.
const DOORPTS=10,DOORN=600,DOORMAX=.25,VOTESHARE=.45;
const doorRace=C=>{const k=contestOffice(C);return k==="seat"||k==="ss"};
function doorVoters(C){const h=G.S[C.st]||h0(),z=SIZES[h.id]||[100,40];return Math.max(500,h.pop*1e6*VOTESHARE/z[contestOffice(C)==="ss"?1:0])}
const doorShare=(C,s)=>s&&s.met&&doorRace(C)?Math.min(DOORMAX,s.met/doorVoters(C)):0;
// A newcomer is marked down for a short record. Someone defending the office they hold is not: they are never less experienced in it than a challenger, and the
// vote they gain for holding it (vs(), 2.5 points each way) is what was measured: about 5.3 points and 30 points more likely to win (docs/research/incumbents.md). The national race keeps its own rule (expLine).
const holdExp=(C,x)=>C.seat&&C.seat===G.me&&C.k!=="pres"?Math.max(0,x):x;
// The player's laws, service and friends among the interest groups count in November ("Public record", "Interest groups", "Experience"). An experienced opponent for President, senator or governor has a
// record and friends too; before this they counted for nothing. It grows with years in office, each year adding less, the same curve as recTerm in the primary. Sizes are a judgment (docs/research/road-to-the-presidency.md).
const RIVMEET={pres:1,uss:.95,gov:.95},RIVREC={pres:1.4,uss:1.5,gov:1.5};
function rivalRecord(C,D,R,k){if(C.depth!==1||!RIVREC[k]||!D||!R||!(D.P||R.P))return 0;const o=D.P?R:D;if(C.seat===o)return 0;/* a sitting opponent already has "Incumbent's record" */return +((D.P?-1:1)*RIVREC[k]*(1-Math.pow(.85,Math.max(0,o.yrs||0)))).toFixed(2)}
// Reach belongs to one campaign. Spending in the final rush creates exposure,
// but cannot buy the relationships built at events or by field organizers.
function campaignReach(s){
 const visits=cl(s.contacts||0,0,5),field=cl(s.gnd||0,0,100)/100;
 const audience=1-Math.exp(-.46*visits);
 const reinforcement=Math.min(1,Math.log2(1+Math.max(0,s.ad||0)));
 return 3.6*audience+1.3*field+1.1*audience*reinforcement;
}
function campaignContact(s,amount){
 s.contacts=cl((s.contacts||0)+amount,0,5);
}
// Only the disadvantaged side can build a cross-party coalition. Issue
// credibility, broad local presence and voter contact must earn it.
// Leave at least 60% of the state's underlying lean intact.
function senateCoalition(dl,d,r){
 const s=dl<0?d:r;
 const presence=((s.pr?.u||0)+(s.pr?.s||0)+(s.pr?.r||0))/3;
 const trust=cl((s.fav||0)/40,0,1)*.22+cl((s.end||0)/3,0,1)*.23+
   cl(presence,0,1)*.20+cl(campaignReach(s)/4,0,1)*.35;
 return -Math.sign(dl)*Math.min(8,Math.abs(dl)*.2)*trust;
}
// In a race for President the state leans are the real 2024 margins, which already hold what each state thinks of a liberal and a conservative. So "Ideology fit" is measured from the
// middle of the country (mid: 0). Measured from each state's own middle it counted the lean twice: Florida stood 15 points from the nation instead of 12, California 28 instead of 22,
// and a President who won by 12 points still lost Florida (docs/research/state-lean-2024.md).
function termsOf(C,o={}){const k=contestOffice(C),st=o.st||C.st,S=G.S[st]||h0(),D=o.nom&&o.nom.D||cand(C,"D"),R=o.nom&&o.nom.R||cand(C,"R"),d=cs(C,D),r=cs(C,R),fq=k=="pres"||k=="uss"||k=="ush",mood=fq?.6*S.mood+.4*G.n.mood:.6*h0().mood+.4*G.n.mood,ps=fq?G.n.pp:G.gov.p,dl=o.dl!=null?o.dl:C.dl,sa=C.sa[st]||{D:0,R:0},bl=C.miSite&&C.bl&&st===C.st?C.bl:blocsOf(st),iss=k=="pres"?issuesOf(st):C.iss,s1=G.me.p=="D"?1:-1;
 const pb=["u","s","r"].reduce((a,b)=>a+bl[b]*(d.pr[b]-r.pr[b]),0)*2.4,isT=iss.reduce((a,x)=>a+x.sal*(ISSD[x.k]*.9+recT(C,D,x.k)-recT(C,R,x.k))*.9,0);
 const ex=[["Name recognition",1.8*(nidV(d.nid)-nidV(r.nid))/100],["Favorability",3*(d.fav-r.fav)/100],["Advertising",A_(d.ad+(sa.D||0))-A_(r.ad+(sa.R||0))],["Ground game",1.8*(d.gnd-r.gnd)/100],["Local presence",pb],["Endorsements",cl(d.end-r.end,-3,3)],["Local issues",isT]];{const dm=doorShare(C,d)-doorShare(C,r);if(dm)ex.push(["Voters you met",DOORPTS*dm])}if(C.away&&(D.P||R.P))ex.push(["Local roots",(D.P?-1:1)*AWAYPTS]);
 const contact=campaignReach(d)-campaignReach(r);
 if(contact)ex.push(["Campaign reach",contact]);
 if(k==="uss"){const bonus=senateCoalition(dl,d,r);if(bonus)ex.push(["Statewide crossover",bonus])}
 {const ag=ageGap(D,R);if(ag)ex.push(["Age and stamina",ag])}
 if(D&&R){const td=natTide();ex.push(["National tide",+((D.p===td.pp?-1:1)*td.s*(TWS[k]||.45)).toFixed(2)]);const tc=changeTerm(k);if(tc)ex.push(["Time for a change",tc]);
  const ic=C.seat&&(C.seat===D||C.seat===R)?C.seat:null;
  if(ic){const sg=ic.p==="D"?1:-1;ex.push(["Incumbent’s record",+(-sg*1.5*cl(mdVuln(ic),-1,1)).toFixed(2)]);if(ownPts(ic,C.ch))ex.push(["Personal following",ownPts(ic,C.ch)]);if(ic.P&&typeof appr=="function")ex.push(["Job approval",+(sg*(appr()-50)*APPRW).toFixed(2)])}}
 if(C.ph!="prim"||o.late)ex.push(["Debate",cl(d.deb-r.deb,-3,3)]);
 if(D.P||R.P||C.ind&&C.ind.P){const pe=pollEx(k);ex.push(...pe,...wrTerms(C,s1),...msgTerms(C,D,R,iss,s1),["Experience",s1*holdExp(C,cl(k=="pres"?expYrs():G.yrs,0,k=="pres"?16:12)*.3-(k=="pres"?4:2)+(G.me.cit&&!G.me.held&&G.me.gr&&k=="seat"?cl((G.me.gr.acc||[]).reduce((a,x)=>a+(x.lost?.15:x.part?.35:.6),0),0,1.7):0))])}
 {const rr=rivalRecord(C,D,R,k);if(rr)ex.push(["Opponent’s record",rr])}
 if(!o.poll){ex.push(["Late deciders",C.hid.ld],["Turnout",C.hid.tu*(d.gnd-r.gnd)/60])}
 if(o.poll&&C.ph!="prim"&&k!="pres"){const la=lateAds(C,D,R);if(Math.abs(la)>.005)ex.push(["Money still to spend",la])}
 const backlash=(s,p)=>1.65*Math.log2(1+(s.backlash||0)+(sa["back"+p]||0));
 const penalty=backlash(r,"R")-backlash(d,"D");
 if(penalty)ex.push(["Ad backlash",penalty]);
 const nz=o.poll?0:(k=="pres"?C.hid.sw+(hn(st.charCodeAt(0)*31+st.charCodeAt(1),C.hid.sd)-.5)*3.4:C.hid.nz);
 return{D,R,x:vs({dl,...(k=="pres"?{mid:0}:{}),ci:D.ideo,oi:R.ideo,mood,ps,iD:C.seat===D,iR:C.seat===R,sD:0,sR:0,ex,nz})}}
function indT(C,x,D,R,st=C.st){const I=C.ind,i=cs(C,I),sa=C.k==="pres"?(C.sa?.[st]?.I||0):0,dis=cl(-(cs(C,D).fav+cs(C,R).fav)/60,0,1),t=cl(.012-.018*Math.log2(1+(i.backlash||0)+(C.sa?.[st]?.backI||0))+.0011*i.nid+.0006*i.gnd+.009*campaignReach(i)+.012*A_(i.ad+sa)+.025*dis+.2*dis*i.nid/100*(i.gnd/100+.4)+(I.P?.015:0)+(C.seat===I?.1:0),.01,I.P||I===G.me?.62:.42),pD=1/(.2+Math.abs(I.ideo-D.ideo)),pR=1/(.2+Math.abs(I.ideo-R.ideo));return{t:I.mnr?cl(t*.25,.004,.03):t,wD:pD/(pD+pR)}}
// An independent or minor-party candidate draws from each party's voters in proportion to the votes that party would have had and to how close
// the candidate stands to it, and a party's nominee always keeps a core of its own voters (partisans who vote the party line): real
// governor races show it. Colorado 2010: the Republican nominee kept 11% against a 36% independent; no nominee has finished near 2% in a statewide race.
const CORE=.4;
function indV(a,z){const wD=z.wD,wa=wD*a,wr=(1-wD)*(1-a),sD=wa/Math.max(1e-9,wa+wr);let lD=Math.min(z.t*sD,a*(1-CORE)),lR=Math.min(z.t*(1-sD),(1-a)*(1-CORE));return{D:a-lD,R:1-a-lR,I:lD+lR}}
// How far a candidate for a legislature can run from the district's own lean. In Minnesota in 2024 the 127 state House races with both parties stood 2.5 points (standard deviation) from the
// vote for President in the same district, and never more than 10.5; the largest share in an even seat was 58%. So the lead beyond both the lean and half the votes counts in full up to 9 points and then bends toward 12:
// who wins never changes, only by how much (docs/research/even-seats.md). The voter groups are worked out again for the new share, so every page adds up.
const LEGCAP=12,LEGFREE=9;
function legShare(sh,dl){const b=50+dl/2,up=sh>50,ref=up?Math.max(50,b):Math.min(50,b),x=sh-ref,a=Math.abs(x),w=LEGCAP-LEGFREE;return up===(x>0)&&a>LEGFREE?ref+Math.sign(x)*(LEGFREE+w*Math.tanh((a-LEGFREE)/w)):sh}
// What points for one side are worth in the share itself: the same number, but less in a race already won by far.
function legWorth(C,pts,base){if(!doorRace(C))return pts;return legShare(base+pts,C.dl)-legShare(base,C.dl)}
function legFlow(T,dl){const f=T.x.flow,sh=legShare(f.sh,dl);if(Math.abs(sh-f.sh)<.01)return f;let lo=-60,hi=160,g=f;for(let i=0;i<26;i++){const m=(lo+hi)/2;g=electorate(m,dl,T.D.ideo,T.R.ideo);if(g.sh<sh)lo=m;else hi=m}
 const p=T.x.P.find(x=>x[0]==="Party loyalty and crossover");if(p)p[1]+=g.sh-f.sh;return T.x.flow=g}
function shareOf(C,o={}){const T=termsOf(C,o),flow=doorRace(C)?legFlow(T,o.dl!=null?o.dl:C.dl):T.x.flow,d=flow.sh,P=T.x.P.filter(p=>p[0]!="Campaign money"&&Math.abs(p[1])>.001);let V={D:d/100,R:1-d/100,I:0};
 if(C.ind){const z=indT(C,T.x,T.D,T.R,o.st),a=cl(d/100,.005,.995),V0=indV(a,z);V=V0;if(V.I>0&&(rcvOn(C,o.st||C.st)||genRunOn(C,o.st||C.st))&&C.nom.D&&C.nom.R&&C.ind)V.w=rcvWin(V,z,C)}return{sh:d,P,V,flow,D:T.D,R:T.R}}
const winP=V=>V.w?V.w:V.I>V.D&&V.I>V.R?"I":V.D>V.R?"D":"R";
// An exact tie for first place is settled by a fair draw, as the law of most states provides (NCSL, "Resolving Tied Elections for Legislative Offices": drawing lots or a coin toss in many states, a recount first in some).
// The draw is a fixed hash of the race, so it never consumes the random stream and a reloaded game draws the same name.
function tieDraw(C,V){if(!V||V.w)return null;const e=["D","R","I"].filter(p=>V[p]>0).sort((a,b)=>V[b]-V[a]);if(e.length<2||V[e[0]]-V[e[1]]>1e-9)return null;const t=e.filter(p=>V[e[0]]-V[p]<=1e-9);return t[Math.floor(hn(C.id||1,(C.yr||0)*31+7)*t.length)]}
// Before the nominations are settled `cand` names the party's likeliest hopeful, who may be a rival of the player. A poll of the player's own
// race has to ask "you against their likeliest nominee", so the player stands in for their party's line. Pure; no new people, no random draws.
function nomAsMe(C){const me=G.me;return C&&C.ph==="prim"&&!C.ind&&me&&me.p&&C.hop[me.p]&&C.hop[me.p].includes(me)&&!C.nom[me.p]?{[me.p]:me}:null}
function pollAsMe(C,o={}){const nom=nomAsMe(C);return pollOf(C,nom?{...o,nom}:o)}
function pollOf(C,o={}){const x=shareOf(C,{...o,poll:1}),moe=o.pub?6:cl(6-(G.hq&&G.hq.pol?2.2:0)-Math.min(2,C.rev)*.5,2.2,7),sd=o.st?o.st.charCodeAt(0)+o.st.charCodeAt(1):0,noise=(hn(C.hid.sd*3+sd+(G.pws||0),G.n.q)-.5)*2*moe*.5;return{...x,sh:x.sh+noise,moe}}
// ---- primaries and nominations
// What holding the seat is worth inside the party: a clean freshman is a wall; a scandal-hit, long-serving member in a
// hostile year is not. mdVuln is +1 when an incumbent looks weak, -1 when strong. Pure.
// A sitting member's primary advantage (score points). Calibrated with challenger strength: weak challengers win ~0-2%, moderately strong ones ~8%, strong ones against a weakened incumbent ~60% (a judgment, not a sourced rate; the only sourced anchor is 34 of 1,945 House incumbents losing renomination, 2012-2020: Brookings Table 2-7).
let INCHB=1.5;
// Members of Congress hold on harder still: 49 of 2,328 House members who sought another term lost their primary in 2012 to 2022 (2.1%; Brookings Vital Statistics, table 2-7), and most of those had been drawn into a new district or hurt by scandal.
let CONHOLD=.8;
function incHold(c,C){return +(incHold0(c)+(C&&(C.k==="ush"||C.k==="uss")?CONHOLD:0)).toFixed(2)}
function incHold0(c){const v=cl(typeof mdVuln=="function"?mdVuln(c):0,-1,1);return +cl(INCHB-.9*INCHB*v,.1*INCHB/.5*.5,1.9*INCHB/.5*.5).toFixed(2)}
// Party leaders and primary voters read the same checklist the candidacy screen shows (years in office, laws, allies, standing with leaders, a higher office or a national
// profile); viab() already caps the score at the weakest requirement plus one half, so the label the player sees is the standing used here. The screen promises that an unready run "will be uphill"; this is where that is true. Only the player is judged this way (NPC hopefuls carry their office in
// `hi` and their record in primScore). Statewide and presidential nominations weigh it most. Cached per quarter because the checklist scans every chamber.
const STDK={gov:.6,uss:5,pres:5};
function stdTerm(C){const k=C&&contestOffice(C),w=STDK[k];if(!w||typeof ready!="function"||typeof viab!="function"||!G||!G.me)return 0;
 let v=0;try{v=cl((viab(k).s-.85)*w,-4,0);if((G.me.hi||0)>=2)v=Math.max(v,0)/* a governor, senator or president who has held office is already a recognised figure in the party */}catch(e){v=0}return v}
// Debate preparation also counts in a primary, where candidates debate too: two sessions are worth a little more than a volunteer weekend (a judgment, not a sourced figure; docs/research/campaign-money.md).
const prepTerm=s=>Math.min(2,s.prep||0)*.06;
// A record helps, but each further law adds less than the one before (a primary voter knows a candidate for a few things, not for a list), and rivals for governor or President run on records of their own.
const recLaws=n=>.45*(1-Math.pow(.6,Math.max(0,n)));
const recTerm=(C,c)=>c.P?(appr()-50)/40+recLaws((G.me.acc||[]).length):C.k==="pres"||C.k==="gov"?+((C.k==="pres"?.8:.25)*(1-Math.pow(.85,c.yrs||0))).toFixed(3):0;
// Momentum belongs to one race: a round won carries into the next round of the same contest, never into another year's race.
// It used to be kept on the person for life, so a career politician brought every primary they had ever won (docs/research/road-to-the-presidency.md).
function pScore(C,c,p){const s=cs(C,c);return primScore(c,p)*.8+s.nid/100*1.4+s.fav/50+Math.log10(1+s.ad)*1.2+s.gnd/100*1.3+campaignReach(s)*.105+s.end*.5+(C.seat===c?incHold(c,C):0)+recTerm(C,c)+(c.P?stdTerm(C)-(C.away?AWAYPRIM:0):0)+(s.mo||0)-ageDoubt(c)*.4+prepTerm(s)-(psys(C)?1.2*Math.abs(c.ideo+C.dl/40*.6):0)}
// The primary, explained: the same factors pScore weighs, without the quarterly noise, so a player can see what to change.
// A row's `gain` is a counterfactual on the real model: the player's share if they were level with the leader on that measure today.
const PTERM={roots:["Local roots","You do not live in this district. Voters there know you less, and some hold it against you."],fit:["Fit with the whole electorate","In a top-two or top-four primary every voter chooses, so a candidate close to the district's center does better than the party's base favorite."],prep:["Debate preparation","Sessions held before the primary show on the debate stage."],nid:["Name recognition","Town halls and appearances put your name in front of voters."],fav:["Favorability","Voters who like you turn out for you."],ad:["Advertising","Ads buy exposure, and it fades each quarter."],gnd:["Organization","Field work and volunteer leaders build a ground game."],end:["Endorsements","Officials and groups who back you lend their people."],party:["Party standing","Your votes and your platform decide how the party sees you."],inc:["Holding the seat","An incumbent starts with the party's advantage."],rec:["Record in office","Your approval and enacted laws are your record."],age:["Age","Past 72, party leaders doubt a nominee's stamina; the doubt grows each year."],std:["Qualifications","Party leaders weigh the offices you have held, your laws, your allies, your standing with leaders and your national profile: the checklist on the candidacy screen."],mo:["Momentum","A won round or a good headline carries into the next."]};
function pTerms(C,c,p){const s=cs(C,c);return{nid:s.nid/100*1.4,fav:s.fav/50,ad:Math.log10(1+s.ad)*1.2,gnd:s.gnd/100*1.3+campaignReach(s)*.105,end:s.end*.5,party:(primScore(c,p)-hn(c.id,G.n.q)*.7)*.8,inc:C.seat===c?incHold(c,C):0,rec:recTerm(C,c),roots:C.away&&c.P?-AWAYPRIM:0,std:c.P?stdTerm(C):0,age:-ageDoubt(c)*.4,prep:prepTerm(s),fit:-(psys(C)?1.2*Math.abs(c.ideo+C.dl/40*.6):0),mo:s.mo||0}}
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
// Alaska counts ranked choices in November, and Maine in November federal races. Louisiana's governor and legislature are explained in docs/research/primary-rules.md.
const PSYS={CA:{k:"t2",no:["pres"]},WA:{k:"t2",no:["pres"]},AK:{k:"t4",no:["pres"]},LA:{k:"t2",only:["gov","seat","ss"]},NE:{k:"t2",only:["seat","ss"]}};
const RCVG={AK:["seat","ss","ush","uss","gov","pres"],ME:["ush","uss","pres"]};
function psys(C){const e=PSYS[C&&C.st];if(!e||!C)return null;const k=contestOffice(C);if(e.no&&e.no.includes(k))return null;if(e.only&&!e.only.includes(k))return null;return e.k}
function rcvOn(C,st){const l=RCVG[st||C.st];return !!l&&l.includes(contestOffice(C))}
// Instant runoff among three candidates: with no majority the weakest is eliminated and its voters go to the other two in proportion to how close each stands to them (ideology; the independent's own pull on both parties is z.wD).
function rcvWin(V,z,C){const m=["R","D","I"].sort((a,b)=>V[b]-V[a]);/* an exact tie after the transfers is drawn by lot (tieDraw) */if(V[m[0]]>.5)return m[0];const lo=m[2],a=m[0],b=m[1],id=x=>x=="I"?C.ind.ideo:C.nom[x].ideo;
 let w;if(lo=="I"){w=a=="D"?z.wD:1-z.wD}else{const pa=1/(.2+Math.abs(id(lo)-id(a))),pb=1/(.2+Math.abs(id(lo)-id(b)));w=pa/(pa+pb)}
 const x=V[a]+V[lo]*w,y=V[b]+V[lo]*(1-w),wn=Math.abs(x-y)<1e-9?tieDraw(C,{[a]:1,[b]:1}):x>y?a:b;/* the second count, kept so every screen can show its own percentages */V.ro={w:wn,l:wn==a?b:a,o:lo,ws:100*Math.max(x,y)/(x+y),ls:100*Math.min(x,y)/(x+y)};return wn}
// South Dakota's runoff (SDCL 12-6-51.1) and Louisiana's party primaries (R.S. 18:410.7) cover only these offices.
const RUNONLY={SD:["ush","uss","gov"],LA:["ush","uss"]},runTh=C=>{const o=RUNONLY[C.st];return o&&!o.includes(contestOffice(C))?0:RUNOFF[C.st]||0};
// Days from the November election to its runoff: Georgia the twenty-eighth day (O.C.G.A. 21-2-501(a)(1), S.B. 202 of 2021), Mississippi three weeks (Miss. Code 23-15-193(2)); docs/research/primary-rules.md
const RODAYS={GA:28,MS:21};
// A November election that itself needs a majority: every Georgia office here (O.C.G.A. 21-2-501) and the Mississippi governor (Const. s. 140, since 2021). With no majority the top two meet again.
const GENRUN={GA:["seat","ss","ush","uss","gov"],MS:["gov"]},genRunOn=(C,st)=>(GENRUN[st||C.st]||[]).includes(contestOffice(C));
const RUNOFF={AL:50,AR:50,GA:50,MS:50,LA:50,NC:30,OK:50,SC:50,SD:35,TX:50};
// Unmeasured primary-day swing for each candidate (score points): low turnout, late deciders, local feeling. Calibrated so a challenger to a sitting member of their own party
// wins about as rarely as real ones (Brookings Vital Statistics Table 2-7: 34 of 1,945 House incumbents seeking renomination lost 2012-2020; docs/research/campaign-money.md).
let PRNOISE=1.6;
function primStage(C){C.prim={};for(const p of["D","R"]){const L=C.hop[p];if(!L.length)continue;if(L.length==1){C.nom[p]=L[0];continue}
  let alive=L.slice();const rounds=[],nR=C.k=="pres"?3:1;
  for(let r=0;r<nR;r++){const sc=alive.map(c=>[c,pScore(C,c,p)+(hn(c.id,C.hid.sd+r*7)-.5)*PRNOISE]),T=sc.reduce((a,x)=>a+Math.exp(x[1]/1.5),0),res=sc.map(x=>({id:x[0].id,sh:100*Math.exp(x[1]/1.5)/T})).sort((a,b)=>b.sh-a.sh);
   rounds.push({n:nR>1?["Early states","Super Tuesday","Convention"][r]:psys(C)=="t2"?"Top-two primary":psys(C)=="t4"?"Top-four primary":"Primary",res});const w=alive.find(c=>c.id==res[0].id);cs(C,w).mo=(cs(C,w).mo||0)+.7;cs(C,w).nid=cl(cs(C,w).nid+6,0,100);
   if(r<nR-1&&alive.length>2){const drop=alive.filter(c=>c.id==res[res.length-1].id)[0];alive=alive.filter(c=>c!==drop);rounds[r].drop=[drop.id]}}
  // Runoff states: without a majority (or the state's lower threshold) on the first ballot the top two meet again. docs/research/primary-rules.md
  if(nR==1&&alive.length>2&&C.k!="pres"){const th=runTh(C),r0=rounds[0].res;if(th&&r0[0].sh<th){const two=r0.slice(0,2).map(x=>alive.find(c=>c.id==x.id)),sc2=two.map(c=>[c,pScore(C,c,p)+(hn(c.id,C.hid.sd+31)-.5)*PRNOISE]),T2=sc2.reduce((a,x)=>a+Math.exp(x[1]/1.5),0),res2=sc2.map(x=>({id:x[0].id,sh:100*Math.exp(x[1]/1.5)/T2})).sort((a,b)=>b.sh-a.sh);
   rounds[0].drop=r0.slice(2).map(x=>x.id);rounds[0].n="First ballot";rounds.push({n:"Runoff",res:res2});const rw=two.find(c=>c.id==res2[0].id);cs(C,rw).mo=(cs(C,rw).mo||0)+.4}}
  const w=alive.find(c=>c.id==rounds[rounds.length-1].res[0].id);C.nom[p]=w;C.prim[p]={rounds,win:w.id};
  for(const c of L)if(c!==w){if(!c.P){chron(c,`Lost the ${PN(p)} nomination for ${kn(contestOffice(C))}`);if(c.rsk>.8&&c.amb>.7&&!C.ind&&C.k!="seat"&&rnd()<.04){C.ind=c;C.indN="Independent";c.mnr=0}}else C.out="primary"}}
 if(!C.ind&&C.k!="seat"&&C.k!="ss"&&rnd()<(C.k=="pres"?.45:.3)){const o=Object.assign(freshFor(C.ch,0,rnd()<.5?"D":"R"),{p:"I",ideo:gs()*.55,amb:.5,yrs:1,q:.3});o.mnr=hn(o.id||0,C.yr+7)<(C.k=="pres"?.7:.92)?1:0;o.pl=pick(["Libertarian","Green","Forward Alliance","Reform"]);o.nm=o.nm;C.ind=regCand(C,o);C.indN=o.pl}
 if(C.ind)cs(C,C.ind);partyUnites(C);C.ph="gen";C.log.unshift({q:G.n.q,t:"nominations settled: "+["D","R"].map(p=>C.nom[p]?`${C.nom[p].nm} (${p})`:"").join(" vs ")})}
// The ledger is read-only on screen render, seeded from older saves on an
// action or quarter. A previously banked endorsement is never credited twice.
function endBacking(C,id){if(!C)return null;const v=C.en&&C.en[id];if(v!=null)return v;return C.cs?.[G.me.id]?.el?.some(x=>String(x)===String(id))?G.me.id:null}
function endLedger(C){const en=C.en||(C.en={});for(const id of C.cs?.[G.me.id]?.el||[])if(en[id]==null)en[id]=G.me.id;return en}
function endRival(C,m){const id=m&&endBacking(C,m.id);if(id==null||String(id)===String(G.me.id))return null;return who(id)||{id,nm:"another candidate"}}
function endorsers(C){const o=[],add=(m,t,v)=>{if(m&&!m.P&&m.id!=null&&!o.some(x=>x.m.id===m.id))o.push({m,t,v})};
 if(!["seat","ss"].includes(contestOffice(C)))add(G.gov,"Governor",1.2);
 for(const c of CHALL){const l=G.ld&&G.ld[c];if(l){add(who(l.lead),CHN[c]+" "+LEADN[c],.8);add(who(l.min),CHN[c]+" minority leader",.8)}}
 CHALL.flatMap(members).filter(m=>!m.P&&m.id!=null).sort((a,b)=>(b.yrs||0)-(a.yrs||0)||a.id-b.id).slice(0,6).forEach(m=>add(m,"Senior colleague",.4));return o}
// Party leaders and committees back sitting members against primary challengers (the DCCC refused contracts to firms working for challengers to Democratic incumbents: Roll Call, 5 Apr 2019; docs/research/campaign-money.md).
let INCSUP=.9;
// A sitting member's party backers are already inside the incumbent's primary advantage (incHold); their endorsements add only a little on top.
let INCEND=.1;
function endAff(C,m,c){const s=C.cs[c.id];return .9-1.4*Math.abs((m.ideo||0)-(c.ideo||0))+(C.seat===c?INCSUP:0)+.3*(c.int??.5)+.12*(c.hi||0)+.2*(s.nid||0)/100+.15*(s.gnd||0)/100+(c.P?cl((m.rel||0)/40,-.6,.8):(hn(m.id*7+c.id,3)-.5)*.5)-(c.sc?.6:0)}
function endMarket(C){endLedger(C);if(C.depth!==1||C.ph!=="prim")return;
 const field=new Set([...C.hop.D,...C.hop.R,C.ind].filter(Boolean).map(c=>c.id));
 for(const {m,t,v} of endorsers(C)){if(endBacking(C,m.id)!=null||field.has(m.id))continue;/* someone running in this race backs nobody else in it */const L=(C.hop[m.p]||[]).filter(c=>c&&c.id!==m.id&&C.cs[c.id]);if(L.length<2)continue;
  const scores=L.map(c=>[c,endAff(C,m,c)]).sort((a,b)=>b[1]-a[1]||a[0].id-b[0].id),best=scores[0][0];
  if(scores[0][1]<.2||hn(m.id*3+7,C.id*29+G.n.q)>.5)continue;
  // A leader backs a challenger to a sitting member only with a reason: someone who owes the challenger (relationship 8 or more, the same line as "would back you"). Leaders backing the incumbent are logged like any other endorsement.
  if(C.seat&&best!==C.seat&&L.includes(C.seat)&&best.P&&(m.rel||0)<8)continue;
  C.en[m.id]=best.id;const s=C.cs[best.id];s.end=Math.min(3,s.end+v*(best===C.seat?INCEND:.5));
  if(best.P){s.el=(s.el||[]).concat(m.id);remember(m,"help",2,"endorsed your campaign",0)}
  if(C.player&&G.me.p&&m.p!==G.me.p)continue; // the other party's primary is not the player's news: no log line, no quarter-report line
  C.log.unshift({q:G.n.q,t:m.nm+" ("+t+") endorses "+(best.P?"you":best.nm)+(C.seat===best&&!best.P?", the sitting member":best.P&&C.seat&&best!==C.seat&&L.includes(C.seat)?"; they remember what you did for them":"")})}}
// Everybody who runs for President or for statewide office has a governor, chamber leaders and old colleagues of their own to ask. The player asks by hand (askEnd); a rival's own
// backers are people the game does not name, so their worth is a fixed draw for the race: HOMEBACK in a primary for President or the Senate, and PARTYBACK once a party has a nominee to unite behind.
// Same scale as the player's (0 to 3). Before this only the player ever had any (docs/research/road-to-the-presidency.md).
const HOMEBACK={pres:[1.2,1.6],uss:[.6,1.2]},PARTYBACK=[1.8,1];
const backDraw=(C,c,r)=>+(r[0]+r[1]*hn((c.id||0)*3+5,C.yr+C.id)).toFixed(2);
function homeBacking(C){const b=HOMEBACK[contestOffice(C)];if(C.depth!==1||!b)return;for(const p of["D","R"]){const L=C.hop[p]||[];if(C.seat&&L.includes(C.seat))continue;/* a party's officials stay with its own sitting president or senator */for(const c of L)if(!c.P&&C.cs[c.id]){const s=C.cs[c.id];s.end=Math.max(s.end,backDraw(C,c,b))}}}
function partyUnites(C){if(C.depth!==1||!["pres","uss","gov"].includes(contestOffice(C)))return;for(const p of["D","R"]){const c=C.nom[p],own=c&&ownPresident(C,c);if(c&&(!c.P||own)){const s=cs(C,c);s.end=Math.max(s.end,backDraw(C,c,PARTYBACK));if(c.P)C.log.unshift({q:G.n.q,t:"your party’s officials line up behind your second term"})}}}
// A party stands behind its own sitting President without being asked, the player included: the Republican National Committee gave Trump its undivided support in January and February 2019 (docs/research/presidential-reelection.md).
const ownPresident=(C,c)=>contestOffice(C)==="pres"&&C.seat===c&&!!c.P&&G.off===2;
function endSettle(C,w){if(!C.player||C.endSettled)return;endLedger(C);C.endSettled=1;
 for(const id of Object.keys(C.en)){const m=who(+id),cid=C.en[id];if(!m||m.P)continue;
  if(String(cid)===String(G.me.id))remember(m,w===G.me?"help":"note",w===G.me?2:-1.5,w===G.me?"your win vindicated their endorsement":"they spent their endorsement on you and you lost",0);
  else if(w===G.me)remember(m,"rival",-3,"you beat the candidate they endorsed",0)}}
// ---- opposing campaigns act on their own
function buyAds(C,c,amt,scope,att){const s=cs(C,c),side=c===C.ind?"I":c.p,u0=C.k=="pres"?amt/(2.5*totPop()):amt/UNT(contestOffice(C),C.st);s.sp+=amt;s.cash-=c.P?0:amt;
 let u=u0;if(C.k=="pres"&&scope&&scope!="nat"){u=amt/UNT("pres",scope);const a=C.sa[scope]||(C.sa[scope]={D:0,R:0,I:0});a[side]=(a[side]||0)+u}else s.ad+=u0;
 s.nid=cl(s.nid+6*u0*(1-s.nid/100)+(scope&&scope!="nat"?u*1.5:0),0,100);return u}
function buyField(C,c,amt,bonus){const s=cs(C,c),u=C.k=="pres"?amt/(2.5*totPop())*8:amt/UNT(contestOffice(C),C.st);s.sp+=amt;s.cash-=c.P?0:amt;const prev=s.gnd;s.gnd=cl(s.gnd+22*u*(1+(bonus||0)),0,100);campaignContact(s,(s.gnd-prev)/42)}
function hit(C,from,to,u,scope){const w=weak(C,to),t=cs(C,to),f=cs(C,from);const g=u*6*w[0]*(w[0]<.4?.25:1);t.fav=cl(t.fav-g,-60,60);if(w[0]<.4){const local=C.k==="pres"&&scope&&scope!=="nat";
 const stock=local?C.sa[scope]:f,key=local?"back"+(from===C.ind?"I":from.p):"backlash";
 stock[key]=(stock[key]||0)+u;
 f.fav=cl(f.fav-u*3,-60,60);return{back:1,w}}return{w}}
// An opposing campaign changes method as the race moves: a front-runner protects a lead, a candidate well behind goes on
// the attack (or to the doors when there is no money for air), and a thin ground game is rebuilt. Pure: the caller
// supplies the current two-party position.
function aiStyle(sh,cash,gnd,cur,z){const h=z?z.hawk:.5;if(sh>=56-6*(.5-h))return"frontrunner";if(sh<=44+4*(h-.5))return cash>=8&&h>=.35?"attack":cash>=8&&z&&z.purse>.5?"air":"ground";if(gnd<28&&!(z&&z.purse>.62&&z.field<.6))return"ground";return cur||"air"}
function campaignOwnShare(C,c,poll){return C.ind?100*poll.V[c===C.ind?"I":c===C.nom.D?"D":"R"]:c.p==="D"?poll.sh:c.p==="R"?100-poll.sh:(poll.V.I||0)*100}
// Existing strategy thresholds are two-party shares. A 12-point lead
// corresponds to 56 vs 44, even when a third candidate takes votes.
// Keep majority thresholds for runoff and ranked ballots. Do not read
// transfer outcomes, change the reported share or persist an adjusted poll.
function campaignStanding(C,c,poll){
 const own=campaignOwnShare(C,c,poll);
 if(!C.ind||rcvOn(C,C.st)||genRunOn(C,C.st))return own;
 const rivals=[C.nom.D,C.nom.R,C.ind].filter(x=>x&&x!==c);
 if(!rivals.length)return own;
 const best=Math.max(...rivals.map(x=>campaignOwnShare(C,x,poll)));
 return 50+(own-best)/2;
}
function donorFactor(C,c,gen,poll){if(C.depth!==1)return 1;let sd=0;if(gen&&poll)sd=(campaignStanding(C,c,poll)-50)/120;else {const L=C.hop[c.p]||[];if(L.length>1&&L.every(x=>C.cs[x.id])){const p=primShares(C,L,c.p);sd=(p[c.id]*L.length/100-1)*.18}}return cl(1+sd+.04*Math.min(3,C.cs[c.id].end),.75,1.25)}
// Where a presidential campaign buys: the states closest for that candidate, measured by the lead over (or gap to) the strongest rival, so a three-way race counts all three.
// One polling snapshot serves a whole spending round, with the sampling error of public polls: a later buyer cannot react to purchases made in the same round or see exact shares. `own` uses the player's own pollster.
function adTargets(C,own){const rows=Object.keys(G.S).map(id=>{const x=pollOf(C,{st:id,dl:G.S[id].lean,...(own?{}:{pub:1})}),D=cl(x.sh/100,0,1);
  // Apply the same asymmetric vote draw as the count, to the noisy poll.
  return[id,C.ind?indV(cl(D,.005,.995),indT(C,x,x.D,x.R,id)):{D,R:1-D,I:0}]});
 return c=>{const k=C.ind===c?"I":c.p;return rows.map(([id,v])=>[id,Math.abs(v[k]-Math.max(...["D","R","I"].filter(z=>z!==k).map(z=>v[z])))]).sort((a,b)=>a[1]-b[1]).map(x=>x[0])}}
// Rivals run campaigns too. In a race the player is in, the nominee they face practices for the debate (twice when behind), and a rival who is losing ground to the player answers the player's strongest suit
// with a quarter of their own time: volunteers against a better organization, a press tour against a better-known name, otherwise a contrast on the player's record. In a primary only the strongest rival answers, and only once the player leads.
// The same sizes as the player's own moves; no random draw, so no other seed changes. The answer is logged, and the panel tells the player (campNews).
function rivalAnswer(C,c,poll){const me=G.me;if(C.depth!==1||!C.player||!inRace(C)||c===me||c===C.ind)return;const s=cs(C,c),m=cs(C,me),gen=C.ph==="gen";let hot;
 if(gen){if(C.ind===me||C.nom[me.p]!==me)return;const own=campaignOwnShare(C,c,poll),behind=campaignStanding(C,c,poll)<50,was=C.ro;if(!C.debated)s.prep=behind||C.k==="pres"?2:1;C.ro=+own.toFixed(2);hot=behind||was!=null&&own<was-1}
 else{const L=C.hop[me.p]||[];if(!L.includes(me)||L.length<2||!L.includes(c)||L.some(x=>!C.cs[x.id]))return;const sh=primShares(C,L,me.p),top=L.filter(x=>x!==me).sort((a,b)=>sh[b.id]-sh[a.id]||a.id-b.id)[0];hot=c===top&&sh[me.id]>sh[c.id]}
 if(!hot)return;const nm=c.nm;let k,t;
 if(m.gnd-s.gnd>10){k="gnd";s.gnd=cl(s.gnd+8,0,100);t=`${nm} answered your organization with a volunteer drive`}
 else if(m.nid-s.nid>8){k="nid";s.nid=cl(s.nid+4,0,100);t=`${nm} answered your publicity with a press tour`}
 else{const z=hit(C,c,me,.6);k="con";t=z.back?`${nm} attacked you, and it looked petty`:`${nm} attacked you on ${z.w[1]||"your record"}`}
 C.ans={q:G.n.q,k,nm};C.log.unshift({q:G.n.q,t})}
// Compare the two rivals using only the estimate made before this spending round.
function campaignAttackTarget(C,c,poll){
 const {D,R}=C.nom;
 if(!C.ind)return c===D?R:D;
 const [a,b]=c===C.ind?[D,R]:[c===D?R:D,C.ind];
 if(!a||!b)return a||b;
 const gap=campaignOwnShare(C,a,poll)-campaignOwnShare(C,b,poll);
 return gap===0&&c===C.ind?null:gap>=0?a:b;
}
function aiAct(C,f){const targets=C.k=="pres"?adTargets(C):null,gen=C.ph=="gen",all=gen?[C.nom.D,C.nom.R,C.ind]:[...C.hop.D,...C.hop.R],poll=gen?shareOf(C,{poll:1}):null;
 for(const c of all){if(!c||c.P)continue;const s=cs(C,c),inc=C.seat===c;rivalAnswer(C,c,poll);
  // A nominee for President spends the general election on the road too: each quarter two days, among the voters they have seen least, worth what the same days are worth to the player.
  // A town hall is open to both nominees: an opponent for President holds two a quarter, one for senator or governor holds one, with the reach campaignContact gives the player's own (outreach in career.js).
  if(gen&&C.depth===1&&C.player&&c!==C.ind&&RIVMEET[contestOffice(C)])campaignContact(s,RIVMEET[contestOffice(C)]);
  if(gen&&C.k==="pres"&&C.depth===1&&C.player&&c!==C.ind){for(const b of["s","u","r"].sort((x,y)=>s.pr[x]-s.pr[y]).slice(0,2))s.pr[b]=cl(s.pr[b]+.4,0,1);s.fav=cl(s.fav+3,-60,60)}
  if(gen&&poll){const standing=campaignStanding(C,c,poll);s.st=aiStyle(standing,s.cash,s.gnd,s.st,C.depth===1?persona(c):undefined)}
  s.cash+=Math.round((6+rnd()*8)*FS[contestOffice(C)]*(.6+c.amb*.6)*(inc?1.3:1)*(f>.2?1:.5)*donorFactor(C,c,gen,poll));
  // The purchase helpers debit actual NPC spending; reserving amt here would charge the campaign twice.
  const amt=Math.round(s.cash*f);if(amt<1)continue;const opp=gen?campaignAttackTarget(C,c,poll):(C.hop[c.p].filter(x=>x!==c)[0]);
  if(C.k=="pres"){const near=targets(c).slice(0,6);
   const nat=s.st=="air"?.4:.6;buyAds(C,c,amt*nat*(s.st=="ground"?.5:.8),"nat");near.forEach(id=>buyAds(C,c,amt*(1-nat)/6*(s.st=="ground"?.5:.8),id));if(s.st=="ground"||s.st=="frontrunner")buyField(C,c,amt*.3)}
  else if(s.st=="ground"){buyField(C,c,amt*.55);buyAds(C,c,amt*.45)}else if(s.st=="frontrunner"){buyAds(C,c,amt*.45);buyField(C,c,amt*.25)}else buyAds(C,c,amt);
  if(s.st=="attack"&&opp&&gen&&!(opp.P&&typeof rvTruceWith=="function"&&rvTruceWith(c))){const r=hit(C,c,opp,amt/UNT(contestOffice(C),C.st)/(C.k=="pres"?totPop()*.4:1));if(opp.P){C.hitBy={q:G.n.q,nm:c.nm,on:r.w[1],back:r.back?1:0};if(rnd()<.5)C.atk=(C.atk||0)+1}}
  if(inc&&rnd()<.5)s.end=Math.min(3,s.end+.15)}}
// ---- resolution
// Maine and Nebraska give two electoral votes to the statewide winner and one to the winner of each congressional district. Offsets are each district's 2024 presidential
// margin minus its state's (points, Democratic minus Republican), from Wikipedia's 2024 results pages: ME-1 +21.60 and ME-2 -9.04 against Maine +6.94; NE-1 -12.97, NE-2 +4.59 and
// NE-3 -53.59 against Nebraska -20.46. docs/research/state-lean-2024.md
const EVSPLIT={ME:[14.66,-15.98],NE:[7.49,25.05,-33.13]};
function stEV(id,lean,statewide,winOf){const v={D:0,R:0,I:0};v[statewide]+=2;for(const off of EVSPLIT[id])v[winOf(lean+off)]+=1;return v}
function evAdd(ev,e,id){if(e.ev){for(const k in e.ev)ev[k]+=e.ev[k]}else ev[e.w]+=id=="DC"?3:ev_(G.S[id])}
function stRes(C,id,dl){const x=shareOf(C,{st:id,dl}),w=winP(x.V);return{...x,w}}
function resolve(C){const res={k:contestOffice(C),yr:C.yr,D:C.nom.D,R:C.nom.R,I:C.ind,st:{}};
 if(C.k=="pres"){const ev={D:0,R:0,I:0},ids=Object.keys(G.S);for(const id of ids){const r=stRes(C,id,G.S[id].lean);res.st[id]={flow:r.flow,V:r.V,sh:r.sh,w:r.w};if(EVSPLIT[id]){res.st[id].ev=stEV(id,G.S[id].lean,r.w,dl=>stRes(C,id,dl).w)}evAdd(ev,res.st[id],id)}res.P=natTerms(C);
  const r=stRes(C,"DC",78);ev[r.w]+=3;res.st.DC={V:r.V,sh:r.sh,w:r.w};res.ev=ev;const tot=ev.D+ev.R+ev.I,maj=ecMaj(tot),lead=ecWin(ev,maj);res.maj=maj;
  if(lead)res.w=lead;else{const ct=contingent(C,ev,res.st);res.cont=ct;res.w=ct.w}res.close=Object.entries(res.st).sort((a,b)=>Math.abs(a[1].sh-50)-Math.abs(b[1].sh-50)).slice(0,3).map(x=>x[0]+" "+f1(x[1].sh))}
 else{const r=shareOf(C,{});res.flow=r.flow;res.V=r.V;res.sh=r.sh;res.P=r.P;const td=tieDraw(C,r.V);res.w=td||winP(r.V);if(td)res.tie=1;res.bl=blocRes(C,r)}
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
function blitz(C){const targets=C.k=="pres"?adTargets(C):null,own=targets&&C.player&&G.hq&&G.hq.mgr?adTargets(C,1):null;for(const c of[C.nom.D,C.nom.R,C.ind]){if(!c)continue;const s=cs(C,c),amt=c.P?G.cash*(typeof fpShare=="function"?fpShare(C):1):s.cash;if(amt<=0)continue;const am=amt/RUSH;
  if(C.k=="pres"){const mg=c.P&&own,near=(mg||targets)(c).slice(0,8);
   if(c.P){buyAds(C,c,am*(mg?.35:1),"nat");if(mg)near.forEach(id=>buyAds(C,c,am*.65/8,id))}else{buyAds(C,c,am*.4,"nat");near.slice(0,6).forEach(id=>buyAds(C,c,am*.6/6,id))}}
  else buyAds(C,c,am);s.sp+=amt-am; if(c.P)G.cash-=amt;else s.cash=0}}
