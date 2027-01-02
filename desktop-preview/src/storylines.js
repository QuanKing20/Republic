"use strict";
// Multi-year storylines that grow out of where the player governs and what the player has done (see docs/research/storylines-1225.md).
// They start from game events through `insStart`/`burStart`, use no random draws of their own (`hn` only) and so leave every other seed's story stream alone.
// Each stage is a decision whose answer closes off others; every ending is written into the almanac (History) by `sxEnd`.

// ---- hazards by state: disasters strike where the hazard is (a wildfire in Wyoming, a hurricane in Texas), not uniformly.
// Source: FEMA National Risk Index hazard ranks, simplified to the main perils (docs/research/storylines-1225.md).
const HAZ=(()=>{const m={},put=(l,k)=>l.split(" ").forEach(s=>m[s]=k);
 // Ranked by FEMA declarations since 2000 (OpenFEMA DisasterDeclarationsSummaries, one per disaster and state, fire-management grants counted as wildfire; severe storms count as tornado outbreaks only in tornado states, otherwise as floods)
 put("AK",["Flood","Wildfire"]); put("AL",["Tornado outbreak","Hurricane"]); put("AR",["Tornado outbreak","Flood","Hurricane"]); put("AZ CO ID MT NM NV OR UT WA WY",["Wildfire","Flood"]); put("CA HI",["Wildfire","Flood","Hurricane"]); put("CT MA MD ME NH NY PA RI VT WV",["Flood","Hurricane"]); put("DE",["Hurricane","Flood"]); put("FL",["Hurricane","Wildfire","Flood"]); put("GA",["Hurricane","Wildfire","Tornado outbreak"]); put("IA IL IN MO OH WI",["Tornado outbreak","Flood"]); put("KS",["Tornado outbreak","Wildfire"]); put("KY NE SD",["Tornado outbreak","Wildfire","Flood"]); put("LA",["Hurricane","Flood","Tornado outbreak"]); put("MI",["Flood","Tornado outbreak"]); put("MN ND",["Tornado outbreak","Flood","Wildfire"]); put("MS",["Tornado outbreak","Hurricane","Flood"]); put("NC SC",["Hurricane","Flood","Wildfire"]); put("NJ VA",["Flood","Hurricane","Wildfire"]); put("OK",["Wildfire","Tornado outbreak","Flood"]); put("TN",["Tornado outbreak","Wildfire","Hurricane"]); put("TX",["Wildfire","Hurricane","Flood"]); return m})();
const hazOf=id=>HAZ[id]||["Flood","Tornado outbreak"];

// ---- "The insurer of last resort": a disaster in a hazard state strains the property insurance market for years.
// Real institutions: Florida's Citizens Property Insurance Corporation, the California FAIR Plan (wildfire), Texas Windstorm Insurance Association, Louisiana Citizens.
const LASTR={FL:"Citizens Property Insurance Corporation",CA:"the California FAIR Plan",TX:"the Texas Windstorm Insurance Association",LA:"Louisiana Citizens Property Insurance Corporation"},
 lastr=st=>LASTR[st]||"the state’s insurer of last resort",
 insBase=st=>Math.round(10*G.S[st].pop)+20; // $ millions: scale of a state backstop
function insStart(d){if(!G.sx||typeof sxMake!=="function"||!d||d.st!==G.home||G.off!==1)return;if(d.kind!=="Hurricane"&&d.kind!=="Wildfire")return;
 if(!hazOf(d.st).slice(0,2).includes(d.kind)||sxOpen().some(s=>s.k==="ins")||hn(d.id,d.q+71)>.7)return;insOpen(d,false)}
// The same market story can begin with no single storm, but only where insurers have really pulled back (docs/research/storylines-1225.md, "Insurance sources"):
// Florida, California and Louisiana in full; New York (coast and Long Island), Wyoming and Colorado in a milder form (rate rises and some non-renewals in named areas).
// Any other state gets this story only after a real storm in its own top hazards.
const INSM={FL:0,CA:0,LA:0,NY:"the coast and Long Island",WY:"the wildfire-prone counties",CO:"the foothills and the western slope"};
function insMarket(){const q=G.n.q;if(G.off!==1||q<6||!(G.home in INSM)||sxOpen().some(s=>s.k==="ins")||q-((G.me.insq)||-99)<24)return;const k=hazOf(G.home).slice(0,2).find(x=>x==="Hurricane"||x==="Wildfire");if(!k||hn(G.me.id||1,q+73)>=(INSM[G.home]?.08:.14))return;G.me.insq=q;insOpen({id:0,st:G.home,kind:k,q,area:INSM[G.home]||""},true)}
function insOpen(d,market){const L=lastr(d.st),k=d.kind.toLowerCase();
 const st0=sxMake("ins",d.st,{},{kind:d.kind,dq:d.q,pol:.12,rate:"",fund:0,test:0,mkt:market?1:0},market?(d.area?`Insurers are raising rates and declining to renew some policies in ${d.area}, citing ${k} losses. They want more room to raise rates, and every policy they drop lands at ${L}.`:`After years of ${k} losses, insurers say covering homes in ${sn(d.st)} no longer pays at today’s prices. They are asking to raise rates or leave, and every policy they drop lands at ${L}.`):`The ${k} left insurers with claims they say they cannot cover at today’s prices. They are asking to raise rates or leave, and every policy they drop lands at ${L}.`,{her:market?`Insurers warn that homeowners will lose coverage as ${k} losses mount.`:`Insurers warn that homeowners will lose coverage after the ${k}.`,dis:"Consumer groups say insurers are using the losses to push rates up."});st0.t=STY.ins.title(st0)}
