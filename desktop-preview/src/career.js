"use strict";
// The player's campaign: ladder, headquarters, activities, events, election resolution and election night.
const HQ=()=>G.hq||(G.hq={mgr:0,pol:0,fld:0,com:0}),NEED={ss:{yrs:1,laws:1,ally:3},ush:{yrs:1.5,laws:1,ally:4},uss:{yrs:5,laws:2,ally:7,par:5,alt:1},gov:{yrs:5,laws:2,ally:7,par:5,alt:1},pres:{yrs:9,laws:3,ally:10,par:10,hi2:1,fame:35}},ORDER_="VT NH ME MA RI CT NY NJ PA DE MD DC VA WV OH NC SC GA FL MI IN KY TN AL MS WI IL MN MO IA LA AR KS OK NE SD ND TX NM CO WY MT AZ UT ID NV OR WA CA AK HI".split(" ");
// Institutional leadership the member holds right now: committee chair (ranking member in the minority) and chamber leadership. It is real standing: a gavel or a
// leader's office gives a national platform, the respect of colleagues and a donor list (docs/research/career-progression.md). Governors and presidents hold no chamber post.
function instLead(){const pl=typeof pch=="function"?pch():null;if(!pl||G.off<0||!G.me)return{chair:0,rank:0,lead:0,pts:0};
 const cs=(G.cm&&G.cm[pl])||[],chair=cs.some(c=>c.chair==0),rank=!chair&&cs.some(c=>c.rank==0),L=G.ld&&G.ld[pl],lead=!!(L&&(L.lead==0||L.min==0));
 return{chair:chair?1:0,rank:rank?1:0,lead:lead?1:0,pts:(chair?3:rank?1.5:0)+(lead?6:0)}}
function fame(){const me=G.me;return cl(8+(me.hi||0)*14+G.yrs*1.4+(me.acc||[]).length*3+instLead().pts+(appr()-50)*.25+(G.off<0&&G.me.cit&&!G.me.held?Math.min(25,oo().org*.7+((G.me.gr&&G.me.gr.acc)||[]).filter(a=>!a.lost).length*5):0),3,95)}
function standing(){const me=G.me,all=CHALL.flatMap(c=>members(c)).filter(m=>!m.P),leads=CHALL.map(c=>G.ld[c]).filter(Boolean).map(l=>who(l.maj==me.p?l.lead:l.min)).filter(m=>m&&!m.P);
 return{laws:(me.acc||[]).length,ally:all.filter(m=>m.p==me.p&&m.rel>=8).length,par:(leads.length?leads.reduce((a,m)=>a+m.rel,0)/leads.length:0)+instLead().pts,fame:fame(),hi:me.hi||0,yrs:G.yrs}}
