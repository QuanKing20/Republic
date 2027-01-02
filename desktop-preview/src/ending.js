"use strict";
// ================= How a career ends =================
// The player can retire on any day, serve out a last term first, or go on until age decides. Then one page closes the career and looks back on it.
// Rules, sources and simplifications: docs/research/career-ending.md. Styles: ending.css.
// State, all optional, so older careers open unchanged: G.epx {op offices held [quarter, office], b0 the state on day one, hp health, rt the announced last term} and G.epi, set once, when the career is over.
// Time only stops here through nq(), the player's own button: tick() never ends a career, so simulations of idle worlds are not touched. No random numbers (hn() only), nobody is created.

// Chance of dying within the year at ages 70 to 99, per 100,000, whole population, United States 2022 (National Vital Statistics Reports 74-2, table 1, read 2027-01-02).
const EPQX=[2018,2171,2352,2562,2812,3047,3434,3738,4150,4525,5083,5625,6247,6953,7687,8605,9455,10620,11898,13295,14810,16446,18198,20063,22032,24094,26236,28441,30691,32965];
const EPFROM=75,EPNOTICE=10,EPTIRED=4,EPREST=6,EPHOME=8; // first age at which health can matter; quarters of warning at the least; the second warning; what resting buys; the last two years of life are spent at home
const epx=()=>G.epx&&typeof G.epx=="object"&&!Array.isArray(G.epx)?G.epx:(G.epx={}),epPeek=()=>G&&G.epx&&typeof G.epx=="object"&&!Array.isArray(G.epx)?G.epx:{},epOver=()=>!!(G&&G.epi&&typeof G.epi=="object");
const epHn=k=>hn(k+careerSalt()*1.37,97); // one fixed number per career and question
const epYr=q=>2027+Math.floor(q/4),epQx=a=>(EPQX[Math.min(29,Math.max(0,Math.floor(a)-70))])/1e5;
// Years left to somebody of age a whose place in the table is u (0 to 1): the age at which the share still alive falls under u. Pure.
function epYears(a,u){let s=1,n=0;while(n<50){const q=epQx(a+n),t=s*(1-q);if(t<=u)return n+(s-u)/(s-t);s=t;n++}return n}
const EPOFF={0:()=>loMember(G.home),3:()=>"State Senator",4:()=>"U.S. Representative",5:()=>"U.S. Senator",1:()=>"Governor",2:()=>"President"},epOff=o=>EPOFF[o]?EPOFF[o]():"";
const EPTOP=[2,1,5,4,3,0]; // the highest office first
const epTermEnd=()=>G.off<0?null:(seatYr()-2027)*4+3; // the quarter of the election that fills the player's seat
// Each race of the player's, as it was decided: {y year, k office, w won, n who stood against them, a/b the two shares in percent, pr lost in the primary}. Called by applyContest (career.js).
function epiRace(C,w,won){const me=G.me,x=epx(),pr=C.out==="primary",V=C.res.V||{},T=(V.D||0)+(V.R||0)+(V.I||0),key=c=>c===C.ind?"I":c===C.nom.D?"D":"R",o=pr?C.nom[me.p]:won?[C.nom.D,C.nom.R,C.ind].filter(c=>c&&c!==w).sort((a,b)=>(V[key(b)]||0)-(V[key(a)]||0))[0]:w,r={y:C.yr,k:contestOffice(C),w:won?1:0};
 if(o&&!o.P)r.n=o.nm;if(pr)r.pr=1;else if(T>0&&o&&!C.res.ev){const mine=C.ind&&C.ind.P?"I":C.nom.D&&C.nom.D.P?"D":"R";r.a=Math.round(1000*V[mine]/T)/10;r.b=Math.round(1000*V[key(o)]/T)/10}
 x.rc=(Array.isArray(x.rc)?x.rc:[]).concat(r).slice(-40)}
// ---- every quarter the player plays
// The first figures of the state, kept before the first quarter is played. A career from before this has none, and the closing page leaves them out.
function epiStart(){if(G.n.q!==0||epx().b0)return;const s=h0(),x=epx();x.b0=[s.u,s.pov,s.h].map(v=>+v.toFixed(2));x.op=[[0,G.off]]}
function epiAfter(){if(!G||!G.me||epOver())return false;const x=epx(),q=G.n.q;
 if(x.op){const l=x.op[x.op.length-1];if(l[1]!==G.off)x.op.push([q,G.off])}
 if(G.en&&!G.en.seen&&!G.en.none)return false; // election night comes first
 if(x.rt){const C=G.camp;if(C&&C.k!=="none"&&inRace(C)&&G.run!=="none")delete x.rt;
  else if(G.off>=0)x.rt.lq=q;else if(q>x.rt.lq+1)return epDo("term")}
 return epHealth(x,q)}
function epHealth(x,q){const age=ageOf(G.me);if(age<EPFROM&&!x.hp)return false;
 const H=x.hp||(x.hp={e:q+Math.round(Math.max(EPNOTICE,epYears(age,epHn(9091))*4-EPHOME)),s:0});
 if(H.s<1&&q>=H.e-EPNOTICE){H.s=1;post("lt",{key:"epA",sub:"ephealth",tag:"Your health",pri:17,dl:3,t:"Your doctor asks you to slow down",
  body:`You are ${age}. The checkup took longer than it used to, and the doctor put the chart down before talking. Your heart is working harder than it should. Nothing has to be decided today, but the long days will not be yours forever.`,
  why:"Rest buys time. Nobody can buy all of it, and there will be another warning before your health decides for you.",
  opts:[{id:"eprest",l:"Keep one schedule slot free for rest every quarter"},{id:"epfull",l:"Keep the full schedule"}]})}
 else if(H.s<2&&q>=H.e-EPTIRED){H.s=2;const t=epTermEnd(),soon=t!=null&&t<=q+8&&!x.rt&&!epLocked();post("lt",{key:"epB",sub:"eplast",tag:"Your health",pri:18,dl:3,t:"You are running out of strength",
  body:`You are ${age}. ${G.off>=0?"You lost the thread of a sentence in a meeting last week, and somebody kindly finished it for you.":"The stairs at home have become something you plan for."} The doctor no longer says “if.” ${soon?`Your term ends after the ${epYr(t)} election, and you may still be able to finish it.`:"There is about a year left in you for this work."}`,
  why:G.off>=0?"Leaving on a day you choose is different from being carried out. Staying on is your right, and some people die at their desks.":"Your public life ends within about a year, whatever you decide now.",
  opts:[...(soon?[{id:"epterm",l:"Say that this is your last term"}]:[]),{id:"epask",l:"Look at retiring now"},{id:"epstay",l:G.off>=0?"Stay, whatever it costs":"Carry on as long as you can"}]})}
 else if(q>=H.e)return epDo(H.stay&&G.off>=0&&epHn(9092+H.e)<.35?"died":"health");
 return false}
function epiAct(it,oid){const x=epx(),H=x.hp||(x.hp={e:G.n.q+EPNOTICE,s:1});
 if(oid=="eprest"){if(!H.r){H.r=1;H.e+=EPREST}return"You cleared one slot a quarter. The mornings start later now, and the pills are in a box with the days printed on it."}
 if(oid=="epfull"){return"You kept the full schedule. The doctor wrote that down."}
 if(oid=="epterm"){const why=epTerm();if(why)return why;const t=epTermEnd();if(t!=null)H.e=Math.max(H.e,t+2);return`You said it out loud: this is your last term. The doctor thinks you can make it to January ${epYr(t)+1}, if you let other people carry the boxes.`}
 if(oid=="epstay"){H.stay=1;return G.off>=0?"You told the doctor that the voters hired you, not your heart. The doctor did not laugh.":"You told the doctor you would see. The doctor said the same."}
 return"Noted."}
