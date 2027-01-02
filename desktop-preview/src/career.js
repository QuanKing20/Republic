"use strict";
// The player's campaign: ladder, headquarters, activities, events, election resolution and election night.
const HQ=()=>G.hq||(G.hq={mgr:0,pol:0,fld:0,com:0}),NEED={ss:{yrs:1,laws:1,ally:3},ush:{yrs:1.5,laws:1,ally:4},uss:{yrs:5,laws:2,ally:7,par:5,alt:1},gov:{yrs:5,laws:2,ally:7,par:5,alt:1},pres:{yrs:9,laws:3,ally:10,par:10,hi2:1,fame:35}},ORDER_="VT NH ME MA RI CT NY NJ PA DE MD DC VA WV OH NC SC GA FL MI IN KY TN AL MS WI IL MN MO IA LA AR KS OK NE SD ND TX NM CO WY MT AZ UT ID NV OR WA CA AK HI".split(" ");
// Institutional leadership the member holds right now: committee chair (ranking member in the minority) and chamber leadership. It is real standing: a gavel or a
// leader's office gives a national platform, the respect of colleagues and a donor list (docs/research/career-progression.md). Governors and presidents hold no chamber post.
function instLead(){const pl=typeof pch=="function"?pch():null;if(!pl||G.off<0||!G.me)return{chair:0,rank:0,lead:0,pts:0};
 const cs=(G.cm&&G.cm[pl])||[],chair=cs.some(c=>c.chair==0),rank=!chair&&cs.some(c=>c.rank==0),L=G.ld&&G.ld[pl],lead=!!(L&&(L.lead==0||L.min==0));
 return{chair:chair?1:0,rank:rank?1:0,lead:lead?1:0,pts:(chair?3:rank?1.5:0)+(lead?6:0)}}
// A sitting governor is known to about 87% of voters in the state and a sitting U.S. senator to about 78% (Marquette Law School Poll, Wisconsin, 805 registered voters, 26-31 Oct 2021: 13% did not know enough about Gov. Evers, 22% about Sens. Johnson and Baldwin; https://www.wispolitics.com/2021/marquette-university-mu-law-school-poll-finds-state-incumbents-lagging-in-approval-favorability-one-year-before-2022-elections/?pdf=109684, opened 2026-12-28). Recognition drifts toward these over the first years in office.
// A sitting President is known to practically everyone: "never heard of" was under half a percent for both Biden and Trump (Pew Research Center, 13-19 May 2024, topline, https://www.pewresearch.org/wp-content/uploads/sites/20/2024/06/SR_24.06.13_historical-favorability_topline.pdf, opened 2026-12-28). 97 is the most the campaign model allows.
const FAME_GOV=85,FAME_USS=76,FAME_PRES=97;
function fame(){const me=G.me;return cl(Math.max(G.off===2?FAME_PRES:G.off===1?FAME_GOV:G.off===5?FAME_USS:0,8+(me.hi||0)*14+G.yrs*1.4+(me.acc||[]).length*3+instLead().pts+(appr()-50)*.25+(G.off<0&&G.me.cit&&!G.me.held?Math.min(25,oo().org*.7+((G.me.gr&&G.me.gr.acc)||[]).filter(a=>!a.lost).length*5):0)),3,95)}
// How much of that recognition reaches the whole country when the office is the presidency. In July 2015, 72% of Republicans knew Gov. Christie, 52% Gov. Walker, 51% Gov. Jindal and 35% Gov. Kasich (average 53%);
// 68% knew Sen. Paul, 66% Sen. Cruz, 64% Sen. Rubio and 55% Sen. Graham (average 63%). Gallup, 1,028 Republicans and leaners, 8-21 July 2015 (docs/research/presidential-campaign-choices.md). Offices with no figure use the governors' share.
const NAT_GOV=53,NAT_USS=63;
function natKnown(k){return k!=="pres"||G.off===2?1:G.off===5?NAT_USS/FAME_USS:NAT_GOV/FAME_GOV}
function standing(){const me=G.me,all=CHALL.flatMap(c=>members(c)).filter(m=>!m.P),leads=CHALL.map(c=>G.ld[c]).filter(Boolean).map(l=>who(l.maj==me.p?l.lead:l.min)).filter(m=>m&&!m.P);
 return{laws:(me.acc||[]).length,ally:all.filter(m=>m.p==me.p&&m.rel>=8).length,par:(leads.length?leads.reduce((a,m)=>a+m.rel,0)/leads.length:0)+instLead().pts,fame:fame(),hi:me.hi||0,yrs:G.yrs}}
function ready(k){const n=NEED[k];if(!n)return{ok:1,items:[]};const s=standing(),it=[],bar=eligP(k),add=(t,have,need,ok)=>it.push({t,have,need,ok:ok!=null?ok:have>=need});
 if(bar)it.push({t:"Eligibility",have:"barred",need:bar,ok:false});add("Years in public office",f1(s.yrs),n.yrs,s.yrs>=n.yrs);add("Laws you got enacted",s.laws,n.laws);add("Party colleagues who back you",s.ally,n.ally);if(n.par!=null)add("Standing with your party’s leaders",Math.round(s.par),n.par);
 if(n.alt){const ok=s.hi>=1||(s.laws>=4&&s.fame>=40);add("Held higher office, or a statewide profile (at least 4 laws and 40% name recognition)",ok?"yes":"not yet",0,ok)}
 if(n.hi2){const ok=s.hi>=2||(s.hi>=1&&s.fame>=55);add("Governor or U.S. senator, or a national profile",ok?"yes":"not yet",0,ok);const nk=Math.round(pwNidFor(k));add("National name recognition",nk,n.fame,nk>=n.fame)}
 return{ok:it.every(x=>x.ok),items:it}}
// What running on each issue would be worth, from facts already on screen. Pure: it reads the race and the player's record and writes nothing.
function msgOpts(C){const me=G.me,s1=me.p=="D"?1:-1,iss=C.k=="pres"?issuesOf(G.home):C.iss,D=cand(C,"D"),R=cand(C,"R"),ks=[...new Set([...(iss||[]).map(x=>x.k),...Object.keys(ISSN).filter(k=>(me.acc||[]).some(a=>a.iss.includes(k)))])];
 return ks.map(k=>{const sal=msgIssue(C,iss,k),n=(me.acc||[]).filter(a=>a.iss.includes(k)).length,e=(me.eff||{})[k]||0,opp=mainOpp(C),rec=opp?recT(C,opp,k):0,own=s1*ISSD[k];
  const now=C.msg?s1*msgPts(C,D,R,iss,C.msg):0,pts=s1*msgPts(C,D,R,iss,k),flip=C.msg&&C.msg!=k?.4:0;
  return{k,l:ISSN[k],sal,high:sal>=.8,n,e,rec,own,pts:+pts.toFixed(1),gain:+(pts-now-flip).toFixed(1),flip:!!flip,on:C.msg==k}}).sort((a,b)=>b.pts-a.pts)}
function setMessage(k){const C=inC();if(!C)return;if(!ISSN[k]){msg="That is not an issue in this race.";return render()}if(C.msg==k){msg="You are already running on "+ISSN[k]+".";return render()}
 if(C.msg)C.flip=(C.flip||0)+1;C.msg=k;const o=msgOpts(C).find(x=>x.k==k),th=theme();
 msg=`You now run on ${ISSN[k]}. ${o.n?`You can point to ${o.n} law${o.n>1?"s":""} on it.`:o.e?"You can only point to effort, not results.":"You have nothing behind it yet, so ads on it persuade less."}${C.flip?" Changing your message cost you some credibility.":""}`;render()}
function theme(){const me=G.me,c={},CM=G.camp,mk=CM&&!CM.dead&&G.run!="none"&&CM.msg&&ISSN[CM.msg]?CM.msg:null;
 if(mk){const n=(me.acc||[]).filter(a=>a.iss.includes(mk)).length,e=(me.eff||{})[mk]||0;
  if(n)return{k:mk,cred:Math.min(1.35,.85+.25*n),t:`your ${ISSN[mk]} law${n>1?"s":""}`,kind:"delivered"};if(e)return{k:mk,cred:.5,t:`your effort on ${ISSN[mk]}`,kind:"tried"};return{k:mk,cred:.3,t:`your case on ${ISSN[mk]}`,kind:"none"}}
 (me.acc||[]).forEach(a=>a.iss.forEach(k=>c[k]=(c[k]||0)+1));const k=Object.keys(c).sort((a,b)=>c[b]-c[a]||(a<b?-1:a>b?1:0))[0];
 if(k)return{k,cred:Math.min(1.35,.85+.25*c[k]),t:`your ${ISSN[k]||k} law${c[k]>1?"s":""}`,kind:"delivered"};
 const e=Object.keys(me.eff||{}).sort((a,b)=>me.eff[b]-me.eff[a])[0];if(e)return{k:e,cred:.5,t:`your effort on ${ISSN[e]||e}`,kind:"tried"};return{k:null,cred:.3,t:"your promise to listen",kind:"none"}}
function promises(){const me=G.me;return(G.plat||[]).map(k=>({k,st:(me.acc||[]).some(a=>a.iss.includes(k))?"delivered":(me.eff||{})[k]?"tried":"nothing"}))}
// ---- lifecycle
// Sitting out an election is a deliberate, dated decision (G.me.nr = {yr, q}): it names the election it applies to, survives every unrelated
// election, and ends only when that election has passed or the player declares again.
function seatYr(){const y0=NEXTY(),o=G.off;for(let y=y0;y<y0+12;y++){if(o==1?govUpC(G.home,y):o==2?y%4==0:o>=0&&seatUp(o,y))return y}return y0}
const sitOut=yr=>!!(G.me&&G.me.nr&&G.me.nr.yr==yr&&G.off>=0);
function kindFor(yr){let k=G.run;if(sitOut(yr)&&(k=="seat"||k=="none"))return"none";if(G.off==1&&govUpC(G.home,yr)&&k=="seat")k="gov";if(G.off==2&&yr%4==0&&k=="seat")k="pres";if((k=="gov"&&!govUpC(G.home,yr))||(k=="pres"&&yr%4!=0))k="seat";if(k=="ss"&&!seatUpC(G.home,"SS",yr,calSeatM("ss",yr)))k="seat";
 if(k=="seat"&&G.off>=1&&G.off<=2)return"none";if(k=="seat"&&G.off>=3&&!seatUp(G.off,yr))return"none";if(k=="seat"&&G.off==0&&!seatUp(0,yr))return"none";if(k=="seat"&&G.off<0&&!seatUpC(G.home,"SH",yr,calSeatM("seat",yr)))return"none";return k}
function ensureCamp(explicit){if(G.camp&&G.camp.sp&&!G.camp.dead&&!G.camp.res)return;const yr=NEXTY();let k=kindFor(yr);if(k=="none"||!G.me){campStaffEnd();G.camp=null;return}if(G.camp&&G.camp.yr==yr&&G.camp.k==k&&!G.camp.dead&&(G.camp.fl||!eligP(k)))return;campStaffEnd();if(eligP(k)){G.run=k=G.off==0||G.off<0?"seat":"none";if(k=="none"||eligP(k)){G.camp=null;G.run="none";return}}
 G.camp=buildContest(k,yr);const C=G.camp;crewRivalEnter(C);fundsOpen(C);const s=cs(C,G.me);s.nid=cl((G.me.nid||fame())*natKnown(k)*(C.away?AWAYNID:1),4,97);{const w=s.nid,own=C.seat===G.me?ownKnown():C.sp||C.away?0:homeKnown(contestOffice(C));if(own>w){s.nid=own;C.kb=own-w}const h=homeKnown();if(explicit&&!own&&h-s.nid>=5)C.nw=[Math.round(h),Math.round(s.nid)]}wrSlate(C,s);risingStarEnter(C);s.cash=0;s.fav=cl(G.me.fav||0,-60,60);if(G.me.oo){s.gnd=cl(s.gnd+(G.me.oo.gnd||0),0,100);s.end=Math.min(3,s.end+(G.me.oo.end||0)+ooEndorse());G.me.oo.gnd=0;G.me.oo.end=0}G.me.eff=G.me.eff||{};C.hist=[];C.snap=null;C.fl=0;C.log.unshift({q:G.n.q,t:!explicit&&G.off>=0&&C.k==="seat"?`the campaign for your seat in ${yr} begins`:!explicit&&C.k==="pres"&&G.off===2?`your campaign for a second term begins`:explicit||C.k==="seat"?`you open a campaign for ${C.k==="seat"?"the state legislature":kn(contestOffice(C))}`:`people expect you to run for ${kn(contestOffice(C))} in ${yr}; you have not filed`});if(C.nw)C.log.unshift({q:G.n.q,t:`name recognition now counts ${k==="pres"?"the whole country":"everyone who votes in this race"}: ${C.nw[1]}% know you, against ${C.nw[0]}% in your old district`});if(explicit)balFile(C);[...C.hop.D,...C.hop.R].forEach(c=>{if(c!==G.me&&c.out&&c.out.how=="defeated")C.log.unshift({q:G.n.q,t:`${c.nm}, who lost office in ${2027+Math.floor(c.out.q/4)}, is running for this office too`})})}
// Returns the refusal reason (empty string when accepted) because render0() clears msg after showing the toast.
function setRun(k){if(k!="none"){if(!OFC[k]){const why="Unknown office.";msg=why;render();return why}const a=avail(k,NEXTY());if(!a.ok){const why=a.why;msg=why;render();return why}}if(k!=G.run&&NEXTY()==Y0()&&(typeof filingOpen=="function"?!filingOpen():G.n.q%4>=1)&&k!="none"){const why="The filing deadline for this year’s election has passed."+filWhy(G.home,NEXTY());msg=why;render();return why}if(k!="none"&&!legal(k).ok){const why=`You cannot run: ${legal(k).bar}.`;msg=why;render();return why}const cur=G.camp,same=cur&&!cur.dead&&cur.k==k&&cur.yr==NEXTY()&&G.run==k;
 // Refused nominations must not change the dated sit-out choice before the next campaign tick.
 if(!same&&cur&&!cur.dead&&cur.ph=="gen"&&inRace(cur)){const why=`You already hold the ${PN(G.me.p)} nomination for ${kn(cur.k)}; you cannot switch races now.`;msg=why;render();return why}
 if(G.off>=0){if(k=="none")G.me.nr={yr:seatYr(),q:G.n.q};else if(k=="seat"||k==({1:"gov",2:"pres"}[G.off]))delete G.me.nr}
 if(same){render();return ""}
 G.cst=G.cst||{};if(cur&&!cur.dead)G.cst[cur.yr+cur.k]=cur;campStaffEnd();G.run=k;const old=G.cst[NEXTY()+k];if(old&&!old.dead){G.camp=old;delete G.cst[NEXTY()+k]}else{G.camp=null;ensureCamp(1)}
 if(G.camp&&typeof p75Safe==="function")p75Safe("filing");
 if(k!="none"&&cur&&G.cash>0){const mv=committeeMove(cur,G.camp,G.cash);if(mv){G.cash=mv.cash;msg=mv.note}}
 render();return ""}
// Moving to a race at another scale opens a new campaign committee. Real dollars never multiply. Federal committees may transfer funds between federal races (House,
// Senate, President) and a state candidate may redesignate a state fund for another state office, so in those moves the same real dollars carry across (and are worth less in
// a bigger race). State money cannot go into a federal race, nor federal money into a state race: the old committee closes, its money goes back to donors, and the new one opens
// on pledges from the supporters who followed you. Across that line the same real dollars arrive as launch pledges (nothing is multiplied).
// ---- what happens to the money left in the campaign account when a race ends
// Real rules (read 2026-12-28): federal surplus may be kept for a later campaign, given to a party committee, given to charity or returned, and never converted to
// personal use (52 U.S.C. 30114, law.cornell.edu/uscode/text/52/30114). Texas, as a worked state example: no personal use (Election Code 253.035), unexpended contributions may be
// kept six years (254.203) and then go to a party, a candidate or committee, the comptroller, contributors, a 501(c)(3) charity or a scholarship program (254.204;
// texas.public.law). Other states differ; the game applies this common pattern and says so. docs/research/campaign-money.md.
const LEFT_Q=24,isFedK=k=>k=="ush"||k=="uss"||k=="pres";
// Money available to pay a filing fee in a race for office k, in thousands of real dollars: the account plus money held from an earlier campaign that may legally move into it (federal money into any race,
// state money only into a state race, and state money lapses after six years), because fundsOpen moves it into the new committee when the campaign opens.
function fundsAvail(k){const L=G.left,held=L&&!(!L.fed&&G.n.q-L.q>LEFT_Q)&&(L.fed||!isFedK(k==="seat"||k==="ss"||k==="gov"||k==="ush"||k==="uss"||k==="pres"?k:"seat"))?L.usd/1000:0;return Math.max(0,G.cr||0)+held}
// What the last week of advertising cost, in one sentence, or "".
function fpSpent(C){return C&&C.fps>=1000?` Your final push spent ${mnyF(C.fps)} on advertising in the last week.`:""}
function fundsClose(C,k,won){const cash=G.cash||0,cr=G.cr||0;G.cr=0;if(cr<=0)return;const usd=Math.round(cr*1000);if(usd<1000)return;
 G.left={usd,cash,k,st:C.st,yr:C.yr,q:G.n.q,fed:isFedK(k)};
 const fed=isFedK(k),rule=fed?"Federal law lets a candidate keep surplus funds for a later campaign, give them to a party committee or to charity, or return them to donors. Using them for personal expenses is prohibited.":"State rules differ and this game does not model each one. As a general pattern, personal use is barred. In Texas, for example, the money may be held for six years and must then go to a party, a candidate, a charity, a scholarship program or back to contributors; the game applies that six-year limit to every state.";
 post("camp",{key:"left"+C.id,sub:"left",t:`What becomes of the ${mnyF(usd)} left in your campaign account?`,usd,body:`Your race is over and the committee still holds ${mnyF(usd)}.${fpSpent(C)} ${rule}`,why:"Money you keep can open your next campaign at the same real size. Federal law lets federal funds go to state candidates subject to state law; it bars moving state campaign money into a federal committee. Gifts to the party or to charity are remembered by the people who receive them. If you do nothing the committee holds the money.",opts:[{id:"keep",l:"Hold it for a later campaign"},{id:"party",l:"Give it to the party committee"},{id:"charity",l:"Give it to charity"}],dl:6,pri:3})}
function fundsAct(it,oid){const me=G.me,L=G.left;
 // An incumbent's next campaign opens in the same quarter and takes the money in: a gift then comes out of that account, never more than it holds.
 const moved=!L&&it.usd>0;if(!L&&!moved)return;const usd=moved?Math.round(Math.min(it.usd,Math.max(0,G.cr||0)*1000)):L.usd;
 if(moved){if(usd<1000){it.res="The money has already been spent.";return}if(oid!="party"&&oid!="charity"){it.res=`The ${mnyF(usd)} stays in the account for your next campaign.`;return}G.cr-=usd/1000}
 const w=cl(Math.log10(1+usd/1000)*.45,.3,2.6);
 if(oid=="party"){const lead=[G.gov,G.prs].filter(m=>m&&!m.P&&m.p==me.p);lead.forEach(m=>remember(m,"help",w,`you gave ${mnyF(usd)} from your campaign account to the party`,0));G.left=null;it.res=`You gave ${mnyF(usd)} to the party committee. ${lead.length?"Party leaders noted it.":"The party thanked you."}`}
 else if(oid=="charity"){me.nid=cl((me.nid||0)+w,0,100);news(`${me.nm} gives leftover campaign funds to charity`,`${me.nm} donated ${mnyF(usd)} from the campaign account to local charities.`);G.left=null;it.res=`You gave ${mnyF(usd)} to charity. It was reported kindly.`}
 else{L.keep=1;it.res=`The committee will hold ${mnyF(usd)} for a later campaign.`}}
// A new campaign may start from the held money: same level only, at the same real dollars (never more game money than was left), and state funds lapse after six years.
function fundsOpen(C){const L=G.left;if(!L||!C)return;const kb=contestOffice(C),stale=!L.fed&&G.n.q-L.q>LEFT_Q;
 if(stale||!L.fed&&isFedK(kb)){C.log.unshift({q:G.n.q,t:stale?`the ${mnyF(L.usd)} held from your last campaign passed the six-year holding limit and went to the party`:`the ${mnyF(L.usd)} held from your last campaign cannot move into a federal committee (11 CFR 110.3(d)) and was refunded to donors`});G.left=null;return}
 G.cr=(G.cr||0)+L.usd/1000;C.log.unshift({q:G.n.q,t:`${mnyF(L.usd)} held from your last campaign opens this one`});G.left=null}
function committeeMove(a,b,cash){if(!a||!b||a.k==b.k&&a.ch==b.ch)return null;const ka=contestOffice(a),kb=contestOffice(b);if(ka==kb)return null;
 // A dollar stays a dollar: the account is kept in real dollars (G.cr), so `cash` already reads in the new race's units and nothing is multiplied or divided here.
 const fed=k=>k=="ush"||k=="uss"||k=="pres",same=fed(ka)==fed(kb),up=mfac(ka,a.st)<=mfac(kb,b.st),now=mny(cash,kb,b.st);
 if(same)return{cash,note:`Your ${kn(ka)} committee's ${now} moves into a new committee for the ${kr(kb)} race. ${fed(ka)?"Federal committees may transfer funds between federal races.":"A state candidate may redesignate a campaign fund for another state office."} ${up?"The same money is a small start in a race this size.":"The new race costs less, so the same money goes further."}`};
 return{cash,note:`A new campaign committee opens for the ${kr(kb)} race. ${fed(kb)?"State campaign money cannot be used in a federal race, so your old committee closes and its money goes back to donors, who pledge the same ":"Federal campaign money cannot be used in a state race, so your old committee closes and its money goes back to donors, who pledge the same "}${now} to the new one.`}}