function ready(k){const n=NEED[k];if(!n)return{ok:1,items:[]};const s=standing(),it=[],bar=eligP(k),add=(t,have,need,ok)=>it.push({t,have,need,ok:ok!=null?ok:have>=need});
 if(bar)it.push({t:"Eligibility",have:"barred",need:bar,ok:false});add("Years in public office",f1(s.yrs),n.yrs,s.yrs>=n.yrs);add("Laws you got enacted",s.laws,n.laws);add("Party colleagues who back you",s.ally,n.ally);if(n.par!=null)add("Standing with your party’s leaders",Math.round(s.par),n.par);
 if(n.alt){const ok=s.hi>=1||(s.laws>=4&&s.fame>=40);add("Held higher office, or a statewide profile (4 laws, 40 recognition)",ok?"yes":"not yet",0,ok)}
 if(n.hi2){const ok=s.hi>=2||(s.hi>=1&&s.fame>=55);add("Governor or U.S. senator, or a national profile",ok?"yes":"not yet",0,ok);add("National name recognition",Math.round(s.fame),n.fame)}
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
// A missed filing is final for that election, even for a non-officeholder or a higher-office run.
const missedFiling=yr=>!!(G.me&&G.me.nr&&G.me.nr.missed&&G.me.nr.yr==yr);
function kindFor(yr){if(missedFiling(yr))return"none";let k=G.run;if(sitOut(yr)&&(k=="seat"||k=="none"))return"none";if(G.off==1&&govUpC(G.home,yr)&&k=="seat")k="gov";if(G.off==2&&yr%4==0&&k=="seat")k="pres";if((k=="gov"&&!govUpC(G.home,yr))||(k=="pres"&&yr%4!=0))k="seat";if(k=="ss"&&!seatUpC(G.home,"SS",yr,calSeatM("ss",yr)))k="seat";
 if(k=="seat"&&G.off>=1&&G.off<=2)return"none";if(k=="seat"&&G.off>=3&&!seatUp(G.off,yr))return"none";if(k=="seat"&&G.off==0&&!seatUp(0,yr))return"none";if(k=="seat"&&G.off<0&&!seatUpC(G.home,"SH",yr,calSeatM("seat",yr)))return"none";return k}
function ensureCamp(explicit){const yr=NEXTY();let k=kindFor(yr);if(k=="none"||!G.me){if(missedFiling(yr))G.run="none";campStaffEnd();G.camp=null;return}if(G.camp&&G.camp.yr==yr&&G.camp.k==k&&!G.camp.dead)return;campStaffEnd();if(eligP(k)){G.run=k=G.off==0||G.off<0?"seat":"none";if(k=="none"||eligP(k)){G.camp=null;G.run="none";return}}
 G.camp=buildContest(k,yr);const C=G.camp;crewRivalEnter(C);const s=cs(C,G.me);s.nid=cl(G.me.nid||fame(),4,97);wrSlate(C,s);s.cash=0;s.fav=cl(G.me.fav||0,-60,60);if(G.me.oo){s.gnd=cl(s.gnd+(G.me.oo.gnd||0),0,100);s.end=Math.min(3,s.end+(G.me.oo.end||0));G.me.oo.gnd=0;G.me.oo.end=0}G.me.eff=G.me.eff||{};C.hist=[];C.snap=null;C.fl=0;C.log.unshift({q:G.n.q,t:`you open a campaign for ${kn(contestOffice(C))}`});if(explicit)balFile(C);[...C.hop.D,...C.hop.R].forEach(c=>{if(c!==G.me&&c.out&&c.out.how=="defeated")C.log.push({q:G.n.q,t:`${c.nm}, who lost office in ${2027+Math.floor(c.out.q/4)}, is running again`})})}
// Returns the refusal reason (empty string when accepted) because render0() clears msg after showing the toast.
function setRun(k){const cur=G.camp,same=cur&&!cur.dead&&cur.k==k&&cur.yr==NEXTY()&&G.run==k;if(k!="none"){if(!OFC[k]){const why="Unknown office.";msg=why;render();return why}const a=avail(k,NEXTY());if(!a.ok){const why=a.why;msg=why;render();return why}}if(!same&&NEXTY()==Y0()&&(typeof filingOpen=="function"?!filingOpen():G.n.q%4>=1)&&k!="none"){const why="The filing deadline for this year’s election has passed.";msg=why;render();return why}if(k!="none"&&!legal(k).ok){const why=`You cannot run: ${legal(k).bar}.`;msg=why;render();return why}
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
// on pledges from the supporters who followed you. Those launch pledges keep the opening fund in the game's own units, so the difficulty of the climb does not change (documented simplification).
function committeeMove(a,b,cash){if(!a||!b||a.k==b.k&&a.ch==b.ch)return null;const ka=contestOffice(a),kb=contestOffice(b);if(ka==kb)return null;
 const fed=k=>k=="ush"||k=="uss"||k=="pres",same=fed(ka)==fed(kb);
 if(same){const f=mfac(ka,a.st)/mfac(kb,b.st),c=Math.min(cash,cash*f),from=mny(cash,ka,a.st),up=f<=1;
  // a smaller race cannot use all of a bigger committee's money (and a donor's gift limit caps what moves): the game never turns a fund into more game money, so the surplus stays with the old committee and goes back to its donors
  return{cash:c,note:`Your ${kn(ka)} committee's ${from} moves into a new committee for the ${kr(kb)} race. ${fed(ka)?"Federal committees may transfer funds between federal races.":"A state candidate may redesignate a campaign fund for another state office."} ${up?"The same money is a small start in a race this size.":`The new race costs less, so the committee keeps ${mny(c,kb,b.st)} of it and the surplus goes back to its donors.`}`}}
 return{cash,note:`A new campaign committee opens for the ${kr(kb)} race with ${mny(cash,kb,b.st)} in launch pledges from supporters who followed you. ${fed(kb)?"State campaign money cannot be used in a federal race, so your old committee closes and its money goes back to its donors.":"Federal campaign money cannot be used in a state race, so your old committee closes and its money goes back to its donors."}`}}
const rivals=C=>{const me=G.me,L=C.ph=="prim"?(me.aff=="I"?[]:C.hop[me.p].filter(x=>x!==me)):[C.nom.D,C.nom.R,C.ind].filter(x=>x&&x!==me&&(x.p!=me.p||x===C.nom[me.p]&&C.out));return L},mainOpp=C=>{const me=G.me;if(me.aff=="I"){const L=["D","R"].map(p=>C.ph=="prim"?cand(C,p):C.nom[p]).filter(x=>x&&x!==me);if(L.length<2)return L[0]||null;const v=pollOf(C).V||{};return(v.D||0)>=(v.R||0)?L[0]:L[1]}if(C.ph=="prim")return C.hop[me.p].filter(x=>x!==me).sort((a,b)=>pScore(C,b,me.p)-pScore(C,a,me.p))[0];return C.nom[me.p=="D"?"R":"D"]||C.nom[me.p=="D"?"R":"D"]};
// A stored campaign can predate the eligibility correction. Block spending
// immediately without changing the loaded save or historical results.
const barredCampaign=C=>C&&G.me.hy&&C.yr===NEXTY()&&chamberLimit(contestOffice(C),C.yr);
const inRace=C=>C&&!C.out&&!C.dead&&!barredCampaign(C)&&(C.ph=="prim"?C.hop[G.me.p].includes(G.me)||C.ind===G.me:(C.nom[G.me.p]===G.me||C.ind===G.me));
function snapTerms(C){const x=shareOf(C,{poll:1});return{sh:x.sh,t:Object.fromEntries(x.P.map(p=>[p[0],p[1]]))}}
function moved(C){if(!C.snap)return[];const n=snapTerms(C),s1=G.me.p=="D"?1:-1,o=[];for(const k in n.t){const d=(n.t[k]-(C.snap.t[k]||0))*s1;if(Math.abs(d)>=.15)o.push([k,d])}return o.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3)}
// Staff retain their age and name on payroll. Hiring does not consume election randomness.
function hqRecruit(r){
 const index=Object.keys(HQN).indexOf(r),id=7000000+G.n.q*8+index;
 const u=hs(id,31),start=r==="fld"?18:r==="com"?21:r==="pol"?24:28;
 const first=FN[Math.floor(hs(id,32)*FN.length)],last=LN[Math.floor(hs(id,33)*LN.length)];
 return bornAt({id,nm:first+" "+last,p:G.me.p,job:HQN[r][0]},start+Math.floor(u*18));
}
function hqStaffBio(r){
 const m=G.hqStaff&&G.hqStaff[r];
 return HQ()[r]&&m?`<p class="m">${esc(m.nm)} · age ${ageOf(m)}</p>`:"";
}
function hqQuote(r,C=G.camp){if(!Object.hasOwn(HQN,r))return null;const salary=Math.round(HQN[r][2]*Math.max(1,(FS[C&&C.ch?contestOffice(C):C?C.k:"seat"]||1)*.6)*1000)/1000;return{salary,hire:salary*2}}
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
function campTick(){const me=G.me,yr=Y0(),q=G.n.q;me.nid=cl((me.nid||fame())+(fame()-(me.nid||fame()))*.12,3,98);if(G.off>=0)me.hi=Math.max(me.hi||0,{0:0,3:1,4:1,5:2,1:2,2:3}[G.off]||0);
 if(G.cash<0)G.cash=0;ensureCamp();const C=G.camp;if(!C)return;
 const ey=C.yr==yr,qy=q%4,rel=q-(C.yr-2027)*4;if(rel>filQ(G.home,C.yr)&&rel<=3&&C.fl===0&&!C.dead){
  balDeadline(C);
  // Failed filing ends this campaign before polling, primaries or payroll.
  if(C.dead||G.camp!==C){if(missedFiling(C.yr))G.run="none";return}
 }
 C.mv=moved(C);C.snap=snapTerms(C);(C.hist??=[]).push([G.n.q,pollOf(C,C.k=="pres"?{st:G.home,dl:G.S[G.home].lean}:{}).sh]);if(C.hist.length>14)C.hist.shift();
 if(C.ph==="prim"&&inRace(C))endMarket(C);
 if(C.ph=="prim"&&rel==priQ(G.home,C.yr))primResolve(C);
 if(C.ph=="gen"&&ey&&qy==2)debateRun(C);
 aiAct(C,ey?[.12,.2,.28,.4][qy]:.05);campEvents(C);
 // staff are paid from campaign funds
 hqPay(C);
 for(const id in C.cs){const s=C.cs[id];s.ad*=.5;s.gnd*=.65;s.fav*=.85;precinctDecay(s,q)}
 decayStock(C)
 if(C.log.length>30)C.log.length=30}
// each state's advertising stock fades once per quarter, however many candidates there are
function decayStock(C){for(const a in C.sa)for(const p in C.sa[a])C.sa[a][p]*=.5}
function primResolve(C){const me=G.me,was=C.hop[me.p].includes(me);primStage(C);const p=me.p,pr=C.prim[p];
 if(was&&pr){const r=pr.rounds[pr.rounds.length-1],mine=[...pr.rounds].reverse().map(x=>x.res.find(y=>y.id==me.id)).find(Boolean)||{sh:0};
  if(C.nom[p]===me){C.log.unshift({q:G.n.q,t:`you win the ${PN(p)} nomination with ${f1(mine.sh)}%`});news(`${me.nm} wins the ${PN(p)} primary`,`${me.nm} defeats ${r.res.length-1} rival${r.res.length>2?"s":""} for the ${kn(contestOffice(C))} nomination, ${f1(mine.sh)}% to ${f1(r.res[0].id==me.id?(r.res[1]||{sh:0}).sh:r.res[0].sh)}%.`);me.fav=cl((me.fav||0)+2,-60,60);milestone("prim"+C.id,`Won the ${PN(p)} nomination for ${kn(contestOffice(C))}`)}
  else{const w=C.nom[p];C.out="primary";if(C===G.camp)campStaffEnd();C.log.unshift({q:G.n.q,t:`you lose the ${PN(p)} primary to ${w.nm}`});news(`${w.nm} defeats ${me.nm} in the ${PN(p)} primary`,`${w.nm} wins the nomination for ${kn(contestOffice(C))} with ${f1(r.res[0].sh)}%; you finish with ${f1(mine.sh)}%.${primLoss(C,p,w)}`);remember(w,"rival",-3,`you ran against them in the primary`,0);w.rv=1;
   if(hn(G.home.charCodeAt(0)*31+G.home.charCodeAt(1),5)<.6&&G.cash>=UNT(contestOffice(C),C.st)*2)post("camp",{key:"ind"+C.id,sub:"ind",t:"Run as an independent?",body:`You lost the ${PN(p)} nomination to ${w.nm}. State law lets a defeated primary candidate petition onto the November ballot, but your party will not forgive it.${C.ind&&C.ind!==me?` ${C.ind.nm} (${C.indN||"independent"}) already holds the independent line; if you petition, ${C.ind.nm} steps aside and you take it.`:""}`,why:"An independent has no party machine and splits the vote; it can cost your own party the seat.",opts:[{id:"yes",l:"Petition for the ballot"},{id:"no",l:"Concede and endorse"}],dl:1,pri:5})}}
 else if(!was)C.log.unshift({q:G.n.q,t:`the ${PN(p)} primary is won by ${(C.nom[p]||{}).nm}`});
 for(const pp of["D","R"])if(C.prim[pp]&&C.nom[pp]!==me&&C.seat&&C.seat!==me&&C.hop[pp].includes(C.seat)&&C.nom[pp]!==C.seat)C.log.unshift({q:G.n.q,t:`incumbent ${C.seat.nm} loses the ${PN(pp)} primary to ${C.nom[pp].nm}`})}
// The notice for a debate. A margin that rounds to 0.0 is a draw: nobody "took the debate by 0.0 points".
function debateNote(x,w,l,won,nominee,top,prep){const ax=Math.abs(x);
 if(ax<.05)return{t:"Debate night",body:`${w.nm} and ${l.nm} finished within a tenth of a point of spin of each other on ${top}. Commentators called it a draw.`};
 return{t:won?"You won the debate":nominee?"You lost the debate":"Debate night",body:`${w.nm} took the debate by ${f1(ax)} points of spin: ${won?`your preparation (${prep} session${prep==1?"":"s"}) and command of ${top} showed`:`${l.nm} was less ready on ${top}`}. Commentators ${ax>1.4?"called it decisive":"called it narrow"}.`}}
function debateRun(C){const me=G.me;C.debated=1;const pf=(c,s)=>(c.int-.5)*1.4+(c.P?(me.acc||[]).length*.12:.1)+s.prep*.6*(c.P&&HQ().com?1.3:1)+gs()*.9-(c.rsk>.7&&!(c.P&&HQ().mgr)?.2:0),D=C.nom.D,R=C.nom.R;if(!D||!R)return;
 const d=pf(D,cs(C,D)),r=pf(R,cs(C,R)),x=cl(d-r,-2.4,2.4);cs(C,D).deb=x/2;cs(C,R).deb=-x/2;const w=x>0?D:R,l=x>0?R:D,top=C.iss[0]?ISSN[C.iss[0].k]:"the economy";
 C.log.unshift({q:G.n.q,t:Math.abs(x)<.05?`debate: no clear winner; the exchange on ${top} was even`:`debate: ${w.nm} is judged the winner; the exchange on ${top} decided it`});
 if(inRace(C)){const won=(w===me);const dn=debateNote(x,w,l,won,C.nom[me.p]===me,top,cs(C,me).prep);post("camp",{key:"deb"+C.id,sub:"info",t:dn.t,body:dn.body,why:"Debates move undecided voters but rarely decide a race alone; preparation, your record and temperament matter.",opts:[{id:"ok",l:"Noted"}],dl:1});}}
// An issue moment: something happens in the district and an issue the player is not running on becomes the talk of the race. Chosen by hash, never by rnd(), so it changes
// no other seed; it only happens to a player who has chosen a message (C.msg), and it raises that issue's salience for everyone in the race.
function issueMoment(C){if(!C.msg||C.k=="pres"||C.ph!="gen"||!inRace(C)||(C.im||0)>=G.n.q-3||hn(C.hid.sd*13+C.id,G.n.q)>=.2)return;
 const ks=Object.keys(ISSN).filter(k=>k!=C.msg),k=ks[Math.floor(hn(C.hid.sd+G.n.q*7,C.id)*ks.length)],x=(C.iss||[]).find(y=>y.k==k);
 if(x)x.sal=Math.min(1.4,x.sal+.3);else C.iss.push({k,sal:.55});C.im=G.n.q;
 const o=msgOpts(C).find(y=>y.k==k),owner=o.own>.1?"your party's ground":o.own<-.1?"the other party's ground":"open ground",rec=o.n?`you can point to ${o.n} law${o.n>1?"s":""}`:o.e?"you have only effort to show":"you have nothing behind it";
 post("camp",{key:"iss"+C.id+":"+G.n.q,race:C.id,sub:"iss",k,t:`${ISSN[k].charAt(0).toUpperCase()+ISSN[k].slice(1)} becomes the story of the race`,body:`Events at home have put ${ISSN[k]} at the center of the race. It is ${owner}, and ${rec}. Your campaign is running on ${ISSN[C.msg]}. Switching now would cost some credibility (${o.gain>=0?"+":""}${f1(o.gain)} points net).`,why:"Voters weigh an issue by how much it matters in the race, who owns it and whose record backs it. A message you hold keeps its credibility; a pivot has to be worth the cost.",opts:[{id:"stay",l:"Stay on "+ISSN[C.msg]},{id:"pivot",l:"Pivot to "+ISSN[k]}],dl:1,pri:4})}
function campEvents(C){const me=G.me;try{issueMoment(C)}catch(e){}if(!inRace(C)||rnd()>.38)return;const opp=mainOpp(C);if(!opp)return;
 if(C.atk&&C.abs>=2){C.atk=0;post("camp",{key:"atk"+C.id+":"+G.n.q,race:C.id,opp:opp.id,sub:"atk",t:"Attack ad: “Where is "+me.nm.split(" ")[0]+"?”",body:`${opp.nm}'s campaign is running an ad about your ${C.abs} days away from the ${CHN[pch()||"SH"]} to campaign. It is ${weak(C,me)[0]>.5?"landing":"getting some traction"}.`,why:"Campaigning costs schedule slots; opponents notice when you miss work.",opts:[{id:"ad",l:"Answer with an ad buy"},{id:"town",l:"Explain it at a town hall (1 slot)"},{id:"ign",l:"Ignore it"}],dl:1,pri:4})}
 else if(rnd()<.4&&C.ph=="gen"){const g=GROUPS.filter(g=>G.grp[g[0]].rel>=10&&!(C.eg||[]).includes(g[0]))[0];if(g)post("camp",{key:"eg"+C.id+":"+g[0],race:C.id,sub:"eg",g:g[0],t:`${g[1]} offers its endorsement`,body:`The ${g[1]} will back you publicly and turn out members, and will expect to be heard on its issues afterwards.`,why:"Endorsements help with their members and signal viability, but you become associated with their agenda.",opts:[{id:"yes",l:"Accept"},{id:"no",l:"Politely decline"}],dl:2})}
 else if(opp&&(opp.sc||opp.rsk>.7)&&rnd()<.5){post("camp",{key:"gaf"+C.id+":"+G.n.q,race:C.id,opp:opp.id,sub:"gaf",t:`${opp.nm} stumbles`,body:`${opp.nm} ${opp.sc?"is dogged by new questions about an ethics probe":"made an off-hand remark that a tracker filmed"}. Your staff asks whether to go after it.`,why:"A contrast ad lands only when the weakness is real; otherwise voters see a cheap shot.",opts:[{id:"ad",l:"Run a contrast ad"},{id:"high",l:"Stay above it"}],dl:1})}}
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
 return Math.round(TIERS[it.sub==="atk"?1:0]*UNT(contestOffice(C),C.st)*(C.k==="pres"?totPop()*.12:1));
}
function campAct(it,oid){if(it.st!=="open")return;const C=G.camp,me=G.me,done=t=>{it.st="done";it.res=t;it.end=G.n.q};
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
  C.ind=me;C.indN="Independent";C.out=null;G.cash-=u;CHALL.flatMap(members).forEach(m=>{if(!m.P&&m.p==me.p)remember(m,"sw",-4*(.5+m.loy),"you ran against their party’s nominee",0)});C.log.unshift({q:G.n.q,t:"you petition onto the ballot as an independent"});news(`${me.nm} will run as an independent`,`After losing the primary, ${me.nm} qualified for the November ballot. Party officials are furious.`);done("You petitioned onto the ballot.")}else done("You conceded.")}
 else if(it.sub=="atk"&&C){
  if(oid=="ad"){G.cash-=ad;buyAds(C,me,ad,"nat");s.fav=cl(s.fav+3,-60,60);done("You answered with an ad.")}
  else if(oid=="town"){G.cap--;s.fav=cl(s.fav+3.5,-60,60);C.abs=Math.max(0,C.abs-1);done("A town hall softened the attack.")}
  else{s.fav=cl(s.fav-4,-60,60);done("You ignored it; it stuck.")}}
 else if(it.sub=="iss"&&C){if(oid=="pivot"){setMessage(it.k);done("You pivoted to "+ISSN[it.k]+".");return}done("You stayed on "+ISSN[C.msg]+"; voters saw a campaign that knows what it stands for.")}
 else if(it.sub=="eg"&&C){if(oid=="yes"){s.end=Math.min(3,s.end+.55);C.eg=(C.eg||[]).concat(it.g);G.grp[it.g].rel=cl(G.grp[it.g].rel+3,-100,100);done(`The ${GNAME(it.g)} endorsed you.`)}else done("You declined.")}
 else if(it.sub=="gaf"&&C){const opp=campaignMessageOpponent(it,C);if(oid=="ad"&&opp){G.cash-=ad;buyAds(C,me,ad,"nat");const r=hit(C,me,opp,.9*(1+.25*HQ().com));done(r.back?"The attack looked petty and cost you favorability.":"The ad landed.")}else{s.fav=cl(s.fav+1,-60,60);done("You stayed above it; voters noticed.")}}
   else if(it.sub=="info")done("Noted. The exchange is part of the campaign story now; its effect shows in the next poll.");
  else done("Noted.");render()}
