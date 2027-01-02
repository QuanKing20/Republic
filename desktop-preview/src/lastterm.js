"use strict";
// The last months in office (docs/research/last-months.md).
// A player who lost a primary, or decided not to run again, keeps the seat until the November winner is sworn in. Those quarters used to be empty.
// This file turns them into a short chapter: the unfinished bill (press it or hand it on), the successor (brief them or not), and the farewell.
// Each choice is remembered by the people it touches (remember()) and is written to G.me.lt (optional field, so older saves load unchanged).
// It never creates people, never draws a random number, and never changes state while rendering.

const LTOPS=new Set(["ltpress","ltcarry","ltride","ltbrief","ltsay","ltrefuse","ltspeech","ltquiet","ltscore","ltwalk","ltstaff","ltsilent","ltword","ltnoword","ltnone","ltroad","ltstay"]);
// {yr, eq, left, why}: the player holds office, is leaving it at the election of year yr, and the election is no more than 4 quarters away.
function ltOn(){try{const me=G.me;if(!me||G.off<0||G.off>5||!me.id&&me.id!==0)return null;
 const yr=typeof seatYr=="function"?seatYr():NEXTY(),eq=(yr-2027)*4+3,left=eq-G.n.q,C=G.camp&&!G.camp.dead&&G.camp.yr==yr?G.camp:null;
 let why=null;if(ltLimit())why="limit";else if(C&&C.out==="primary")why="primary";else if(me.nr&&me.nr.yr==yr&&!(C&&C.ph))why="sit";
 else if(!C&&!me.nr&&typeof filingOpen=="function"&&!filingOpen()&&G.n.q>(yr-2027)*4+filQ(G.home,yr))why="late"; // filing closed and nothing was filed
 if(!why||left<0||left>4)return null;return{yr,eq,left,why}}catch(e){return null}}
// the member from the player's party who would take the seat if the party holds it: the nominee of an open contest, else null
function ltHeir(L){try{const C=G.camp;if(!C||C.yr!=L.yr||!C.nom)return null;const w=C.nom[G.me.p];return w&&!w.P&&w.id!=null?w:null}catch(e){return null}}
// the live bill of the player's that is closest to passing in its own chamber, and the member who would carry it on
function ltBill(){const c=typeof pch=="function"?pch():null;if(!c)return null;let best=null,bs=-1;
 for(const b of G.bills){if(b.sp.id!=0||b.req||b.org!=c||["law","dead","exec"].includes(b.st))continue;let s=0;try{const w=whipN(b,b.ch);s=w&&w.need?w.y/w.need:0}catch(e){}if(b.st=="calendar")s+=.3;if(s>bs||s==bs&&b.id<best.id){bs=s;best=b}}
 if(!best)return null;const ms=members(best.org),cos=(best.cos||[]).map(id=>ms.find(m=>m.id==id&&!m.P)).filter(Boolean).sort((x,y)=>((y.p==G.me.p)-(x.p==G.me.p))||(y.rel||0)-(x.rel||0)||x.id-y.id);
 return{b:best,heir:cos[0]||null}}
// The law bars another term in the office the player holds: the rule in words, or "" (an age bar is not a limit). Pure.
function ltLimit(){const k=ltKey();if(!k)return"";const b=eligP(k);return b&&!/must be/.test(b)?b:""}
const ltKey=()=>({0:"seat",1:"gov",2:"pres",3:"ss",4:"ush",5:"uss"})[G.off]||"";
// the other offices the player may still seek, with the first election for each. Pure.
function ltOpenTo(){const own=ltKey(),out=[];for(const k of["ss","ush","uss","gov"]){if(k==own||k=="ss"&&!["SH"].includes(pch())||k=="ush"&&["USH","USS"].includes(pch())||k=="ush"&&ltExec()||k=="uss"&&pch()=="USS"||G.off==2||eligP(k))continue;
 const y=calNext(k,calSeatM(k,NEXTY()));if(y)out.push({k,y,t:officeFor(k).t})}return out}