const rivals=C=>{const me=G.me,L=C.ph=="prim"?(me.aff=="I"?[]:C.hop[me.p].filter(x=>x!==me)):[C.nom.D,C.nom.R,C.ind].filter(x=>x&&x!==me&&(x.p!=me.p||x===C.nom[me.p]&&C.out));return L},mainOpp=C=>{const me=G.me;if(me.aff=="I"){const L=["D","R"].map(p=>C.ph=="prim"?cand(C,p):C.nom[p]).filter(x=>x&&x!==me);if(L.length<2)return L[0]||null;const v=pollOf(C).V||{};return(v.D||0)>=(v.R||0)?L[0]:L[1]}if(C.ph=="prim")return C.hop[me.p].filter(x=>x!==me).sort((a,b)=>pScore(C,b,me.p)-pScore(C,a,me.p))[0];return C.nom[me.p=="D"?"R":"D"]||C.nom[me.p=="D"?"R":"D"]};
const inRace=C=>C&&!C.out&&!C.dead&&(C.ph=="prim"?C.hop[G.me.p].includes(G.me)||C.ind===G.me:(C.nom[G.me.p]===G.me||C.ind===G.me));
function snapTerms(C){const nm=nomAsMe(C),x=shareOf(C,nm?{poll:1,nom:nm}:{poll:1});return{sh:x.sh,t:Object.fromEntries(x.P.map(p=>[p[0],p[1]]))}}
// What moved the player's share of a party primary since last quarter, in points of that share and by the same measures "Where the primary is decided" lists (not the general-election terms, which say nothing about a nomination).
// The state of a presidential race at the moment the player advances (tick, before anything moves): the national terms, the projection, which states are yours in it, and the close ones.
function natSnap(C){if(!C.player||C.ph!=="gen"||!inRace(C)){delete C.nsnap;return}try{const g=presPoll(C),w={};for(const id in g.states)w[id]=g.states[id].win?1:0;
 C.nsnap={t:Object.fromEntries(natTerms(C,{poll:1}).map(x=>[x[0],+x[1].toFixed(2)])),ev:g.ev,w,cl:Object.values(g.states).filter(x=>Math.abs(x.mg)<5).map(x=>x.id)}}catch(e){delete C.nsnap}}
function primSnap(C){const me=G.me,p=me.p;try{const L=C.hop[p];return{t:pTerms(C,me,p),sh:primShares(C,L,p)[me.id]||0}}catch(e){return null}}
function primMoved(C,n=primSnap(C),o=C.psnap){if(!n||!o)return[];const sc=1/1.5,k=n.sh*(1-n.sh/100)*sc,r=[];
 for(const x in n.t){if(x==="mo"||!PTERM[x])continue;const dl=(n.t[x]-(o.t[x]||0));const pts=dl*k;if(Math.abs(pts)>=.3)r.push([PTERM[x][0].toLowerCase(),pts])}
 // what the player's own measures do not explain is what the rest of the field did; without this line a falling share could be shown with nothing but gains
 const own=Object.keys(n.t).reduce((a,x)=>a+(n.t[x]-(o.t[x]||0))*k,0),rest=n.sh-o.sh-own,top=r.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3);
 if(Math.abs(rest)>=.3)top.push(["what your rivals did",rest]);return top}
function moved(C){if(!C.snap)return[];const n=snapTerms(C),s1=G.me.p=="D"?1:-1,o=[];for(const k in n.t){const d=(n.t[k]-(C.snap.t[k]||0))*s1;if(Math.abs(d)>=.15)o.push([k,d])}return o.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3)}
// Staff retain their age and name on payroll. Hiring does not consume election randomness.
function hqRecruit(r){
 const index=Object.keys(HQN).indexOf(r),id=7000000+G.n.q*8+index;
 const u=hs(id,31),start=r==="fld"?18:r==="com"?21:r==="pol"?24:28;
 const[first,last]=nmFrom(hs(id,32),hs(id,33),id,G.home);
 return bornAt({id,nm:freeName(first,last),p:G.me.p,job:HQN[r][0]},start+Math.floor(u*18));
}
function hqStaffBio(r){
 const m=G.hqStaff&&G.hqStaff[r];
 return HQ()[r]&&m?`<p class="m">${esc(m.nm)} · age ${ageOf(m)}</p>`:"";
}
// Staff pay in real dollars: HQN holds the state-house quarter pay in units of that office (a campaign manager about $33k); other offices pay more in dollars (multipliers below, an estimate: a statewide
// campaign manager about $130k a quarter, a House manager about $70k) and the pay is turned into the units of the office being run, so pay does not grow with the unit price of the race.
const HQM={seat:1,ss:1.5,ush:2.2,uss:4,gov:4,pres:8};
function hqQuote(r,C=G.camp){if(!Object.hasOwn(HQN,r))return null;const k=C&&C.ch?contestOffice(C):C?C.k:"seat",salary=Math.round(HQN[r][2]*(HQM[k]||1)*mfac("seat",G.home)/mfac(k,G.home)*1000)/1000;return{salary,hire:salary*2}}
function hqPayroll(C=G.camp){if(!C||!inRace(C))return 0;return Object.keys(HQN).filter(r=>HQ()[r]).reduce((a,r)=>a+hqQuote(r,C).salary,0)}
const hqMoney=k=>mny(k);
// Preserve the existing departure order. Quote once per role and use the same
// computation in the finance panel and at settlement, including fractional pay.
function hqPlan(C, cash=G.cash){
 const roles=Object.keys(HQN).filter(r=>G.hq?.[r]);
 const salaries=roles.map(r=>hqQuote(r,C).salary);
 const sumFrom=i=>salaries.slice(i).reduce((n,x)=>n+x,0);
 const total=sumFrom(0);
 let cut=0,paid=total;
 while(cut<roles.length&&paid>cash+1e-9)paid=sumFrom(++cut);
 return {roles,salaries,total,paid,shortfall:Math.max(0,total-cash),
  departing:roles.slice(0,cut),remaining:Math.max(0,cash-paid)};
}
// Employment belongs to this campaign. Release records and role flags together.
function campStaffEnd(){
 if(!G.hq&&!G.hqStaff)return;
 for(const role of Object.keys(HQN)){
  if(G.hq?.[role])G.hq[role]=0;
  if(G.hqStaff)delete G.hqStaff[role];
 }
}
function hqPay(C){
 if(!C||!inRace(C)){if(C===G.camp)campStaffEnd();return 0}
 const plan=hqPlan(C);
 for(const r of plan.departing){G.hq[r]=0;if(G.hqStaff)delete G.hqStaff[r]}
 G.cash=plan.remaining;
 if(plan.departing.length){
  const names=plan.departing.map(r=>HQN[r][0]).join(", ");
  msg=`Campaign payroll: ${names} left because campaign funds could not cover salaries.`;
  C.log.unshift({q:G.n.q,t:msg});
 }
 return plan.paid
}
// What the player's own work in this quarter did, in points of their share: the campaign estimate at the moment the player advances against the one they found when the quarter opened (`workStart`, the last step of `tick`, after the rival's
// moves, the debate and everything that fades). Only the player's moves and answers change it in between. Kept for the result of the vote. Draws nothing.
const workRace=C=>!!(C&&C.ph==="gen"&&C.k!=="pres"&&!C.ind&&inRace(C)&&C.nom&&C.nom[G.me.p]===G.me);
function workStart(C){if(!C)return;delete C.lq;if(workRace(C)&&quartersToElection(C)===1)try{C.lq=[G.n.q,pollAsMe(C,{}).sh]}catch(e){}}
function lastWorkNote(C){if(!C)return;delete C.lw;const h=C.lq;if(!h||h[0]!==G.n.q||!workRace(C))return;try{C.lw=+((pollAsMe(C,{}).sh-h[1])*(G.me.p==="D"?1:-1)).toFixed(1)}catch(e){}}
// One sentence for election night: what the last quarter's work was worth, and whether the race was closer than that.
function lastWorkSay(en){const w=en&&en.lw,sh=en&&en.myShare;if(!Number.isFinite(w)||!Number.isFinite(sh)||en.ro||Math.abs(w)<.05)return"";
 return`Your campaign work in the last quarter ${w>0?"added":"cost you"} about ${f1(Math.abs(w))} points.${w>0&&sh>50&&sh-50<w?" You won by less than that, so it decided the race.":""}`}
function campTick(){const me=G.me,yr=Y0(),q=G.n.q;if(G.off===2){me.nid=Math.max(me.nid||0,FAME_PRES);const s=pwStock();if(s)s.nid=Math.max(s.nid||0,FAME_PRES)}me.nid=cl((me.nid||fame())+(fame()-(me.nid||fame()))*.12,3,98);if(G.off>=0)me.hi=Math.max(me.hi||0,{0:0,3:1,4:1,5:2,1:2,2:3}[G.off]||0);
 if(G.cash<0)G.cash=0;ensureCamp();const C=G.camp;if(!C)return;
 const ey=C.yr==yr,qy=q%4,rel=q-(C.yr-2027)*4;if(rel>filQ(G.home,C.yr)&&rel<=3&&C.fl===0&&!C.dead){
  balDeadline(C);
  // Failed filing ends this campaign before polling, primaries or payroll.
  if(C.dead||G.camp!==C)return;
 }
 awayTick(C);C.mv=nomAsMe(C)?primMoved(C):moved(C);C.snap=snapTerms(C);C.psnap=nomAsMe(C)?primSnap(C):null;(C.hist??=[]).push([G.n.q,pollAsMe(C,C.k=="pres"?{st:G.home,dl:G.S[G.home].lean}:{}).sh]);if(C.hist.length>14)C.hist.shift();
 if(C.ph==="prim"&&inRace(C))endMarket(C);
 // A national nomination gives its warning a quarter ahead: the early states vote in January and the last primaries close in early June (docs/research/presidential-primary-calendar.md).
 if(C.ph=="prim"&&C.k=="pres"&&(rel==-1||rel==0)&&(C.fz||0)<rel+2){C.fz=rel+2;C.log.unshift({q:G.n.q,t:rel==-1?"The early states vote next quarter: the campaign you build now is what they see":"The early states begin voting; the nomination is decided when the last primaries close in early June"})}
 // ">=": a campaign saved after its state's primary quarter moved earlier (Alabama and Louisiana to March, Virginia to June) still holds that primary, at the next quarter. primResolve moves C.ph on, so it is held once.
 if(C.ph=="prim"&&rel>=priQc(C)&&rel<=3)primResolve(C);
 if(C.ph=="gen"&&ey&&qy==2)debateRun(C);
 aiAct(C,ey?[.12,.2,.28,.4][qy]:.05);campEvents(C);
 // staff are paid from campaign funds
 hqPay(C);
 const gk=gndKeep(C);for(const id in C.cs){const s=C.cs[id];s.ad*=.5;s.gnd*=gk;if(s.met)s.met*=.5;s.fav*=.85;precinctDecay(s,q)}
 decayStock(C)
 if(C.log.length>30)C.log.length=30}
// each state's advertising stock fades once per quarter, however many candidates there are
function decayStock(C){for(const s of Object.values(C.cs))if(s.backlash)s.backlash*=.65;for(const a in C.sa)for(const p in C.sa[a])C.sa[a][p]*=.5}
// A nomination decided in a runoff, told in order: why there was one, how the first ballot stood, and who met again. "" when one ballot settled it. Pure.
function runTale(C,p,pr){const me=G.me,R=pr&&pr.rounds;if(!R||R.length!==2||R[1].n!=="Runoff")return"";const nm=x=>x.id==me.id?"you":(who(x.id)||{nm:"another candidate"}).nm,a=R[0].res,th=runTh(C),l=a.map(x=>`${nm(x)} ${f1(x.sh)}%`),you=a.findIndex(x=>x.id==me.id),mt=R[1].res.some(x=>x.id==me.id);
 return`Nobody ${th===50?"won a majority":`reached ${th}%`} on the first ballot (${l.join(", ")}), so ${sn(C.st)} law sent the top two to a runoff.`+(mt?you===0?" You led the first ballot.":" You came second on the first ballot.":you>=0?` You finished ${["first","second","third"][you]||"further back"} and were out.`:"")}
// who left after a round: a presidential candidate withdraws; in a runoff state the rest simply miss the runoff
const dropTxt=r=>{const n=(r.drop||[]).map(i=>(who(i)||{nm:"a candidate"}).nm);return r.n==="First ballot"?`${rwList(n)} missed the runoff`:`${rwList(n)} ${n.length===1?"withdraws":"withdraw"}`};
// Primary night: the one place the player is told what the vote was against what the standing had shown, and who stood with them. Reads only; the numbers were fixed by primStage.
function primNight(C,p,mine,r,pre,r2){try{if(!inRace(C)||!pre||pre[G.me.id]==null)return;const me=G.me,rv=r.res.find(x=>x.id!=me.id),rival=rv&&who(rv.id),RT=runTale(C,p,r2),before=pre[me.id],after=(RT?r2.rounds[0].res.find(x=>x.id==me.id):mine).sh,names=(cs(C,me).el||[]).map(id=>who(id)).filter(m=>m&&!m.P).map(m=>m.nm),
 str=RT?`${RT} The standing before the vote showed you at ${f1(before)}%.`:after-before>=8?`The standing before the vote showed you at ${f1(before)}%; you won ${f1(after)}%. ${names.length?`${rwList(names)} endorsed you. `:""}Few people vote in primaries and many decide late, so no poll sees it all.`:after-before<=-8?`The standing before the vote showed you at ${f1(before)}%; you won ${f1(after)}%.`:`The standing before the vote showed you at ${f1(before)}%; you won ${f1(after)}%.${names.length?` ${rwList(names)} endorsed you.`:""}`;
 if(C.k!=="pres"){moment("primwin"+C.id,`You won the ${PN(p)} ${RT?"runoff":"primary"}`,`${PN(p)} nominee for ${C.k==="seat"?"the state legislature":kn(contestOffice(C))}`,[["The result:",`${f1(mine.sh)}% to ${f1(rv?rv.sh:0)}%${rival?` over ${rival.nm}`:""}.`],["Against the polls:",str],["What next:",`${C.nom[p==="D"?"R":"D"]?`${C.nom[p==="D"?"R":"D"].nm} is the ${PN(p==="D"?"R":"D")} nominee`:"No one from the other party has filed"}. The general election is in November.`]]);return}
 post("camp",{key:"primnight"+C.id,sub:"info",t:RT?`You won the ${PN(p)} runoff`:`You won the ${PN(p)} primary`,body:`${f1(mine.sh)}% to ${f1(rv?rv.sh:0)}%${rival?` over ${rival.nm}`:""}. ${str}`,why:RT?"In a runoff state the first ballot settles the nomination only if someone clears the threshold. Voters of the candidates who dropped out choose again.":"A primary result can differ from the standing shown before it: only what is measured appears in the standing.",opts:[{id:"ok",l:"Noted"}],dl:1,nt:1})}catch(e){}}
// Winning a presidential nomination is the biggest moment of the run so far: it gets its own card, with the standing before the vote and how each round went.
function nomMoment(C,p,pr,pre){const me=G.me,b=pre&&pre[me.id],opp=C.nom[p==="D"?"R":"D"],R=pr.rounds.map(x=>{const y=x.res.find(z=>z.id==me.id),o=x.res.find(z=>z.id!=me.id),w=o&&who(o.id);return y?`${x.n}: you ${f1(y.sh)}%${w?`, ${w.nm} ${f1(o.sh)}%`:""}`:""}).filter(Boolean);
 moment("nompres"+C.id,"You won the nomination",`${PN(p)} nominee for President`,[b!=null?["Before the voting:",`The last standing had you at ${f1(b)}%.`]:null,["How it was won:",R.join(". ")+"."],opp?["Your opponent in November:",`${opp.nm} (${opp.p}).`]:null,["What next:","Your party’s donors open up, prices rise to the scale of a national race, and the race moves to the states that decide it. The debate comes before the last weeks: prepare for it this quarter."]])}
function primResolve(C){const me=G.me,was=C.hop[me.p].includes(me),pre=was&&C.hop[me.p].length>1?primShares(C,C.hop[me.p],me.p):null;if(pre&&C.psnap&&Number.isFinite(C.psnap.sh))pre[me.id]=C.psnap.sh;/* the figure the player last saw, not one the quarter moved afterwards */primStage(C);const p=me.p,pr=C.prim[p];
 if(was&&pr){const r=pr.rounds[pr.rounds.length-1],mine=[...pr.rounds].reverse().map(x=>x.res.find(y=>y.id==me.id)).find(Boolean)||{sh:0},RO=runTale(C,p,pr),inRO=RO&&r.res.some(y=>y.id==me.id);
  if(C.nom[p]===me){C.log.unshift({q:G.n.q,t:`you win the ${PN(p)} nomination ${RO?"in a runoff ":""}with ${f1(mine.sh)}%`});news(`${me.nm} wins the ${PN(p)} ${RO?"runoff":"primary"}`,`${me.nm} ${RO?`wins a runoff over ${(who(r.res[1].id)||{nm:"a rival"}).nm}`:`defeats ${r.res.length-1} rival${r.res.length>2?"s":""}`} for the ${kn(contestOffice(C))} nomination, ${f1(mine.sh)}% to ${f1(r.res[0].id==me.id?(r.res[1]||{sh:0}).sh:r.res[0].sh)}%.`,undefined,me);me.fav=cl((me.fav||0)+2,-60,60);milestone("prim"+C.id,`Won the ${PN(p)} nomination for ${kn(contestOffice(C))}`);if(C.k==="pres")nomMoment(C,p,pr,pre);primNight(C,p,mine,r,pre,pr)}
  else{const w=C.nom[p];C.out="primary";C.outWhy=primLoss(C,p,w).trim();/* the reasons of that night, kept for the November card */if(C===G.camp)campStaffEnd();if(typeof milestone=="function")milestone("primlose"+C.id,`Lost the ${PN(p)} primary for ${klObj(contestOffice(C))}`);pchron(`Lost the ${PN(p)} primary for ${klObj(contestOffice(C))}`);moment("primlose"+C.id,inRO?"Lost the runoff":"Lost the primary","Out of the race",[["The result:",RO?`${RO} ${w.nm} won the runoff${inRO?` over you, ${f1(r.res[0].sh)}% to ${f1(mine.sh)}%`:` with ${f1(r.res[0].sh)}%`}, and with it the ${PN(p)} nomination for ${kn(contestOffice(C))}.`:`${w.nm} won the ${PN(p)} nomination for ${kn(contestOffice(C))} with ${f1(r.res[0].sh)}%; you finished with ${f1(mine.sh)}%.`],["Your position:",G.off>=0?(((C.k=="gov"&&G.off==1)||(C.k=="pres"&&G.off==2)||(C.k=="seat"&&(G.off==0||G.off==3))||(C.k=="ush"&&G.off==4)||(C.k=="uss"&&G.off==5))?`You remain ${OFFN()} until your term ends ${C.k=="pres"?"on January 20, ":"in January "}${C.yr+1}; you are not on the November ballot.`:`You remain ${OFFN()}; this was a race for another office.`):"You are not on the November ballot."],["What next:","Your record and your relationships carry on. The people you ran against remember the race, and the Elections tab shows when you can run again."]]);C.log.unshift({q:G.n.q,t:`you lose the ${PN(p)} ${inRO?"runoff":"primary"} to ${w.nm}`});news(`${w.nm} defeats ${me.nm} in the ${PN(p)} ${inRO?"runoff":"primary"}`,`${w.nm} wins the nomination for ${kn(contestOffice(C))} ${RO?"in a runoff ":""}with ${f1(r.res[0].sh)}%; you finish with ${f1(mine.sh)}%${RO&&!inRO?" on the first ballot":""}.${primLoss(C,p,w)}`,undefined,w);remember(w,"rival",-3,`you ran against them in the primary`,0);w.rv=1;
   if(hn(G.home.charCodeAt(0)*31+G.home.charCodeAt(1),5)<.6&&G.cash>=UNT(contestOffice(C),C.st)*2)post("camp",{key:"ind"+C.id,sub:"ind",t:"Run as an independent?",body:`You lost the ${PN(p)} nomination to ${w.nm}. State law lets a defeated primary candidate petition onto the November ballot, but your party will not forgive it.${C.ind&&C.ind!==me?` ${C.ind.nm} (${C.indN||"independent"}) already holds the independent line; if you petition, ${C.ind.nm} steps aside and you take it.`:""}`,why:"An independent has no party machine and splits the vote; it can cost your own party the seat.",opts:[{id:"yes",l:"Petition for the ballot"},{id:"no",l:"Concede and endorse"}],dl:1,pri:5})}}
 else if(!was)C.log.unshift({q:G.n.q,t:`the ${PN(p)} primary is won by ${(C.nom[p]||{}).nm}`});
 for(const pp of["D","R"])if(C.prim[pp]&&C.nom[pp]!==me&&C.seat&&C.seat!==me&&C.hop[pp].includes(C.seat)&&C.nom[pp]!==C.seat)C.log.unshift({q:G.n.q,t:`incumbent ${C.seat.nm} loses the ${PN(pp)} primary to ${C.nom[pp].nm}`})}
// The notice for a debate. A margin that rounds to 0.0 is a draw: nobody "took the debate by 0.0 points".
function debateNote(x,w,l,won,nominee,top,prep){const ax=Math.abs(x);
 if(ax<.05)return{t:"Debate night",body:`${w.nm} and ${l.nm} were even on ${top}. Commentators called it a draw.`};
 return{t:won?"You won the debate":nominee?"You lost the debate":"Debate night",body:`${w.nm===G.me.nm?"You":w.nm} came out ahead: ${won?(prep>0?`your preparation (${prep} session${prep==1?"":"s"}) and command of ${top} showed`:`you went in without a preparation session, and your command of ${top} still showed`):`${l.nm===G.me.nm?"you were":l.nm+" was"} less ready on ${top}`}. Commentators ${ax>1.4?"called it decisive":"called it narrow"}.`}}
function debateRun(C){const me=G.me;C.debated=1;const pf=(c,s)=>(c.int-.5)*1.4+(c.P?recLaws((me.acc||[]).length)*.8:.1)+s.prep*.6*(c.P&&HQ().com?1.3:1)+gs()*.9-(c.rsk>.7&&!(c.P&&HQ().mgr)?.2:0),D=C.nom.D,R=C.nom.R;if(!D||!R)return;
 const d=pf(D,cs(C,D)),r=pf(R,cs(C,R)),x=cl(d-r,-2.4,2.4);cs(C,D).deb=x/2;cs(C,R).deb=-x/2;const w=x>0?D:R,l=x>0?R:D,top=C.iss[0]?ISSN[C.iss[0].k]:"the economy";
 C.log.unshift({q:G.n.q,t:Math.abs(x)<.05?`debate: no clear winner; the exchange on ${top} was even`:`debate: ${w.nm} is judged the winner; the exchange on ${top} decided it`});
 // The debate moves the terms the polls read, so this quarter's poll is taken again with it: the next published poll shows it.
 try{if(G.pw&&G.pw.length&&G.pw[G.pw.length-1].q==G.n.q)G.pw.pop();pwRecord()}catch(x){}
 if(inRace(C)){const won=(w===me);const dn=debateNote(x,w,l,won,C.nom[me.p]===me,top,cs(C,me).prep);post("camp",{key:"deb"+C.id,sub:"info",t:dn.t,body:dn.body,why:"Debates move undecided voters but rarely decide a race alone; preparation, your record and temperament matter.",opts:[{id:"ok",l:"Noted"}],dl:1,nt:1});}}
