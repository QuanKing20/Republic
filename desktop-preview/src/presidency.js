"use strict";
// The presidential desk (docs/research/presidential-desk-1228.md).
// The President's desk used to be the representative's desk at a bigger size: a resident's letter, "X is stuck in the Transportation department", the congressional delegation asking to meet.
// This file takes those local items off the President's desk and adds matters only a President is asked about, built from systems the game already runs:
//   pgv  "Governor on the line"  a governor calls Washington. The cause comes from that state's own numbers (unemployment against the nation, unpaid bills, a storm that never reached a declaration,
//        a disaster request you turned down). Answers move federal money (G.F), the state's treasury (s.res) and the governor's memory of you (remember), and a report follows three quarters later.
//   pcl  "Cabinet clash"        two secretaries (persistent people in G.ex.ag.F) fight over money and credit. Backing one, splitting it or replacing one changes both departments (hx, mor) and both people's memories of you.
// No new random draws: every chance here comes from hn(), so no other seed's random stream is disturbed. Rendering never creates anything.
// Sources (opened 2026-12-28): 42 U.S.C. 5170, "All requests for a declaration by the President that a major disaster exists shall be made by the Governor of the affected State"
//   https://www.law.cornell.edu/uscode/text/42/5170 ; U.S. Const. art. II sec. 2 cl. 1, the President "may require the opinion, in writing, of the principal officer in each of the executive departments"
//   https://www.law.cornell.edu/constitution/articleii . The story text and sizes are the game's own; deliberate simplifications are listed in the research note.
const EXD=()=>(G.off===1||G.off===2)&&!!G.ex&&!!G.ex.ag,EXL=()=>G.off===2?"F":"S",PRESD=()=>G.off===2&&!!G.ex&&!!G.ex.ag&&G.ex.ag.F.length>0;

// ---- local items leave the President's desk -------------------------------------------------------------------------------------------------------------------------------------------------
// Members of Congress still do casework for federal agencies; only the President stops receiving it.
// Careers from before the per-career number keep their casework letters exactly as they were (dropping the letters changes how many random numbers are drawn, which would change the court outcomes already in those saves); only new careers get the cleaner President's desk.
const PNEW=()=>G.off===2&&careerSalt()>0;
if(typeof genCon==="function"){const g0=genCon;genCon=function(){if(PNEW())return;return g0.apply(this,arguments)}}
if(typeof STY!=="undefined"&&STY.con&&typeof STY.con.scan==="function"){const s0=STY.con.scan;STY.con.scan=function(){return PNEW()?[]:s0.apply(this,arguments)}}
if(typeof wrAsk==="function"){const w0=wrAsk;wrAsk=function(){const r=w0.apply(this,arguments);
 if(PNEW()){const i=(G.inbox||[]).findIndex(x=>x.sub==="deleg"&&x.q===G.n.q&&x.st==="open");if(i>=0)G.inbox.splice(i,1)}return r}}

// ---- Governor on the line ----------------------------------------------------------------------------------------------------------------------------------------------------------------
const PGC=["bills","jobs","storm","den"];
function pgCause(id){const s=G.S[id],n=G.n,E=G.ex,q=n.q;if(!s)return null;const rv=rev(s)*s.pop,du=s.u-n.u,od=s.res<0?-s.res/Math.max(1,rv):0;
 const den=(E.dis||[]).find(d=>d.st===id&&d.fresp==="deny"&&q-d.q<=12&&!d.called);
 if(den)return{k:"den",w:2.4,did:den.id};
 if(od>.004)return{k:"bills",w:1+od*90};
 if(du>.55)return{k:"jobs",w:1+du*2.2};
 const st=(E.dis||[]).find(d=>d.st===id&&q-d.q<=6&&q>d.q&&d.a<2.6&&!d.fresp&&!d.fedOk&&!d.called);
 if(st)return{k:"storm",w:1.5,did:st.id};
 return null}
const pgSec=k=>({jobs:"wel",bills:"com",storm:"inf",den:"com"})[k]||"com";
function pgBody(s,g,c){const n=G.n,id=s.d.st,st=sn(id),same=g.p===(G.prs&&G.prs.p),E=G.ex,dd=c.did!=null&&(E.dis||[]).find(d=>d.id===c.did),rl=relPeek(g);
 const first=c.k==="jobs"?`Unemployment in ${st} is ${f1(G.S[id].u)}%, against ${f1(n.u)}% nationally.`:c.k==="bills"?`${st} is carrying ${usdM(-G.S[id].res)} in unpaid bills and its treasury cannot cover them.`:
  c.k==="storm"?`A ${dd?dd.kind.toLowerCase():"storm"} hit ${st} ${n.q-(dd?dd.q:n.q)} quarters ago. The damage never reached a federal declaration, and the repairs are unfunded.`:
  `You turned down ${st}’s disaster request ${n.q-(dd?dd.q:n.q)} quarters ago, and the state is still short.`;
 const who_=`${g.p==="D"?"Democratic":g.p==="R"?"Republican":"Independent"} Gov. ${g.nm} is on the line.`,
  ties=c.k==="den"?" The governor has not forgotten the refusal.":rl>=15?` The governor ${relLbl(g)}.`:rl<=-15?` The governor ${relLbl(g)}.`:"";
 return`${first} ${who_} ${same?"They share your party and expect to be heard.":"They belong to the other party, and any answer will be read on both sides."}${ties}`}
// how far unemployment has moved since the governor called
const pgvDu=du=>du?`${du>0?"up":"down"} ${f1(Math.abs(du))} point${Math.abs(du)===1?"":"s"} since the call`:"the same as when they called";
STY.pgv={gap:6,title:s=>`${sn(s.d.st)}’s governor is on the line`,
 scan(){if(!PDF||!PRESD()||G.n.q<3)return[];const o=[];for(const id in G.S){if(id===G.home&&false)continue;const g=sxGov(id);if(!g||g.P)continue;const c=pgCause(id);if(!c)continue;
  o.push({key:"pgv"+id,sc:G.home,w:c.w,cool:10,go:()=>STY.pgv.mk(id,c)})}return o},
 mk(id,c){const s=G.S[id],g=sxGov(id),rv=Math.round(rev(s)*s.pop),sv=c.k==="jobs"?cl(1+(s.u-G.n.u)/2,.8,1.8):c.k==="bills"?cl(-s.res/Math.max(1,rv)*40,.6,1.8):c.k==="den"?1.2:.8,amt=Math.max(10,Math.round(rv*.01*sv)),
  E=G.ex,dd=c.did!=null&&(E.dis||[]).find(d=>d.id===c.did);if(dd)dd.called=1;
  const t=sxMake("pgv",G.home,{g:{k:"p",id:g.id}},{st:id,ck:c.k,amt,u0:+s.u.toFixed(2),r0:Math.round(s.res),res:0},"",{her:`${sn(id)}’s governor says Washington is not listening.`,dis:`Critics ask why the President is writing checks to ${sn(id)}.`});
  t.why=pgBody(t,g,c);sxLog(t,`${g.nm} called the White House from ${sn(id)}.`);return t},
 urgent:()=>false,
 step(s){const d=s.d,g=who(s.cast.g.id),age=G.n.q-s.t0;if(!PRESD()){sxEnd(s,"You left the Presidency; the call passed to your successor.");return}if(!g){sxEnd(s);return}
  if(!d.res&&(s.ign>0||age>=3)){d.res="none";d.rq=G.n.q;remember(g,"slight",-3.5,`you did not return their call about ${sn(d.st)}`,0);pub("federalism",-.4,`You did not return the call from ${sn(d.st)}’s governor`);
   if(hn(g.id,G.n.q+d.st.length)<(g.p===G.prs.p?.25:.6))sxCover(s,`Gov. ${g.nm} says Washington never called back`,`${sn(d.st)}’s governor says the White House ignored the state while ${d.ck==="jobs"?"jobs disappeared":d.ck==="bills"?"the bills piled up":"repairs went unpaid"}.`);
   sxLog(s,"The White House never answered.")}
  if(d.res&&d.rq!=null&&G.n.q-d.rq>=(d.res==="none"?1:2)){const z=G.S[d.st],du=+(z.u-d.u0).toFixed(1),line=d.res==="none"?`${sn(d.st)} was left to manage on its own. Unemployment is ${f1(z.u)}% (${pgvDu(du)}).`:
    `${sn(d.st)}’s unemployment rate is ${f1(z.u)}% (${pgvDu(du)}). Gov. ${g.nm} ${/betrayed|has not|has met/.test(relLbl(g))?"":"is "}${relLbl(g).replace(/^close ally/,"a close ally")}.`;
   chron(g,d.res==="none"?`Called the White House about ${sn(d.st)} and got no answer`:`Dealt with the White House over ${sn(d.st)}`);sxEnd(s,line)}},
 ask(s){const d=s.d,g=who(s.cast.g.id);if(!PRESD()||d.res||!g)return null;const sec=agOf("F",pgSec(d.ck)),h=sec&&headOf(sec),opts=[];
  opts.push({id:"grant",l:`Send a federal grant (${usdM(d.amt)})`});
  opts.push({id:"visit",l:`Visit ${sn(d.st)} (1 slot)`});
  opts.push({id:"sec",l:h?`Send ${h.nm}, your ${AGT.F[sec.id]}`:"Send a cabinet secretary",lock:sxLock(!!h,"that post has no confirmed head")});
  opts.push({id:"refer",l:"Tell them to ask Congress"});opts.push({id:"no",l:"Say no"});opts.push({id:"ign",l:"Call back later"});
  return{t:`Gov. ${g.nm} wants an answer`,body:s.why,why:`A grant is federal money (it adds to the deficit) paid into ${sn(d.st)}’s treasury. A visit and a secretary cost you time or a department’s attention but build trust. Referring them or refusing costs no money, and the governor will remember it. Governors request federal help; the President decides (42 U.S.C. 5170).`,dl:2,opts}},
 act(s,oid){const d=s.d,g=who(s.cast.g.id),z=G.S[d.st];if(!PRESD()||!g||!z)return false;
  if(oid==="visit"&&!sxSlot())return false;
  d.res=oid;d.rq=G.n.q;const same=g.p===G.prs.p;
  if(oid==="grant"){z.res+=d.amt;z.sh=Math.max(0,z.sh-.3);if(typeof fxOneOff==="function")fxOneOff(d.amt/1000);remember(g,"help",4,`you sent ${usdM(d.amt)} to ${sn(d.st)}`,0);g.ap=cl((g.ap||50)+2,15,85);pub("federalism",same?.4:.7,`You sent federal money to ${sn(d.st)}`);
   sxCover(s,`Washington sends ${usdM(d.amt)} to ${sn(d.st)}`,`The White House announced a federal grant after a call with Gov. ${g.nm}. The money adds to the federal deficit.`);return`You sent ${usdM(d.amt)} to ${sn(d.st)}’s treasury. It is federal money and adds to the deficit.`}
  if(oid==="visit"){remember(g,"help",3,`you came to ${sn(d.st)}`,0);g.ap=cl((g.ap||50)+3,15,85);pub("press",.5,`You visited ${sn(d.st)}`);sxCover(s,`The President visits ${sn(d.st)}`,`Gov. ${g.nm} greeted the President and walked ${same?"the cameras":"reporters"} through the worst-hit places.`);return`You went to ${sn(d.st)}. The governor made sure the cameras came too.`}
  if(oid==="sec"){const sec=agOf("F",pgSec(d.ck)),h=sec&&headOf(sec);if(!h)return false;sec.hx=(sec.hx||0)-4;remember(g,"help",2.2,`your ${AGT.F[sec.id]} came to ${sn(d.st)}`,0);remember(h,"note",1,`you sent them to ${sn(d.st)}`,0);return`${h.nm} went to ${sn(d.st)}. The department lost a few days of attention at home.`}
  if(oid==="refer"){remember(g,"slight",-1.8,"you told them to ask Congress",0);pub("federalism",-.1,`You referred ${sn(d.st)}’s governor to Congress`);return`You told the governor that Congress holds the purse. They thanked you coolly.`}
  if(oid==="no"){remember(g,"slight",-4.5,`you turned down ${sn(d.st)}’s request`,0);g.ap=cl((g.ap||50)-1,15,85);pub("federalism",-.5,`You turned down ${sn(d.st)}’s governor`);
   if(hn(g.id,G.n.q+3)<(same?.3:.7))sxCover(s,`Gov. ${g.nm} says Washington turned its back on ${sn(d.st)}`,`The governor said the President refused help the state asked for.`);return`You said no. The governor will remember it.`}
  d.res=0;d.rq=null;return"You said you would call back."},
 auto:()=>"The governor’s call went unanswered."};
SXC.pgv=["#7aa7d9","flag","Governors"];
SXC.pcl=["#b08968","office","Cabinet"];