function ltLimitCard(){const old=G.me.tlo?" Earlier versions of the game counted this limit one term too long.":"";
 if(G.me.tlg&&!(G.me.lt||{}).tlg){ltRec().tlg=1;post("lt",{key:"ltG"+G.me.tlg,sub:"ltlimit",tag:"Term limit",pri:16,dl:3,t:"If you win this race, the next term is your last",
  body:`${sn(G.home)} limits members of your chamber to ${nn(tlimOf(G.home,G.me.tlg.slice(0,2)),"year")} in office.${old} You had already filed for the ${G.me.tlg.slice(2)} election, so this race stands. You cannot run for the seat again after it.`,
  why:"Your filing was accepted, so nothing you have paid for or collected is lost. Plan now for the office after this one.",opts:[{id:"ltroad",l:"See the offices open to you"},{id:"ltstay",l:"Go on with the race"}]});return}
 const why=ltLimit();if(!why)return;const R=ltRec(),k=ltKey(),yr=typeof seatYr=="function"?seatYr():NEXTY();if(R["t"+k]!=null&&G.n.q-R["t"+k]<32)return;R["t"+k]=G.n.q;const o=ltOpenTo(),end=qlab((yr-2027)*4+3);
 post("lt",{key:"ltT"+k+yr,sub:"ltlimit",tag:"Term limit",pri:16,dl:3,t:"This is your last term in this office",
  body:`${why[0].toUpperCase()+why.slice(1)}.${old} You stay in office until the winner of the ${yr} election takes over.${o.length?` The law still lets you run for: ${o.map(x=>`${x.t} (${x.y})`).join("; ")}.`:""}`,
  why:"What you do now decides whether this is an ending. A race for another office needs money, allies and, in many states, signatures before filing closes.",
  opts:[...(o.length?[{id:"ltroad",l:"See the offices open to you"}]:[]),{id:"ltstay",l:"Give this term to the work at hand"}]})}