STY.ins={gap:99,title:s=>s.d.mkt?`${sn(s.sc)} insurance market under ${s.d.kind.toLowerCase()} risk`:`${sn(s.sc)} insurance market after the ${s.d.kind.toLowerCase()}`,scan:()=>[],urgent:()=>false,
 step(s){const d=s.d,q=G.n.q,age=q-s.t0;if(G.off!==1||s.sc!==G.home){sxEnd(s,"You left the governor’s office; the matter passed to your successor.");return}
  if(s.stg===0&&d.rate&&age>=4){sxStage(s,1);d.pol=+(d.pol+(d.rate==="freeze"?.2:d.rate==="ok"?.02:d.rate==="back"?-.03:.1)+hn(s.id,q)*.04).toFixed(2);
   sxLog(s,`${lastr(s.sc)} now covers about ${Math.round(d.pol*100)}% of the state’s homes.`);sxCover(s,`${lastr(s.sc)} swells to ${Math.round(d.pol*100)}% of homes`,`Insurers have moved policies to the state plan; its claims-paying reserve now depends on a mild season.`,"","")}
  else if(s.stg===1&&(G.ex.dis.some(x=>x.st===s.sc&&x.q>d.dq+0&&(x.kind==="Hurricane"||x.kind==="Wildfire")&&x.q>=s.t0)||age>=8)){
   const tested=G.ex.dis.some(x=>x.st===s.sc&&x.q>=s.t0&&(x.kind==="Hurricane"||x.kind==="Wildfire")),cover=(d.fund?.6:0)+(d.assess?.5:0)+(d.dep?.25:0)+(d.rate==="back"?.2:0),loss=tested?d.pol*2.2:d.pol*.5;
   const sv=G.S[s.sc];
   if(tested&&cover<loss){const M=Math.round(insBase(s.sc)*(1+d.pol*3));sxPay(s.sc,M);G.grp.ten.rel=cl(G.grp.ten.rel-3,-100,100);pub("service",-1.2,`${lastr(s.sc)} ran short and the state paid`);
    sxEnd(s,`The next ${d.kind.toLowerCase()} season overwhelmed ${lastr(s.sc)}. The state covered the shortfall of ${sxM(M)} from reserves and lost the argument that it had planned for it.`);news(`${lastr(s.sc)} runs short after a second storm`,`The state treasury covers ${sxM(M)} in unpaid claims.`)}
   else{if(d.dep)G.grp.cha.rel=cl(G.grp.cha.rel+2,-100,100);pub("service",tested?1.2:.5,`${lastr(s.sc)} held through ${tested?"a second storm":"the season"}`);
    sxEnd(s,tested?`${lastr(s.sc)} paid its claims after a second ${d.kind.toLowerCase()}, without the state treasury. ${d.assess?"Policyholders had paid for that in assessments. ":""}${d.fund?"The bonds you backed covered the gap. ":""}`:`Two quiet seasons passed. ${lastr(s.sc)} shrank back as insurers returned${d.dep?" under your incentive program":""}.`)}}},
 ask(s){const d=s.d,sv=G.S[s.sc],M=insBase(s.sc),L=lastr(s.sc);if(s.sc!==G.home||G.off!==1)return null;
  if(s.stg===0&&!d.rate)return{t:d.mkt?`Insurers want out of ${sn(s.sc)}`:`Insurers want out after the ${d.kind.toLowerCase()}`,body:s.why,why:"Approving the increase keeps insurers writing policies but homeowners pay. A freeze is popular today and fills the state plan tomorrow. A backstop costs real reserves now. What you decide shapes the plan’s size in a year.",dl:3,opts:[
   {id:"ok",l:"Approve the rate increases"},{id:"freeze",l:"Freeze rates for a year"},{id:"back",l:`Offer a state reinsurance backstop (${sxM(M)})`,lock:sxLock(sxRes(s.sc)>=M*2,"state reserves are too thin")},{id:"ign",l:"Leave it to the insurance commissioner"}]};
  if(s.stg===1)return{t:`${L} is filling up`,body:`${L} now covers about ${Math.round(d.pol*100)}% of homes. A second ${d.kind.toLowerCase()} would test whether it can pay. ${d.rate==="freeze"?"The rate freeze you ordered sent most of these policies there. ":d.rate==="back"?"Your backstop slowed the exodus but did not stop it. ":""}`,why:"Assessments are paid by every policyholder; bonds are paid by the state; incentives need insurers to answer. The choices overlap in cost but not in who pays.",dl:3,opts:[
   {id:"assess",l:"Raise the plan’s rates and assess policyholders",lock:sxLock(!d.fund,"you already backed the plan with bonds")},{id:"bond",l:`Back the plan with state bonds (${sxM(M*2)})`,lock:sxLock(!d.assess&&sxRes(s.sc)>=M*2,d.assess?"you already assessed policyholders":"state reserves are too thin")},
   {id:"dep",l:"Pay insurers to take policies out of the plan",lock:sxLock(!d.dep,"already offered")},{id:"ign",l:"Let the plan grow and hope for a mild season"}]};
  return null},
 act(s,oid){const d=s.d,sv=G.S[s.sc],M=insBase(s.sc),L=lastr(s.sc);
  if(s.stg===0){d.rate=oid;if(oid==="ok"){G.grp.cha.rel=cl(G.grp.cha.rel+2,-100,100);G.grp.ten.rel=cl(G.grp.ten.rel-2,-100,100);pub("service",-.4,"You let insurers raise rates after the storm");return"Premiums rise about a fifth; insurers keep writing policies."}
   if(oid==="freeze"){G.grp.ten.rel=cl(G.grp.ten.rel+3,-100,100);G.grp.cha.rel=cl(G.grp.cha.rel-3,-100,100);pub("service",.8,"You froze insurance rates");return"Rates are frozen for a year. Insurers say they will drop the riskiest homes."}
   if(oid==="back"){sxPay(s.sc,M);G.grp.cha.rel=cl(G.grp.cha.rel+1,-100,100);pub("service",.3,"You backed a state reinsurance fund");return`The state put ${sxM(M)} behind insurers; most agreed to stay.`}
   pub("service",-.3,"You left the insurance fight to the commissioner");return"You left it to the commissioner; insurers began dropping policies."}
  if(oid==="assess"){d.assess=1;d.pol=+(d.pol-.04).toFixed(2);G.grp.ten.rel=cl(G.grp.ten.rel-3,-100,100);G.grp.cha.rel=cl(G.grp.cha.rel+1,-100,100);return`${L} raised rates and assessed policyholders; some homeowners saw bills rise by hundreds of dollars.`}
  if(oid==="bond"){d.fund=1;sxPay(s.sc,M*2);G.grp.tpa.rel=cl(G.grp.tpa.rel-3,-100,100);return`The state pledged ${sxM(M*2)} behind the plan; taxpayers now share its risk.`}
  if(oid==="dep"){d.dep=1;const pay=Math.round(M*.4);sxPay(s.sc,pay);d.pol=+(d.pol-(hn(s.id,G.n.q)<.6?.06:.02)).toFixed(2);G.grp.cha.rel=cl(G.grp.cha.rel+2,-100,100);return`The state spent ${sxM(pay)} on incentives; insurers took some policies back.`}
  d.pol=+(d.pol+.04).toFixed(2);return"You let the plan grow."},
 auto:s=>s.stg===0?(s.d.rate="none","The commissioner decided without you; insurers began dropping policies."):"The plan kept growing."};

// ---- "The file you closed": closing an investigation quietly (enforcement `drop`) is never a one-quarter matter.
function burStart(o,h,l){if(!G.sx||typeof sxMake!=="function"||l!=="S"||G.off!==1)return;if(sxOpen().some(s=>s.k==="bur"))return;
 const b0=sxMake("bur",G.home,{...(h?{o:{k:"p",id:h.id}}:{})},{off:o,hid:h?h.id:null,exp:0,way:"",lv:0},`Your department closed the file on ${o[0]} without charges. The people who wanted action did not forget, and the file is not secret.`,{her:`A reporter is asking why the investigation into ${o[0]} was closed.`,dis:"Critics say the state looked away from a donor."});b0.t=STY.bur.title(b0)}