// ---- Cabinet clash --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const PCT=["who gets the next round of hiring money","which department writes the rules for a program they share","who speaks for the administration when Congress asks","whose staff takes the blame for a missed deadline"];
// A governor has department heads and a legislature; only a President has secretaries, a White House and Congress.
const pcSec=n=>EXL()==="F"?n>1?"secretaries":"secretary":n>1?"department heads":"department head",pcTop=i=>EXL()==="F"?PCT[i]:PCT[i].replace("Congress asks","the legislature asks");
// the compromise that fits each quarrel, in the same order
const PCS=["Split the money and make them share credit","Have both departments write the rules together","Let each speak for their own part","Say both departments share the blame"];
function pcPairs(){const A=G.ex.ag[EXL()].filter(a=>a.head&&who(a.head)&&!who(a.head).out),o=[];
 for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j],ha=who(a.head),hb=who(b.head),gap=Math.abs((ha.ideo||0)-(hb.ideo||0)),lo=Math.max(0,1-(a.mor+b.mor)/140);
  if(gap<.3&&lo<.12)continue;o.push({a,b,ha,hb,gap,w:.3+gap*1.3+lo*2.2})}
 return o}
const pcWeak=(p,ids)=>(p.ha.cmp||.5)<=(p.hb.cmp||.5)?"a":"b";
STY.pcl={gap:8,title:s=>{const a=who(s.cast.a.id),b=who(s.cast.b.id);return`${a?a.nm:"One department head"} and ${b?b.nm:"another"} are at odds`},
 scan(){if(!PDF||!EXD()||G.n.q<2)return[];return pcPairs().map(p=>({key:"pcl"+p.a.id+p.b.id,sc:G.home,w:p.w,cool:14,go:()=>STY.pcl.mk(p)}))},
 mk(p){const {a,b,ha,hb}=p,topic=Math.floor(hn(ha.id+hb.id,G.n.q)*PCT.length),
  t=sxMake("pcl",G.home,{a:{k:"p",id:ha.id},b:{k:"p",id:hb.id}},{ag:[a.id,b.id],tp:topic,p0:[Math.round(a.perf),Math.round(b.perf)],res:0,up:0},
   `${ha.nm}, ${AGT[EXL()][a.id]} (whose department ${pcShape(a)}), and ${hb.nm}, ${AGT[EXL()][b.id]} (whose department ${pcShape(b)}), are fighting over ${pcTop(topic)}. ${p.gap>=.7?"They disagree about much more than money.":"Staff say it is spilling into meetings."} Both are waiting to see whom you back.`,
   {her:`Staff say the two ${pcSec(2)} have stopped speaking.`,dis:"Critics say the administration cannot manage its own cabinet."});
  sxLog(t,`${ha.nm} and ${hb.nm} are in open conflict.`);return t},
 urgent:()=>false,
 step(s){const d=s.d,age=G.n.q-s.t0,A=agOf(EXL(),d.ag[0]),B=agOf(EXL(),d.ag[1]),ha=who(s.cast.a.id),hb=who(s.cast.b.id);if(!EXD()){sxEnd(s,"You left the office.");return}
  if(!A||!B||!ha||!hb||A.head!==ha.id||B.head!==hb.id){sxEnd(s,d.res==="fire"?`The department changed hands after the dispute.`:"One of the two left their post, and the dispute ended with them.");return}
  if(!d.res&&s.stg===0&&(age>=2||s.ign>0)){sxStage(s,1);A.mor=Math.max(0,A.mor-4);B.mor=Math.max(0,B.mor-4);pub("press",-.5,"A cabinet feud became public");
   sxLog(s,"The dispute reached the papers.");sxCover(s,`Feud between ${ha.nm} and ${hb.nm} reaches the press`,`Aides to both ${pcSec(2)} say the argument is about ${pcTop(d.tp)}. ${EXL()==="F"?"The White House":"The governor’s office"} has not said whom it backs.`,"The administration’s cabinet is divided","Critics say the cabinet is out of control");return}
  if(!d.res&&s.stg===1&&age>=3){const low=A.mor<=B.mor?[A,ha]:[B,hb];sxEnd(s,`${low[1].nm} resigned from ${AGT[EXL()][low[0].id]} after a quarter without a ruling.`);exLeave(EXL(),low[0],`was left without a decision from the ${EXL()==="F"?"White House":"governor"}`);return}
  if(d.res&&d.rq!=null&&G.n.q-d.rq>=2){const now=[Math.round(A.perf),Math.round(B.perf)];
   sxEnd(s,`Two quarters later the departments stand at ${now[0]}/100 and ${now[1]}/100 (they were ${d.p0[0]} and ${d.p0[1]}). ${d.res==="split"?`Neither ${pcSec(1)} got everything; both kept working.`:d.res==="fire"?"The department that lost its head is under an acting official.":`${d.res==="a"?ha.nm:hb.nm} won the argument, and ${d.res==="a"?hb.nm:ha.nm} has not forgotten it.`}`)}},
 ask(s){const d=s.d,A=agOf(EXL(),d.ag[0]),B=agOf(EXL(),d.ag[1]),ha=who(s.cast.a.id),hb=who(s.cast.b.id);if(!EXD()||d.res||!A||!B||!ha||!hb)return null;
  const weak=(ha.cmp||.5)<=(hb.cmp||.5)?[A,ha]:[B,hb],opts=[{id:"a",l:`Back ${ha.nm}`},{id:"b",l:`Back ${hb.nm}`},{id:"split",l:`${PCS[d.tp]||PCS[0]} (1 slot)`},
   {id:"fire",l:`Replace ${weak[1].nm}, your ${AGT[EXL()][weak[0].id]}`},{id:"ign",l:"Stay out of it"}];
  return{t:s.stg===1?`The cabinet feud is in the papers`:`${ha.nm} and ${hb.nm} want a ruling`,body:s.stg===1?`${s.why} Reporters now ask whom you back.`:s.why,
   why:`Backing a ${pcSec(1)} puts staff and attention in that department and costs the other morale; both people remember whose side you took. A compromise takes a day of your time and leaves both ${pcSec(2)} a smaller win. Replacing one opens a nomination the ${upN(EXL())} must confirm. Staying out lets the feud grow.${EXL()==="F"?" The Constitution lets you require each department head’s written opinion (Art. II, sec. 2); it does not settle their quarrels for you.":""}`,dl:2,opts}},
 act(s,oid){const d=s.d,A=agOf(EXL(),d.ag[0]),B=agOf(EXL(),d.ag[1]),ha=who(s.cast.a.id),hb=who(s.cast.b.id);if(!EXD()||!A||!B||!ha||!hb)return false;
  if(oid==="split"&&!sxSlot())return false;const pair={a:[A,ha,B,hb],b:[B,hb,A,ha]};
  if(oid==="a"||oid==="b"){const [W,hw,L,hl]=pair[oid];d.res=oid;d.rq=G.n.q;W.hx=(W.hx||0)+10;W.mor=Math.min(100,W.mor+3);L.mor=Math.max(0,L.mor-5);
   remember(hw,"help",3,`you sided with them against ${hl.nm}`,0);remember(hl,"slight",-3,`you sided against them in a dispute with ${hw.nm}`,0);return`You backed ${hw.nm}. ${hl.nm} will not forget it.`}
  if(oid==="split"){d.res="split";d.rq=G.n.q;for(const [x,h] of [[A,ha],[B,hb]]){x.hx=(x.hx||0)+5;x.ov=Math.max(0,(x.ov||0)-.3);remember(h,"help",1.2,d.tp?"you gave them half of what they asked in a cabinet dispute":"you split the money and shared the credit",0)}return`You decided: ${(PCS[d.tp]||PCS[0]).replace(/^./,c=>c.toLowerCase())}. Both ${pcSec(2)} got something.`}
  if(oid==="fire"){const w=(ha.cmp||.5)<=(hb.cmp||.5)?[A,ha]:[B,hb];d.res="fire";d.rq=G.n.q;const nm=w[1].nm;vacate(EXL(),w[0],"dismissed","a cabinet dispute");pub("order",-.2,`You replaced ${nm} after a cabinet feud`);return`You replaced ${nm}. The ${upN(EXL())} must confirm a successor; an acting official runs the department.`}
  d.res=0;return""},
 auto:()=>`No ruling came, and the ${pcSec(2)} kept arguing.`};

// ---- Congress: the count on your bill, and your agenda ---------------------------------------------------------------------------------------------------------------------------------------
// A bill the President asked Congress to take up (an executive request) is carried by a member and passes on the leaders' calendar and the members' own votes (congress.js, V()). This story puts the people on the desk:
// the leader who controls the calendar, the two members closest to the line, and what you promised or broke before. Every choice goes through the same machinery as the People tab:
// a call is a remembered favor (`remember`) and, if the member can be moved, a committed vote (`b.cmt` and a vote deal); a promise to sign their bill is a real "sign" deal that is kept or broken when their bill reaches your desk;
// going public raises the issue's salience and the bill's attention (`b.att`).
const pnReq=()=>(G.bills||[]).filter(b=>b.req&&b.lvl===EXL()&&["committee","calendar","conference"].includes(b.st)&&(b.age||0)>=1);
const pnBill=id=>(G.bills||[]).find(b=>b.id===id);
function pnSwing(b){const ch=b.ch,bb=bv(b,(b.ver&&b.ver[ch])||b.p),s=[];for(const m of members(ch)){if(!m||m.P||!m.id)continue;const v=vote(m,bb);if(Math.abs(v)<.6)s.push({m,v})}
 return s.sort((a,c)=>Math.abs(a.v)-Math.abs(c.v)||a.m.id-c.m.id).slice(0,2).map(x=>x.m)}
function pnPast(m){const d=(G.dl||[]).filter(x=>x.mid===m.id&&x.by==="me"&&(x.k==="sign"||x.k==="vote"||x.k==="trade")).sort((a,b)=>b.q-a.q)[0];
 return d?(d.st==="open"?`You promised ${m.nm} to ${d.t}, and it is still pending.`:d.st==="kept"?`You kept your word to ${m.nm} on ${d.t}.`:d.st==="broken"?`You broke your word to ${m.nm} on ${d.t}, and they have not forgotten it.`:""):""}
