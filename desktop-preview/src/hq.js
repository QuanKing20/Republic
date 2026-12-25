"use strict";
// Campaign headquarters (Elections tab), election night overlay, and former officials.
const pb2=p=>p=="I"?`<span class="pb pI">I</span>`:PB(p),shN=v=>f1(v)+"%",tg=(v,l)=>`<span class="tag" style="color:${v>0?"var(--ok)":"var(--no)"}">${esc(l)} ${v>0?"+":""}${f1(v)}</span>`;
function candH(C,c,o={}){const s=cs(C,c),w=weak(C,c),known=C.rev>0||HQ().pol||c.P,st=strengths(C,c);
 return`<button class="k s" onclick="openPro(${c.id})" style="display:flex;gap:11px;align-items:flex-start;margin-bottom:8px">${portrait(c,52)}<span style="min-width:0;flex:1"><b style="font:600 14px var(--sans)">${pb2(c.p)} ${esc(c.nm)}${C.seat===c?` <small class="m">incumbent</small>`:""}${c.pl?` <small class="m">${esc(c.pl)}</small>`:""}</b>
 <small class="m" style="display:block">${esc(c.job||"")}${c.st&&c.st!=G.home?", "+c.st:""} · ${(c.hi||0)>=2?"statewide figure":(c.yrs||0)>0?c.yrs+(c.yrs==1?" year":" years")+" in office":"political newcomer"}</small>
 <small style="display:block;margin-top:3px">Style: ${esc(STRAT[s.st])}. ${st.length?"Strengths: "+esc(st.join(", "))+".":""}</small>
 <small class="m" style="display:block">${known?(w[1]?"Weak point: "+esc(w[1])+".":"No obvious weakness."):"Weak point: unknown (hold town halls or hire a pollster)."}${o.prim?` Standing in the party: ${o.prim}`:""}</small></span></button>`}
function phaseH(C){if(!inRace(C))return"";const q=G.n.q,b=(C.yr-2027)*4,steps=[["Campaign",b-4],["Primary",b+1],["Debate",b+2],["Election",b+3]],cur=q>=b+3?3:q>=b+2?2:q>=b+1?1:0;
 return`<div class="phase">${steps.map((s,i)=>`<span class="${i<cur?"dn":i==cur?"on":""}">${s[0]}<small>${i==0?"now":qlab(s[1])}</small></span>`).join("")}</div>`}
// The primary as the player faces it: where you stand, who leads, and the measures that decide it (whyPrimary, contest.js).
function primH(C,me,pst,pwhy){const p=me.p,field=(C.hop[p]||[]).slice().sort((a,b)=>(pst[b.id]||0)-(pst[a.id]||0)),my=pst[me.id]||0,pc=v=>Number.isFinite(v)?v>0&&v<1?"<1%":f1(v)+"%":"—";
 const rows=field.map(c=>{const v=pst[c.id]||0;return `<div class="prr${c===me?" me":""}"><span class="prn">${pb2(c.p)} ${esc(c.nm)}${c===me?' <small class="m">you</small>':c===C.seat?' <small class="m">incumbent</small>':""}</span><span class="prb"><i style="width:${cl(v,0,100)}%"></i></span><b>${pc(v)}</b></div>`}).join("");
 const lead=field[0],gaps=pwhy&&pwhy.rows.length?pwhy.rows.map(r=>`<div class="prw"><span><b>${esc(r.label)}</b><small>${esc(r.help)}</small></span><b class="up">+${f1(r.gain)} pts</b></div>`).join(""):"";
 return `<div class="c pcard"><h3>${ic("people",14)} The primary <small class="m">— ${PN(p)} nomination, ${C.yr}</small></h3>
 <p class="m" style="margin-top:0">Your standing among ${PN(p)} primary voters. ${C.k=="pres"?"Delegates are decided round by round; ":"The nomination is decided in one round; "}this standing, not the general-election poll, is what you have to move.</p>
 ${rows}${lead?lead!==me?`<p class="m" style="margin:6px 0 0">${esc(lead.nm)} leads the field with ${pc(pst[lead.id]||0)}.${my>0&&my<1?" You are on the board, but not yet a threat.":""}</p>`:`<p class="m" style="margin:6px 0 0">${field.length<2?`No other candidate has filed in this primary. Nothing is decided until the votes are counted, so keep working the party.`:"You lead the field. Front-runners lose primaries when they stop working the party."}</p>`:""}
 ${gaps?`<h3 class="ch" style="margin-top:12px">Where the primary is decided</h3><p class="m" style="margin:2px 0 4px">Against <b>${esc(pwhy.lead.nm)}</b>, these are the largest differences the party weighs. Each figure is the share you would gain if you were level with them on that measure today.</p>${gaps}`:""}
 ${my<1?`<p class="m" style="margin-top:8px">Nothing here can be bought in a single quarter: recognition, organization and endorsements are built over several, and a challenger who does that becomes credible.</p>`:""}</div>`}