STY.bur={gap:99,title:s=>`The file you closed: ${s.d.off[0]}`,scan:()=>[],urgent:()=>false,
 step(s){const d=s.d,q=G.n.q,age=q-s.t0;if(G.off!==1||s.sc!==G.home){sxEnd(s,"You left the governor’s office; the matter passed to your successor.");return}
  if(s.stg===0){if(age>=1&&hn(s.id,q)<.3+.05*age){d.exp=q;sxStage(s,1);sxLog(s,"A reporter obtained the closed file.");const h=d.hid!=null?who(d.hid):null;sxCover(s,`Closed file on ${d.off[0]}`,`A newspaper obtained the file the state closed without charges.${h?` ${h.nm} signed the closing memo.`:""}`,"","")}
   else if(age>=8){pub("integrity",.3,"The closed file never surfaced");sxEnd(s,"The file stayed closed. No one outside the department ever asked.")}}
  else if(s.stg===1&&d.way&&age>=1){const m=G.ld[lowerOf("S")]||{},opp=m.maj&&m.maj!==G.gov.p;
   if(d.way==="clean"){pub("ethics",1,"You reopened the file when it came out");sxEnd(s,`You reopened the case on ${d.off[0]} and the state brought charges. The ${GNAME(d.off[2])} stayed angry; the paper moved on.`)}
   else if(opp&&d.lv==0){d.lv=1;sxStage(s,2);sxLog(s,"The legislature’s majority opened a probe.");sxCover(s,"Legislature opens a probe into the closed file",`The ${chN("S").toLowerCase()}’s office is asked to explain why ${d.off[0]} was never charged.`,"","")}
   else if(d.way==="stone"){pub("ethics",-2.5,"You stonewalled about a closed investigation");sxEnd(s,"You refused comment and the story faded, but the record of the refusal stayed with you.")}
   else{pub("ethics",-1,"A closed file was explained away");sxEnd(s,"The explanation was accepted; the matter ended.")}}
  else if(s.stg===1&&age>=3&&!d.way){d.way="stone";pub("ethics",-3,"You never answered the reporter’s questions about a closed file");sxEnd(s,"You never answered, and the silence was reported as an answer.")}
  else if(s.stg===2&&age>=1&&d.res!=null){const lie=d.denied&&d.res==="coop",priv=d.res==="priv";pub("ethics",lie?-3:priv?-2.5:-.5,lie?"A legislative probe found memos that contradicted your denial":priv?"You asserted privilege in a probe of a closed file":"A legislative probe examined a closed file");
   sxEnd(s,lie?"The memos contradicted what you told the reporter; the probe’s report says so.":priv?"The legislature called the privilege claim a cover-up and said so in its report.":"The probe closed with a critical report and no finding against you personally.")}
  else if(s.stg===2&&age>=3&&d.res==null){pub("ethics",-2.5,"You did not answer a legislative probe of a closed file");sxEnd(s,"You never answered the probe, which treated the silence as obstruction.")}},
 ask(s){const d=s.d;if(s.sc!==G.home||G.off!==1)return null;const h=d.hid!=null?who(d.hid):null;
  if(s.stg===1&&!d.way)return{t:`A reporter has the file on ${d.off[0]}`,body:`${s.why} Your office has a few hours to respond.`,why:"Reopening is costly in the short run and clean. Denying works only if the file is as quiet as you said. Blaming the department head protects you and costs them their post.",dl:1,opts:[
   {id:"clean",l:"Reopen the investigation and say why"},{id:"stone",l:"Decline to comment"},{id:"blame",l:h?`Say ${h.nm} closed it without telling you`:"Blame the department for closing it"},{id:"spin",l:"Defend the decision as a matter of evidence"}]};
  if(s.stg===2)return{t:"The legislature wants the memo trail",body:"The probe has asked for communications about the closed file.",why:"Cooperating exposes what your office wrote. Asserting privilege protects the memos and looks like a cover-up.",dl:1,opts:[
   {id:"coop",l:"Hand over the communications"},{id:"priv",l:"Assert executive privilege"}]};
  return null},
 act(s,oid){const d=s.d,h=d.hid!=null?who(d.hid):null;
  if(s.stg===1){d.way=oid;
   if(oid==="clean"){G.grp[d.off[1]].rel=cl(G.grp[d.off[1]].rel+3,-100,100);G.grp[d.off[2]].rel=cl(G.grp[d.off[2]].rel-4,-100,100);return"You ordered the case reopened and said the first decision was wrong."}
   if(oid==="blame"){if(h){const a=agOf("S","jus");remember(h,"betray",-6,"you blamed them for a file you let close",0);if(ownAG("S",a)){pub("integrity",-.8,"You blamed an official for a decision your office let stand");return`You blamed ${h.nm}. ${agWho()}, so they keep the job, and they will not forget it.`}if(headOf(a)&&headOf(a).id===h.id&&typeof exLeave==="function")exLeave("S",a,"was blamed for a closed investigation")}pub("integrity",-.8,"You blamed an official for a decision your office let stand");return"You named the department head. They resigned within days."}
   if(oid==="spin"){d.denied=1;return"You defended the closure as an evidence call; the reporter kept digging."}
   if(oid==="stone")d.denied=1;return oid==="stone"?"You declined to comment.":"You said so."}
  d.res=oid;return oid==="priv"?"You asserted privilege over the memos.":"You handed the communications over."},
 auto:s=>"The deadline passed without an answer."};

// ============================================================ legislators and presidents: a signature issue, a protégé, a Vice President
// `slTick` runs once a quarter from `exTick` (after the story engine has been set up). It starts stories from the player's own record and relationships with `hn`, never `rnd()`.
const PLLG=()=>[0,3,4,5].includes(G.off),
 SIGK={hou:{nm:"housing costs",by:"higher housing costs",pol:"housing",g:s=>s.h,law:["rentcap","housing"],txt:()=>"Cap rent increases at 4 percent",lo:1},
  cri:{nm:"violent crime",by:"more violent crime",pol:"crime",g:s=>s.jx&&s.jx.O?s.jx.O.v:null,law:["jus","prison","sent","mand","decrim","divert"],txt:()=>(posOf(G.me)[POLX.crime]||0)>0?"Increase sentences for violent offenses by 20 percent":"Divert drug offenses to treatment and drug courts",lo:1},
  job:{nm:"jobs and wages",by:"higher unemployment",pol:"reg",g:s=>s.u,law:["mw","cmw","tax","reg","credit","exempt"],txt:()=>(posOf(G.me)[POLX.reg]||0)>0?"Loosen business regulation by 2 points":"Raise the minimum wage by $1",lo:1}},
 sigLaws=k=>(G.done||[]).filter(b=>b.sp&&b.sp.id===0&&b.st==="law"&&(b.p||[]).some(p=>SIGK[k].law.includes(p.t))).length,
 sigVal=k=>{const v=SIGK[k].g(G.S[G.home]);return v==null?null:+v};
function slTick(){if(!G.sx||!G.me||G.off<0)return;const q=G.n.q;insMarket();budTick();indTick();
 // signature issue: a legislator one year in whose beliefs point at an area the game can measure
 if(PLLG()&&(G.yrs||0)>=1&&!sxOpen().some(s=>s.k==="sig")&&q-((G.me.sig&&G.me.sig.q)||-99)>=16&&hn(G.me.id||1,q+313)<.35){
  const rk=signature(G.me,POLN).map(i=>POL[i][0]),ks=Object.keys(SIGK).filter(k=>rk.indexOf(SIGK[k].pol)>=0).sort((a,b)=>rk.indexOf(SIGK[a].pol)-rk.indexOf(SIGK[b].pol)).slice(0,3);
  if(ks.length&&ks.every(k=>sigVal(k)!=null)){const s=sxMake("sig",G.home,{},{ks,k:null,v0:null,w:0,l0:0},"Colleagues, reporters and voters keep asking what you are about. A legislator becomes known for one issue by pushing it for years; the same issue becomes a liability if nothing comes of it.",{her:"A legislator is deciding what to be known for.",dis:"Critics say the member has no signature issue."});s.t=STY.sig.title(s)}}
 // protégé: anyone the player has just taken on
 const A=G.me.al;if(A&&A.pr){G.me.proSeen=G.me.proSeen||[];for(const id of A.pr){if(G.me.proSeen.includes(id))continue;G.me.proSeen.push(id);const m=who(id);if(m&&!m.P&&!sxOpen().some(s=>s.k==="pro"&&s.d.pid===id)){const s=sxMake("pro",G.home,{p:{k:"p",id}},{pid:id,w:0,q0:q,r0:relOf(m)},`${m.nm} (${m.p}) is the newest member you have taken under your wing.`,{her:`${m.nm} credits a mentor for a fast start.`,dis:"Critics call the pairing a patronage machine."});s.t=STY.pro.title(s)}}}
 // the Vice President's own ambition
 if(G.off===2&&q>=4&&!sxOpen().some(s=>s.k==="vpa")&&!(G.me.vpa&&G.me.vpa.q>=q-24)&&vpOf()&&hn(G.me.id||1,q+419)<.4){const v=vpOf(),s=sxMake("vpa",G.home,{v:{k:"p",id:v.id}},{vid:v.id,w:0,r0:relOf(v)},`Vice President ${v.nm} wants a role of their own, and the press has noticed.`,{her:`Vice President ${v.nm} is said to want more than ceremonies.`,dis:"Critics say the White House is hiding its vice president."});s.t=STY.vpa.title(s)}}

