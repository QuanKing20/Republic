// NPC political decision architecture (docs/research/npc-decision.md). Utility-based, explainable, deterministic.
// Every NPC option gets a utility made of NAMED terms (like the vote model V()), so a decision can be shown to the player and tested. Nothing here uses rnd():
// ties and chance come from hn(id, quarter). Reading functions (mdGoals, mdUtil, mdWhy) are pure; only mdPlanTick writes (m.pl), and only from the tick.
// Rungs: SH "seat", SS "ss", USH "ush", USS "uss", governor "gov", President "pres". Eligibility (age, term limits, filing) is law and is never overridden here.
const MDV={seat:1,ss:2,ush:3.2,uss:4.5,gov:4.2,pres:6.5},MDN={get seat(){const n=loHouse(G&&G.home);return n=="State House"?"the state House":"the "+n},ss:"the state Senate",ush:"the U.S. House",uss:"the U.S. Senate",gov:"the governor’s office",pres:"the presidency"},
 MDCH={SH:"seat",SS:"ss",USH:"ush",USS:"uss"},MDK=["seat","ss","ush","uss","gov","pres"];
// the rung a person holds now: a number on the MDV scale (0 when out of office)
function mdRank(m){if(!m)return 0;const c=typeof chOf=="function"?chOf(m):"";if(c)return MDV[MDCH[c]];if(m===G.prs)return MDV.pres;if(m===G.gov||(m.now&&/^Governor/.test(m.now)))return MDV.gov;return 0}
const mdAge=m=>typeof ageOf=="function"?ageOf(m):45;
// the rungs a person can realistically aim for from where they stand (the usual stepping stones; nobody jumps from a state House seat to the presidency)
const MDREACH={seat:["ss","ush"],ss:["ush","uss","gov"],ush:["uss","gov"],uss:["gov","pres"],gov:["uss","pres"],out:["seat","ss","ush","uss","gov"]};
function mdKey(m){const r=mdRank(m);return MDK.find(k=>MDV[k]==r)||"out"}
const mdReach=(m,k)=>(MDREACH[mdKey(m)]||[]).includes(k);
// how safe the party's hold on a place is, -1..1 in the person's favor (state lean for statewide and federal races, district lean for the seat they hold)
function mdLean(m,k,dl){const sg=m.p=="D"?1:-1;let l=0;if(k!="pres"){const s=G.S[m.st||G.home];l=dl!=null?dl:((k=="seat"||k=="ss"||k=="ush")&&m.dl!=null?m.dl:(s&&s.lean))||0}return Math.max(-1,Math.min(1,sg*l/25))}
// persistent goals, a pure function of stored traits and beliefs (so they never change by themselves and need no storage); events add stored ones in m.gl
function mdGoals(m){const out=[],a=m.amb||0,y=m.yrs||0,L=m.gl||[];
 const r=mdRank(m);
 if(a>.55){const tgt=r>=MDV.uss?(a>.85?"pres":"gov"):a>.9&&r<MDV.gov?"gov":a>.78?"uss":r<MDV.ush?"ush":"uss";out.push({k:"office",t:tgt,w:Math.min(1,.4+a*.6)})}
 if(m.obj&&m.obj.k=="chair")out.push({k:"chair",t:m.obj.com,w:.6});
 if(m.cat&&(m.loy||0)<.45)out.push({k:"policy",t:m.cat,w:.5+(.45-(m.loy||0))});
 out.push({k:"survive",t:"seat",w:cl(.55+(1-(m.rsk||.5))*.4+Math.max(0,y-6)*.02,.4,1)});
 if(y>=14)out.push({k:"legacy",t:"career",w:cl(.3+(y-14)*.04,.3,.9)});
 for(const g of L)if(g.q0==null||G.n.q-g.q0<20)out.push(g);return out}