const pnWho=m=>`${m.nm} (${m.p}${m.st?"-"+m.st:""})`;
STY.pcn={gap:4,title:s=>{const b=pnBill(s.d.bid);return`The count on ${b?`“${b.t}”`:"your bill"}`},
 scan(){if(!PDF||!EXD()||G.n.q<2)return[];return pnReq().map(b=>({key:"pcn"+b.id+(b.ch===b.org?"":b.ch)/* each chamber is a count of its own */,sc:G.home,w:3,cool:12,go:()=>STY.pcn.mk(b)}))},
 mk(b){const ch=b.ch,ld=who(G.ld[ch]&&G.ld[ch].lead),sw=pnSwing(b),w=whipN(b,ch),cast={};if(ld)cast.l={k:"p",id:ld.id};if(sw[0])cast.a={k:"p",id:sw[0].id};if(sw[1])cast.b={k:"p",id:sw[1].id};
  const opp=ld&&ld.p!==chief(EXL()).p,past=sw.map(pnPast).filter(Boolean).join(" "),L0=lineOf(b,ch,w.need),safe=!L0.fil&&w.yf>=w.need;// enough members say yes already
  const t=sxMake("pcn",G.home,cast,{bid:b.id,ch,l:EXL(),res:{}},`The ${CHN[ch]} count on “${b.t}” stands at ${w.yf} Yea, ${w.nf} Nay and ${w.u} undecided; ${lineOf(b,ch,w.need).fil?"60 are needed to end a filibuster":w.need+" are needed"}. ${ld?`${pnWho(ld)} runs the chamber and ${opp?"belongs to the other party, so the calendar is not yours":"shares your party"}. `:""}${safe?`The votes are there today. What the bill lacks is a date for the vote. `:""}${sw.length?`${safe?"The members least sure of their vote are":"The votes in play are"} ${sw.map(pnWho).join(" and ")}. `:safe?"":"Nobody is close to the line. "}${past}`,{her:safe?`“${b.t}” has the votes and no date for a vote.`:`The administration is short of votes on “${b.t}”.`,dis:`Critics say ${EXL()==="F"?"the White House":"the governor"} has not done the work to pass “${b.t}”.`});
  sxLog(t,`The ${CHN[ch]} count: ${w.yf} Yea, ${w.nf} Nay, ${w.u} undecided.`);return t},
 urgent:()=>false,
 step(s){const d=s.d,b=pnBill(d.bid),age=G.n.q-s.t0;if(!EXD()||EXL()!==d.l){sxEnd(s,"You left the office.");return}
  if(!b){const x=(G.done||[]).find(y=>y.id===d.bid);sxEnd(s,x&&x.st==="law"?`“${x.t}” became law.`:x?`“${x.t}” died: ${x.why||"it never reached a vote"}.`:"The bill left the calendar.");return}
  if(b.st==="exec"||b.st==="law"){sxEnd(s,`“${b.t}” reached your desk.`);return}
  if(d.ch&&b.ch!==d.ch){const p=(b.hist||[]).find(h=>h.ch===d.ch&&h.ev==="passage"),y=p&&/Yeas (\d+), Nays (\d+)/.exec(p.t);sxEnd(s,`“${b.t}” passed the ${CHN[d.ch]}${y?`, ${y[1]} to ${y[2]}`:""}, and is now in the ${CHN[b.ch]}.`);return}
  if(age>=6)sxEnd(s,`“${b.t}” is still waiting in the ${CHN[b.ch]}.`)},
 ask(s){const d=s.d,b=pnBill(d.bid);if(!EXD()||EXL()!==d.l||!b||!["committee","calendar","conference"].includes(b.st)||d.ch&&b.ch!==d.ch/* it has left the chamber this count was about */)return null;const ld=s.cast.l&&who(s.cast.l.id),A=s.cast.a&&who(s.cast.a.id),B=s.cast.b&&who(s.cast.b.id),opts=[];
  for(const [k,m] of [["ca",A],["cb",B]])if(m)opts.push({id:k,l:`Call ${m.nm} for the vote (1 slot)`,lock:sxLock(!(b.cmt&&b.cmt[m.id]),"already committed")});
  const tr=[A,B].map(m=>{const t=m&&tradeFor(m);return t&&t.id!==b.id&&!pmDone(t)?t:null}).map((x,i)=>x?[i?"tb":"ta",x,i?B:A]:null).filter(Boolean)[0];
  if(tr)opts.push({id:tr[0],l:`Offer to sign ${tr[2].nm}’s “${tr[1].t}” in return (1 slot)`,lock:sxLock(!(b.cmt&&b.cmt[tr[2].id]),"already committed")});
  if(ld)opts.push({id:"ld",l:`Ask ${ld.nm} to bring it up (1 slot)`});
  opts.push({id:"pub",l:"Take the case to the public (1 slot)"});opts.push({id:"ign",l:"Leave it to the whips"});
  return{t:`Whip count: “${b.t}”`,body:s.why,why:"A call is remembered; a member who can be moved commits a vote, one who cannot says so. A promise to sign their bill is a real promise: it is kept or broken when their bill reaches your desk. Asking the leader raises their regard for you, which is how they weigh the bill; going public raises the issue in members’ districts. Nothing here guarantees a vote."+(tr?` What the signature costs: ${pmNote(tr[1])}`:""),dl:2,opts}},
 act(s,oid){const d=s.d,b=pnBill(d.bid);if(!EXD()||EXL()!==d.l||!b||d.ch&&b.ch!==d.ch)return false;const ld=s.cast.l&&who(s.cast.l.id),bb=bv(b,(b.ver&&b.ver[b.ch])||b.p);
  if(oid!=="ign"&&!sxSlot())return false;
  const commit=(m,why,paid)=>{if(paid||hidden(vote(m,bb)>(LW(m)>1?-.25:-.05))){b.cmt=b.cmt||{};b.cmt[m.id]=1;mkDeal({k:"vote",by:"them",mid:m.id,bill:b.id,t:b.t,why});return true}return false};
  if(oid==="ca"||oid==="cb"){const m=who(s.cast[oid==="ca"?"a":"b"].id);remember(m,"help",1.5,`you called them yourself about ${b.t}`,b.id);
   if(commit(m,"they agreed on your call"))return`${m.nm} said yes.`;remember(m,"note",.5,`you asked for their vote on ${b.t}`,b.id);return`${m.nm} heard you out and said it is a no.`}
  if(oid==="ta"||oid==="tb"){const m=who(s.cast[oid==="ta"?"a":"b"].id),tb=tradeFor(m);if(!tb){sxLog(s,`${m.nm} no longer has a bill to trade.`);return false}
   const deal=mkDeal({k:"sign",by:"me",mid:m.id,bill:tb.id,t:`sign ${tb.t}`});
   if(hidden(vote(m,bb)>pmBar(m,tb))&&commit(m,"the signing promise settled it",1)){pmHeard(tb);remember(m,"help",3,`you promised to sign their ${tb.t} in return for their support`,b.id);return`${m.nm} agreed: you now owe them your signature on “${tb.t}”.`}
   deal.st="void";deal.end=G.n.q;deal.why="The member declined the trade.";remember(m,"note",.5,"you offered a trade they could not take",b.id);return`${m.nm} could not vote for it even so. The offer was withdrawn.`}
  if(oid==="ld"){if(!ld)return false;remember(ld,"help",3,`you came to them about ${b.t}`,b.id);const lv=vote(ld,bb);if(hidden(lv>-.1)){b.lref=1;log(b,b.ch,"calendar",`${ld.nm} agreed, after meeting the President, to bring the bill up.`);return`${ld.nm} will bring it up.`}return`${ld.nm} listened and did not move: the calendar is still theirs.`}
  if(oid==="pub"){const x=bx(bb);x.iss.forEach(k=>G.sal[k]=cl((G.sal[k]||0)+1.2,0,3));b.att=cl((b.att||0)+.35,0,1);b.pq=G.n.q;log(b,b.ch,"rally","The President took the case to the public; members hear from constituents in their districts.");pub("press",.4,`You took “${b.t}” to the public`);return"You took the case to the public. Attention will fade over several quarters."}
  return""},
 auto:()=>"The whips were left to count on their own."};
// A bill that left the chamber during this quarter closes its count at once, so the desk never shows the count of a vote already held.
function pnMoved(){if(!EXD()||!G.sx)return;for(const s of G.sx.st)if(s.open&&s.k==="pcn"){const b=pnBill(s.d.bid);if(!b||s.d.ch&&b.ch!==s.d.ch)STY.pcn.step(s)}}
SXC.pcn=["#c9a24e","gavel","Congress"];

// ---- Your agenda -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// With nothing of yours before Congress, the Chief of Staff names the issue voters care about most, who runs each chamber, and the first move. Drafting a bill opens the real drafting desk (the same `sxDraft` the other stories use).
const paOpen=()=>(G.bills||[]).some(b=>b.req&&b.lvl===EXL()&&["committee","calendar","conference","exec"].includes(b.st));
// How a department is doing, in words.
const pcShape=a=>`is ${a.perf>=75?"well run":a.perf>=55?"run about as well as most":"badly run"}${a.stf<85?`${a.perf>=55?" but":" and"} has only ${Math.round(a.stf)}% of`:" and has nearly all"} its staff${a.mor<45?", who are unhappy":""}`;
const paList=L=>L.length<2?L.join(""):L.slice(0,-1).join(", ")+" and "+L[L.length-1],paDone=k=>agDone(EXL(),k,G.sx?pdStart():0).slice(-3);
// the issue the executive has already named as the year's priority comes first
// otherwise the issue voters raise most among those the staff did not name in its last two agendas, so the same one does not come back every year (G.ex.pgk, optional in older saves)
function paIssue(){const A=G.ex&&G.ex.adr;if(A&&A.l===EXL()&&CATS[A.k])return A.k;const P=(G.ex&&G.ex.pgk)||[];return careTop(EXL()).find(k=>!P.includes(k))||"hlt"}
STY.pag={gap:8,title:s=>`Your agenda in ${s.d.l==="F"?"Congress":"the legislature"}: ${CATS[s.d.k]}`,
 scan(){/* a President sends Congress an agenda in the spring, after the annual address and the budget request; fall belongs to the budget vote */const F=EXL()==="F";if(!PDF||!EXD()||G.n.q<2||paOpen()||F&&G.n.q%4!==1)return[];return[{key:"pag"+Math.floor(G.n.q/6),sc:G.home,w:F?6:2.5,cool:10,go:()=>STY.pag.mk()}]},
 mk(){const k=paIssue(),rk=careTop(EXL()).indexOf(k);G.ex.pgk=[...(G.ex.pgk||[]),k].slice(-2);const l=EXL(),c1=l==="F"?"USH":"SH",c2=l==="F"?"USS":"SS",H=who(G.ld[c1]&&G.ld[c1].lead),S=G.ld[c2]&&c2!==c1&&members(c2).length?who(G.ld[c2].lead):null,p=chief(l).p,own=[c1,c2].filter(c=>G.ld[c]&&members(c).length&&G.ld[c].maj===p).length,tot=[c1,c2].filter(c=>G.ld[c]&&members(c).length).length,cast={};if(H)cast.h={k:"p",id:H.id};if(S)cast.s={k:"p",id:S.id};
  const body=l==="F"?"Congress":"the legislature",t=sxMake("pag",G.home,cast,{k,l,res:0},`${(A=>A&&A.l===l&&A.k===k?`You named ${CATS[k]} the priority of the year. `:"")(G.ex.adr)}${(D=>D.length?`Since you took office you have acted on ${CATS[k]}: ${paList(D)}. No new bill of yours is before ${body}, and voters still raise it. `:`No bill of yours is before ${body}, and ${["voters raise "+CATS[k]+" more than any other issue","only one issue comes up more often with voters than "+CATS[k]][rk]||"voters still ask about "+CATS[k]}. `)(paDone(k))}${own===tot?`Your party holds ${tot>1?"both chambers":"the chamber"}.`:own===0?`The other party holds ${tot>1?"both chambers":"the chamber"}.`:`Your party holds one chamber; the other party controls the other.`} ${H?`${pnWho(H)} runs the ${CHN[c1]}. `:""}${S?`${pnWho(S)} runs the ${CHN[c2]}.`:""}`,{her:"Advocates ask what the administration will send.",dis:"Critics say the administration has no agenda."});
  sxLog(t,`Your staff asked what you want ${l==="F"?"Congress":"the legislature"} to do about ${CATS[k]}.`);return t},
 urgent:()=>false,
 step(s){if(!EXD()||EXL()!==s.d.l){sxEnd(s,"You left the office.");return}if(paOpen()&&(!s.d.res||s.d.res==="bill")){sxEnd(s,`A bill of yours is now before ${s.d.l==="F"?"Congress":"the legislature"}.`);return}
  if(s.d.res&&G.n.q-s.t0>=2)sxEnd(s,s.d.res==="bill"?"The drafting desk is where this goes next.":s.d.res==="meet"?"You met both leaders.":"You made your case in public.");
  else if(!s.d.res&&G.n.q-s.t0>=5)sxEnd(s,s.d.l==="F"?"No agenda reached Congress.":"No agenda reached the legislature.")},
 ask(s){const d=s.d;if(!EXD()||EXL()!==d.l||d.res)return null;const H=s.cast.h&&who(s.cast.h.id),S=s.cast.s&&who(s.cast.s.id),opts=[];
  opts.push({id:"bill",l:`Send ${d.l==="F"?"Congress":"the legislature"} a bill on ${CATS[d.k]}`});
  if(H||S)opts.push({id:"meet",l:`Meet the leaders${H&&S?` (${H.nm} and ${S.nm})`:""} first (1 slot)`});
  opts.push({id:"pub",l:`Make ${CATS[d.k]} the theme of your next speeches (1 slot)`});opts.push({id:"ign",l:"Not now"});
  return{t:s.t||`Your agenda: ${CATS[d.k]}`,body:s.why,why:`A bill you send is carried by a member of ${d.l==="F"?"Congress":"the legislature"} and still has to pass the committees and both chambers. Meeting the leaders first earns their regard before you ask. Speeches raise the issue but pass nothing.`,dl:3,opts}},
 act(s,oid){const d=s.d;if(!EXD()||EXL()!==d.l)return false;if(oid==="ign")return"You left the agenda for now.";
  if(oid==="bill"){d.res="bill";return sxDraft(`Increase ${CATS[d.k]} spending by 5%`)}
  if(!sxSlot())return false;
  if(oid==="meet"){d.res="meet";for(const k of["h","s"])if(s.cast[k]){const m=who(s.cast[k].id);remember(m,"help",2,"you came to them before sending a bill",0)}return"You met the leaders before sending anything. They will remember that you asked."}
  d.res="pub";G.sal[d.k]=cl((G.sal[d.k]||0)+1.2,0,3);pub("press",.4,`You made ${CATS[d.k]} the theme of your speeches`);return`You put ${CATS[d.k]} at the center of your speeches.`},
 auto:()=>"Nothing was sent."};
SXC.pag=["#c9a24e","book","Agenda"];

// ---- A pardon comes back ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
// exClemReport (exec.js) reports a freed person's first year in the news. When a President freed them, the story now reaches the desk with a decision, and the card says whose decision it was.
if(typeof exClemReport==="function"){const c0=exClemReport;exClemReport=function(c){const q=G.n.q,top=(G.pub||[])[0],n0=(G.pub||[]).length;c0.apply(this,arguments);
 const e=(G.pub||[])[0];if(EXD()&&c&&c.l===EXL()&&e&&e.q===q&&e!==top&&/whom you freed/.test(e.t||"")&&typeof sxMake==="function"){const bad=/arrested again/.test(e.t),pn=c.pn;
  const t=sxMake("pcb",G.home,{},{pn:{nm:pn.nm,off:pn.off},n:((G.sx&&G.sx.st)||[]).reduce((a,x)=>x.k==="pcb"&&!x.d.bad===!bad?Math.max(a,(x.d.n||0)+1):a,0),bad:bad?1:0,full:c.full?1:0,res:0},bad?`${pn.nm}, whom you ${c.full?"pardoned":"released early"} three quarters ago, was convicted of ${pn.off}, and is facing new charges. Reporters are asking who advised you.`:`${pn.nm}, whom you ${c.full?"pardoned":"released early"} three quarters ago, has a job and has had no trouble with the law.`,{});
  sxLog(t,bad?`${pn.nm}, whom you freed, was arrested again.`:`${pn.nm}, whom you freed, is working.`);t.t=STY.pcb.title(t)}}}