// An issue moment: something happens in the district and an issue the player is not running on becomes the talk of the race. Chosen by hash, never by rnd(), so it changes
// no other seed; it only happens to a player who has chosen a message (C.msg), and it raises that issue's salience for everyone in the race.
function issueMoment(C){if(!C.msg||C.k=="pres"||C.ph!="gen"||!inRace(C)||(C.im||0)>=G.n.q-3||hn(C.hid.sd*13+C.id,G.n.q)>=.2)return;
 const ks=Object.keys(ISSN).filter(k=>k!=C.msg),k=ks[Math.floor(hn(C.hid.sd+G.n.q*7,C.id)*ks.length)],x=(C.iss||[]).find(y=>y.k==k);
 if(x)x.sal=Math.min(1.4,x.sal+.3);else C.iss.push({k,sal:.55});C.im=G.n.q;
 const o=msgOpts(C).find(y=>y.k==k),owner=o.own>.1?"your party's ground":o.own<-.1?"the other party's ground":"open ground",rec=o.n?`you can point to ${o.n} law${o.n>1?"s":""}`:o.e?"you have only effort to show":"you have nothing behind it";
 post("camp",{key:"iss"+C.id+":"+G.n.q,race:C.id,sub:"iss",k,t:`${ISSN[k].charAt(0).toUpperCase()+ISSN[k].slice(1)} becomes the story of the race`,body:`Events at home have put ${ISSN[k]} at the center of the race. It is ${owner}, and ${rec}. Your campaign is running on ${ISSN[C.msg]}. Switching now would cost some credibility (${sg(o.gain)} points net).`,why:"Voters weigh an issue by how much it matters in the race, who owns it and whose record backs it. A message you hold keeps its credibility; a pivot has to be worth the cost.",opts:[{id:"stay",l:"Stay on "+ISSN[C.msg]},{id:"pivot",l:"Pivot to "+ISSN[k]}],dl:1,pri:4})}
// The warning uses only research the campaign already has (a pollster, or a weak point revealed at a town hall); without it the general caution stands.
function gafAdvice(C,opp){const ad={id:"ad",l:"Run a contrast ad"},high={id:"high",l:"Stay above it"};
 return(C.rev>0||HQ().pol)&&weak(C,opp)[0]<.4?{why:"Your research found no strong line of attack on "+opp.nm+". This ad would probably backfire; your team recommends staying above it.",opts:[high,ad]}:{why:"A contrast ad lands only when the weakness is real; otherwise voters see a cheap shot.",opts:[ad,high]}}
function campEvents(C){const me=G.me;try{issueMoment(C)}catch(e){}if(!inRace(C)||rnd()>.38)return;const opp=mainOpp(C);if(!opp)return;
 if(C.atk&&C.abs>=2){C.atk=0;post("camp",{key:"atk"+C.id+":"+G.n.q,race:C.id,opp:opp.id,sub:"atk",t:"Attack ad: “Where is "+me.nm.split(" ")[0]+"?”",body:`${opp.nm}'s campaign is running an ad about your ${C.abs} days away from the ${CHN[pch()||"SH"]} to campaign. It is ${weak(C,me)[0]>.5?"landing":"getting some traction"}.`,why:"Campaigning costs schedule slots; opponents notice when you miss work.",opts:[{id:"ad",l:"Answer with an ad buy"},{id:"town",l:"Explain it at a town hall (1 slot)"},{id:"ign",l:"Ignore it"}],dl:1,pri:4})}
 else if(rnd()<.4&&C.ph=="gen"){const g=GROUPS.filter(g=>G.grp[g[0]].rel>=10&&!(C.eg||[]).includes(g[0]))[0];if(g)post("camp",{key:"eg"+C.id+":"+g[0],race:C.id,sub:"eg",g:g[0],t:`${g[1]} ${grpVb(g[1],"offers its","offer their")} endorsement`,body:`The ${g[1]} will back you publicly and turn out members, and will expect to be heard on ${grpVb(g[1],"its","their")} issues afterwards.`,why:"Endorsements help with their members and signal viability, but you become associated with their agenda.",opts:[{id:"yes",l:"Accept"},{id:"no",l:"Politely decline"}],dl:2})}
 else if(opp&&(opp.sc||opp.rsk>.7)&&rnd()<.5){post("camp",{key:"gaf"+C.id+":"+G.n.q,race:C.id,opp:opp.id,sub:"gaf",t:`${opp.nm} stumbles`,body:`${opp.nm} ${opp.sc?"is dogged by new questions about an ethics probe":"made an off-hand remark that a tracker filmed"}. Your staff asks whether to go after it.`,...gafAdvice(C,opp),dl:1})}}
// The subject of a pending campaign message is the person in the message,
 // not whoever happens to lead a poll when the player opens it.
function campaignMessageOpponent(it,C){
 if(it.opp==null)return mainOpp(C);
 const me=G.me,roster=C.ph==="prim"?(me.aff==="I"?[...(C.hop.D||[]),...(C.hop.R||[])]:C.hop[me.p]||[]):[C.nom.D,C.nom.R,C.ind];
 return roster.find(m=>m&&!m.P&&m.id===it.opp)||null;
}
// Use the same eligibility rules for display, reply and deadline resolution.
function campaignMessageClosed(it,C=G.camp){
 if(it.sub==="ind")return !C||C.dead||G.run==="none"||it.key!=="ind"+C.id||C.ph!=="gen"||C.out!=="primary";
 if(it.sub==="iss")return !C||C.dead||G.run==="none"||!inRace(C)||it.race!==C.id||!C.msg;
 if(it.sub==="season"||it.sub==="behind")return !C||C.dead||it.race!=null&&it.race!==C.id||!inRace(C);
 if(!["atk","eg","gaf"].includes(it.sub))return false;
 if(!C||G.run==="none"||!inRace(C))return true;
 if(it.race!=null){if(it.race!==C.id)return true}
 else{
  // Legacy messages predate contest IDs. Only reject when a newer declaration is known.
  const opened=C.log?.find(x=>typeof x.t==="string"&&x.t.startsWith("you open a campaign for "));
  if(opened&&it.q<opened.q)return true;
 }
 if(it.opp!=null&&["atk","gaf"].includes(it.sub)&&!campaignMessageOpponent(it,C))return true;
 return it.sub==="eg"&&(C.ph!=="gen"||!G.grp?.[it.g]||(C.eg||[]).includes(it.g));
}
function campaignAdCost(it,C){
 return adAmt(C,it.sub==="atk"?1:0,"nat"); // the same price as the ad buttons, in a primary and in November
}
// ---- campaign season: re-election does not arrive silently. Posted once when the election year begins and again, at most one open at a time,
// whenever the latest published poll has you trailing with time to act. Reads the public poll only (G.pw), never the hidden election terms.
// Where the race stands before and after the first public poll. The estimate uses only what the public can see (the seat's lean, the national mood, name recognition, record, money and organization), never the hidden election terms, so it is the same figure the campaign headquarters would show.
function seasonEst(C){try{if(!C||C.ind||G.me.aff==="I")return null;const x=shareOf(C,{poll:1}),d=x&&x.sh;if(!Number.isFinite(d))return null;const you=G.me.p==="D"?d:100-d;return{you:+you.toFixed(1),opp:+(100-you).toFixed(1),gap:+(2*you-100).toFixed(1)}}catch(e){return null}}
function seasonFacts(C){const R=pwRace(),rows=pwHere(R),p=(typeof pwPub=="function"&&pwPub(C))||(rows.length?rows[rows.length-1]:null),opp=mainOpp(C),qy=G.n.q%4,left=3-qy,est=seasonEst(C),
  // Before the first poll the reading is the November estimate, so it names the other party's likely nominee, never a rival in the player's own primary.
  who1=!p&&est&&C.ph==="prim"?cand(C,G.me.p==="D"?"R":"D"):opp;
 return{p,opp,left,qy,k:contestOffice(C),est,/* before the first poll the only figure is a general-election estimate, so it is never pinned on a rival from the player's own primary */on:!p&&est&&opp&&opp.p===G.me.p?`the ${PN(G.me.p==="D"?"R":"D")} nominee`:who1?`${who1.nm} (${PN(who1.p)})`:"your opponent"}}
function seasonPoll(f){const p=f.p;if(!p)return`No public poll has been published yet; your name is known to about ${Math.round(pwNid())}% of voters.`;
 return p.opp<10&&(p.und>25||f.on==="your opponent"/* nobody has been named, so the figure says nothing about the race */)?`Latest published poll: you ${p.you}% with ${p.und}% undecided; no opponent is known yet, so expect a closer race once there is one (margin of error ±${p.moe} points, ${p.n} voters).`:`Latest published poll: you ${p.you}%, ${f.on} ${p.opp}%, ${p.und}% undecided (margin of error ±${p.moe} points, ${p.n} voters).`}
// What would help most: the largest public term that works against the player and that campaign activity can move. Pure reading of the same terms the headquarters shows.
function seasonHelp(C){try{const sg=G.me.p==="D"?1:-1,say={"Name recognition":"Name recognition is the widest gap: visits and town halls build it.","Favorability":"Favorability is the widest gap: constituent work and a clean record move it.","Advertising":"Advertising is the widest gap: your opponent is on the air more than you are, so fundraising comes first.","Campaign reach":"Reach is the widest gap. Organize a volunteer drive or hold a town hall on an issue where you can show results.","Statewide crossover":"To reach voters across party lines, earn endorsements and visit communities where you have little presence.","Ground game":"The ground game is the widest gap: canvassing and a field team close it.","Endorsements":"Endorsements are the widest gap: ask allies and groups to back you.","Local issues":"Local issues are the widest gap: take up a district concern at a town hall.","Money still to spend":"Money is the widest gap: your opponent has more left to spend."};
 const P=shareOf(C,{poll:1}).P.filter(p=>say[p[0]]).map(p=>[p[0],sg*p[1]]).sort((x,y)=>x[1]-y[1]);return P.length&&P[0][1]<-0.3?say[P[0][0]]:""}catch(e){return""}}
// One reading of the race for the desk. A published poll decides, judged against its own margin of error (behind by more than the margin: trail; within it: too close to call); only before the first poll does the early estimate stand in (two-party gap of 4 points or more).
function seasonStand(f){const p=f.p;let g=null,lab=null;
 if(p&&!(p.opp<10&&p.und>25)){g=+(p.you-p.opp).toFixed(1);const m=p.moe||4;lab=g<=-m?"trail":g<m?"close":"ahead"}
 else if(!p&&f.est){g=f.est.gap;lab=g<=-4?"trail":g<4?"close":"ahead"}
 else if(p)return{g:99,lab:"ahead",txt:""};
 if(lab==null)return null;
 return{g,lab,txt:!p&&f.est?`An early estimate from the seat's lean, the national mood and your standing puts you at ${f.est.you}% to ${f.est.opp}% of the two-party vote`:""}}
// The election letter was written when the year began; on the desk it shows the race as it stands now, in three figures. Reads only what the public can see.
function seasonNowH(it){try{const C=G.camp;if(!C||it.sub!=="season"&&it.sub!=="behind"||it.race!==C.id||C.dead)return"";const bh=it.sub==="behind";/* the warning that you trail or are level: its headline already gives the poll, so the figures below say the rest */
 const f=seasonFacts(C),p=f.p,left=(C.yr-2027)*4+3-G.n.q,own1=({0:"seat",1:"gov",2:"pres",3:"ss",4:"ush",5:"uss"})[G.off],same=f.k===own1,st=seasonStand(f);
 const lead=`${C.yr>Y0()?`Presidents who want a second term usually start in the spring of the year before. You are entered for ${C.yr} unless you say no.`:`${C.yr} is an election year and ${same?"your seat is on the ballot":`you are running for ${kn(f.k)}`}.`} ${same?`A loss ends your time as ${OFF()} when the new term begins.`:calNext(own1,null,C.yr)===C.yr?`Your own term as ${OFF()} ends when the new one begins, so a loss leaves you out of office.`:`If you lose, you stay ${OFF()} until your term ends.`}`;
 const bs=bh?String(it.body||"").split("\n"):[],say=bh?[st&&st.txt?st.txt+".":"",seasonHelp(C)||"A few weeks of work can settle it either way.",/still go back to your own seat/.test(it.body)?"You can still go back to your own seat while its filing is open.":"",bs.find(x=>/^Since last quarter/.test(x))||""].filter(Boolean).join(" "):"";
 const F=[bh&&p?["Undecided",`${p.und}% (margin ±${p.moe} points)`]:[p&&!p.opp&&!f.opp?(C.ph==="prim"?"Your primary":"Latest poll, no opponent"):"Latest poll",p&&!p.opp&&!f.opp?C.ph==="prim"?"Nobody runs against you":`${p.you}% for you, ${Math.max(0,100-p.you)}% undecided`:p?`You ${p.you}%, ${f.opp?esc(f.opp.nm.split(" ").pop()):"opponent"} ${p.opp}%`:st&&st.lab?`None yet. ${st.lab==="trail"?"You start behind":st.lab==="close"?"It looks close":"You start ahead"}`:"None published yet"],["Know your name",Math.round(pwNid())+"% of voters"],["Campaign fund",mny(G.cash)],["Election",left<=0?"This quarter":`${qlab(G.n.q+left)}<span class="it-in">, in ${left} quarter${left===1?"":"s"}</span>`]];
 return`<p>${esc(bh?say:lead)}${!bh&&C.ph==="prim"?" A primary comes first.":""}</p><dl class="it-facts">${F.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`}catch(e){return""}}
function seasonTick(){try{const C=G.camp,me=G.me;if(!C||C.dead||!me||G.off<0||G.run==="none"||!inRace(C))return;
 const elYear=C.yr===Y0(),f=seasonFacts(C),yr=C.yr,k=f.k,st=seasonStand(f),when=!elYear?`The election is in ${C.yr}.`:f.left>=1?`The general election is in Q4, ${f.left} quarter${f.left==1?"":"s"} after this one.`:"The general election is this quarter: it is the last chance to act.",own=ownSeatOpen(C),
  own1=({0:"seat",1:"gov",2:"pres",3:"ss",4:"ush",5:"uss"})[G.off],same=k===own1,sl=slotMax(),slots=`You get ${sl} schedule slot${sl==1?"":"s"} a quarter, and the campaign fund holds ${mny(G.cash)}.`,
  hp=st&&st.lab==="trail"?seasonHelp(C):"",line=st&&st.lab!=="ahead"?`${st.lab==="trail"?"You are behind":"Too close to call"}. ${st.txt?st.txt+". ":""}${hp}`.trim():"";
 // A President is asked in the spring of the year before: Clinton, Bush, Obama and Trump (first term) all began between April and June of that year (docs/research/presidential-reelection.md).
 const again=k==="pres"&&G.off===2,early=again&&!elYear&&yr===Y0()+1&&G.n.q%4>=1;
 if((elYear||early)&&!C.sn){C.sn=1;if(st)C.bw={g:st.g,l:st.lab,q:G.n.q};
  post("camp",{key:"season"+C.id,sub:"season",race:C.id,pri:16,dl:2,t:k==="pres"&&G.off===2?`${yr}: will you seek a second term?`:`Campaign season: ${yr} ${k==="pres"?"presidential election":KN[k]?kr(k)+" ":""}election`,
   body:`${again?`${early?`The next election is in ${yr}, and Presidents who want a second term usually start in the spring of the year before.`:`${yr} is an election year.`} Your party expects you to run again, and you are entered unless you say no.`:`${yr} is an election year and ${same?"your seat is on the ballot":`you are running for ${kn(k)}`}.`} ${C.ph==="prim"?"A primary comes first. ":""}${when}\n${seasonPoll(f)}${line?"\n"+line:""}\n${same?`At stake: another term. A loss ends your time as ${OFF()} when the new term begins.`:`This race is for another office. ${calNext(own1,null,yr)===yr?`Your own term as ${OFF()} ends when the new one begins, so a loss leaves you out of office.`:`If you lose, you stay ${OFF()} until your term ends.`}`} ${slots}${G.cash<=0?` The fund is empty${(()=>{try{const x=shareOf(C,{poll:1}).sh,m=G.me.p==="D"?x:100-x;return m-(100-m)>12}catch(e){return false}})()?", but you are well ahead, so money can wait.":", so raising money comes first."}`:""}`,
   why:"Campaign work happens in the quarters before the election and most of it fades each quarter. Headquarters shows the poll, the race and every campaign action.",
   opts:k==="pres"&&G.off===2?[{id:"hq",l:"Run again: open campaign headquarters"},{id:"norun",l:"Do not run again"},{id:"later",l:"Decide later"}]:[{id:"hq",l:"Open campaign headquarters"},{id:"later",l:"Not now"}]});return}
 if((yr-2027)*4+3-G.n.q>(st&&st.lab==="trail"?6:4))return; /* two years out there is nothing to act on yet: the card waits until the race is near */
 if(!st||st.lab==="ahead"){if(st)C.bw={g:st.g,l:st.lab,q:G.n.q};return}
 const was=C.bw||null,open=G.inbox.find(i=>i.st==="open"&&i.key==="behind"+C.id),opp=f.on,
  nums=f.p&&!(f.p.opp<10&&f.p.und>25)?`: ${f.p.you}% to ${f.p.opp}%`:"",ey=elYear?"":`${yr}: `,head=st.lab==="trail"?`${ey}${ey?"you":"You"} trail ${opp}${nums}`:`${ey}${ey?"too":"Too"} close to call against ${opp}${nums}`,
  chg=was&&was.l!==st.lab?`Since last quarter: ${was.l==="ahead"?"you were ahead":was.l==="close"?"it was too close to call":"you were behind"}, and now ${st.lab==="trail"?"you are behind":"it is close"}.`:was&&Math.abs(st.g-was.g)>=1?`Since last quarter: your standing is ${st.g>was.g?"up":"down"} ${Math.abs(st.g-was.g).toFixed(1)} points.`:"",
  hp2=st.lab==="trail"?seasonHelp(C):"",body=`${seasonPoll(f)}\n${st.txt?st.txt+".":""}${hp2?(st.txt?" ":"")+hp2:""}\n${when} ${slots} ${st.lab==="trail"?"":"Nothing is wrong yet; a few weeks of work can settle it either way."}${own&&st.lab==="trail"?" You can still go back to your own seat while its filing is open.":""}${chg?"\n"+chg:""}`;
 if(open){open.t=head;open.body=body;open.due=G.n.q+2;open.pri=st.lab==="trail"?16:3;open.opts=[{id:"hq",l:"Open campaign headquarters"},...(own&&st.lab==="trail"?[{id:"own",l:"Go back to my own seat"}]:[]),{id:"later",l:"Not now"}];C.bw={g:st.g,l:st.lab,q:G.n.q};return}
 // A card that was dealt with returns only when the race has changed in a way that matters.
 if(was&&was.l===st.lab&&Math.abs(st.g-was.g)<3&&C.bq!=null&&G.n.q-C.bq<4)return;
 C.bw={g:st.g,l:st.lab,q:G.n.q};C.bq=G.n.q;
 post("camp",{key:"behind"+C.id,sub:"behind",race:C.id,pri:st.lab==="trail"?16:3,dl:st.lab==="trail"?2:3,t:head,body,
  why:"Most campaign work fades each quarter, so what you do close to the election counts most. This card comes back if the race moves.",
  opts:[{id:"hq",l:"Open campaign headquarters"},...(own&&st.lab==="trail"?[{id:"own",l:"Go back to my own seat"}]:[]),{id:"later",l:"Not now"}]})
}catch(e){}}
// After a lost primary the player still holds the seat until the winner of the November election takes it. This says so, and says which of their bills would outlive them (leaveRisk: a co-sponsor still serving carries a bill on; without one it dies with the term). Pure: it reads state and changes nothing.
function lastMonths(){try{const C=G.camp;if(!C||C.out!=="primary"||!G.me||![0,3,4,5].includes(G.off))return null;
 const e=calendar().find(x=>x.k=="elect"),R=leaveRisk(),n=R.n,safe=R.safe,lost=R.lost,own=lost.slice(0,2).map(t=>"“"+t+"”").join(" and ");
 const bills=!n?"None of your bills is moving, so nothing is left unfinished.":`${n==1?"Your one live bill":"Your "+n+" live bills"}: ${safe?`${safe} ${safe==1?"has a co-sponsor who can carry it on":"have co-sponsors who can carry them on"}`:"none has a co-sponsor who can carry it on"}${lost.length?`; ${lost.length==1?own+" dies":own+(lost.length>2?" and "+(lost.length-2)+" more die":" die")} with your term unless ${lost.length==1?"it":"they"} pass${lost.length==1?"es":""} first`:""}. A bill that has not become law when its session ends is dead and must be filed again, whoever carries it.`;
 return`You lost the ${PN(G.me.p)} primary, so you are not on the November ballot. You remain ${OFF()} until the winner takes the seat after the ${e?e.lab:"November"} election. ${bills}`}catch(err){return null}}
// ---- the rising star: people the player helped early come back when the player runs again.
// Helped early = a protégé the player took on (G.me.al.pr) or someone the player endorsed who won. Someone who owes the player (relationship 6 or higher) endorses the run;
// someone ambitious (m.amb at least .7) whose tie is weaker files against the player in the primary for a higher office. Reads stored fields only: no random draw, no new people.
function risingStars(){const ids=new Set(((G.me&&G.me.al&&G.me.al.pr)||[]).slice());for(const d of G.dl||[])if(d.k==="endorse"&&d.by==="me"&&d.st==="won")ids.add(d.mid);
 return[...ids].map(id=>who(id)).filter(m=>m&&!m.P&&!(m.out&&m.out.how==="died"))}
const rsWho=m=>{const j=jobSay(m);return/^(?:retired|former)/.test(m.job||"")||/^former/.test(j)||!j?"":`, ${aAn(j)} ${j},`};
// What each kind of protégé says when they come back, and what their word is worth in the race (character.js chType). The recall line is what the player actually did.
const RSQ={
 keeper:{ally:["You kept your word to me. I keep mine.","I keep accounts, and you are paid up on mine."],cold:["You gave your word and did not keep it.","I do not stand with people who break their word."],neutral:["I will not work against you. I will not work for you either.","You were fair to me. I will be fair to you."]},
 dealer:{ally:["We are square, and I would like to stay that way.","You made a deal and kept it. Business should always go this way."],cold:["I do not do business with people who do not pay.","The account is closed."],neutral:["I will be neutral. If you want more than neutral, you know what I need.","Ask me again with something to offer."]},
 fighter:{ally:["You let me speak my mind. Now I will speak for you.","You never tried to silence me. I am not going to be quiet for you either."],cold:["You tried to quiet me. I will not stand beside someone who did.","Run your race. I will say what I think of it."],neutral:["I will say what I think of the race when it is over.","You do not need me and I do not need you. Good luck."]},
 loyalist:{ally:["You never had to ask.","Whatever you need, whenever you need it."],cold:["I will never campaign against you. I just cannot stand beside you this time.","You know where I stand, and why I am standing there."],neutral:["I am with you. You know that. I will just not be in the photographs.","You have my vote. It is the one thing I never had to think about."]},
 climber:{ally:["I need friends in the seat you are running for. It is good for both of us.","You gave me my start. I will give you my endorsement, and then I will keep climbing."],cold:["You could not help my rise. I am not going to help yours.","I am done waiting."],neutral:["I am keeping my options open.","I will watch this one."]},
 crusader:{ally:["You took {prop} seriously. I am here to say so.","You listened on {prop} when nobody else would."],cold:["You let {prop} down.","I do not back people who put {prop} second."],neutral:["I will watch what you do about {prop}.","Win this and then show me on {prop}."]},
 homebody:{ally:["The district remembers who helped. So do I.","You were kind to me when I was new. I do not forget that."],cold:["I am staying out of this.","I would rather not say."],neutral:["I am staying home and out of it, but I wish you well.","I will not be there, but I am glad you are running."]}};