// the utility of running for rung k from where the person stands: explainable terms, each [label, value]; u is their sum
function mdUtil(m,k,ctx){ctx=ctx||{};const T=[],cur=mdRank(m),gain=MDV[k]-cur,a=m.amb||0,age=mdAge(m),rs=m.rsk==null?.5:m.rsk;
 if(MDV[k]==null||!(ctx.any||mdReach(m,k)))return{u:-99,T:[["Not a realistic next step",-99]],p:0};
 const hz=cl((72-age)/26,.12,1);                                  // years of career left to enjoy a higher office
 const drive=.5+1.5*a;                                            // how much the person wants more
 const G0=mdGoals(m).find(g=>(g.k=="office"||g.k=="comeback")&&g.t==k);
 T.push([`Appetite for ${MDN[k]}`,+(drive*Math.max(gain,.4)*hz*.55).toFixed(2)]);
 if(G0)T.push([G0.k=="comeback"?"Unfinished business: they lost it before":"A goal they have held",+(G0.w*1.1).toFixed(2)]);
 const lean=mdLean(m,k,ctx.dl),open=ctx.open!==false,
  p=cl(.5+lean*.38+(open?.06:-.12)+(a-.5)*.12+Math.min(.1,(m.hi||0)*.03+(m.yrs||0)*.004)+((m.cash||30)-30)/600-(m.sc?.14:0),.04,.92);
 T.push(["Chance of winning",+((p-.5)*2.2).toFixed(2)]);
 {const md=((G.n&&G.n.mood)||0)*(m.p==(G.n&&G.n.pp)?1:-1);if(Math.abs(md)>.15)T.push([md>0?"A national mood that favors their party":"A national mood against their party",+(cl(md,-1.5,1.5)*.3).toFixed(2)])}
 if(ctx.inc!=null)T.push([ctx.inc>0?"The incumbent looks beatable":"The incumbent looks strong",+(ctx.inc*1.4).toFixed(2)]);
 const holdsSeat=cur>0&&(ctx.up!==true),seatV=cur*(.3+.7*(1-rs));
 if(holdsSeat)T.push(["Giving up the seat they hold",+(-seatV*(1-p)*.7).toFixed(2)]);
 if(cur>0)T.push(["Experience for the step",+(cl(((m.yrs||0)-2)/6,-.5,0.15)).toFixed(2)]); else T.push(["Out of office: little to lose",.25]);
 if(m.sc)T.push(["A scandal at home",-.5]);
 T.push(["Caution",+(-(rs<.35?.35:0)).toFixed(2)]);
 const u=T.reduce((x,t)=>x+t[1],0);return{u:+u.toFixed(2),T,p:+p.toFixed(2)}}
// does this person want to run for rung k now? Needs a positive utility, and the law's eligibility is checked by the caller (eligible()).
function mdWants(m,k,ctx){if(!m||m.P)return false;const r=mdUtil(m,k,ctx);return r.u>.55&&(m.amb||0)>.4}
// the single best rung to aim for, with the reason (used by the dossier and by plans)
function mdBest(m){let best=null;if((m.amb||0)<=.4)return null;for(const k of MDK){if(!mdReach(m,k))continue;if(typeof eligible=="function"&&!eligible(m,k))continue;const r=mdUtil(m,k);if(!best||r.u>best.u)best={k,u:r.u,T:r.T,p:r.p}}return best&&best.u>.2?best:null}
// two-step lookahead: the person's likely path (first rung, then the one after it), discounted; used to show a plan and to prefer stepping stones
function mdPlan(m){const a=mdBest(m);if(!a)return[];const steps=[{k:a.k,u:a.u}];const nxt=(MDREACH[a.k]||[]).filter(k=>MDV[k]>MDV[a.k]+.5).map(k=>({k,u:mdUtil({...m,hi:(m.hi||0)+1,yrs:(m.yrs||0)+2,now:a.k=="gov"?"Governor":m.now},k,{any:1}).u*.6})).sort((x,y)=>y.u-x.u)[0];if(nxt&&nxt.u>.35)steps.push(nxt);return steps}
// retirement: the chance a sitting member does not seek re-election this cycle, from age, years, scandal, ambition for nothing higher, and a legacy goal
function mdRetire(m,add=0/* years still to be served before the election asked about */){const age=mdAge(m),y=(m.yrs||0)+add,L=mdGoals(m).find(g=>g.k=="legacy");
 const w=mdLeave(m,add);return cl((.011*Math.max(0,y-4)+(1-(m.amb||0))*.05+Math.max(0,age-68)*.012+(L?L.w*.02:0))*w[0]+w[1]+(m.sc?.1:0),0,.6)}