// ---- player activities (every one costs money, schedule slots, or both)
const inC=()=>{const C=G.camp;if(!C||G.run=="none"){msg="Declare a campaign first.";render();return null}if(!inRace(C)){msg=barredCampaign(C)?"Your term limit prevents running for this seat.":"You are no longer in the race.";render();return null}return C};
const adAmt=(C,t,scope)=>Math.round(TIERS[t]*(C.k=="pres"?(scope&&scope!="nat"?UNT("pres",scope):totPop()*2.5*.3):UNT(contestOffice(C),C.st)));
const campSlot=C=>{if(G.cap<1){msg="Your schedule is full this quarter.";render();return false}G.cap--;if(pch()&&G.off>=0){C.abs++;}return true};
function campaignAdQuote(C,kind,t,scope,target){
 if(!["rec","att"].includes(kind)||!Number.isInteger(t)||t<0||t>=TIERS.length||
   (scope&&scope!=="nat"&&(C.k!=="pres"||!Object.hasOwn(G.S,scope))))return {reason:"Invalid ad buy."};
 const cost=adAmt(C,t,scope);
 const reason=!Number.isFinite(cost)||cost<=0?"Invalid ad buy.":
  kind==="att"&&!target?"There is no opponent to contrast yet. No money spent.":
  G.cash<cost?`That buy costs ${mny(cost)}; you have ${mny(Math.round(G.cash))}. Fundraise first.`:"";
 return {cost,reason};
}
// The effect of one ad buy on a campaign. adBuy applies it to the real race; adOutlook applies it to a copy.
function adEffect(C,kind,a,scope,target){const me=G.me,s=cs(C,me),u=buyAds(C,me,a,scope),th=theme(),mu=1+.25*HQ().com;let r=null;
 if(kind=="rec")s.fav=cl(s.fav+4*u*th.cred*mu*(C.k=="pres"&&scope&&scope!="nat"?.3:1),-60,60);else r=hit(C,me,target,u*mu);
 return{u,th,r}}