// Campaign strategy is a briefing, not a hidden difficulty adjustment. All actions use existing handlers.
function campaignBriefH(C,pwhy){
 const s=C.cs&&C.cs[G.me.id];if(!s||!inRace(C))return "";
 const q=G.n.q,b=(C.yr-2027)*4,primary=C.ph==="prim"&&C.ind!==G.me,limit=primary?b+1:b+3;
 const cost=adAmt(C,0,"nat"),gap=pwhy?.rows?.find(r=>["nid","fav","ad","gnd","end","party"].includes(r.k));
 const choices=[],add=(t,d,action,disabled=false)=>choices.push({t,d,action,disabled});
 if(G.cap>0&&G.cash<cost+ hqPayroll(C))add("Raise campaign funds","Reserve enough money for field work and staff payroll.","fund()");
 if(primary&&gap?.k==="gnd"||s.gnd<20){const p=fieldOffer(C,s,0);add("Strengthen field organization",`${mny(p.cost)} of paid organizers adds ${f1(p.gain)} points to your ground game now; 35% fades each quarter.`,"fieldBuy(0)",!!p.reason)}
 if(primary&&gap?.k==="end")add("Pursue endorsements","Open campaign activities to ask available political and community backers.","jumpCamp()");
 if(primary&&gap?.k==="ad")add("Buy record advertising","Exposure can improve recognition; it fades each quarter.","adBuy('rec',0)",G.cash<cost);
 if(!C.debated&&q<=b+2&&q>=b&&s.prep<2)add("Prepare for the debate","Each preparation session costs one schedule slot.","prepDebate()",G.cap<1);
 add("Meet voters",outreachDesc(C,1),"outreach()",G.cap<1);
 add("Review your campaign","Compare activities, staff costs, endorsements and the current race.","jumpCamp()");
 const categories={"Raise campaign funds":"Fundraising","Strengthen field organization":"Field organization","Pursue endorsements":"Endorsements","Buy record advertising":"Advertising","Prepare for the debate":"Debate preparation","Meet voters":"Voter outreach","Review your campaign":"Campaign overview"};
 const rows=choices.slice(0,4).map(x=>`<div class="career-task"><div><b>${esc(categories[x.t]||x.t)}</b><small>${esc(x.d)}</small></div><button class="s" data-action-kind="${x.action==="jumpCamp()"?"inspect":"commit"}" onclick="${x.action}" ${x.disabled?"disabled":""}>${esc(x.t)}</button></div>`).join("");
 return `<section class="c career-brief"><div class="career-brief-head"><div><small class="command-kicker">Campaign strategy · ${esc(qlab(q))}</small><h3>${primary?"Win the nomination":"Build a winning coalition"}</h3><p>${gap?"Largest actionable primary gap: "+esc(gap.label)+". ":""}${Math.max(0,limit-q)} quarter${Math.max(0,limit-q)===1?"":"s"} to the ${primary?"primary":"general election"}. These are suggestions, not guarantees.</p></div><div class="career-brief-stat"><b>${G.cap}</b><small>schedule slots</small><b>${esc(hqMoney(G.cash))}</b><small>campaign funds</small></div></div><div class="career-tasks">${rows}</div></section>`;
}
// After the polls close a race is a result, not an estimate. The count is the one the model
// already recorded: the winner, the shares, how each kind of area reported, and how far the
// last published poll was from the outcome. Nothing here is recomputed or invented.
function officialH(){const en=G.en;if(!en||en.none||!en.shares||!en.mine)return"";
 const BL={r:"Rural areas",s:"Suburban areas",u:"City precincts"},rk=en.k&&typeof KN!=="undefined"?KN[en.k]:"race",
 shares=[["D",en.shares.D],["R",en.shares.R],["I",en.shares.I]].filter(x=>Number.isFinite(x[1])&&x[1]>.0001),
 gap=Number.isFinite(en.myPoll)&&Number.isFinite(en.myShare)?en.myShare-en.myPoll:null,tot=en.bl?en.bl.reduce((a,b)=>a+(b.w||0),0):0;
 return`<section class="c official-result" aria-label="Official result"><header class="office-sec-head"><div><small class="command-kicker">Official result · ${esc(en.yr)} ${esc(rk)}</small><h2>${esc(en.w)} (${esc(en.wp)}) wins</h2><p class="office-desk-note">The count is final${en.fr&&en.fr.length?`, after ${en.fr.length} reporting batches`:""}. This is the result, not a projection.</p></div></header>
 <div class="official-shares">${shares.map(([p,v])=>`<div class="party-${p.toLowerCase()}"><small>${esc((en.names&&en.names[p])||PN(p))} (${p})</small><b>${f1(v*100)}%</b><span>${p===en.wp?"elected":""}</span></div>`).join("")}</div>
 ${gap!=null?`<p class="m">The last published poll before the vote had you at <b>${f1(en.myPoll)}%</b>; you finished at <b>${f1(en.myShare)}%</b> — ${Math.abs(gap)<1?"within a point of the polling":f1(Math.abs(gap))+" points "+(gap>0?"ahead of":"behind")+" the polling"}. Polls cannot see turnout, and turnout is what decided it.</p>`:""}
 ${en.bl?`<div class="official-areas">${en.bl.map(b=>`<div class="row n"><span>${esc(BL[b.k]||b.k)}</span><b>${f1(Number(b.D))}% Democratic${tot?` · ${Math.round(b.w/tot*100)}% of the vote`:""}</b></div>`).join("")}</div>`:""}
 <p style="margin:8px 0 0"><button class="s" onclick="G.en.seen=0;render()">Review the election night reporting</button></p></section>`}