const RSV={keeper:.4,dealer:.3,fighter:.45,loyalist:.5,climber:.3,crusader:.35,homebody:.25},RSC={loyalist:.1,homebody:.1};
function rsLine(m,kind,tone,C){const k=RSQ[kind]?kind:"keeper",L=RSQ[k][tone];return L[Math.floor(hn(m.id,C.yr)*L.length)%L.length].replace(/\{prop\}/g,typeof PROP=="function"?PROP(m):"their cause")}
function risingStarEnter(C){try{const me=G.me;if(!C||C.rs||!me||me.aff==="I")return null;const L=risingStars();if(!L.length)return null;me.rs=me.rs||{};
 const done=m=>!!(me.rs[m.id]&&me.rs[m.id].out),kd=m=>typeof chType==="function"?chType(m):((m.amb||0)>=.7?"climber":"keeper"),rec=m=>(me.rs[m.id]=me.rs[m.id]||{}),
  // what the mentoring left: the story's recorded outcome, or (for people the player helped without a story) the tie today
  lean=m=>{const r=me.rs[m.id];if(r&&r.lean)return r.lean;const t=relOf(m);return t>=9?"ally":t<=-4?"rival":"weak"},
  k=C.k,age=k==="pres"?35:30,
  canRun=m=>C.ph==="prim"&&k!=="seat"&&typeof ageOf==="function"&&ageOf(m)>=age&&!C.hop[me.p].includes(m)&&m.p===me.p&&kd(m)!=="loyalist"&&kd(m)!=="keeper",
  // the thing the player did that they remember: the protégé story's record first, otherwise the strongest memory the personalities build keeps
  recall=(m,good)=>{const r=rec(m),ph=(r.ph||[]).filter(x=>good?/stood with|advised|let me disagree/.test(x):/wait|pressed|not there|said nothing/.test(x));if(ph.length)return ph[0];const cz=typeof dlCause==="function"?dlCause(m,good?1:0):null;return cz&&cz.t?cz.t:""},
  quote=(m,tone,good)=>{const w=recall(m,good),l=rsLine(m,kd(m),tone,C);return w?`“${capFirst(w)}. ${l}”`:`“${l}”`},
  open=L.filter(m=>!done(m));
 // 1. an ambitious protégé files for the same higher office: with a weak or cold tie always, after a warm ending only sometimes (a climber you helped can still turn on you)
 const riv=open.find(m=>kd(m)==="climber"&&canRun(m)&&(lean(m)==="rival"||lean(m)==="weak"||(lean(m)==="neutral"&&hn(m.id,C.yr)<.5)||(lean(m)==="ally"&&hn(m.id,C.yr)<.4)));
 if(riv){const warm=lean(riv)==="ally";regCand(C,riv);C.hop[me.p].push(riv);riv.cash=Math.max(riv.cash||0,30);cs(C,riv);C.rs=1;Object.assign(rec(riv),{q:G.n.q,yr:C.yr,out:"rival"});
  const w=recall(riv,warm),q=warm?`“${w?capFirst(w)+". ":""}I owe you a great deal, and I am running anyway.”`:`“${w?capFirst(w)+". ":""}${["It is my turn now.","I learned how this works from you.","I am not waiting any longer."][Math.floor(hn(riv.id,C.yr)*3)%3]}”`;
  C.log.unshift({q:G.n.q,t:`${riv.nm}, whom you helped early in their career, files for the same office`});alog("campaign",`${riv.nm} runs against ${me.nm}, who had helped them early`,{w:2,ids:[riv.id]});
  post("sto",{key:"rs"+riv.id+C.yr,tab:"Elections",t:`${riv.nm}, whom you mentored, files against you`,body:`${riv.nm}${rsWho(riv)} is in the same primary. ${q}`,why:warm?"Gratitude and ambition are not the same thing. A climber can mean both.":"Someone you helped early knows how you work. They are ambitious and the tie is not close enough to hold them back.",dl:3,opts:[{id:"go",l:"See the race"},{id:"ok",l:"Noted"}],pri:3});return riv}
 // 2. someone who owes the player endorses; how much it is worth depends on who they are
 const inRc=m=>["D","R"].some(p=>(C.hop[p]||[]).includes(m)||C.nom&&C.nom[p]===m),ally=open.find(m=>lean(m)==="ally"&&!inRc(m)); // someone running in this race does not endorse the player in it
 if(ally){const s=cs(C,me),kind=kd(ally);s.end=Math.min(3,s.end+(RSV[kind]||.4));remember(ally,"help",2,"backed you when you ran again",0);C.rs=1;Object.assign(rec(ally),{q:G.n.q,yr:C.yr,out:"ally"});
  C.log.unshift({q:G.n.q,t:`${ally.nm}, whom you helped early in their career, endorsed you`});alog("campaign",`${ally.nm} endorses ${me.nm}, who helped them early`,{w:1,ids:[ally.id]});
  post("sto",{key:"rs"+ally.id+C.yr,tab:"Elections",t:`${ally.nm} backs your campaign`,body:`${ally.nm}${rsWho(ally)||","} whom you took on early, has endorsed you. ${quote(ally,"ally",true)}`,why:"People you helped early remember what you did when they come to repay it. Their endorsement feeds your campaign.",dl:3,opts:[{id:"go",l:"See the race"},{id:"ok",l:"Noted"}],pri:2});return ally}
 // 3. someone the player let down does not come back as an ally: they decline to endorse, and say why
 const cold=open.find(m=>lean(m)==="rival"||relOf(m)<=-4);
 if(cold){const s=cs(C,me),kind=kd(cold);s.end=Math.max(-3,s.end-(RSC[kind]||.3));C.rs=1;Object.assign(rec(cold),{q:G.n.q,yr:C.yr,out:"cold"});
  C.log.unshift({q:G.n.q,t:`${cold.nm}, whom you helped early in their career, will not back you`});alog("campaign",`${cold.nm} declines to back ${me.nm}, who had mentored them`,{w:1,ids:[cold.id]});
  post("sto",{key:"rs"+cold.id+C.yr,tab:"Elections",t:`${cold.nm}, whom you mentored, will not back you`,body:`${cold.nm}${rsWho(cold)} has told reporters they will stay out of your race. ${quote(cold,"cold",false)}`,why:"How you treated someone early decides whether they stand with you later. This costs you an endorsement, not a vote.",dl:3,opts:[{id:"go",l:"See the race"},{id:"ok",l:"Noted"}],pri:2});return cold}
 // 4. everyone else the player took on is still heard from: they stay out, and say what the help meant to them
 const mid=open.find(m=>lean(m)==="neutral"); // only once the mentoring has ended: a protégé still being mentored has no ending yet
 if(mid){C.rs=1;Object.assign(rec(mid),{q:G.n.q,yr:C.yr,out:"neutral"});
  C.log.unshift({q:G.n.q,t:`${mid.nm}, whom you helped early in their career, stays out of your race`});alog("campaign",`${mid.nm} stays out of ${me.nm}’s race, though ${me.nm} had helped them early`,{w:1,ids:[mid.id]});
  post("sto",{key:"rs"+mid.id+C.yr,tab:"Elections",t:`${mid.nm} stays on the sidelines`,body:`${mid.nm}${rsWho(mid)} has not forgotten that you took them on, and will not work against you. ${quote(mid,"neutral",true)}`,why:"Not everyone you help becomes an ally. Some stay friendly and keep out of it; their silence is neither a vote for you nor against you.",dl:3,opts:[{id:"go",l:"See the race"},{id:"ok",l:"Noted"}],pri:1});return mid}
 return null}catch(e){return null}}
// What becomes of them. An ally who helped the player win comes back, six quarters later, to ask for something; a rival is followed through the election they entered.
function rsTick(){try{const me=G.me,rs=me&&me.rs;if(!rs||G.off<0)return;
 for(const id of Object.keys(rs)){const r=rs[id],m=who(+id);if(!m||!r.out||r.fin||r.q==null||(m.out&&m.out.how==="died"))continue;
  if(r.out==="ally"&&G.n.q>=r.q+6){r.fin=1;{const A=rsAsk(m);post("ask",{key:"rsf"+id,mid:m.id,sub:"rsfav",t:A.t,body:A.body,why:A.why,dl:3,opts:[{id:"yes",l:A.yes},{id:"no",l:A.no}],pri:2})}}
  else if(r.out==="rival"&&G.n.q>=(r.yr-2027)*4+4){r.fin=1;const ch=typeof chOf==="function"?chOf(m):null;
   if(ch){remember(m,"slight",-2,"you stood in the way of their rise",0);post("sto",{key:"rsr"+id,tab:"People",t:`${m.nm} took the seat`,body:`${m.nm}, whom you mentored, won the race they entered and now sits in the ${CHN[ch]||"legislature"}. They remember who taught them, and who stood in their way.`,why:"A rival who wins keeps the seat and keeps the memory. How they treat you in the chamber follows from it.",dl:3,opts:[{id:"go",l:"Open their profile"},{id:"ok",l:"Noted"}],pri:2,mid:m.id})}
   else{remember(m,"slight",-4,"you were in the same race and it ended their run",0);post("sto",{key:"rsr"+id,t:`${m.nm} lost the race they entered`,body:`${m.nm}, whom you mentored, lost the race they entered against your field. They remember that you were in it.`,why:"A rival who loses does not forget who they ran against.",dl:3,opts:[{id:"ok",l:"Noted"}],pri:1})}}}}catch(e){}}
// What an ally asks for when they come to collect, by kind: how they ask and what they need.
function rsAsk(m){const kd=typeof chType==="function"?chType(m):"keeper",n=m.nm,pr=typeof PROP=="function"?PROP(m):"their cause",tail=" They endorsed you when it counted.",
  T={keeper:{t:`${n} asks you to keep a promise`,body:`“I have not asked for anything until now. Put your name beside mine on my next bill, as you said you would stand with me.”${tail}`,yes:"Cosponsor with them (1 slot)",no:"Say not now"},
   dealer:{t:`${n} is counting votes`,body:`“I have a bill coming up and I am short. You owe me one, and I would like it on the floor.”${tail}`,yes:"Promise your vote (1 slot)",no:"Say you cannot"},
   fighter:{t:`${n} wants you beside them`,body:`“I am taking on the committee chair and I want you standing next to me when I do. In public.”${tail}`,yes:"Stand with them (1 slot)",no:"Stay out of it"},
   loyalist:{t:`${n} wants nothing from you`,body:`${n} has asked for nothing, and asked for nothing again today. They only wanted you to know that their door is open and that they are well.${tail}`,yes:"Thank them in person (1 slot)",no:"Send a note"},
   climber:{t:`${n} wants your word for a committee seat`,body:`“There is a committee seat I want, and a word from you would settle it. It would make us both look good.”${tail}`,yes:"Recommend them (1 slot)",no:"Say not yet"},
   crusader:{t:`${n} asks you to take up ${pr}`,body:`“You said you cared about ${pr}. Put your name on my bill about it.”${tail}`,yes:`Cosponsor the ${pr} bill (1 slot)`,no:"Say not now"},
   homebody:{t:`${n} asks for help at home`,body:`“A family in my district is stuck with an agency and nobody will call them back. A letter from you would move it.”${tail}`,yes:"Write the letter (1 slot)",no:"Say you cannot"}}[kd]||null,
  D=T||{t:`${n} asks for a favor`,body:`${n} endorsed you when it counted and has asked for nothing until now. “Put your name beside mine on my next bill.”`,yes:"Cosponsor with them (1 slot)",no:"Say not now"};
 D.why="A favor owed is a favor kept in mind: helping them settles the debt, and refusing is remembered. It takes a schedule slot.";return D}
function rsFavor(it,oid,m,done){if(!m||m.P||m.out?.how==="died")return done("They are no longer available.");
 if(oid==="yes"){if(G.cap<1){msg="Your schedule is full this quarter.";return render()}G.cap--;remember(m,"help",5,"you stood with them when they asked",0);const kd=typeof chType==="function"?chType(m):"keeper";return done({keeper:`You cosponsored with ${m.nm}. The debt is settled, and they know it.`,dealer:`You told ${m.nm} they have your vote. They wrote it down.`,fighter:`You stood beside ${m.nm} in front of the cameras. They did not stop smiling.`,loyalist:`You went to see ${m.nm}. They did not say much, and they did not need to.`,climber:`You put in a word for ${m.nm}. They will remember who spoke first.`,crusader:`You put your name on ${m.nm}’s bill. They counted it as a debt paid in full.`,homebody:`You wrote the letter and the agency called back within the week. ${m.nm} told the whole district.`}[kd]||`You helped ${m.nm}. The debt is settled.`)}
 remember(m,"slight",-3,"you turned them down after they backed your campaign",0);done(`You told ${m.nm} not now. They backed you, and they will remember that.`)}
// Whether the player, who holds a seat, can still step back from a campaign for another office to their own seat: filing for it must still be open.
function ownSeatOpen(C){try{return!!(C&&C.k!=="seat"&&[0,3,4,5].includes(G.off)&&typeof filingOpen==="function"&&filingOpen()&&(avail("seat",C.yr)||{}).ok)}catch(e){return false}}
function seasonAct(it,oid){const done=t=>{it.st="done";it.res=t;it.end=G.n.q};if(oid==="own"){const why=setRun("seat");done(why?why:"You went back to your own seat.");return}
 if(oid=="norun"){done("You opened the decision not to run again.");tab="Elections";PRO=null;return cdAsk("none")} // the ordinary two-step decision: what it means first, then confirm
 if(oid=="hq"){done("You opened campaign headquarters.");tab="Elections";PRO=null;return render()}
 if(oid=="later"){done("You left the campaign for now. Campaign work only counts in the quarter you do it.");return render()}}
function campAct(it,oid){if(it.st!=="open")return;if(it.sub==="season"||it.sub==="behind")return seasonAct(it,oid);const C=G.camp,me=G.me,done=t=>{it.st="done";it.res=t;it.end=G.n.q};
 if(campaignMessageClosed(it,C)){
  done("This campaign message is no longer applicable. No campaign resources or standing changed.");return render()}
 const options={atk:["ad","town","ign"],eg:["yes","no"],gaf:["ad","high"],ind:["yes","no"],iss:["stay","pivot"]};
 if(options[it.sub]&&!options[it.sub].includes(oid))return;
 const action=["atk","eg","gaf"].includes(it.sub);
 const ad=action&&oid==="ad"&&it.sub!=="eg"?campaignAdCost(it,C):0;
 if(ad>G.cash&&ad>0){msg="This ad costs "+hqMoney(ad)+". Choose another response or raise funds before the deadline.";return render()}
 if(it.sub==="atk"&&oid==="town"&&G.cap<1){msg="A town hall needs one open schedule slot. Choose another response before the deadline.";return render()}
 const s=action?cs(C,me):null;
 if(it.sub=="ind"){if(oid=="yes"){
  const u=UNT(contestOffice(C),C.st)*2;if(!(G.cash>=u)){msg=`The petition costs ${mny(Math.round(u))} in campaign funds. You cannot afford it yet.`;return render()}
  const prev=C.ind&&C.ind!==me?C.ind:null;if(prev){chron(prev,`Stepped aside as an independent candidate for ${kn(contestOffice(C))} when ${me.nm} petitioned onto the ballot`);if(!prev.P){const x=pool()[prev.id];if(x&&x.out&&x.out.how=="candidate")x.out={q:G.n.q,how:"retired"}}C.log.unshift({q:G.n.q,t:`${prev.nm} (${C.indN||"independent"}) steps aside as the independent candidate`})}
  C.ind=me;C.indN="Independent";C.out=null;G.cash-=u;CHALL.flatMap(members).forEach(m=>{if(!m.P&&m.p==me.p)remember(m,"sw",-4*(.5+m.loy),"you ran against their party’s nominee",0)});C.log.unshift({q:G.n.q,t:"you petition onto the ballot as an independent"});news(`${me.nm} will run as an independent`,`After losing the primary, ${me.nm} qualified for the November ballot. Party officials are furious.`,undefined,me);done("You petitioned onto the ballot.")}else done("You conceded.")}
 else if(it.sub=="atk"&&C){
  if(oid=="ad"){G.cash-=ad;buyAds(C,me,ad*adEffK(C,"nat"),"nat");s.sp-=ad*(adEffK(C,"nat")-1);s.fav=cl(s.fav+3,-60,60);done("You answered with an ad.")}
  else if(oid=="town"){G.cap--;s.fav=cl(s.fav+3.5,-60,60);C.abs=Math.max(0,C.abs-1);done("A town hall softened the attack.")}
  else{s.fav=cl(s.fav-4,-60,60);done("You ignored it; it stuck.")}}
 else if(it.sub=="iss"&&C){if(oid=="pivot"){setMessage(it.k);done("You pivoted to "+ISSN[it.k]+".");return}done("You stayed on "+ISSN[C.msg]+"; voters saw a campaign that knows what it stands for.")}
 else if(it.sub=="eg"&&C){if(oid=="yes"){s.end=Math.min(3,s.end+.55);C.eg=(C.eg||[]).concat(it.g);G.grp[it.g].rel=cl(G.grp[it.g].rel+3,-100,100);done(`The ${GNAME(it.g)} endorsed you.`)}else done("You declined.")}
 else if(it.sub=="gaf"&&C){const opp=campaignMessageOpponent(it,C);if(oid=="ad"&&opp){G.cash-=ad;buyAds(C,me,ad*adEffK(C,"nat"),"nat");s.sp-=ad*(adEffK(C,"nat")-1);const r=hit(C,me,opp,.9*(1+.25*HQ().com));done(r.back?"The attack looked petty and cost you favorability.":"The ad landed.")}else{s.fav=cl(s.fav+1,-60,60);done("You stayed above it; voters noticed.")}}
   else if(it.sub=="left"){fundsAct(it,oid);done(it.res||"Noted.")}
   else if(it.sub=="info")done(/^deb/.test(it.key||"")?"Noted. The exchange is part of the campaign story now; its effect shows in the next poll.":"Noted.");
  else done("Noted.");render()}
// ---- player activities (every one costs money, schedule slots, or both)
const inC=()=>{const C=G.camp;if(!C||G.run=="none"){msg="Declare a campaign first.";render();return null}if(!inRace(C)){msg="You are no longer in the race.";render();return null}return C};
// A presidential primary is bought state by state, not as a national saturation buy: while the nomination is open, the player's national-scale prices fall to the scale real primary campaigns spend (docs/research/presidential-primary-money.md) and each dollar moves PRIME times what the old national dollar did; opponents are unchanged.
const PRIMK=.042,PRIME=.8,PRIMFUND=.3; // PRIMFUND: a call raises about a fifth of a general-election call while the nomination is open (docs/research/presidential-primary-money.md)
const primPm=(C,scope)=>!!C&&C.k==="pres"&&C.ph==="prim"&&(!scope||scope==="nat");
const adEffK=(C,scope)=>primPm(C,scope)?PRIME/PRIMK:1;
// Paid and volunteer organizers last longer while a presidential nomination is open: the people signed up a year out are still there on primary day (docs/research/presidential-primary-money.md).
const PRIMKEEP=.95,gndKeep=C=>primPm(C,"nat")?PRIMKEEP:.65;
const fieldNote=C=>primPm(C,"nat")?"Organizers stay on until the primary: only 5% fades each quarter, so money spent early keeps working.":"Ground points gained immediately; 35% of organization fades each quarter, so late money counts most.";
const fldEffK=C=>adEffK(C,"nat")*(primPm(C,"nat")?.075:1); // a dollar of organizers builds less at once than a dollar of ads, but it lasts: organizers win three or more quarters out, ads in the last one (candidate-qa/primary-ads-or-organizers.cjs)
const adAmt=(C,t,scope)=>{const v=(primPm(C,scope)?PRIMK:1)*TIERS[t]*(C.k=="pres"?(scope&&scope!="nat"?UNT("pres",scope):totPop()*2.5*.3):UNT(contestOffice(C),C.st));return t===3?Math.round(v*100)/100:Math.round(v)};
const campSlot=(C,home)=>{if(G.cap<1){msg="Your schedule is full this quarter.";render();return false}G.cap--;if(pch()&&G.off>=0){C.abs++;}if(!home&&awayRace(C))C.aw={q:G.n.q,n:awaySlots(C)+1};return true};
// A governor who runs for president governs less, and voters at home notice: past half a normal quarter's schedule on the road, each further slot costs a point of job approval.
// Donor calls, debate practice and asking for an endorsement can be done from the capital (docs/research/presidential-campaign-choices.md).
const AWAYFREE=2,awayRace=C=>!!C&&C.k==="pres"&&G.off===1,awaySlots=C=>C&&C.aw&&C.aw.q===G.n.q?C.aw.n:0,awayCost=n=>Math.max(0,n-AWAYFREE);
function awayTick(C){if(!awayRace(C)||!C.aw||C.aw.q!==G.n.q-1)return;const n=awayCost(C.aw.n);if(n>0){pub("away",-n,"You spent most of the quarter on the road, not governing");C.log.unshift({q:G.n.q,t:`voters at home notice how often you are away (−${n} approval)`})}}
function affordsAd(cost){return G.cash>=cost || (G.cash>=0 && cost-G.cash<=2*Number.EPSILON*cost)}
function campaignAdQuote(C,kind,t,scope,target){
 if(!["rec","att"].includes(kind)||!Number.isInteger(t)||t<0||t>=TIERS.length||
   (scope&&scope!=="nat"&&(C.k!=="pres"||!Object.hasOwn(G.S,scope))))return {reason:"Invalid ad buy."};
 const cost=adAmt(C,t,scope);
 const reason=!Number.isFinite(cost)||cost<=0?"Invalid ad buy.":
  kind==="att"&&!target?"There is no opponent to contrast yet. No money spent.":
  t===3&&cs(C,G.me).sf===G.n.q?"You already ran a small flight this quarter; the same local audience has heard it.":
  !affordsAd(cost)?`That buy costs ${mny(cost)}; you have ${mny(G.cash)}. Fundraise first.`:"";
 return {cost,reason};
}
// The effect of one ad buy on a campaign. adBuy applies it to the real race; adOutlook applies it to a copy.
function adEffect(C,kind,a,scope,target){const me=G.me,s=cs(C,me),u=buyAds(C,me,a,scope),th=theme(),mu=1+.25*HQ().com;let r=null;
 if(kind=="rec")s.fav=cl(s.fav+4*u*th.cred*mu*(C.k=="pres"&&scope&&scope!="nat"?.3:1),-60,60);else r=hit(C,me,target,u*mu,scope);
 return{u,th,r}}
