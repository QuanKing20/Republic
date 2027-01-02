"use strict";
// Foreign affairs and defense (M17). Defense spending (G.F.dfx, set by Congress, the President and the annual budget) builds readiness (G.fr.rd) slowly.
// World tension (G.fr.tn) drifts on the story random stream: tariffs and strained alliances raise it, readiness and allied confidence lower it.
// When tension runs high a crisis story opens (STY.frc). Responses act on the real model: federal debt (G.F.debt), the national supply shock (G.n.sk),
// readiness, allied confidence and public opinion. Only the President commands; members of Congress can hold hearings. State officials only read the briefing.
const FRK={
 border:{t:"Clash on a disputed frontier",why:"Forces of a rival power and an allied nation exchanged fire on a disputed frontier. The ally has asked for support and the rival has warned against interference.",news:"Fighting erupts on a disputed frontier",nb:"A rival power and an American ally exchanged fire overnight. Allied governments are watching Washington."},
 cyber:{t:"Cyberattack on American infrastructure",why:"Hackers linked to a foreign government disrupted payment systems and parts of the power grid. Companies are restoring service and investigators are tracing the intrusion.",news:"Cyberattack disrupts payments and power",nb:"Officials say a foreign government is behind the intrusion. Businesses report days of lost sales."},
 oil:{t:"Oil supply disrupted overseas",why:"A conflict abroad has closed a major shipping route. Crude oil prices are jumping and analysts expect higher gasoline and shipping costs.",news:"Oil jumps as a shipping route closes",nb:"Prices at the pump are rising and airlines and trucking firms warn of higher costs."},
 // three more kinds reach a President (docs/research/crises-abroad.md): the record of real crises is not only borders and shipping
 test:{t:"A hostile power tests a nuclear weapon",why:"A government already under sanctions has set off a nuclear device underground and says it can now fit one to a missile. Neighboring allies want to know what Washington will do.",news:"Nuclear test alarms the world",nb:"Seismic stations picked up the blast before dawn. Allies nearby have called emergency meetings.",pres:1},
 chem:{t:"Chemical weapons used on civilians",why:"A government fighting a civil war appears to have used a banned gas on a rebel town. Hundreds are reported dead, and allies are asking whether Washington will answer.",news:"Gas attack kills hundreds in a civil war",nb:"Doctors describe victims who could not breathe. The government denies it used a banned weapon.",pres:1},
 embassy:{t:"American embassy under siege",why:"Armed men backed by a foreign government have surrounded an American embassy, and staff are sheltering inside. Local police have pulled back.",news:"Armed crowd surrounds an American embassy",nb:"Families of the staff are waiting for word. The host government says it is trying to restore order.",pres:1},
 ally:{t:"An ally asks for help",why:"A treaty ally faces a military buildup on its border and has asked Washington for ships, aircraft and a public show of support.",news:"An ally appeals to Washington",nb:"The government of a treaty ally asked for American forces as tensions on its border rise."}};
// all chance here comes from hashes of a per-game seed and the quarter, so it never consumes (or disturbs) any random stream
function frInit(){return G.fr||(G.fr={tn:38,rd:50,al:60,n:0,last:-9,sd:Math.abs(Math.floor(R))%100003})}
const frH=(f,a,b)=>hn(f.sd+a,b);
const frLine=()=>{const f=G.fr||{tn:38,rd:50,al:60};const w=(v,a,b,c)=>v>=62?a:v>=42?b:c;return`The armed forces are ${w(f.rd,"well prepared","reasonably prepared","poorly prepared")}, allies ${w(f.al,"trust us","have some doubts","are losing faith in us")}, and the world is ${w(f.tn,"tense","uneasy","calm")}.`};
function frTick(){const f=frInit(),F=G.F,n=G.n;if(!F)return;
 const tgt=cl(50+55*((F.dfx||1)-1),10,95);f.rd=cl(f.rd+.08*(tgt-f.rd),5,100);
 f.al=cl(f.al+.05*(58-f.al)-.04*Math.max(0,(n.tf||0)-4),0,100);
 f.tn=cl(f.tn+.06*(38-f.tn)+(frH(f,1,n.q)-.5)*14+.18*Math.max(0,(n.tf||0)-3)-.05*(f.rd-50)-.04*(f.al-60),5,95)}