// Why each kind of person leaves (character.js): [how much likelier than usual, an added chance, the reason as a sentence]. Pure; read by retirement, by willRun and by the news.
// The factors are set so that members as a whole leave about as often as before (docs/research/npc-electoral-calibration.md).
const mdTerm=m=>8+2*Math.floor(hn(m.id||0,41)*5); // the years a person of their word told voters they would serve
function mdLeave(m,add=0){if(typeof chType!="function"||!m||m.P)return[1,0,""];const T=chType(m),y=(m.yrs||0)+add,ch=typeof chOf=="function"?chOf(m):"";if(typeof cnLast=="function"&&cnLast(m))return[1,0,"They are going home to be with family."];const ld=ch&&G.ld&&G.ld[ch],out=!!(ld&&ld.maj&&ld.maj!=m.p),w=(...L)=>L[Math.floor(hn(m.id||0,83)*L.length)%L.length];
 if(T=="keeper"){const t=mdTerm(m);return y>=t?[1,.35,y-t>=(ch=="USS"?6:ch=="USH"?2:4)?`They first ran on a promise to leave after ${t} years. It took them ${y}.`:y>t?`They had promised voters no more than ${t} years, and stayed only to finish the term.`:w(`They told voters it would be ${t} years at most, and are keeping to it.`,`They set a limit of ${t} years when they first ran, and this is it.`,`“I said ${t} years,” they told reporters, and took no questions.`)]:[.6,0,""]}
 if(T=="loyalist")return out?[1.4,.02,w("They say it is time for someone else to carry the party’s seat.","They told the caucus first, and offered to help whoever the party picks.","They say the party needs a new face in the seat while it is out of power.")]:[.75,0,""];
 if(T=="dealer")return out?[1.4,.02,w("They say there is not much to be done from the minority.","They say nobody buys what the minority has to sell.","They tell friends that the last two years were all talk and no deals.")]:[.75,0,""];
 if(T=="fighter")return Math.abs(m.dl||0)<6?[.4,0,""]:[1.15,0,w("They say the seat is safe and the fight is somewhere else.","They say they are bored, and that a safe seat will do that.","They say they never liked winning without a contest.","Asked why, they said that nobody here fights back any more.")];
 if(T=="climber")return y>=10&&mdAge(m)>=58?[1.7,.03,w("They had hoped for higher office, and say that time has passed.","Friends say they had waited for a bigger office to open, and stopped waiting.","They once hoped to go further. They say this was far enough.")]:[.7,0,""];
 if(T=="crusader")return mdCauseWon(m,ch)?[1.3,.08,w(`They came to do something about ${CATS[m.cat]}, and there is a law now.`,`They say the law on ${CATS[m.cat]} was what they came for.`,`They ran on ${CATS[m.cat]}. With a law passed, they say the work is in other places now.`)]:[.75,0,""];
 return y>=6?[1.2,.02,w("They want to live at home again.","They say they have missed too many suppers.","They say the drive has gotten longer every year.","They want to be somewhere people know them without the title.")]:[.7,0,""]}
// a law on the cause this person came for, filed within the last two and a half years
function mdCauseWon(m,ch){return(G.done||[]).some(b=>b.st=="law"&&G.n.q-(b.qn==null?-99:b.qn)<10&&(!ch||(ch=="SH"||ch=="SS")==(b.lvl!="F"))&&chOnCause(m,b))}
// "why" text for the dossier: the person's ambition in plain words, from their stored goal and plan (pure)
function mdWhy(m){if(!m||m.P)return"";const g=mdGoals(m),off=g.find(x=>x.k=="office"),parts=[];
 if(off&&typeof eligible=="function"&&eligible(m,off.t))parts.push(`has their eye on ${MDN[off.t]}`);
 const cb=g.find(x=>x.k=="comeback");if(cb)parts.unshift(`wants to win back ${MDN[cb.t]}`);
 const ap=typeof apptd==="function"&&apptd(m),ch=g.find(x=>x.k=="chair");if(ch&&!ap&&typeof cmName=="function")parts.push(`wants to chair the ${cmName(ch.t,typeof chOf=="function"?chOf(m):"")} Committee`);
 const po=g.find(x=>x.k=="policy");if(po&&typeof CATS!="undefined")parts.push(`is set on passing ${CATS[po.t]||po.t} reform`);
 if(!parts.length){const lg=g.find(x=>x.k=="legacy");parts.push(ap?"wants to do the job well and keep the trust of the person who appointed them":lg?"is thinking about their legacy":"wants to keep the seat and serve the district")}
 return parts.join("; ")}
// formative events leave durable goals (m.gl): a defeat leaves a wish to win the seat back, a forced exit from a higher rung leaves a score to settle. Called from retire().
function mdEvent(m,how,ch){if(!m||m.P||ch==null)return;const k=MDCH[ch];if(!k)return;m.gl=(m.gl||[]).filter(g=>g.k!="comeback"&&G.n.q-(g.q0==null?G.n.q:g.q0)<20);
 if(how=="defeated"&&(m.amb||0)>.35)m.gl.push({k:"comeback",t:k,w:+(.5+(m.amb||0)*.4).toFixed(2),q0:G.n.q});
 if(m.gl.length>4)m.gl=m.gl.slice(-4)}
// what a person is preparing to do, in words ("is preparing to run for the U.S. Senate, then perhaps the presidency"); empty when they have no such aim
function mdAim(m){const b=mdBest(m);if(!b)return"";const P=mdPlan(m);return`is preparing to run for ${MDN[b.k]}${P[1]?`, and may aim for ${MDN[P[1].k]} after that`:""}`}
// who a person competes with: another officeholder of their own party in the same state who aims at the same rung (a primary rival for the nomination), best-matched first.
// A rivalry that comes from shared ambition is the most believable kind of feud.
function mdRival(a){const ba=mdBest(a);if(!ba)return null;let best=null;
 for(const c of CHALL)for(const o of members(c)){if(o===a||o.P||o.p!=a.p||(o.st||G.home)!==(a.st||G.home)||o.fd!=null)continue;const bo=mdBest(o);if(!bo||bo.k!=ba.k)continue;const s=bo.u+(o.fac!=a.fac?.3:0)+hn(a.id+o.id,G.n.q)*.1;if(!best||s>best.s)best={o,s,k:ba.k}}
 return best}