const EPOPS=new Set(["eprest","epfull","epterm","epask","epstay"]);
// The one slot the player rests. Read by slotMax() (office.js). Pure.
const epRest=()=>epPeek().hp&&epPeek().hp.r?1:0;
// ---- the decision
// A nominee cannot walk off the November ballot by announcing a last term (setRun() refuses the same thing). Pure.
const epLocked=()=>{const C=G.camp;return!!(C&&!C.dead&&C.ph=="gen"&&inRace(C))},EPLOCK="You are your party’s nominee this fall. You can announce a last term once the election is over.";
// Serve out the term and do not run again. Returns why not, or "".
// The player has announced a last term and it is not over yet: the year of the election that ends it, otherwise 0. Every page that talks about the next race asks this first. Pure.
function epLast(){return !G||!G.me||epOver()||!epPeek().rt?0:G.off>=0?seatYr():ltOutYr()||epYr(G.n.q)}
const epLastTxt=()=>G.off>=0?`You stay ${G.off==1||G.off==2?"":"a "}${epOff(G.off)} until January ${epLast()+1}, when the winner of the ${epLast()} election is sworn in. Your public life ends that day.`:"Your successor is sworn in this January, and your public life ends that day.";
// Campaign money left over when nobody will campaign again: "hold it for a later campaign" is no longer an answer. It comes back if the player changes their mind.
function epFunds(){for(const i of G.inbox||[])if(epLast()&&i.st==="open"&&/^open\d+$/.test(i.key||"")){i.st="expired";i.end=G.n.q;i.res="You are not running again."}
 for(const i of G.inbox||[])if(i.st==="open"&&i.sub==="left"&&i.opts){const has=i.opts.some(o=>o.id==="keep");if(epLast()&&has)i.opts=i.opts.filter(o=>o.id!=="keep");else if(!epLast()&&!has)i.opts.unshift({id:"keep",l:"Hold it for a later campaign"})}}
function epTerm(){if(G.off<0)return"You hold no office.";const x=epx(),was=G.run;if(epLocked())return EPLOCK;if(G.run!=="none"||G.camp){const why=setRun("none");if(why)return why}x.rt={q:G.n.q,lq:G.n.q,r:was};G.me.nr={yr:seatYr(),q:G.n.q};epFunds();
 news(`${G.me.nm} will not run again`,`${epOff(G.off)} ${G.me.nm} announced that this term will be the last. The seat is filled at the ${seatYr()} election.`,undefined,G.me);digest("You announced that this is your last term.");return""}
function epTermOff(){const x=epx(),r=x.rt&&x.rt.r;delete x.rt;epFunds();if(G.me.nr&&(filingOpen()||seatYr()>NEXTY())){delete G.me.nr;if(r==="seat"&&G.run==="none")G.run="seat"}msg="You took it back. Your career goes on."+(G.me.nr?` Filing for ${seatYr()} has closed, so this term still ends.`:"");EPV="";render()}
// The career is over. how: term (served out the last term), now (left on a day of their own choosing), health, died.
function epDo(how){if(epOver())return true;const x=epx(),me=G.me,off=G.off,q=G.n.q,nm=me.nm,was=epOff(off),ap=off>=0&&pwJob()?Math.round(appr()):null;
 if(G.camp&&typeof campStaffEnd=="function")campStaffEnd();G.camp=null;G.run="none";delete x.rt;
 if(off>=0){if(off==1)gzMark(me);G.off=-1;closeOfficeItems();G.bud=0;G.stf=0;syncSeat()}
 if(x.op&&x.op[x.op.length-1][1]!==-1)x.op.push([q,-1]);
 G.epi={q,how,off,age:ageOf(me),ap};
 const T=how=="died"?`${nm} dies in office`:how=="health"?`${nm} steps down for health reasons`:`${nm} leaves public life`;
 news(T,how=="died"?`${was} ${nm} died at ${G.epi.age}, after ${nn(Math.max(1,pubYrs()),"year")} in office.`:`${was?was+" ":""}${nm}, ${G.epi.age}, ends a public life that began in ${epYr(0)}.`,undefined,me);
 alog("people",T+".",{w:3,ids:[0]});G.mm=[];if(G.en)G.en.seen=1;for(const i of G.inbox)if(i.st==="open"){i.st="expired";i.end=q}EPV="";ADV=null;QREP=null;return true}
// ---- the page on which the player decides. Nothing here changes the game until the gold button.
let EPV="",EPC="",EPG=null; // EPG: the career the page was opened in, so it never shows over another one
function epOpen(c){EPV="ask";EPG=G;EPC=c||"";PRO=null;HLP=0;MNU=0;render();epFocus("ep-h")}
function epClose(){EPV="";EPC="";render()}
function epPick(c){EPC=c;render();epFocus("ep-"+c)}
const epFocus=id=>{if(hasDom())setTimeout(()=>{const e=$(id);if(e)e.focus({preventScroll:true})},0)};
function epGo(){if(EPC=="term"){const why=epTerm();if(why){msg=why;render();return}EPV="";msg=`This is your last term. It ends after the ${seatYr()} election.`;sv("A",1);render();return}
 if(EPC=="back"){epTermOff();return}
 if(EPC=="now"){epDo("now");sv("A",1);render();epFocus("ep-h")}}
const epShell=(cls,plate,body,bar)=>{epDrawn();const p=ppPal(G.me);return`<div class="op op-C"><main class="ep ${cls}" style="${paVars(p)}">
 <aside class="ep-poster ep-at-${epRoom()}" aria-label="${esc(G.me.nm)}"><div class="ep-rm" data-room="${epRoom()}">${prRoomH(epRoom())}</div><div class="ep-face">${portrait(epFace(),640,"priority")}</div><div class="ep-plate">${plate}</div></aside>
 <section class="ep-page" tabindex="-1" onscroll="epMore()">${body}</section><footer class="ep-bar">${bar.replace(/(?=<button type="button" class="ep-go")/,'<button type="button" class="ep-back ep-more" onclick="epDown()" hidden>More below ↓</button>')}</footer></main></div>`};
// The place on the poster, behind the framed portrait: where the highest office was held (or is, while the player decides); the rented headquarters or home for somebody who never got in.
const epRoom=()=>{const H=epHeld()[0],o=!epOver()&&G.off>=0?G.off:H?H.o:-1;return o==3?"legislative-chamber":o>=0?prRoom(epOff(o)):epRaces().lost?"campaign-hq":"citizen-office"};
const epHome={teacher:"wide-school",organizer:"wide-hall-chairs",owner:"wide-shop",nurse:"wide-clinic",cpa:"law-library",advocate:"wide-kitchen"}; // where EPAFT sends each of them
const epLastRoom=()=>G.epi.how=="died"?"wide-flag":G.epi.how=="health"?"wide-window":epHome[G.me.bg]||"wide-evening";
// The page ends above a whole line of text, never through one: the bar below grows by the rest. Measured after drawing; changes only the look.
function epFold(){if(hasDom()&&document.querySelector&&document.querySelector(".ep-book"))return epLay();epCut();epMore()}
// The closing page is the home edition of The Capitol Ledger, the paper the player has read all along: the front of it, then as few inside pages as the window allows. No part is cut; only one that is taller than the window by itself scrolls.
let EPN=0,EPNG=null;
// Shares n parts, kept in order, over the fewest pages and then the most even ones. h(i,j) is the height of parts i to j-1 printed on one page. Pure.
function epShare(n,h,room){let best=null;const M={},H=(i,j)=>M[i+","+j]??(M[i+","+j]=h(i,j));for(let m=0;m<1<<Math.max(0,n-1);m++){const A=[];let i=0;for(let j=1;j<=n;j++)if(j===n||m>>(j-1)&1){A.push([i,j]);i=j}if(best&&A.length>best.n)continue;
 const t=A.map(p=>H(p[0],p[1]));if(t.some((v,k)=>v>room&&A[k][1]-A[k][0]>1))continue;const c=t.reduce((a,v)=>a+v*v,0);if(!best||A.length<best.n||c<best.c)best={n:A.length,c,A}}return best?best.A:[]}