function ltRec(){const me=G.me;return me.lt||(me.lt={})}
function ltNm(m){return m?(typeof fbNm=="function"?fbNm(m,m.ch||"SH"):m.nm):"a colleague"}
const LTWHY={primary:"You lost the primary, so you are not on the November ballot.",sit:"You decided not to run again.",late:"Filing for your seat has closed and you did not file, so you are not on the November ballot."};
function ltWhy(L){if(L.why=="sit"){const n=G.me.nr||{};if(n.missed)return"You missed the filing deadline, so you are not on the November ballot.";const f=typeof filingOpen=="function"&&filingOpen();if(f)return"You have said you will not run again. Filing is still open, so you can change your mind until it closes.";}if(L.why=="limit"){const b=ltLimit();return b?`You cannot run for this office again: ${b}.`:"You cannot run for this office again."}return LTWHY[L.why]}
const ltExec=()=>G.off==1||G.off==2;
// what is handed on, in the words of the office: only a legislator has a seat and a district file; a President or governor hands on an office and a briefing
const ltJob=()=>G.off==2?"President":"governor",ltFile=()=>ltExec()?"the transition briefing":"the district file";
const ltWhere=()=>G.off==2?"the nation":G.off==1?"the state":"the chamber";
// A card about leaving office is over on election night, so its deadline never says more time than there is.
const ltDl=(L,n)=>Math.max(1,Math.min(n,L.left));
function ltTick(){
 // Election night is not the oath: a governor or President who has not said goodbye when the votes are counted can still do it for one quarter. A legislator speaks in the chamber, before the seat changes hands.
 if(ltExec()&&G.n.q%4===3)for(const i of G.inbox)if(i.st==="open"&&i.sub==="ltfare"&&i.due===G.n.q){i.due++;i.body=i.body.replace("Last orders and last petitions are yours to decide until the oath. ","")}
 ltLimitCard();const L=ltOn();if(!L)return;const me=G.me,R=ltRec(),k=L.yr;
 if(!R["a"+k]){R["a"+k]=G.n.q;const x=ltBill();
  if(x){const{b,heir}=x;post("lt",{key:"ltA"+k,sub:"ltbill",tag:"Your last bill",bill:b.id,hid:heir?heir.id:null,pri:18,dl:ltDl(L,3),
   t:`Your last bill: “${b.t}”`,body:`${ltWhy(L)} The election is ${L.left>1?`${L.left} quarters`:"a quarter"} away, and the ${ltExec()?"office":"seat"} is yours until the winner is sworn in. “${b.t}” is the bill of yours closest to passing. ${heir?`${ltNm(heir)} (${heir.p}) is a co-sponsor and would carry it if you left it behind.`:"No co-sponsor would carry it, so it dies when your term ends."}`,
   why:"Pressing costs one schedule slot and makes the chair and the leader weigh it now. Handing it on keeps it alive but it is no longer yours: the colleague who carries it gets the credit.",
   opts:[{id:"ltpress",l:"Press it to a vote before you leave"},...(heir?[{id:"ltcarry",l:`Hand it to ${heir.nm}`}]:[]),{id:"ltride",l:"Let it ride"}]})}
  else R.a0=1;
  if(ltExec()&&typeof exClemency=="function"){exClemency(1);exClemency(2)}}
 const H=ltHeir(L);
 if(H&&!R["b"+k]&&G.n.q>=(R["a"+k]||0)+1){R["b"+k]=G.n.q;
  post("lt",{key:"ltB"+k,sub:"ltheir",tag:"Your successor",mid:H.id,pri:17,dl:ltDl(L,3),t:`${H.nm} is the ${PN(me.p)} nominee ${ltExec()?`to succeed you as ${ltJob()}`:"for your seat"}`,
   body:`${H.nm} (${H.p}) will carry your party's name for ${ltExec()?"the office":"the seat"} in November. ${H.nm} will remember how you treated them: ${ltFile()}, your staff and your introductions are yours to give or to keep.`,
   why:`A briefing costs one schedule slot. A public endorsement is free but is only worth what your own standing is worth in ${ltExec()?ltWhere():"the district"}.`,
   opts:[{id:"ltbrief",l:`Brief ${H.nm} ${ltExec()?"on the work in progress":"and hand over the district file"}`},{id:"ltsay",l:"Endorse publicly, nothing more"},{id:"ltrefuse",l:"Give no help"}]})}
 else if(!H&&!R["b"+k])R["b"+k]=-1;
 if(!H&&!R["bb"+k]&&R["a"+k]&&G.run=="none"&&G.n.q>=R["a"+k]+1){R["bb"+k]=-1;const cs=ltCands();if(cs.length){R["bb"+k]=G.n.q;
  post("lt",{key:"ltK"+k,sub:"ltback",tag:"Your successor",mid:cs[0].id,cands:cs.map(m=>m.id),pri:17,dl:ltDl(L,3),t:"Who should take your seat?",
   body:`The party will field someone for your seat in November. ${cs.length>1?"Each of these people is willing to come back for it.":cs.map(m=>`${m.nm} (${m.p}) held office for ${nn(Math.max(1,servedYrs(m)),"year")}${m.out&&m.out.how=="defeated"?" and lost a race":m.out&&m.out.how=="retired"?" and retired":""}, and is willing to come back for it.`).join(" ")} Someone you back is remembered as your choice, and the seat goes to them when you leave; without a choice the party's newcomer takes it.`,
   why:"Backing someone costs one schedule slot and puts your name on the choice. They will remember it, and so will the people who wanted the seat for someone else.",
   opts:[...cs.map(m=>({id:"ltb"+m.id,l:`Back ${m.nm} (1 slot)`,pick:{mid:m.id,role:`${jobSay(m)||"Former member"}, held office ${nn(Math.max(1,servedYrs(m)),"year")}${m.out&&m.out.how=="defeated"?" and lost a race":m.out&&m.out.how=="retired"?" and retired":""}`,want:"your seat, and your backing for it"}})),{id:"ltnone",l:"Stay out of it"}]})}}
 if(L.left<=1&&!R["c"+k]&&R["a"+k]){R["c"+k]=G.n.q;
  post("lt",{key:"ltC"+k,sub:"ltfare",of:G.off,tag:"Farewell",pri:19,dl:ltDl(L,2),t:ltExec()?"Your last weeks in office":"Your last weeks in the chamber",body:`${ltWhy(L)} You will not be here when the next term begins. ${ltExec()?`Last orders and last petitions are yours to decide until the oath. Leaders decide how they are remembered: some address ${ltWhere()}, some leave without a word, and a few use the last day to settle accounts.`:"Members decide how they are remembered: some speak, some walk out without a word, and a few use the last day to settle accounts."}`,
   why:"What you say is judged against your record. Settling a score costs you with the people who watch it.",
   opts:[{id:"ltspeech",l:ltExec()?`Give a farewell address to ${ltWhere()}`:"Address the chamber"},{id:"ltquiet",l:"Leave quietly, thank your staff"},{id:"ltscore",l:ltExec()?"Use your last address to settle a score":"Use the floor to settle a score"}]})}
 if(L.left<=2&&R["a"+k])ltWordCard(L)}