// how goals shape a deal between a sponsor and a colleague they are courting: [value, reason]. Ambitious members trade with people who can help their climb (a senior colleague of
// their party who already holds a higher or equal rung is worth cultivating); two people after the same office, in the same party and state, are rivals and give each other nothing.
function mdTie(c,sp){if(!c||!sp||c.P||sp.P)return[0,""];
 {const lg=mdLedger(c,sp.id);if(Math.abs(lg)>.15)return[+(lg*.35).toFixed(2),lg<0?`a grudge (${mdLedgerWhy(c,sp.id)})`:`goodwill (${mdLedgerWhy(c,sp.id)})`]}
 const bc=mdBest(c),bs=mdBest(sp);
 if(bc&&bs&&bc.k==bs.k&&c.p==sp.p&&(c.st||G.home)==(sp.st||G.home))return[-.18,"rivals for the same office"];
 if((c.amb||0)>.55&&c.p==sp.p&&(sp.yrs||0)>(c.yrs||0)+3&&(sp.loy||0)>.4)return[.14,"courting a senior colleague"];
 if(bc&&c.p==sp.p&&mdRank(sp)>=MDV[bc.k])return[.1,"a sponsor who can help their climb"];
 return[0,""]}
// how beatable a sitting officeholder looks, -1 (strong) to 1 (weak): scandal, the national mood against their party, a long tenure that has worn thin, and for the player the public's job approval.
// Pure. Strategic politicians (Jacobson) run when the incumbent is weak; this is the number they weigh.
function mdVuln(h){if(!h)return 0;let v=0;
 if(h.P||h===G.me){const a=typeof appr=="function"?appr():50;v+=(50-a)/45;/* colleagues who were promised something and did not get it are the ones who recruit and fund a challenger: the recent record of broken word adds to the incumbent's exposure */if(typeof word=="function")v+=Math.max(0,.5-word())*.6;/* opponents point at laws that backfired and cannot attack ones that worked: the ledger of the player's recent laws (docs/research/npc-decision.md) */for(const x of G.snap||[]){if(G.n.q-x.q>16||typeof lgStory!="function")continue;const k=((lgStory(x)||{}).v||{}).k,cf=.3+.7*(typeof lgConf=="function"?lgConf(x).w:1);v+=(k=="bad"?.12:k=="good"?-.08:0)*cf}}else{if(h.sc)v+=.5;v-=Math.min(.25,(h.cash||30)/200-.05)}
 const pp=G.n&&G.n.pp,md=(G.n&&G.n.mood)||0;if(pp)v+=(h.p==pp?-1:1)*Math.max(-1,Math.min(1,md))*.25;
 v+=Math.max(0,(h.yrs||0)-14)*.015;return Math.max(-1,Math.min(1,+v.toFixed(3)))}
// the best experienced challenger from the rung below for an incumbent's seat: a member of the challenger party, in the home state, who gains from the step by their own utility given how weak the incumbent looks.
// Returns {w,from:{ch}} like nominee(), or null when no one with a real appetite exists (then an unknown runs).
function mdChallenger(ch,p,inc){const k=MDCH[ch],low=ch=="SS"?[["SH",G.leg]]:ch=="USH"&&(!inc||!inc.st||inc.st==G.home)?[["SH",G.leg],["SS",G.sen]]:ch=="USS"&&(!inc||!inc.st||inc.st==G.home)?[["USH",G.USH.filter(m=>m.st==G.home)],["SS",G.sen]]:[];
 const v=mdVuln(inc);let best=null;
 for(const[lc,L]of low)for(const m of L){if(m.P||m.p!=p||m.yrs<2||m.mv==Y0()||m.cq==Y0()||m===inc||contested(m)||!eligible(m,k))continue;const r=mdUtil(m,k,{open:false,inc:v,dl:inc?inc.dl:null});if(r.u>.55&&(m.amb||0)>.4&&(!best||r.u>best.u))best={w:m,u:r.u,from:{ch:lc},T:r.T}}
 if(best)best.w.q=best.w.q||+(.4+best.w.amb*.4).toFixed(2);return best}