function epLay(){const P=document.querySelector(".ep-book"),T=P.querySelector(".ep-in"),F=P.querySelector(".ep-front"),W=P.querySelector(".ep-sheet"),K=T.querySelector(".ep-cols"),O=T.querySelector(".ep-folio"),px=(e,k)=>parseFloat(getComputedStyle(e)[k])||0,hi=e=>e.getBoundingClientRect().height;
 const all=[...P.querySelectorAll(".ep-b")].sort((a,b)=>a.dataset.i-b.dataset.i);const R=K.parentNode,home=b=>b.dataset.k==="now"?R.append(b):K.append(b);R.style.minHeight="";K.classList.remove("ep-roomy","ep-few");for(const b of all){b.hidden=false;home(b)}
 const free=P.clientHeight-[P,W].reduce((x,e)=>x+px(e,"paddingTop")+px(e,"paddingBottom"),0)+1;
 // the front: what belongs beside the story moves up to it while there is room, and the pictures take the height that is left
 F.hidden=false;T.hidden=true;let low;const big=+W.dataset.lh,set=v=>W.style.setProperty("--lh",v+"px");low=Math.min(big,Math.max(170,Math.min(300,free*.44)));set(low);F.classList.remove("ep-tight","ep-tighter");for(const c of["ep-tight","ep-tighter"])if(hi(F)>free)F.classList.add(c);if(hi(F)>free)set(low=Math.min(low,150));/* a small window: first a smaller headline, then the place picture goes */
 {const to=F.querySelector(".ep-text");for(const k of["races","laws","prom"]){const b=all.find(x=>x.dataset.k===k&&x.parentNode===K);if(!b)continue;to.append(b);if(hi(F)>free)K.append(b)}}
 {let a=low,z=big;for(let n=0;n<7;n++){const m=(a+z)/2;set(m);hi(F)>free?z=m:a=m}set(Math.floor(a))}
 const B=all.filter(b=>!F.contains(b)),tall=hi(F);B.forEach(home);
 const show=(i,j)=>{F.hidden=true;T.hidden=false;B.forEach((b,k)=>{b.hidden=k<i||k>=j});const c=B.slice(i,j).filter(b=>b.parentNode===K).length;K.hidden=!c;K.style.columnCount=Math.min(3,c||1);R.classList.toggle("ep-alone",!c);R.classList.remove("ep-half")};show(0,B.length);
 const room=free-hi(O)-px(T,"rowGap"),A=epShare(B.length,(i,j)=>{show(i,j);return hi(R)},room);
 const n=A.length+1;EPN=Math.max(0,Math.min(EPN,n-1));
 if(EPN){show(...A[EPN-1]);const c0=K.style.columnCount;if(+c0>1&&!B.at(-1).hidden){/* a few parts read better one above the other, beside the picture */K.style.columnCount=1;R.classList.add("ep-half");if(hi(R)>room){K.style.columnCount=c0;R.classList.remove("ep-half")}}const top=K.getBoundingClientRect().top,ink=()=>Math.max(0,...B.filter(b=>!b.hidden&&b.parentNode===K).map(b=>b.getBoundingClientRect().bottom-top)),want=Math.min(room-1,tall-hi(O)-px(T,"rowGap"));if(!K.hidden&&(ink()<want*.66||R.classList.contains("ep-half"))){K.classList.add("ep-few");K.classList.add("ep-roomy");if(hi(R)>room)K.classList.remove("ep-roomy")}R.style.minHeight=Math.max(Math.min(want,560),Math.min(want,K.hidden?want:ink()+40))+"px"}else{F.hidden=false;T.hidden=true}P.scrollTop=0;
 const q=s=>document.querySelector(s),last=EPN===n-1,c=q(".ep-count");c.textContent=n>1?`Page ${EPN+1} of ${n}`:"";q(".ep-prev").hidden=EPN===0;q(".ep-next").hidden=last;q(".ep-bar>.ep-new").hidden=!last}
function epTurn(d){EPN+=d;epLay();const P=document.querySelector(".ep-page");if(P)P.focus({preventScroll:true})}
// The cut is so clean that the page can look finished: as long as something follows, the bar says so.
function epMore(){if(!hasDom()||!document.querySelector)return;const P=document.querySelector(".ep-page"),b=document.querySelector(".ep-more");if(P&&b)b.hidden=P.scrollTop+P.clientHeight>=P.scrollHeight-24}
function epDown(){const P=document.querySelector(".ep-page");if(P){P.scrollTop+=P.clientHeight-40;P.focus({preventScroll:true})}}
function epCut(){if(!hasDom()||!document.querySelector)return;const P=document.querySelector(".ep-page"),B=document.querySelector(".ep-bar");if(!P||!B)return;B.style.paddingTop="";if(P.scrollTop||P.scrollHeight<=P.clientHeight+2)return;
 const end=P.getBoundingClientRect().bottom,rg=document.createRange(),R=[...P.querySelectorAll("h1,h2,p,b,span,small,time,em,q,th,td,summary,figure>:first-child,.ep-art")].flatMap(e=>{if(e.matches("figure>:first-child,.ep-art")){const b=e.getBoundingClientRect();return[{top:b.top-3,bottom:b.bottom+3,height:b.height}]}/* not even a sliver of a picture */rg.selectNodeContents(e);return[...rg.getClientRects()]}).filter(b=>b.height&&b.bottom>end-130&&b.top<end),over=y=>R.filter(b=>b.top+3<y&&b.bottom-3>y).length;const H=[...P.querySelectorAll("h2")].map(e=>e.getBoundingClientRect().bottom),lone=y=>H.some(b=>b-4<=y&&b>y-34)?.5:0;/* nor a heading left alone at the foot */
 let cut=0,least=over(end)+lone(end);
 for(let d=2;d<=120&&least;d+=2){const n=over(end-d)+lone(end-d);if(n<least){least=n;cut=d}}
 if(cut)B.style.paddingTop=parseFloat(getComputedStyle(B).paddingTop)+cut+"px"}
let EPF=0;const epDrawn=()=>{if(!hasDom()||typeof queueMicrotask!="function"||typeof addEventListener!="function")return;queueMicrotask(epFold);if(EPF)return;EPF=1;addEventListener("resize",epFold);if(document.fonts&&document.fonts.ready){document.fonts.ready.then(epFold);if(document.fonts.addEventListener)document.fonts.addEventListener("loadingdone",epFold)}};
const epFace=()=>epOver()&&Number.isFinite(G.epi.age)?Object.assign(Object.create(G.me),{agx:G.epi.age}):G.me;
// What the player would leave lying on the desk, by name.
function epLoose(){const L=(G.bills||[]).filter(b=>b.sp&&b.sp.id===0&&!["dead","law"].includes(b.st)),n=L.length,st=Math.max(0,G.stf||0);return(n?`You leave behind “${esc(L[0].t)}”${n>1?` and ${n==2?"one other bill":`${epNum(n-1)} other bills`}`:""}, still waiting for a vote.`:"")+(st?` ${capFirst(epNum(st))} ${st==1?"person":"people"} on your staff will have to look for other work.`:"")}
function epAskH(){const me=G.me,on=G.off>=0,was=epOff(G.off),yr=on?seatYr():0,race=G.camp&&!G.camp.dead&&inRace(G.camp),rt=epPeek().rt,after=G.off==2?"Your vice president takes over.":"",lock=on&&epLocked();
 if(!on&&EPC!="now")EPC="now";
 const card=(id,art,t,d)=>`<button type="button" id="ep-${id}" class="ep-opt${EPC==id?" on":""}" aria-pressed="${EPC==id}" onclick="epPick('${id}')"><span class="ep-art">${paArt(art)}</span><span class="ep-ot"><b>${t}</b><small>${d}</small></span></button>`;
 const body=`<h1 id="ep-h" tabindex="-1">${on&&rt?"This is your last term":"Leave public life?"}</h1><p class="ep-lede">${on&&rt?`It ends after the ${yr} election, and your career ends with it. `:""}You are ${ageOf(me)}${pubYrs()>0?`, with ${pubYrs()==1?"a year":`${epNum(pubYrs())} years`} in office${(me.acc||[]).length?` and ${me.acc.length==1?"one law":`${epNum(me.acc.length)} laws`}`:""} behind you`:""}.${on&&pwJob()?` ${Math.round(appr())}% of voters approve of your work.`:""} Once you leave, you cannot come back.</p>
 <div class="ep-opts">${on&&!rt&&!lock?card("term","office","Serve out your term",`You remain ${G.off==1||G.off==2?"":"a "}${esc(was)} until January ${yr+1} and do not run again. ${G.off==1||G.off==2?"Your desk, your staff and your powers stay":"Your desk, your staff and your vote stay"} yours until then.${race?" Your campaign ends today.":""}`):""}
 ${on&&rt?card("back","podium","Change your mind",`Take back the announcement. ${filingOpen()||yr>NEXTY()?"You can run again.":`Filing for ${yr} has closed, so you still leave office in January ${yr+1}, but your career goes on.`}`):""}
 ${card("now","porch",on?"Leave today":"Retire",on?`You resign as ${esc(was)}. ${after} ${epLoose()}`:`You go home for good.${race?" Your campaign ends today.":""} The next page looks back on the life you led.`)}</div>${lock?`<p class="ep-lede">${EPLOCK}</p>`:""}`;
 return epShell("ep-ask",`<b>${esc(me.nm)}</b><span>${esc(on?was:epHeld().length&&!ltWaits()?`Former ${epOff(epHeld()[0].o)}`:OFFN())}${!on&&epHeld().some(z=>z.o==2)?"":`, ${esc(sn(G.home))}`}</span>`,body,`<button type="button" class="ep-back" onclick="epClose()">← Back to my career</button><button type="button" class="ep-go" onclick="epGo()"${EPC?"":" disabled"}>${EPC=="now"?"End my career":EPC=="term"?"Make this my last term":EPC=="back"?"Go on with my career":"Choose one"}</button>`)}