// the President (player or not) is the face of the response
const frPres=()=>G.prs&&who(G.prs.id)?G.prs:null,PLPRES=()=>G.off==2;
// What talking looks like, and how it ends, for each kind of crisis: a border clash and a cyberattack are not settled in the same sentence.
const FRTALK={border:"Envoys go back and forth between the two capitals for weeks. Allies agree to watch the frontier, so that neither side can claim the other fired first.",
 cyber:"Your diplomats show allies the evidence and ask them to say together who did it. The hackers’ government denies everything, and is told what will happen the next time.",
 oil:"Diplomats press both sides of the war to let tankers through, and allies with stores of oil agree to share them.",
 test:"Envoys meet in a third country for weeks. Neighboring allies take part, and hear from you before they hear from anybody else.",
 chem:"Your diplomats ask for international inspectors to be let into the town. Allies carry the demand to governments that do not answer your calls.",
 embassy:"The talks go through a neutral government, one telephone call at a time, and the staff inside are told what is being said.",
 ally:"Your envoy goes to the ally first and to its neighbor second. Other allies send envoys of their own, so nobody at the table thinks the ally is alone."},
FREND={border:["The guns on the frontier have been quiet for months.","Patrols still glare at each other across the frontier, but nobody is shooting."],cyber:["No new attack has come through the networks.","Hackers still probe the networks, but nothing has gone dark again."],oil:["Tankers are using the route again.","The route is still dangerous, though shipping has found ways around it."],
 test:["There has been no second nuclear test.","The weapons program goes on, but there has been no second test."],chem:["There has been no second gas attack.","The civil war goes on, without another gas attack."],embassy:["The crowd is gone, and the embassy is open again.","The embassy works behind closed gates, and the staff are safe."],ally:["The troops across the ally’s border have gone back to their bases.","The buildup across the ally’s border has stopped growing, but it has not gone away."]};
function frFx(s,o){const d=s.d,F=G.F,n=G.n,f=frInit(),sv=d.sev,ally=Math.max(.3,f.al/60);let t="";
 if(o=="deploy"){const c=Math.round(10*sv*(1.4-f.rd/100)*10)/10;fxOneOff(c);f.tn=cl(f.tn-9*sv*(f.rd/100+.35),5,95);f.rd=cl(f.rd-6*sv,5,100);f.al=cl(f.al+4,0,100);Object.assign(s.d,{dq:G.n.q,wp:1,c});sxStage(s,1);t=`Forces deploy. The operation costs about $${c} billion and wears on readiness. The President's report to Congress is due within 48 hours, and the 60-day War Powers clock is running.`}
 // An attack through a network is answered through a network, not with ships: no troops go in, so no 60-day clock; the committees get a written notice within 48 hours (10 U.S.C. 395; docs/research/crises-abroad.md).
 else if(o=="strike"){const c=Math.round(sv*10)/10;fxOneOff(c);f.tn=cl(f.tn-4.5*sv*(f.rd/100+.35),5,95);f.rd=cl(f.rd-sv,5,100);f.al=cl(f.al+1,0,100);t=`The military’s cyber force shuts down the hackers’ networks for several days. It costs about $${c} billion. The Armed Services committees of Congress get a written notice within 48 hours.`}
 else if(o=="sanction"){n.sk=(n.sk||0)+.22*sv;f.tn=cl(f.tn-5*sv*ally,5,95);f.al=cl(f.al-3,0,100);t="Sanctions take effect. They squeeze the rival, and the disruption raises prices at home."}
 else if(o=="talks"){f.tn=cl(f.tn-8*sv*ally,5,95);f.al=cl(f.al+2,0,100);t=FRTALK[d.ty]||FRTALK.border}
 else{f.tn=cl(f.tn+6*sv,5,95);f.al=cl(f.al-4,0,100);pub("foreign",-.4*sv,"The White House waited as a foreign crisis deepened");t="No response. The crisis deepens and allies question American resolve."}
 s.d.res=o;return t}
// ---- War Powers Resolution (50 U.S.C. 1541-1548; see docs/research/war-powers.md). A deployment into hostilities starts a 60-day clock (about one quarter here); unless Congress authorizes it the forces must come home, and
// presidents in practice continue on Article II authority and pay a political price. Authorization is a real vote by the 435 and 100 members, each judged on their own defense and foreign-policy beliefs, party and the crisis; both
// chambers need a majority (joint resolutions of this kind use expedited procedures, 50 U.S.C. 1546a).
const wpPres=()=>(G.prs&&G.prs.p)||G.n.pp||"R",
 wpOpp=()=>{const p=wpPres();return((G.ld.USH&&G.ld.USH.maj!==p?1:0)+(G.ld.USS&&G.ld.USS.maj!==p?1:0))/2};