// who fills a seat that falls vacant between elections (a resignation after a scandal). Not a stranger: a governor appoints a U.S. Senator from his or her own party (the Seventeenth
// Amendment lets a state legislature authorize this, and most do; docs/research/npc-decision.md), choosing the member of the rung below who wants the step most and whom they trust;
// any other seat goes to the party's strongest figure from the rung below. Only the home state has persons below the chamber, so other states' vacancies stay with newcomers.
// Returns {w,from,how} like mdChallenger, or null. Pure: deterministic from stored fields (no rnd()).
// How each state fills a U.S. Senate vacancy: S = special election only (no gubernatorial appointment), P = the governor must appoint someone of the departed senator's party,
// L = the governor picks from a list the departed senator's party (Utah: the legislature) supplies, so the party holds the seat; every other state lets the governor appoint freely.
// Sources: Pew Research Center, "How do states fill vacancies in the U.S. Senate?" (2024-08-06); Wikipedia, "United States Senate special elections" (Oregon reinstated a same-party appointment in 2025,
// Kentucky ended appointments in 2024). Connecticut (legislature approves by two thirds, and only if a year or less remains: Pew, read again 2027-01-02) is treated as free appointment, a listed simplification (vacancy.CT-AK).
const SVAC={KY:"S",ND:"S",RI:"S",WI:"S",AZ:"P",NV:"P",OK:"P",OR:"P",HI:"L",MD:"L",MT:"L",NC:"L",WV:"L",WY:"L",UT:"L"};
function mdSucceed(m,ch){const k=MDCH[ch];if(!k||!m||m.P||(m.st&&m.st!=G.home&&(ch=="USH"||ch=="USS")))return null;
 const rule=ch=="USS"?SVAC[G.home]||"A":"A";if(rule=="S")return null; // a special election fills the seat; no appointment is allowed
 const gov=G.gov,app=ch=="USS"&&gov&&!gov.P?gov:null,p=app&&rule=="A"?app.p:m.p;
 if(ch=="USS"&&gov&&gov.P)return null; // the player governor appoints through the desk, not here
 const low=ch=="SS"?[["SH",G.leg]]:ch=="USH"?[["SH",G.leg],["SS",G.sen]]:ch=="USS"?[["USH",G.USH.filter(x=>x.st==G.home)],["SS",G.sen]]:[];let best=null;
 for(const[lc,L]of low)for(const c of L){if(c.P||c===m||contested(c)||c.p!=p||(c.yrs||0)<2||c.sc||(c.amb||0)<=.3||!eligible(c,k))continue;
  const r=mdUtil(c,k,{open:true,inc:0}),tie=app?mdTie(app,c)[0]+(c.fac&&c.fac==app.fac?.1:0)+((c.loy||0)-.5)*.2:0,u=r.u+tie;if(u>.45&&(!best||u>best.u))best={w:c,u,from:{ch:lc},T:r.T,app}}
 if(!best)return null;best.how=app?`appointed by Governor ${app.nm} (${app.p})${rule=='P'?', as the law requires, of the departed senator’s party':rule=='L'?', from the list the departed senator’s party supplied':''}`:`chosen to fill the vacancy`;return best}

// ---- The player governor names a U.S. Senate successor (docs/research/legislative-procedure.md, "U.S. Senate vacancies").
// A senator who resigns amid scandal stays in the seat until the governor names a successor, as real resignations take effect on a date. The shortlist follows the state's rule (SVAC):
// P = the governor must pick someone of the departed senator's party, L = from the party's list (same party), A = free choice (one rival-party name is offered). S = a special election only: no desk.
// Pure shortlist (no rnd, no writes): mdUtil + the governor's ties decide the order. Passed-over rivals, the appointee, the party and voters all react in senAppDo.
function senAppList(m){const rule=SVAC[G.home]||"A",gov=G.gov;if(rule=="S"||!gov||!gov.P||!m||m.st!=G.home)return[];const k=MDCH.USS,out=[];
 const pool=[["USH",G.USH.filter(x=>x.st==G.home)],["SS",G.sen]];
 for(const relax of[0,1])for(const[lc,L]of pool)for(const c of L){if(c.P||c===m||contested(c)||(c.sc)||!eligible(c,k)||out.some(o=>o.w===c))continue;
  if(!relax&&((c.yrs||0)<2||(c.amb||0)<=.3))continue;
  const sameP=c.p==m.p,mine=c.p==gov.p;if(rule!="A"&&!sameP)continue;if(rule=="A"&&!mine&&!sameP)continue;
  const r=mdUtil(c,k,{open:true,inc:0}),tie=mdTie(gov,c)[0]+((c.loy||0)-.5)*.2;out.push({w:c,from:{ch:lc},u:r.u+tie,cross:rule=="A"&&c.p!=gov.p})}
 const a=out.filter(o=>!o.cross).sort((x,y)=>y.u-x.u).slice(0,rule=="A"?3:4),x=rule=="A"?out.filter(o=>o.cross).sort((p,q)=>q.u-p.u)[0]:null;return x?a.concat([x]):a}