// The way in, beside the tabs of the History page (almanac.js, natview.js).
const epLinkH=()=>epOver()?"":`<button type="button" class="ep-link" onclick="epOpen()">${epPeek().rt&&G.off>=0?"Your last term":"Retire"}</button>`;
// ---- what the career was, read from the record. Everything below is pure.
const epWord=n=>["No","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve"][n]||String(n);
const epNum=n=>epWord(n).toLowerCase();
// The paper calls the player by their last name and never guesses a pronoun.
const epSur=()=>pdLast(G.me.nm),epOwn=()=>pdOwn(epSur());
// Where the papers go. A member's papers are private property and are often given to an archive in the home state; a President's belong to the public and pass to the National Archives.
const epPapers=()=>epHeld().some(z=>z.o==2)?`The papers of the ${epSur()} presidency belong to the public, and the National Archives keeps them.`:[`${epOwn()} papers went to an archive in ${sn(G.home)}, in numbered boxes, with handwritten notes still in the margins.`,`An archive in ${sn(G.home)} asked for the papers. A student has already been through box four.`,`The papers are in an archive in ${sn(G.home)} now, all but one notebook.`][G.epi.how=="died"?Math.floor(epHn(97)*2)%2:(Math.floor(epHn(97)*3)+Object.keys(EPAFT).indexOf(G.me.bg)+1)%3];
function epRaces(){const k=msTrue(G.ms||[]).map(m=>String(m.k||"")),n=re=>k.filter(s=>re.test(s)).length;return{won:n(/^won|^spe\d/),lost:n(/^lost|^primlose/)}}
// Years in each office, highest office first. The office left behind counts even when it was left before a quarter was played.
function epHeld(){const hy=(G.me&&G.me.hy)||{},last=G.epi&&G.epi.off>=0?G.epi.off:-1;return EPTOP.filter(o=>hy[o]>0||o===last).map(o=>({o,y:hy[o]||0}))}
// The offices in the order they were held: dated for careers that kept the list, otherwise only how long each lasted.
function epPath(){const x=epPeek(),end=G.epi?G.epi.q:G.n.q,jan=q=>q%4==3?q+1:q;if(Array.isArray(x.op)&&x.op.length&&x.op[0][0]===0){const L=x.op.map((a,i)=>({o:a[1],a:jan(a[0]),b:x.op[i+1]?(x.op[i+1][0]===end&&G.epi?end:jan(x.op[i+1][0])):Math.max(end,jan(a[0]))})).filter((s,i,A)=>s.b>s.a&&(s.o>=0||i<A.length-1||end-s.a>=4));return{dated:1,L}}
 return{dated:0,L:epHeld().filter(z=>z.y>0).reverse().map(z=>({o:z.o,a:0,b:Math.round(z.y*4)}))}}
const epShort=o=>({0:G.home=="NE"?"Legislature":CHN.SH,3:CHN.SS,4:"U.S. House",5:"U.S. Senate",1:"Governor",2:"President"})[o]||"Out of office";
const epSpan=(a,b)=>a==b?String(a):`${a} to ${b}`;
function epRoadH(){const P=epPath(),L=P.L;if(L.length<2||!L.some(s=>s.o>=0))return"";/* one office is one bar and says nothing the first lines have not said */const many=L.length>6,T=L.reduce((a,s)=>a+s.b-s.a,0)||1,yrs=s=>{const n=Math.max(1,Math.round((s.b-s.a)/4));return`${n} year${n==1?"":"s"}`},when=s=>P.dated?epSpan(epYr(s.a),epYr(s.b)):yrs(s);
 return`<section class="ep-road${many?" many":""}" aria-label="The offices held"><ol>${L.map(s=>`<li class="${s.o<0?"out":"o"+s.o}" style="flex-grow:${((s.b-s.a)/T).toFixed(3)}"><i></i>${many?"":`<b>${esc(epShort(s.o))}</b><small>${when(s)}</small>`}</li>`).join("")}</ol>${many?`<ul>${[0,3,4,5,1,2,-1].filter(o=>L.some(s=>s.o==o)).map(o=>`<li class="${o<0?"out":"o"+o}"><i></i><b>${esc(epShort(o))}</b><small>${L.filter(s=>s.o==o).map(when).join(", ")}</small></li>`).join("")}</ul>`:""}</section>`}
// Whole years served. A term counts a quarter short, because the clock runs when a quarter is played.
const epFull=y=>Math.floor(y+.25);
// Somebody who never won still has races to tell about. The record keeps who won the last one (me.nem).
function epRacesH(){if(epHeld().length)return"";const L=msTrue(G.ms||[]).map(m=>({k:String(m.k||""),y:(String(m.q).match(/\d{4}/)||[""])[0],t:String(m.t)})).filter(x=>/^(lost|primlose)/.test(x.k));if(!L.length)return"";const n=G.me.nem,w=n&&who(n.id),rec=y=>(epPeek().rc||[]).find(r=>r.y==y&&!r.w),how=x=>{const r=rec(x.y),pr=/^prim/.test(x.k)||r&&r.pr,nm=r?r.n:w&&epYr(n.q)==x.y?w.nm:"";return`Lost ${pr?"the primary ":""}${nm?`to ${nm}`:""}${r&&Number.isFinite(r.a)?`, ${f1(r.a)}% to ${f1(r.b)}%`:""}`.trim()};
 return`<section class="ep-laws ep-races"><h2>${L.length==1?"One race":`The ${epNum(L.length)} races`}</h2><ul>${L.map(x=>`<li><b>${esc(capFirst(x.t.replace(/^Lost (the )?/,"").replace(/ race$/,"").replace(/^(Democratic|Republican) primary for (the )?/,"").replace(/^state legislative.*|^legislative seat$/i,"State legislature")))}</b><span><time>${x.y}</time><em>${esc(how(x))}</em></span></li>`).join("")}</ul></section>`}