function vE(){const C=G.camp,me=G.me,nx=NEXTY(),o=runOpts(nx),ap=(G.apH||[]).slice(-24),tr=theme(),h=HQ();
 const head=`${hqRetainedH(C)}${cdView()}${C&&!C.dead&&inRace(C)?`<div class="c">${phaseH(C)}</div>`:""}`;
 // A night that is over leads with its result, not with the office picker.
 if(!C)return`<div class="cols"><div>${officialH()}${grPetitionH()}${head}${ladderH()}<div class="c"><p class="m">${(()=>{const fl=typeof filingLeft==="function"?filingLeft():null,nr=G.me.nr&&G.me.nr.yr===nx;if(nr)return`You have decided to sit out the ${nx} election. That decision stands until the election is over; use the time to build your record and relationships.`;if(fl!=null&&fl>=0)return`You have not filed for the ${nx} election. Filing stays open for ${fl} more quarter${fl===1?"":"s"}, so you can still declare; until then, the time is for your record and relationships.`;return"You are not on the ballot this cycle. Use the time to build your record and relationships."})()}</p><button onclick="fund()"${G.cap<1?" disabled":""}>Fundraise <small>(a slot in your schedule)</small></button></div></div><div>${recordH()}${lastH()}</div></div>`;
 const pr=C.ph=="prim",inR=inRace(C),p=C.k=="pres"?null:pollOf(C),mine=C.nom[me.p],gp=C.k=="pres"?presPoll(C):null,s=cs(C,me),sh=C.k=="pres"?gp.nat:C.ind?100*(p.V[C.ind===me?"I":me.p]||0):cl(me.p=="D"?p.sh:100-p.sh,0,100),opp=mainOpp(C),pe=C.ind===me;
 const riv=pr?(pe?[cand(C,"D"),cand(C,"R")].filter(Boolean):C.hop[me.p].filter(x=>x!==me)):[C.nom.D,C.nom.R,C.ind].filter(x=>x&&x!==me);
 const pst=pr?primShares(C,C.hop[me.p],me.p):{},pwhy=pr&&inR&&!pe?whyPrimary(C,me.p):null;
 const locks=campaignSchedule(C,s),mv=(C.mv||[]).map(m=>`${esc(m[0])} ${m[1]>0?"+":""}${f1(m[1])}`).join(" · ");
 return`<div class="cols"><div>${head}${G.en&&G.en.mine&&G.en.yr===C.yr?officialH():""}${inR?campaignBriefH(C,pwhy):""}${pr&&inR&&!pe?primH(C,me,pst,pwhy):""}
 <div class="c"><h3>${ic("chart",14)} ${C.k=="pres"?"National race":"The race"}${C.dead?" (over)":""}</h3>${!inR?`<p class="m"><b>${C.out=="primary"?"You lost the primary.":"You are not on the November ballot."}</b> ${C.nom[me.p]?`${esc(C.nom[me.p].nm)} carries your party.`:""}</p>`:`<div class="row"><div><small class="m">${C.k=="pres"?(C.ind?"Projected electoral votes · three-way model":"Projected: your party’s electoral votes"):C.ind?"Three-way decided-voter model estimate":pr?"If you win the nomination: polling against the likely opponent":"Polling estimate"}</small><b class="big">${C.k=="pres"?gp.ev+" EV":shN(sh)}</b><small class="m">${C.k=="pres"?`${gp.tossups} in toss-up states · 270 to win`:C.ind?"Three-way model · not a published poll":`±${f1(p.moe)} points · two-party vote`}</small></div>${gauge(C.k=="pres"?gp.ev:sh,C.k=="pres"?538:100,pr?"General-election polling estimate, if you win the nomination":C.ind?"Three-way general-election model estimate":"Polling estimate",(C.k=="pres"?gp.ev>=270:C.ind?sh>=100*Math.max(...Object.entries(p.V).filter(([k])=>k!==(pe?"I":me.p)).map(([,v])=>v)):sh>=50)?"var(--ok)":"var(--no)")}</div>
 ${!C.ind&&C.hist?.length>1?lineChart([{n:"Polling",c:"var(--br)",d:C.hist.map(x=>me.p=="D"?x[1]:100-x[1])}],{min:30,max:70,h:120,labels:C.hist.map(x=>qlab(x[0])),title:"Polling trend"}):""}
 <p class="m">${!C.ind?(mv?`Since last quarter: ${mv}.`:"Little has moved since last quarter."):""} ${C.ind?"See Poll Watch for all candidates and undecided voters.":esc(why((C.k=="pres"?shareOf(C,{st:G.home,dl:G.S[G.home].lean,poll:1}):p).P,me.p=="D"?1:-1))}</p><p class="m"><small>Polls carry a margin of error and cannot see everything: turnout and late deciders only show on election night.</small></p>`}</div>
 ${C.ind&&C.ind!==me?`<div class="c"><h3>Third-party candidate</h3>${candH(C,C.ind)}<small class="m">An independent splits the vote${C.ind.ideo*(me.p=="D"?-1:1)>0?" against your party’s side":""}.</small></div>`:""}
 ${C.prim&&C.prim[me.p]?`<div class="c"><h3>${PN(me.p)} primary result</h3>${C.prim[me.p].rounds.map(r=>`<div class="n"><small class="m">${esc(r.n)}</small> ${r.res.map(x=>`${esc((who(x.id)||{nm:"?"}).nm)} ${f1(x.sh)}%`).join(" · ")}${r.drop?` <small class="m">(${esc((who(r.drop[0])||{nm:""}).nm)} withdraws)</small>`:""}</div>`).join("")}</div>`:""}
 <div class="c"><h3>${ic("people",14)} ${pr&&!pe?"Your rivals for the nomination":"Your opponents"}</h3>${riv.length?riv.map(c=>candH(C,c,{prim:pr&&Number.isFinite(pst[c.id])?f1(pst[c.id])+"%":""})).join(""):`<p class="m">No named opponent yet; the field settles after the primary.</p>`}</div>
 ${inR?`<div class="c" id="campaign"><h3>${ic("coin",14)} Campaign activities <small class="m">— ${mny(Math.round(G.cash))} in hand · ${G.cap} slot${G.cap==1?"":"s"} left</small></h3>
 <p class="m">Money buys exposure that fades each quarter; time in the field builds lasting standing but takes you away from your office${C.abs?` (${C.abs} campaign day${C.abs>1?"s":""} so far)`:""}. Your message: <b>${esc(tr.t)}</b> <small>(${tr.kind=="delivered"?"you delivered it":tr.kind=="tried"?"you only tried":"nothing behind it"})</small>.</p>
 <div class="g" style="grid-template-columns:repeat(auto-fill,minmax(215px,1fr))">
 <div class="k"><b>Fundraise</b><small class="m" style="display:block">A slot of calls and dinners. ${rushHint()}</small><button onclick="fund()"${locks.slot}>Raise money</button></div>
 <div class="k"><b>Record ads</b><small class="m" style="display:block">Build favorability on your record. Half of the exposure fades each quarter. Buttons show points gained now → on election day.</small>${[0,1,2].map(t=>campaignAdButton(C,"rec",t,opp)).join(" ")}</div>
 <div class="k"><b>Contrast ads</b><small class="m" style="display:block">Hit ${opp?esc(opp.nm.split(" ")[1]||opp.nm):"your opponent"}’s weak point; backfires if there is none.</small>${[0,1,2].map(t=>campaignAdButton(C,"att",t,opp)).join(" ")}</div>
 <div class="k"><b>Field organization</b><small class="m" style="display:block">Immediate ground points; 35% fades each quarter, so late money counts most.</small>${[0,1,2].map(t=>fieldOfferButton(C,s,t)).join(" ")}</div>
 <div class="k"><b>Appearances</b><small class="m" style="display:block">A day on the trail (1 slot).</small>${["u","s","r"].map(b=>`<button class="s" onclick="appear('${b}')"${locks.slot}>${b=="u"?"City":b=="s"?"Suburbs":"Rural"} <span class="trail-coverage">${Math.round(s.pr[b]*100)}%</span></button>`).join(" ")}</div>
 <div class="k"><b>Town halls</b><small class="m" style="display:block">${esc(outreachDesc(C))}</small><button class="s" onclick="outreach()"${locks.slot}>Hold town halls</button></div>
 <div class="k"><b>Debate preparation</b><small class="m" style="display:block">${s.prep}/2 sessions (1 slot each).</small><button class="s" onclick="prepDebate()"${locks.debate}>Prepare</button></div></div>
 <h3 class="ch" style="margin-top:14px">Endorsements <small class="m">(${f1(s.end)} points banked)</small></h3>${endTargets().map(t=>`<div class="row n"><span><b>${esc(t.nm)}</b> <small class="m">${esc(t.t)} · ${esc((m=>m?relLbl(m)+" · "+endStatus(m):"")(who(t.id)))}</small></span>${endAskH(C,t.id)}</div>`).join("")||"<small class='m'>No one else to ask right now.</small>"}
 ${hqStaffH(C)}
 ${C.k=="pres"&&gp?`<h3 class="ch" style="margin-top:14px">Battleground states <small class="m">(${C.ind?"your decided-voter model share":"your party’s polling"})</small></h3>${gp.close.map(x=>`<div class="row n"><span><b>${esc(sn(x[0]))}</b> <small class="m">${f1(C.ind?x[1]:me.p=="D"?x[1]:100-x[1])}% · ${G.S[x[0]]?ev(G.S[x[0]]):3} EV</small></span><span>${campaignAdButton(C,"rec",1,opp,x[0],"Ads ")} ${campaignAdButton(C,"att",0,opp,x[0],"Attack ")}</span></div>`).join("")}`:""}</div>`:""}
 ${C.log.length?`<div class="c"><h3>Campaign log</h3>${C.log.slice(0,8).map(l=>`<div class="n"><small class="m">${qlab(l.q)}</small> ${esc(l.t)}</div>`).join("")}</div>`:""}
 </div><div>${ladderH()}${recordH()}${ap.length>1?`<div class="c"><h3>${ic("chart",14)} Your approval ${hp("appr")}</h3>${lineChart([{n:"Approval",c:"var(--br)",d:ap}],{min:0,max:100,area:1,labels:ap.map((_,i)=>qlab(G.n.q-ap.length+1+i)),title:"Approval over time"})}</div>`:``}${lastH()}</div></div>`}