// The last day belongs after the election, when the player knows who won. Someone who is leaving by choice (or lost a primary) gets the calm version of the scene: the winner may be a friend or from the other party, and the keys go to them either way.
function ltMark(){try{const c=pch();return c?{ch:c,i:members(c).findIndex(m=>m.P)}:null}catch(e){return null}}
function ltExit(yr,mark,w){try{const R=ltRec(),ex=!!(mark&&mark.ex);if(!R["a"+yr]&&!ex||R["L"+yr])return;let win=w||(mark&&mark.i>=0&&members(mark.ch)[mark.i])||null;if(win&&(win.P||win.id==null))win=null;ltLast(yr,win,ex,false,mark&&mark.lv)}catch(e){}}
// Every other way out of an executive office at an election (a second term served, a run for another office, a win that carries the player up): called once the results are in, it does nothing when the card is already there.
function ltLeft(yr,held){if(held!==1&&held!==2||G.off===held)return;exStale();closeOfficeItems();/* nominations, rules and the budget belong to the successor from election night, not a quarter later */ltExit(yr,{ex:1,lv:held==2?"F":"S"},held==2?G.prs:G.gov)}
// What the briefing holds, counted from the office as it stands. Pure.
function ltPack(l){try{const A=ags(l),v=A.filter(a=>!headOf(a)).length,o=G.ex.ord.filter(x=>x.l==l&&x.st=="active").length,b=G.bills.filter(x=>x.st=="exec"&&(x.lvl=="F"?"F":"S")==l).length,c=G.ct.cs.filter(x=>x.st!="closed"&&(x.lv||x.l)==l).length;
 return[`${A.length} departments${v?`, ${v} without a confirmed head`:""}`,o?nn(o,"order")+" in force":"",b?nn(b,"bill")+" waiting for a signature":"",c?nn(c,"case")+" before the courts":""].filter(Boolean).join("; ")}catch(e){return""}}
// An executive's last word to the people who run the agencies: it changes how they leave and how they remember you.
function ltAgencyHeads(){const l=G.off==2?"F":"S";try{return ags(l).map(a=>({a,h:headOf(a)})).filter(x=>x.h&&!x.h.P)}catch(e){return[]}}
function ltWordCard(L){try{const k=L.yr,R=ltRec();if(!ltExec()||R["w"+k])return;const hs=ltAgencyHeads();if(!hs.length)return;R["w"+k]=G.n.q;
 post("lt",{key:"ltW"+k,sub:"ltword",tag:"Your agencies",pri:15,dl:ltDl(L,2),t:"A last word to your agency heads",
  body:`${hs.length} agency heads will be replaced or reconfirmed by your successor. You can gather them and say what you want kept, and what you were proud of, or you can leave without instruction.`,
  why:"Telling them is free. The agencies you name keep their morale through the handover, and the heads remember it. Leaving without a word costs nothing and means nothing.",
  opts:[{id:"ltword",l:"Gather them and say what must not be undone"},{id:"ltnoword",l:"Leave without instruction"}]})}catch(e){}}