function senAppOpen(m){if(!m||m.P||G.off<1||!G.gov||!G.gov.P||G.inbox.some(i=>i.sub=="senapp"&&i.st=="open"))return false;const L=senAppList(m);if(L.length<2)return false;const rule=SVAC[G.home]||"A";
 m.rs=1;post("ask",{key:"senapp"+m.id,sub:"senapp",mid2:m.id,t:`Name a successor to Senator ${m.nm}`,body:`Senator ${m.nm} (${m.p}) has agreed to resign from the U.S. Senate once you name a successor. ${rule=="P"?`The law of ${sn(G.home)} requires you to appoint a member of the senator’s party.`:rule=="L"?`${sn(G.home)} law has you choose from names the senator’s party supplies.`:`${sn(G.home)} lets the governor choose freely.`} The shortlist: ${L.map(o=>`${o.w.nm} (${o.w.p}, ${CHN[o.from.ch]})`).join("; ")}.`,
  why:"The person you name takes the seat at once and stands before the voters later as an appointee. Everyone passed over remembers it; a name from the other party angers your own side. If you do not decide, your staff names the first on the list.",dl:2,pri:2,
  cands:L.map(o=>({id:o.w.id,ch:o.from.ch,x:o.cross?1:0})),opts:L.map((o,j)=>({id:"c"+j,l:`${o.w.nm} (${o.w.p}, ${CHN[o.from.ch]})${o.cross?" — other party":""}`}))});return true}
function senAppDo(it,oid){const ch="USS",m=who(it.mid2),done=t=>{it.st=it.st=="expired"?"expired":"done";it.res=t;it.end=G.n.q};if(!m||!members(ch).includes(m)){return done("The seat was already filled.")}
 if(!G.gov||!G.gov.P||G.off!=1){ // the governorship changed hands before the player decided: the sitting governor fills the seat by the state's rule (mdSucceed), or a newcomer does
  const i=members(ch).indexOf(m);retire(m,"retired","Resigned from the Senate amid scandal");const sc=mdSucceed(m,ch),seat={st:m.st,dist:m.dist,cls:m.cls,dl:m.dl};
  if(sc){seatIn(members(ch),i,sc,seat,ch);if(sc.app)sc.w.appt=1;chron(sc.w,`${sc.how}, taking the Senate seat ${m.nm} left`);alog("vacancy",`${sc.w.nm} (${sc.w.p}) takes the Senate seat ${m.nm} vacated, ${sc.how}.`,{w:3,ids:[sc.w.id,m.id],st:G.home});news(`${sc.w.nm} named to the Senate`,`${sc.how.replace(/^./,c=>c.toUpperCase())}, to the seat ${m.nm} left.`,undefined,sc.w)}
  else members(ch)[i]=seatNew(Object.assign(nmem(m.dl,m.p),{st:m.st,dist:m.dist,cls:m.cls}),ch);IX=null;organize(ch);
  return done("You left the governorship before you named a successor; your successor filled the seat.")}
 const j=oid&&/^c\d+$/.test(oid)?+oid.slice(1):0,pick=it.cands[j]||it.cands[0],w=who(pick.id),i=members(ch).indexOf(m);
 if(!w||w.out||i<0)return done("That seat is no longer open.");
 retire(m,"retired","Resigned from the Senate amid scandal");const gov=G.gov,seat={st:m.st,dist:m.dist,cls:m.cls,dl:m.dl};
 seatIn(members(ch),i,{w,from:{ch:pick.ch}},seat,ch);w.appt=1;const how=`appointed by Governor ${G.me.nm} (${G.me.p})`;chron(w,`${how}, taking the Senate seat ${m.nm} left`);
 remember(w,"ally",4,"you appointed them to the U.S. Senate",0);
 for(const o of it.cands){if(o.id==w.id)continue;const x=who(o.id);if(!x||x.P)continue;remember(x,"slight",o.x?-.8:-1.6,"you passed them over for the U.S. Senate seat",0)}
 if(pick.x){for(const x of members("SS").concat(G.USH.filter(y=>y.st==G.home))){if(!x.P&&x.p==G.me.p&&(x.amb||0)>.3)remember(x,"slight",-1.2,"you gave the Senate seat to the other party",0)}pub("press",-.6,`You gave the Senate seat to ${w.nm} of the other party`)}
 else pub("press",.3,`You named ${w.nm} to the Senate`);
 alog("vacancy",`${w.nm} (${w.p}) takes the Senate seat ${m.nm} vacated, ${how}.`,{w:3,ids:[w.id,m.id],st:G.home});
 news(`${w.nm} named to the Senate`,`Governor ${G.me.nm} appointed ${w.nm} (${w.p}) to the seat ${m.nm} left. ${it.cands.length>1?`${it.cands.length-1} other${it.cands.length==2?" was":"s were"} on the shortlist.`:""}`,undefined,w);
 IX=null;organize(ch);done(`You named ${w.nm} (${w.p}). ${w.nm} was sworn in; the others on the list noted that you passed them over.`)}