function adBuy(kind,t,scope){const C=inC();if(!C)return;
 const me=G.me,target=kind==="rec"?null:mainOpp(C),offer=campaignAdQuote(C,kind,t,scope,target);
 if(offer.reason){msg=offer.reason;return render()}
 const a=offer.cost;
 G.cash=Math.max(0,G.cash-a);const s0=cs(C,me),nid0=s0.nid,eff=(t===3?a*SMALLEFF:a)*adEffK(C,scope),e=adEffect(C,kind,eff,scope,target),th=e.th;if(t===3||adEffK(C,scope)!==1){s0.sp-=eff-a;if(t===3)s0.sf=G.n.q}const dn=s0.nid-nid0,nidTxt=dn>=.05?` Name recognition +${f1(dn)} points.`:"";
 if(kind=="rec")msg=`Ad buy (${mny(a)}) built around ${th.t}${th.kind=="delivered"?", which voters can check":th.kind=="tried"?", though you have little to show for it yet":"; with no record behind it, it barely registers"}.`;
 else{const o=target,r=e.r;msg=r.back?`The contrast ad (${mny(a)}) backfired: voters saw no real weakness in ${o.nm}.`:`Contrast ad (${mny(a)}) on ${o.nm}'s weakness: ${r.w[1]||"their record"}.`}
 msg+=nidTxt;render();}
// Election day is the last tick of the election year: ads lose half their exposure and organization 35% on every tick before it.
const contestedPrimary=C=>C.ph==="prim"&&((C.hop||{})[G.me.p]||[]).includes(G.me)&&C.hop[G.me.p].length>1;
const quartersToElection=C=>Math.max(0,((C.yr-2027)*4+(contestedPrimary(C)?1:3))-G.n.q);
// Read-only forecast of a purchase: the change in the player's vote share now (in a contested primary, the share of the primary vote), and what is left of it on the day voters decide.
// The race model counts the Democratic share, so a Republican's is the rest; with an independent on the ballot each has a share of three. A presidential buy in one state is measured in that state, a national one in the home state.
// It works on a copy of the race, creates nobody, draws no random numbers and never touches G.
// `left` overrides how many quarters are left, to ask what the same buy would be worth later.
function campaignOutlook(C,buy,scope,left=quartersToElection(C),cost=0,repeat=false){
 try{const me=G.me,opp=mainOpp(C),ids=[me.id,opp&&opp.id].filter(x=>x!=null);
  if(ids.some(id=>!C.cs[id]))return null;
  if(contestedPrimary(C)&&C.hop[me.p].some(c=>!C.cs[c.id]))return null;
  const mk=()=>{const X={...C,cs:Object.fromEntries(Object.entries(C.cs).map(([k,s])=>[k,{...s}])),sa:C.sa?structuredClone(C.sa):C.sa};for(const id of ids)X.cs[id]=structuredClone(C.cs[id]);return X};
  const at=scope&&scope!=="nat"?scope:G.home,o=C.k=="pres"?{st:at,dl:G.S[at].lean,poll:1}:{poll:1},A=mk(),B=mk(),prim=contestedPrimary(C),sh=prim?(X=>primShares(X,X.hop[me.p],me.p)[me.id]):(X=>{const x=shareOf(X,o);return C.ind?100*x.V[C.ind===me?"I":me.p]:me.p==="D"?x.sh:100-x.sh});
  const b0=sh(A);if(cost>0)B.forecastCash=Math.max(0,G.cash-cost);buy(B);const now=sh(B)-b0;
  const gk=gndKeep(C);for(let i=0;i<left;i++){for(const X of[A,B]){decayStock(X);for(const id of ids){const c=X.cs[id];c.ad*=.5;c.gnd*=gk;c.fav*=.85;if(c.met)c.met*=.5}}if(repeat)buy(B)}
  return{now,fin:sh(B)-sh(A),prim}}catch(e){return null}}
function adOutlook(C,kind,t,scope,target,left){const q=campaignAdQuote(C,kind,t,scope,target);if(q.reason&&!/fundraise first/i.test(q.reason))return null;
 return campaignOutlook(C,X=>adEffect(X,kind,(t===3?q.cost*SMALLEFF:q.cost)*adEffK(C,scope),scope,target),scope,left,q.cost)}
function fieldOutlook(C,t,left){const p=fieldOffer(C,cs(C,G.me),t);if(!(p.cost>0))return null;return campaignOutlook(C,X=>buyField(X,G.me,p.cost*fldEffK(C),HQ().fld?.4:0),null,left,p.cost)}
// What money can do for the player's race: the ad and organizer buys still worth at least two tenths of a point on the day voters decide, best first; `ok` marks the ones the account can pay for.
// A state buy for president counts by the state's electoral votes and by how close it is. With `left`, the same buys as if only that many quarters remained. `gp0` is the state-by-state projection the page has already worked out. Pure, like the forecasts it reads.
const BUYMIN=.2;
function bestBuys(C,left,gp0){const L=[],add=(kind,t,q,o,st,w=1)=>{if(o&&Math.round(o.fin*10)/10>=BUYMIN)L.push({kind,t,cost:q.cost,now:o.now,fin:o.fin,prim:o.prim,st,w:o.fin*w,ok:!q.reason})};
 for(const t of[0,1,2]){add("ad",t,campaignAdQuote(C,"rec",t,"nat",null),adOutlook(C,"rec",t,"nat",null,left),null);add("field",t,fieldOffer(C,cs(C,G.me),t),fieldOutlook(C,t,left),null)}
 if(C.k==="pres"&&C.ph!=="prim"){const gp=gp0||presPoll(C);for(const x of gp.close){const st=x[0],g=C.ind?x[2]/2:x[1]-50,n=(gp.states[st]||{}).ev||3;if(Math.abs(g)<=4)for(const t of[0,1,2])add("ad",t,campaignAdQuote(C,"rec",t,st,null),adOutlook(C,"rec",t,st,null,left),st,n/538*Math.exp(-g*g/8)*4)}}
 return L.sort((a,b)=>b.w-a.w||a.cost-b.cost)}
// What `cost` is worth as ads in the last quarter before the vote, on top of the rest of the account and of what the campaign can expect to raise by then (two calls a quarter): each further buy adds less.
function lateWorth(C,cost,left){const pot=Math.max(0,G.cash-cost)+fundAmt(contestOffice(C),.5)*2*left,w=a=>{const o=campaignOutlook(C,X=>adEffect(X,"rec",a*adEffK(C,"nat"),"nat",null),null,1);return o?o.fin:0};return w(pot+cost)-w(pot)}
// Party figures who have not chosen anyone and could still be won over: what they would need, in private meetings, before they would say yes. Most valuable for the time first. Rivals ask them too (endMarket), so waiting has a price.
// "The Party Decides" (Cohen, Karol, Noel and Zaller) finds that party leaders sort the field out in the year before the first vote (docs/research/presidential-campaign-choices.md).
const COURT=3;
function courtList(C){const me=G.me,s=cs(C,me);let T=[];try{T=endTargets()}catch(e){}
 return T.map(x=>{const m=who(x.id);if(!m||m.p!==me.p||endYes(m)||endRival(C,m)||(s.ct||{})[x.id]===G.n.q)return null;const thr=Math.abs(m.ideo-me.ideo)<.45&&m.fd!==0?3:15,n=Math.max(1,Math.ceil((thr-(m.rel||0))/COURT));return n>5?null:{...x,n}}).filter(Boolean).sort((a,b)=>b.v/b.n-a.v/a.n||a.id-b.id)}
function courtLeader(id){const C=inC();if(!C)return;const s=cs(C,G.me),x=courtList(C).find(y=>y.id==id),m=who(id);if(!x||!m){msg="They are not open to a private meeting about your campaign this quarter.";return render()}if(!campSlot(C,1))return;
 s.ct={...(s.ct||{}),[id]:G.n.q};remember(m,"met",COURT,"you sat down with them about your campaign",0);C.log.unshift({q:G.n.q,t:"you meet privately with "+m.nm});
 msg=endYes(m)?`You sat down with ${m.nm} (${x.t}), who would now endorse you if you asked.`:`You sat down with ${m.nm} (${x.t}). They are warmer, but not ready to choose.`;render()}
// The campaign's plans for a quarter: four ways to spend the candidate's time, two slots each, always in the same order and never ranked. Together they do not fit one schedule, so each is paid for with another.
// `parts` are the existing moves a plan is made of (those already done this quarter drop out); `now` and `fin` are its effect on the vote at once and on the day voters decide. Raising money counts as what it would buy: organizers now or ads in
// the last quarter, whichever is worth more. Forecasts run on a copy of the race (campaignOutlook), so this is as pure as they are.
// The visit goes where it moves the most votes: a place already well visited (presence is capped) gives way to another. Ties go to the place seen least.
const roadStop=(C,left=quartersToElection(C))=>{const p=cs(C,G.me).pr||{},v=b=>{const o=campaignOutlook(C,X=>{const c=cs(X,G.me);c.pr[b]=cl(c.pr[b]+.4,0,1)},null,left);return o&&Number.isFinite(o.fin)?o.fin:0};
 return["s","u","r"].map(b=>[b,v(b)]).reduce((a,b)=>b[1]>a[1]+.005||Math.abs(b[1]-a[1])<=.005&&(p[b[0]]||0)<(p[a[0]]||0)-.001?b:a)[0]};