// Pure: former officeholders of the player's party and state who would come back for this seat (it creates nobody).
function ltCands(){try{const k={0:"seat",3:"ss",4:"ush",5:"uss"}[G.off];if(!k||typeof hopefuls!="function")return[];return Object.values(pool()).filter(m=>m&&!m.P&&m.p==G.me.p&&m.aff!="I"&&m.st==G.home&&!(m.out&&m.out.q>=G.n.q-1)&&m.id!=G.me.id&&(m.amb||0)>.3&&eligible(m,k)).sort((a,b)=>hopeScore(b)-hopeScore(a)||a.id-b.id).slice(0,3)}catch(e){return[]}}
// ---- the open seat: a retiring player's seat is a real race (campaign.js chamberRace), not a certain win for the player's party
// The player is leaving a seat that is up this year, by sitting out or by running for another office, in the chamber that holds the seat.
function ltOpen(m,ch){try{return !!(m&&m.P&&G.off>=0&&G.run!="seat"&&G.run&&pch()==ch)}catch(e){return false}}
function ltSeatOf(m,ch){return{st:ch=="SH"?undefined:G.home,dist:m.dist,cls:m.cls,dl:m.dl}}
// The backed person competes in the party's primary against the nominee the party would have chosen: the endorsement is worth a little, it can fail, and a win carries a small November bonus.
function ltBackPrimary(m,a,b){try{const R=ltRec(),id=R.back;if(!id)return null;const o=pool()[id];if(!o||o.P)return null;const own=m.p=="D"?a:b,p=m.p;
 const mine=primScore(o,p)+.18+(rnd()-.5)*.3,theirs=primScore(own.w,p);R.pri=mine>theirs?"won":"lost";remember(o,"help",R.pri=="won"?5:3,R.pri=="won"?"you backed them for your seat and they won the primary":"you stood with them for your seat, though they lost the primary",0);
 if(R.pri!="won")return null;o.cash=o.cash||35;if(m.p=="D")a.w=o,a.back=1,a.from=undefined;else b.w=o,b.back=1,b.from=undefined;return{w:o,pts:.5}}catch(e){return null}}