function wpVote(sv){const f=frInit(),p=wpPres(),q=G.n.q,o={ok:true};
 for(const ch of["USH","USS"]){let y=0,n=0;const by={},M=members(ch);for(const m of M){if(!m||!m.p)continue;const b=posOf(m),
   x=.5*b[POLX.defense]+.2*b[POLX.foreign]+(m.p==p?1:m.p=="I"?0:-.8)+.35*(sv-1)+(f.al-60)/100+(hn(f.sd+(m.id%9973),q+31)-.5)*1.2;
  const k=by[m.p]||(by[m.p]=[0,0]);if(x>.35){y++;k[0]++}else{n++;k[1]++}}
  // A President asking for authorization has the Vice President's support on a tied Senate vote.
  const roll={M,y,n,p:0},vp=vpTie(ch,roll);o[ch]={y,n,by};if(vp)o[ch].vp=1;if(!carried(ch,roll)&&!vp)o.ok=false}
 return o}
function wpAuthorize(s){const d=s.d,f=frInit(),r=wpVote(d.sev),line=`House ${r.USH.y}–${r.USH.n}, Senate ${r.USS.y}–${r.USS.n}${r.USS.vp?` (${vpName()} voted Yea to break the tie)`:""}`;d.vote=[r.USH.y,r.USH.n,r.USS.y,r.USS.n];
 if(r.ok){d.wp=2;d.wpd=1;f.al=cl(f.al+3,0,100);if(PLPRES())pub("foreign",.6,"Congress authorized the use of force");news("Congress authorizes the use of force",`The House and Senate approve the deployment (${line}). The War Powers clock no longer applies.`);alog("foreign",`Congress authorizes a military deployment (${line})`,{w:2});return`Congress authorizes the deployment (${line}).`}
 d.wp=3;if(PLPRES())pub("foreign",-.8,"Congress refused to authorize the deployment");news("Congress refuses to authorize the deployment",`Lawmakers reject the resolution (${line}). Under the War Powers Resolution the forces must come home unless the President acts on constitutional authority alone.`);alog("foreign",`Congress refuses to authorize a deployment (${line})`,{w:2});
 return`Congress refuses (${line}). You can withdraw the forces or continue without authorization.`}
function wpRecall(s){const d=s.d,f=frInit();d.wp=4;d.wpd=1;f.tn=cl(f.tn+3*d.sev,5,95);f.rd=cl(f.rd+2,5,100);f.al=cl(f.al-(d.vote?3:1.5),0,100);
 return`The forces come home. ${d.vote?"Congress had refused, so the withdrawal ends the dispute.":"Withdrawing inside the clock keeps the dispute from starting."} Tension rises as the pressure eases.`}
// each quarter of a deployment: upkeep, then (past the 60-day clock, without authorization) congressional oversight
function wpStep(s){const d=s.d,f=frInit(),da=G.n.q-d.dq;if(d.wp===4||d.dq==null)return;
 if(da>=1){fxOneOff(d.c*.3);f.rd=cl(f.rd-1.2*d.sev,5,100)}
 if(!PLPRES()&&d.wp===1&&da>=1&&!d.seek){d.seek=1;if(wpVote(d.sev).ok)sxLog(s,wpAuthorize(s)); // a President asks only when the count is there (1991 and 2002 asked and won; Syria 2013 asked and backed away)
  else{d.wpd=1;sxLog(s,"The President continues on constitutional authority and files the required report.")}}
 if((d.wp===1||d.wp===3)&&da>=2){const opp=wpOpp(),k=(d.wp===3?1.8:1)*(d.cons?.6:1);if(PLPRES())pub("foreign",-(.15+.35*opp)*k,"The deployment has outlasted the War Powers Resolution's 60 days without authorization");
  // Funding limits must never undo an existing deeper deficit-deal cut.
  if(opp>0&&G.F)G.F.dfx=Math.min(G.F.dfx,Math.max(.6,G.F.dfx*(1-.012*opp*k)));
  if(!d.ovs){d.ovs=1;news("Lawmakers say the deployment has outrun the War Powers clock",`The 60 days have passed without an authorization. ${opp>0?"Opposition leaders in Congress threaten funding limits.":"Members of both parties ask for a vote."}`);sxLog(s,"Oversight begins: the clock has run without authorization.")}}}