function adBuy(kind,t,scope){const C=inC();if(!C)return;
 const me=G.me,target=kind==="rec"?null:mainOpp(C),offer=campaignAdQuote(C,kind,t,scope,target);
 if(offer.reason){msg=offer.reason;return render()}
 const a=offer.cost;
 G.cash-=a;const e=adEffect(C,kind,a,scope,target),th=e.th;
 if(kind=="rec")msg=`Ad buy (${mny(a)}) built around ${th.t}${th.kind=="delivered"?", which voters can check":th.kind=="tried"?", though you have little to show for it yet":"; with no record behind it, it barely registers"}.`;
 else{const o=target,r=e.r;msg=r.back?`The contrast ad (${mny(a)}) backfired: voters saw no real weakness in ${o.nm}.`:`Contrast ad (${mny(a)}) on ${o.nm}'s weakness: ${r.w[1]||"their record"}.`}
 render()}
// Election day is the last tick of the election year: ads lose half their exposure and organization 35% on every tick before it.
const contestedPrimary=C=>C.ph==="prim"&&((C.hop||{})[G.me.p]||[]).includes(G.me)&&C.hop[G.me.p].length>1;
const quartersToElection=C=>Math.max(0,((C.yr-2027)*4+(contestedPrimary(C)?priQ(G.home,C.yr):3))-G.n.q);
// Read-only forecast of a purchase: the change in the player's vote share now (in a contested primary, the share of the primary vote), and what is left of it on the day voters decide.
// It works on a copy of the race, creates nobody, draws no random numbers and never touches G.
function campaignOutlook(C,buy){
 try{const me=G.me,opp=mainOpp(C),ids=[me.id,opp&&opp.id].filter(x=>x!=null);
  if(ids.some(id=>!C.cs[id]))return null;
  if(contestedPrimary(C)&&C.hop[me.p].some(c=>!C.cs[c.id]))return null;
  const mk=()=>{const X={...C,cs:{...C.cs},sa:C.sa?structuredClone(C.sa):C.sa};for(const id of ids)X.cs[id]=structuredClone(C.cs[id]);return X};
  const o=C.k=="pres"?{st:G.home,dl:G.S[G.home].lean,poll:1}:{poll:1},A=mk(),B=mk(),prim=contestedPrimary(C),sh=prim?(X=>primShares(X,X.hop[me.p],me.p)[me.id]):(X=>shareOf(X,o).sh);
  const b0=sh(A);buy(B);const now=sh(B)-b0;
  for(let i=0;i<quartersToElection(C);i++)for(const X of[A,B])for(const id of ids){const c=X.cs[id];c.ad*=.5;c.gnd*=.65;c.fav*=.85}
  return{now,fin:sh(B)-sh(A),prim}}catch(e){return null}}
function adOutlook(C,kind,t,scope,target){const q=campaignAdQuote(C,kind,t,scope,target);if(q.reason&&!/fundraise first/i.test(q.reason))return null;
 return campaignOutlook(C,X=>adEffect(X,kind,q.cost,scope,target))}
function fieldOutlook(C,t){const p=fieldOffer(C,cs(C,G.me),t);if(!(p.cost>0))return null;return campaignOutlook(C,X=>buyField(X,G.me,p.cost,HQ().fld?.4:0))}
const outlookShort=o=>o?`${o.now>=0?"+":""}${f1(o.now)} → ${o.fin>=0?"+":""}${f1(o.fin)}`:"";
const outlookTip=o=>o?` · Expected gain: ${o.now>=0?"+":""}${f1(o.now)} pts ${o.prim?"of the primary vote ":""}now, ${o.fin>=0?"+":""}${f1(o.fin)} by ${o.prim?"the primary":"election day"}; each further buy adds less.`:"";
// Read-only quote: marginal gain of buyField, including director and 100-point ceiling.
function fieldOffer(C,s,t){
 if(!s||!Number.isInteger(t)||t<0||t>=TIERS.length)return {cost:0,gain:0,after:s?.gnd||0,reason:"Invalid field purchase."};
 const cost=adAmt(C,t,"nat"),u=C.k==="pres"?cost/(2.5*totPop())*8:cost/UNT(contestOffice(C),C.st);
 const after=cl(s.gnd+22*u*(1+(G.hq?.fld?.4:0)),0,100),gain=after-s.gnd;
 const reason=!Number.isFinite(cost)||!Number.isFinite(gain)||cost<=0?"Invalid field purchase.":gain<=0?"Ground game already at capacity.":G.cash<cost?"Need "+balMon(cost-G.cash)+" more.":"";
 return {cost,gain,after,reason}
}
// The label gives the price and the forecast in poll points, the unit the player cares about; the ground-game score (out of 100) is in the tooltip.
const fieldOfferLabel=(p,o)=>mny(p.cost)+(o&&!p.reason?" · "+outlookShort(o)+" pts":"");
function fieldOfferButton(C,s,t){const p=fieldOffer(C,s,t);return `<button type="button" class="s" onclick="fieldBuy(${t})" ${p.reason?"disabled":""} title="${esc((p.reason||"Organization score +"+f1(p.gain)+", to "+f1(p.after)+" / 100")+(p.reason?"":outlookTip(fieldOutlook(C,t))))}">${fieldOfferLabel(p,fieldOutlook(C,t))}</button>`}
function fieldBuy(t){const C=inC();if(!C)return;const s=cs(C,G.me),p=fieldOffer(C,s,t);if(p.reason){msg=p.reason;return render()}G.cash-=p.cost;buyField(C,G.me,p.cost,HQ().fld?.4:0);msg=`Paid organizers (${mny(p.cost)}): +${f1(p.gain)} ground, now ${f1(s.gnd)} / 100. Organization decays each quarter.`;render()}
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
function appear(b){if(!["u","s","r"].includes(b))return;const C=inC();if(!C||!campSlot(C))return;const me=G.me,s=cs(C,me);s.pr[b]=cl(s.pr[b]+.4,0,1);s.nid=cl(s.nid+3,0,100);s.fav=cl(s.fav+1.5,-60,60);let t=`You spent a day with ${BLN[b]}.`;
 if(rnd()<.09+(me.rsk-.5)*.1-(HQ().mgr?.05:0)){s.fav=cl(s.fav-6,-60,60);t+=" A stray remark was clipped and circulated; it will cost you.";C.log.unshift({q:G.n.q,t:"a gaffe on the trail hurts you"})}msg=t;render()}