function epTitle(){const e=G.epi,H=epHeld()[0],R=epRaces(),S=epSur();if(e.how=="died")return`${S} dies in office at ${e.age}`;
 if(!H)return R.lost?`${S} ran ${R.lost==1?"once":R.lost==2?"twice":epNum(R.lost)+" times"}, never won, and goes home`:`${S} never ran for office, and goes home`;
 const y=epFull(H.y),n=y?epNum(y):"less than one",w=y>1?"years":"year",t=`after ${n} ${w} ${H.o==2?"as President":H.o==1?`as governor of ${sn(G.home)}`:H.o==5?"in the U.S. Senate":H.o==4?"in the U.S. House":H.o==3?"in the State Senate":`in the ${epShort(0)}`}`;return e.how=="health"?`Health ends ${epOwn()} career ${t}`:`${S} goes home ${t}`}
// The opponent met more than once who won one and lost one: the race for the higher office decides between two of them. {n name, L the races in order}. Pure.
function epRival(){const by=new Map(),top=L=>Math.min(...L.map(r=>({pres:0,gov:1,uss:2,ush:3,ss:4})[r.k]??5));for(const r of Array.isArray(epPeek().rc)?epPeek().rc:[])if(r.n)by.set(r.n,(by.get(r.n)||[]).concat(r));
 return[...by].map(([n,L])=>({n,L:L.slice().sort((a,b)=>a.y-b.y)})).filter(x=>x.L.some(r=>r.w)&&x.L.some(r=>!r.w)).sort((a,b)=>top(a.L)-top(b.L)||b.L.length-a.L.length||(a.n<b.n?-1:1))[0]||null}
const epFor=r=>(r.pr?"in the primary ":"")+({pres:"for President",gov:"for governor",uss:"for the U.S. Senate",ush:"for the U.S. House",ss:"for the State Senate"}[r.k]||"for the legislature");
// The opponent who beat them most, and how near it came; or else the closest race of all. From the races kept by epiRace.
function epRivalry(){const S=epSur();const V=epRival();if(V){const[a,b]=V.L;if(V.L.length>2){const w=V.L.filter(r=>r.w).length;return`${S} and ${V.n} ran against each other ${epNum(V.L.length)} times. ${S} won ${epNum(w)} and lost ${epNum(V.L.length-w)}.`}
  return a.w?`${S} beat ${V.n} ${epFor(a)} in ${a.y}. In ${b.y} the two ran against each other ${epFor(b)}, and ${pdLast(V.n)} won.`:`${V.n} beat ${S} ${epFor(a)} in ${a.y}. In ${b.y} the two ran against each other ${epFor(b)}, and ${S} won.`}
 const L=(Array.isArray(epPeek().rc)?epPeek().rc:[]).filter(r=>r.n&&Number.isFinite(r.a)),lost=L.filter(r=>!r.w),by=new Map();for(const r of lost)by.set(r.n,(by.get(r.n)||0)+1);const top=[...by].sort((a,b)=>b[1]-a[1])[0],gap=r=>Math.abs(r.a-r.b),near=A=>A.slice().sort((a,b)=>gap(a)-gap(b)||a.y-b.y)[0],pts=r=>{const g=+gap(r).toFixed(1);return g<.05?"almost nothing":g==1?"one point":`${f1(g)} points`};
 if(top&&top[1]>1){const A=lost.filter(r=>r.n==top[0]),c=near(A);return`${top[0]} beat ${S} ${top[1]==2?"twice":epNum(top[1])+" times"}${gap(c)<5?`, once by only ${pts(c)}`:""}.`}
 const c=near(L);return c&&gap(c)<3?`The ${c.y} race was the closest: ${S} ${c.w?"beat":"lost to"} ${c.n} by ${pts(c)}.`:""}
// Orders the player signed as governor or President. The list is trimmed at 60, so a full one is no longer a count and says nothing.
function epOrders(){const L=(G.ex&&G.ex.ord)||[];return L.length>=60?0:L.filter(o=>o.by===0&&(o.kind||"order")==="order").length}
function epStory(){const e=G.epi,me=G.me,R=epRaces(),H=epHeld(),tot=epFull(H.reduce((a,z)=>a+z.y,0)),a0=me.age0!=null?me.age0:null,S=[],cit=!!me.cit,job=me.job||"";
 const N=me.nm,U=epSur();
 {const y=epYr(0),st=sn(G.home),w=job?aAn(job)+" "+job:"a citizen",v=a0==null?0:Math.floor(epHn(59)*3)%3;/* three ways in, chosen once for each career */
  S.push(v==0?`${N} began in ${y}${a0!=null?` at ${a0}`:""}, ${w} from ${st}${cit?" whom nobody in politics had heard of":" newly elected to the legislature"}.`:
   v==1?cit?`Nobody in politics had heard of ${N} in ${y}. ${U} was ${a0}, ${w} from ${st}.`:`${N} was ${a0} on taking a first seat in the legislature in ${y}, and had been ${w} in ${st} until then.`:
   cit?`In ${y} ${N} was ${a0}, ${w} from ${st}, and had never asked anybody for a vote.`:`The legislature in ${st} got a new member in January ${y}: ${N}, ${a0}, ${w}.`)}
 if(H.length)S.push(`${U} served ${tot?epNum(tot)+(tot==1?" year":" years"):"less than a year"} in ${H.length==1?"one office":epWord(H.length).toLowerCase()+" offices"}${R.won||R.lost?`, won ${R.won==0?"no elections":R.won==1?"one election":`${epNum(R.won)} elections`} and lost ${R.lost?epNum(R.lost):"none"}`:""}.`);
 {const t=epRivalry();if(t)S.push(t)}
 {const P=epPath(),out=P.dated?P.L.filter((s,i,A)=>s.o<0&&A.slice(0,i).some(x=>x.o>=0)&&A.slice(i+1).some(x=>x.o>=0)).map(s=>Math.round((s.b-s.a)/4)).filter(n=>n>=1):[],all=out.reduce((a,n)=>a+n,0);if(out.length==1&&all>=2)S.push(`${U} was out of office for ${epNum(all)} years once, and came back.`);else if(out.length>1)S.push(`${U} was out of office ${out.length==2?"twice":epNum(out.length)+" times"}, for ${epNum(all)} years in all, and came back ${out.length==2?"both times":"every time"}.`)}
 const w=epOff(e.off),last=(epPeek().op||[]).filter(p=>p[1]<0).slice(-1)[0],gap=e.off<0&&H.length&&last?Math.floor((e.q-last[0])/4):0;
 S.push(e.how=="died"?`Told to rest, ${U} stayed at the desk, and died in ${epYr(e.q)}, still ${w}.`:
  e.how=="health"?w?`In ${epYr(e.q)}, at ${e.age} and in failing health, ${U} resigned as ${w}.`:`${U} was ${e.age} when failing health ended it in ${epYr(e.q)}.`:
  e.how=="term"?`${U} did not run in ${epYr(e.q)-1}, finished the last term and went home in January ${epYr(e.q)}, at ${e.age}.`:
  w?`In ${epYr(e.q)}, at ${e.age}, ${U} resigned as ${w}. Nobody had asked for it.`:
  gap>=1?`${U} had been out of office for ${nn(gap,"year")} before calling it a career, at ${e.age}.`:H.length&&last?`${U} left office in ${epYr(last[0]+1)} and did not look for another one, at ${e.age}.`:H.length?`${U} was out of office when the career ended in ${epYr(e.q)}, at ${e.age}.`:!R.lost?`${U} went home in ${epYr(e.q)}, at ${e.age}, without ever being on a ballot.`:`In ${epYr(e.q)}, at ${e.age}, ${U} took down the last yard sign and went back to everyday life.`);
 {const n=epOrders();if(n)S.push(`${U} signed ${n==1?"one executive order":`${epNum(n)} executive orders`}.`)}
 if(e.ap!=null&&e.how!="died")S.push(`On the last day, ${e.ap}% of voters approved of the job ${U} had done.`);
 return S}