// ---- NPC political memory (docs/research/npc-politics.md): who kept faith and who broke it, remembered by the person wronged.
// m.gr = {otherId:[weight -1..1, quarter, reason]}; weight fades linearly over MDGR quarters, so an old betrayal stops mattering unless it is repeated.
// Read by V() (the "grudge" term), mdTie (courting a colleague) and the caucus leadership vote; written where the wrong happens (favBroken, favPaid, feuds, leadership fights).
const MDGR=20;
function mdLedger(a,id){const e=a&&a.gr&&a.gr[id];if(!e)return 0;const age=G.n.q-e[1];return age>=MDGR?0:+(e[0]*(1-Math.max(0,age)/MDGR)).toFixed(3)}
const mdLedgerWhy=(a,id)=>{const e=a&&a.gr&&a.gr[id];return e?e[2]:""};
function mdMark(a,b,w,why){if(!a||!b||a.P||b.P||a===b||a.id==null||b.id==null)return;a.gr=a.gr||{};
 a.gr[b.id]=[cl(+(mdLedger(a,b.id)+w).toFixed(3),-1,1),G.n.q,why];
 const ks=Object.keys(a.gr);if(ks.length>8){let w0=null,k0=null;for(const k of ks){const v=Math.abs(mdLedger(a,k));if(w0==null||v<w0){w0=v;k0=k}}delete a.gr[k0]}}
// ---- caucus leadership politics. The majority leader (Speaker, Majority Leader) holds the floor and committee assignments, and the caucus can replace them.
// A leader's standing is a sum of named terms (pure); an ambitious member with a grievance challenges when the leader looks weak; the caucus votes by ideology, faction, grudges and the leader's standing.
// Deterministic (hn only). The player's own chamber keeps its interactive "lead" story (office.js); the player is never the leader or challenger here.
const MDLQ=16;
function mdLeadStanding(c){const ld=G.ld&&G.ld[c],L=ld&&who(ld.lead);if(!L||L.P)return null;const M=members(c).filter(m=>m.p==ld.maj&&!m.P&&m.id!=L.id);if(M.length<4)return null;
 const T=[["Control of the floor and the committees",.45]],ids=M.map(m=>m.ideo).sort((a,b)=>a-b),med=ids[Math.floor(ids.length/2)]||0;
 if(ld.s0!=null){const all=members(c).length||1,sh=members(c).filter(m=>m.p==ld.maj).length/all,d=cl((sh-ld.s0)*8,-.7,.5);if(Math.abs(d)>.05)T.push([d>0?"The caucus has grown on their watch":"The caucus has lost seats on their watch",+d.toFixed(2)])}
 if(L.sc)T.push(["A scandal around the leader",-.6]);
 const age=mdAge(L);if(age>74)T.push(["Age: colleagues look to the next generation",+cl(-(age-74)*.06,-.5,0).toFixed(2)]);
 const dist=Math.abs(L.ideo-med);if(dist>.15)T.push(["Far from the center of their own caucus",+cl(-dist*1.0,-.7,0).toFixed(2)]);
 if(ld.q0!=null){const yrs=(G.n.q-ld.q0)/4;if(yrs<2)T.push(["A new leader is given time",.25]);else if(yrs>8)T.push(["A long tenure breeds challengers",+cl(-(yrs-8)*.04,-.4,0).toFixed(2)])}
 let gs=0,n=0;for(const m of M){const g=mdLedger(m,L.id);if(g){gs+=g;n++}}if(n){const g=cl(gs/M.length*4,-.8,.5);if(Math.abs(g)>.04)T.push([g<0?"Colleagues remember how the leader treated them":"Colleagues owe the leader",+g.toFixed(2)])}
 if(L.wb)T.push(["Promises the leader broke",+cl(-.12*L.wb,-.4,0).toFixed(2)]);
 const s=+T.reduce((x,t)=>x+t[1],0).toFixed(2);return{L,M,med,T,s,ld}}
function mdChallengerFor(st){const L=st.L;let best=null;
 for(const m of st.M){if((m.amb||0)<.55||(m.yrs||0)<2||m.sc)continue;
  const g=mdLedger(m,L.id),T=[["Ambition",+((m.amb||0)*.9).toFixed(2)]];if(m.fd==L.id)T.push(["A feud with the leader",.35]);if(g<0)T.push(["A grievance against the leader",+(-g*.6).toFixed(2)]);if(m.fac&&m.fac!=L.fac)T.push(["Leads a rival wing",.15]);
  const u=+T.reduce((x,t)=>x+t[1],0).toFixed(2);if(!best||u>best.u||(u==best.u&&m.id<best.m.id))best={m,u,T}}
 return best}