// ---- signature issue
STY.sig={gap:99,title:s=>s.d.k?`Your signature issue: ${SIGK[s.d.k].nm}`:"What will you be known for?",scan:()=>[],urgent:()=>false,
 step(s){const d=s.d,age=G.n.q-s.t0;if(!PLLG()){sxEnd(s,"You left the legislature; the issue stayed behind.");return}
  if(s.stg===0&&d.k){sxStage(s,1);return}
  if(s.stg===0&&age>=3){sxEnd(s,"You never picked one; colleagues went on describing you by your committee.");return}
  if(s.stg===1&&age>=8){const k=d.k,v1=sigVal(k),lw=sigLaws(k)-d.l0,imp=v1!=null&&d.v0?(d.v0-v1)/d.v0:0,me=G.me;let end,kind;
   if(lw>=1&&(imp>=-.02||d.w>=2)){kind="known";me.nid=cl((me.nid||0)+6,0,100);pub("record",1.4,`You are known for ${SIGK[k].nm}`);const g=k==="hou"?"rea":k==="cri"?"tpa":"cha";G.grp[g].rel=cl(G.grp[g].rel+2,-100,100);end=`A bill of yours on ${SIGK[k].nm} became law${imp>0?` and the numbers improved ${Math.round(imp*100)}%`:""}. Reporters now introduce you with it.`}
   else if(lw===0&&d.w<1&&imp<=.02){kind="failure";const opp=members(pch()).filter(m=>m.p!==me.p&&!m.P).sort((a,b)=>a.id-b.id)[0];pub("record",-1.8,`You promised action on ${SIGK[k].nm} and delivered none`);if(opp)remember(opp,"note",-1,`they used your record on ${SIGK[k].nm} against you`,0);end=`Two years after you made ${SIGK[k].nm} your cause, nothing had passed and the numbers had not moved. ${opp?`${opp.nm} (${opp.p}) now cites it whenever your name comes up.`:"Your opponents cite it."}`}
   else{kind="mixed";pub("record",.3,`Your work on ${SIGK[k].nm} had mixed results`);end=lw?`Your bill on ${SIGK[k].nm} passed, but ${imp>0?"credit went to others":"the numbers did not follow"}.`:`${imp>0?`The numbers on ${SIGK[k].nm} improved, but no law of yours was behind it.`:`The numbers on ${SIGK[k].nm} did not improve, and no law of yours was behind it.`}`}
   me.sig={k,q:G.n.q,out:kind};moment("sig"+G.n.q,"Signature issue",kind==="known"?`Known for ${SIGK[k].nm}`:kind==="failure"?`${SIGK[k].nm}: the record against you`:`${SIGK[k].nm}: a mixed record`,[["What happened:",end]]);sxEnd(s,end)}},
 ask(s){const d=s.d;if(!PLLG())return null;
  if(s.stg===0&&!d.k)return{t:"What will you be known for?",body:s.why,why:"A signature issue is a public commitment: it focuses your work and colleagues’ expectations. If it works you are known for it; if it does not, your opponents will say so. You can only pick one at a time.",dl:4,opts:d.ks.map(k=>({id:"k_"+k,l:`Make ${SIGK[k].nm} your cause`})).concat([{id:"ign",l:"Stay a generalist for now"}])};
  if(s.stg===1)return{t:`Your cause: ${SIGK[d.k].nm}`,body:`You made ${SIGK[d.k].nm} your issue. ${sigLaws(d.k)-d.l0?"A bill of yours on it has become law. ":""}Each step you take is remembered, and so is each one you skip. In about two years the record will be judged.`,why:"A bill is the only step that can change the numbers. A hearing, coalition or tour builds standing and presses others. Each can be done once per stage.",dl:3,opts:[
   {id:"bill",l:"Draft a bill on it"},{id:"hear",l:"Hold a hearing or a press event (1 slot)"},{id:"coal",l:"Build a coalition of members who share it (1 slot)"},{id:"tour",l:"Take the cause to your district (1 slot)"}]};
  return null},
 act(s,oid){const d=s.d;
  if(s.stg===0){if(oid.startsWith("k_")){const k=oid.slice(2);d.k=k;d.v0=sigVal(k);d.l0=sigLaws(k);pub("record",.3,`You made ${SIGK[k].nm} your cause`);G.me.sig={k,q:G.n.q,out:"open"};return`You told colleagues and the press that ${SIGK[k].nm} is your cause.`}return""}
  const k=d.k;
  if(oid==="bill")return sxDraft(SIGK[k].txt());
  if(oid==="hear"){if(!sxSlot())return false;d.w++;pub("record",.3,`You held an event on ${SIGK[k].nm}`);G.me.nid=cl((G.me.nid||0)+1,0,100);return"The event drew coverage and a few allies."}
  if(oid==="coal"){if(!sxSlot())return false;d.w++;const m=members(pch()).filter(x=>!x.P&&Math.sign(posOf(x)[POLX[SIGK[k].pol]]||0)===Math.sign(posOf(G.me)[POLX[SIGK[k].pol]]||0)).sort((a,b)=>a.id-b.id).slice(0,3);for(const x of m)remember(x,"help",2,`you brought them into your coalition on ${SIGK[k].nm}`,0);return m.length?`${m.map(x=>x.nm).join(", ")} agreed to work with you on it.`:"No one else cared enough to join you."}
  if(oid==="tour"){if(!sxSlot())return false;d.w++;G.me.nid=cl((G.me.nid||0)+2,0,100);return"People at home saw you working on their problem."}
  return""},auto:s=>"You did not answer; the offer lapsed."};

// ---- the protégé
// What the player did for a protégé, in the protégé's own words; the rising-star ending quotes it (G.me.rs, an optional record).
function rsNote(id,ph){try{const rs=G.me.rs=G.me.rs||{},r=rs[id]=rs[id]||{};r.ph=(r.ph||[]).concat(ph)}catch(e){}}
const PROP=m=>{const a=POL.map((p,i)=>[i,Math.abs((posOf(m)[i]||0)-(posOf(G.me)[i]||0))]).sort((x,y)=>y[1]-x[1])[0];return POL[a[0]][1].toLowerCase()};
// What a protégé becomes depends on what the player did (the choices, not a relationship number that fades) and on what kind of person they are (character.js chType).
// The warm, mixed and cold endings below are read once, when the mentoring ends; the campaign scene later quotes the same person in the same voice (career.js).
const RS_W={spon:2,adv:1,wait:-2,none:-1},RS_W2={free:2,none:-1,quiet:-1,press:-2};
function rsTone(d,r){const g=(RS_W[d.w]||0)+(RS_W2[d.w2]||0);return r<=-4||g<=-2?"cold":g>=3?"warm":"mixed"}
const RSE={
 keeper:{warm:["{n} keeps careful accounts, and by their count you are owed. They said so plainly.","{n} told a reporter you kept your word to them, and that they intend to keep theirs."],mixed:["{n} thinks you meant well and delivered half. They will keep their word to you and expect you to keep yours.","{n} says you are fair, which from them is not nothing."],cold:["{n} says you promised support and did not give it. They will not make that mistake twice, and they will tell others.","{n} has struck your name from the list of people whose word they take."]},
 dealer:{warm:["{n} calls you a partner. They know what each of you owes the other and see no reason to stop trading.","{n} counts you among the people they can do business with, which is their highest praise."],mixed:["{n} considers the account roughly even. They will deal with you again, at a price.","{n} says you drove a fair bargain, no more."],cold:["{n} wrote off the debt, and you with it. Next time it will be cash.","{n} says you took more from the arrangement than you gave."]},
 fighter:{warm:["{n} says you let them fight their own fights, and they will fight yours in public.","{n} told the caucus you are the one mentor who did not try to muzzle them."],mixed:["{n} and you argued, made up, and argued again. Neither of you is angry any more.","{n} says you are a better opponent than a mentor, and meant it kindly."],cold:["{n} stopped taking your calls and started taking their arguments to the press.","{n} says you tried to tame them. They gave the interview anyway."]},
 loyalist:{warm:["{n} would walk through a wall for you, and has said so more than once.","{n} calls you the reason they are in politics, and nobody who knows them doubts it."],mixed:["{n} remains yours without being asked, and is slightly surprised you did not ask for more.","{n} has stayed in your corner out of habit, and it is a good habit."],cold:["{n} is hurt and says nothing, which is how a loyalist says a great deal. They will not turn on you; they will stop calling.","{n} was disappointed in you in private and defended you in public all the same."]},
 climber:{warm:["{n} is grateful, and already looking past you to the next rung. You are a step on the way, and a well-liked one.","{n} thanked you warmly and asked, in the same breath, what you thought of the seat above yours."],mixed:["{n} sees you as useful but not decisive. They will remember you when it is convenient.","{n} kept the door open and kept their eyes on the next one."],cold:["{n} concluded you could not help their rise and has started finding someone who can.","{n} says you held them back. They are done waiting."]},
 crusader:{warm:["{n} says you were the first to take {prop} seriously. They will stand with you on it, whatever else you do.","{n} told supporters you listened on {prop} when nobody else did."],mixed:["{n} still thinks you are not doing enough about {prop}, but knows you did not stand in the way.","{n} will work with you on {prop} and on nothing else."],cold:["{n} says you put your convenience ahead of {prop}, and has said it in public.","{n} no longer trusts you on {prop}, which is the only thing they trust anyone on."]},
 homebody:{warm:["{n} writes from the district to say they are happy and that you are always welcome at their table.","{n} went home and told everyone it was you who got them started. Their town believes it."],mixed:["{n} is content in the district and sends a note at the holidays.","{n} remembers you fondly and rarely."],cold:["{n} says the work took them away from home and you did not help; they have stopped returning calls.","{n} went home and stopped writing."]}};