if(typeof exClemency==="function"){const e0=exClemency;exClemency=function(){if(G.ex&&G.ex.clx!=null&&G.n.q<G.ex.clx)return;return e0.apply(this,arguments)}}
// four headlines each way: a President who frees many people does not read one of them over and over
const PCBT=[[n=>`${n}, whom you freed, is working`,n=>`A job and a clean record for ${n}`,n=>`${n} is doing well after your decision`,n=>`Nine months free: how ${n} is getting on`],[n=>`${n}, whom you freed, is back in court`,n=>`New charges against ${n}, whom you freed`,n=>`You freed ${n}. Now there is another arrest`,n=>`${n} is arrested again, and reporters call you`]],
 PCBM=[n=>`You met ${n}. Photographs ran in the local paper.`,n=>`${n} showed you around the shop floor, and the foreman would not stop shaking your hand.`,n=>`You had coffee with ${n} and a parent who had written to you twice.`,n=>`${n} came to Washington on a day off. You talked about the first week out, and how hard it is to rent a room.`,n=>`You met ${n} at a church hall. Most of the questions came from people with a relative still inside.`];
STY.pcb={gap:99,title:s=>PCBT[s.d.bad?1:0][(s.d.n||0)%4](s.d.pn.nm),
 scan:()=>[],urgent:()=>false,
 step(s){if(!EXD()){sxEnd(s,"You left the Presidency.");return}if(s.d.res&&G.n.q-s.t0>=1)sxEnd(s);else if(!s.d.res&&G.n.q-s.t0>=3)sxEnd(s,"The story ran without you.")},
 ask(s){const d=s.d;if(!EXD()||d.res)return null;
  return d.bad?{t:`${d.pn.nm}: your decision comes back`,body:s.why,why:"You made this decision. Standing by it costs you with voters who think clemency was a mistake; admitting a mistake costs less now; pausing all clemency for two years stops new petitions reaching your desk and puts the Justice Department’s attention on the files.",dl:2,opts:[{id:"stand",l:"Stand by the decision"},{id:"admit",l:"Say it was a mistake"},{id:"pause",l:"Pause all clemency for two years (1 slot)"},{id:"ign",l:"Say nothing"}]}
   :{t:`${d.pn.nm}: your decision holds up`,body:s.why,why:"A clemency decision that worked out is a rare chance to say so.",dl:2,opts:[{id:"meet",l:`Meet ${d.pn.nm} (1 slot)`},{id:"ign",l:"Let it be"}]}},
 act(s,oid){const d=s.d;if(!EXD())return false;
  if(oid==="stand"){d.res="stand";pub("ethics",-.8,`You stood by freeing ${d.pn.nm}`);return"You stood by your decision. Critics will keep quoting it."}
  if(oid==="admit"){d.res="admit";pub("ethics",-.4,`You admitted freeing ${d.pn.nm} was a mistake`);return"You said it was a mistake. The story lost some of its heat."}
  if(oid==="pause"){if(!sxSlot())return false;d.res="pause";G.ex.clx=G.n.q+8;const a=agOf(EXL(),"jus");if(a)a.hx=(a.hx||0)+6;pub("ethics",-.3,"You paused clemency after someone you freed was arrested again");return"You paused clemency for two years and sent the Justice Department to review the files."}
  if(oid==="meet"){if(!sxSlot())return false;d.res="meet";pub("ethics",.6,`You met ${d.pn.nm}, whom you freed`);return PCBM[(d.n||0)%PCBM.length](d.pn.nm)}
  return""},
 auto:()=>"The story ran without a word from you."};
SXC.pcb=["#9a8ac9","gavel","Your decision"];

// A new career gets its own number the moment its story state is created (never later, so older saves keep their exact outcomes).
if(typeof sxInit==="function"){const si0=sxInit;sxInit=function(){const fresh=!G.sx,r=si0.apply(this,arguments);if(fresh&&G.sx&&G.sx.ps==null)G.sx.ps=((G.sx.r|0)&0xffff)+1;return r}}

// ---- Veto showdown: a bill you did not ask for is on your desk ---------------------------------------------------------------------------------------------------------------------------------
// The executive desk (screens.js `deskH`, `xSet`) already holds the decision. This story names who carried the bill and what passage votes mean for an override (`ovProj`), and puts sign and veto, a call to the sponsor and
// the public on the desk. U.S. Const. art. I, sec. 7: a bill the President returns unsigned becomes law only if two thirds of each chamber repass it (https://www.law.cornell.edu/constitution/articlei, read 2026-12-28); the game's rule is `ovRule`.
const pvAwait=()=>(G.bills||[]).filter(b=>b.st==="exec"&&b.lvl===EXL()&&!b.req&&G.act&&G.act["x"+b.id]===undefined);
STY.pvs={gap:3,title:s=>{const b=pnBill(s.d.bid)||(G.done||[]).find(x=>x.id===s.d.bid);return!b||pnBill(b.id)&&b.st==="exec"?`${b?`“${b.t}”`:"A bill"} is on your desk`:b.st==="law"?b.unsg?`“${b.t}” became law unsigned`:/over a veto/.test(b.why||"")?`“${b.t}” passed over your veto`:`You signed “${b.t}”`:b.unsg?`“${b.t}” died unsigned`:`You vetoed “${b.t}”`},
 scan(){if(!PDF||!EXD()||G.n.q<2)return[];return pvAwait().map(b=>({key:"pvs"+b.id,sc:G.home,w:4,cool:99,go:()=>STY.pvs.mk(b)}))},
 mk(b){const sp=b.sp&&b.sp.id?who(b.sp.id):null,ov=ovProj(b),bb=bv(b,b.fin),like=vote(G.me,bb),cast=sp&&!sp.P?{s:{k:"p",id:sp.id}}:{};
  const o={yes:"The passage votes were enough to override a veto in each chamber, so a veto would probably fail.",no:"The passage votes fell short of an override, so a veto would probably hold.",close:"The passage votes were within a few votes of an override in at least one chamber, so a veto could go either way."}[ov]||"";
  const t=sxMake("pvs",G.home,cast,{bid:b.id,l:b.lvl,like:like>0?1:-1,ov:ov||""},`${finText(b)} ${finDiff(b)?finDiff(b)+" ":""}${sp&&!sp.P?`${pnWho(sp)} introduced it. `:""}${like>0?"It is close to what you would write yourself.":"It is not what you would write."} ${o}${sp&&!sp.P?` ${pnPast(sp)}`:""}`,{her:`The President has a bill to decide on: “${b.t}”.`,dis:`The President weighs “${b.t}”.`});
  sxLog(t,`“${b.t}” reached your desk.`);return t},
 urgent:()=>false,
 step(s){const d=s.d,b=pnBill(d.bid);if(!EXD()||EXL()!==d.l){sxEnd(s,"You left the office.");return}
  if(!b||b.st!=="exec"){const x=b||(G.done||[]).find(y=>y.id===d.bid),h=x&&x.hist&&x.hist[x.hist.length-1];sxEnd(s,x?`${x.st==="law"?x.unsg?"You left it undecided":/over a veto/.test(x.why||"")?"You vetoed it and were overridden":"You signed it":x.unsg?"It died unsigned":"You vetoed it"}${h&&!/^(Signed|Vetoed)\b/.test(h.t)?`: ${histT(h.t).replace(/\.$/,"")}`:""}.`:"It left your desk.")}},
 ask(s){const d=s.d,b=pnBill(d.bid);if(!EXD()||EXL()!==d.l||!b||b.st!=="exec")return null;const sp=s.cast.s&&who(s.cast.s.id),cur=G.act["x"+b.id],opts=[];
  opts.push({id:"sign",l:cur===1?"Sign it (your current decision)":"Sign it",rep:1});opts.push({id:"veto",l:cur===0?"Veto it (your current decision)":"Veto it",rep:1});
  if(sp)opts.push({id:"call",l:`Call ${sp.nm}, who introduced it (1 slot)`});opts.push({id:"pub",l:"Explain your decision to the public (1 slot)"});opts.push({id:"ign",l:"Decide later this quarter"});
  return{t:`Decision: “${b.t}”`,body:s.why,why:`Your choice is applied when the quarter ends and you can change it until then. ${unsgLine(b)} A signature earns the sponsor’s goodwill and a veto is remembered by the members who voted for the bill. Calling the sponsor and explaining yourself publicly cost a schedule slot each.`,dl:1,opts}},
 act(s,oid){const d=s.d,b=pnBill(d.bid);if(!EXD()||EXL()!==d.l||!b)return false;if(oid==="ign")return"You will decide before the quarter ends.";
  if(oid==="sign"){xSet(b.id,1);return"You will sign it when the quarter ends."}
  if(oid==="veto"){xSet(b.id,0);return"You will veto it when the quarter ends."}
  if(!sxSlot())return false;
  if(oid==="call"){const sp=who(s.cast.s.id);remember(sp,"note",1.2,`you called them yourself about ${b.t}`,b.id);return`${sp.nm} took your call and told you what the bill means to them.`}
  pub("press",.3,`You explained your decision on “${b.t}”`);return"You explained your decision to the public."},
 auto:()=>"The bill waited on your desk."};
SXC.pvs=["#c97a9a","gavel","Your desk"];
// The story closes with the bill, in the same step (congress.js execStep): a decided bill is never reported as a moment the player let pass.
if(typeof execStep==="function"){const xs0=execStep;execStep=function(b){const mine=G.off===(b.lvl==="F"?2:1),r=xs0.apply(this,arguments);if(mine&&b.st!=="exec"&&G.sx)for(const s of sxOpen().filter(s=>s.k==="pvs"&&s.d.bid===b.id))STY.pvs.step(s);return r}}