function ltOpenDone(m,w,bk){try{const R=ltRec();R.res={id:w.w.id,flip:w.w.p!=m.p,backed:!!bk&&w.w===bk.w}}catch(e){}}
function ltAct(it,oid){const me=G.me,R=ltRec(),L=ltOn()||{yr:Y0()};
 if(it.sub=="ltlimit"){if(oid=="ltroad"){tab="Elections";return"The offices you may still seek, and what each one asks of you, are under Elections."}return"You carry on. The other offices stay open to you under Elections."}
 if(it.sub=="ltbill"){const b=G.bills.find(x=>x.id==it.bill);if(!b||["law","dead"].includes(b.st))return"That bill is no longer waiting.";
  if(oid=="ltpress"){if(G.cap<1)return"Your schedule is full this quarter.";G.cap--;b.idle=0;b.att=Math.max(b.att||0,.45);b.pq=G.n.q;log(b,b.ch,"press","The sponsor, who is leaving office, pressed for a vote before the session ends.");R.bill="pressed";
   const c=b.st=="committee"?who((cmte(b.ch,b.cm)||{}).chair):G.ld[b.ch]&&who(G.ld[b.ch].lead);if(c&&!c.P)remember(c,"note",0,"you asked them to move your last bill",b.id);return`You pressed for “${b.t}”. The ${b.st=="committee"?"chair":"leader"} knows it is your last chance and will weigh it with the count.`}
  if(oid=="ltcarry"){const m=who(it.hid);if(!m||m.P||!handOff(b))return"No colleague can carry it now.";R.bill="handed";remember(m,"help",5,"you trusted them with your last bill",b.id);return`${m.nm} now carries “${b.t}”. It stays alive after you leave, and the credit is theirs.`}
  R.bill="ride";return"You left it where it stands. If it has not passed by the election, it dies with your term unless a co-sponsor carries it."}
 if(it.sub=="ltback"){if(oid=="ltnone"){R.back=0;return"You left it to the party. Its newcomer will take the seat."}const id=Number(String(oid).replace(/^ltb/,"")),m=pool()[id];if(!m||!(it.cands||[]).includes(id))return"That person is no longer available.";if(G.cap<1)return"Your schedule is full this quarter.";G.cap--;R.back=id;remember(m,"help",5,"you backed them to take your seat",0);pub("press",.3,`You backed ${m.nm} to take your seat`);return`You backed ${m.nm}. When you leave, the seat goes to them, and they will remember whose choice it was.`}
 if(it.sub=="ltheir"){const H=who(it.mid);if(!H||H.P)return"The nominee is no longer on the ballot.";
  if(oid=="ltbrief"){if(G.cap<1)return"Your schedule is full this quarter.";G.cap--;R.heir="briefed";remember(H,"help",6,ltExec()?"you briefed them on the office before you left":"you briefed them and gave them your district file",0);pub("press",.4,`You briefed ${H.nm}, your party's nominee`);return`You spent an afternoon with ${H.nm} and ${ltExec()?"went through the decisions waiting on the desk":"handed over the file"}. ${H.nm} will remember it, whether they win or not.`}
  if(oid=="ltsay"){R.heir="endorsed";remember(H,"help",2,"you endorsed them publicly",0);pub("press",.2,`You endorsed ${H.nm}`);return`You endorsed ${H.nm} in public and left the rest to them.`}
  R.heir="refused";remember(H,"slight",-3,"you gave them no help when you left",0);pub("press",-.3,`You gave your party's nominee no help`);return`You gave ${H.nm} nothing. They will notice, and so will the people who ask them about it.`}
 if(it.sub=="ltword"){if(oid=="ltnoword")return"You left without instruction. The agencies will take their lead from the next administration.";const hs=ltAgencyHeads();for(const x of hs){remember(x.h,"help",3,"you told them what must not be undone when you left",0);x.a.mor=Math.min(100,(x.a.mor||50)+4)}R.word=hs.length;pub("order",.3,"You told your agency heads what must not be undone");return`You gathered ${hs.length} agency heads and told them what you wanted kept. They will remember it, and morale in those agencies holds through the handover.`}
 if(it.sub=="ltlast"){const W=who(it.mid);
  if(oid=="ltwalk"&&W&&!W.P){if(it.pk){R.last="brief";remember(W,"help",5,"you gave them a full transition briefing",0);pub("press",.5,`You gave ${W.nm} a full transition briefing`);return`You gave ${W.nm} the transition briefing and a day of your time: ${it.pk}. They will remember who did it.`}R.last="walk";remember(W,"help",5,it.calm?"you walked them through the office before you left":"you walked them through the office the day you lost",0);pub("press",.5,`You walked ${W.nm} through the office`);return`You showed ${W.nm} the rooms, the files and the people who know where things are. They will remember who did it.`}
  if(oid=="ltstaff"){R.last="staff";try{const o=oo();o.org=(o.org||0)+1}catch(e){}pub("press",.3,"You found places for your staff");return"You spent the day on the phone finding your staff their next jobs. They will be in your corner when you need them."}
  R.last="silent";pub("press",-.1,"You left without a word");return"You cleared your desk and left. Nobody wrote about it."}
 if(it.sub=="ltfare"){const O=G.off>=0?G.off:it.of==null?-1:it.of,ex=O==1||O==2,ap=typeof appr=="function"?appr():50,good=ap>=55&&(me.lost||0)<=1;
  const lead=CHALL.map(c=>G.ld[c]).filter(Boolean).map(l=>who(l.lead)).filter(m=>m&&!m.P);
  if(oid=="ltspeech"){R.fw="speech";const t=O==2?good?"The applause was long, and the networks carried the whole address.":"The audience listened politely, and the networks cut away before the end.":O==1?good?"The applause was long, and legislators of both parties and mayors from across the state stayed to shake your hand.":"The audience listened politely, and the state’s papers ran it on an inside page.":good?"A long applause followed, and members of both parties came to the well afterwards.":"The audience listened politely, and the line at the well afterwards was short.";for(const m of lead)if(m.p==me.p)remember(m,"help",good?3:1,"your farewell speech",0);pub("press",good?.6:.1,ex?"You gave your farewell address":"You gave your farewell speech");
   moment("lt"+L.yr,"Farewell",ex?"You gave your last address":"You spoke in the chamber for the last time",[`You thanked ${ex?`your staff and the people of ${O==2?"the country":"the state"}`:"the members, your staff and the district"}. ${t}`]);return`You spoke for about ten minutes. ${t}`}
  if(oid=="ltquiet"){R.fw="quiet";pub("press",.2,"You left without a speech");moment("lt"+L.yr,"Farewell","You cleaned out the office",[`You thanked your staff one by one and left the keys on the desk. Nobody wrote about it, and the staff remembered.`]);return"You left without a speech. Your staff will remember that you thanked them."}
  const rv=CHALL.flatMap(members).filter(m=>!m.P&&m.rv&&(m.rel||0)<0).sort((a,b)=>(a.rel||0)-(b.rel||0)||a.id-b.id)[0]||lead.find(m=>m.p!=me.p);
  R.fw="score";if(rv)remember(rv,"slight",-5,"you used your farewell to attack them",0);pub("press",-.8,"You used your farewell to settle a score");
  moment("lt"+L.yr,"Farewell","Your last speech was an attack",[rv?`You named ${rv.nm} ${ex?"in your last address":"on the floor in your last speech"}. ${ex?"The press has long memories":"The chamber has long memories"}, and the story was about that, not about your record.`:"You used your last speech to settle accounts. The chamber has long memories."]);return rv?`You named ${rv.nm} ${ex?"in your last address":"on the floor"}. ${ex?"Leaders":"Members"} of both parties noticed, and ${rv.nm} will not forget it.`:"You settled your accounts. Members noticed."}
 return"Noted."}