const rsEndText=(m,kind,tone)=>{const k=RSE[kind]?kind:"keeper",L=RSE[k][tone];return L[Math.floor(hn(m.id,G.n.q)*L.length)%L.length].replace(/\{n\}/g,m.nm).replace(/\{prop\}/g,PROP(m))};
// The mentoring ends before its last stage (the player left office, or let the tie go): whatever was done so far still decides how they remember it.
function rsClose(d,m,lead){const r=relOf(m)-(d.r0||0),tone=rsTone(d,r),kd=typeof chType=="function"?chType(m):"keeper";
 (G.me.rs=G.me.rs||{})[d.pid]=Object.assign(G.me.rs[d.pid]||{},{lean:tone==="warm"?"ally":tone==="cold"?"rival":"neutral",tone,kd});return lead+rsEndText(m,kd,tone)}
STY.pro={gap:99,title:s=>{const m=who(s.cast.p.id);return`Your protégé ${m?m.nm:""}`},scan:()=>[],urgent:()=>false,
 step(s){const d=s.d,m=who(d.pid),q=G.n.q,age=q-s.t0,A=G.me.al;if(!m||G.off<0||!(A&&(A.pr||[]).includes(d.pid))){sxEnd(s,m&&!m.P?rsClose(d,m,G.off<0?"Your seat is gone, and the mentoring ended with it. ":"The mentoring ended. "):"The mentoring ended.");return}
  if(m.out&&m.out.how==="died"){sxEnd(s,`${m.nm} died, and the mentoring ended with them.`);return}
  if(s.stg===0&&age>=2){sxStage(s,1)}
  else if(s.stg===1&&d.w&&age>=6){sxStage(s,2)}
  else if(s.stg===2&&age>=8&&d.w2){const r=relOf(m)-(d.r0||0),up=(m.hi||0)>=1,tone=rsTone(d,r),kd=typeof chType=="function"?chType(m):"keeper";
   if(tone==="warm"){remember(m,"help",3,"you backed them when it counted",0);pub("press",.6,`${m.nm}, whom you mentored, speaks for you`)}
   else if(tone==="cold"){remember(m,"betray",-4,"you let them down",0);pub("press",-.6,`${m.nm}, whom you mentored, broke with you`)}
   const end=rsEndText(m,kd,tone)+(up?` ${m.nm} now holds higher office.`:"");
   (G.me.rs=G.me.rs||{})[d.pid]=Object.assign(G.me.rs[d.pid]||{},{lean:tone==="warm"?"ally":tone==="cold"?"rival":"neutral",tone,kd});sxEnd(s,end)}},
 ask(s){const d=s.d,m=who(d.pid);if(!m)return null;
  if(s.stg===1&&!d.w)return{t:`${m.nm} has their first big test`,body:`${m.nm} is about to introduce a first bill that will be judged on whether you stood behind it.`,why:"A protégé remembers whether you were there the first time. Sponsoring costs a slot; advice costs only time; telling them to wait costs the relationship.",dl:3,opts:[{id:"spon",l:"Cosponsor it with them (1 slot)"},{id:"adv",l:"Advise them privately"},{id:"wait",l:"Tell them to wait their turn"}]};
  if(s.stg===2&&!d.w2)return{t:`${m.nm} breaks with you on ${PROP(m)}`,body:`${m.nm} has taken a public position against yours on ${PROP(m)} and the press wants to know whether the mentor will punish them.`,why:"Letting a protégé disagree builds a colleague who will stand up for you later. Pressure keeps them in line today.",dl:3,opts:[{id:"free",l:"Say publicly that you taught them to think for themselves"},{id:"press",l:"Press them to fall in line"},{id:"quiet",l:"Say nothing"}]};
  return null},
 act(s,oid){const d=s.d,m=who(d.pid);
  if(s.stg===1)rsNote(d.pid,oid==="spon"?"you stood with me on my first bill":oid==="adv"?"you advised me before my first bill":"you told me to wait my turn");
  if(s.stg===1){d.w=oid;if(oid==="spon"){if(!sxSlot())return false;remember(m,"help",6,"you stood with them on their first bill",0);return`You cosponsored ${m.nm}’s first bill.`}
   if(oid==="adv"){remember(m,"help",3,"you advised them before their first bill",0);return"Your advice shaped the bill."}remember(m,"slight",-4,"you told them to wait their turn",0);return`${m.nm} did not forget being told to wait.`}
  rsNote(d.pid,oid==="free"?"you let me disagree in public":oid==="press"?"you pressed me to drop my position":"you said nothing when I broke with you");
  d.w2=oid;if(oid==="free"){remember(m,"help",5,"you defended their independence",0);return"The press wrote that you let them disagree."}if(oid==="press"){remember(m,"slight",-6,"you pressed them to drop their position",0);return`${m.nm} gave in, and resented it.`}return"You said nothing; they took it as indifference."},
 auto:s=>(rsNote(s.d.pid,s.stg===1?"you were not there for my first bill":"you said nothing when I broke with you"),0)||s.stg===1?(s.d.w="none",remember(who(s.d.pid),"slight",-2,"you were not there for their first bill",0),"You missed their first bill."):(s.d.w2="none","You said nothing.")};

// ---- the Vice President
STY.vpa={gap:99,title:s=>{const v=who(s.cast.v.id);return`Vice President ${v?v.nm:""}’s ambition`},scan:()=>[],urgent:()=>false,
 step(s){const d=s.d,v=who(d.vid),age=G.n.q-s.t0;if(G.off!==2||!v||vpOf()===null||vpOf().id!==d.vid){sxEnd(s,"The vice presidency changed hands.");return}
  if(s.stg===0&&d.w&&age>=2)sxStage(s,1);else if(s.stg===1&&d.w2&&age>=2){const r=relOf(v)-(d.r0||0);let end;
   if(r>=6){end=`${v.nm} campaigns for you and is treated as heir apparent.`;remember(v,"help",3,"you made them a partner",0);pub("press",.6,"The vice president is your partner")}
   else if(r<=-4){end=`${v.nm}’s allies brief against you and talk of the next race.`;pub("press",-1.2,"The vice president’s allies are briefing against the White House")}
   else end=`${v.nm} serves loyally and quietly.`;G.me.vpa={q:G.n.q,out:r>=6?"partner":r<=-4?"rival":"loyal"};sxEnd(s,end)}},
 ask(s){const d=s.d,v=who(d.vid);if(!v||G.off!==2)return null;const ar=POL[signature(v,1)[0]][1].toLowerCase().replace("health care","healthcare");
  if(s.stg===0&&!d.w)return{t:`${v.nm} wants a role`,body:`${s.why} They have asked to lead the administration’s work on ${ar}.`,why:"A real portfolio makes a partner and a rival at once: credit follows the work. Ceremony keeps control and breeds resentment.",dl:3,opts:[{id:"port",l:`Give them the lead on ${ar} (1 slot)`},{id:"cer",l:"Keep them to ceremonies"},{id:"trips",l:"Send them abroad for a few months"}]};
  if(s.stg===1&&!d.w2)return{t:`${v.nm}’s people are polling the next race`,body:`Reporters report that ${v.nm}’s advisers have tested their standing for the ${vpRace()} presidential race${(presTerms(G.me)||1)<2?", the first you could not run in yourself":", when you must leave office"}.`,why:"Backing them early makes you a lame duck; refusing makes a rival. Silence lets the story grow.",dl:3,opts:[{id:"back",l:"Say you will support them"},{id:"say",l:"Say nothing"},{id:"rem",l:"Remind them who picks the ticket"}]};
  return null},
 act(s,oid){const d=s.d,v=who(d.vid);
  if(s.stg===0){d.w=oid;if(oid==="port"){if(!sxSlot())return false;remember(v,"help",6,"you gave them a real portfolio",0);return`${v.nm} now leads the work; you share the credit and the blame.`}
   if(oid==="cer"){remember(v,"slight",-4,"you kept them to ceremonies",0);return"You kept them in the ceremonial role."}remember(v,"slight",-2,"you sent them away for months",0);return"They went abroad; the press called it exile."}
  d.w2=oid;if(oid==="back"){remember(v,"help",6,"you said you would back them",0);pub("press",-.4,"You are seen as a lame duck");return"You said you would support them; reporters asked whether you were leaving."}
  if(oid==="rem"){remember(v,"slight",-5,"you reminded them who picks the ticket",0);return"They understood; their staff leaked that they did not like it."}return"You stayed silent and the story grew."},
 auto:s=>s.stg===0?(s.d.w="none","The decision was left to your staff."):(s.d.w2="none","You let the story run.")};