// ---- A Senate fight over a nominee --------------------------------------------------------------------------------------------------------------------------------------------------------------
// A cabinet vacancy where the Senate majority belongs to the other party and no name on your list is sure to be confirmed (exec.js `cfV`, `nomV`: a senator's vote includes "Your standing with them"). Calls change that standing for real.
// Advice and consent: art. II, sec. 2, cl. 2 (https://www.law.cornell.edu/constitution/articleii, read 2026-12-28).
const pnOpen=()=>(G.ex.nom||[]).filter(n=>n.l===EXL()&&n.st==="pick"&&!n.jud&&n.cands&&n.cands.length);
function pnHard(n){projOf(n);const best=n.proj.findIndex(r=>r.ok);return best<0?{n,best:-1}:null}
STY.pnf={gap:4,title:s=>{const a=agOf(s.d.l,s.d.ag);return`The Senate and your ${a?AGT[s.d.l][a.id]:"cabinet"} nominee`},
 scan(){if(!PDF||!EXD()||G.n.q<2)return[];const up=confirmationCh(EXL()),maj=(G.ld[up]||{}).maj;if(!maj||maj===chief(EXL()).p)return[];
  return pnOpen().filter(n=>pnHard(n)).map(n=>({key:"pnf"+n.id,sc:G.home,w:5,cool:99,go:()=>STY.pnf.mk(n)}))},
 mk(n){const l=EXL(),a=agOf(l,n.ag),up=confirmationCh(l),ld=who(G.ld[up]&&G.ld[up].lead),r=cfV(n.cands[0],l,false),opp=(r.opp||[]).slice(0,2),cast={};if(ld)cast.l={k:"p",id:ld.id};if(opp[0])cast.a={k:"p",id:opp[0]};if(opp[1])cast.b={k:"p",id:opp[1]};
  const t=sxMake("pnf",G.home,cast,{nid:n.id,l,ag:n.ag,res:0},`The ${upN(l)} has a ${G.ld[up].maj==="D"?"Democratic":"Republican"} majority, and none of the three names on your list for ${AGT[l][n.ag]} is sure to be confirmed. ${ld?`${pnWho(ld)} leads the chamber. `:""}${opp.length?`${opp.map(i=>pnWho(who(i))).join(" and ")} would lead the opposition to your first choice. `:""}${a&&!a.head?`The department is run by an acting official in the meantime (at ${Math.round(a.perf)}/100).`:""}`,{her:"The Senate majority is blocking the President’s nominee.",dis:"Critics say the President sent a nominee who cannot be confirmed."});
  sxLog(t,`No nominee for ${AGT[l][n.ag]} has a sure majority in the ${upN(l)}.`);return t},
 urgent:()=>false,
 step(s){const d=s.d,n=(G.ex.nom||[]).find(x=>x.id===d.nid);if(!EXD()||EXL()!==d.l){sxEnd(s,"You left the office.");return}
  if(!n||n.st!=="pick"){const a=agOf(d.l,d.ag),h=a&&headOf(a);sxEnd(s,h?`${h.nm} now leads the department.`:"The post is still run by an acting official.")}},
 ask(s){const d=s.d,n=(G.ex.nom||[]).find(x=>x.id===d.nid);if(!EXD()||EXL()!==d.l||!n||n.st!=="pick")return null;projOf(n);const opts=[],ok=n.proj.map((r,i)=>r.ok?i:-1).filter(i=>i>=0);
  for(const [k,id] of [["ca",s.cast.a&&s.cast.a.id],["cb",s.cast.b&&s.cast.b.id]])if(id!=null&&who(id))opts.push({id:k,l:`Call ${who(id).nm} (1 slot)`});
  if(ok.length)opts.push({id:"pick",l:`Nominate ${n.cands[ok[0]].nm}, whom the Senate would confirm`});
  opts.push({id:"first",l:`Nominate ${n.cands[0].nm} anyway`});opts.push({id:"pub",l:"Take the fight to the public (1 slot)"});opts.push({id:"ign",l:"Leave the department with an acting head"});
  return{t:`Nominee: ${AGT[d.l][d.ag]}`,body:s.why,why:"A call raises a senator’s regard for you, which counts in their vote (“Your standing with them”) but does not guarantee it. Naming someone the Senate would confirm ends the vacancy at once; naming a nominee who cannot be confirmed risks a defeat that costs a quarter and some standing. Going public pressures the majority and is remembered.",dl:2,opts}},
 act(s,oid){if(oid==="ign")return"An acting head runs the department for now.";const d=s.d,n=(G.ex.nom||[]).find(x=>x.id===d.nid);if(!EXD()||EXL()!==d.l||!n||n.st!=="pick")return false;
  if(oid==="pick"){projOf(n);const i=n.proj.findIndex(r=>r.ok);return i<0?false:(appoint(n.id,i)||`${n.cands[i].nm} was nominated.`)}
  if(oid==="first")return appoint(n.id,0)||`${n.cands[0].nm} was nominated.`;
  if(!sxSlot())return false;
  if(oid==="ca"||oid==="cb"){const m=who(s.cast[oid==="ca"?"a":"b"].id);remember(m,"help",2.5,`you called them yourself about your ${AGT[d.l][d.ag]} nominee`,0);projOf(n);return`${m.nm} took the call. The outlook for your first choice is now ${n.proj[0].y}–${n.proj[0].n}.`}
  const ld=s.cast.l&&who(s.cast.l.id);if(ld)remember(ld,"slight",-1.5,"you took the fight over a nominee to the public",0);pub("press",.3,`You took the fight over your ${AGT[d.l][d.ag]} nominee to the public`);return"You took the case to the public. The majority leader noted it."},
 auto:()=>"The department stayed in acting hands."};
SXC.pnf=["#7a8fb5","people","The Senate"];

// ---- The presidency's own pacing ------------------------------------------------------------------------------------------------------------------------------------------------------------------
// story.js lets two or three stories be open at home, and those places were always taken by the vice president, an inquiry or a jobs decision, so the presidential matters rarely arrived.
// They now come from their own spawner: at most two of them open at once, one new matter a quarter (two from the fifth quarter on, when the first has been dealt with), chosen by a hashed weight, never by a random draw.
// They no longer count against the other home stories either, so nothing else is crowded out. The cabinet clash is the smaller matter; the big ones are the governor's call, the count on your bill, a bill on your desk and the Senate.
const PDK=["pgv","pcl","pcn","pag","pvs","pnf","pcb","frc","pns"];
let PDF=0;
const pdH=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%100003;return h};
// Each presidency has its own salt (from the story stream's starting state, kept on first use) so the order and timing of matters differ between careers: every kind has an earliest quarter of its own, and some quarters bring nothing new.
// The quarter this office was taken up (reset when the player moves between offices), so "first quarter" means the first quarter of this presidency.
function pdStart(){const X=G.sx;if(!X.pq||X.pq[0]!==G.off)X.pq=[G.off,G.n.q];return X.pq[1]}
const PDE={pgv:[0,3],pcl:[1,3],pcn:[0,2],pag:[0,1],pvs:[0,2],pnf:[0,3],pcb:[0,0],frc:[1,3],pns:[0,1]};
// A crisis abroad does not wait for a quiet desk: it is not one of the matters that compete for a place there.
function pdCrisis(rel,salt){const X=G.sx,q=G.n.q,e=PDE.frc;if(G.off!==2||rel<e[0]+Math.floor(hn(salt,pdH("frc"))*(e[1]-e[0]+1)))return;
 let L=[];PDF=1;try{L=STY.frc.scan()}finally{PDF=0}for(const c of L.slice(0,1)){X.cl[c.key]=q;const s=c.go();if(s)s.t=s.t||STY.frc.title(s)}}
function pdSpawn(){if(!EXD()||G.n.q<2||!G.sx)return;const X=G.sx,q=G.n.q;const SALT=careerSalt();const rel=q-pdStart();pdCrisis(rel,SALT);const agS=G.off===2&&q%4===1&&!paOpen();/* the spring agenda is never lost to a quiet quarter */if(rel>0&&!agS&&hn(SALT,q*17+3)<.18)return;if(sxOpen().filter(s=>PDK.includes(s.k)&&s.k!=="pns"&&s.k!=="frc"&&s.sc===G.home).length>=2)return;
 const cand=[];PDF=1;try{for(const k of PDK){const T=STY[k];if(k==="frc"||!T||typeof T.scan!=="function")continue;const e=PDE[k]||[0,0];if(rel<e[0]+Math.floor(hn(SALT,pdH(k))*(e[1]-e[0]+1)))continue;for(const x of T.scan()){if(X.cl[x.key]!=null&&q-X.cl[x.key]<(x.cool||10))continue;if(X.cl["k:"+k]!=null&&q-X.cl["k:"+k]<(T.gap||4))continue;cand.push({...x,k,r:x.w*(k==="pcl"?1.7:1)*(.5+hn(pdH(x.key)+SALT,q+907))})}}}finally{PDF=0}
 // The National Security Adviser is a one-time appointment, not one of the matters competing for attention: it is offered alongside them.
 const nsC=cand.filter(c=>c.k==="pns");for(let i=cand.length-1;i>=0;i--)if(cand[i].k==="pns")cand.splice(i,1);
 if(!cand.length&&!nsC.length)return;cand.sort((a,b)=>b.r-a.r||(a.key<b.key?-1:1));
 const take=cand.length?[cand[0]]:[];take.push(...nsC.slice(0,1));if(cand.length&&q>=5){const c2=cand.find(c=>c.k!==cand[0].k&&c.k!=="pcl");if(c2&&sxOpen().filter(s=>PDK.includes(s.k)&&s.k!=="pns"&&s.k!=="frc"&&s.sc===G.home).length<1)take.push(c2)}
 for(const c of take){X.cl[c.key]=q;X.cl["k:"+c.k]=q;const s=c.go();if(s)s.t=s.t||STY[c.k].title(s)}}
if(typeof sxSpawn==="function"){const sp0=sxSpawn;sxSpawn=function(){const r=sp0.apply(this,arguments);pdSpawn();return r}}
if(typeof sxCount==="function"){const sc0=sxCount;sxCount=function(sc){const n=sc0.apply(this,arguments);return sc==="home"&&EXD()?n-sxOpen().filter(s=>PDK.includes(s.k)&&s.sc===G.home).length:n}}

// ---- The platform card, for a President ---------------------------------------------------------------------------------------------------------------------------------------------------------
// "Your platform is slipping, send a proposal" is a legislator's worry. A President is held to the agenda they ran on and to what Congress did with it. Only the wording and the buttons change (world.js still decides when the card appears).
if(typeof post==="function"){const p0=post;post=function(k,o){
 if(G.off===2&&k==="sto"&&o&&typeof o.key==="string"&&/^pl/.test(o.key)&&o.tab==="Draft"){const m=/ (?:on|about) (.+?)(?: is slipping)?$/.exec(o.t||"")||/ on (.+)$/.exec(o.t||""),list=m?m[1]:"your promises",
   mine=(G.bills||[]).filter(b=>b.req&&b.lvl==="F"),live=mine.filter(b=>["committee","calendar","conference","exec"].includes(b.st)),dead=(G.done||[]).filter(b=>b.req&&b.lvl==="F"&&b.st==="dead").length,law=(G.done||[]).filter(b=>b.req&&b.lvl==="F"&&b.st==="law").length;
   const dn=[...new Set((G.plat||[]).flatMap(paDone))].slice(-3);
   const cg=`${live.length?`${nn(live.length,"request")} of yours ${live.length===1?"is":"are"} before Congress (${live.slice(0,2).map(b=>`“${b.t}”, ${b.st}`).join("; ")}).`:"No bill you asked for is before Congress."} ${dn.length?`Since you took office you have signed ${paList(dn)}. `:""}${law?`${nn(law,"bill")} you asked for became law. `:""}${dead?`${nn(dead,"request")} died there. `:""}`;
   const first=live[0],sp={committee:"is still in committee, and your allies want a hearing",calendar:"is waiting for a floor vote",conference:"is in conference between the chambers",exec:"has passed and is waiting for your signature"},
     close=live.length?`Your lead request ${sp[first.st]||"is still moving"}${(G.ld.USH||{}).maj&&(G.ld.USH.maj!==G.me.p)?", and the House is in the other party’s hands":""}.`
      :law&&dead?"Part of your agenda became law and part died in Congress, and both sides claim the result.":law?"Your supporters point to the law; critics say one bill is not an agenda.":dn.length?"Supporters point to what is already law; critics ask what comes next.":dead?"Congress killed what you asked for, and critics say the promises were only words.":"Critics say the promises were only words.";
   o=Object.assign({},o,{t:`The agenda you ran on: ${list}`,body:`You ran on ${list}. ${cg}${close}`,why:"A President is judged on the agenda they ran on and on what Congress did with it. Sending Congress a bill on the issue opens the drafting desk; it still has to pass both chambers.",opts:[{id:"go",l:"Send Congress a bill"},{id:"ok",l:"Not now"}]})}
 return p0.call(this,k,o)}}

// The first two quarters of a presidency are the transition, the cabinet and the agenda: company closings elsewhere in the country wait, and only one is open at a time after that.
if(typeof STY!=="undefined"&&STY.clo&&typeof STY.clo.scan==="function"){const c0=STY.clo.scan;STY.clo.scan=function(){const o=c0.apply(this,arguments);if(G.off!==2||!G.sx)return o;
 if(G.n.q-pdStart()<2||sxOpen().some(s=>s.k==="clo"))return[];return o}}

// Plants shopping for state money, power-plant permits, utility rates and closings in the President's old home state are the governor's business there. They do not open on a President's desk (other states' troubles still do, as news a President can weigh in on).
if(typeof STY!=="undefined")for(const k of["site","plant","rate","clo","fed"/* a President does not negotiate with the White House */])if(STY[k]&&typeof STY[k].scan==="function"){const h0s=STY[k].scan;STY[k].scan=function(){const o=h0s.apply(this,arguments);return G.off===2?o.filter(x=>x.sc!==G.home):o}}

// ---- Taking office: the old job's files change hands -----------------------------------------------------------------------------------------------------------------------------------------------
// Company closings, site fights, housing files and casework that belonged to the seat the player has just left do not carry over onto the President's desk: each is closed with a line saying who took it over, so the first quarter belongs to the presidency.
const PDHAND=["pcl","clo","agf","site","hou","con","pvs","plant","rate"];
// `from` is the office held until that day. A President who is re-elected keeps every file (pdHandoff is not called); whoever follows in the old office takes over what belonged to it.
function pdHandoff(from){if(!G.sx)return;const line=from>=0&&from!==2?`Your successor as ${OFFN({off:from,home:G.home,me:G.me})} took this file over from your old office when you were sworn in.`:"The transition staff took this file over from your old office when you were sworn in.";
 for(const s of sxOpen().filter(x=>PDHAND.includes(x.k)))sxEnd(s,line);
 for(const k in G.sx.cl)if(/^(k:)?pag/.test(k))delete G.sx.cl[k];/* the first agenda sent to Congress does not wait for the one sent to a state legislature */
 // The district letters already in the inbox belong to the old seat too.
 // (and the requests, votes, group notes, leadership and platform cards of the legislator’s job)
 for(const it of G.inbox||[])if(it.st==="open"&&(["con","ask","vote","ecn"].includes(it.k)||it.k==="sto"&&/^(pl|ld)/.test(String(it.key||"")))){it.st="done";it.res=line;it.end=G.n.q}}