function presPoll(C){
 const side=C.ind===G.me?"I":G.me.p,rows=[],st={},states={};
 let votes=0,tossups=0,total=0;
 for(const id of [...Object.keys(G.S).filter(id=>id!=="DC"),"DC"]){
  const dc=id==="DC",dl=dc?78:G.S[id].lean,n=dc?3:ev(G.S[id]);
  const race=C.ind?shareOf(C,{st:id,dl,poll:1}):pollOf(C,{st:id,dl});
  const V=race.V;
  st[id]={V};
  total+=n;
  if(C.ind){
   const sh=V[side]*100,margin=sh-100*Math.max(...Object.entries(V).filter(([key])=>key!==side).map(([,v])=>v));
   const won=winP(V)===side;
   if(won)votes+=n;
   if(Math.abs(margin)<5)tossups+=n;
   if(!dc){states[id]={id,sh,mg:margin,win:won,ev:n};rows.push([id,sh,margin,won])}
  }else{
   if((race.sh>50)===(side==="D"))votes+=n;
   if(Math.abs(race.sh-50)<2.5)tossups+=n;
   if(!dc){
    const sh=side==="D"?race.sh:100-race.sh;
    states[id]={id,sh,mg:2*sh-100,win:(race.sh>50)===(side==="D"),ev:n};
    rows.push([id,race.sh])
   }
  }
 }
 // The national share uses decided voters and population weights, as on Poll Watch.
 const nat=100*contestPopularShares(C,{st})[side];
 const gap=x=>Math.abs(C.ind?x[2]:x[1]-50);
 return {ev:votes,total,majority:ecMaj(total),tossups,nat,states,close:rows.sort((a,b)=>gap(a)-gap(b)).slice(0,8)};
}
function campaignLock(why){
 return why?` disabled title="${esc(why)}"`:"";
}
function campaignAdButton(C,kind,t,opp,scope="nat",label=""){
 const q=campaignAdQuote(C,kind,t,scope,opp);
 const stateArg=scope==="nat"?"":",'"+scope+"'";
 const after=G.cash-q.cost;
 const tip=(q.reason||`Funds after purchase: ${hqMoney(after)}`+(after+1e-9<hqPayroll(C)?" · Below quarterly payroll":""))+outlookTip(adOutlook(C,kind,t,scope,opp));
 return `<button type="button" class="s" onclick="adBuy('${kind}',${t}${stateArg})" title="${esc(tip)}" ${q.reason?"disabled":""}>${label}${mny(q.cost)}${q.reason?"":" · "+outlookShort(adOutlook(C,kind,t,scope,opp))+" pts"}</button>`;
}
function campaignSchedule(C,s){
 const full=G.cap<1?"No schedule slots left this quarter.":"";
 return {slot:campaignLock(full),debate:campaignLock(debateClosed(C)||(s.prep>=2?"Both sessions completed.":full))};
}
function hqForecastH(C,plan=hqPlan(C)){
 if(!plan.departing.length)return "";
 return `<div class="payroll-alert" role="status"><b>${hqMoney(plan.shortfall)} short of payroll</b><p>At current funds, ${plan.departing.map(r=>esc(HQN[r][0])).join(", ")} would leave. The remaining payroll would cost ${hqMoney(plan.paid)}, leaving ${hqMoney(plan.remaining)}.</p></div>`;
}
function hqRetainedH(C){
 if(!C||C.dead||inRace(C))return "";
 const plan=hqPlan(C);
 if(!plan.roles.length)return "";
 return `<section class="c payroll-retained" aria-label="Retained campaign staff">
  <h3>Campaign payroll ended</h3>
  <p>No further salaries are due. Remaining staff will leave automatically when you advance. You can also release them now for free.</p>
  ${plan.roles.map(r=>`<div class="payroll-row"><span><b>${esc(HQN[r][0])}</b><small>No salary due</small></span>
   <button class="s" type="button" aria-label="Release ${esc(HQN[r][0])}" onclick="hqHire('${r}',false)">Release</button></div>`).join("")}
 </section>`;
}
function hqStaffH(C){const payroll=hqPayroll(C),funds=G.cash;return`<h3 class="ch" style="margin-top:14px">Campaign headquarters</h3><div class="hq-finances"><div><small class="m">Campaign funds available</small><b>${hqMoney(funds)}</b></div><div><small class="m">Quarterly payroll</small><b>${hqMoney(payroll)}</b></div><div><small class="m">Annualized payroll</small><b>${hqMoney(payroll*4)}</b></div></div><p class="m">Hiring costs are one-time charges. Salaries are separate recurring charges each quarter. ${payroll?`Current funds cover ${Math.floor(funds/payroll)} full payroll quarter${Math.floor(funds/payroll)==1?"":"s"} before other campaign expenses.`:"No recurring staff expenses yet."} Unaffordable staff leave.</p>${hqForecastH(C)}<div class="g" style="grid-template-columns:repeat(auto-fill,minmax(215px,1fr))">${Object.keys(HQN).map(r=>{const q=hqQuote(r,C),on=!!HQ()[r],after=payroll+(on?0:q.salary),can=funds+1e-9>=q.hire;return`<div class="k hq-role"><b>${esc(HQN[r][0])}</b>${on?'<span class="tag" style="color:var(--ok)">On staff</span>':""}<p class="m">${esc(HQN[r][1])}</p>${hqStaffBio(r)}<dl><dt>One-time hiring cost</dt><dd>${hqMoney(q.hire)}</dd><dt>Salary per quarter</dt><dd>${hqMoney(q.salary)}</dd>${on?"":`<dt>Funds after hiring</dt><dd>${can?hqMoney(funds-q.hire):"Insufficient funds"}</dd><dt>New quarterly payroll</dt><dd>${hqMoney(after)}</dd>`}</dl><button class="s" onclick="hqHire('${r}',${!on})" ${!on&&!can?"disabled":""}>${on?"Let go":"Hire — "+hqMoney(q.hire)}</button>${!on&&!can?`<small class="m">Requires ${hqMoney(q.hire-funds)} more in campaign funds.</small>`:!on&&funds-q.hire<after?'<small class="dn">Funds remaining would not cover the next payroll.</small>':""}</div>`}).join("")}</div>`}
const RECORD_ISS={edu:"Education",hlt:"Healthcare",inf:"Roads and Infrastructure",hou:"Housing Costs",wel:"Poverty and Welfare",jobs:"Jobs",tax:"Taxes"};
function recordH(){const me=G.me,acc=me.acc||[],pm=promises(),eff=Object.keys(me.eff||{}).filter(k=>!acc.some(a=>a.iss.includes(k))),first=G.off<0&&!!me.cit&&!me.held;
 return`<div class="c"><h3>${ic("laws",14)} The record you run on</h3><p class="m" style="margin-top:0">${first?"You have not held office yet. Your platform describes what you intend to work on if elected.":"Voters judge your commitments alongside your legislative and public-service record."}</p>
 ${acc.length?acc.slice(-5).reverse().map(a=>`<div class="n"><small class="up">Enacted</small> ${esc(a.t)} <small class="m">${qlab(a.q)}</small></div>`).join(""):`<div class="n"><small class="m">No laws enacted yet.</small></div>`}
 ${eff.length?`<div class="n"><small class="m">Legislative efforts:</small> bills on ${esc(eff.map(k=>ISSN[k]||k).join(", "))} that never became law</div>`:""}
 ${pm.length?`<h3 class="ch" style="margin-top:10px">Platform promises</h3>${pm.map(x=>{const a=first?null:agendaOf(x.k),status=x.st=="delivered"||a&&a.t=="Delivered"?"Fulfilled":first?"Campaign Commitment":a&&a.t=="In progress"?"In Progress":x.st=="tried"||a&&a.t=="Stalled"?"Not Yet Enacted":"Not Yet Addressed";return`<div class="row n"><b>${esc(RECORD_ISS[x.k]||CATS[x.k]||x.k)}</b><small class="${status=="Fulfilled"?"up":"m"}">${status}</small></div>`}).join("")}`:""}
 <small class="m">Name recognition ${Math.round(pwNid())}%${pwJob()?` · job approval ${appr()}%`:""}</small>${(G.snap||[]).length?`<div class="n"><b>Results of your latest law</b>${policyOutcomeH(G.snap.at(-1),true)}<button class="s" onclick="tab='Laws';render()">Review your laws in practice</button></div>`:""}</div>`}