// The race a Vice President is looking at: the next one when the President may not run again, otherwise the one after it.
const vpRace=()=>{const y=Y0(),n=y%4===0&&G.n.q%4===3?y+4:y+(4-y%4)%4;return(presTerms(G.me)||1)<2?n+4:n};

// ---- shared stories that vary with the player (used by stories.js)
// The candid-interview quote follows the player's record instead of one fixed line; the role noun follows the office held.
function intRole(){return G.off===2?"president":G.off===1?"governor":"legislator"}
/* what the player can point to: a governor or President signs laws, everyone else passes them */const lawsDone=acc=>G.off===1||G.off===2?(G.me.xr||[]).filter(x=>x.k==="s").length:acc;
function intQuote(acc){const b=G.rep?G.rep.b:0,k=G.rep?G.rep.k:0,h=hn(G.home.charCodeAt(0)*31+G.home.charCodeAt(1)+(G.me.id||0),G.n.q+11),pick=a=>a[Math.floor(h*a.length)],sn_=G.off===2?"this country":sn(G.home),ex=G.off===1||G.off===2;
 if(b>k)return pick(["I owe voters a better record than this","I promised "+sn_+" more than I delivered","I know what I said, and I know what I did"]);
 if(acc>=3)return pick(["I am proud of the record, and there is more to do",acc+" laws are a start, not an answer for "+sn_,"We have done a lot in "+sn_+", and I am not finished"]);
 if(acc>=1)return pick(["I have started something, and I mean to finish it","One law will not change "+sn_+", but it is a start","I have a first law behind me and a lot left to do"]);
 return pick(["I have more to prove",ex?"I have not signed a law yet, and I know it":"I have not passed a law yet, and I know it","Ask me again when "+sn_+" has seen what I can do"])}
// housing is on the agenda when the player's platform names it or they have sponsored a housing bill or law
function housingOnMyAgenda(){return(G.plat||[]).includes("hou")||[...(G.bills||[]),...(G.done||[])].some(b=>b.sp&&b.sp.id===0&&!b.req&&bx(b).iss.has("hou"))}

// ---- governor stories that come from the state itself (docs/research/storylines-1225.md, "Governor stories from the state")
// 1) The budget standoff: thin reserves and a legislature the governor's party does not run. Branches, and returns three quarters later at the deadline.
// 2) The main industry under strain: the state's most concentrated sector (location quotient from the model's own employment shares) hits a bad stretch.
// Governors without a line-item veto: Indiana, Nevada, New Hampshire, North Carolina, Rhode Island and Vermont (Ballotpedia; NGA via the Rhode Island Senate Finance file). Maryland has one for the budgets it can now add to:
// the 2020 amendment (Question 1, 74.67% yes) lets the General Assembly add or increase items from the fiscal 2024 budget and lets the governor veto the items it adds (Department of Legislative Services fiscal note, SB 1028 of 2020).
// One list for the game: when the item-veto branch (hasILV in congress.js) is present it decides; otherwise the same six states are used here.
const hasIV=st=>typeof hasILV==="function"?hasILV(st):["IN","NV","NH","NC","RI","VT"].indexOf(st)<0;
const lgOpp=()=>{const me=G.me.p,h=members("SH"),s=members("SS");return h.length&&h.filter(m=>m.p===me).length*2<h.length||(s.length&&s.filter(m=>m.p===me).length*2<s.length)};
const budR=st=>{const z=G.S[st];return{rev:rev(z)*z.pop,res:sxRes(st)}};
function budTick(){if(G.off!==1||G.n.q<6||sxOpen().some(s=>s.k==="bud")||G.n.q-((G.me.budq)||-99)<16||G.me.budok!=null&&G.n.q-G.me.budok<4/* they have just passed the governor's own budget: nothing is in dispute */)return;
 const{rev:R,res}=budR(G.home);if(res>=.06*R||!lgOpp()||hn(G.me.id||1,G.n.q+211)>=.4)return;G.me.budq=G.n.q;
 const gap=Math.max(Math.round(.08*R-res),Math.round(.02*R)),s=sxMake("bud",G.home,{},{gap,opp:1,ch:""},`The state’s reserves are ${sxM(Math.max(0,res))}, well under what the treasurer says it needs, and the legislature is not run by your party. ${hasIV(G.home)?"You have a line-item veto, and the legislature knows it.":"You have no line-item veto here: you can sign the budget or send it back, and nothing in between."}`,{her:`${sn(G.home)}’s budget is short of its reserve target.`,dis:"Critics say the governor and the legislature are playing for position."});s.t=STY.bud.title(s)}