if(typeof setExec==="function"){const se0=setExec;setExec=function(k,w){const was=G.off,held=!!(G.prs&&G.prs.P),r=se0.apply(this,arguments);try{if((k==="pres"||k==="gov")&&w&&w.P&&G.ex&&typeof exTransition==="function")exTransition();if(k==="pres"&&w&&w.P&&!held){pdHandoff(was);pub("honey",3,"Voters gave their new President the benefit of the doubt")}}catch(e){}return r}}
// The outgoing party's department heads leave on the day the player is sworn in, not at the next quarter: before this the Office said every department had a head until the first quarter was advanced, then that seven did not (exec.js runs the same transition in exTick).


// ---- The National Security Adviser ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// The President names the adviser alone. Sources opened 2026-12-28: 50 U.S.C. 3021 (https://www.law.cornell.edu/uscode/text/50/3021) makes the Secretaries of State, Defense and Energy members of the National Security Council and gives it a staff headed by a civilian
// executive secretary "appointed by the President"; the CRS memo "Precedent for the Service of Active Duty Three-Star Generals and Flag Officers as the Assistant to the President for National Security Affairs" (2 March 2017,
// https://www.everycrsreport.com/reports/ZZZ377A38432C7C211B.html) says the National Security Advisor takes part in Council deliberations at the President's request and that most national security positions in the Executive Office of the President are not
// subject to Senate advice and consent. Simplifications: the game has no State or Defense department, so this adviser stands in for that voice; the people offered are new to the game and have a career in the field, but a career that already has an adviser keeps that person, and an active general's confirmation is not modelled.
const PNL=p=>{const d=posOf(p)[POLX.defense]||0;return d>=.4?"hawk":d<=-.4?"dove":"pragmatist"};
const pnJob=p=>{const j=jobSay(p).replace(/^former /,"")||(p.out&&p.out.job)||"",w=!p.nsj&&typeof wasOf=="function"?wasOf(p):"",an=x=>/^(?:[aeio]|u(?!ni))/i.test(x)?"an":"a";if(p.nsj)return j;return w?`${/^Member/.test(w)?"former member"+w.slice(6):"former "+w}${j?`, once ${an(j)} ${j}`:""}`:j?`formerly ${an(j)} ${j}`:"a former officeholder"};
const pnAdv=p=>({hawk:"A hawk on defense: would press for a show of force early and warn you that waiting looks weak.",dove:"A dove on defense: would argue for talks and sanctions first and warn you of a wider war.",pragmatist:"A pragmatist: would weigh each case on the facts and tell you plainly when the intelligence is thin."})[PNL(p)];
 // People made for the post when a President first fills it: the careers real advisers came from (docs/research/adviser-backgrounds.md).
const NSJOB=["retired Air Force general","professor of international relations","career diplomat","deputy national security adviser","retired Marine Corps officer","State Department policy director","retired Army general"];
const NSGRP=[[0,4,6],[2,5],[1,3]];
const pnsNew=()=>Object.values(G.pool||{}).filter(p=>p&&p.nsj&&p.out==null&&!p.P);
// Makes three, one of each leaning where the draw allows: one from the military, one from diplomacy, one from universities or the policy staff. Changes the game: called only when the post is offered or the staff fill it, never while drawing a screen.
function pnsMake(){if(pnsNew().length>=3||typeof sxPerson!=="function")return;const p=G.prs&&G.prs.p||G.me.p,want=["hawk","dove","pragmatist"];sxRng(()=>{let n=pnsNew().length;
 for(let i=0;i<18&&n<3;i++){const m=sxPerson(0,p,"US"),lean=PNL(m);if(i<12&&!want.includes(lean))continue;want.splice(want.indexOf(lean),want.includes(lean)?1:0);
  const g=NSGRP[(n+Math.floor(hn(careerSalt(),57)*3))%3],j=g[Math.floor(hn(careerSalt()+m.id,57)*g.length)];
  if(typeof bornAt==="function")bornAt(m,54+Math.floor(hs(m.id,57)*14));Object.assign(m,{job:NSJOB[j],nsj:1,hi:1,yrs:0});G.pool[m.id]=m;n++}return 0});IX=null}
function pnsCands(){const made=pnsNew();if(made.length>=2)return made.sort((a,b)=>a.id-b.id).slice(0,3);const skip=new Set(),v=typeof vpOf==="function"?vpOf():null;if(v)skip.add(v.id);for(const a of ags("F")){const h=headOf(a);if(h)skip.add(h.id)}for(const ch of["USH","USS"])if((G.ld[ch]||{}).lead!=null)skip.add(G.ld[ch].lead);
 const all=Object.values(G.pool||{}).filter(p=>p&&!p.P&&p.out&&p.out.how!=="died"&&!skip.has(p.id)&&p.nm).sort((a,b)=>hn(careerSalt()+a.id,31)-hn(careerSalt()+b.id,31)||a.id-b.id),out=[];
 for(const k of["hawk","dove","pragmatist"]){const m=all.find(p=>PNL(p)===k&&!out.includes(p));if(m)out.push(m)}for(const m of all){if(out.length>=3)break;if(!out.includes(m))out.push(m)}return out}
function pnsSet(p,auto){G.ex.nsa={id:p.id,q:G.n.q,lean:PNL(p),auto:auto?1:0};remember(p,"help",auto?.4:1.5,auto?"the White House staff put them forward as National Security Adviser":"you named them National Security Adviser",0);chron(p,"National Security Adviser")}
const pnsNow=()=>G.ex&&G.ex.nsa&&G.ex.nsa.id!=null?who(G.ex.nsa.id):null;
STY.pns={gap:99,title:()=>"National Security Adviser",
 scan(){if(!PDF||!EXD()||EXL()!=="F"||(G.ex&&G.ex.nsa))return[];return[{key:"pns",sc:G.home,w:9,cool:99,go:()=>STY.pns.mk()}]},
 mk(){pnsMake();const C=pnsCands(),cast={};C.forEach((p,i)=>cast["abc"[i]]={k:"p",id:p.id});
  const t=sxMake("pns",G.home,cast,{c:C.map(p=>p.id),res:0},`The National Security Adviser runs no department and needs no vote of the Senate; the National Security Council’s statute names the Secretaries of State, Defense and Energy, and the adviser sits in when you ask. Whoever you name is one of the two voices you hear when a crisis comes.`,{her:"The President has yet to name a National Security Adviser.",dis:"Critics ask who is advising the President on security."});
  sxLog(t,"The President’s first appointment that needs no Senate vote.");return t},
 urgent:()=>false,
 step(s){if(!EXD()||EXL()!=="F"){sxEnd(s,"You left the office.");return}if(G.ex&&G.ex.nsa)sxEnd(s,"The post is filled.")},
 ask(s){if(!EXD()||EXL()!=="F"||(G.ex&&G.ex.nsa))return null;const C=s.d.c.map(who).filter(Boolean);
  return{t:"Who will advise you on security?",body:s.why,why:"There is no confirmation: the choice takes effect at once and shapes the advice you get in a crisis. A hawk will argue for force, a dove for restraint, and a pragmatist weighs each case. If you leave the post empty the White House staff will put someone forward when the first crisis comes.",dl:3,
   opts:C.map((p,i)=>({id:"n"+i,l:`Appoint ${p.nm}`,pick:{mid:p.id,role:pnJob(p).replace(/^./,c=>c.toUpperCase()),wantL:"Approach",want:pnAdv(p)}})).concat([{id:"ign",l:"Leave it for now"}])}},
 act(s,oid){if(oid==="ign")return"You left the post open for now.";const i=/^n(\d)$/.exec(oid);if(!i||!EXD()||(G.ex&&G.ex.nsa))return false;const p=who(s.d.c[+i[1]]);if(!p)return false;pnsSet(p,0);s.d.res=1;return`${p.nm} is your National Security Adviser. The appointment needs no vote of the Senate.`},
 auto:()=>"The post stayed empty for now."};
SXC.pns=["#7a8fb5","people","The White House"];

// ---- A crisis abroad -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// The foreign crisis (foreign.js `STY.frc`) already has the responses and the War Powers machinery (docs/research/war-powers.md). For a President it now has a shape of its own: advisers who disagree (the most hawkish and the most dovish of the Vice President and
// cabinet heads, by their own defense beliefs, and the Attorney General on the law), intelligence of uncertain quality that you can pay a quarter to re-check, a choice to consult Congress first, and a reveal three quarters later that says whether the briefing was right.
// Sources opened 2026-12-28 (https://www.law.cornell.edu/uscode/text/50/1542, /1543, /1544): sec. 1542, the President "in every possible instance shall consult with Congress before introducing United States Armed Forces into hostilities" and regularly afterwards;
// sec. 1543(a)(1), a written report to the Speaker and the President pro tempore within 48 hours; sec. 1544(b), forces to be terminated within sixty calendar days unless Congress has declared war, specifically authorized the use, or extended the period.
// Simplifications: countries are not named; the game has no State or Defense department, so the advisers are the National Security Adviser, the Vice President, the Attorney General and the leaders of Congress; consulting is one decision, not an ongoing duty; the 30-day withdrawal extension is folded into the quarter.
const PCV={border:["The ally will not wait for us, and the rival will learn that we blink. Move ships and aircraft now.","We have seen this kind of exchange before. An envoy and a quiet word to both sides will do more than a fleet."],
 cyber:["An attack on our grid cannot go unanswered. Respond in kind and say so in public.","Strike back and we may start a war we do not understand. Find them, fix the grid and press for sanctions."],
 oil:["Escort the tankers and reopen the route. Prices will not fall by themselves.","Warships near a closed route risk a bigger war. Get the producers and both sides talking, and let them reopen it."],
 test:["Move bombers and ships within reach tonight. A country that tests a weapon is watching what we do next.","No strike can undo a test. Tighten the sanctions with our allies and keep a line open."],
 chem:["If gas can be used without an answer, it will be used again. Hit the bases it came from.","Bombs will not end that war and may put us in it. Prove who did it, then press them with every ally we have."],
 embassy:["Those are our people. Send the Marines before nightfall.","A rescue under fire could get them killed. Lean on the host government and talk them out."],
 ally:["An ally that asks and is refused will remember it for a generation. Send the ships.","A show of force on their border can be read as a threat. Send a delegation first."]};
// A pragmatist argues neither for force nor against it: the line follows how sure the agencies are, which is what the appointment card promised.
const PCM={border:"Keep ships ready but out of sight, and tell the rival privately where our line is.",cyber:"Fix the grid first. Answer once we can prove who did it, not before.",oil:"Start with the diplomats, and decide on escorts when we know how long the route will stay closed.",
 test:"Sanctions are the measured step. Keep the bombers on alert and the talks open.",chem:"Get samples to a laboratory our allies trust. If the proof holds, every choice is open to you.",embassy:"Give the host government a deadline, and have the rescue force in place when it runs out.",ally:"Send advisers and supplies now, and keep the ships for the day the border moves."},
 PCMC={high:"The agencies are as sure as they ever get. ",moderate:"The agencies think this is right, and they are not certain. ",low:"I would not bet lives on this intelligence yet. "};
function pcRole(p){if(G.ex&&G.ex.nsa&&G.ex.nsa.id===p.id)return"National Security Adviser";const v=typeof vpOf==="function"?vpOf():null;if(v&&v.id===p.id)return"Vice President";const a=ags("F").find(x=>headOf(x)&&headOf(x).id===p.id);if(a)return AGT.F[a.id];for(const ch of["USH","USS"])if((G.ld[ch]||{}).lead===p.id)return LEADN[ch]||"Congressional leader";return"Adviser"}
function pcAdvisers(){const L=[],v=typeof vpOf==="function"?vpOf():null;if(v&&!v.P)L.push({p:v,role:"Vice President"});
 let nsa=pnsNow();if(!nsa&&G.ex&&EXL()==="F"){pnsMake();const C=pnsCands();if(C[0]){pnsSet(C[0],1);nsa=C[0]}}
 for(const a of ags("F")){const h=headOf(a);if(h&&!h.P)L.push({p:h,role:AGT.F[a.id],ag:a.id})}
 // Who belongs in the room: the Vice President sits on the National Security Council by law and the President may invite others (50 U.S.C. 3021(c), opened 2026-12-30). The game has no State or
 // Defense department, so the second voice is the Vice President, the Attorney General or a leader of Congress, never the Secretary of Labor. Any secretary only when nobody else is there.
 for(const ch of["USH","USS"]){const m=who((G.ld[ch]||{}).lead);if(m&&!m.P&&!L.some(x=>x.p.id===m.id))L.push({p:m,role:LEADN[ch]||"Congressional leader"})}
 const room=L.filter(x=>!x.ag||x.ag==="jus"),dv=x=>posOf(x.p)[POLX.defense]||0,S=(room.length>1?room:L).slice().sort((a,b)=>dv(b)-dv(a)||a.p.id-b.p.id);
 if(nsa&&!nsa.P){ // the National Security Adviser is always one of the two voices, the other is the member of the circle furthest the other way
  const me={p:nsa,role:"National Security Adviser"},lean=PNL(nsa),hawkish=lean==="hawk"||lean==="pragmatist"&&hn(careerSalt()+nsa.id,G.n.q)<.5;
  if(S.length<1)return null;const opp=hawkish?S[S.length-1]:S[0];if(opp.p.id===nsa.id)return null;
  return hawkish?{hawk:me,dove:opp,law:L.find(x=>x.ag==="jus"&&x!==opp)||null}:{hawk:opp,dove:me,law:L.find(x=>x.ag==="jus"&&x!==opp)||null}}
 if(L.length<2)return null;const hawk=S[0],dove=S[S.length-1];if(hawk===dove)return null;
 return{hawk,dove,law:L.find(x=>x.ag==="jus"&&x!==hawk&&x!==dove)||null}}