// a town hall takes up one concern of the district; how it goes depends on what you actually did about it
function outreach(){const C=inC();if(!C||!campSlot(C))return;const me=G.me,s=cs(C,me),dk=DK.find(x=>x.k==(me.dst&&me.dst.ar))||DK[1],n0=C.th||0,k=dk.pri[n0%dk.pri.length],nm=CATS[k],
  laws=(me.acc||[]).filter(a=>a.iss.includes(k)).length,filed=[...G.bills,...G.done].some(b=>b.sp.id==0&&!b.req&&bx(b).iss.has(k)),pledged=(G.plat||[]).includes(k),opp=mainOpp(C);let t,f;
 if(laws){f=4.5;s.nid=cl(s.nid+1,0,100);t=`The crowd in ${me.dst&&me.dst.nm||"the district"} wanted to talk about ${nm}. You could point to ${laws} law${laws>1?"s":""} you got passed, and it showed.`}
 else if(filed){f=2.5;t=`Voters pressed you on ${nm}. You had a bill moving but nothing enacted; they gave you credit for trying and said they would watch.`}
 else if(pledged){f=-2;pub("platform",-.4,`You were pressed on ${nm}, a platform promise, with nothing to show`);t=`Voters pressed you on ${nm}, which you promised to work on, and you had no bill and no result. It was an uncomfortable evening.`}
 else{f=1;t=`${nm[0].toUpperCase()+nm.slice(1)} dominated the questions. You had no record on it; you listened and took notes.`}
 C.th=n0+1;s.fav=cl(s.fav+f,-60,60);C.rev++;G.sal=G.sal||{};G.sal[k]=cl((G.sal[k]||0)+.4,0,3);
 if(f<=1&&opp&&opp!==me){cs(C,opp).fav=cl(cs(C,opp).fav+1.2,-60,60);t+=` ${opp.nm}’s campaign noticed and has started talking about it.`;C.log.unshift({q:G.n.q,t:`${opp.nm} attacks you on ${nm}`})}
 msg=t;render()}
// Field offices retain local coverage over the next two quarter changes.
// Only the player's candidate state carries this optional, per-race field.
function precinctPlan(C,s,b){
 const cost=Math.max(1,Math.round(adAmt(C,0,"nat")/2));
 const turns=Math.max(0,Math.min(2,(C.yr-2027)*4+3-G.n.q));
 const left=Math.max(0,(s.precinctUntil?.[b]||0)-G.n.q);
 const reason=left?"Team active":!turns?"Final quarter":G.cap<1?"Schedule full":G.cash<cost?"Short "+balMon(cost-G.cash):"";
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
 msg=`Your team reached ${BLN[b]} for ${balMon(p.cost)}. It will keep 85% of local coverage at each quarter change through ${qlab(G.n.q+p.turns)}.`;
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
function prepDebate(){const C=inC();if(!C)return;const why=debateClosed(C);if(why){msg=why;return render()}const s=cs(C,G.me);if(s.prep>=2){msg="Your team says you are as ready as you can be.";return render()}if(!campSlot(C))return;s.prep++;msg=`Debate preparation session ${s.prep} of 2 done.`;render()}
function endTargets(){const me=G.me,C=G.camp,available=id=>String(endBacking(C,id))!==String(me.id),out=[];if(G.gov&&!G.gov.P&&G.gov.p==me.p)out.push({id:G.gov.id,nm:G.gov.nm,t:"Governor",v:1.2});
 for(const c of CHALL){const l=G.ld[c];if(l){const m=who(l.maj==me.p?l.lead:l.min);if(m&&!m.P)out.push({id:m.id,nm:m.nm,t:`${CHN[c]} ${l.maj==me.p?LEADN[c]:"minority leader"}`,v:.8})}}
 CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p&&m.rel>=8&&available(m.id)&&!out.some(o=>o.id==m.id)).sort((a,b)=>b.rel-a.rel).slice(0,2).forEach(m=>out.push({id:m.id,nm:m.nm,t:"Colleague",v:.4}));return out.filter((o,i)=>available(o.id)&&out.findIndex(x=>x.id===o.id)===i).slice(0,5)}
// Same eligibility rule used by the visible endorsement prediction and actual request.
function endYes(m){const me=G.me;if(endRival(G.camp,m))return false;return m.rel>=15||(m.p==me.p&&m.rel>=3&&Math.abs(m.ideo-me.ideo)<.45&&!(m.fd==0))}
function endStatus(m){const rival=endRival(G.camp,m);return rival?"already endorsed "+rival.nm:endYes(m)?"would say yes":"unlikely to say yes yet"}
function endAskH(C,id){
 const m=who(id),free=m&&m.rel>=30,blocked=!m||endRival(C,m)||(!free&&G.cap<1);
 const label=free?"Ask · Free":"Ask · 1 slot";
 const hint=!m?"Unavailable":endRival(C,m)?"Already committed":!free&&G.cap<1?"Your schedule is full this quarter.":free?"A close ally needs no time on your schedule.":"A refusal can cool this relationship.";
 return '<button type="button" class="s" '+(blocked?"disabled":"")+' onclick="askEnd('+id+')" title="'+hint+'">'+label+'</button>'
}
function askEnd(id){const C=inC();if(!C)return;const m=who(id),me=G.me,s=cs(C,me),t=endTargets().find(x=>x.id==id);if(!m||!t)return;const rival=endRival(C,m);if(rival){msg=m.nm+" has already endorsed "+rival.nm+" in this race.";return render()}const free=m.rel>=30;if(!free&&!campSlot(C))return;
 const yes=endYes(m);if(yes){s.end=Math.min(3,s.end+t.v);s.el=(s.el||[]).concat(id);endLedger(C)[id]=me.id;remember(m,"help",2,"endorsed your campaign",0);msg=`${m.nm} endorses you (${t.t}).`}
 else{remember(m,"slight",-.8,"you asked for an endorsement they were unwilling to give",0);msg=`${m.nm} declines to endorse you${m.rel<0?"; the relationship is too strained":"; you have not given them enough reason yet"}.`}render()}
function hqHire(r,on){const C=G.camp,q=hqQuote(r,C);if(!q||!C||C.dead){msg="Staff changes require an active campaign.";return render()}
 // Older saves may still have staff after a loss. Permit free dismissal before the next tick.
 const live=inRace(C);if(on==null)on=!HQ()[r];if(on&&!live){msg="You are no longer in the race, so you cannot hire. You can release staff.";return render()}if(!!HQ()[r]===!!on)return render();if(!on){HQ()[r]=0;if(G.hqStaff)delete G.hqStaff[r];msg=`${HQN[r][0]} released. Quarterly payroll is now ${hqMoney(hqPayroll(C))}.`;return render()}if(G.cash+1e-9<q.hire){msg=`Hiring ${aAn(HQN[r][0])} ${HQN[r][0].toLowerCase()} costs ${hqMoney(q.hire)} up front and ${hqMoney(q.salary)} each quarter.`;return render()}G.cash=Math.max(0,G.cash-q.hire);HQ()[r]=1;if(typeof bornAt==="function")(G.hqStaff||(G.hqStaff={}))[r]=hqRecruit(r);msg=`${HQN[r][0]} hired for ${hqMoney(q.hire)}. Quarterly payroll is now ${hqMoney(hqPayroll(C))}.`;render()}
// One fundraising slot yields (12 + 0..18 + 1.2 per friendly colleague + group goodwill) x the office scale. r is the 0..1 draw: the real call passes rnd(), the Office forecast passes the average (.5) so it consumes nothing.
function fundOffice(){return G.camp?contestOffice(G.camp):"seat"}
function fundAmt(k,r){
 // Count directly. Relations can change between actions within the same quarter.
 let ally=0;
 for(const ch of CHALL)for(const m of members(ch))if(!m.P&&m.rel>20)ally++;
 const gs2=GROUPS.reduce((a,g)=>a+Math.max(0,G.grp[g[0]].rel)/25,0);return Math.round((12+r*18+ally*1.2+gs2)*FS[k]*(G.off<0?.7:1)*(G.n.pp==G.me.p&&k=="pres"?1.1:1)*(1+instLead().pts*.025))}