STY.bud={gap:99,title:s=>`${sn(s.sc)}’s budget standoff`,scan:()=>[],urgent:()=>false,
 step(s){const d=s.d,age=G.n.q-s.t0;if(G.off!==1||s.sc!==G.home){sxEnd(s,"You left the governor’s office; the budget passed to your successor.");return}
  if(s.stg===0&&d.way&&age>=3){sxStage(s,1);const bad=d.way==="hold"||d.way==="tax"&&d.taxFail;sxLog(s,bad?"The deadline is close and the two sides have not agreed.":"The new budget is in place.");if(!bad){sxEnd(s,d.out||"The budget was settled.");return}
   sxCover(s,`${sn(s.sc)} budget talks reach the deadline`,`Both sides say they want a deal. Agencies are preparing for what happens if there is none.`,"","")}
  else if(s.stg===1&&age>=4)sxEnd(s,"The standoff ended without your decision; a stopgap kept the state open.")},
 ask(s){const d=s.d;if(s.sc!==G.home||G.off!==1)return null;const L=Math.round(d.gap*.7);
  if(s.stg===0&&!d.way)return{t:`${sn(s.sc)}’s reserves are thin and the legislature is not yours`,body:s.why,why:`The gap is about ${sxM(d.gap)}. Cuts hurt services and the groups behind them. A tax rise needs votes from the other party and costs you with taxpayers. Reserves are the cheap answer today and the thin answer tomorrow.${hasIV(s.sc)?"":" With no line-item veto, you cannot trim their version. You can only sign or send it back."}`,opts:[
   {id:"cut",l:`Cut agency budgets (about ${sxM(L)})`},{id:"tax",l:"Ask for a tax increase"},{id:"res",l:`Draw down reserves (${sxM(d.gap)})`,lock:sxLock(sxRes(s.sc)>=d.gap,"reserves are too thin to cover it")},
   {id:"hold",l:hasIV(s.sc)?"Take their budget and strike items with your line-item veto":"Send their budget back and hold out",lock:null}]};
  if(s.stg===1)return{t:`The ${sn(s.sc)} budget deadline`,body:`${d.way==="hold"?(hasIV(s.sc)?"You signed the legislature’s budget after striking items. They are threatening to override.":"You sent their budget back. The deadline is close."):"The tax bill is stuck in committee. The deadline is close."} Agencies are preparing for a shutdown.`,why:"A deal now costs something from each side. A shutdown costs everyone, and voters usually blame the governor first.",opts:[
   {id:"split",l:`Split it: cuts of ${sxM(L)} and a smaller tax change`},{id:"sign",l:"Sign their version as it stands"},{id:"stand",l:"Stand firm and risk a shutdown"}]};
  return null},
 act(s,oid){const d=s.d,L=Math.round(d.gap*.7),sv=G.S[s.sc];
  if(s.stg===0){d.way=oid;
   if(oid==="cut"){sxPay(s.sc,-L);G.grp.tea.rel=cl(G.grp.tea.rel-4,-100,100);G.grp.hos.rel=cl(G.grp.hos.rel-3,-100,100);G.grp.tpa.rel=cl(G.grp.tpa.rel+2,-100,100);pub("service",-.5,"You cut agency budgets to close the gap");d.out=`You cut ${sxM(L)} from agencies and the legislature went along. Teachers and hospitals protested.`;return`Agencies lose ${sxM(L)}; the legislature agrees.`}
   if(oid==="tax"){d.taxFail=!odds(.45,1-hn(s.id,G.n.q));if(!d.taxFail){sxPay(s.sc,-d.gap);G.grp.tpa.rel=cl(G.grp.tpa.rel-5,-100,100);pub("service",-.6,"You asked for and won a tax increase");d.out=`The legislature passed a tax increase worth ${sxM(d.gap)}. Taxpayer groups called it a broken promise.`;return"Enough legislators of the other party agreed to pass it."}
    pub("service",-.2,"Your tax request stalled in the legislature");return"The other party’s leaders say they will not vote for it."}
   if(oid==="res"){sxPay(s.sc,d.gap);G.grp.cha.rel=cl(G.grp.cha.rel-1,-100,100);pub("service",.1,"You covered the gap from reserves");d.out=`You used ${sxM(d.gap)} of reserves and the budget passed. The state has less cushion for the next downturn.`;return"The budget passes. The state has less cushion left."}
   const sav=hasIV(s.sc)?Math.round(d.gap*.35):0;if(sav){sxPay(s.sc,-sav);/* what is struck was going to somebody: half of what a cut of the same kind costs */G.grp.tea.rel=cl(G.grp.tea.rel-2,-100,100);G.grp.hos.rel=cl(G.grp.hos.rel-1.5,-100,100)}G.grp.cha.rel=cl(G.grp.cha.rel+(hasIV(s.sc)?1:-1),-100,100);pub("service",hasIV(s.sc)?.2:-.4,hasIV(s.sc)?"You vetoed items from the legislature’s budget":"You sent the legislature’s budget back");
   return hasIV(s.sc)?`Your line-item vetoes save ${sxM(sav)}. Schools and hospitals lose the money, and legislators of the other party call it overreach.`:"They have until the deadline to send you something you can sign."}
  if(oid==="split"){sxPay(s.sc,-Math.round(d.gap*.8));G.grp.tea.rel=cl(G.grp.tea.rel-2,-100,100);G.grp.tpa.rel=cl(G.grp.tpa.rel-2,-100,100);pub("service",.6,"You brokered a budget deal");sxEnd(s,`You brokered a deal: cuts and a smaller tax change closed most of the ${sxM(d.gap)} gap.`);return"Both sides claim a win."}
  if(oid==="sign"){sxPay(s.sc,Math.round(d.gap*.5));pub("service",-.3,"You signed the legislature’s version");sxEnd(s,"You signed their version. It drew down reserves and gave your opponents the win.");return"The budget is signed as written."}
  if(odds(.5,hn(s.id,G.n.q+5))){pub("service",1.0,"You held firm and won");sxEnd(s,"You held firm; the legislature blinked and sent you a budget you could sign.");return"The other side gave way."}
  G.grp.cha.rel=cl(G.grp.cha.rel-4,-100,100);pub("service",-1.5,"The state shut down over your budget fight");sxPay(s.sc,Math.round(d.gap*.3));sxEnd(s,"Agencies shut for days. The legislature passed a stopgap, and most voters blamed you.");return"A shutdown began before a stopgap passed."},
 auto:s=>{if(s.stg===0){s.d.way="res";sxPay(s.sc,s.d.gap);s.d.out="Reserves covered the gap while you were away from it.";return"Reserves covered the gap."}return"A stopgap kept the state open."}};

const INDS={agr:{n:"energy and farming",why:"Oil, gas and farm prices have slid and producers are laying off.",tag:"extractive and farm employers"},
 mfg:{n:"manufacturing",why:"Plants are cutting shifts as orders fall.",tag:"factory employers"},fin:{n:"finance",why:"Banks and insurers are cutting back.",tag:"finance employers"},
 hos:{n:"tourism and hospitality",why:"Bookings have fallen and hotels and restaurants are cutting hours.",tag:"hotels and restaurants"},pro:{n:"professional and technology services",why:"Layoffs are spreading through firms that sell services.",tag:"service firms"}};
// Only states whose concentrated sector is confirmed by BLS state employment (November 2026, docs/research/data/bls-state-industry-2026-11.csv; location quotient of at least 1.2 against the U.S.) get this story.
// Mining and logging stands for the model's "agriculture and energy". A state not listed here, or one whose model sector disagrees, is held back.
const INDOK={WY:"agr",ND:"agr",AK:"agr",TX:"agr",NV:"hos",HI:"hos",FL:"hos",NY:"fin",DE:"fin",OH:"mfg",MI:"mfg"};
function indLQ(){if(!G||!INDOK[G.home])return null;const r=indLQ0();return r&&r.k===INDOK[G.home]?r:null}
function indLQ0(){const N={};let T=0;for(const st in G.S){const z=G.S[st];z.ec.ind.forEach((q,i)=>{N[i]=(N[i]||0)+q.sh*z.pop});T+=z.pop}
 const z=G.S[G.home];let best=null;z.ec.ind.forEach((q,i)=>{const k=IND[i][0];if(!INDS[k])return;const lq=q.sh/(N[i]/T);if(lq>=1.3&&(!best||lq>best.lq))best={k,i,lq,sh:q.sh}});return best}
function indTick(){if(G.off!==1||G.n.q<6||sxOpen().some(s=>s.k==="sec")||G.n.q-((G.me.indq)||-99)<20)return;
 // Older saves retain their schedule. New Michigan careers use the saved
 // career seed so a player ID of zero cannot synchronize every factory slump.
 const key=G.home==="MI"&&G.me.dst0?.miSite?(G.pws||1):(G.me.id||1);
 const b=indLQ();if(!b||hn(key,G.n.q+409)>=.1*(b.lq-1))return;G.me.indq=G.n.q;const z=G.S[G.home],jobs=Math.round(z.pop*1e6*z.ls*(1-z.u/100)*b.sh*.06),I=INDS[b.k];
 const s=sxMake("sec",G.home,{},{k:b.k,i:b.i,jobs,lq:+b.lq.toFixed(2),f0:G.S[G.home].ec.ind[b.i].f,aid:0},`${I.why} ${sn(G.home)} depends on ${I.n} more than most states do (${b.lq.toFixed(1)} times the national share of jobs), so a bad stretch here is a state problem and not just an industry’s.`,{her:`${I.n} is struggling in ${sn(G.home)}.`,dis:`Critics say the governor was slow to help ${I.tag}.`});s.t=STY.sec.title(s);
 sxJobs(G.home,b.i,-jobs);sxLog(s,`About ${jobs.toLocaleString()} jobs are at risk in ${I.n}.`)}