// What is really going on (0 the reports are accurate, 1 unclear, 2 overstated) and how confident the agencies sound, both from hashes of the career's own numbers.
function pcTruth(s){const f=frInit(),u=hn(f.sd+s.id*3+careerSalt(),G.n.q+17),pg=cl(.32+.14*(s.d.sev-1),.15,.6),truth=u<pg?0:u<pg+.3?2:1,v=hn(f.sd+s.id*5+careerSalt(),G.n.q+29);
 const conf=truth===0?(v<.6?"high":v<.95?"moderate":"low"):truth===2?(v<.25?"high":v<.65?"moderate":"low"):(v<.2?"high":v<.8?"moderate":"low");return{truth,conf}}
// The War Powers paragraph is law, not opinion, so it is always on the card: in the Attorney General's voice when the AG is not one of the two arguing, otherwise as the plain statement of the law.
const PCWP=(l,ty)=>{const t=ty==="cyber"?"A strike through computer networks sends no troops in, so the sixty-day limit on fighting without Congress does not start. The Armed Services committees must have a written notice within 48 hours.":"Sending forces in starts the clock under the War Powers Resolution: a written report to Congress within 48 hours, and sixty days to win its authorization before they must come home. The law also asks you to consult Congress before sending forces in.",p=l!=null?who(l):null;return p?`Attorney General ${p.nm}: “${t}”`:`The law: ${t}`};
if(typeof STY!=="undefined"&&STY.frc){
 const fm0=STY.frc.mk;STY.frc.mk=function(){const s=fm0.apply(this,arguments);if(!s||!PLPRES())return s;/* the country closes ranks at first, for a quarter or two (presidential-approval.md) */pub("rally",Math.min(2.1,+(1.05*s.d.sev).toFixed(2)),"The country closed ranks behind the President in a crisis");const d=s.d,A=pcAdvisers(),t=pcTruth(s);d.truth=t.truth;d.conf=t.conf;
  if(A){d.adv={h:A.hawk.p.id,d:A.dove.p.id,l:A.law?A.law.p.id:null};s.cast.h={k:"p",id:A.hawk.p.id};s.cast.d={k:"p",id:A.dove.p.id};if(A.law)s.cast.l={k:"p",id:A.law.p.id}}return s};
 const fa0=STY.frc.ask;STY.frc.ask=function(s){const r=fa0.apply(this,arguments),d=s.d;if(!r||!PLPRES()||d.res||d.truth==null)return r;
  const say=(id,k)=>{const p=id!=null&&who(id);return p?`${pcRole(p)} ${p.nm}: “${G.ex.nsa&&G.ex.nsa.id===id&&PNL(p)==="pragmatist"?(d.know?"":PCMC[d.conf]||"")+PCM[d.ty]:PCV[d.ty][k]}”`:""},
   know=d.know===1?(d.truth===0?"A fresh assessment finds the reports accurate.":d.truth===2?"A fresh assessment finds the original reports were overstated: key sources were unreliable.":""):d.know===2?"A fresh assessment could not settle the question.":`The intelligence agencies report ${d.conf} confidence in this account, and say they have been wrong before.`;
  const adv=d.adv?[say(d.adv.h,0),say(d.adv.d,1),PCWP(d.adv.l,d.ty)].filter(Boolean):[PCWP(null,d.ty)].filter(Boolean);
  r.body=`${r.body} ${know}${adv.length?" "+adv.join(" "):""}`;
  const wait=r.opts.findIndex(o=>o.id==="wait"),add=[];
  if(!d.cons)add.push({id:"cons",l:"Consult the leaders of Congress first (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")});
  if(!d.know)add.push({id:"intel",l:"Ask for fresh intelligence (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")});
  r.opts.splice(wait<0?r.opts.length:wait,0,...add);return r};
 const fx0=STY.frc.act;STY.frc.act=function(s,oid){const d=s.d;
  if(PLPRES()&&!d.res&&d.truth!=null){const f=frInit();
   if(oid==="cons"){if(!sxSlot())return false;d.cons=1;const hs=who((G.ld.USH||{}).lead),ss=who((G.ld.USS||{}).lead),L=[hs,ss].filter(x=>x&&!x.P);for(const p of L)remember(p,"help",1.4,"you consulted them before deciding on a foreign crisis",s.id);
    return L.length?`${andList(L.map(x=>x.nm))} heard you out before you decided. Consulting first does not bind anyone, ${d.ty==="cyber"?"and both will remember that you asked":"but a later dispute over the deployment will cost you less"}.`:"You consulted the leaders of Congress before deciding."}
   if(oid==="intel"){if(!sxSlot())return false;f.tn=cl(f.tn+2*d.sev,5,95);const u=hn(f.sd+s.id*7+careerSalt(),G.n.q+41);d.know=d.truth!==1&&u<.75?1:2;
    return d.know===1?(d.truth===0?"The reassessment is firm: the reports are accurate.":"The reassessment finds the original reports were overstated. Key sources were unreliable."):"The reassessment cannot settle it. The picture is still unclear, and the crisis moved while you waited."}}
  const r=fx0.apply(this,arguments);if(PLPRES()&&d.truth!=null&&d.res&&d.rq==null)d.rq=G.n.q;return r};
 const fs0=STY.frc.step;STY.frc.step=function(s){const d=s.d;if(s.open&&PLPRES()&&d.truth!=null&&d.res&&d.rq!=null&&!d.rev&&(G.n.q-d.rq>=3||G.n.q>d.rq&&pdTermLeft()<1/* the answer comes before the term ends */)){d.rev=1;pcReveal(s)}return fs0.apply(this,arguments)};
 // Pacing: a President meets a crisis abroad through the presidency's own spawner, at any time but the election quarter itself; a governor, a legislator and an AI President keep the old tension gate.
 const sc0=STY.frc.scan;STY.frc.scan=function(){if(G.off===2&&G.sx){if(!PDF)return[];const f=frInit();
   if(pdTermLeft()<1||G.n.q-f.last<FRGAP||sxOpen().some(x=>x.k==="frc"&&!x.d.res)||hn(f.sd+13,G.n.q*7+5)>=frOdds(f))return[];
   return[{key:"fr"+G.n.q,sc:G.home,w:4,cool:1,go:()=>STY.frc.mk()}]}return sc0.apply(this,arguments)}}
// How often: the International Crisis Behavior data (docs/research/crises-abroad.md) put the United States in 31 crises from 1989 to 2021, just under four in each four-year term, and between two and six in every term since 1981. The chance each quarter rises and falls with world tension.
const FRGAP=2,frOdds=f=>cl(.47+.012*(f.tn-38),.3,.7);
// Quarters left until the quarter of the next presidential election (U.S. Const. art. II, sec. 1: four-year terms; the game's presidential elections fall in 2028, 2032 ... in November, the fourth quarter). NEXTY() is the next general election of any kind, and
// after November it jumps to the next one, which is why a crisis could open in the very last quarter of a term.
function pdTermLeft(){let y=2027+Math.floor(G.n.q/4);while((y-2028)%4)y++;return(y-2027)*4+3-G.n.q}
function pcReveal(s){const d=s.d,f=frInit(),sv=d.sev,A=d.adv||{},H=A.h!=null?who(A.h):null,D=A.d!=null?who(A.d):null,res=d.res,hard=res==="deploy"||res==="strike",cy=res==="strike",soft=res==="talks"||res==="sanction";let t,w=0,follow=null,right=null;
 if(d.truth===2){if(hard){t=cy?"The intelligence behind the strike proved overstated: the hackers were criminals, not a government, and you hit back at the wrong country.":"The intelligence behind the deployment proved overstated: the sources were unreliable and the threat was smaller than briefed.";w=-1.3*sv;f.al=cl(f.al-4,0,100);follow=[H,-.8,"the advice they gave you on the crisis proved wrong"];right=[D,-1,"you overruled them on the crisis and they were right"]}
  else{t=soft?res==="sanction"?"The reports behind the crisis were overstated. You stopped at sanctions and sent no troops, and that looks wise now.":"The reports behind the crisis were overstated. Your restraint looks wise now.":"The reports behind the crisis were overstated, and the crisis faded on its own.";w=soft?.5*sv:.2*sv;follow=soft?[D,1.2,"you followed their advice on the crisis and it held up"]:null}}
 else if(d.truth===0){if(hard){t=cy?"The reports were accurate. The attacks stopped after you struck back, and your allies took note.":"The reports were accurate. The deployment steadied your allies, and the other side backed off.";w=.7*sv;f.tn=cl(f.tn-3,5,95);follow=[H,1.2,"you followed their advice on the crisis and it held up"]}
  else if(res==="sanction"){t="The reports were accurate. Sanctions did not stop it, and your allies want more than sanctions.";w=-.3*sv;f.tn=cl(f.tn+2,5,95)}
  else if(res==="talks"){t="The reports were accurate. Diplomacy bought time but not an answer, and critics say the weeks were wasted.";w=-.5*sv;f.tn=cl(f.tn+3,5,95)}
  else{t="The reports were accurate and the crisis you waited on has escalated. Allies ask why Washington did nothing.";w=-1.2*sv;f.tn=cl(f.tn+7*sv/2,5,95);f.al=cl(f.al-5,0,100);right=[H,-1,"you did not act on their warning about the crisis and they were right"]}}
 else{t=cy?"Nobody has proved who was behind the attack. Supporters say striking back was prudent and critics say it was rushed.":hard?"The picture stayed unclear after the deployment. Supporters say it was prudent and critics say it was rushed.":"The picture stayed unclear. Supporters call your response prudent and critics call it timid.";w=hard?-.3*sv:0}
 if(follow&&follow[0])remember(follow[0],follow[1]>0?"help":"note",follow[1],follow[2],s.id);if(right&&right[0])remember(right[0],"slight",right[1],right[2],s.id);
 if(w<0)w*=.35;/* losses are cut to fit how often real Presidents win again (docs/research/presidential-approval.md) */if(w)pub("foreign",+w.toFixed(2),t.split(".")[0]);sxLog(s,t);news("The crisis abroad: what the briefing got right and wrong",t);alog("foreign",`Looking back on the crisis: ${t}`,{w:2})}

// ---- Lobbying for a vote ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// An executive cannot sponsor or amend, but Presidents and governors do telephone members before a vote. The existing conversation (`talk`) is reused: it costs a schedule slot unless the member already trusts you, records a memory, and moves their view through the vote model.
// Only members of the chamber that holds the bill, still in office, for bills at the executive's own level that have not yet reached the signing desk.
const lobbyBills=m=>{const lv=G.off===2?"F":"S";return(G.bills||[]).filter(b=>b&&!b.req&&!(b.sp&&b.sp.id===m.id)&&b.lvl===lv&&(b.st==="committee"||b.st==="calendar")&&b.ch&&b.ch===(typeof chOf==="function"?chOf(m):null))};
function lobbyOk(m,b){return!!(m&&b&&!m.P&&!m.out&&(G.off===1||G.off===2)&&lobbyBills(m).some(x=>x.id===b.id))}

// Where a member stands on a bill now, and whether the call can change the count (same vote model the conversation uses; reading it changes nothing).
function lobbyInfo(m,b){const v=V(m,bv(b,(b.ver&&b.ver[b.ch])||b.p)),w=whipN(b,b.ch),lean=leanOf(v),inPlay=v>-.6&&v<LEAN,ln=lineOf(b,b.ch,w.need),short=Math.max(0,ln.n-w.yf),tight=!!ln.fil&&!short&&w.yf<=63; // a projected 60 to 63 can still fall short: members who miss the vote count against ending a filibuster (legislature.js senateGate)
 const why=v>=LEAN?"already with you, so the call changes little":v<=-.6?"unlikely to move":tight?"the count is right at the 60-vote line and absences could sink it, so their vote is in play":short<=0?ln.rec&&w.yf<60?"it can pass without them through reconciliation, which only one bill a year can use":"the bill has its votes without them":inPlay?`${short} more Yea${short>1?"s":""} needed${ln.fil?" to end a filibuster":""}, and their vote is in play`:"in play";
 return{v,lean,inPlay,short,w,ln,why,gain:inPlay&&(short>0||tight)?1-Math.abs(v-.1):0}}