// One sentence for the first out-of-office story: how the player left (stories.js ooLead may read it). Pure.
function ltAfter(){const R=G.me&&G.me.lt;if(!R)return"";const a=[];
 if(R.fw=="speech")a.push("You left with a farewell speech.");else if(R.fw=="quiet")a.push("You left quietly, and your staff remembered it.");else if(R.fw=="score")a.push("You left with an attack on the floor, and it is still talked about.");
 if(R.heir=="briefed")a.push("Your successor owes you the file you handed over.");else if(R.heir=="refused")a.push("Your successor remembers that you gave no help.");
 if(R.last=="brief")a.push("Your successor remembers the transition briefing you gave them.");else if(R.last=="walk")a.push("The winner remembers that you walked them through the office.");else if(R.last=="staff")a.push("Your staff found their next jobs, and they remember who made the calls.");else if(R.last=="silent")a.push("You left without a word.");
 if(R.bill=="handed")a.push("Your last bill went on without you.");return a.join(" ")}

// The weeks between a lost election and the oath: the term is not over, but the office takes no new business. Every page says it with this one sentence, so none says "you hold no office" while another hands over the keys.
// Any way out of office, not only a defeat: a retirement, a term limit or a lost primary has a last day too.
function ltWaits(){const r=G.me&&G.me.lt,y=ltOutYr();return !!(G.off<0&&y&&r["L"+y]===G.n.q)}
// The office whose term is still running out: the card says who the player is until the oath. Governors and Presidents by the record of their last day, a legislator by the closing page's list; -1 when it is unknown. Pure.
function ltOff(){if(!ltWaits())return-1;const o=G.me.lt.of;if(o!=null)return o;const L=((typeof epPeek=="function"&&epPeek().op)||[]).filter(a=>a[1]>=0);return L.length?L[L.length-1][1]:-1}
// A President whom the law bars from another term: nothing here should talk about "the next chance". Pure.
function ltPast(){const h=(G.me&&G.me.hy)||{};return h[2]>0&&G.off!==2&&eligPerm("pres")}
// The election year of the player's latest exit from office, or 0. Pure.
function ltOutYr(){const r=G.me&&G.me.lt||{};let y=0;for(const k in r)if(/^L\d+$/.test(k)&&r[k]>=0)y=Math.max(y,+k.slice(1));return y}
// The lost race that explains why the player is out of office now. A loss from before a later term is history: null. A career saved before exits were dated has only its milestones: a race
// won after the loss ("won" + office + year, or a special election "spe" + quarter) says the same. Pure.
function ltLossNow(){const l=G.me&&G.me.loss;if(!l||l.yr<ltOutYr())return null;const lq=(l.yr-2027)*4+3;
 return (G.ms||[]).some(m=>{const w=/^won\D+(\d{4})$/.exec(m.k||""),s=/^spe(\d+)$/.exec(m.k||"");return w&&+w[1]>l.yr||s&&+s[1]>lq})?null:l}