// What the aid costs follows the state's size: about $10,000 for each job at risk, and never more than 2% of a year's revenue, so Wyoming is not priced like Texas.
function secM(d){const z=G.S[G.home];return Math.max(5,Math.min(Math.round(d.jobs*.01),Math.round(rev(z)*z.pop*.02)))}
// Fictional state supplement to employer Work Share plans. The duration,
// reserve cost and job effects are simulation parameters, not benefit rules.
function miShare(s){
 if(s.sc!=="MI"||s.d.k!=="mfg")return null;
 return {cost:Math.round(secM(s.d)*.4),jobs:Math.round(s.d.jobs*.35),outreach:Math.round(s.d.jobs*.15)}
}
STY.sec={gap:99,title:s=>`${sn(s.sc)}’s ${INDS[s.d.k].n} under strain`,scan:()=>[],urgent:()=>false,
 step(s){const d=s.d,age=G.n.q-s.t0;if(d.aid!==3&&(G.off!==1||s.sc!==G.home)){sxEnd(s,"You left the governor’s office; the problem passed to your successor.");return}
  if(d.aid===-1){
   if(s.stg===1||age>=4)sxEnd(s,"No state aid was issued. Employers and workers faced the slump on their own.");
   return
  }
  if(d.aid===3){
   // Employers still review their plans if the governor leaves office.
   if(!s.open||G.n.q-d.share.q<4)return;
   const z=G.S[s.sc].ec.ind[d.i],lost=z.d<1?Math.round(d.share.jobs*.5):0;
   if(lost)sxJobs(s.sc,d.i,-lost);
   const result=lost?"Orders were weak at the review. Employers cut "+lost.toLocaleString()+" jobs as support expired.":"Orders supported a return to normal hours. Participating plants restored full shifts.";
   s.slant={}; // Opening reactions describe the slump, not the staffing review.
   sxCover(s,"Michigan plants review Work Share shifts",result,"A year of shorter shifts ends","Michigan employers review staffing");
   sxEnd(s,result);return
  }
  if(s.stg===0&&d.aid&&age>=4){sxStage(s,1)}else if(s.stg===1&&age>=6)sxEnd(s,`The industry has found its footing. ${d.aid===2?"Retrained workers filled new jobs, but the relief you wrote ran out.":d.aid===1?"The tax relief stopped as promised.":"It recovered on its own."}`);else if(s.stg===0&&age>=7)sxEnd(s,"The slump ran its course without a decision from you.")},
 ask(s){const d=s.d,I=INDS[d.k],M=secM(d);if(s.sc!==G.home||G.off!==1)return null;
  if(d.aid===-1||d.aid===3)return null;
  const share=miShare(s);
  if(s.stg===0&&!d.aid)return{t:`${sn(s.sc)}’s ${I.n} under strain`,body:s.why+(share?` Plants can cut hours by 20% through Work Share. Recruiting employers could keep ${share.outreach.toLocaleString()} workers on payroll, or a state supplement could reach ${share.jobs.toLocaleString()}. After a year, weak orders could cost half those jobs.`:""),why:`Tax relief is quick and benefits employers whether or not they keep staff. Retraining is slower and reaches workers directly. Doing nothing saves money and leaves a slump to run.${sxRes(s.sc)<(share?share.cost:Math.round(M*.6))?` The state’s reserves are ${sxM(Math.max(0,sxRes(s.sc)))}, which ${share?"cannot cover a new spending commitment. Recruiting employers costs one schedule slot.":"cannot pay for either program."}`:""}`,opts:[
   {id:"tax",l:`Offer tax relief to ${I.tag} (${sxM(M)})`,lock:sxLock(sxRes(s.sc)>=M,"reserves are too thin")},{id:"train",l:`Fund retraining (${sxM(Math.round(M*.6))})`,lock:sxLock(sxRes(s.sc)>=Math.round(M*.6),"reserves are too thin")},
   ...(share?[{id:"recruitShare",l:"Recruit employers for Work Share (1 slot)"},{id:"share",l:`Supplement Work Share for one year (${sxM(share.cost)})`,lock:sxLock(sxRes(s.sc)>=share.cost,"reserves are too thin")}]:[]),
   {id:"none",l:"Let it run its course"}]};
  if(s.stg===1)return{t:`${I.n}: extend your help?`,body:`${d.aid===1?"The tax relief is about to end.":"The retraining program has placed some workers."} Employers and unions want it renewed.`,why:`Extending the program costs ${sxM(M)} at current rates. Ending it on schedule keeps your word.`,opts:[{id:"ext",l:`Extend it (${sxM(M)})`,lock:sxLock(sxRes(s.sc)>=M,"reserves are too thin")},{id:"end",l:"End it on schedule"}]};
  return null},
 act(s,oid){const d=s.d,I=INDS[d.k],M=secM(d);
  if(oid==="share"||oid==="recruitShare"){
   const offer=miShare(s),recruit=oid==="recruitShare";
   if(!offer||s.stg!==0||d.aid||G.off!==1||s.sc!==G.home)return false;
   if(recruit){
    if(!sxSlot())return false;
    offer.cost=0;offer.jobs=offer.outreach
   }else if(sxRes(s.sc)<offer.cost)return false;
   d.aid=3;d.share={...offer,q:G.n.q};sxPay(s.sc,offer.cost);sxJobs(s.sc,d.i,offer.jobs);
   return `${recruit?"You brought employers into Work Share without a state supplement.":"Michigan committed "+sxM(offer.cost)+"."} About ${offer.jobs.toLocaleString()} workers stay on shorter shifts. Employers will review orders in four quarters.`
  }
  if(s.stg===0){if(oid==="tax"){d.aid=1;sxPay(s.sc,M);sxJobs(s.sc,d.i,Math.round(d.jobs*.5));G.grp.cha.rel=cl(G.grp.cha.rel+3,-100,100);pub("service",.5,`You gave tax relief to ${I.tag}`);return`Relief of ${sxM(M)} keeps about half the jobs at risk.`}
   if(oid==="train"){d.aid=2;sxPay(s.sc,Math.round(M*.6));sxJobs(s.sc,d.i,Math.round(d.jobs*.2));pub("service",.6,"You funded retraining for laid-off workers");return"Retraining begins. It will take a few quarters to show."}
   d.aid=-1;pub("service",-.5,`You left ${I.n} to the market`);return"No help is coming from the state."}
  if(oid==="ext"){sxPay(s.sc,M);sxJobs(s.sc,d.i,Math.round(d.jobs*(d.aid===2?.3:.15)));sxEnd(s,"You extended the help. The industry stabilized, at a price.");return"Extended."}
  sxEnd(s,"You ended the help on schedule.");pub("service",-.2,"You ended help for a struggling industry");return"The help ends as promised."},
 /* silence is the same choice as standing aside, so it costs the same */
 auto(s){STY.sec.act(s,s.stg===0?"none":"end");return s.stg===0?"The slump continued without a decision from you.":"The help lapsed."}};

// A governor is shown a plant search only when the state is a plausible site for it: the plant's industry is at least about as common in the state as nationally (location quotient 0.95 or more).
// Other governors' states still compete for it off screen; the player is just not shown a contest they could not win.
function lqOf(st,i){let n=0,T=0;for(const k in G.S){const z=G.S[k];n+=z.ec.ind[i].sh*z.pop;T+=z.pop}const z=G.S[st].ec.ind[i];return z.sh/(n/T)}
(function(){const old=STY.site.scan;STY.site.scan=function(){const o=old.call(STY.site);if(G.off!==1)return o;return o.filter(c=>{const b=G.sx.biz.find(x=>"site"+x.id===c.key);return b&&lqOf(G.home,b.ind)>=.95})}})();
// A governor's story list is about their own state: housing and plant-closing stories for other states are not shown to them.
for(const k of["hou","clo"]){const old=STY[k].scan;STY[k].scan=function(){const o=old.call(STY[k]);return G.off===1?o.filter(c=>c.sc===G.home):o}}