function chamberLadder(){const ch=pch();if(!ch||G.off<0||!G.ld[ch])return"";const M=members(ch),p=G.me.p,ld=G.ld[ch],sc=leadSc(M,p),cau=M.filter(m=>m.p==p).sort((a,b)=>sc(b)-sc(a)||a.id-b.id),me=M.find(m=>m.P),rk=cau.indexOf(me)+1,maj=ld.maj==p,lead=who(maj?ld.lead:ld.min);
 return`<h3 class="ch" style="margin:12px 0 4px">Inside the ${CHN[ch]}</h3><p class="m" style="margin:0">${ld.lead==0||ld.min==0?`<b>You lead your caucus.</b> `:`You rank <b>#${rk}</b> of ${cau.length} in your caucus for ${maj?LEADN[ch]:"minority leader"} (now ${esc(lead.nm)}). Rank rises with years served, ambition, being close to your caucus’s center and the goodwill of its members.`}</p>${leadStandH(ch)}${G.cm[ch].filter(c=>c.chair==0||c.rank==0).map(c=>`<div class="n"><small class="up">YOU</small> ${c.chair==0?"Chair":"Ranking member"}, ${esc(c.nm)}</div>`).join("")||"<small class='m'>No committee leadership yet; seniority and goodwill earn it.</small>"}`}
function leadStandH(ch){const st=typeof mdLeadStanding=="function"?mdLeadStanding(ch):null;if(!st)return"";const w=st.T.slice().sort((x,y)=>Math.abs(y[1])-Math.abs(x[1])).slice(1,3).map(t=>`${esc(t[0].toLowerCase())} (${msign(t[1])}${Math.abs(t[1])})`).join("; ");return`<p class="m" style="margin:4px 0 0"><b>${esc(LEADN[ch])} ${esc(st.L.nm)}:</b> ${st.s>.35?"secure":st.s>0?"under some pressure":"vulnerable to a challenge"}${w?` — ${w}.`:"."}</p>`}
// A player without a chamber has no standing to show; an empty bordered card is not an answer.
function ladderH(){const x=chamberLadder();return x?`<div class="c">${x}</div>`:""}
function lastH(){return`${(G.E||[]).map(e=>`<div class="c"><h3>${esc(e[0])}</h3><p class="m">${esc(e[1])}</p></div>`).join("")}
 ${G.P?`<div class="c"><h3>${ic("flag",14)} ${G.P.yr} Electoral College: Democrats ${G.P.eD}, Republicans ${G.P.eR}${G.P.eI?`, independent ${G.P.eI}`:""}</h3>${usMap({small:1,fill:id=>G.P.res[id]!=null?col((G.P.res[id]-50)*2,"lean"):"var(--un)",home:G.home,tip:id=>G.P.res[id]!=null?`${sn(id)}: Democratic ${f1(G.P.res[id])}%`:sn(id)})}</div>`:`<div class="c"><h3>${ic("flag",14)} Where the votes are</h3>${usMap({small:1,fill:id=>col(G.S[id]?G.S[id].lean:0,"lean"),home:G.home,tip:id=>G.S[id]?`${sn(id)}: ${G.S[id].lean>0?"D+":"R+"}${Math.abs(Math.round(G.S[id].lean))}`:sn(id)})}<p class="m">Partisan lean by state. After a presidential election this becomes the Electoral College map.</p></div>`}`}
// ---- election night
function nightH(){const en=G.en;if(!en||en.seen||en.none)return"";enTimer();const T=Math.min(electionReportCursor(en),en.fr.length),fin=T>=en.fr.length,f=T>0?en.fr[T-1]:{pct:0},pres=en.k=="pres",nm=(c,p)=>c||PN(p);
 let body,callFeed="";
 if(pres){const ev=fin?en.ev:(f.ev||{D:0,R:0,I:0}),seen=new Set(fin?Object.keys(en.res):f.ids||[]),prev=new Set(T>1?en.fr[T-2].ids||[]:[]),fresh=[...seen].filter(id=>!prev.has(id)&&en.res[id]);
  callFeed=`<div class="broadcast-calls"><h3>${fin?"Final reporting batch":"Latest state calls"}</h3><div class="broadcast-call-list">${fresh.map(id=>`<div class="broadcast-call party-${en.res[id].w==="D"?"d":en.res[id].w==="R"?"r":"i"}"><span>${esc(sn(id)||id)}</span><b>${esc(en.res[id].w)} · ${id==="DC"?3:ev_(G.S[id])} EV</b></div>`).join("")||`<span class="m">Awaiting reports</span>`}</div></div>`;
  body=`<div class="election-scoreboard"><div class="election-score dem"><small>${esc(nm(en.D,"D"))}</small><strong>${ev.D}</strong><span>Electoral votes · D</span></div><div class="election-target"><small>Electoral College</small><b>270 to win</b><small>${Math.max(0,538-ev.D-ev.R-(ev.I||0))} uncalled EV</small>${ev.I?`<small>Independent: ${ev.I} EV</small>`:""}</div><div class="election-score rep"><small>${esc(nm(en.R,"R"))}</small><strong>${ev.R}</strong><span>Electoral votes · R</span></div></div><div class="election-map-layout"><div class="election-map">${usMap({fill:id=>seen.has(id)&&en.res[id]?(en.res[id].w=="I"?"var(--br)":col((en.res[id].w=="D"?1:-1)*Math.max(8,Math.abs(en.res[id].sh-50)*3),"lean")):"var(--un)",home:G.home,labels:false,tip:id=>seen.has(id)&&en.res[id]?`${sn(id)}: ${en.res[id].w}`:sn(id)})}
  <div class="evb"><span style="width:${ev.D/538*100}%;background:var(--D)"></span><span style="width:${(ev.I||0)/538*100}%;background:var(--br)"></span><span style="width:${ev.R/538*100}%;background:var(--R);margin-left:auto"></span><i style="left:${270/538*100}%"></i></div><div class="broadcast-map-key"><span><i class="d"></i>Democratic</span><span><i class="r"></i>Republican</span><span><i class="ind"></i>Independent</span><span><i class="uncalled"></i>Uncalled</span></div>
  </div><aside class="election-battleground"><h3>Reported states</h3><small class="m">Closest reported races · ${seen.size} of ${Object.keys(en.res).length} reporting</small>${[...seen].filter(id=>en.res[id]).sort((a,b)=>Math.abs(en.res[a].sh-50)-Math.abs(en.res[b].sh-50)).slice(0,8).map(id=>{const r=en.res[id];return `<div class="election-state"><span>${esc(sn(id)||id)}</span><b class="party-${r.w==="D"?"d":r.w==="R"?"r":"i"}">${esc(r.w)}</b><small>${f1(r.sh)}% D share</small></div>`}).join("")||'<p class="m">Awaiting the first reports.</p>'}</aside></div>`}
 else{const D=f.D||0,R=f.R||0,I=f.I||0,bar=(l,v,c)=>`<div class="row" style="margin:6px 0"><span style="width:38%"><b>${esc(l)}</b></span><span class="nb2"><i style="width:${cl(v,0,100)}%;background:${c}"></i></span><b style="width:54px;text-align:right">${f1(v)}%</b></div>`;
  body=`${bar(nm(en.D,"D")+" (D)",D,"var(--D)")}${bar(nm(en.R,"R")+" (R)",R,"var(--R)")}${en.I?bar(en.I+" (ind.)",I,"var(--br)"):""}`}
 return`<div class="night broadcast-night" role="dialog" aria-modal="true" aria-label="Election night" aria-describedby="broadcast-race"><div class="nbox broadcast-desk ${pres?"election-pres":""}"><header class="broadcast-masthead" role="presentation"><div><span class="broadcast-live ${fin?"final":""}"><i aria-hidden="true"></i>${fin?"FINAL":"LIVE"}</span><span class="broadcast-brand">Republic Election Desk</span></div><span class="broadcast-edition">${esc(String(en.yr))} · Election coverage</span></header>
 <header role="presentation" class="scene broadcast-scene" data-k="press">${decorativeSceneH("press")}<div class="cap"><h2 id="broadcast-race">${esc(en.title)}</h2></div></header>
 <div class="broadcast-reporting"><div class="broadcast-report-head"><b>${fin?"Race called":pres?"States reporting":"Precincts reporting"}</b><strong>${fin?100:f.pct||0}%</strong></div><div class="meter" role="progressbar" aria-label="Election reporting" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${fin?100:f.pct||0}"><i style="width:${fin?100:f.pct||0}%"></i></div><small class="m">${esc(T>0?f.note||"Results are updating.":"Waiting for the first results.")}</small></div>${body}${callFeed}
 ${fin?`<div class="res broadcast-result"><div class="broadcast-result-kicker">Official result · ${esc(nm("",en.wp))}</div><h3 id="broadcast-winner">${esc(en.w)} wins</h3><p>${esc(en.cons||"")}</p>${en.close?`<p class="m"><small>Closest states: ${esc(en.close.join(", "))}</small></p>`:""}${(en.sum||[]).slice(0,5).map(x=>`<details class="n"><summary>${esc(x[0])}</summary><p>${esc(String(x[1]))}</p></details>`).join("")}<p><button aria-describedby="broadcast-winner" onclick="enClose()">Continue</button></p></div>`:`<div class="broadcast-actions"><button id="election-step" class="s" onclick="electionReportStep()">Next report</button><button id="election-skip" class="s" onclick="enSkip()">Skip to results</button></div>`}</div></div>`}

const pstat=m=>m.P?"Public life":m.now?m.now+(m.tm>1?`, term ${m.tm}`:""):m.out&&m.out.how=="defeated"?`Former officeholder, defeated ${2027+Math.floor(m.out.q/4)}`:m.out&&m.out.how=="retired"?`Retired ${2027+Math.floor(m.out.q/4)}`:m.out&&m.out.how=="resigned"?`Resigned ${2027+Math.floor(m.out.q/4)}`:m.out&&m.out.how=="dismissed"?`Dismissed ${2027+Math.floor(m.out.q/4)}`:m.out&&m.out.how=="died"?`Died in office ${2027+Math.floor(m.out.q/4)}`:m.out&&m.out.how=="candidate"?"Candidate for office":"Public life";
function vP(){if(PCH=='FORMER')return formerH();const h=vPc();return h.replace('<input placeholder="Search',`<button class="${PCH=="FORMER"?"on":""}" onclick="PCH='FORMER';render()">Former &amp; candidates</button><input placeholder="Search`)}
function formerH(){const ex=[G.gov,G.prs].filter(x=>x&&!x.P),C=G.camp,cands=C?[...C.hop.D,...C.hop.R,C.ind].filter(x=>x&&!x.P&&!chOf(x)&&!x.now&&!ex.includes(x)):[],fm=former().slice(0,48),row=(m,t)=>personCardH(m,t,true);
 const tabs=`<div class="tabs">${CHALL.filter(c=>members(c).length).map(c=>`<button onclick="PCH='${c}';render()">${CHN[c]}</button>`).join("")}<button class="on">Former &amp; candidates</button></div>`;
 return`${tabs}<p class="m">Nobody disappears. Defeated and retired politicians keep their history, grudges and ambitions, and some of them come back: to challenge an incumbent, to run for higher office, or to settle a score.</p>
 <h3 class="ch">In the executive branch</h3><div class="g people-grid former-grid">${ex.map(m=>row(m,m.now+" · "+(m.job||""))).join("")}</div>
 ${cands.length?`<h3 class="ch" style="margin-top:16px">Candidates in the next election</h3><div class="g people-grid former-grid">${cands.map(m=>row(m,pstat(m))).join("")}</div>`:""}
 <h3 class="ch" style="margin-top:16px">Former officeholders</h3><div class="g people-grid former-grid">${fm.map(m=>row(m,`${pstat(m)}${(m.hi||0)>=2?" · once a statewide figure":""}`)).join("")||"<p class='m'>No one has left office yet.</p>"}</div>`}

// CH66: src/career.js and src/office.js are pinned to commit 267 by the offline comparison build.
// Keep them untouched and add the pure town-hall preview and next-cycle calendar replacements here.
function outreachNext(C){if(!C)return null;const me=G.me,dk=DK.find(x=>x.k==(me.dst&&me.dst.ar))||DK[1],n0=C.th||0,k=dk.pri[n0%dk.pri.length],nm=CATS[k],
  laws=(me.acc||[]).filter(a=>a.iss.includes(k)).length,filed=[...G.bills,...G.done].some(b=>b.sp.id==0&&!b.req&&bx(b).iss.has(k)),pledged=(G.plat||[]).includes(k);
 return{k,nm,laws,filed,pledged,f:laws?4.5:filed?2.5:pledged?-2:1}}
function outreachDesc(C,short){const o=outreachNext(C);if(!o)return"";const n=o.nm;
 if(short&&o.pledged&&!o.laws&&!o.filed)return`Next town hall: ${n}. A promise with no bill or law yet costs 2 points of favorability and gives your opponent 1.2.`;
 if(o.laws)return`Next town hall: ${n}. You can point to ${o.laws} law${o.laws>1?"s":""} you passed (+4.5 campaign favorability).`;
 if(o.filed)return`Next town hall: ${n}. You have a bill moving but no law yet (+2.5 campaign favorability).`;
 if(o.pledged)return`Next town hall: ${n}, a platform promise with no bill or law behind it (−2 campaign favorability; your opponent gains 1.2). Door-to-door petition work or appearances build recognition without that penalty.`;
 return`Next town hall: ${n}. No record on it yet; you listen and take notes (+1 campaign favorability; your opponent gains 1.2).`}
// The first election an office is on the ballot that a player with no race can still enter: this cycle while filing is open, else the next cycle it appears.
// One rule for every screen, so the hero, the bar and the Elections tab agree (a default of "the year after" skipped a cycle in two-year chambers).
function enterYr(k){if(!calOn())return null;const ey=NEXTY(),m=k=="seat"||k=="ss"?calSeatM(k,ey):null,y=calNext(k,m,ey);return y===ey&&!filingOpen()?nextBallotYr(k):y}
calendar=function(){const e=[],q=G.n.q;
 for(const b of G.bills.filter(x=>x.sp.id==0&&!x.req)){if(b.hd&&b.hd>=q&&!b.hn)e.push([b.hd,`Hearing on ${b.t}`,"hear"]);if(b.fv&&b.fv>=q&&b.st=="calendar")e.push([b.fv,`Floor vote on ${b.t}`,"floor"]);if(b.st=="exec")e.push([q,`${b.t} awaits signature`,"exec"])}
 for(const d of G.dl)if(d.st=="open"&&d.due)e.push([d.due,`Promise due: ${d.t}`,"deal"]);
 const ey=NEXTY(),out=G.camp&&!G.camp.dead&&!inRace(G.camp);
 if(out){const k=contestOffice(G.camp),ny=enterYr(k)||ey+2;e.push([(ny-2027)*4+3,`Next election you can enter: ${OFC[k]?OFC[k].t:"State legislative seat"}, November ${ny}`,"elect"])}
 else if(!G.camp&&G.run==="none"&&G.off<0&&(G.n.q%4>=1||!filingOpen()||(calOn()&&!seatUpC(G.home,"SH",ey,calSeatM("seat",ey))))){
  // The first election the seat is on the ballot and filing is still open: the coming one, else the next cycle (never a date that flips with the quarter).
  const ny=enterYr("seat")||ey+2;
  e.push([(ny-2027)*4+3,ny===ey?`General election, November ${ey}`:`Next election you can enter: State legislative seat, November ${ny}`,"elect"])}
 else e.push([(ey-2027)*4+3,`General election, November ${ey}`,"elect"]);
 for(const s of G.snap)if(!s.done)e.push([s.q+6,`Voters judge your ${s.t}`,"review"]);
 return e.sort((a,b)=>a[0]-b[0]).slice(0,10).map(x=>({q:x[0],t:x[1],k:x[2],lab:x[0]<=q?"this quarter":qlab(x[0])}))};

// CH66: src/screens.js is pinned by the CH18 source-integrity manifest that the offline comparison build verifies.
// These scoped replacements keep the platform count, initial-choice limit and next-cycle ballot status truthful
// without changing that pinned file. hq.js loads after screens.js in index.html and in the test harness.
const platCountH=()=>{const n=(G.plat||[]).length;return n>3?`${n} issues (3 chosen at start + ${n-3} added by pledge)`:`${n} of 3`};
togglePlat=function(k){G.plat=G.plat||[];const i=G.plat.indexOf(k);if(i>=0)G.plat.splice(i,1);else if(G.plat.length<3)G.plat.push(k);else msg="A platform has room for three promises at the start. Drop one first.";render()};
platH=function(){G.plat=G.plat||[];return`<div class="c"><h3>${ic("flag",14)} Your platform ${hp("plat")}</h3><p class="m" style="margin-top:0">Choose up to three issues at the start. A public pledge from your inbox can add another issue; voters hold you to all of them.</p>${Object.keys(CATS).map(k=>{const on=G.plat.includes(k),acted=[...G.bills,...G.done].some(b=>b.sp.id==0&&!b.req&&b.qn!=null&&G.n.q-b.qn<4&&bx(b).iss.has(k));return`<label class="row n" style="cursor:pointer"><span><input type="checkbox" ${on?"checked":""} onchange="togglePlat('${k}')"> ${CATS[k][0].toUpperCase()+CATS[k].slice(1)}</span><small class="${on?(acted?"up":"m"):"m"}">${on?(acted?"acted this year":"no action this year"):""}</small></label>`}).join("")}</div>`};
officePlatformH=function(){G.plat=G.plat||[];return`<details class="c office-platform"><summary><span>Your platform</span><b>${platCountH()}</b></summary><p class="m">Choose up to three issues at the start. A public pledge from your inbox can add another issue; voters hold you to all of them.</p>${platChips()}</details>`};
citSteps=function(){const v=viab("seat"),pl=(G.plat||[]).length>=1,base=v.s>=.65,run=G.run=="seat",yr=calNext("seat",calSeatM("seat",NEXTY()))||NEXTY(),open=filingOpen()&&yr==NEXTY(),ny=open?yr:(nextBallotYr("seat")||yr);
 const T=[[`Choose a <b>platform</b> of up to three issues. Voters and groups judge you by it.`,pl],[`Build a <b>base</b>: work the district, join a coalition, win party allies and raise money. Your standing is <b>${esc(v.lbl.toLowerCase())}</b>.`,base],[`When you are ready, <b>declare</b> in the Elections tab. Filing for the ${yr} election is ${open?"open now":`closed; the next election you can enter is ${ny}`}.`,run],[G.me.aff==="I"?"Contest the general election as an independent. Build support without a party nomination.":"Win the primary, then the general election. Your record in the district, your money and your name recognition decide it.",null]];
 return T.map((t,i)=>`<div class="step ${t[1]?"done":""}"><i>${t[1]?"✓":t[1]===null?"i":i+1}</i><span>${t[0]}</span></div>`).join("")};