// ---- Paying the price in the call --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// A call that only reveals what a member wants, and gives no way to meet it, is a wasted slot. The executive can answer with what the game already tracks: promise to sign a bill of theirs (a `sign` deal that is kept or broken), have the sponsor
// accept a change that answers the objection (only a sponsor of the President's party, or one who trusts you, will take it), call in a favor (existing), visit the district, or ask the member's own ally to speak first. Members of the President's party weigh
// the call more (LW), an opponent less. Scale: presidential lobbying works at the margins. George C. Edwards III, "At the Margins: Presidential Leadership of Congress" (Yale University Press, 1989), argues that presidents work in an environment that sharply limits
// their ability to direct Congress (read 2026-12-28 on https://en.wikipedia.org/wiki/George_C._Edwards_III and the publisher listing https://bookstore.uu.edu/ebook/9780300157307; I could not open the book or its text, so no figure is taken from it).
// Simplification: only the order of magnitude is borrowed ("modest"). The effort is a term of its own in the vote model (`b.lby`, by member, read by V()), so a call, a visit or an ally's word moves that member's vote on that bill and nobody else's. It is
// scaled by party and by how well the member knows you, and capped, so repeating it cannot turn a firm opponent. Measured rates: docs/research/presidential-desk-1228.md, Round 6.
const LBW={call:[.04,.02],visit:[.14,.08],ally:[.1,.05]},lbCap=m=>LW(m)>1?.24:.14,lbOf=(m,b)=>(b.lby&&b.lby[m.id])||0;
function lbMove(m,b,k){const own=LW(m)>1,a=LBW[k][own?0:1]*cl(1+(m.rel||0)/150,.6,1.3),was=lbOf(m,b),now=+Math.min(lbCap(m),was+a).toFixed(3);if(now>was){b.lby=b.lby||{};b.lby[m.id]=now}return now-was}
// ---- What a promised signature costs. It takes no schedule slot, so its price comes later: members of your own party who lean Nay on that bill hear of the promise at once, and hold it against you again when you keep it (a dated memory that changes their standing with you,
// which weighs on the bills you ask Congress for and on every later call); and each promise still open makes the next member ask more. Breaking one keeps its own, larger, penalty (closeDeal). A signature can be promised once.
const pmOpen=tb=>(G.dl||[]).filter(d=>d.st==="open"&&d.k==="sign"&&d.by==="me"&&!(tb&&d.bill===tb.id)),pmDone=tb=>!!tb&&(G.dl||[]).some(d=>d.st==="open"&&d.k==="sign"&&d.by==="me"&&d.bill===tb.id);
function pmBar(m,tb){return Math.min(.1,(LW(m)>1?-.45:-.2)+.15*pmOpen(tb).length)}
function pmAgainst(tb){const p=chief(EXL()).p,chs=EXL()==="F"?["USH","USS"]:["SH","SS"],bb=bv(tb,tb.fin||(tb.ver&&tb.ver[tb.ch])||tb.p),L=[];for(const c of chs)for(const m of members(c))if(!m.P&&m.p===p&&m.id!==tb.sp.id){const v=V(m,bb);if(v<=-LEAN)L.push({m,v})}return L.sort((a,c)=>a.v-c.v||a.m.id-c.m.id)}
function pmNote(tb){const n=pmAgainst(tb).length,o=pmOpen(tb).length;return`Free today. ${n?`${n} in your own party lean${n===1?"s":""} Nay on it, and the ${n===1?"member":"loudest"} will hold it against you now and again when you sign.`:"Nobody in your party opposes it."} ${o?`You have ${o} promise${o===1?"":"s"} like this open, so this member asks more.`:"The next member you ask will want more."}`}
// how many of them say so out loud: about one in twenty of those opposed, at least three and at most twelve
const pmLoud=L=>L.slice(0,cl(Math.ceil(L.length/20),3,12));
function pmHeard(tb){if(G.off!==1&&G.off!==2)return;const L=pmLoud(pmAgainst(tb));for(const x of L)remember(x.m,"slight",-3,`you promised your signature on “${tb.t}”, which they oppose, to win a vote`,tb.id);if(L.length)digest(`Word of your promise to sign “${tb.t}” reached your own party: ${L.slice(0,3).map(x=>x.m.nm).join(", ")}${L.length>3?` and ${L.length-3} more`:""} oppose${L.length===1?"s":""} that bill and will remember it.`)}
function pmKept(d){if(G.off!==1&&G.off!==2)return;const tb=(G.bills||[]).find(b=>b.id===d.bill)||(G.done||[]).find(b=>b.id===d.bill);if(!tb)return;const L=pmLoud(pmAgainst(tb));for(const x of L)remember(x.m,"slight",-6,`you signed “${tb.t}” over their objection because you had promised it for a vote`,tb.id);if(L.length)digest(`Keeping your promise on “${tb.t}” cost you with ${L.slice(0,3).map(x=>x.m.nm).join(", ")}${L.length>3?` and ${L.length-3} more`:""} in your own party.`)}
const LW=m=>{const c=typeof chief==="function"?chief(EXL()):null;return c&&c.p===m.p?1.5:.6};
function lobbyOpts(cv,m,b){const P=b.ver[b.ch]||b.p,bb=bv(b,P),v=V(m,bb),o=objOf(m,b,P),O=[],sp=b.sp&&b.sp.id?who(b.sp.id):null;
 const consent=!sp||sp.P||sp.p===chief(EXL()).p||(sp.rel||0)>=20;
 const fx=consent?fixesFor(m,b,P,o.key).filter(f=>f.ok).map(f=>({f,n:fixAfter(b,f.a.fn(P),m).yf})).sort((x,y)=>y.n-x.n||x.f.cost-y.f.cost).map(x=>x.f):[];if(fx[0])O.push({id:"lb:fix:"+fx[0].a.id,n:fixCount(b,fx[0].a.fn(P),m),l:`Have your staff press ${sp&&!sp.P?sp.nm:"the sponsor"} to accept: ${fx[0].a.kind==="strike"?fx[0].a.d.replace(/[.]$/,""):fx[0].a.l}`});
 const tb=typeof tradeFor==="function"?tradeFor(m):null;const ty=typeof chType==="function"?chType(m):"";/* temperament still decides who trades: a member who does not trade votes is not offered one, and one driven by a cause trades only for it */if(tb&&tb.id!==b.id&&!pmDone(tb)&&ty!=="keeper"&&(ty!=="crusader"||chOnCause(m,tb)))O.push({id:"trade",l:`Promise to sign their “${tb.t.slice(0,40)}” if it reaches your desk`,n:pmNote(tb)});
 if(G.cap>=1&&lbOf(m,b)<lbCap(m)-.01){O.push({id:"lb:visit",l:`Visit ${m.nm.split(" ")[0]}’s district (uses another slot)`,n:LW(m)>1?"Moves them toward Yea on this bill, more if they trust you.":"Moves them a little toward Yea on this bill; they are not in your party."});const al=m.fd!=null?who(m.fd):allyOf(m,false);if(al&&!al.P&&!al.out&&al.id!==m.id)O.push({id:"lb:ally:"+al.id,l:`Ask ${al.nm}, someone they trust, to speak to them first (uses another slot)`,n:"Works only if that person backs the bill. Moves them less than a visit."})}
 return O}
if(typeof talk==="function"){const t0=talk;talk=function(mid,bid){const had=G.cv;t0.apply(this,arguments);try{const cv=G.cv,m=who(mid),b=(G.bills||[]).find(x=>x.id==bid);if(!cv||cv===had||!m||!b||!(G.off===1||G.off===2)||cv.mid!==mid||cv.lob)return;cv.lob=1;
  const lw=LW(m);remember(m,"help",.5*lw,"you called them yourself about “"+b.t+"”",b.id);lbMove(m,b,"call");
  cv.opts=cv.opts.filter(o=>!/^(fix:|counter$|trade$|tradepress$)/.test(o.id));/* an executive does not amend the bill: the sponsor does, when your staff ask (lb:fix), and a signature is offered with its price */
  if(cv.v>.45||!cv.opts.length)return;const add=lobbyOpts(cv,m,b),at=cv.opts.findIndex(o=>o.id==="leave");cv.opts.splice(at<0?cv.opts.length:at,0,...add.filter(a=>!cv.opts.some(o=>o.id===a.id)));render()}catch(e){}}}
const lobbyBar=m=>LW(m)>1?LEAN:.2;
function lobbyCommit(cv,m,b,why,v0){const P=b.ver[b.ch]||b.p,v=V(m,bv(b,P)),bar=lobbyBar(m);if(v0!=null){const a=leanOf(v0),z=leanOf(v),first=m.nm.split(" ")[0];cv.lines.push(a!==z?`(${first} moves from ${a} to ${z}.)`:v>v0+.005?(z==="leaning Yea"?`(${first} was leaning Yea and is now firmer.)`:`(${first} moves toward Yea, but is still ${z}.)`):`(${first} does not move: ${z}.)`)}
 if(v>bar){b.cmt=b.cmt||{};b.cmt[m.id]=1;mkDeal({k:"vote",by:"them",mid:m.id,bill:b.id,t:b.t,why});cv.lines.push(`${m.nm}: “${chVoice(m,"word",b.id)}”`);cv.opts=[];cv.won=1;return true}
 cv.lines.push(`${m.nm}: “${why} I appreciate it. It is not enough. ${objOf(m,b,P).txt}”`);return false}
if(typeof cvAct==="function"){const c0=cvAct;cvAct=function(oid,arg){const cv=G.cv;if(!cv||typeof oid!=="string"||oid.slice(0,3)!=="lb:")return c0.apply(this,arguments);
 const b=G.bills.find(x=>x.id==cv.bid),m=who(cv.mid);if(!b||!m||!(G.off===1||G.off===2)){G.cv=null;return render()}if(!cv.opts.some(o=>o.id===oid))return render();
 const P=()=>b.ver[b.ch]||b.p,v0=V(m,bv(b,P())),lw=LW(m),first=m.nm.split(" ")[0],say=t=>cv.lines.push(t),sp=b.sp&&b.sp.id?who(b.sp.id):null;
 if(oid.startsWith("lb:fix:")){const aid=oid.slice(7),a=amendOpts(b,P()).find(x=>x.id==aid);if(!a){say("(That change no longer applies.)");return render()}
  say(`You: “My staff will ask the sponsor for this: ${a.d}”`);amend(b,aid,`Pressed for by the President’s staff, for ${m.nm}:`,m.id);if(sp&&!sp.P)remember(sp,"note",0,"the White House asked them to change their bill: "+a.l,b.id);
  if(!lobbyCommit(cv,m,b,"The change helps.",v0))cv.opts=cv.opts.filter(o=>o.id!==oid);else remember(m,"help",2*lw,`the White House worked a change into “${b.t}” for them`,b.id)}
 else if(oid==="lb:visit"){if(!sxSlot())return render();say(`You: “I will come to your district and hear it from the people there.”`);remember(m,"help",2.5*lw,"you visited their district",b.id);lbMove(m,b,"visit");cv.opts=cv.opts.filter(o=>o.id!==oid);lobbyCommit(cv,m,b,"A visit to my district means something.",v0)}
 else if(oid.startsWith("lb:ally:")){const al=who(+oid.slice(8)),v=al?V(al,bv(b,P())):-1;if(!sxSlot())return render();cv.opts=cv.opts.filter(o=>!o.id.startsWith("lb:ally:"));
  if(!al||v<LEAN){say(`${al?al.nm:"Their friend"} will not argue for it: “I cannot tell them to vote for a bill I do not support myself.”`);remember(al,"slight",-.3,"you asked them to argue for a bill they do not support",b.id)}
  else{say(`${al.nm} agrees to talk to ${first} before the vote.`);remember(al,"help",.5,"you asked them to speak for a bill they support",b.id);remember(m,"help",2*lw,`${al.nm} spoke for “${b.t}” at the President's request`,b.id);lbMove(m,b,"ally");lobbyCommit(cv,m,b,`${al.nm} spoke to me.`,v0)}}
 render()}}

// The choices of an executive's call: what pays the price they named, in one labelled group with gold on the best one only; everything else stays plain. Other meetings are untouched.
function lobbyChoH(cv){const pay=["lb:fix:","callfav","lb:visit","lb:ally:","trade"],isP=o=>pay.some(k=>o.id===k||o.id.startsWith(k.endsWith(":")?k:k+"\u0000")),P=cv.opts.filter(isP).sort((a,b)=>pay.findIndex(k=>a.id.startsWith(k))-pay.findIndex(k=>b.id.startsWith(k))),R=cv.opts.filter(o=>!isP(o));
 const btn=(o,g)=>`<button class="${g?"":"s"}" onclick="cvAct('${esc(o.id)}')">${esc(o.l)}${o.n?`<small class="cv-n">${esc(o.n)}</small>`:""}</button>`;
 return(P.length?`<p class="m lob-h">Ways to give them what they asked for</p><div class="cho lob-pay">${P.map((o,i)=>btn(o,i===0)).join("")}</div>`:"")+(R.length?`${P.length?'<p class="m lob-h">Or</p>':""}<div class="cho">${R.map(o=>btn(o,false)).join("")}</div>`:"")}