// The Office desk's election forecast (pure: reads state, draws no random numbers, changes nothing). A sitting official is a candidate by default, so the question is whether the money will be there on election day.
// Cost benchmark = the game's own "well funded" line (UNT x 8, in $k, see strengths()); rate = the average yield of one fundraising slot.
function electionPrep(){
 if(!G||!G.me||G.off<0)return null;
 const y0=seatYr(),k0=kindFor(y0);if(k0==="none"||!OFC[k0]||sitOut(y0))return null;
 const own=k0==="seat"||k0===(G.off===1?"gov":G.off===2?"pres":"-"),yr=own?y0:(calNext(k0)||y0),key=balKey(k0);
 const qs=(yr-2027)*4+3-G.n.q;if(qs<0||qs>6)return null;
 const C=G.camp;if(C&&C.dead)return null;
 let lg;try{lg=legal(k0)}catch(e){return null}if(lg&&!lg.ok&&lg.perm)return null;
 const well=Math.round((key==="pres"?2.5*totPop():UNT(key,G.home))*8),have=G.cash,per=Math.max(1,fundAmt(fundOffice(),.5)),short=Math.max(0,well-have);
 if(!short)return null;
 const fil=own&&yr===NEXTY()&&typeof filingOpen=="function"&&typeof filTxt=="function"?{open:filingOpen(),left:typeof filingLeft=="function"?filingLeft():null,txt:filTxt(G.home,yr)}:null;
 // Election resolves on entry into Q4. Only unspent slots count today.
 const perQ=slotMax(),available=qs>0?Math.max(0,G.cap)+(qs-1)*perQ:0;
 return{k:k0,key,yr,qs,well,have,per,slots:Math.ceil(short/per),perQ,available,day:elDay(yr),fil,bar:lg&&!lg.ok?lg.bar:"",name:officeFor(k0)?officeFor(k0).t:"your seat"}}
function fundRaise(){const C=G.camp,k=fundOffice(),a=fundAmt(k,rnd());G.cash+=a;if(C&&G.off>=0&&pch())C.abs+=0;return a}
// ---- the election itself
function npcRun(k,yr){const C=buildContest(k,yr,{npc:1});C.ph="prim";aiAct(C,.15);aiAct(C,.25);primStage(C);for(const c of[C.nom.D,C.nom.R])if(c)cs(C,c).deb=gs()*.5;aiAct(C,.3);blitz(C);resolve(C);return C}
// The contest was built when the campaign began; the incumbent it names can have left the seat since (resigned in scandal, been replaced). The seat belongs to whoever sits in it now, so a result retires,
// replaces or seats the real occupant and never someone who holds another seat. Returns the contest's seat. Pure apart from re-pointing C.seat.
function seatNow(C){const o=C.seat;if(!o||o.P||!C.ch)return o;const M=members(C.ch);if(M.indexOf(o)>=0)return o;const c=M.find(m=>!m.P&&m.st===o.st&&m.dist===o.dist&&m.cls===o.cls);if(c)C.seat=c;return C.seat}
function applyContest(C,out){const me=G.me,res=C.res,w=res.winner,pl=C.player,won=pl&&w===me,k=contestOffice(C),nm=KN[k];if(w&&w.p=="I")caucus(w,C);
 const losers=[C.nom.D,C.nom.R,C.ind].filter(c=>c&&c!==w&&!c.P);
 for(const c of[...C.hop.D,...C.hop.R,C.ind].filter(Boolean)){if(c.P)continue;const x=pool()[c.id];if(x&&x.out&&x.out.how=="candidate"&&c!==w)x.out={q:G.n.q,how:"defeated"};if(c===C.nom.D||c===C.nom.R||c===C.ind){if(c!==w)chron(c,`Lost the race for ${kl(k)}`)}}
 if(pl)endSettle(C,w);
 if(pl)for(const c of losers.concat(C.seat&&!C.seat.P&&C.seat!==w?[C.seat]:[]).concat(w&&!w.P&&!won?[w]:[]))if(c&&!c.P){remember(c,"rival",won?-7:-2,`you ${won?"defeated them":"ran against them"} for ${kn(k)}`,0);c.rv=1;c.rvq=G.n.q}
 if(["seat","ss","ush","uss"].includes(k)){seatNow(C);const M=members(C.ch),i=C.seat&&C.seat.P?M.findIndex(m=>m.P):M.indexOf(C.seat),sc=i>=0&&M[i]?M[i]:C.seat,s={st:sc&&sc.st,dist:sc&&sc.dist,cls:sc&&sc.cls,dl:sc&&sc.dl}; // the seat's own record (the player's contest seat is G.me, which carries no state or district)
 
  if(w===C.seat){if(!w.P){w.yrs+=2;w.sc=0}}
  else if(won){if(G.off==1&&G.gov&&G.gov.P)setExec("gov",mkExec("Governor",me.p,h0().lean),"resigned");/* a governor who wins a seat in Congress leaves the governorship: nobody holds two offices (the party fields a successor) */if(C.seat&&!C.seat.P)retire(C.seat,C.runs===false?"retired":"defeated",C.runs===false?`Left the ${CHN[C.ch]} seat open; ${me.nm} won it`:`Lost the ${CHN[C.ch]} seat to ${me.nm}`);if(C.ch=="SH"){const j=G.leg.indexOf(C.seat);if(j>=0)G.leg[j]=retainSeatClass(me,C.seat,"SH");G.off=0}else{seatPlayer(C.ch,C.seat);G.off=CHOFF[C.ch]}}
  else if(i>=0){if(C.seat.P)G.off=-1;else retire(C.seat,C.runs===false?"retired":"defeated",C.runs===false?`Left the ${CHN[C.ch]} seat open; ${w.nm} won it`:`Lost the ${CHN[C.ch]} seat to ${w.nm}`);
   // a candidate who already won a seat in the same year's chamber elections cannot hold two: the party fields a newcomer
   const lo=w&&!w.P&&chOf(w)&&chOf(w)!=C.ch&&w.mv!=Y0()?{ch:chOf(w)}:null; /* a state legislator who wins a higher seat leaves the lower one */seatIn(M,i,{w:w&&!w.P&&chOf(w)&&!lo?freshFor(C.ch,s.dl,w.p):w,from:lo},s,C.ch)}
  if(pl&&!won&&C.seat&&C.seat.P)G.off=-1}
 else{setExec(k,w&&w.P?me:w,"defeated");/* the office holds the player themself, never a partial copy: a copy diverged from the real record until the next load re-linked it (independent playtest 01) */
  if(pl){if(won){me.tm=G.off==(k=="gov"?1:2)?(me.tm||1)+1:1;if(k=="pres")me.pt=(me.pt||0)+1;if(k=="gov")me.gn=(me.gn||0)+1;G.off=k=="gov"?1:2}else if(G.off==(k=="gov"?1:2)){if(k=="gov")gzMark(me);G.off=-1}}
  else if(G.off==(k=="gov"?1:2)&&!(w&&w.P)){if(k=="gov")gzMark(me);G.off=-1}
  if(k=="pres"){const n=G.n,v=Object.fromEntries(Object.entries(res.st).map(x=>[x[0],x[1].V.D*100/(1-x[1].V.I||1)]));n.pp=res.w=="I"?(w.p):res.w;G.P={yr:C.yr,res:v,eD:res.ev.D,eR:res.ev.R,eI:res.ev.I,w:n.pp}}}
 if(pl&&won)refreshDist();
 if(pl){G.cash=0;G.me.nid=cs(C,me).nid;G.me.fav=0;G.me.acc=G.me.acc||[];if(won){milestone("won"+k+C.yr,`Won the ${kr(k)} race`);if(me.lost){milestone("back"+C.yr,`Comeback: back in office after ${me.lost} defeat${me.lost>1?"s":""}`);me.lost=0}}else{pchron(`Lost the ${C.yr} race for ${kl(k)}`);me.lost=(me.lost||0)+1}if(won)pchron(`Elected: ${kn(k)}, ${C.yr}`)}
 if(!pl){const D=C.nom.D,R=C.nom.R,pn=p=>{const x=C.prim&&C.prim[p],n=C.hop[p].length;if(!x||n<2)return"";const r=x.rounds[x.rounds.length-1];return`${C.nom[p].nm} won ${aAn(n)} ${n}-way ${PN(p)} primary`+(x.rounds.some(q=>q.drop)?` after ${x.rounds.filter(q=>q.drop).map(q=>who(q.drop[0]).nm).join(" and ")} withdrew`:"")},tag=c=>c?`${c.nm} (${c.p=="I"?"ind.":c.p}${c===C.seat?", incumbent":""})`:"";
  const cl=k=="pres"?res.close.slice(0,3):[],T=raceTerms(res.P||[],w.p=="D"?1:-1),pos=k=="pres"?[]:T.filter(x=>x[1]>0).slice(0,2),nmw=x=>(RW_WORD[x[0]]||x[0].toLowerCase()).replace(/\byour (views|campaign|advertising|field|name|debate|endorsements)/,"the candidate’s $1").replace("the voters’","the voters’"),pr=[pn("D"),pn("R")].filter(Boolean);
  const body=`${raceStory(C,res,true,false)} ${pr.length?pr.join("; ")+". ":""}${cl.length?`The closest states were ${rwList(cl)}. `:""}${pos.length?`${rwList(pos.map(nmw)).replace(/^./,m=>m.toUpperCase())} did the most for the winner.`:""}`.trim();
  const hd=k=="pres"?`${C.yr} presidential election: ${PN(w.p)} ${w.nm} wins with ${res.ev[w.p]||0} electoral votes`:`${w.nm} (${w.p}${w.ind?", independent":""}) wins the governorship`;const rk=`${C.yr}:${k}:${w.id!=null?w.id:w.nm}`;rwStore(rk,{yr:C.yr,won:true,who:w.nm,p:w.p,k,terms:(k=="pres"?[]:T).slice(0,8).map(x=>[x[0],Math.round(x[1]*10)/10])});
  out.push([hd,body,rk])}
 return won}