function campPlans(C){const me=G.me,s=cs(C,me),left=quartersToElection(C),q=G.n.q,gk=gndKeep(C),mine=X=>cs(X,me),out=f=>{const o=campaignOutlook(C,f,null,left);return o&&Number.isFinite(o.fin)?o:{now:0,fin:0}},
  done=k=>!!(C.pl&&C.pl.q===q&&C.pl.d[k]),L=[],add=(k,parts,f,x={})=>{const P=parts.slice(0,Math.min(2,Math.max(1,G.cap))),o=f(P.map(p=>p.k));L.push({k,parts:P,cost:P.filter(p=>!p.free).length,now:o.now,fin:o.fin,done:done(k)||!P.length,none:k==="party"&&!P.length&&!done(k),...x})};
 const g=driveGain();
 add("org",[s.gv!==q&&s.gnd<100?{k:"drive",f:volunteerDrive}:0,s.vt!==q&&leadersOf(C)<LEADMAX&&left>0&&G.cash>=leadCost(C)?{k:"lead",f:trainLeaders}:0].filter(Boolean),K=>{const dr=X=>{if(K.includes("drive"))driveOn(X,mine(X),g)},o=out(dr);
  if(!K.includes("lead"))return o;let later=0;for(let i=1;i<=left;i++)later+=LEADGAIN*Math.pow(gk,-i);return{now:o.now,fin:out(X=>{dr(X);const c=mine(X);c.gnd=cl(c.gnd+later,0,100/Math.pow(gk,left));if(doorRace(C))c.met=(c.met||0)+Math.min(DOORN,doorVoters(C)*DOORMAX)*(Math.pow(2,left+1)-2)}).fin}},{gnd:s.gv!==q?g:0});
 const call=fundAmt(contestOffice(C),.5),n=Math.min(2,Math.max(1,G.cap)),gain=(f,l)=>{const w=a=>{const o=campaignOutlook(C,X=>f(X,a),null,l);return o?o.fin:0};return w(G.cash+call*n)-w(G.cash)},eff=adEffK(C,"nat");
 const late=gain((X,a)=>{if(a>0)adEffect(X,"rec",a*eff,"nat",null)},Math.min(left,1)),field=gain((X,a)=>{if(a>0)buyField(X,me,a*fldEffK(C),HQ().fld?.4:0)},left);
 add("fund",[{k:"fund",f:fund},{k:"fund",f:fund}],()=>({now:0,fin:Math.max(late,field)}),{call,done:false,late:late>=field});
 const pg=pressGain(s),b=roadStop(C,left);
 add("meet",[s.lp!==q?{k:"press",f:localPress}:0,{k:"road",f:()=>appear(b)}].filter(Boolean),K=>out(X=>{const c=mine(X);if(K.includes("press")){c.nid=cl(c.nid+pg.dn,0,100);c.fav=cl(c.fav+pg.df,-60,60)}if(K.includes("road")){c.pr[b]=cl(c.pr[b]+.4,0,1);c.nid=cl(c.nid+roadGain(C,c),0,100);c.fav=cl(c.fav+1.5,-60,60)}}),{b,dn:(s.lp!==q?pg.dn:0)+(G.cap>1||s.lp===q?roadGain(C,s):0)});
 let T=[];try{T=endTargets().filter(x=>{const m=who(x.id);return m&&endYes(m)}).sort((a,b)=>b.v-a.v)}catch(e){}
 // Endorsements: whatever adds most for the time it takes (a close ally’s word takes none, so it counts double here): asking somebody who would say yes or sitting down with a leader who might be won over.
 const A=T.slice(0,5).map(x=>({k:"ask",x,free:who(x.id).rel>=30,f:()=>askEnd(x.id)})).concat(courtList(C).map(x=>({k:"court",x,f:()=>courtLeader(x.id)}))).map((p,i)=>[p,p.free?2*p.x.v:p.x.v/(p.k==="court"?p.x.n:1),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(z=>z[0]),end=(X,P)=>{const c=mine(X);P.forEach(p=>c.end=Math.min(3,c.end+p.x.v))},PP=A.slice(0,Math.min(2,Math.max(1,G.cap))),cv=PP.find(p=>p.k==="court");
 add("party",PP,()=>out(X=>end(X,PP.filter(p=>p.k==="ask"))),{court:cv?{...cv.x,fin:out(X=>end(X,[cv])).fin}:null});
 // Debate practice is offered once a vote it can sway is near.
 const prepN=!debateClosed(C)&&(C.ph==="prim"?contestedPrimary(C)&&left<=2:!C.debated)?Math.max(0,2-(s.prep||0)):0;
 if(prepN||done("prep"))add("prep",Array.from({length:prepN},()=>({k:"prep",f:prepDebate})),K=>out(X=>{const c=mine(X);c.prep=(c.prep||0)+K.length;if(C.ph==="gen")c.deb=(c.deb||0)+.6*K.length*(HQ().com?1.3:1)}));
 return L}
// Runs a plan: the same moves a player can make one at a time, then one message that says what they did. Returns false when nothing could be done.
function campPlanDo(k){const C=inC();if(!C)return false;const p=campPlans(C).find(x=>x.k===k);if(!p||p.done){msg="That plan has nothing left to do this quarter.";return false}if(G.cap<p.cost||G.cap<1&&p.cost){msg="Your schedule is full this quarter.";return false}
 const r0=render,said=[];let did=0;render=()=>{};try{for(const x of p.parts){const z=[G.cap,cs(C,G.me).end].join();msg="";x.f();if([G.cap,cs(C,G.me).end].join()!==z)did++;if(msg)said.push(msg)}}finally{render=r0}
 if(did){const q=G.n.q;if(!C.pl||C.pl.q!==q)C.pl={q,d:{}};C.pl.d[k]=1}msg=said.join(" ");return did>0}
function campPlan(k,label){planJoin();if(typeof chxAct==="function")return chxAct("plan:"+k,label,"This quarter’s campaign plan");campPlanDo(k);render()}
// The shared "who this touches" and "what changed" cards (choices.js), where the build has them.
function planJoin(){if(typeof CXP==="object"&&CXP&&!CXP.plan)CXP.plan=k=>()=>campPlanDo(k)}
const outlookShort=o=>o?`${sg(o.now)} → ${sg(o.fin)}`:"";
// The end of an ad button: what the buy adds, or that this small audience has already heard it this quarter.
const adTail=o=>o?" · "+outlookShort(o)+" points":" · used this quarter";
const outlookTip=o=>o?` · Expected gain: ${sg(o.now)} points ${o.prim?"of the primary vote ":""}now, ${sg(o.fin)} by ${o.prim?"the primary":"election day"}; each further buy adds less.`:"";
// Read-only quote: marginal gain of buyField, including director and 100-point ceiling.
function fieldOffer(C,s,t){
 if(!s||!Number.isInteger(t)||t<0||t>=TIERS.length)return {cost:0,gain:0,after:s?.gnd||0,reason:"Invalid field purchase."};
 const cost=adAmt(C,t,"nat"),u=C.k==="pres"?cost*fldEffK(C)/(2.5*totPop())*8:cost/UNT(contestOffice(C),C.st);
 const after=cl(s.gnd+22*u*(1+(G.hq?.fld?.4:0)),0,100),gain=after-s.gnd;
 const reason=!Number.isFinite(cost)||!Number.isFinite(gain)||cost<=0?"Invalid field purchase.":gain<=0?"Ground game already at capacity.":G.cash<cost?"Need "+mny(cost-G.cash)+" more.":"";
 return {cost,gain,after,reason}
}
// The label gives the price and the forecast in poll points, the unit the player cares about; the ground-game score (out of 100) is in the tooltip.
const fieldOfferLabel=(p,o)=>mny(p.cost)+(o&&!p.reason?" · "+outlookShort(o)+" points":"");
function fieldOfferButton(C,s,t){const p=fieldOffer(C,s,t);return `<button type="button" class="s" onclick="fieldBuy(${t})" ${p.reason?"disabled":""} title="${esc((p.reason||"Organization score +"+f1(p.gain)+", to "+f1(p.after)+" / 100")+(p.reason?"":outlookTip(fieldOutlook(C,t))))}">${fieldOfferLabel(p,fieldOutlook(C,t))}</button>`}
function fieldBuy(t){const C=inC();if(!C)return;const s=cs(C,G.me),p=fieldOffer(C,s,t);if(p.reason){msg=p.reason;return render()}G.cash-=p.cost;buyField(C,G.me,p.cost*fldEffK(C),HQ().fld?.4:0);cs(C,G.me).sp-=p.cost*(fldEffK(C)-1);msg=`Paid organizers (${mny(p.cost)}): +${f1(p.gain)} ground, now ${f1(s.gnd)} / 100. ${primPm(C,"nat")?"They stay on until the primary.":"Organization fades by about a third each quarter."}`;render()}
// A field shift trades exposure for reliable organizing. No extra save fields.
function trailForecast(s,b){
 const org=G.me.oo?.org||0;
 return {presence:Math.min(1,s.pr[b]+.2),ground:Math.min(100,s.gnd+6+Math.min(4,Math.floor(org/5)))}
}
function trailShift(b){
 if(!["u","s","r"].includes(b))return;
 const C=inC();if(!C)return;
 const s=cs(C,G.me),next=trailForecast(s,b);
 if(next.presence===s.pr[b]&&next.ground===s.gnd){msg="This area and the campaign organization are already at capacity.";return render()}
 if(!campSlot(C))return;
 const gain=next.ground-s.gnd;
 s.pr[b]=next.presence;s.gnd=next.ground;
 msg=`Canvassed ${BLN[b]}. Coverage reached ${Math.round(next.presence*100)}%. Ground game gained ${f1(gain)} points.`;
 C.log.unshift({q:G.n.q,t:msg});
 render()
}
// A day on the road adds three points of recognition. In a race for President it reaches a share of the voters who do not know the candidate yet, so it is worth most to an unknown and little to a household name.
const roadGain=(C,s)=>C.k==="pres"?6*(1-s.nid/100):3;
function appear(b){if(!["u","s","r"].includes(b))return;const C=inC();if(!C||!campSlot(C))return;const me=G.me,s=cs(C,me);s.pr[b]=cl(s.pr[b]+.4,0,1);s.nid=cl(s.nid+roadGain(C,s),0,100);s.fav=cl(s.fav+1.5,-60,60);let t=`You spent a day with ${BLN[b]}.`;
 if(rnd()<.09+(me.rsk-.5)*.1-(HQ().mgr?.05:0)){s.fav=cl(s.fav-6,-60,60);t+=" A stray remark was clipped and circulated; it will cost you.";C.log.unshift({q:G.n.q,t:"a gaffe on the trail hurts you"})}msg=t;render()}
// A small flight (radio, digital and mail aimed at one region) buys 2.5 times the exposure per dollar of a statewide buy: no waste on voters outside the target. An estimate, noted in docs/research/campaign-money.md.
const SMALLEFF=2.5;
// Moves for a campaign with little money. Each costs one schedule slot, once a quarter, and moves a number the player can see: volunteers build ground organization, local press builds recognition and favorability.
// Read-only quotes shown on the buttons before the click.
function driveGain(){const org=(G.me.oo&&G.me.oo.org)||0;return 6+Math.min(6,org*.4)+(HQ().fld?3:0)+LEADGAIN*leadersOf(G.camp)}
// Volunteers who run a neighborhood recruit and teach others, so a team trained early makes every later weekend bigger. In Ohio in 2008 a region that first spent a month on training went from 2,500 doors on a Saturday in early
// September to 10,300 on a weekend in early October (docs/research/presidential-campaign-choices.md). Here four schools at most take a weekend from 6 to 18, a smaller rise than that.
const LEADGAIN=3,LEADMAX=4,LEADCOST=1.5,leadCost=C=>C&&C.k==="pres"?LEADCOST:0,leadersOf=C=>C&&C.vl||0;
function trainLeaders(){const C=inC();if(!C)return;const s=cs(C,G.me);if(leadersOf(C)>=LEADMAX){msg="You have trained leaders for every neighborhood your campaign can cover.";return render()}if(s.vt===G.n.q){msg="This quarter's class of volunteer leaders is already in training.";return render()}const pay=leadCost(C);if(G.cash<pay){msg=`Offices and trainers for a class of volunteer leaders cost ${mny(pay)}. You have ${mny(G.cash)}: raise money first.`;return render()}if(!campSlot(C))return;G.cash-=pay;
 C.vl=leadersOf(C)+1;s.vt=G.n.q;C.log.unshift({q:G.n.q,t:"you train volunteers to lead their own neighborhoods"});msg=`Volunteer leaders trained: each later volunteer weekend brings ${LEADGAIN} more organization (now ${f1(driveGain())}).`;render()}
function pressGain(s){const rec=(G.me.acc||[]).length;return{dn:Math.min(100-s.nid,2+2*(1-s.nid/100)),df:1+Math.min(3,rec*.7)}}
function nidGain(C,kind,t,scope,target){try{const q=campaignAdQuote(C,kind,t,scope,target);if(q.reason&&!/fundraise first/i.test(q.reason))return null;const me=G.me,X={...C,cs:{...C.cs}};X.cs[me.id]=structuredClone(C.cs[me.id]);if(target&&C.cs[target.id])X.cs[target.id]=structuredClone(C.cs[target.id]);const n0=X.cs[me.id].nid;adEffect(X,kind,t===3?q.cost*SMALLEFF:q.cost,scope,target);return X.cs[me.id].nid-n0}catch(e){return null}}
// One weekend at the doors: volunteers build the organization, and in a race for a legislature the candidate goes too and meets voters. Applies it to the real race, or to a copy for a forecast.
function driveOn(C,s,g=driveGain()){campaignContact(s,Math.min(1,g/14));s.gnd=cl(s.gnd+g,0,100);if(doorRace(C))s.met=(s.met||0)+Math.min(DOORN,doorVoters(C)*DOORMAX)}
const doorRound=C=>(Math.round(doorVoters(C)/100)*100).toLocaleString("en-US");
// What a move adds up to if it is made now and in every quarter left before the vote. A forecast on copies of the race, so it changes nothing.
function campKeep(C,f){const o=campaignOutlook(C,f,null,quartersToElection(C),0,true);return o&&Number.isFinite(o.fin)?o.fin:null}
function volunteerDrive(){const C=inC();if(!C)return;const s=cs(C,G.me);if(s.gv===G.n.q){msg="Your volunteers already turned out this quarter; a second drive would only tire them.";return render()}if(!campSlot(C))return;
 const g=driveGain(),b=s.gnd,m0=s.met||0;driveOn(C,s,g);s.gv=G.n.q;const met=Math.round((s.met||0)-m0);C.log.unshift({q:G.n.q,t:met?`you and your volunteers knock on doors; you meet about ${met} voters`:"volunteers knock on doors for you"});
 msg=`${met?`You met about ${met} voters at their doors, out of about ${doorRound(C)} who vote in this district. Half of what a visit wins fades each quarter. `:"A volunteer weekend: "}${met?"Ground":"ground"} organization +${f1(s.gnd-b)} (now ${f1(s.gnd)} of 100). ${primPm(C,"nat")?"Volunteers stay on until the primary, so early drives keep working.":"Door-knocking fades by about a third each quarter, so late drives count most."}`;render()}
function localPress(){const C=inC();if(!C)return;const s=cs(C,G.me);if(s.lp===G.n.q){msg="Reporters have already heard your story this quarter; there is no new angle until next quarter.";return render()}if(!campSlot(C))return;
 const me=G.me,rec=(me.acc||[]).length,pq=pressGain(s),dn=pq.dn,df=pq.df,n0=s.nid,f0=s.fav;s.nid=cl(s.nid+dn,0,100);s.fav=cl(s.fav+df,-60,60);s.lp=G.n.q;C.log.unshift({q:G.n.q,t:"you pitch local papers, radio and stations"});
 msg=`Local press: name recognition +${f1(s.nid-n0)} (now ${f1(s.nid)}%), favorability +${f1(s.fav-f0)}.${rec?` Your record of ${rec} law${rec>1?"s":""} gave reporters something to print.`:" With little record to show, the stories stay short."}`;render()}
// a town hall takes up one concern of the district; how it goes depends on what you actually did about it
// Read-only: what the next town hall will be about and what you can say there. outreach() and the Elections card read the same plan.
function townPlan(C){const me=G.me,dk=campaignProfile(C),k=dk.pri[(C.th||0)%dk.pri.length],
  laws=(me.acc||[]).filter(a=>a.iss.includes(k)).length,filed=[...G.bills,...G.done].some(b=>b.sp.id==0&&!b.req&&bx(b).iss.has(k)),pledged=(G.plat||[]).includes(k);
 return{k,laws,filed,pledged,f:laws?4.5:filed?2.5:pledged?-2:1}}
function outreach(){const C=inC();if(!C||!campSlot(C))return;const me=G.me,s=cs(C,me),n0=C.th||0,{k,laws,filed,pledged}=townPlan(C),nm=CATS[k],opp=mainOpp(C);let t,f;
 if(laws){f=4.5;s.nid=cl(s.nid+1,0,100);t=`The crowd in ${me.dst&&me.dst.nm||"the district"} wanted to talk about ${nm}. You could point to ${laws} law${laws>1?"s":""} you got passed, and it showed.`}
 else if(filed){f=2.5;t=`Voters pressed you on ${nm}. You had a bill moving but nothing enacted; they gave you credit for trying and said they would watch.`}
 else if(pledged){f=-2;pub("platform",-.4,`You were pressed on ${nm}, a platform promise, with nothing to show`);t=`Voters pressed you on ${nm}, which you promised to work on, and you had no bill and no result. It was an uncomfortable evening.`}
 else{f=1;t=`${nm[0].toUpperCase()+nm.slice(1)} dominated the questions. You had no record on it; you listened and took notes.`}
 const beforeReach=campaignReach(s);campaignContact(s,laws?1.25:filed?.95:pledged?-.45:.65);
 C.th=n0+1;s.fav=cl(s.fav+f,-60,60);C.rev++;G.sal=G.sal||{};G.sal[k]=cl((G.sal[k]||0)+.4,0,3);
 if(f<=1&&opp&&opp!==me){cs(C,opp).fav=cl(cs(C,opp).fav+1.2,-60,60);C.tho=(C.tho||0)+1;t+=C.tho===1?` ${opp.nm}’s campaign noticed and has started talking about it.`:C.tho===2?` ${opp.nm}’s campaign is now using it in mailers.`:` ${opp.nm} brought it up again.`;C.log.unshift({q:G.n.q,t:`${opp.nm} attacks you on ${nm}`})}
 const reach=campaignReach(s)-beforeReach;msg=t+(Math.abs(reach)>.01?" Campaign reach "+(reach>0?"+":"")+f1(reach)+" before party loyalty and turnout. Repeated visits reach fewer new voters.":"");render()}
// Field offices retain local coverage over the next two quarter changes.
// Only the player's candidate state carries this optional, per-race field.
function precinctPlan(C,s,b){
 const cost=Math.max(1,Math.round(adAmt(C,0,"nat")/2));
 const turns=Math.max(0,Math.min(2,(C.yr-2027)*4+3-G.n.q));
 const left=Math.max(0,(s.precinctUntil?.[b]||0)-G.n.q);
 const reason=left?"Team active":!turns?"Final quarter":G.cap<1?"Schedule full":G.cash<cost?"you need "+mny(cost-G.cash)+" more":"";
 return {cost,turns,left,reason}
}
function precinctTeam(b){
 if(!["u","s","r"].includes(b))return;
 const C=inC();if(!C)return;
 const s=cs(C,G.me),p=precinctPlan(C,s,b);
 if(p.reason){msg=p.reason;return render()}
 if(!campSlot(C))return;
 G.cash-=p.cost;s.sp+=p.cost;
 (s.precinctUntil??={})[b]=G.n.q+p.turns;
 s.pr[b]=Math.min(1,s.pr[b]+.15);s.gnd=Math.min(100,s.gnd+3);
 msg=`Your team reached ${BLN[b]} for ${mny(p.cost)}. It will keep 85% of local coverage at each quarter change through ${qlab(G.n.q+p.turns)}.`;
 C.log.unshift({q:G.n.q,t:msg});render()
}
function precinctDecay(s,q){
 for(const b in s.pr){
  const end=s.precinctUntil?.[b];
  s.pr[b]*=end>=q?.85:.6;
  if(end!=null&&end<=q)delete s.precinctUntil[b]
 }
 if(s.precinctUntil&&!Object.keys(s.precinctUntil).length)delete s.precinctUntil
}
function debateClosed(C){
 return C.debated?"The debate has already taken place.":C.ind===G.me?"Only the two party nominees take part in this debate.":""
}
function prepDebate(){const C=inC();if(!C)return;const why=debateClosed(C);if(why){msg=why;return render()}const s=cs(C,G.me);if(s.prep>=2){msg="Your team says you are as ready as you can be.";return render()}if(!campSlot(C,1))return;s.prep++;msg=`Debate preparation session ${s.prep} of 2 done.`;render()}
function endRunning(C){const o=new Set();if(!C)return o;const add=c=>{if(c&&c.id!=null&&c!==G.me)o.add(String(c.id))};try{[...(C.hop&&C.hop.D||[]),...(C.hop&&C.hop.R||[]),C.ind,C.seat,C.nom&&C.nom.D,C.nom&&C.nom.R].forEach(add)}catch(e){}return o}
// Who the player could ask to endorse them: the governor and the party's chamber leaders, and every friendly colleague (up to COLLMAX), whoever else is on the list: a sixth would add less than 0.05. Those who would say yes come first, then the weightier names;
// the screens show the first few and fold the rest away. Each further colleague adds less than the one before (collV): the first two 0.4 each, then half as much each time, so all of them together stay under 1.2, about 9 points for
// somebody at a third of the primary vote. That is the size of one state party's endorsement in the only study with a figure we could open (about 10 points; docs/research/moving-up.md).
const COLLMAX=5,collV=n=>+(.4*Math.pow(.5,Math.max(0,n-1))).toFixed(3);
const endOfficial=id=>!!(G.gov&&G.gov.id===id)||CHALL.some(c=>G.ld[c]&&(G.ld[c].lead===id||G.ld[c].min===id));
const collN=C=>{const s=C&&C.cs&&C.cs[G.me.id];return s?(s.el||[]).filter(id=>!endOfficial(id)).length:0};
function endTargets(){const me=G.me,C=G.camp,run=endRunning(C),available=id=>String(endBacking(C,id))!==String(me.id)&&!run.has(String(id)),out=[];if(G.gov&&!G.gov.P&&G.gov.p==me.p)out.push({id:G.gov.id,nm:G.gov.nm,t:"Governor",v:1.2});
 for(const c of CHALL){const l=G.ld[c];if(l){const m=who(l.maj==me.p?l.lead:l.min);if(m&&!m.P)out.push({id:m.id,nm:m.nm,t:`${CHN[c]} ${l.maj==me.p?LEADN[c]:"minority leader"}`,v:.8})}}
 CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p&&m.rel>=8&&available(m.id)&&!out.some(o=>o.id==m.id)).map(m=>[m,endYes(m)]).sort((a,b)=>b[1]-a[1]||b[0].rel-a[0].rel||a[0].id-b[0].id).slice(0,Math.max(0,COLLMAX-collN(C))).forEach(([m],i)=>out.push({id:m.id,nm:m.nm,t:"Colleague",v:collV(collN(C)+i),col:1}));
 const L=out.filter((o,i)=>available(o.id)&&out.findIndex(x=>x.id===o.id)===i),yes=new Map(L.map(o=>{const m=who(o.id);return[o.id,m&&endYes(m)?1:0]}));return L.sort((a,b)=>yes.get(b.id)-yes.get(a.id)||b.v-a.v)}
// The first of a list to ask, and the rest folded away.
// A list the player opened stays open while they work through it; the next race starts closed. This is screen state, never saved.
let ENDOPEN=null;
const endFoldTog=e=>{ENDOPEN=e.open&&G.camp?G.camp.id:null};
// Why the list is short: only COLLMAX colleagues count in a race. Says how many have endorsed and how many friends are left out. Reads state only.
function endNote(){const C=G.camp,me=G.me,n=collN(C),run=endRunning(C),shown=endTargets().filter(t=>t.col).length,W=["None","One","Two","Three","Four","Five"],
  left=CHALL.flatMap(members).filter(m=>!m.P&&m.p===me.p&&m.rel>=8&&!endOfficial(m.id)&&!run.has(String(m.id))&&String(endBacking(C,m.id))!==String(me.id)).length-shown;
 return n+shown+left<2?"":`Up to five colleagues count in one race, and each adds less than the last.${n?` You have ${W[Math.min(5,n)].toLowerCase()}. Leaders and governors come on top of the five.`:""}${left>0?` You have ${left} more friendly colleague${left===1?"":"s"} who ${left===1?"is":"are"} not listed, because they would add almost nothing.`:""}`}
const endFold=(L,row,k=4,cls="")=>L.slice(0,k).map(row).join("")+(L.length>k?`<details class="${cls}" ontoggle="endFoldTog(this)"${ENDOPEN!=null&&G.camp&&G.camp.id===ENDOPEN?" open":""}><summary>${L.length-k} more you could ask</summary>${L.slice(k).map(row).join("")}</details>`:"");
// Same eligibility rule used by the visible endorsement prediction and actual request.
function endYes(m){const me=G.me;if(endRival(G.camp,m))return false;return m.rel>=15||(m.p==me.p&&m.rel>=3&&Math.abs(m.ideo-me.ideo)<.45&&!(m.fd==0))}
function endStatus(m){const rival=endRival(G.camp,m);return rival?"already endorsed "+rival.nm:endYes(m)?"would say yes":"unlikely to say yes yet"}
function endAskH(C,id){
 const m=who(id),free=m&&m.rel>=30,blocked=!m||endRival(C,m)||(!free&&G.cap<1);
 const label=free?"Ask · Free":"Ask · 1 slot";
 const hint=!m?"Unavailable":endRival(C,m)?"Already committed":!free&&G.cap<1?"Your schedule is full this quarter.":free?"A close ally needs no time on your schedule.":"A refusal can cool this relationship.";
 return '<button type="button" class="s" style="white-space:nowrap;flex:none" '+(blocked?"disabled":"")+' onclick="askEnd('+id+')" title="'+hint+'">'+label+'</button>'
}
function askEnd(id){const C=inC();if(!C)return;const m=who(id),me=G.me,s=cs(C,me),t=endTargets().find(x=>x.id==id);if(!m||!t)return;const rival=endRival(C,m);if(rival){msg=m.nm+" has already endorsed "+rival.nm+" in this race.";return render()}const free=m.rel>=30;if(!free&&!campSlot(C,1))return;
 const yes=endYes(m);if(yes){s.end=Math.min(3,s.end+(t.col?collV(collN(C)):t.v));s.el=(s.el||[]).concat(id);endLedger(C)[id]=me.id;remember(m,"help",2,"endorsed your campaign",0);C.log.unshift({q:G.n.q,t:`${m.nm} (${t.t}) endorses you`,a:1});msg=`${m.nm} endorses you${t.t==="Senior colleague"?"":` (${t.t})`}.`}
 else{remember(m,"slight",-.8,"you asked for an endorsement they were unwilling to give",0);msg=`${m.nm} declines to endorse you${m.rel<0?"; the relationship is too strained":"; you have not given them enough reason yet"}.`}render();}
function hqHire(r,on){const C=G.camp,q=hqQuote(r,C);if(!q||!C||C.dead){msg="Staff changes require an active campaign.";return render()}
 // Older saves may still have staff after a loss. Permit free dismissal before the next tick.
 const live=inRace(C);if(on==null)on=!HQ()[r];if(on&&!live){msg="You are no longer in the race, so you cannot hire. You can release staff.";return render()}if(!!HQ()[r]===!!on)return render();if(!on){HQ()[r]=0;if(G.hqStaff)delete G.hqStaff[r];msg=`${HQN[r][0]} released. Quarterly payroll is now ${hqMoney(hqPayroll(C))}.`;return render()}if(G.cash+1e-9<q.hire){msg=`Hiring ${aAn(HQN[r][0])} ${HQN[r][0].toLowerCase()} costs ${hqMoney(q.hire)} up front and ${hqMoney(q.salary)} each quarter.`;return render()}G.cash=Math.max(0,G.cash-q.hire);HQ()[r]=1;if(typeof bornAt==="function")(G.hqStaff||(G.hqStaff={}))[r]=hqRecruit(r);msg=`${HQN[r][0]} hired for ${hqMoney(q.hire)}. Quarterly payroll is now ${hqMoney(hqPayroll(C))}.`;render()}
// One fundraising slot yields (12 + 0..18 + 1.2 per friendly colleague + group goodwill) x the office scale. r is the 0..1 draw: the real call passes rnd(), the Office forecast passes the average (.5) so it consumes nothing.
// Donors give to candidates they have heard of. For governor, Senate and presidential races a fundraising slot yields in proportion to name recognition squared (floor 3%): a candidate known to 22%
// raises about 5% of the full yield, one known to half the state about a quarter, a household name all of it. Calibration (opened 2026-12-28): New York Lt. Gov. Delgado, a statewide
// official challenging Gov. Hochul, raised $1.2M in six months against her $5.5M (22%; wamc.org/2026-01-19/gov-hochul-has-a-big-fundraising-lead-but-nys-public-finance-could-close-the-gap);
// New Hampshire's unknown 2022 primary challengers to Gov. Sununu raised under $7,500 each against his $814,000 (<1%; nhpr.org/nh-news/2022-06-23/...). Reads state only, draws nothing.
// Donors follow recognition (linear) and, gently, chances so an underdog can climb: yield = recognition (floor 0.15) x (0.7 + 0.3 x sqrt(published standing against the strongest rival, capped at 1)). Work raises recognition and standing, which raises the yield.
// FEC receipts for the 2022 Ohio Senate field (api.open.fec.gov, read 2026-12-28): Ryan $57.8M, Vance $16.0M, Timken $8.7M, Mandel $3.2M, Harper (little-known Democratic challenger) $1.3M,
// Patel $86k, Holt $19k, Johnson $3.9k, Taylor $1k: contenders raise millions, long shots a few thousand to under $100k, 0.01 to 0.3% of a typical Senate race's cost.
// The final push: how much of the account goes into election-week ads (at the rush rate) and how much is kept for the next campaign. The player chooses; the default spends everything
// unless the player is clearly ahead in the last published poll (lead beyond twice the margin of error), when half is kept. The choice belongs to one contest (a new campaign resets it).
function fpShare(C){if(!C)return 1;if(G.fp&&G.fp.cid===C.id)return G.fp.v;const p=typeof pwPub=="function"?pwPub(C):null;return p&&p.you-p.rival>2*p.moe?.5:1}
function fpSet(v){const C=G.camp;if(!C||C.dead)return;G.fp={cid:C.id,v:cl(+v||0,0,1)};render()}
function fundRatio(k){const C=G.camp;if(!C||C.dead||!C.k||contestOffice(C)!==k||!inRace(C))return 1;try{const b=pwBallot(pwRace(),pwTrue()),me=b.field.find(c=>c.you),top=Math.max(0,...b.field.filter(c=>!c.you).map(c=>c.sh));return me&&top>0?cl(me.sh/top,0,1):1}catch(e){return 1}}
// Fundraising in real dollars (docs/research/campaign-money.md). A household-name candidate who spends twelve schedule slots on calls raises about 70% of what the race costs in total (mreal);
// the yield of a call follows recognition: statewide v^1.6 (FEC 2022 Ohio Senate: Patel $86k at ~3%, Harper $1.3M, Mandel $3.2M, Vance $16M; Ohio governor to June 2022: Whaley $4.5M, DeWine $12.3M),
// the U.S. House linearly with a floor (FEC 2022 Ohio House: long shots $15k-100k, challengers $100k-1M, incumbents $1-4M), state seats from 35% of an incumbent's (Ballotpedia, California senate 2022: challengers
// $196,830 on average against $659,702 for incumbents). Standing in the published poll trims at most 30%. The returned number is in the units of the office (see cashInit), so dollars are what the account holds.
function fundViab(k){const n=typeof pwNidFor=="function"?pwNidFor(k):G.me.nid,v=cl((n==null?G.me.nid||0:n)/100,0,1),st=.7+.3*Math.sqrt(fundRatio(k));
 if(k=="seat"||k=="ss")return .35+.65*v;if(k=="ush")return Math.max(.04,v)*st;return Math.max(.003,Math.pow(v,1.6))*st}
function fundAmt(k,r){const ally=CHALL.flatMap(members).filter(m=>!m.P&&m.rel>20).length,gs2=GROUPS.reduce((a,g)=>a+Math.max(0,G.grp[g[0]].rel)/25,0),h=G.S[G.home],tot=k=="uss"||k=="gov"?MNYG[k]*h.pop:MNYG[k];
 return Math.max(.01,Math.round(tot/12*.7*((12+r*18+ally*1.2+gs2)/21)*(G.off<0?.7:1)*(G.n.pp==G.me.p&&k=="pres"?1.1:1)*(k=="pres"&&G.camp&&G.camp.k=="pres"&&G.camp.ph=="prim"?PRIMFUND:1)*(1+instLead().pts*.025)*fundViab(k)*100)/100)}
// The Office desk's election forecast (pure: reads state, draws no random numbers, changes nothing). A sitting official is a candidate by default, so the question is whether the money will be there on election day.
// Cost benchmark = the game's own "well funded" line (UNT x 8, in $k, see strengths()); rate = the average yield of one fundraising slot.
function electionPrep(){
 if(!G||!G.me||G.off<0)return null;
 const y0=seatYr(),k0=kindFor(y0);if(k0==="none"||!OFC[k0]||sitOut(y0))return null;
 const own=k0==="seat"||k0===(G.off===1?"gov":G.off===2?"pres":"-"),yr=own?y0:(calNext(k0)||y0),key=balKey(k0);
 const qs=(yr-2027)*4+3-G.n.q;if(qs<0||qs>6)return null;
 const C=G.camp;if(C&&C.dead)return null;
 let lg;try{lg=legal(k0)}catch(e){return null}if(lg&&!lg.ok&&lg.perm)return null;
 const well=key==="pres"?MNYG.pres:key==="uss"||key==="gov"?MNYG[key]*G.S[G.home].pop:MNYG[key],have=G.cash,per=Math.max(.01,fundAmt(key,.5)),short=Math.max(0,well-have);
 if(!short)return null;
 const fil=own&&yr===NEXTY()&&typeof filingOpen=="function"&&typeof filTxt=="function"?{open:filingOpen(),left:typeof filingLeft=="function"?filingLeft():null,txt:filTxt(G.home,yr,filKey(key))}:null;
 return{k:k0,key,yr,qs,well,have,per,slots:Math.ceil(short/per),perQ:slotMax(),day:elDay(yr),fil,bar:lg&&!lg.ok?lg.bar:"",name:officeFor(k0)?officeFor(k0).t:"your seat"}}
// Whose donors answer: the race under way, else the office held (a sitting governor raises what a governor raises, as the Office desk's election card says). Somebody barred from another term, or without office, raises what a candidate for the legislature does.
function fundFor(){const C=G.camp;if(C)return contestOffice(C);const k=G.off===2?"pres":G.off===1?"gov":G.off>=0?balKey("seat"):"seat";if(k==="seat")return k;try{const l=legal(k==="pres"||k==="gov"?k:"seat");return l&&!l.ok&&l.perm?"seat":k}catch(e){return"seat"}}
// Before filing, donors still give to the account of the office held, so a round of calls brings that office's amount. The page for another office says both, or the jump on filing day looks like a fault.
function fundNote(k){try{const f=fundFor(),key=balKey(k)||k;if(G.camp||f===key)return"";const a=fundAmt(f,.5)*cashF()*1000,b=fundAmt(key,.5)*mfac(key,G.home)*1000;return b>a*1.5?`Donors give to the office you hold: a round of calls brings about ${mnyF(a)} now, and about ${mnyF(b)} once you have filed for ${k==="gov"?"governor":k==="pres"?"President":klObj(k)}.`:""}catch(e){return""}}
function fundRaise(){const C=G.camp,k=fundFor(),a=fundAmt(k,rnd());G.cash+=a;if(C&&G.off>=0&&pch())C.abs+=0;return a}
// ---- the election itself
function npcRun(k,yr){const C=buildContest(k,yr,{npc:1});C.ph="prim";aiAct(C,.15);aiAct(C,.25);primStage(C);for(const c of[C.nom.D,C.nom.R])if(c)cs(C,c).deb=gs()*.5;aiAct(C,.3);blitz(C);resolve(C);return C}
// The contest was built when the campaign began; the incumbent it names can have left the seat since (resigned in scandal, been replaced). The seat belongs to whoever sits in it now, so a result retires,
// replaces or seats the real occupant and never someone who holds another seat. Returns the contest's seat. Pure apart from re-pointing C.seat.
function seatNow(C){const o=C.seat;if(!o||o.P||!C.ch)return o;const M=members(C.ch);if(M.indexOf(o)>=0)return o;const c=M.find(m=>!m.P&&m.st===o.st&&m.dist===o.dist&&m.cls===o.cls);if(c)C.seat=c;return C.seat}
// Races lost since the last win, read from the record: a campaign that ended in a primary is on it as well.
const lostRun=m=>{let n=0;for(const e of(m.car||[]).slice().reverse()){if(/^(?:Elected: |Won a special election)/.test(e.t||""))break;if(/^Lost the /.test(e.t||""))n++}return n};
function applyContest(C,out){const held=G[contestOffice(C)=="gov"?"gov":"prs"]/* who holds the office before it changes hands: the papers must not call a re-elected leader new */;const me=G.me,res=C.res,w=res.winner,pl=C.player,won=pl&&w===me,k=contestOffice(C),nm=KN[k];if(w&&w.p=="I")caucus(w,C);
 const losers=[C.nom.D,C.nom.R,C.ind].filter(c=>c&&c!==w&&!c.P);
 for(const c of[...C.hop.D,...C.hop.R,C.ind].filter(Boolean)){if(c.P)continue;const x=pool()[c.id];if(x&&x.out&&x.out.how=="candidate"&&c!==w)x.out={q:G.n.q,how:"defeated"};if(c===C.nom.D||c===C.nom.R||c===C.ind){if(c!==w)chron(c,`Lost the race for ${kl(k)}`)}}
 if(pl)endSettle(C,w);
 if(pl)epiRace(C,w,won); // for the page that closes the career (ending.js)
 if(pl&&w&&!w.P&&!won){G.me.nem={id:w.id,q:G.n.q,k,h:C.seat&&C.seat.P?1:0,pr:C.out==="primary"?1:0};if(G.me.oo){G.me.oo.rv=0;delete G.me.oo.rvTruce}}else if(pl&&won&&G.me.nem){delete G.me.nem;if(G.me.oo){G.me.oo.rv=0;delete G.me.oo.rvTruce}} // the winner stays a character for the comeback (stories.js nemOf)
 /* only the people on the November ballot with the player: after a lost primary the player faced nobody then (primResolve keeps who won it), and an officeholder who did not run was never an opponent */if(pl&&C.out!=="primary")for(const c of losers.concat(C.seat&&!C.seat.P&&C.seat!==w&&C.runs!==false&&!losers.includes(C.seat)?[C.seat]:[]).concat(w&&!w.P&&!won?[w]:[]))if(c&&!c.P){remember(c,"rival",won?-7:-2,`you ${won?"defeated them":"ran against them"} for ${k=="gov"||k=="pres"?"":"the "}${kn(k)}`,0);c.rv=1;c.rvq=G.n.q}
 if(["seat","ss","ush","uss"].includes(k)){seatNow(C);const M=members(C.ch),i=C.seat&&C.seat.P?M.findIndex(m=>m.P):M.indexOf(C.seat),sc=i>=0&&M[i]?M[i]:C.seat,s={st:sc&&sc.st,dist:sc&&sc.dist,cls:sc&&sc.cls,dl:sc&&sc.dl}; // the seat's own record (the player's contest seat is G.me, which carries no state or district)
 
  if(w===C.seat){if(!w.P){if(!C.ch)w.yrs+=2;w.sc=0}}
  else if(won){if(G.off==1&&G.gov&&G.gov.P)govRises(G.gov,"Congress");/* a governor who wins a seat in Congress leaves the governorship: nobody holds two offices (the first in line takes over) */if(C.seat&&!C.seat.P)retire(C.seat,C.runs===false?"retired":"defeated",C.runs===false?`Left the ${CHN[C.ch]} seat open; ${me.nm} won it`:`Lost the ${CHN[C.ch]} seat to ${me.nm}`);if(C.ch=="SH"){const j=G.leg.indexOf(C.seat);if(j>=0)G.leg[j]=retainSeatClass(me,C.seat,"SH");G.off=0}else{seatPlayer(C.ch,C.seat);G.off=CHOFF[C.ch]}}
  else if(i>=0){if(C.seat.P){G.off=-1;closeOfficeItems()}else retire(C.seat,C.runs===false?"retired":"defeated",C.runs===false?`Left the ${CHN[C.ch]} seat open; ${w.nm} won it`:`Lost the ${CHN[C.ch]} seat to ${w.nm}`);
   // a candidate who already won a seat in the same year's chamber elections cannot hold two: the party fields a newcomer
   const lo=w&&!w.P&&chOf(w)&&chOf(w)!=C.ch&&w.mv!=Y0()?{ch:chOf(w)}:null; /* a state legislator who wins a higher seat leaves the lower one */seatIn(M,i,{w:w&&!w.P&&chOf(w)&&!lo?freshFor(C.ch,s.dl,w.p):w,from:lo},s,C.ch)}
  if(pl&&!won&&C.seat&&C.seat.P){G.off=-1;closeOfficeItems()}}
 else{const was=k=="gov"?G.gov:G.prs,stood=!was||was.P||[...C.hop.D,...C.hop.R,C.ind].some(x=>x&&(x===was||x.id!=null&&x.id===was.id));setExec(k,w&&w.P?me:w,stood?"defeated":"retired");/* the office holds the player themself, never a partial copy: a copy diverged from the real record until the next load re-linked it (independent playtest 01) */
  if(pl){if(won){me.tm=G.off==(k=="gov"?1:2)?(me.tm||1)+1:1;if(k=="pres")me.pt=presTerms(me)+1;if(k=="gov")me.gn=(me.gn||0)+1;G.off=k=="gov"?1:2}else if(G.off==(k=="gov"?1:2)){if(k=="gov")gzMark(me);G.off=-1;closeOfficeItems()}}
  else if(G.off==(k=="gov"?1:2)&&!(w&&w.P)){if(k=="gov")gzMark(me);G.off=-1;closeOfficeItems();if(typeof ltExit=="function")ltExit(C.yr,{ex:1,lv:k=="gov"?"S":"F"},w)}
  if(k=="pres"){const n=G.n,v=Object.fromEntries(Object.entries(res.st).map(x=>[x[0],x[1].V.D*100/(1-x[1].V.I||1)]));{const wp=res.w=="I"?w.p:res.w;n.whn=wp!==n.pp?1:n.whn?n.whn+1:Math.max(2,(w&&w.tm)||1);n.pp=wp}G.P={yr:C.yr,res:v,eD:res.ev.D,eR:res.ev.R,eI:res.ev.I,w:n.pp}}}
 if(pl&&won)refreshDist();
 if(pl){fundsClose(C,k,won);if(!won&&C.kb&&G.me.hk){G.me.hk.v=cs(C,me).nid;G.me.hk.q=G.n.q}G.me.nid=(k==="pres"||C.away)&&!won?Math.max(G.me.nid||0,cs(C,me).nid):Math.max(3,cs(C,me).nid-(C.kb||0)/* what holding the seat added belongs to the district, not to the next, wider race */);G.me.fav=0;G.me.acc=G.me.acc||[];if(won){delete me.ptk;/* the petition drive ends with the win */milestone("won"+k+C.yr,`Won the ${kr(k)} race`);if(me.lost){const n=Math.max(me.lost,lostRun(me));milestone("back"+C.yr,`Comeback: back in office after ${n} defeat${n>1?"s":""}`);me.lost=0}}else{/* a campaign that ended in the primary was never on the November ballot: its loss is already on the record (primResolve) */const pri=C.out==="primary";if(!pri)pchron(`Lost the ${C.yr} race for ${klObj(k)}`);me.lost=(me.lost||0)+1;if(!pri&&typeof milestone=="function")milestone("lost"+k+C.yr,`Lost the ${kr(k)} race`)}if(won)pchron(`Elected: ${kn(k)}, ${C.yr}`)}
 if(!pl){const D=C.nom.D,R=C.nom.R,pn=p=>{const x=C.prim&&C.prim[p],n=C.hop[p].length;if(!x||n<2)return"";return`${C.nom[p].nm} won ${aAn(n)} ${n}-way ${PN(p)} primary`},tag=c=>c?`${c.nm} (${c.p=="I"?"ind.":c.p}${c===C.seat?", incumbent":""})`:"";
  const cl=k=="pres"?res.close.slice(0,3).map(x=>{const[id,v]=x.split(" "),d=2*v-100;return`${id==="DC"?"the District of Columbia":sn(id)} (${d?`${d>0?"D":"R"} by ${f1(Math.abs(d))}`:"all but even"})`}):[],T=raceTerms(res.P||[],w.p=="D"?1:-1),pos=k=="pres"?[]:T.filter(x=>x[1]>0).slice(0,2),nmw=x=>(RW_WORD[x[0]]||x[0].toLowerCase()).replace(/\byour (views|campaign|advertising|field|name|debate|endorsements)/,"the candidate’s $1").replace("the voters’","the voters’"),pr=[pn("D"),pn("R")].filter(Boolean),np2=C.prim&&C.hop.D.length>1&&C.hop.D.length===C.hop.R.length&&C.prim.D&&C.prim.R;if(np2)pr.splice(0,2,`Both nominees won ${C.hop.D.length}-way primaries`);
  const body=`${raceStory(C,res,true,false)} ${pr.length?pr.join("; ")+". ":""}${cl.length?`The closest states were ${rwList(cl)}. `:""}${pos.length?`${rwList(pos.map(nmw)).replace(/^./,m=>m.toUpperCase())} did the most for the winner.`:""}`.trim();
  const ro=roOf(C,res),hd=k=="pres"?`${C.yr} presidential election: ${PN(w.p)} ${w.nm} wins with ${res.ev[w.p]||0} electoral votes`:`${w.nm} (${w.p}${w.ind?", independent":""}) wins the governorship${ro&&ro.k=="run"?" in a runoff":""}`;if(ro)roLog(C,res,ro);const rk=`${C.yr}:${k}:${w.id!=null?w.id:w.nm}`;rwStore(rk,{yr:C.yr,won:true,who:w.nm,p:w.p,k,terms:T.slice(0,8).map(x=>[x[0],Math.round(x[1]*10)/10])});
  out.push([hd,body,rk,{inc:held&&w&&(held===w||held.id!=null&&held.id===w.id)?1:0}])}
 return won}
// History keeps how the race was settled, once, with the people in it.
function roLog(C,r,ro){const m=p=>p=="I"?C.ind:C.nom[p],n=p=>{const x=m(p);return x===G.me?"you":`${x.nm} (${p=="I"?"independent":p})`},w=n(ro.w);
 alog("elect",`${w=="you"?"You win":w+" wins"} the ${sn(C.st)} ${kr(contestOffice(C))} race ${ro.k=="run"?`in a runoff on ${roDay(ro.day)}`:"in the ranked-choice count"}, ${f1(ro.ws)}% to ${f1(ro.ls)}% for ${n(ro.l)}${roEven(ro)?" and less than a tenth of a point between them":""}, after nobody passed half on ${roDay(ro.el)}.`,{w:2,ids:[m(ro.w).P?0:m(ro.w).id,m(ro.l).P?0:m(ro.l).id],st:C.st})}
// Who got what, every total attributed to its candidate by name, the winner first. A presidential result never leads with the loser's electoral total.
function contestPopularShares(C,r){if(C.k!=="pres")return r.V||{};
 let d=0,rr=0,i=0,t=0;for(const id in r.st){const w=id==="DC"?.7:G.S[id].pop,V=r.st[id].V;d+=V.D*w;rr+=V.R*w;i+=(V.I||0)*w;t+=w}
 return{D:d/t,R:rr/t,I:i/t}}
// The second count of a race nobody won outright: a runoff on its own day (Georgia, Mississippi's governor) or a ranked-choice count (Alaska, Maine). Null when somebody passed half. Pure.
/* a runoff or last count so close that both sides print the same share, such as 50.0% and 50.0% */
const roEven=ro=>f1(ro.ws)===f1(ro.ls);
function roOf(C,r){const x=C.k!="pres"&&r&&r.V&&r.V.ro;if(!x)return null;const run=genRunOn(C,C.st),V=r.V,f=["D","R","I"].sort((a,b)=>V[b]-V[a]);
 return{k:run?"run":"rcv",el:elDay(C.yr),day:run?elDay(C.yr,RODAYS[C.st]):"",w:x.w,l:x.l,o:x.o,ws:x.ws,ls:x.ls,f:f[0],lead:100*(V[f[0]]-V[f[1]]),of:p=>p===x.w?x.ws:p===x.l?x.ls:null}}
const roDay=s=>String(s).replace(/, \d{4}$/,"");
function ctLine(C,r){const c=[[C.nom.D,"D"],[C.nom.R,"R"],...(C.ind?[[C.ind,"I"]]:[])].filter(x=>x[0]),pv=contestPopularShares(C,r);
 const rows=c.map(([m,p])=>({m,p,ev:C.k=="pres"?(r.ev&&r.ev[p])||0:0,pv:(pv[p]||0)*100}));rows.sort((a,b)=>C.k=="pres"?b.ev-a.ev||b.pv-a.pv:b.pv-a.pv);
 return rows.map(x=>`${x.m.nm} (${x.p=="I"?"independent":x.p}) ${C.k=="pres"?`${x.ev} electoral votes and `:""}${f1(x.pv)}% of the vote`).join("; ")}
const pchron=t=>{const m=G.me;m.car=m.car||[];m.car.push({q:G.n.q,t});if(m.car.length>12)m.car.shift()};
// Whether the seat the player holds was on this year's ballot too, and was given up to run for another office. Pure.
const ownSeatUp=(C,yr)=>G.off>=0&&G.off!=1&&G.off!=2&&C.k!="seat"&&!!seatUp(G.off,yr);
function campElection(yr,out,mood){if(G.mm)G.mm=G.mm.filter(m=>!/^primwin/.test(m.k));/* a primary card nobody opened is old news on election night */if(yr>=2032&&G.rb==null&&G.rc==1&&typeof reapp2030=="function")reapp2030();(G.inbox||[]).forEach(i=>{if(i.k=="camp"&&i.st=="open"){i.st="expired";i.end=G.n.q}});const C=G.camp&&G.camp.yr==yr&&!G.camp.dead&&!G.camp.sp?G.camp:null,h=h0(),n=G.n,fm=m=>.6*((G.S[m.st]||h).mood)+.4*n.mood,sk=m=>!C||m!==C.seat,done={};
 if(C)C.ownUp=ownSeatUp(C,yr);/* asked before the count: afterwards somebody else sits in the seat */
 if(C&&C.ph=="prim")primResolve(C);
 // In a presidential year the race for the White House is counted first, because the vote for Congress leans the same way (`coatOf`, campaign.js; docs/research/coattails.md). Only careers with the real districts.
 const runC=()=>{aiAct(C,.4);blitz(C);resolve(C);if(C.k=="gov"||C.k=="pres")done[C.k]=1},first=G.hd&&yr%4==0;let N0=null,coat=0;
 if(first){if(C&&C.k=="pres")runC();else N0=npcRun("pres",yr);coat=coatOf((N0||C).res)}
 const run=m=>!N0||m!==N0.nom.D&&m!==N0.nom.R; // a nominee for President is not on the ballot for Congress as well
 const hs=G.home,R={SH:chUpC(hs,"SH",yr)?chamberRace("SH",()=>mood,G.gov.p,m=>seatUpC(hs,"SH",yr,m)&&sk(m)):{t:{D:0,R:0},ev:[],ret:0,def:0,back:0,up:0,none:1}};if(chUpC(hs,"SS",yr)&&G.sen.length)R.SS=chamberRace("SS",()=>mood,G.gov.p,m=>seatUpC(hs,"SS",yr,m)&&sk(m));if(yr%2==0){R.USH=chamberRace("USH",fm,n.pp,m=>sk(m)&&run(m),coat);R.USS=chamberRace("USS",fm,n.pp,m=>m.cls==clsOf(yr)&&sk(m)&&run(m),coat)}
 const ex=[];
 if(C&&!C.res)runC();
 for(const k of[...(govUpC(hs,yr)?["gov"]:[]),...(yr%4==0?["pres"]:[])])if(!done[k]){const N=k=="pres"&&N0||npcRun(k,yr);applyContest(N,out);ex.push(N)}
 let pt=null;if(C){const prevOff=G.off,won=applyContest(C,out),me=G.me;pt=won;const r=C.res,w=r.winner;if(C.player&&!won&&prevOff>=0&&G.off<0&&typeof ltLoss=="function")ltLoss(C,w);
  const v=ctLine(C,r);
  const pv=contestPopularShares(C,r),mine=C.nom[me.p]===me||C.ind===me,sh1=C.ind===me?pv.I*100:me.p=="D"?pv.D*100:pv.R*100,ro=roOf(C,r),myP=C.ind===me?"I":me.p,cut=!!ro&&mine&&ro.o===myP,sh=ro&&mine&&!cut?ro.of(myP):sh1,roIn=ro&&(ro.k=="run"?"in a runoff":"in the ranked-choice count");
  if(!won&&C.player&&typeof OFC!=="undefined"&&OFC[contestOffice(C)]){const ok=contestOffice(C),prim=!mine,pl=w.p=="D"?"D":w.p=="R"?"R":"ind.";
   /* the seat the player holds was up this year and was given up for this race (the test consq uses) */const ends=G.off>=0&&!!C.ownUp;const wsh=prim||cut?null:ro?ro.ws:(w.p=="D"?pv.D:w.p=="R"?pv.R:pv.I)*100;me.loss={yr,ok,w:w.nm,wp:w.p,prim,ws:wsh==null?null:+wsh.toFixed(1),sh:+sh.toFixed(1),of:kr(ok),...(prim&&C.out==="primary"&&C.nom[me.p]?{nw:C.nom[me.p].nm,np:me.p}:{})};moment("lose"+yr+ok,prim?"November result":"Lost the election",prim?"Without you on the ballot":"Defeat",[["The result:",prim?`${w.nm} (${pl}) won the ${kr(ok)} race. You were not on the ballot after losing the primary.`:`${w.nm} (${pl}) won the ${kr(ok)} race${ro?" "+roIn:""}. ${cut?`You finished third in November with ${f1(sh)}% and were not in the final two.`:ro?`You finished with ${f1(sh)}% ${ro.k=="run"?"of the runoff vote":"of the last count"}, after ${f1(sh1)}% in November.`:`You finished with ${f1(sh)}% of the vote.`}`],...lossWhy(C,r,prim),["Your position:",ends?"Your seat was on this year’s ballot too, and you ran for this office instead. Your term ends at the turn of the year.":G.off>=0?`You remain ${OFFN()}.`:prevOff>=0?"Your term ends at the oath in January, and your office takes no new business before then.":"You are out of office."],["What stays with you:","Your record and your relationships carry on. The people you ran against remember the race."],["What next:",G.off>=0&&!ends?"Keep working in your office. You can run again when the next filing opens.":"Open the Elections tab to see when you can run again, or build your standing from outside office."]])}
  if(won&&mine&&typeof OFC!=="undefined"&&OFC[contestOffice(C)]){const ok=contestOffice(C),oc=OFC[ok],again=prevOff===G.off&&G.off>=0,opp1=C.nom&&C.nom[me.p=="D"?"R":"D"];
   // the first day in an executive office says how the player got there (screens.js firstDayExec); optional, absent in older saves
   if(!again&&(G.off===1||G.off===2))me.fd={q:n.q,off:G.off,from:prevOff,sh:+sh.toFixed(1),ev:ok=="pres"&&r.ev&&!C.ind?[r.ev[me.p]||0,r.ev[me.p=="D"?"R":"D"]||0]:null,opp:opp1&&opp1!==me&&!C.ind?opp1.nm:""};
   moment("office"+yr+ok,again?"Re-elected":"Won the election",OFFN(),[(ok=="seat"&&me.dst&&me.dst.nm?["Your district:",`${me.dst.nm}, ${((DK.find(x=>x.k==me.dst.ar)||{}).n)||"district"} in ${sn(G.home)}.`]:["Your office:",`${oc.t}: ${oc.el.charAt(0).toLowerCase()+oc.el.slice(1)}.`]),["Your mandate:",`You won ${ro?roIn+" ":""}with ${f1(sh)}% of the vote${ro?`, after ${f1(sh1)}% in November`:""}${(()=>{const o=C.nom&&C.nom[me.p=="D"?"R":"D"];return o&&o!==me&&!C.ind?`, against ${o.nm}`:""})()}.`],["Your term:",`${(typeof calTerm=="function"&&calTerm(G.home,ok))||oc.term}. ${ok=="pres"?`You take the oath on January 20, ${yr+1}`:`Most officials take the oath in January ${yr+1}`}, and your term begins with the new year. ${again?"":"Your new desk opens now, so you can start work in the last weeks of this year."}`.trim()],["What you can do:",oc.pw.join(" ")],again?["What next:",G.off===2?"This is your last term: nobody may be elected President more than twice (22nd Amendment). What you get done in the next four years is what you will be remembered for.":"Your record and your promises are on the table again; the next race starts from here."]:G.off===2?["What next:","Open the Office tab for your first day. Name your cabinet and your National Security Adviser, sign or veto what Congress has already sent, and choose the first request you will make of it. This Congress ends in January and unfinished bills die with it, so a request filed after that has two full years."]:G.off===1?["What next:","Open the Office tab for your first day. Name the people who will run the departments, sign or veto what the legislature has already sent, and decide what to ask of it first."]:["What next:","Open the Office tab: answer your first letters, set your platform and see who leads the chamber and the committees."]])}
  const rkp=`${yr}:${contestOffice(C)}:${w.id!=null?w.id:w.nm}`;if(mine)rwStore(rkp,{yr,won:!!won,p:won?me.p:(w.p),k:contestOffice(C),share:Math.round(sh*10)/10,terms:(C.ind===me?[]:raceTerms(r.P,me.p=="D"?1:-1)).slice(0,8).map(x=>[x[0],Math.round(x[1]*10)/10])});
  const roh=ro&&ro.k=="run"&&!cut?" in a runoff":"";if(ro)roLog(C,r,ro);
  out.push([won?`You win the ${kr(contestOffice(C))} race${roh}`:mine?`You lose the ${kr(contestOffice(C))} race${roh}`:`You are not on the November ballot`,mine?raceStory(C,r,won,true)+fpSpent(C):`You lost the primary, so you were not in the November race. ${ro?raceStory(C,r,false,false):`${w.nm} won it. Result: ${v}.`}`,mine?rkp:undefined])}
 if(G.gvx&&G.gvx.yr<=yr)delete G.gvx;
 campStaffEnd();G.camp=null;G.en=mkNight(C,ex,R,yr,out);return R}
function mkNight(C,ex,R,yr,out){const en={yr,fr:[],sum:[],seen:0,t:0,...(C&&C.fps?{fps:C.fps}:{})},c=C||ex.find(x=>x.k=="pres")||ex[0];if(!c||!c.res){en.none=1;return en}
 const r=c.res,mine=!!C&&c===C;en.k=contestOffice(c);en.title=`${yr} ${kr(en.k)} election`;en.pl=mine;en.D=r.D&&r.D.nm;en.R=r.R&&r.R.nm;en.I=r.I&&r.I.nm;en.w=r.winner.nm;en.wp=r.w;
 if(c.k=="pres"){const ids=ORDER_.filter(id=>r.st[id]),step=Math.ceil(ids.length/9);let ev={D:0,R:0,I:0};for(let i=0;i<ids.length;i+=step){const seg=ids.slice(i,i+step);seg.forEach(id=>{const e=r.st[id];evAdd(ev,e,id);});en.fr.push({ids:ids.slice(0,i+step),ev:{...ev},pct:Math.min(100,Math.round((i+step)/ids.length*100)),note:`${seg[seg.length-1]} reports.`})}
  en.res=Object.fromEntries(ids.map(id=>[id,{w:r.st[id].w,sh:r.st[id].sh,...(r.st[id].ev?{ev:r.st[id].ev}:{})}]));en.ev=r.ev;en.close=r.close}
 else{const ord=hn(c.id,3)<.5?["r","s","u"]:["u","s","r"],b=Object.fromEntries(r.bl.map(x=>[x.k,x]));const NM={r:"Rural counties",s:"Suburban counties",u:"Big-city precincts"},note=Object.fromEntries(ord.map((k,i)=>{const d=b[k].D;return[k,`${NM[k]} ${i===0?"report first":i===2?"come in last":"are reporting now"} and ${Math.abs(d-50)<3?"split almost evenly":`lean ${d>50?"Democratic":"Republican"}`}.`]}));
  for(const f of[.12,.3,.5,.72,.9,1]){let rem=f,tot=0,d=0;const seen=[];for(const k of ord){const take=Math.min(rem,b[k].w);if(take>0){d+=take*b[k].D;tot+=take;rem-=take;seen.push(k)}}
   const D=d/tot,fin=r.V.D*100,I=r.V.I*100;en.fr.push({pct:Math.round(f*100),D:f==1?fin:D*(1-r.V.I),R:f==1?r.V.R*100:(100-D)*(1-r.V.I),I:f==1?I:I,note:f==1?"All precincts reporting.":note[seen[seen.length-1]]})}
  en.bl=r.bl;en.ord=ord}
 en.sum=[...(out||[]).slice(0,3).map(x=>mine&&/^You (win|lose) the /.test(x[0])&&r.P?[x[0],x[1]+" "+whyRace(r.P,G.me.p=="D"?1:-1,c.res.winner===G.me||c.res.w===G.me.p)]:x),...R.SH.ev.slice(0,1),...(R.USS?R.USS.ev.slice(0,1):[]),...(R.USH?R.USH.ev.slice(0,1):[])].slice(0,6);
 // The night that is over is still a record: the shares, the reporting areas, who was on the
 // ballot and what the last published poll said. It is kept on the night itself because the
 // campaign object is discarded once the race resolves.
 // A presidential result carries no single national `V`: the popular shares are weighted
 // across the states that reported, exactly as the result line prints them.
 const pv=contestPopularShares(c,r);
 en.shares={D:pv.D,R:pv.R,I:pv.I||0};en.names={D:r.D&&r.D.nm,R:r.R&&r.R.nm,I:r.I&&r.I.nm};en.bl=r.bl||null;
 const me=G.me,ind=c.ind===me,onBallot=mine&&(ind||c.nom[me.p]===me),poll=c.hist?.at(-1)?.[1],pubP=typeof pwPub=="function"?pwPub(c):null;
 const ro=roOf(c,r);if(ro){const{of,...z}=ro;en.ro=z;const f=en.fr[en.fr.length-1];f.hold=1;f.note="Every vote is in, and nobody passed half.";en.fr.push({pct:100,D:f.D,R:f.R,I:f.I,ro:1,note:ro.k=="run"?"All runoff precincts reporting.":"The last count is complete."})}
 en.mine=mine;en.myShare=onBallot?(ind?pv.I:pv[me.p])*100:null;
 // The history stores the Democratic share. Presidential entries are home-state polls,
 // and a three-way race cannot infer Republican or independent support from that share.
 en.myPoll=!onBallot||c.k==="pres"||ind?null:pubP&&mine?pubP.two:!c.ind&&Number.isFinite(poll)?(me.p==="D"?poll:100-poll):null;
 try{const t0=pubP&&mine&&c.psn||(c.snap&&c.snap.t);if(c.k!=="pres"&&t0&&r.P&&onBallot){const sg=me.p==="D"?1:-1;en.mv=r.P.map(x=>[x[0],(x[1]-(t0[x[0]]||0))*sg]).filter(x=>Math.abs(x[1])>=.3).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));const big=en.mv.filter(x=>Math.abs(x[1])>=.8);/* many small causes: name the two largest rather than none */en.mv=(big.length?big.slice(0,3):en.mv.slice(0,2)).map(x=>[x[0],+x[1].toFixed(1)]);if(mine&&Number.isFinite(c.lw))en.lw=c.lw}}catch(e){}
 // A presidential result is explained from the national terms and the last projection: one swing reaches every state at once, so close states tend to fall together.
 if(c.k==="pres"&&onBallot&&!ind){try{const row=(G.pw||[]).filter(x=>x.rk&&x.rk.startsWith("pres|"+yr+"|")&&x.rk.endsWith("|gen")&&x.you>0&&x.opp>0).at(-1),i=row&&c.ind&&Array.isArray(row.f)?(row.f.find(z=>z[1]==="I"&&!z[3])||[])[2]||0:0,s=me.p==="D"?1:-1,N=c.nsnap;
  if(row)en.myPoll=100*row.you/(row.you+row.opp+i),en.pn=row.n;
  if(N){en.mv=(r.P||[]).map(x=>[x[0],(x[1]-(N.t[x[0]]||0))*s]).filter(x=>Math.abs(x[1])>=.5).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3).map(x=>[x[0],+x[1].toFixed(1)]);
   const ev=r.ev[me.p]||0,d=ev-N.ev,L=N.cl.filter(id=>r.st[id]&&r.st[id].w!==me.p).length,W=N.cl.length-L,up=d>0;
   if(Math.abs(d)>=20)en.map=`The projection you last saw had you at ${N.ev} electoral votes; you finished with ${ev}. ${N.cl.length>1&&(up?W:L)>=N.cl.length*2/3?`Of the ${N.cl.length} states within 5 points in it, you ${up?`won ${W}`:`lost ${L}`}: a national swing moves every state at once, so close states tend to fall the same way.`:"A national swing moves every state at once."}`}}catch(e){}}
 en.cons=consq(C,r);return en}