function noOfficeTxt(){return ltWaits()?"Your term ends at the oath in January, and your office takes no new business before then.":"You hold no office."}
// A general election lost: the seat changes hands on election night, so the weeks before the oath are compressed into one card, one decision about the last day.
function ltLoss(C,w){try{const win=w&&!w.P&&w.id!=null?w:null;ltLast(C.yr,win,C.k=="gov"||C.k=="pres",C.out!=="primary",C.k=="pres"?"F":"S")}catch(e){}}
function ltLast(k,win,ex,lost,lv){try{const me=G.me,R=ltRec();if(R["L"+k])return;R["L"+k]=G.n.q;if(G.off<0&&ex)R.of=lv=="F"?2:1;else delete R.of;for(const i of G.inbox)if(i.st==="open"&&(lost||!ex||G.off>=0?/^lt(bill|heir|fare|word)$/:/^lt(bill|heir|word)$/).test(i.sub||"")){/* a goodbye not yet said can still be said before the oath */i.st="expired";i.end=G.n.q;i.res=`The ${ex?"office":"seat"} has changed hands.`}const other=win&&win.p!=me.p,fr=win&&win.p==me.p,bw=R.res&&win&&R.res.id==win.id&&R.res.backed,pk=ex&&win?ltPack(lv||"S"):"",up=G.off>=0;
 const was=up?lv=="F"?"President":`Governor of ${sn(G.home)}`:"";/* a governor who has won a higher office leaves one job for another: the card names the old one and waits behind the new one's business */
 post("lt",{key:"ltL"+k,sub:"ltlast",calm:lost?0:1,pk:pk||undefined,tag:up?"Handing over":"Your last day",mid:win?win.id:null,pri:lost?99:up?1:16,dl:1,t:up&&ex?`Your last day as ${was}, before ${win?win.nm:"your successor"} is sworn in`:lost?`Your last day in office, after losing to ${win?win.nm:"your opponent"}`:`Your last day in office, before ${win?win.nm:"your successor"} is sworn in`,
  body:`${win?`${win.nm} (${win.p}) ${ex&&up&&lv=="S"&&G.gov===win&&!govUpC(G.home,k)?"takes over":"won"} the ${ex?"office":"seat"}${other?`, from the other party, and will take it at the oath`:fr?`${bw?", the person you backed,":""} for your party and will take it at the oath`:" and will take it at the oath"}.`:`Your opponent takes the ${ex?"office":"seat"} at the oath.`} ${pk?`The transition briefing is ready for them: ${pk}. `:""}The keys are yours until then. You can spend this last day on ${win?(other?"the person from the other side who comes next, ":"the person who comes next, "):""}the people who worked for you, or on nothing.`,
  why:up?"Each choice is remembered by the people it touches.":"Each choice is remembered by the people it touches, and the first story after you leave opens from it.",
  opts:[...(win?[{id:"ltwalk",l:pk?`Give ${win.nm} the transition briefing`:`Walk ${win.nm} through the office`}]:[]),...(up?[]:[{id:"ltstaff",l:"Spend the day placing your staff"}]),{id:"ltsilent",l:"Clear your desk and say nothing"}]})}catch(e){}}