// Who got what, every total attributed to its candidate by name, the winner first. A presidential result never leads with the loser's electoral total.
function contestPopularShares(C,r){if(C.k!=="pres")return r.V||{};
 let d=0,rr=0,i=0,t=0;for(const id in r.st){const w=id==="DC"?.7:G.S[id].pop,V=r.st[id].V;d+=V.D*w;rr+=V.R*w;i+=(V.I||0)*w;t+=w}
 return{D:d/t,R:rr/t,I:i/t}}
function ctLine(C,r){const c=[[C.nom.D,"D"],[C.nom.R,"R"],...(C.ind?[[C.ind,"I"]]:[])].filter(x=>x[0]),pv=contestPopularShares(C,r);
 const rows=c.map(([m,p])=>({m,p,ev:C.k=="pres"?(r.ev&&r.ev[p])||0:0,pv:(pv[p]||0)*100}));rows.sort((a,b)=>C.k=="pres"?b.ev-a.ev||b.pv-a.pv:b.pv-a.pv);
 return rows.map(x=>`${x.m.nm} (${x.p=="I"?"independent":x.p}) ${C.k=="pres"?`${x.ev} electoral votes and `:""}${f1(x.pv)}% of the vote`).join("; ")}
const pchron=t=>{const m=G.me;m.car=m.car||[];m.car.push({q:G.n.q,t});if(m.car.length>12)m.car.shift()};
function campElection(yr,out,mood){if(yr>=2032&&G.rb==null&&G.rc==1&&typeof reapp2030=="function")reapp2030();(G.inbox||[]).forEach(i=>{if(i.k=="camp"&&i.st=="open"){i.st="expired";i.end=G.n.q}});const C=G.camp&&G.camp.yr==yr&&!G.camp.dead?G.camp:null,h=h0(),n=G.n,fm=m=>.6*((G.S[m.st]||h).mood)+.4*n.mood,sk=m=>!C||m!==C.seat,done={};
 if(C&&C.ph=="prim")primResolve(C);
 const hs=G.home,R={SH:chUpC(hs,"SH",yr)?chamberRace("SH",()=>mood,G.gov.p,m=>seatUpC(hs,"SH",yr,m)&&sk(m)):{t:{D:0,R:0},ev:[],ret:0,def:0,back:0,up:0,none:1}};if(chUpC(hs,"SS",yr)&&G.sen.length)R.SS=chamberRace("SS",()=>mood,G.gov.p,m=>seatUpC(hs,"SS",yr,m)&&sk(m));if(yr%2==0){R.USH=chamberRace("USH",fm,n.pp,sk);R.USS=chamberRace("USS",fm,n.pp,m=>m.cls==clsOf(yr)&&sk(m))}
 const ex=[];
 if(C){aiAct(C,.4);blitz(C);resolve(C);if(C.k=="gov"||C.k=="pres")done[C.k]=1}
 for(const k of[...(govUpC(hs,yr)?["gov"]:[]),...(yr%4==0?["pres"]:[])])if(!done[k]){const N=npcRun(k,yr);applyContest(N,out);ex.push(N)}
 let pt=null;if(C){const prevOff=G.off,won=applyContest(C,out),me=G.me;pt=won;const r=C.res,w=r.winner;
  const v=ctLine(C,r);
  const pv=contestPopularShares(C,r),mine=C.nom[me.p]===me||C.ind===me,sh=C.ind===me?pv.I*100:me.p=="D"?pv.D*100:pv.R*100;
  if(!won&&C.player&&typeof OFC!=="undefined"&&OFC[contestOffice(C)]){const ok=contestOffice(C),prim=!mine,pl=w.p=="D"?"D":w.p=="R"?"R":"ind.";
   moment("lose"+yr+ok,prim?"Lost the primary":"Lost the election",prim?"Out of the race":"Defeat",[["The result:",prim?`You were eliminated in the primary, so ${w.nm} (${pl}) won the ${kr(ok)} race in November.`:`${w.nm} (${pl}) won the ${kr(ok)} race. You finished with ${f1(sh)}% of the vote.`],["Your position:",G.off>=0?`You remain ${OFFN()}.`:"You are out of office."],["What stays with you:","Your record and your relationships carry on. The people you ran against remember the race."],["What next:",G.off>=0?"Keep working in your office. You can run again when the next filing opens.":"Open the Elections tab to see when you can run again, or build your standing from outside office."]])}
  if(won&&mine&&typeof OFC!=="undefined"&&OFC[contestOffice(C)]){const ok=contestOffice(C),oc=OFC[ok],again=prevOff===G.off&&G.off>=0;
   moment("office"+yr+ok,again?"Re-elected":"Won the election",OFFN(),[["Your office:",`${oc.t}: ${oc.el.charAt(0).toLowerCase()+oc.el.slice(1)}.`],["Your mandate:",`You won with ${f1(sh)}% of the vote.`],["Your term:",`${(typeof calTerm=="function"&&calTerm(G.home,ok))||oc.term}.`],["The oath:",ok=="pres"?"The oath is taken on January 20. The game starts your term at the turn of the year.":"Most officials take the oath in January; the game starts your term at the turn of the year."],["What you can do:",oc.pw.join(" ")],again?["What next:","Your record and your promises are on the table again; the next race starts from here."]:["What next:","Open the Office tab: answer your first letters, set your platform and see who leads the chamber and the committees."]])}
  const rkp=`${yr}:${contestOffice(C)}:${w.id!=null?w.id:w.nm}`;if(mine)rwStore(rkp,{yr,won:!!won,p:won?me.p:(w.p),k:contestOffice(C),share:Math.round(sh*10)/10,terms:raceTerms(r.P,me.p=="D"?1:-1).slice(0,8).map(x=>[x[0],Math.round(x[1]*10)/10])});
  out.push([won?`You win the ${kr(contestOffice(C))} race`:mine?`You lose the ${kr(contestOffice(C))} race`:`You are not on the November ballot`,mine?raceStory(C,r,won,true):`You lost the primary, so ${w.nm} won the seat in November. Result: ${v}.`,mine?rkp:undefined])}
 campStaffEnd();G.camp=null;G.en=mkNight(C,ex,R,yr,out);return R}
function mkNight(C,ex,R,yr,out){const en={yr,fr:[],sum:[],seen:0,t:0},c=C||ex.find(x=>x.k=="pres")||ex[0];if(!c||!c.res){en.none=1;return en}
 const r=c.res,mine=!!C&&c===C;en.k=contestOffice(c);en.title=`${yr} ${KN[en.k]} election`;en.pl=mine;en.D=r.D&&r.D.nm;en.R=r.R&&r.R.nm;en.I=r.I&&r.I.nm;en.w=r.winner.nm;en.wp=r.w;
 if(c.k=="pres"){const ids=ORDER_.filter(id=>r.st[id]),step=Math.ceil(ids.length/9);let ev={D:0,R:0,I:0};for(let i=0;i<ids.length;i+=step){const seg=ids.slice(i,i+step);seg.forEach(id=>{const e=r.st[id];evAdd(ev,e,id);});en.fr.push({ids:ids.slice(0,i+step),ev:{...ev},pct:Math.min(100,Math.round((i+step)/ids.length*100)),note:`${seg[seg.length-1]} reports.`})}
  en.res=Object.fromEntries(ids.map(id=>[id,{w:r.st[id].w,sh:r.st[id].sh}]));en.ev=r.ev;en.close=r.close}
 else{const ord=hn(c.id,3)<.5?["r","s","u"]:["u","s","r"],b=Object.fromEntries(r.bl.map(x=>[x.k,x]));const note={r:"Rural counties report first and lean Republican.",s:"Suburban counties report: the race tightens.",u:"Big-city precincts come in late."};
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
 const me=G.me,ind=c.ind===me,onBallot=mine&&(ind||c.nom[me.p]===me),poll=c.hist?.at(-1)?.[1];
 en.mine=mine;en.myShare=onBallot?(ind?pv.I:pv[me.p])*100:null;
 // The history stores the Democratic share. Presidential entries are home-state polls,
 // and a three-way race cannot infer Republican or independent support from that share.
 en.myPoll=onBallot&&c.k!=="pres"&&(me.p==="D"&&!ind||me.p==="R"&&!c.ind)&&Number.isFinite(poll)?(me.p==="D"?poll:100-poll):null;
 en.cons=consq(C,r);return en}
// The player's own result separates what the campaign controlled from circumstances, so a loss says what to change.
// Shown only after the race is decided; the terms are the published model terms, the hidden ones are not listed.
const CAMP_TERMS=["Name recognition","Favorability","Advertising","Ground game","Endorsements","Debate"];
function whyRace(P,s,won){
 const t=(P||[]).map(x=>[x[0],x[1]*s]).filter(x=>Math.abs(x[1])>=.05),camp=t.filter(x=>CAMP_TERMS.includes(x[0])),rest=t.filter(x=>!CAMP_TERMS.includes(x[0])).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3);
 if(!camp.length)return why(P||[],s);
 const net=camp.reduce((a,x)=>a+x[1],0),weak=camp.slice().sort((a,b)=>a[1]-b[1])[0],f=x=>`${x[0]} ${sg(x[1])}`;
 return `${rest.length?`Circumstances: ${rest.map(f).join(", ")}. `:""}Your campaign: ${camp.map(f).join(", ")}, ${sg(net)} in all (points, from your side).${!won&&weak[1]<0?` Your weakest lever was ${weak[0].toLowerCase()}.`:""}`}