// What became of a law of the player's: in force, run its course, repealed or struck down; "" when the lawbook no longer holds it.
function epLawNow(a){const t=String(a.t),L=(h0().laws||[]).filter(l=>String(l.title).replace(/^\[Federal\] /,"")===t.replace(/^\[Federal\] /,"")&&Math.abs(l.q-a.q)<=2)[0];if(!L)return null;
 const it=L.items||[];if(L.st=="repealed")return{c:"dn",t:"Repealed"};if(it.length&&it.every(i=>i.st=="void"||i.st=="enj"))return{c:"dn",t:"Struck down in court"};if(L.st=="active")return{c:"up",t:"Still in force",l:L};return{c:"",t:"Did its work and ended"}}
function epLaws(){const L=(G.me.acc||[]).filter(a=>a&&a.t).map(a=>({a,s:epLawNow(a)}));return{n:L.length,live:L.filter(x=>x.s&&x.s.c=="up").length,known:L.filter(x=>x.s).length,L}}
const epNth=n=>["","first","second","third","fourth","fifth","sixth","seventh","eighth","ninth","tenth"][n]||n+(n%100>10&&n%100<14?"th":["th","st","nd","rd"][n%10]||"th");
// "2030", "2030 and 2034", or for a bill passed again and again "The first in 2028, the ninth in 2054"
const epYrs=Y=>Y.length<2?String(Y[0]):Y.length==2&&Y[0]!=Y[1]?`${Y[0]} and ${Y[1]}`:Y[0]==Y[Y.length-1]?`${Y.length==2?"Twice":capFirst(epNum(Y.length))+" times"} in ${Y[0]}`:`The first in ${Y[0]}, the ${epNth(Y.length)} in ${Y[Y.length-1]}`;
// What a law does, in the words of the lawbook. The same act passed again and again is added up when every one of them only spends on the same thing. "" when the lawbook no longer holds it.
function epDoes(g){const A=g.L.filter(x=>x.s&&x.s.c=="up"&&x.s.l),I=A.map(x=>(x.s.l.items||[]).filter(i=>i.st=="active").map(i=>i.p));if(!I.length||!I[0].length)return"";const fed=/^\[Federal\]/.test(A[0].s.l.title),p=I[0][0],one=I.every(z=>z.length==1&&z[0].t=="sp"&&z[0].k==p.k&&z[0].dl===p.dl&&!z[0].len);let t="";
 const mw=I.length>1&&I.every(z=>z.length==1&&z[0].t=="mw"&&z[0].d>0);
 try{t=mw?`Raised the minimum wage by $${f2(I.reduce((a,z)=>a+z[0].d,0))} in all${Number.isFinite(I[I.length-1][0].at)?`, to $${f2(I[I.length-1][0].at)}`:""}`:one&&I.length>1?D({...p,d:I.reduce((a,z)=>a+z[0].d,0)},h0(),fed).replace(/^(add|cut) (about )?(.+?) a year for (.+)$/,(m,v,o,x,k)=>`${o?"About ":""}${x} ${v=="add"?"more":"less"} a year for ${k}`):capFirst(D(I[I.length-1][0],h0(),fed))}catch(e){return""}return t.length>130?"":t+"."}
function epLawsH(){const X=epLaws(),all=X.n>1&&X.live==X.n,row=g=>{const st=[...new Set(g.L.map(x=>x.s?x.s.t:""))],s=st.length==1?g.L[0].s:null;return`<li><b>${esc(g.t)}</b><span><time>${epYrs(g.L.map(x=>epYr(x.a.q)).sort())}</time>${s&&!all?`<em class="${s.c}">${s.t}</em>`:""}</span>${(t=>t?`<small>${esc(t)}</small>`:"")(epDoes(g))}</li>`};
 if(!X.n)return epHeld().length?`<section class="ep-laws"><h2>No law to the name</h2><p>No law carries ${esc(epOwn())} name. ${(G.me.vs||[]).some(n=>n>0)?`${esc(epSur())} cast ${nn((G.me.vs||[]).reduce((a,b)=>a+b,0),"vote")} on other members’ bills.`:""}</p></section>`:"";
 const by=new Map();for(const x of X.L){const t=String(x.a.t).replace(/^\[Federal\] /,"");by.has(t)?by.get(t).L.push(x):by.set(t,{t,L:[x]})}// the same bill passed again is one line with its years
 const live=g=>g.L.filter(x=>x.s&&x.s.c=="up").length,wide=g=>Math.max(...g.L.map(x=>(x.a.iss||[]).length)),S=[...by.values()].sort((p,q)=>live(q)-live(p)||wide(q)-wide(p)||p.L[0].a.q-q.L[0].a.q),top=S.slice(0,4),rest=S.slice(4);
 return`<section class="ep-laws"><h2>${X.n==1?`The law ${esc(epSur())} passed`:`The ${epNum(X.n)} laws ${esc(epSur())} passed`}</h2>${X.known&&X.n>1?`<p>${X.live==0?"None of them is in force today.":all?X.n==2?"Both are in force today.":"All of them are in force today.":`${X.live} ${X.live==1?"is":"are"} still in force.`}</p>`:""}<ul>${top.map(row).join("")}</ul>${rest.length?`<p class="ep-also"><b>Also passed:</b> ${rest.slice(0,12).map(g=>`${esc(g.t)} (${[...new Set(g.L.map(x=>epYr(x.a.q)))].join(", ")})`).join("; ")}${rest.length>12?`; and ${epNum(rest.length-12)} more`:""}.</p>`:""}</section>`}
function epPromH(){const P=promises();if(!P.length||!epHeld().length&&!epRaces().lost)return"";/* somebody who never ran promised nobody anything */const n=k=>(G.me.acc||[]).filter(a=>(a.iss||[]).includes(k)).length;
 return`<section class="ep-note"><h2>What ${esc(epSur())} promised</h2><ul>${P.map(p=>`<li class="${epHeld().length?p.st:"chance"}"><b>${esc(capFirst(String(CATS[p.k]||p.k)))}</b><span>${p.st=="delivered"?nn(n(p.k),"law"):p.st=="tried"?"Tried, no law":epHeld().length?"Never begun":"Never got the chance"}</span></li>`).join("")}</ul></section>`}
const EPNUM=[["Unemployment",v=>f1(v)+"%",.3],["Poverty",v=>f1(v)+"%",.3],["Home price, in years of income",v=>f1(v),.15]];
function epStateH(){const b=epPeek().b0;if(!Array.isArray(b)||b.length<3||!b.every(Number.isFinite)||G.epi.q<8)return"";const s=h0(),now=[s.u,s.pov,s.h];
 return`<section class="ep-state"><h2>${esc(sn(G.home))}, then and now</h2><table><thead><tr><th></th><th scope="col">${epYr(0)}</th><th scope="col">${epYr(G.epi.q)}</th></tr></thead><tbody>${EPNUM.map(([t,f,m],i)=>{const d=now[i]-b[i];return`<tr><th scope="row">${t}</th><td>${f(b[i])}</td><td><b class="${Math.abs(d)<m?"":d<0?"up":"dn"}">${f(now[i])}</b></td></tr>`}).join("")}</tbody></table><p>Lower is better on every line. ${epHeld().length?"Many others had a hand in this.":""}</p></section>`}
// What ties a person to this career, beyond liking or disliking: id -> [what to call them, how much it counts]. Read from the record: protégés and mentor (alliance.js), the successor (lastterm.js), the last opponent who won (me.nem).
function epTies(){const me=G.me,A=me.al||{},R=me.lt||{},T=new Map(),put=(id,t,w)=>{if(id!=null&&id!==0&&!T.has(id))T.set(id,[t,w])};
 const last=G.epi&&G.epi.how=="term"?(G.inbox||[]).filter(i=>i.sub=="ltlast"&&i.mid).slice(-1)[0]:null;if(last)put(last.mid,"Your successor",12);
 for(const id of A.pr||[])put(id,"Your protégé",14);if(A.mt)put(A.mt.id,"Your mentor",8);if(R.back)put(R.back,"You backed them for your seat",10);if(me.nem)put(me.nem.id,"Beat you at the polls",8);return T}