function mdLeadVote(st,ch){const L=st.L,base=m=>(Math.abs(m.ideo-L.ideo)-Math.abs(m.ideo-ch.ideo))*1.0+(m.fac&&m.fac==ch.fac&&m.fac!=L.fac?.25:m.fac&&m.fac==L.fac&&m.fac!=ch.fac?-.25:0)+(mdLedger(m,ch.id)-mdLedger(m,L.id))*.6-(st.s-.4)*.6-.15+((m.loy||0)-.5)*-.2+(hn(m.id,G.n.q+L.id)-.5)*.2,r=dlTally(st.M,L,ch,base);
 return{y:r.y,n:r.n,sup:r.sup.slice(0,12),late:r.late,lead:r.lead}}
function mdLeadTick(){if(!G.ld||G.n.q<8)return;G.ldh=G.ldh||[];
 for(const c of CHALL){if(c==pch())continue;const ld=G.ld[c];if(!ld||(ld.cq!=null&&G.n.q-ld.cq<MDLQ))continue;const st=mdLeadStanding(c);if(!st)continue;
  const ch=mdChallengerFor(st);if(!ch||ch.u-st.s<1.15||hn(st.L.id+ch.m.id,G.n.q)>.35)continue;
  const r=mdLeadVote(st,ch.m),win=r.y>r.n,L=st.L,X=ch.m;ld.cq=G.n.q;
  const why=st.T.filter(t=>t[1]<0).sort((a,b)=>a[1]-b[1]).slice(0,2).map(t=>t[0].toLowerCase()).join(" and ")||"ambition";
  G.ldh.push({q:G.n.q,c,l:L.id,ch:X.id,y:r.y,n:r.n,w:win?X.id:L.id,why});if(G.ldh.length>30)G.ldh.shift();
  mdMark(L,X,-.7,"challenged them for the leadership");mdMark(X,L,-.6,win?"was ousted by them":"beat their challenge");
  for(const m of r.sup)mdMark(L,m,win?-.1:-.3,"voted to replace them");
  if(win){G.lov=G.lov||{};G.lov[c]=X.id;organize(c);chron(X,`Elected ${LEADN[c]||"leader"} of the ${CHN[c]} caucus`);chron(L,`Ousted as ${LEADN[c]||"leader"}`)}
  else chron(X,`Lost a challenge to ${L.nm}`);
  buzz("lead",`${nm2(X)} ${win?"ousts "+nm2(L)+" as":"fails to unseat "+nm2(L)+" as"} ${LEADN[c]||"leader"} of the ${CHN[c]}, ${Math.max(r.y,r.n)}–${Math.min(r.y,r.n)}. The cause: ${why}.${r.late.length&&r.lead?` ${r.late.length==1?nm2(r.late[0])+" waited":r.late.length+" members waited"} to see who was ahead before choosing.`:""}`,[X.id,L.id]);
  news(`${X.nm} ${win?"ousts "+L.nm:"fails to unseat "+L.nm}`,`The ${CHN[c]} ${ld.maj=="D"?"Democratic":"Republican"} caucus voted ${Math.max(r.y,r.n)}–${Math.min(r.y,r.n)} ${win?"to replace the leader":"to keep the leader"}. Colleagues pointed to ${why}.`,undefined,X);
  if(typeof alog=="function")alog("lead",`${X.nm} ${win?"ousts "+L.nm+" as":"fails to unseat "+L.nm+" as"} ${LEADN[c]||"leader"} of the ${CHN[c]}`,{w:2,ids:[X.id,L.id]})}}

// who has made enemies: a map id -> number of colleagues holding a real grudge (ledger below -.3) against them. Pure. Opponents with scores to settle feed investigations
// (sim.js weights the quarterly ethics probe by this), so a scandal can follow a broken promise or a lost leadership fight instead of arriving from nowhere.
function mdEnemies(){const o={};for(const c of CHALL)for(const m of members(c)){if(m.P||!m.gr)continue;for(const k in m.gr)if(mdLedger(m,k)<-.3)o[k]=(o[k]||0)+1}return o}

// whose "their" it is: a colleague kept or broke that colleague's own word; every other reason ("challenged them for the leadership") speaks of the person who remembers it
const mdWhyT=(m,p,why)=>typeof heT!=="function"?why:heT(/^(?:kept|broke) their word\b/.test(why)?p:m,why);
// the dossier line "Remembers": the strongest living grudges and debts of gratitude this person holds toward colleagues (pure; names escaped)
function mdRemembers(m){const L=Object.keys(m.gr||{}).map(k=>({w:mdLedger(m,k),p:who(+k),why:mdLedgerWhy(m,k)})).filter(x=>x.p&&Math.abs(x.w)>.1).sort((a,b)=>Math.abs(b.w)-Math.abs(a.w)).slice(0,3);
 return L.length?`<small class="command-kicker">Remembers</small>${L.map(x=>`<p style="margin:2px 0">${x.w<0?"Holds a grudge against":"Is grateful to"} ${esc(x.p.nm)}: ${esc(mdWhyT(m,x.p,x.why))}.</p>`).join("")}`:""}
