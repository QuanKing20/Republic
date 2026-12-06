"use strict";
// Foreign affairs and defense (M17). Defense spending (G.F.dfx, set by Congress, the President and the annual budget) builds readiness (G.fr.rd) slowly.
// World tension (G.fr.tn) drifts on the story random stream: tariffs and strained alliances raise it, readiness and allied confidence lower it.
// When tension runs high a crisis story opens (STY.frc). Responses act on the real model: federal debt (G.F.debt), the national supply shock (G.n.sk),
// readiness, allied confidence and public opinion. Only the President commands; members of Congress can hold hearings. State officials only read the briefing.
const FRK={
 border:{t:"Clash on a disputed frontier",why:"Forces of a rival power and an allied nation exchanged fire on a disputed frontier. The ally has asked for support and the rival has warned against interference.",news:"Fighting erupts on a disputed frontier",nb:"A rival power and an American ally exchanged fire overnight. Allied governments are watching Washington."},
 cyber:{t:"Cyberattack on American infrastructure",why:"Hackers linked to a foreign government disrupted payment systems and parts of the power grid. Companies are restoring service and investigators are tracing the intrusion.",news:"Cyberattack disrupts payments and power",nb:"Officials say a foreign government is behind the intrusion. Businesses report days of lost sales."},
 oil:{t:"Oil supply disrupted overseas",why:"A conflict abroad has closed a major shipping route. Crude oil prices are jumping and analysts expect higher gasoline and shipping costs.",news:"Oil jumps as a shipping route closes",nb:"Prices at the pump are rising and airlines and trucking firms warn of higher costs."},
 ally:{t:"An ally asks for help",why:"A treaty ally faces a military buildup on its border and has asked Washington for ships, aircraft and a public show of support.",news:"An ally appeals to Washington",nb:"The government of a treaty ally asked for American forces as tensions on its border rise."}};
// all chance here comes from hashes of a per-game seed and the quarter, so it never consumes (or disturbs) any random stream
function frInit(){return G.fr||(G.fr={tn:38,rd:50,al:60,n:0,last:-9,sd:Math.abs(Math.floor(R))%100003})}
const frH=(f,a,b)=>hn(f.sd+a,b);
const frLine=()=>{const f=G.fr||{tn:38,rd:50,al:60};return`Readiness ${Math.round(f.rd)}/100 · allied confidence ${Math.round(f.al)}/100 · world tension ${Math.round(f.tn)}/100.`};
function frTick(){const f=frInit(),F=G.F,n=G.n;if(!F)return;
 const tgt=cl(50+55*((F.dfx||1)-1),10,95);f.rd=cl(f.rd+.08*(tgt-f.rd),5,100);
 f.al=cl(f.al+.05*(58-f.al)-.04*Math.max(0,(n.tf||0)-4),0,100);
 f.tn=cl(f.tn+.06*(38-f.tn)+(frH(f,1,n.q)-.5)*14+.18*Math.max(0,(n.tf||0)-3)-.05*(f.rd-50)-.04*(f.al-60),5,95)}
// the President (player or not) is the face of the response
const frPres=()=>G.prs&&who(G.prs.id)?G.prs:null,PLPRES=()=>G.off==2;
function frFx(s,o){const d=s.d,F=G.F,n=G.n,f=frInit(),sv=d.sev,ally=Math.max(.3,f.al/60);let t="";
 if(o=="deploy"){const c=Math.round(10*sv*(1.4-f.rd/100)*10)/10;fxOneOff(c);f.tn=cl(f.tn-9*sv*(f.rd/100+.35),5,95);f.rd=cl(f.rd-6*sv,5,100);f.al=cl(f.al+4,0,100);t=`Forces deploy. The operation costs about $${c} billion and wears on readiness.`}
 else if(o=="sanction"){n.sk=(n.sk||0)+.22*sv;f.tn=cl(f.tn-5*sv*ally,5,95);f.al=cl(f.al-3,0,100);t="Sanctions take effect. They squeeze the rival, and the disruption raises prices at home."}
 else if(o=="talks"){f.tn=cl(f.tn-8*sv*ally,5,95);f.al=cl(f.al+2,0,100);t="Diplomats work the problem for weeks. Allies, trusted to share the burden, hold the line."}
 else{f.tn=cl(f.tn+6*sv,5,95);f.al=cl(f.al-4,0,100);pub("foreign",-1.2*sv,"The White House waited as a foreign crisis deepened");t="No response. The crisis deepens and allies question American resolve."}
 s.d.res=o;return t}
STY.frc={title:s=>s.d.t,gap:8,
 scan(){const f=frInit(),b=(f.tn-44)/10;if(G.off<0||G.n.q<8||b<.1||G.n.q-f.last<6)return[];return[{key:"fr"+Math.floor(G.n.q/4),sc:G.home,w:5+b*5,cool:6,go:()=>STY.frc.mk()}]},
 mk(){const f=frInit(),K=["border","cyber","oil","ally"][Math.floor(frH(f,2,G.n.q)*4)],sv=Math.round(cl(1+(f.tn-46)/20-(f.rd-50)/70,.5,2.5)*10)/10,k=FRK[K],p=frPres();
  f.last=G.n.q;f.n++;
  const s=sxMake("frc",G.home,p&&!p.P?{p:{k:"p",id:p.id}}:{},{t:k.t,ty:K,sev:sv,res:0},k.why,{her:"Defense hawks demand a firm response.",dis:"Critics say the administration let tensions build."});
  sxLog(s,k.t+".");sxCover(s,k.news,k.nb,"A foreign crisis tests Washington","A foreign crisis tests the administration");
  if(K=="oil")G.n.sk=(G.n.sk||0)+.3*sv;if(K=="cyber"){G.n.sk=(G.n.sk||0)+.12*sv;fxOneOff(3*sv)}
  return s},
 urgent:s=>s.stg==0&&PLPRES(),
 step(s){const age=G.n.q-s.t0,f=frInit();
  if(!s.d.res&&!PLPRES()&&age>=2){const o=f.rd>=55||frH(f,3,G.n.q)<.35?"deploy":"talks";sxLog(s,frFx(s,o))}
  if(!s.d.res&&PLPRES()&&age>=3){sxLog(s,frFx(s,"none"))}
  if(s.d.res&&age>=4)sxEnd(s,f.tn<40?"Tension eased.":"The standoff continues but has stopped escalating.")},
 ask(s){if(!PLPRES()||s.d.res)return null;const f=frInit(),opts=[];
  opts.push({id:"deploy",l:"Deploy forces and ships",lock:sxLock(f.rd>=20,"forces are not ready")});
  opts.push({id:"sanction",l:"Impose sanctions"});
  opts.push({id:"talks",l:"Lead a diplomatic effort (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")});
  opts.push({id:"wait",l:"Wait and watch"});
  return{t:s.d.t,body:s.why,why:`Readiness is ${Math.round(f.rd)} of 100, allied confidence ${Math.round(f.al)} and world tension ${Math.round(f.tn)}. Deployments cost money and use up readiness; sanctions raise prices at home; talks work better when allies trust you; waiting lets the crisis grow.`,dl:2,opts}},
 act(s,oid){if(oid=="talks"&&!sxSlot())return false;return frFx(s,oid=="wait"?"none":oid)},
 auto:()=>"The crisis passed without a decision."};
SXC.frc=["#7a8fb5","bell","Foreign affairs"];