// Two people who came and one who did not get along with the player. Ties count first, then history; one of the two speaks about the last years, so that a long career is not remembered only for its beginning.
function epPeople(){const all=new Map(),T=epTies(),e=G.epi;for(const c of CHALL)for(const m of members(c))if(m&&!m.P&&m.id!=null)all.set(m.id,m);for(const id in G.pool||{}){const m=G.pool[id];if(m&&!m.P)all.set(m.id,m)}
 if(e.off==1||e.off==2)for(const a of ags(e.off==2?"F":"S")){const h=headOf(a);if(h&&!h.P&&h.id!=null&&!all.has(h.id))all.set(h.id,h)}
 const good=[],bad=[],sum=L=>L.reduce((a,x)=>a+gbW(x),0);for(const m of all.values()){if(!(m.mem||[]).length||m.out&&m.out.how=="died")continue;const r=relPeek(m),t=T.get(m.id),w=t?t[1]:0;if(r>=(t?0:6)&&!m.rv){const L=gbShared(m);if(L.length)good.push({m,s:sum(L)+r*.1+w})}else if(r<=-6||m.rv||t){const L=gbShared(m,1);if(L.length)bad.push({m,s:sum(L)+(m.rv?12:0)+w,neg:1})}}
 const P=epPath(),seg=P.dated?P.L.filter(s=>s.o>=0).slice(-1)[0]:null,q0=Math.max(seg?seg.a:0,e.q-16),by=(a,b)=>b.s-a.s||a.m.id-b.m.id,out=[],told=new Set();
 const late=m=>Object.assign(Object.create(m),{mem:(m.mem||[]).filter(x=>x.q>=q0)});
 const take=(L,ok,see)=>{for(const c of L.slice(0,60)){if(out.some(o=>o.m===c.m))continue;const x=epMemory(see?see(c.m):c.m,c.neg,told);if(!x||!ok(x))continue;told.add(x.t.replace(/^(you|I) /,""));const k=chType(c.m),t=T.get(c.m.id);out.push({m:c.m,neg:c.neg,y:+x.y,tie:c.m.rv?"Your rival":t?t[0]:"",q:epVoice(k,c.neg,out.filter(o=>chType(o.m)==k).length,x)});return true}return false};
 const any=()=>true,own=x=>!/served with you/.test(x.t);good.sort(by);bad.sort(by);const V=epRival(),vm=V&&[...all.values()].filter(m=>m.nm===V.n&&!(m.out&&m.out.how=="died")).sort((a,b)=>b.id-a.id)[0];if(vm)for(const A of[good,bad])for(let i=A.length;i--;)if(A[i].m===vm)A.splice(i,1);take(good,any);if(out[0]&&out[0].y<epYr(q0))take(good,own,late);if(out.length<2)take(good,any);if(vm)out.push({m:vm,neg:1,y:V.L[V.L.length-1].y,tie:`Ran against you in ${V.L.length>2?`${epNum(V.L.length)} races`:V.L[0].y==V.L[1].y?V.L[0].y:`${V.L[0].y} and ${V.L[1].y}`}`,q:epDuel(V)});else take(bad,any);return out}
// The opponent speaks for themselves: about the race they won and the one they lost.
function epDuel(V){const b=V.L[V.L.length-1],a=V.L.filter(r=>r.w!=b.w).pop(),i=Math.floor(epHn(89)*3);
 return b.w?[`I beat you in ${a.y} and thought I had seen the last of you. Then came ${b.y}.`,`People ask me about ${b.y} more than about anything I ever won. I tell them you ran the better race.`,`I still have the front page from ${a.y}. I did not keep the one from ${b.y}.`][i]
  :[`You beat me in ${a.y}, and I went home and learned from it. ${b.y} was the answer.`,`I never worked as hard for anything as I did to beat you in ${b.y}.`,`I lost to you in ${a.y} and beat you in ${b.y}. I would call that even. You would not.`][i]}