// The player's own result separates what the campaign controlled from circumstances, so a loss says what to change.
// Shown only after the race is decided; the terms are the published model terms, the hidden ones are not listed.
const CAMP_TERMS=["Campaign reach","Statewide crossover","Name recognition","Favorability","Advertising","Ground game","Voters you met","Endorsements","Debate"];
function whyRace(P,s,won){
 const t=(P||[]).map(x=>[x[0],x[1]*s]).filter(x=>Math.abs(x[1])>=.05),camp=t.filter(x=>CAMP_TERMS.includes(x[0])),rest=t.filter(x=>!CAMP_TERMS.includes(x[0])).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3);
 if(!camp.length)return why(P||[],s);
 const net=camp.reduce((a,x)=>a+x[1],0),weak=camp.slice().sort((a,b)=>a[1]-b[1])[0],f=x=>`${x[0]} ${sg(x[1])}`;
 return `${rest.length?`Circumstances: ${rest.map(f).join(", ")}. `:""}Your campaign: ${camp.map(f).join(", ")}, ${sg(net)} in all (points, from your side).${!won&&weak[1]<0?` Your weakest lever was ${weak[0].toLowerCase()}.`:""}`}
// The front page tells the race as a newspaper would; the numbers behind it go to the small "Why you won" chart (G.rw, read by pressWhyH).
const RW_WORD={"Voters you met":"the voters you met at their doors","Partisan lean":"the state’s partisan lean","Incumbency":"incumbency","Personal following":"the sitting member’s own following","Time for a change":"how long one party had held the White House","Economic mood":"the mood of the economy","Ideology fit":"how closely your views match the voters’","Name recognition":"your name recognition","Favorability":"how voters regard you","Advertising":"your advertising","Campaign reach":"the voters your team reached","Statewide crossover":"support across party lines","Ground game":"your field organization","Endorsements":"endorsements","Opponent’s record":"the opponent’s own record and allies","Debate":"your debate performance","Local presence":"the days spent meeting voters","National tide":"the national mood toward the parties","Experience":"experience in office","Ad backlash":"attack ads that backfired","Local issues":"the issues voters cared about here","Interest groups":"the organized groups","Age and stamina":"doubts about age","Party loyalty and crossover":"party loyalty","Record of working across party lines":"the record of working across party lines","Incumbent’s record":"the incumbent’s record","Job approval":"job approval in office","Public record":"the record in office","Money still to spend":"the money left to spend","Recent defeat":"a recent defeat","Local roots":"ties to the district","Message discipline":"a changed campaign message"};
const rwNm=k=>RW_WORD[k]||(/^Campaign message/.test(k)?"the main campaign message":k.toLowerCase());
// The defeat card says what decided the race and, when there is one, the measure a campaign can change next time. Terms only from the published model; the hidden ones are never listed. Pure.
// The same terms as reasons for a loss: what was short, and what a campaign can do about it next time. Used only on the defeat card.
const LOSS_WORD={"Voters you met":"too few voters met at their doors","Partisan lean":"voters who lean to the other party","Favorability":"too few voters liked you","Name recognition":"too few voters knew your name","Advertising":"your opponent’s stronger advertising","Campaign reach":"too few voters reached by your team","Statewide crossover":"too little support from the other party’s voters","Ground game":"a weaker field organization than your opponent’s","Endorsements":"your opponent’s stronger endorsements","Debate":"the debate","Local presence":"fewer days spent meeting voters than your opponent","Experience":"less time in office than voters look for","Party loyalty and crossover":"voters who stayed loyal to the other party","Record of working across party lines":"little record of working across party lines","Job approval":"low job approval","Public record":"your record in office","Incumbency":"an opponent who already held the office","Ideology fit":"views further from the voters’ than your opponent’s","Economic mood":"the mood of the economy","Interest groups":"the organized groups on your opponent’s side"};
const LOSS_FIX={"Voters you met":"Meet voters earlier, and in every quarter of the race.","Favorability":"Spend more time with voters before the attacks begin.","Name recognition":"Make yourself known to voters before you file.","Advertising":"Raise more money early, and keep some for the last quarter.","Campaign reach":"Hire field organizers early, and hold town halls in every quarter.","Statewide crossover":"Work with the other party while in office, and meet voters outside your base.","Ground game":"Hire field organizers early and keep building the organization.","Endorsements":"Win over party leaders and organized groups before you file.","Debate":"Practice for the debate before it takes place.","Local presence":"Keep time free to meet voters in every quarter."};
function lossWhy(C,r,prim){const me=G.me;
 if(prim){const t=C.out!=="primary"?"":C.outWhy!=null?C.outWhy:primLoss(C,me.p,C.nom[me.p]).trim();return t?[["Why you lost the primary:",t]]:[]}
 // The published terms weigh the Democrat against the Republican, so they say nothing about an independent. What holds one back is indT (contest.js): name recognition and field work, short of full.
 if(C.ind===me){const s=cs(C,me),L=[["Name recognition",.0011*(100-s.nid)],["Ground game",.0006*(100-s.gnd)]].sort((a,b)=>b[1]-a[1])[0],short=L[1]>=.015;
  return[["What hurt you most:",`Most voters stayed with the two parties${short?`, and ${L[0]==="Ground game"?"your field organization was small":LOSS_WORD[L[0]]}`:""}.`],["What you could do better:",short?LOSS_FIX[L[0]]:"Voters knew your name and your organization was large. Few races are won without a party."]]}
 const T=raceTerms(r.P,me.p=="D"?1:-1).filter(x=>x[1]<0&&!["Late deciders","Turnout","Local factors"].includes(x[0])),nm=x=>LOSS_WORD[x[0]]||rwNm(x[0]);if(!T.length)return[];
 const own=T.filter(x=>(CAMP_TERMS.includes(x[0])||x[0]==="Local presence")&&x[1]<=-.3)[0];
 return[["What hurt you most:",`${rwList(T.slice(0,2).map(nm)).replace(/^./,m=>m.toUpperCase())}.`],["What you could do better:",own?LOSS_FIX[own[0]]:"You were not clearly behind on anything a campaign controls. The year and the opponent decided this one."]]}
