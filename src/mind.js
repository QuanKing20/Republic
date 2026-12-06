// NPC political decision architecture (docs/research/npc-decision.md). Utility-based, explainable, deterministic.
// Every NPC option gets a utility made of NAMED terms (like the vote model V()), so a decision can be shown to the player and tested. Nothing here uses rnd():
// ties and chance come from hn(id, quarter). Reading functions (mdGoals, mdUtil, mdWhy) are pure; only mdPlanTick writes (m.pl), and only from the tick.
// Rungs: SH "seat", SS "ss", USH "ush", USS "uss", governor "gov", President "pres". Eligibility (age, term limits, filing) is law and is never overridden here.
const MDV={seat:1,ss:2,ush:3.2,uss:4.5,gov:4.2,pres:6.5},MDN={seat:"the state House",ss:"the state Senate",ush:"the U.S. House",uss:"the U.S. Senate",gov:"the governor’s office",pres:"the presidency"},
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
function mdRetire(m){const age=mdAge(m),y=m.yrs||0,L=mdGoals(m).find(g=>g.k=="legacy");
 return cl(.011*Math.max(0,y-4)+(1-(m.amb||0))*.05+(m.sc?.1:0)+Math.max(0,age-68)*.012+(L?L.w*.02:0),0,.35)}
// "why" text for the dossier: the person's ambition in plain words, from their stored goal and plan (pure)
function mdWhy(m){if(!m||m.P)return"";const g=mdGoals(m),off=g.find(x=>x.k=="office"),parts=[];
 if(off&&typeof eligible=="function"&&eligible(m,off.t))parts.push(`has their eye on ${MDN[off.t]}`);
 const cb=g.find(x=>x.k=="comeback");if(cb)parts.unshift(`wants to win back ${MDN[cb.t]}`);
 const ch=g.find(x=>x.k=="chair");if(ch&&typeof cmName=="function")parts.push(`wants to chair the ${cmName(ch.t)} Committee`);
 const po=g.find(x=>x.k=="policy");if(po&&typeof CATS!="undefined")parts.push(`is set on passing ${CATS[po.t]||po.t} reform`);
 if(!parts.length){const lg=g.find(x=>x.k=="legacy");parts.push(lg?"is thinking about their legacy":"wants to keep the seat and serve the district")}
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
 const bc=mdBest(c),bs=mdBest(sp);
 if(bc&&bs&&bc.k==bs.k&&c.p==sp.p&&(c.st||G.home)==(sp.st||G.home))return[-.18,"rivals for the same office"];
 if((c.amb||0)>.55&&c.p==sp.p&&(sp.yrs||0)>(c.yrs||0)+3&&(sp.loy||0)>.4)return[.14,"courting a senior colleague"];
 if(bc&&c.p==sp.p&&mdRank(sp)>=MDV[bc.k])return[.1,"a sponsor who can help their climb"];
 return[0,""]}
// how beatable a sitting officeholder looks, -1 (strong) to 1 (weak): scandal, the national mood against their party, a long tenure that has worn thin, and for the player the public's job approval.
// Pure. Strategic politicians (Jacobson) run when the incumbent is weak; this is the number they weigh.
function mdVuln(h){if(!h)return 0;let v=0;
 if(h.P||h===G.me){const a=typeof appr=="function"?appr():50;v+=(50-a)/45;/* opponents point at laws that backfired and cannot attack ones that worked: the ledger of the player's recent laws (docs/research/npc-decision.md) */for(const x of G.snap||[]){if(G.n.q-x.q>16||typeof lgStory!="function")continue;const k=((lgStory(x)||{}).v||{}).k,cf=.3+.7*(typeof lgConf=="function"?lgConf(x).w:1);v+=(k=="bad"?.12:k=="good"?-.08:0)*cf}}else{if(h.sc)v+=.5;v-=Math.min(.25,(h.cash||30)/200-.05)}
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
function mdSucceed(m,ch){const k=MDCH[ch];if(!k||!m||m.P||(m.st&&m.st!=G.home&&(ch=="USH"||ch=="USS")))return null;
 const gov=G.gov,app=ch=="USS"&&gov&&!gov.P?gov:null,p=app?app.p:m.p;
 if(ch=="USS"&&gov&&gov.P)return null; // the player governor appoints through the desk, not here
 const low=ch=="SS"?[["SH",G.leg]]:ch=="USH"?[["SH",G.leg],["SS",G.sen]]:ch=="USS"?[["USH",G.USH.filter(x=>x.st==G.home)],["SS",G.sen]]:[];let best=null;
 for(const[lc,L]of low)for(const c of L){if(c.P||c===m||contested(c)||c.p!=p||(c.yrs||0)<2||c.sc||(c.amb||0)<=.3||!eligible(c,k))continue;
  const r=mdUtil(c,k,{open:true,inc:0}),tie=app?mdTie(app,c)[0]+(c.fac&&c.fac==app.fac?.1:0)+((c.loy||0)-.5)*.2:0,u=r.u+tie;if(u>.45&&(!best||u>best.u))best={w:c,u,from:{ch:lc},T:r.T,app}}
 if(!best)return null;best.how=app?`appointed by Governor ${app.nm} (${app.p})`:`chosen to fill the vacancy`;return best}