// The one thing this person brings up: from the two gbLines() (farewell.js) would tell, the first that can stand alone and that nobody else on the page has told.
function epMemory(m,neg,told){let y="";for(const s of gbLines(m,neg?1:0).split(/(?<=\.) (?=In \d|The same)/)){const r=/^(?:In (\d{4})|The same year), (.+)\.$/.exec(s);if(!r)continue;if(r[1])y=r[1];const t=r[2].replace(/ on (?=(?:[A-Z][\w’'-]* (?:and |of |for )?)+Act\b)/g," on the ").replace(/[“”]/g,"");
  if(/meeting went badly|answered (me|them) in public|stay in touch/.test(t)||told.has(t.replace(/^(you|I) /,"")))continue;return{y,t}}return null}
// How each kind of person (chType) says it. %t is the memory, %T the same with a capital, %y its year. Friend: four ways, foe: two. The career and the person choose, so two careers seldom open with the same line.
const EPSAY={keeper:[["I keep a short list of people whose word was good. In %y, %t. You went on the list that week.","I have it written down with the date, %y: %t. I have never had to cross it out.","You were the one I called when I needed a straight answer. It goes back to %y, when %t.","You want to know why I liked you? %T. I have thought about it more than once."],["I was polite about it at the time. In %y, %t, and I have not been polite about it since.","I don’t forget who broke their word to me. In %y, %t. I never asked you for anything again."]],
 dealer:[["%T. With you, a deal was a deal.","I did business with a lot of people there. In %y, %t, and it cost me less than I expected.","Most favors up there came with a bill attached. In %y, %t, and the bill never came.","Ask me for one good trade from those years and I’ll give you %y. %T."],["I still carry one open account, from %y: %t. I don’t expect to collect.","You win some, you lose some. In %y, %t. I call that one a loss."]],
 fighter:[["People ask me what you were like. %T. That’s what you were like.","I’m no good at speeches. %y: %t. You had to be there.","I’d have you beside me again tomorrow. %T. I have not forgotten %y.","Ask anybody who was there in %y. %T. I’d do it again."],["%T. It was %y, and I can still tell you what I was wearing.","We never did shake hands. In %y, %t, and neither of us was going to go first."]],
 loyalist:[["My side still tells the story from %y, when %t. We tell it kindly.","I gave that place to my party for years. But in %y, %t, and I remember that better than most of our meetings.","They asked me to say something nice, and for once I didn’t have to make it up. In %y, %t.","There’s a story new members hear in their first week. It’s from %y: %t."],["The caucus has a long memory, and so do I. In %y, %t.","I don’t speak against people who have gone home. I’ll only say that in %y, %t."]],
 climber:[["I knew a lot of useful people. You were one I liked. In %y, %t.","When they ask me about you I start with %y, when %t. It makes both of us look good.","I learned a few things by watching you. The best of them was in %y, when %t.","When people ask for a story about you, I tell them the one from %y, when %t."],["I don’t take much personally. In %y, %t. That one I did.","No hard feelings now. There were some in %y, when %t."]],
 crusader:[["I used to think people there had stopped caring. Then, in %y, %t.","There are people who are better off and don’t know your name. I do. In %y, %t.","I have marched with people who did less. In %y, %t.","You asked me once whether any of it mattered. %T. It mattered."],["If it had only been about me I’d have let it go. In %y, %t.","I still get letters about it. In %y, %t. I answer every one of them."]],
 homebody:[["I told my family about it over supper that night. It was %y, and %t.","You’re welcome on my porch any time. I haven’t forgotten %y, when %t.","My mother kept the clipping from %y. It says %t. She thought well of you, and so do I.","Folks here still bring up %y. That was the year %t."],["I was raised not to hold a grudge, so I’ll just say it. In %y, %t.","I wish you well, I do. But in %y, %t, and I had to explain that to people at home."]]};
const epVoice=(k,neg,i,e)=>{const W=(EPSAY[k]||EPSAY.keeper)[neg?1:0],L=W[(i+Math.floor(epHn(neg?83:71)*W.length))%W.length];return L.replace("%y",()=>e.y).replace("%T",()=>capFirst(e.t)).replace("%t",()=>e.t)};
// How the paper names the tie that epTies() found. Pure.
const epTieSay=t=>({"Your successor":"Took over the office","Your protégé":"Got a start from "+epSur(),"Your mentor":"Taught "+epSur()+" the work","Your rival":"Rival","You backed them for your seat":"Had "+epOwn()+" backing for the seat","Beat you at the polls":"Beat "+epSur()+" at the polls"})[t]||String(t).replace("against you","against "+epSur());
// The letters are written to the player, so they alone say "you".
function epPeopleH(){const L=epPeople();if(!L.length)return"";return`<section class="ep-mail"><h2>${G.epi.how=="died"?"Last letters":"Letters"} to ${esc(G.me.nm)}</h2>${L.map(({m,neg,q,tie})=>`<figure>${portrait(m,96)}<blockquote>${esc(q)}</blockquote><figcaption><b>${esc(m.nm)}</b>, ${esc(m.now||(chOf(m)?CHN[chOf(m)]:"out of office"))}. ${esc(tie?epTieSay(tie):neg?"No friend":"A friend")}.</figcaption></figure>`).join("")}</section>`}
const EPAFT={teacher:"$S is back at the school where it all started, two mornings a week, to help with reading. One of the children asked whether the new helper used to be somebody.",organizer:"$S still goes to the union hall on Thursdays. They keep the chair by the coffee free, and ask what $S would have done.",owner:"$S spends the mornings behind the counter again. The regulars have opinions about the government, and they are allowed to talk.",broker:"$S bought a house that needs work and does the work without hiring anybody. The porch is in its second summer.",nurse:"$S drives neighbors to their appointments now, and knows which door to use and which nurse to ask for.",cpa:"$S does the books for the library and for two churches, and nobody has yet found a mistake.",advocate:"Tenants still ring the bell with a letter in their hand. $S puts the kettle on and reads it with them."};
function epAfterH(){const e=G.epi,me=G.me,held=epHeld().length>0,died=e.how=="died",t=died?`The flags came down to half-staff for ${me.nm}.`:e.how=="health"?`${epSur()} sits by the window now with the news on low. Some of the names in it are people ${epSur()} hired.`:(EPAFT[me.bg]||"$S is home for dinner now. It took some getting used to.").replace(/\$S/g,epSur());
 return`<section class="ep-after"><div class="ep-pic">${prRoomH(epLastRoom())}</div><h2>${died?"Flags at half-staff":`Where ${esc(epSur())} is now`}</h2><p>${esc(t)}${held?" "+esc(epPapers()):""}</p></section>`}
const EPCAP={"president-office":"The White House, seen from the south.","governor-office":"The governor’s office.","senate-office":"The Capitol in Washington, where the Senate meets.","house-office":"The Capitol in Washington, where the House meets.","legislative-office":"The statehouse from a member’s desk.","legislative-chamber":"The chamber floor.","campaign-hq":"The rented headquarters on Main Street.","citizen-office":"Home."};
// A President's career is the front page; a smaller one is told inside the same paper. The same facts in both.
function epPageH(){const e=G.epi,H=epHeld()[0],S=epStory(),room=epRoom(),rank=H?H.o==2?3:H.o==1||H.o>3?2:1:0,top=rank>1,N=esc(G.me.nm),when=`${esc(sn(G.home))} edition<br>${qlab(e.q)}`;
 if(EPNG!==G){EPNG=G;EPN=0}let ix=0;const part=(h,k)=>h?`<div class="ep-b ep-b-${k}" data-k="${k}" data-i="${ix++}">${h}</div>`:"";
 const face=`<figure class="ep-photo"><div class="ep-face">${portrait(epFace(),640,"priority")}</div><figcaption><b>${N}</b>, ${e.how=="died"?`died in office in ${epYr(e.q)}`:`in politics ${e.q<4?"in ":""}${epSpan(epYr(0),epYr(e.q))}`}</figcaption></figure>`,place=`<figure class="ep-place"><div class="ep-pic">${prRoomH(room)}</div><figcaption>${EPCAP[room]||""}</figcaption></figure>`;
 const mast=`<header class="ep-mast"><span>${esc(OUT.led.s)}</span><b>${esc(OUT.led.n)}</b><span>${when}</span></header>`,folio=t=>`<header class="ep-folio"><span>${t}</span><b>${esc(OUT.led.n)}</b><span>${esc(sn(G.home))} edition, ${qlab(e.q)}</span></header>`;
 const cutAt=1+Math.ceil((S.length-1)/2);const front=`<div class="ep-front">${top?mast:folio("Public life")}<h1 id="ep-h" tabindex="-1">${esc(epTitle())}</h1><div class="ep-lead">${place}${face}<div class="ep-text"><p>${esc(S[0])}</p>${[S.slice(1,cutAt),S.slice(cutAt)].filter(x=>x.length).map(x=>`<p>${x.map(esc).join(" ")}</p>`).join("")}</div></div>${epRoadH()}</div>`;
 const inside=[part(epRacesH(),"races"),part(epLawsH(),"laws"),part(epPromH(),"prom"),part(epPeopleH(),"mail"),part(epStateH(),"state"),part(epAfterH(),"now")].join("");
 return epDrawn(),`<div class="op op-C"><main class="ep ep-end ep-rank${rank}${e.how=="died"?" ep-dead":""}" style="${paVars(ppPal(G.me))}"><section class="ep-page ep-book" tabindex="-1"><article class="ep-sheet" data-lh="${top?560:470}">${front}<div class="ep-in">${folio("The career of "+N)}<div class="ep-row"><div class="ep-cols">${inside}</div></div></div></article></section><footer class="ep-bar"><button type="button" class="ep-back" onclick="mnGo('main')">Title screen</button><button type="button" class="ep-back" onclick="mnGo('load')">Save this career</button><span class="ep-count" role="status" aria-label="Page"></span><button type="button" class="ep-back ep-prev" onclick="epTurn(-1)" hidden>← Back</button><button type="button" class="ep-go ep-next" onclick="epTurn(1)" hidden>Turn the page</button><button type="button" class="ep-go ep-new" onclick="MN.on=1;mnNew()">Begin a new career</button></footer></main></div>`}
// Shortcut keys belong to the game's own pages: on these two, only Escape does anything, and the arrows turn the pages of the last one. True when the key has been dealt with.
function epKey(e){if(MN.on||!(epOver()||epAsking()))return false;if(e.key=="Escape"&&EPV&&!epOver()){e.preventDefault();epClose()}else if(epOver()&&/^(Arrow(Right|Left)|Page(Down|Up))$/.test(e.key)&&document.querySelector(".ep-book")){const b=document.querySelector(/Right|Down/.test(e.key)?".ep-next":".ep-prev");if(b&&!b.hidden){e.preventDefault();b.click()}}return true}
const epAsking=()=>EPV=="ask"&&!!G&&EPG===G;
// What draws instead of the game's own pages, or "" (read by render0, ui.js). Pure.
function epScreen(){return epOver()?epPageH():epAsking()?epAskH():""}
// A short name for this career wherever saves are listed (menu.js).
const epLabel=()=>epOver()?(G.epi.how=="died"?"Died in office":"Retired")+(epHeld()[0]?`, once ${epOff(epHeld()[0].o)}`:""):"";
Object.assign(CXL,{"lt/ephealth:eprest":"You have one schedule slot fewer every quarter, and about a year and a half more before your health decides.","lt/ephealth:epfull":"Lose nothing now. Your health decides sooner.",
 "lt/eplast:epterm":()=>`Stay in office until January ${seatYr()+1}, do not run again, and end your career there.`,"lt/eplast:epask":"See what leaving today would mean. Nothing is decided by looking.","lt/eplast:epstay":()=>G.off>=0?"Keep working for about another year. You may not live to leave.":"Go on for about another year."});