const rwList=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
function rwStore(h,o){G.rwl=G.rwl||{};G.rwl[h]=o;const ks=Object.keys(G.rwl);while(ks.length>6)delete G.rwl[ks.shift()]}
// What moved between the last published poll and the count, in the model's own terms (the quarter's snapshot against the result), for the election-night line. Pure.
// The distance between the poll and the vote, from the two figures as the player reads them (one decimal), so that a subtraction by hand gives the same.
function pollGap(en){return Number.isFinite(en.myPoll)&&Number.isFinite(en.myShare)?Math.round((+en.myShare.toFixed(1)-+en.myPoll.toFixed(1))*10)/10:null}
function pollMoved(en){const mv=en&&en.mv;if(!mv||!mv.length)return"";const w=x=>x==="Local factors"?(en.k==="pres"?"a national swing no poll had shown":"local factors no poll could see"):x==="Late deciders"?"voters who decided late":x==="Turnout"?"turnout":(RW_WORD[x]||x.toLowerCase());
 return (en.k==="pres"?"Since your last quarter ended: ":"After that poll: ")+mv.map(x=>`${x[0]==="Advertising"&&x[1]<0?"your opponent’s advertising":w(x[0])} ${x[1]>0?"+":"\u2212"}${f1(Math.abs(x[1]))}`).join(", ")+" (points of share)."+pollLuck(en)}
// What the named reasons leave over is mostly the poll itself: a sample of so many people is off by chance. Said only when it is large enough to be asked about.
function pollLuck(en){if(en.k!=="pres"||!(en.pn>0))return"";const g=pollGap(en);if(g==null)return"";const rest=g-en.mv.reduce((a,x)=>a+x[1],0);return Math.abs(rest)>=1.5?` Most of the other ${f1(Math.abs(rest))} points is chance in the poll itself, which asked ${en.pn.toLocaleString("en-US")} people.`:""}
function raceTerms(P,s){return (P||[]).map(x=>[x[0],x[1]*s]).filter(x=>Math.abs(x[1])>=.05).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))}
function raceStory(C,r,won,mine){
 const pv=contestPopularShares(C,r),c=[[C.nom.D,"D"],[C.nom.R,"R"],...(C.ind?[[C.ind,"I"]]:[])].filter(x=>x[0]),pt=p=>p=="I"?"independent":p;
 const rows=c.map(([m,p])=>({m,p,ev:C.k=="pres"?(r.ev&&r.ev[p])||0:0,pv:(pv[p]||0)*100})).sort((a,b)=>C.k=="pres"?b.ev-a.ev||b.pv-a.pv:b.pv-a.pv);
 // a runoff (Georgia, Mississippi) or a ranked-choice count (Alaska, Maine) is told as one, whoever led the first count
 const ro=roOf(C,r),w=ro?rows.find(x=>x.p==r.w)||rows[0]:rows[0],rest=rows.filter(x=>x!==w),off=kr(contestOffice(C));
 const you=x=>mine&&x.m===G.me,nmx=x=>you(x)?"You":`${x.m.nm} (${pt(x.p)})`,nmo=x=>you(x)?"you":`${x.m.nm} (${pt(x.p)})`;
 const top=rows.reduce((a,b)=>b.pv>a.pv?b:a),split=C.k=="pres"&&top!==w;
 const l2=ro&&rows.find(x=>x.p==ro.l),l3=ro&&rows.find(x=>x.p==ro.o),first=ro&&rwList(rows.map(x=>`${nmo(x)} ${f1(x.pv)}%`)),cutMe=ro&&you(l3);
 let t=ro?`${nmx(w)} won the ${off} race ${ro.k=="run"?`in a runoff on ${roDay(ro.day)}`:"in the ranked-choice count"} with ${f1(ro.ws)}% of the vote, ahead of ${nmo(l2)} at ${f1(ro.ls)}%. Nobody passed half on ${roDay(ro.el)}: the ${ro.k=="run"?"count was":"first choices were"} ${first}. ${ro.k=="run"?`${sn(C.st)} requires a majority, so the top two met again.`:`${cutMe?"You":l3.m.nm} finished last, so those ballots moved to each voter’s next choice.`}${cutMe&&ro.k=="run"?" You finished third and missed the runoff.":""}${roEven(ro)?` ${you(w)?"You":w.m.nm} won by less than a tenth of a point.`:""}`:split?`${nmx(w)} won the ${off} race with ${w.ev} electoral votes, despite finishing second in the popular vote: ${f1(w.pv)}% to ${f1(top.pv)}% for ${nmo(top)}.`+(rest.filter(x=>x!==top).length?` Also on the ballot: ${rwList(rest.filter(x=>x!==top).map(x=>`${nmo(x)} at ${f1(x.pv)}%`))}.`:""):`${nmx(w)} won the ${off} race with ${f1(w.pv)}% of the vote${C.k=="pres"?` and ${w.ev} electoral votes`:""}`+(rest.length?`, ahead of ${rwList(rest.map(x=>`${nmo(x)} at ${f1(x.pv)}%`))}.`:".");
 if(r.tie)t+=" The count was exactly tied, and the winner was chosen by a drawing of lots, as the law of many states provides.";
 if(!mine)return t;
 if(C.ind===G.me)return t+(won?"":" Most voters stayed with the two parties.");
 const T=raceTerms(r.P,G.me.p=="D"?1:-1),pos=T.filter(x=>x[1]>0),neg=T.filter(x=>x[1]<0),nm=x=>rwNm(x[0]);
 if(won){if(pos.length)t+=` ${rwList(pos.slice(0,2).map(nm)).replace(/^./,m=>m.toUpperCase())} carried the campaign${neg.length?`, while ${nm(neg[0])} pulled the other way`:""}.`}
 else{if(neg.length)t+=` ${rwList(neg.slice(0,2).map(nm)).replace(/^./,m=>m.toUpperCase())} cost you the race${pos.length?`, even with ${nm(pos[0])} on your side`:""}.`}
 return t}
function consq(C,r){if(!C)return"";const me=G.me,w=r.winner,won=w===me,k=contestOffice(C),nx=NEXTY();
 if(won)return k=="pres"?C.seat===me?"You won a second term. You take the oath again on January 20. You cannot run for President again, so every decision from here is for the record.":"You won the presidency. The oath is taken on January 20. Your new desk opens now, and Congress, the press and the world are watching every decision you make.":`${C.seat===me?`You were re-elected as ${OFFN()}. Your new term begins in January, and your work here goes on without a break`:`You won the election for ${OFFN()}. Most officials take the oath in January, and your term begins with the new year. Your new desk opens now`}. The people who worked for you expect to be heard, and your opponents will be back.`;
 const mine=C.nom[me.p]===me||C.ind===me;return `${mine?"You lost":"You were eliminated before November"}. ${G.off<0||(C.ownUp!=null?C.ownUp:ownSeatUp(C,C.yr))?`Your record, relationships and name recognition carry into your next campaign. The next election is ${nx}: rebuild, raise money, and run again.`:`You keep your current office. ${w.nm} ${C.seat===w?"stays in office":"takes office in January"}.`}`}
// Playback state is local to an election screen. Timer ticks must not alter saves.
const electionPlayback=new WeakMap();
let ENT=null,reportNight=null;
function electionReportCursor(en){return Math.max(en.t||0,electionPlayback.get(en)||0)}
function stopElectionPlayback(){
 if(ENT!=null)clearInterval(ENT);
 ENT=null;reportNight=null;
}
function enSkip(){if(G.en){stopElectionPlayback();G.en.t=99;render()}}
function enClose(){if(G.en){
 stopElectionPlayback();G.en.t=electionReportCursor(G.en);G.en.seen=1;tab=G.intro&&G.me.fd&&G.off===G.me.fd.off?"Office":"Elections";render(); // someone just elected governor or President goes to the first day in office, not back to the campaign
}}
function electionReportStep(){
 const night=G&&G.en;
 if(!night||night.seen||electionReportCursor(night)>=night.fr.length)return;
 night.t=electionReportCursor(night)+1;
 if(night.t>=night.fr.length)stopElectionPlayback();
 render();
}
function enManual(){return (typeof ST!=="undefined"&&ST&&(ST.rm||!ST.fx))||(typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches)}
// The first count is in and nobody passed half: the night waits for the player before the second count.
const enHeld=n=>{const f=n&&n.fr[electionReportCursor(n)-1];return !!(f&&f.hold)};
function enTimer(){
 const night=G&&G.en;
 if(reportNight!==night)stopElectionPlayback();
 if(!night||night.seen||enManual()||enHeld(night)||electionReportCursor(night)>=night.fr.length){stopElectionPlayback();return}
 if(ENT!=null||typeof setInterval!=="function")return;
 reportNight=night;
 const id=setInterval(()=>{
  if(ENT!==id)return;
  if(!G||G.en!==night||night.seen||enManual()){stopElectionPlayback();return}
  if(typeof document!=="undefined"&&document.hidden)return;
  const next=electionReportCursor(night)+1;
  electionPlayback.set(night,next);
  if(next>=night.fr.length||enHeld(night))stopElectionPlayback();
  render();
 },1500);
 ENT=id;
}
// ---- calendar entries for an active campaign
function campCal(q){const C=G.camp;if(!C||C.dead)return[];const b=(C.yr-2027)*4,o=[];if(C.ph=="prim")o.push([b+priQc(C),C.hop.D.length+C.hop.R.length>2?"Primary elections":"Nomination decided","prim"]);if(C.ph=="prim"&&C.k=="pres")o.push([b,"Early states begin voting","prim"]);o.push([b+2,"General election debate","deb"]);if(C.ph=="prim"&&q<=b+filQ(G.home,C.yr))o.push([b+filQ(G.home,C.yr),"Filing deadline for this year’s election","file"]);return o.filter(x=>x[0]>=q)}
/* the office as the object of "for": "a state legislative seat", "the U.S. House", "governor" */
function klObj(k){return({seat:"a state legislative seat",ss:"the State Senate",ush:"the U.S. House",uss:"the U.S. Senate"})[k]||kl(k)}