STY.frc={title:s=>s.d.t,gap:8,
 scan(){const f=frInit(),b=(f.tn-44)/10;if(G.off<0||G.n.q<8||b<.1||G.n.q-f.last<6)return[];return[{key:"fr"+Math.floor(G.n.q/4),sc:G.home,w:5+b*5,cool:6,go:()=>STY.frc.mk()}]},
 mk(){const f=frInit(),L=PLPRES()?Object.keys(FRK).filter(k=>!(f.ks||[]).includes(k)):["border","cyber","oil","ally"],/* a President never meets a kind again until three others have come */K=L[Math.floor(frH(f,2,G.n.q)*L.length)],sv=Math.round(cl(1+(f.tn-46)/20-(f.rd-50)/70,.5,2.5)*10)/10,k=FRK[K],p=frPres();
  f.last=G.n.q;f.n++;if(PLPRES())f.ks=[...(f.ks||[]),K].slice(-3);
  const s=sxMake("frc",G.home,p&&!p.P?{p:{k:"p",id:p.id}}:{},{t:k.t,ty:K,sev:sv,res:0},k.why,{her:"Defense hawks demand a firm response.",dis:"Critics say the administration let tensions build."});
  sxLog(s,PLPRES()?k.nb.split(". ")[0].replace(/\.$/,"")+".":k.t+".");sxCover(s,k.news,k.nb,"A foreign crisis tests Washington","A foreign crisis tests the administration");
  if(K=="oil")G.n.sk=(G.n.sk||0)+.3*sv;if(K=="cyber"){G.n.sk=(G.n.sk||0)+.12*sv;fxOneOff(3*sv)}
  return s},
 urgent:s=>s.stg==0&&PLPRES(),
 step(s){const age=G.n.q-s.t0,f=frInit();
  if(!s.d.res&&!PLPRES()&&age>=2){const o=f.rd>=20&&(f.rd>=55||frH(f,3,G.n.q)<.35)?s.d.ty==="cyber"?"strike":"deploy":"talks";sxLog(s,frFx(s,o))}
  if(!s.d.res&&PLPRES()&&age>=3){sxLog(s,frFx(s,"none"))}
  if(s.d.res=="deploy")wpStep(s);
  if(s.d.res&&age>=4&&(s.d.truth==null||s.d.rev||!PLPRES()))sxEnd(s,(FREND[s.d.ty]||["Tension eased.","The standoff continues but has stopped escalating."])[f.tn<40?0:1])},
 ask(s){const d=s.d;if(PLPRES()&&d.res==="deploy"&&!d.wpd&&(d.wp===1||d.wp===3)&&G.n.q>d.dq){const f=frInit(),ref=d.wp===3,opts=[];
  if(!ref)opts.push({id:"auth",l:"Ask Congress to authorize the deployment (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")});
  opts.push({id:"own",l:ref?"Continue without authorization":"Continue on your own constitutional authority"});opts.push({id:"recall",l:"Withdraw the forces"});
  return{t:"War Powers: the 60-day clock",body:ref?`Congress refused (House ${d.vote[0]}–${d.vote[1]}, Senate ${d.vote[2]}–${d.vote[3]}). The forces are still deployed.`:`Your report went to Congress within 48 hours and the 60 days are nearly up. Without an authorization the War Powers Resolution requires the forces to come home.`,
   why:`Authorization is a real vote of the House and Senate, member by member, on each one's own views on defense and foreign policy, party and the crisis. ${wpOpp()>0?"The other party controls "+(wpOpp()==1?"both chambers":"a chamber")+", so oversight and funding limits would follow a deployment without authorization.":"Your party controls both chambers, so authorization is likelier and oversight milder."} Every President since 1973 has said the resolution unduly limits the office, and most have continued; the cost is political and in the budget.`,dl:1,opts}}
 if(!PLPRES()||d.res)return null;const f=frInit(),opts=[];
  opts.push(d.ty==="cyber"?{id:"strike",l:"Strike back at the hackers’ networks",lock:sxLock(f.rd>=20,"forces are not ready")}:{id:"deploy",l:"Deploy forces and ships",lock:sxLock(f.rd>=20,"forces are not ready")});
  opts.push({id:"sanction",l:"Impose sanctions"});
  opts.push({id:"talks",l:"Lead a diplomatic effort (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")});
  opts.push({id:"wait",l:"Wait and watch"});
  return{t:s.d.t,body:s.why,why:`Readiness is ${Math.round(f.rd)} of 100, allied confidence ${Math.round(f.al)} and world tension ${Math.round(f.tn)}. ${d.ty==="cyber"?"Striking back needs ready forces, but no troops":"Deployments cost money and use up readiness"}; sanctions raise prices at home; talks work better when allies trust you; waiting lets the crisis grow.`,dl:2,opts}},
 act(s,oid){const d=s.d;if(d.res==="deploy"&&(oid==="auth"||oid==="own"||oid==="recall")){
  if(oid==="auth"){if(!sxSlot())return false;return wpAuthorize(s)}
  if(oid==="recall")return wpRecall(s);
  d.wpd=1;d.def=d.wp===3?1:0;return d.wp===3?"You keep the forces in place against Congress's vote. Lawmakers will respond.":"You continue on your own authority and file the report. If Congress does not act, oversight begins when the clock runs out."}
 if(oid=="talks"&&!sxSlot())return false;return frFx(s,oid=="wait"?"none":oid)},
 auto:()=>"No order was given, and the crisis goes on."};
SXC.frc=["#7a8fb5","bell","Foreign affairs"];
