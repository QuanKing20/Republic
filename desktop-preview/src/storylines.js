"use strict";
// Multi-year storylines that grow out of where the player governs and what the player has done (see docs/research/storylines-1225.md).
// They start from game events through `insStart`/`burStart`, use no random draws of their own (`hn` only) and so leave every other seed's story stream alone.
// Each stage is a decision whose answer closes off others; every ending is written into the almanac (History) by `sxEnd`.

// ---- hazards by state: disasters strike where the hazard is (a wildfire in Wyoming, a hurricane in Texas), not uniformly.
// Source: FEMA National Risk Index hazard ranks, simplified to the main perils (docs/research/storylines-1225.md).
const HAZ=(()=>{const m={},put=(l,k)=>l.split(" ").forEach(s=>m[s]=k);
 put("FL LA MS AL GA SC NC",["Hurricane","Flood","Tornado outbreak"]);put("TX",["Hurricane","Tornado outbreak","Wildfire","Flood"]);
 put("NJ NY CT RI MA DE MD VA ME NH HI",["Flood","Hurricane"]);put("PA VT WV",["Flood","Tornado outbreak"]);
 put("OH IN IL MI WI MN IA MO KS NE SD ND KY TN AR OK",["Tornado outbreak","Flood"]);
 put("CA OR WA ID MT NV UT AZ NM CO WY AK",["Wildfire","Flood"]);return m})();
const hazOf=id=>HAZ[id]||["Flood","Tornado outbreak"];

// ---- "The insurer of last resort": a disaster in a hazard state strains the property insurance market for years.
// Real institutions: Florida's Citizens Property Insurance Corporation, the California FAIR Plan (wildfire), Texas Windstorm Insurance Association, Louisiana Citizens.
const LASTR={FL:"Citizens Property Insurance Corporation",CA:"the California FAIR Plan",TX:"the Texas Windstorm Insurance Association",LA:"Louisiana Citizens Property Insurance Corporation"},
 lastr=st=>LASTR[st]||"the state’s insurer of last resort",
 insBase=st=>Math.round(10*G.S[st].pop)+20; // $ millions: scale of a state backstop
function insStart(d){if(!G.sx||typeof sxMake!=="function"||!d||d.st!==G.home||G.off!==1)return;if(d.kind!=="Hurricane"&&d.kind!=="Wildfire")return;
 if(!hazOf(d.st).slice(0,2).includes(d.kind)||sxOpen().some(s=>s.k==="ins")||hn(d.id,d.q+71)>.7)return;
 const L=lastr(d.st);const st0=sxMake("ins",d.st,{},{kind:d.kind,dq:d.q,pol:.12,rate:"",fund:0,test:0},`The ${d.kind.toLowerCase()} left insurers with claims they say they cannot cover at today’s prices. They are asking to raise rates or leave, and every policy they drop lands at ${L}.`,{her:`Insurers warn that homeowners will lose coverage after the ${d.kind.toLowerCase()}.`,dis:"Consumer groups say insurers are using one storm to push rates up."});st0.t=STY.ins.title(st0)}
STY.ins={gap:99,title:s=>`${sn(s.sc)} insurance market after the ${s.d.kind.toLowerCase()}`,scan:()=>[],urgent:()=>false,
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
  if(s.stg===0&&!d.rate)return{t:`Insurers want out after the ${d.kind.toLowerCase()}`,body:s.why,why:"Approving the increase keeps insurers writing policies but homeowners pay. A freeze is popular today and fills the state plan tomorrow. A backstop costs real reserves now. What you decide shapes the plan’s size in a year.",dl:3,opts:[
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
   if(oid==="blame"){if(h){const a=agOf("S","jus");remember(h,"betray",-6,"you blamed them for a file you let close",0);if(headOf(a)&&headOf(a).id===h.id&&typeof exLeave==="function")exLeave("S",a,"was blamed for a closed investigation")}pub("integrity",-.8,"You blamed an official for a decision your office let stand");return"You named the department head. They resigned within days."}
   if(oid==="spin"){d.denied=1;return"You defended the closure as an evidence call; the reporter kept digging."}
   if(oid==="stone")d.denied=1;return oid==="stone"?"You declined to comment.":"You said so."}
  d.res=oid;return oid==="priv"?"You asserted privilege over the memos.":"You handed the communications over."},
 auto:s=>"The deadline passed without an answer."};