// The front page tells the race as a newspaper would; the numbers behind it go to the small "Why you won" chart (G.rw, read by pressWhyH).
const RW_WORD={"Partisan lean":"the state’s partisan lean","Incumbency":"incumbency","Economic mood":"the mood of the economy","Ideology fit":"how closely your views match the voters’","Name recognition":"your name recognition","Favorability":"how voters regard you","Advertising":"your advertising","Ground game":"your field organization","Endorsements":"your endorsements","Debate":"your debate performance"};
const rwList=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
function rwStore(h,o){G.rwl=G.rwl||{};G.rwl[h]=o;const ks=Object.keys(G.rwl);while(ks.length>6)delete G.rwl[ks.shift()]}
function raceTerms(P,s){return (P||[]).map(x=>[x[0],x[1]*s]).filter(x=>Math.abs(x[1])>=.05).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))}
function raceStory(C,r,won,mine){
 const pv=contestPopularShares(C,r),c=[[C.nom.D,"D"],[C.nom.R,"R"],...(C.ind?[[C.ind,"I"]]:[])].filter(x=>x[0]),pt=p=>p=="I"?"independent":p;
 const rows=c.map(([m,p])=>({m,p,ev:C.k=="pres"?(r.ev&&r.ev[p])||0:0,pv:(pv[p]||0)*100})).sort((a,b)=>C.k=="pres"?b.ev-a.ev||b.pv-a.pv:b.pv-a.pv);
 // ranked-choice count (Alaska, Maine): the first-round leader can lose after the last-place candidate's ballots are redistributed
 const rv=C.k!="pres"&&r.w&&rows[0].p!==r.w&&typeof rcvOn=="function"&&rcvOn(C,C.st),ld=rows[0],w=rv?rows.find(x=>x.p==r.w)||rows[0]:rows[0],rest=rows.filter(x=>x!==w),off=kr(contestOffice(C));
 const you=x=>mine&&x.m===G.me,nmx=x=>you(x)?"You":`${x.m.nm} (${pt(x.p)})`,nmo=x=>you(x)?"you":`${x.m.nm} (${pt(x.p)})`;
 const top=rows.reduce((a,b)=>b.pv>a.pv?b:a),split=C.k=="pres"&&top!==w;
 let t=rv&&w!==ld?`${nmx(w)} won the ${off} race on ranked-choice transfers. ${nmx(ld)} led the first count with ${f1(ld.pv)}% but fell short of a majority, and once the last-place candidate's ballots were redistributed, ${nmo(w)} finished ahead. First-round results: ${rwList(rows.map(x=>`${nmo(x)} ${f1(x.pv)}%`))}.`:split?`${nmx(w)} won the ${off} race with ${w.ev} electoral votes, despite finishing second in the popular vote: ${f1(w.pv)}% to ${f1(top.pv)}% for ${nmo(top)}.`+(rest.filter(x=>x!==top).length?` Also on the ballot: ${rwList(rest.filter(x=>x!==top).map(x=>`${nmo(x)} at ${f1(x.pv)}%`))}.`:""):`${nmx(w)} won the ${off} race with ${f1(w.pv)}% of the vote${C.k=="pres"?` and ${w.ev} electoral votes`:""}`+(rest.length?`, ahead of ${rwList(rest.map(x=>`${nmo(x)} at ${f1(x.pv)}%`))}.`:".");
 if(r.tie)t+=" The count was exactly tied, and the winner was chosen by a drawing of lots, as the law of many states provides.";
 if(!mine)return t;
 const T=raceTerms(r.P,G.me.p=="D"?1:-1),pos=T.filter(x=>x[1]>0),neg=T.filter(x=>x[1]<0),nm=x=>RW_WORD[x[0]]||x[0].toLowerCase();
 if(won){if(pos.length)t+=` ${rwList(pos.slice(0,2).map(nm)).replace(/^./,m=>m.toUpperCase())} carried the campaign${neg.length?`, while ${nm(neg[0])} pulled the other way`:""}.`}
 else{if(neg.length)t+=` ${rwList(neg.slice(0,2).map(nm)).replace(/^./,m=>m.toUpperCase())} cost you the race${pos.length?`, even with ${nm(pos[0])} on your side`:""}.`}
 return t}
function consq(C,r){if(!C)return"";const me=G.me,w=r.winner,won=w===me,k=contestOffice(C),nx=NEXTY();
 if(won)return k=="pres"?"You won the presidency. The oath is taken on January 20; the game starts your term at the turn of the year, and Congress, the press and the world are now watching every decision you make.":`You won the election for ${OFFN()}. Most officials take the oath in January and the game starts your term at the turn of the year. The campaign account is spent; your donors expect to be heard, and your opponents will be back.`;
 const mine=C.nom[me.p]===me||C.ind===me;return `${mine?"You lost":"You were eliminated before November"}. ${G.off<0||(G.off!=1&&G.off!=2&&C.k!="seat"&&typeof seatUp==="function"&&seatUp(G.off,C.yr))?`Your record, relationships and name recognition carry into your next campaign. The next election is ${nx}: rebuild, raise money, and run again.`:`You keep your current office. ${w.nm} is the new face to watch.`}`}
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
 stopElectionPlayback();G.en.t=electionReportCursor(G.en);G.en.seen=1;tab="Elections";render();
}}
function electionReportStep(){
 const night=G&&G.en;
 if(!night||night.seen||electionReportCursor(night)>=night.fr.length)return;
 night.t=electionReportCursor(night)+1;
 if(night.t>=night.fr.length)stopElectionPlayback();
 render();
}
function enManual(){return (typeof ST!=="undefined"&&ST&&(ST.rm||!ST.fx))||(typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches)}
function enTimer(){
 const night=G&&G.en;
 if(reportNight!==night)stopElectionPlayback();
 if(!night||night.seen||enManual()||electionReportCursor(night)>=night.fr.length){stopElectionPlayback();return}
 if(ENT!=null||typeof setInterval!=="function")return;
 reportNight=night;
 const id=setInterval(()=>{
  if(ENT!==id)return;
  if(!G||G.en!==night||night.seen||enManual()){stopElectionPlayback();return}
  if(typeof document!=="undefined"&&document.hidden)return;
  const next=electionReportCursor(night)+1;
  electionPlayback.set(night,next);
  if(next>=night.fr.length)stopElectionPlayback();
  render();
 },1500);
 ENT=id;
}
// ---- calendar entries for an active campaign
function campCal(q){const C=G.camp;if(!C||C.dead)return[];const b=(C.yr-2027)*4,o=[];if(C.ph=="prim")o.push([b+priQ(G.home,C.yr),C.hop.D.length+C.hop.R.length>2?"Primary elections":"Nomination decided","prim"]);o.push([b+2,"General election debate","deb"]);if(C.ph=="prim"&&q<=b+filQ(G.home,C.yr))o.push([b+filQ(G.home,C.yr),"Filing deadline for this year’s election","file"]);return o.filter(x=>x[0]>=q)}
