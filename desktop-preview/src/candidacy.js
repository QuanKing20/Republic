"use strict";
// Candidacy (M16): offices are pathways. Legal eligibility (Constitution, statute, term limits) is kept apart from political viability (what voters and your party see),
// and a campaign begins with a deliberate declaration that states what it will cost you. Inexperience lowers viability; it never locks a legally eligible person out.
const OFC={
 seat:{t:"State legislative seat",term:"Two-year term",el:"One legislative district",pw:["Vote on state law and the state budget.","Sit on committees, file bills and serve your district.","Confirm or override the governor through the chamber."],law:"State constitution: minimum age 21; resident of the state and district."},
 ss:{t:"State Senate",term:"Four-year term",el:"One Senate district, larger than a House district",pw:["Vote on state law, the budget and gubernatorial appointments.","Longer terms and a smaller chamber give each member more influence.","Often the step before Congress or a statewide race."],law:"State constitution: minimum age 25; resident of the state and district."},
 ush:{t:"U.S. House",term:"Two-year term",el:"One congressional district",pw:["Vote on federal taxes, spending, tariffs and war powers.","Originate revenue bills; impeach federal officials.","Run every two years, so campaigning never stops."],law:"Article I, Section 2: at least 25 years old, a citizen for seven years, an inhabitant of the state."},
 uss:{t:"U.S. Senate",term:"Six-year term",el:"The whole state",pw:["Vote on federal law, treaties and the budget.","Confirm Cabinet officers, judges and ambassadors; try impeachments.","One of two senators for the state; a statewide profile is expected."],law:"Article I, Section 3: at least 30 years old, a citizen for nine years, an inhabitant of the state."},
 gov:{t:"Governor",term:"Four-year term",el:"The whole state",pw:["Sign or veto state bills; propose the budget.","Issue executive orders and run the state agencies.","Appoint state officials and, with the legislature, shape the courts."],law:"State constitution (the game applies a minimum age of 30) and a two-consecutive-term limit."},
 pres:{t:"President",term:"Four-year term",el:"The nation, through the Electoral College (270 of 538 to win)",pw:["Sign or veto federal law and issue executive orders.","Lead the executive branch, nominate Cabinet officers and judges.","Command the armed forces and conduct foreign policy."],law:"Article II, Section 1, and the Twenty-Second Amendment: natural-born citizen, at least 35 years old, 14 years a resident, no more than two elected terms."}};
// the incumbent whose seat class decides whether a district seat is up (staggered chambers), without creating anyone
const calSeatM=(k,nx)=>{try{return(k=="ss"?raceSeat("ss",nx):incOf("seat",nx))||{id:0}}catch(e){return{id:0}}};
const CDO=["seat","ss","ush","uss","gov","pres"],cdLean=x=>x>.5?"D+"+Math.round(x):x<-.5?"R+"+Math.round(-x):"even";
let CD={sel:null,ask:null,open:false};
// the November general election: the Tuesday after the first Monday
function elDay(yr){const d=new Date(Date.UTC(yr,10,1));while(d.getUTCDay()!=1)d.setUTCDate(d.getUTCDate()+1);d.setUTCDate(d.getUTCDate()+1);return`November ${d.getUTCDate()}, ${yr}`}
// is there a race for this office in the coming election, and can the player stand in it from where they sit?
function avail(k,nx){const c=pch(),o=G.off;
 if(k=="seat"){if(o==1||o==2)return{ok:0,why:"You hold executive office; select your executive office to seek re-election."};if(!c&&!seatUpC(G.home,"SH",nx,calSeatM("seat",nx)))return{ok:0,why:`No seat in your district is on the ballot in ${nx}. The next election for this seat is ${calNext("seat",calSeatM("seat",nx))||"later"}.`};if(c=="SH"&&!seatUpC(G.home,"SH",nx,G.me))return{ok:0,why:`Your seat is not on the ballot in ${nx}. In ${sn(G.home)} it carries a ${(calTerm(G.home,"seat")||"two-year term").toLowerCase()} and is next up in ${calNext("seat")||"a later year"}.`};if(!c)return{ok:1,why:G.me.cit&&!G.me.held?"You hold no office. Any resident who meets the legal requirements may file for the legislative seat in their district.":"You are between offices and may seek a legislative seat."};if(c=="SS"&&!seatUpC(G.home,"SS",nx,G.me))return{ok:0,why:`Your State Senate seat is not on the ballot in ${nx}; it is next up in ${calNext("ss")||"a later year"}.`};if(c=="USH"&&nx%2!=0)return{ok:0,why:"Your U.S. House seat is not on the ballot in an odd-numbered year. House elections are held in even-numbered years."};if(c=="USS"&&!G.USS.find(m=>m.P&&m.cls==clsOf(nx)))return{ok:0,why:"Your Senate seat is not on the ballot this cycle."};return{ok:1,why:"Your own seat is on the ballot."}}
 if(k=="ss"){if(!G.sen.length)return{ok:0,why:"Your state has no separate Senate seat to seek."};if(!seatUpC(G.home,"SS",nx,calSeatM("ss",nx)))return{ok:0,why:`State Senate seats in ${sn(G.home)} are not on the ballot in ${nx}; the next election is ${calNext("ss",calSeatM("ss",nx))||"later"}.`};if(!G.sen.length)return{ok:0,why:"Your state has no separate Senate seat to seek."};if(c&&c!="SH")return{ok:0,why:"You already sit in a higher chamber."};if(o==1||o==2)return{ok:0,why:"You hold executive office."};return{ok:1,why:"Seats are on the ballot this year."}}
 if(k=="ush"){if(nx%2!=0)return{ok:0,why:"House elections are held in even-numbered years."};if(c&&c!="SH"&&c!="SS")return{ok:0,why:"You already sit in Congress."};if(o==1||o==2)return{ok:0,why:"You hold executive office."};return{ok:1,why:"All House seats are on the ballot."}}
 if(k=="uss"){if(!raceSeat("uss",nx))return{ok:0,why:"Neither of your state’s Senate seats is up this cycle."};if(c=="USS")return{ok:0,why:"You already sit in the Senate."};if(o==2)return{ok:0,why:"You are President."};return{ok:1,why:"One of your state’s two Senate seats is on the ballot."}}
 if(k=="gov"){if(!govUpC(G.home,nx))return{ok:0,why:`${sn(G.home)} elects its governor in ${calNext("gov")||"a later year"}, not in ${nx}.`};return{ok:1,why:"The governorship is on the ballot."}}
 if(k=="pres"){if(nx%4!=0)return{ok:0,why:"Presidents are elected in years divisible by four."};return{ok:1,why:"The presidency is on the ballot."}}
 return{ok:1,why:""}}
// How the player gets onto the ballot for office k.
// Established candidates (they hold the office, have filed for it before, or are former state legislators seeking the state House) pay the filing fee from
// campaign funds, and the state party committee covers any shortfall. Everyone else, including a sitting official seeking a higher office for the first time,
// qualifies on their own: with their own candidate petition or by paying the fee out of their own campaign funds. Independents never receive party money,
// whatever their record. Nothing here depends on how much the candidate has achieved.
const balKey=k=>k=="seat"?({SS:"ss",USH:"ush",USS:"uss"}[pch()]||"seat"):k;
const petHave=key=>Math.round(key=="seat"?(G.me.gr&&G.me.gr.sig)||0:((G.me.pet||{})[key])||0);
// Only the office the player holds now makes them an established candidate. A past filing or a former seat does not:
// a defeated challenger must qualify again with fresh signatures or a fee in the new cycle.
function balEst(key){const held={0:"seat",3:"ss",4:"ush",5:"uss",1:"gov",2:"pres"}[G.off];return held==key}
function balRoute(k,reuse=true){const key=balKey(k),b=balOf(G.home,key),ind=G.me.aff=="I",est=balEst(key),have=petHave(key),R=o=>({b,key,first:!est,ind,est,have,fee:0,...o});
 if(key=="pres")return R({ok:true,route:"party"});
 // A filed campaign remains qualified when temporarily set aside in the same cycle.
 // Do not require a second payment or allow an unrelated, ended or unfiled contest to qualify.
 if(reuse){const yr=NEXTY(),valid=C=>C&&C.k===k&&C.yr===yr&&C.fl&&!C.dead&&!C.out&&contestOffice(C)===key&&inRace(C);if(valid(G.camp)||valid((G.cst||{})[yr+k]))return R({ok:true,route:"filed"})}
 if(!est){if(b.sig&&have>=b.sig)return R({ok:true,route:"petition"});if(b.fee>0&&G.cash>=b.fee)return R({ok:true,route:"fee",fee:b.fee});return R({ok:false,route:null,fee:b.fee})}
 if(b.fee>0){const short=Math.max(0,b.fee-Math.max(0,G.cash));
  // Independent incumbents cannot draw party funds, but the statutory petition alternative is still available.
  if(ind&&short>0&&b.sig>0&&have>=b.sig)return R({ok:true,route:"petition"});
  return R({ok:!ind||!short,route:"fee",fee:b.fee,short})}
 return R({ok:true,route:b.sig?(ind?"staff":"party"):"none"})}
// the moment of filing: the fee leaves the campaign account (and only that account); a petition costs nothing here
function balFile(C){if(!C||C.fl||C.dead)return false;const r=balRoute(C.k,false);if(!r.ok)return false;C.fl=1;C.how=r.route;C.fee=0;C.pty=0;G.me.fld=G.me.fld||{};G.me.fld[r.key]=1;
 if(r.route=="fee"){const pay=Math.min(Math.max(0,G.cash),r.fee);G.cash=Math.max(0,G.cash-pay);C.fee=pay;C.pty=r.est&&!r.ind?Math.max(0,r.fee-pay):0;C.log&&C.log.unshift({q:G.n.q,t:C.pty>0?`you file for ${kn(balKey(C.k))}: ${balMon(pay)} filing fee paid from your campaign funds, ${balMon(C.pty)} covered by your party committee`:`you file for ${kn(balKey(C.k))} and pay the ${balMon(pay)} filing fee`})}
 else if(r.route=="petition"&&C.log)C.log.unshift({q:G.n.q,t:`you file for ${kn(balKey(C.k))} with ${r.have} valid petition signatures`});
 else if(C.log)C.log.unshift({q:G.n.q,t:`you file for ${kn(balKey(C.k))}`});
 return true}
// an automatic campaign (an incumbent's default run for re-election) is filed when the filing period closes; if the candidate cannot qualify, the filing deadline is missed
function balDeadline(C){if(balFile(C))return;C.dead=1;G.me.nr={yr:C.yr,q:G.n.q,missed:1};campStaffEnd();G.camp=null;post("camp",{key:"miss"+C.yr,sub:"info",t:"You missed the filing deadline",body:`You did not qualify for the ballot for ${kn(balKey(C.k))} before the filing period closed. ${balText(balKey(C.k))}. You can try again at the next election.`,why:"Ballot access is decided by the filing deadline, not by how well you were polling. Nothing is lost except the chance to run this time.",opts:[{id:"ok",l:"Noted"}]});news("Filing deadline passes",`${G.me.nm} did not file for ${kn(balKey(C.k))} in ${C.yr}.`)}
// signatures for a candidate petition: one slot of door-to-door and desk work; staff and name recognition make a slot go further
// A citizen collecting for their own State House seat drives the same count Elections shows,
// so there is one implementation of the petition work instead of two counters.
function balDrive(k){k=k||CD.sel||"seat";const key=balKey(k);if(key==="seat"&&typeof grCit==="function"&&grCit())return grPetition("walk");const b=balOf(G.home,key);if(!b.sig){msg="This office takes a filing fee, not signatures.";return render()}
 // Do not spend a schedule slot on a closed or already-qualified petition drive.
 if(!filingOpen()){msg="The filing period is closed.";return render()}
 if(balRoute(k).route==="filed"){msg="Your filing for this election is already recorded.";return render()}
 if(petHave(key)>=b.sig){msg="You already have enough petition signatures.";return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 G.cap--;const n=Math.round(30+(G.stf||0)*18+(G.me.nid||0)*.5);if(key=="seat"){G.me.gr=G.me.gr||{sig:0};G.me.gr.sig=(G.me.gr.sig||0)+n}else{G.me.pet=G.me.pet||{};G.me.pet[key]=(G.me.pet[key]||0)+n}
 msg=`Your team collected ${n} valid signatures for the ${officeFor(k).t} petition (${petHave(key)} of ${b.sig}).`;render()}
// legal eligibility only: nothing here depends on how much you have achieved
function legal(k){const it=[],key=k=="seat"?({SS:"ss",USH:"ush",USS:"uss"}[pch()]||k):k,bar=eligP(key),age=plAge(),m=MINAGE[key]||0,ageBar=bar&&/must be/.test(bar);
 it.push({t:"Minimum age",have:`${age}`,need:`${m}`,ok:age>=m});
 it.push({t:key=="pres"?"Natural-born citizen, 14 years a resident":key=="uss"?"Citizen for nine years, resident of "+sn(G.home):key=="ush"?"Citizen for seven years, resident of "+sn(G.home):"Resident of "+sn(G.home),have:"met",need:"",ok:true,note:"Your character is a lifelong resident of "+sn(G.home)+"."});
 if(k=="pres"||k=="gov")it.push({t:"Term limits",have:bar&&!ageBar?"barred":"none reached",need:"",ok:!(bar&&!ageBar),note:bar&&!ageBar?bar:""});
 const ba=balRoute(k);if(ba.route==="filed"){it.push({t:"Ballot access",have:"already filed",need:"",ok:true,note:"Your filing for this election is already recorded; no new fee or petition is required."});return{ok:!bar,bar,perm:!!bar&&eligPerm(key),items:it}}
 if(ba.b&&ba.key!="pres"){const t=ba.first?(ba.b.sig&&!ba.b.fee?"Candidate petition signatures":ba.b.fee&&!ba.b.sig?"Filing fee":"Ballot access: petition or fee"):ba.b.fee>0?"Filing fee":ba.b.sig?"Candidate petition":"Ballot access";
  if(ba.first||ba.ind)it.push({t,have:ba.b.sig?`${ba.have} signatures`+(ba.b.fee?`, ${balMon(Math.max(0,G.cash))} in campaign funds`:""):balMon(Math.max(0,G.cash))+" in campaign funds",need:ba.b.sig?`${ba.b.sig} signatures`+(ba.b.fee?` or ${balMon(ba.b.fee)}`:""):balMon(ba.b.fee),ok:ba.ok,note:ba.ok?(ba.route=="petition"?"Your signatures qualify you for the ballot.":`The ${balMon(ba.fee)} fee will be paid from your own campaign funds when you file.`):`${ba.ind?"An independent":G.me.held||G.yrs>0?"A challenger":"A first-time candidate for this office"} in ${sn(G.home)} qualifies with ${balText(ba.key)}, on their own.${ba.b.sig?" Names on a community petition do not count; only names on your own candidate petition do.":""}`});
  if(!(ba.first||ba.ind)&&(ba.b.fee>0||ba.b.sig))it.push({t,have:ba.b.fee>0?balMon(Math.max(0,G.cash))+" in campaign funds":"party petition",need:ba.b.fee>0?balMon(ba.b.fee):String(ba.b.sig)+" signatures",ok:true,note:ba.b.fee>0?(ba.short>0&&!ba.ind?`Your funds fall short by ${balMon(ba.short)}; your state party committee covers the difference.`:`The ${balMon(ba.fee)} filing fee is paid from your campaign funds when you file.`):(ba.ind?"Your own staff gathers the signatures an incumbent needs.":"Your party organization gathers the signatures for an established candidate.")});
  if(!ba.ok&&!bar)return{ok:false,bar:"you need "+balText(ba.key)+(ba.b.sig?" and have "+ba.have+" signatures":"")+(ba.b.fee?` (campaign funds: ${balMon(Math.max(0,G.cash))})`:""),items:it,sig:ba.b.sig?1:0}}
 return{ok:!bar,bar,perm:!!bar&&eligPerm(key),items:it}}
// political viability: what the electorate and your party will see. Never a lock.
function viab(k){if(k=="seat"&&G.off<0&&G.me.cit&&!G.me.held){const o=oo(),al=ooStand().al,nid=Math.round(G.me.nid!=null?G.me.nid:fame()),it=[{t:"Name recognition (% of voters)",have:nid,need:25},{t:"Volunteer organization",have:Math.round(o.org),need:6},{t:"Party colleagues who back you",have:al,need:3},{t:"Campaign funds ($k)",have:Math.round(G.cash),need:10}],fr=it.map(i=>Math.min(1,i.have/i.need)),s=fr.reduce((a,b)=>a+b,0)/fr.length;return{s,lbl:s>=.9?"Strong challenger":s>=.65?"Credible challenger":s>=.4?"Underdog":"Long shot",items:it.map((i,x)=>({...i,fr:fr[x]}))}}
 if(k=="seat"&&G.off<0&&(G.yrs||0)>0){
  // A defeated or retired member is not a newcomer. Voters and party leaders weigh what the record built: recognition that survived the
  // loss, years served, colleagues who still back the member, a record of keeping promises (word() counts only the last six years, so it
  // heals), and money in hand. Each item is capped at its need, and the weakest one limits the score, like every other rung.
  const al=ooStand().al,nid=Math.round(G.me.nid!=null?G.me.nid:fame()),wd=Math.round(word()*100),
   it=[{t:"Name recognition (% of voters)",have:nid,need:30},{t:"Years of public service",have:Math.round(G.yrs),need:4},{t:"Party colleagues who back you",have:al,need:3},{t:"Record of keeping your word (%)",have:wd,need:50},{t:"Campaign funds ($k)",have:Math.round(G.cash),need:10}],
   fr=it.map(i=>Math.min(1,i.have/i.need)),avg=fr.reduce((a,b)=>a+b,0)/fr.length,s=Math.min(avg,Math.min(...fr)+.5);
  return{s,lbl:s>=.9?"Strong comeback":s>=.65?"Credible comeback":s>=.4?"Underdog":"Long shot",items:it.map((i,x)=>({...i,fr:fr[x]}))}}
 if(k=="seat")return{s:G.off>=0?1:.5,lbl:G.off>=0?"Incumbent":"Newcomer",items:[]};
 const n=NEED[k];if(!n)return{s:1,lbl:"Strong contender",items:[]};const r=ready(k),items=r.items.filter(i=>i.t!="Eligibility");
 const fr=items.map(i=>i.need>0?Math.min(1,Number(i.have)/i.need):i.ok?1:0),avg=fr.length?fr.reduce((a,b)=>a+b,0)/fr.length:1,
  s=fr.length?Math.min(avg,Math.min(...fr)+.5):1;// one missing requirement cannot be averaged away: this is the standing party leaders act on (stdTerm in contest.js reads it)
 /* Calibrated on 24 careers of 30 years each (balance lane, #65): a first-time US House candidate with a score of 0.2 to 0.4 won about one race in four, so for that office the "Long shot" label starts below 0.2. */const lbl=s>=.9?"Strong contender":s>=.65?"Competitive":s>=(k=="ush"?.2:.4)?"Underdog":"Long shot";return{s,lbl,items:items.map((i,x)=>({...i,fr:fr[x]}))}}
// What is holding a candidate back and the way the game lets them raise it. Pure: it reads viab() and writes nothing.
// The weakest unmet line sets the score (viab caps the average at the weakest line plus one half), so that is the line named.
const VADV=[[/^Years/,"Only time raises this. Every year in office counts."],
 [/^Laws you got/,"File bills, then work the committee chair and the undecided members until they pass. Each enacted law counts."],
 [/^Party colleagues/,"Meet fellow members of your party in the People tab (a meeting takes a schedule slot until they trust you), help with their bills and keep your promises. Each good meeting or kept promise moves a colleague toward backing you."],
 [/^Standing with your party/,"Meet your party's chamber leaders, back their bills and keep your word. Chairing a committee or leading your chamber adds to it."],
 [/^Held higher office/,"Get four laws enacted and build statewide recognition with town halls and press, or win a higher office first."],
 [/^Governor or U\.S\. senator/,"Win a governorship or Senate seat first, or build a national profile."],
 [/^National name/,"Raise your recognition with press, speeches and a record voters have heard of."],
 [/^Name recognition/,"Hold town halls, buy record ads and earn press; recognition builds with each."],
 [/^Campaign funds/,"Use the Raise money action; donors and allies give more as your standing grows."]];
function viabAdvice(k){const v=viab(k),low=(v.items||[]).filter(i=>(i.fr||0)<1).sort((a,b)=>(a.fr||0)-(b.fr||0));if(!low.length)return null;
 const w=low[0],a=VADV.find(x=>x[0].test(w.t));return{item:w.t,have:w.have,need:w.need,text:a?a[1]:"Build this up before you declare.",more:low.slice(1).map(i=>i.t)}}
function viabAdviceH(k,cls){const a=viabAdvice(k);return a?`<div class="n"><small class="${cls}"><b>Holding you back: ${esc(a.item)}</b> (${esc(String(a.have))}${a.need?" of "+esc(String(a.need)):""}). ${esc(a.text)}${a.more.length?" Also short: "+a.more.map(esc).join("; ")+".":""}</small></div>`:""}
function filingOpen(){const ny=NEXTY();return G.n.q-(ny-2027)*4<=filQ(G.home,ny)}
// The seat this race will actually be run for: buildContest picks it with recruitSeat, so the screen must show the same
// holder (an incumbent, or the member whose retirement leaves the seat open) rather than a different one.
function incOf(k,nx){const s=k=="seat"?(pch()?members(pch()).find(m=>m.P):G.off<0?recruitSeat(G.me,nx):null):k=="gov"?G.gov:k=="pres"?G.prs:raceSeat(k,nx);return s&&s.nm?s:null}
function fieldOf(k,nx){const C=G.camp;if(C&&C.k==k&&C.yr==nx&&!C.dead)return [...new Set([...C.hop.D,...C.hop.R,C.ind].filter(x=>x&&!x.P&&x!==G.me))];if(k!="gov"&&k!="pres")return[];const out=[];for(const p of["D","R"])for(const x of hopefuls(k,p,3,false))if(x!==G.me&&!out.includes(x))out.push(x);return out}
// "seat" means the player's actual legislative office, not always the State House.
function officeFor(k){if(k!="seat")return OFC[k];const c=pch(),key={SS:"ss",USH:"ush",USS:"uss"}[c];return key?OFC[key]:{...OFC.seat,t:c=="SH"?(G.home=="NE"?"Nebraska Legislature":"State House of Representatives"):OFC.seat.t}}
function distOf(k,nx){const h=G.S[G.home];
 if(k=="seat"){const s=G.off<0&&!pch()?recruitSeat(G.me,nx):null,own=G.me.dst&&G.me.dst.nm;
  if(s&&own&&Math.abs(s.dl-(G.me.dl||0))>=3)return`A district near yours (${cdLean(s.dl)}), in ${sn(G.home)}${willRun(s,"seat",nx,G.home)?", challenging the incumbent":"; the seat is open this cycle"}`;
  return own?`${G.me.dst.nm}, ${cdLean(G.me.dl||0)}`:"Your legislative district"}
 if(k=="ss"||k=="ush"){const s=raceSeat(k,nx);return s?`A district near yours (${cdLean(s.dl)}), in ${sn(G.home)}`:"A district in "+sn(G.home)}
 if(k=="pres")return"The nation: 538 electoral votes";return`All of ${sn(G.home)} (${cdLean(h.lean)})`}
// A plain-language read of how the race looks before declaring, from facts the screen already shows: how the electorate leans toward the player's party, who holds the
// seat and whether they are standing again, and the player's own standing (viab). Pure: it reads state and never creates people or draws random numbers.
function outlookOf(k,nx){const me=G.me,sg=me.p=="D"?1:-1;let lean=0;
 try{if(k=="gov"||k=="uss")lean=G.S[G.home].lean;else if(k=="pres")lean=0;else if(k=="seat")lean=((pch()?members(pch()).find(m=>m.P):G.off<0?recruitSeat(me,nx):null)||{}).dl||me.dl||0;else{const t=raceSeat(k,nx);lean=t?t.dl:0}}catch(e){lean=0}
 const own=lean*sg,inc=incOf(k,nx),rivalInc=!!(inc&&!inc.P&&inc.p!=me.p&&(typeof willRun!="function"||willRun(inc,k,nx,G.home))),openSeat=!inc||inc.P||(inc.p!=me.p&&typeof willRun=="function"&&!willRun(inc,k,nx,G.home)),v=viab(k).s;
 const sc=own-(rivalInc?4:0)+(v-.65)*10,lbl=sc>=4?"Favorable":sc>-4?"Competitive":"Uphill",
  why=[k=="pres"?"the nation is closely divided":`the electorate leans ${own>.5?"toward your party":own<-.5?"against your party":"neither way"} (${cdLean(lean)})`,rivalInc?`the seat is held by a ${inc.p=="D"?"Democratic":"Republican"} incumbent who is standing again`:inc&&inc.P?"you hold this seat":openSeat?"no rival incumbent is standing":"your own party holds the seat",`your standing is ${viab(k).lbl.toLowerCase()}`];
 return{lbl,sc,why,own,rivalInc,openSeat}}
function consequences(k){const nx=NEXTY(),o=[],c=pch(),C=G.camp,up=G.off>=0&&seatUp(G.off,nx),r=viab(k);
 if(C&&!C.dead&&C.k!=k&&k!="none"&&inRace(C))o.push(`Your campaign for ${kn(contestOffice(C))} is set aside.${filingOpen()?" You may return to it until the filing deadline.":" After the filing deadline you cannot return to it."}`);
 if(k=="none"){const sy=G.off>=0?seatYr():nx;if(G.off>=0){o.push(`This applies to the ${sy} election for your ${G.off==1?"governorship":G.off==2?"presidency":"seat"}. It stays in force through every other election until then, and you may reverse it by declaring again before the filing deadline.`);o.push(`Your term ends in January after the ${sy} election and a successor is chosen. You keep your office until then.`)}else{if(C&&!C.dead&&inRace(C))o.push(`You withdraw from the ${kr(contestOffice(C))} race. The campaign you filed is set aside, and petition signatures or a filing fee already spent are not returned.`);o.push("You will spend the year building your record and relationships.")}return o}
 if(k!="seat"&&up&&G.off!=1&&G.off!=2)o.push(`Your ${c?CHN[c]:"current"} seat is on the same ballot. You cannot run for both, so a successor will hold it whatever happens in this race.`);
 if(k!="seat"&&k!="none"&&G.off>=0&&G.off!=1&&G.off!=2&&typeof leaveRisk=="function"){const L=leaveRisk();if(L.lost.length)o.push(`${up?"Your term in":"If you win, you leave"} the ${CHN[L.ch]}${up?" ends in January whether you win or lose this race":""}, and ${L.lost.length==1?"this bill has no co-sponsor there to take it over and will die":L.lost.length+" of your bills have no co-sponsor there to take them over and will die"}: ${L.lost.slice(0,3).map(t=>"“"+t+"”").join(", ")}${L.lost.length>3?", and others":""}. Ask a colleague to co-sponsor first.${L.safe?` ${L.safe} more ${L.safe==1?"has a co-sponsor who would carry it":"have co-sponsors who would carry them"}.`:""}`);else if(L.safe)o.push(`${up?"When your term ends":"If you win"}, your ${L.safe==1?"bill in the "+CHN[L.ch]+" passes":L.safe+" bills in the "+CHN[L.ch]+" pass"} to ${L.safe==1?"a co-sponsor":"co-sponsors"} and you stay on as a co-sponsor.`)}
 if(k!="seat"&&(G.off==1||G.off==2)&&k!=G.run)o.push("You keep your current office until the election is decided.");
 if(r.s<.65&&k!="seat")o.push(`Voters and party leaders will see ${aAn(r.lbl)} ${r.lbl.toLowerCase()}. You can still win, but the race will be uphill until you build recognition, money and endorsements.`);
 {const ba=balRoute(k);if(ba.route=="fee")o.push(`Filing fee: ${balMon(ba.fee)}, paid from your campaign funds the moment you file${ba.short>0?` (you have ${balMon(Math.max(0,G.cash))}, so your party committee covers ${balMon(ba.short)})`:""}. It is not refunded if you withdraw.`);else if(ba.route=="petition")o.push("Your candidate petition qualifies you; no filing fee is due.")}
 o.push(`Campaigning takes schedule slots away from your office${k=="seat"?"":"; absences are noticed at home"}.`);if(k!="seat")o.push(`Money matters: a modest advertising buy for this race costs about ${mny(Math.round(TIERS[0]*UNT(k,G.home)),k)}.`);
 return o}
// The office brief (and the declare/confirm step) is rendered below the race cards, often a screen or more below the card just clicked.
// Bring it into view so the click visibly does something, and give keyboard focus back: the re-render replaces the clicked button, which
// used to drop focus to the top of the page. Selecting moves it to the office brief heading and asking to the confirmation heading, so the next Tab reaches the actions.
function cdReveal(ask){if(typeof setTimeout!=="function"||typeof document==="undefined")return;setTimeout(()=>{
 const c=document.querySelector(".el-confirm, [data-office-confirm]"),e=c||document.querySelector(".el-detail, [data-office-brief]");
 if(e&&e.scrollIntoView)e.scrollIntoView({block:"start",behavior:"instant"});
 const t=ask&&c?c.querySelector("h3"):document.getElementById("el-detail-title");
 if(t&&t.focus){if(t.tagName!=="BUTTON"&&!t.hasAttribute("tabindex"))t.setAttribute("tabindex","-1");t.focus({preventScroll:true})}},0)}
function cdSel(k){CD.sel=k;CD.ask=null;render();cdReveal(false)}
function cdAsk(k){CD.sel=k;CD.ask=k;render();cdReveal(true)}
function cdCancel(){CD.ask=null;render()}
function cdFile(k){CD.ask=null;setRun(k)}
// the declared-candidate card is where a player looks for the campaign; bring the campaign tools into view instead of saying "below"
// Review links navigate to a visible, keyboard-focusable destination rather than
// silently rerendering the same screen. This never spends gameplay resources.
function revealWorkspaceSection(id){
 if(typeof document==="undefined"||!document.getElementById)return false;
 const e=document.getElementById(id);if(!e)return false;
 const prior=document.querySelector(".workspace-destination");if(prior)prior.classList.remove("workspace-destination");
 e.classList.add("workspace-destination");
 const heading=e.querySelector("h3,h2")||e;
 if(!heading.hasAttribute("tabindex"))heading.setAttribute("tabindex","-1");
 if(heading.focus)heading.focus({preventScroll:true});
 if(e.scrollIntoView)e.scrollIntoView({block:"start",behavior:"instant"});
 return true;
}
function jumpCamp(){tab="Elections";render();if(typeof setTimeout==="function")setTimeout(()=>{revealWorkspaceSection("campaign")},0)}
// exploratory step: spend a schedule slot sounding out your party's leaders. Their answers come from their real relationship with you.
function sound(k){const nx=NEXTY();if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 const L=CHALL.map(c=>G.ld[c]).filter(Boolean).map(l=>who(l.maj==G.me.p?l.lead:l.min)).filter(m=>m&&!m.P);if(!L.length){msg="There are no party leaders to ask.";return render()}
 G.cap--;const rep=L.map(m=>({id:m.id,nm:m.nm,t:(m.rel||0)>=8?"would back you":(m.rel||0)>=3?"is open to it":(m.rel||0)>=0?"is reserved":"would oppose you"}));
 G.exp={k,yr:nx,q:G.n.q,rep};msg=`You sounded out ${rep.length} party leader${rep.length==1?"":"s"}.`;render()}
// A missing petition is not a legal bar: say what is missing and that collecting it is the next step, or a first-time
// candidate reads "Barred by law" on the one office they can actually win.
function candCard(k,nx){const a=avail(k,nx),lg=legal(k),v=viab(k),o=officeFor(k),sel=CD.sel==k,
 // A filed campaign that ended in a lost primary is not a live candidacy, and offering ballot access there would be false.
 over=!!(G.camp&&!G.camp.dead&&G.camp.k==k&&!inRace(G.camp)),
 run=G.run==k&&a.ok&&!!(G.camp&&!G.camp.dead&&G.camp.k==k&&inRace(G.camp)),bar=eligP(balKey(k)),ballot=lg.ok||bar?null:balRoute(k),
 reason=over?`You lost the ${PN(G.me.p)} primary${G.camp.nom[G.me.p]?`; ${G.camp.nom[G.me.p].nm} is the nominee`:""}.`:ballot&&ballot.b.sig&&!ballot.b.fee?`${ballot.have} of ${ballot.b.sig} signatures. Open this office to collect them.`:lg.bar,
 tag=over?["Not on the ballot","off"]:!a.ok?["Not on the ballot","off"]:ballot?[ballot.b.sig?(ballot.b.fee?"Ballot access needed":"Signatures needed"):"Filing fee needed","sig"]:bar?["Barred by law","bar"]:run?["Running","run"]:[v.lbl,v.s>=.65?"run":"off"];
 return`<button class="k s cdc${sel?" on":""}" onclick="cdSel('${k}')" aria-pressed="${sel}" data-availability="${!a.ok||over?"off-cycle":!lg.ok?"ineligible":run?"running":"eligible"}"><b>${esc(o.t)}</b><span class="tag candidacy-status st-${tag[1]}">${esc(tag[0])}</span><small class="m">${esc(calTerm(G.home,k)||o.term)} · ${esc(o.el)}</small>${!a.ok||!lg.ok||over?`<small class="candidacy-reason">${esc(!a.ok&&!over?a.why:reason)}</small>`:""}</button>`}
function detailH(k,nx){const o=officeFor(k),a=avail(k,nx),lg=legal(k),v=viab(k),inc=incOf(k,nx),fld=fieldOf(k,nx),X=G.exp&&G.exp.k==k&&G.exp.yr==nx?G.exp:null,open=filingOpen(),run=G.run==k,
 // A filed campaign that is no longer live (a lost primary) is not a candidacy: the card must say so, not offer a declaration.
 live=!!(G.camp&&!G.camp.dead&&G.camp.k==k&&inRace(G.camp)),over=!!(G.camp&&!G.camp.dead&&G.camp.k==k&&!inRace(G.camp));
 const ck=i=>`<div class="n"><small class="${i.ok?"up":"dn"}">${i.ok?"✓":"✗"}</small> ${esc(i.t)} <small class="m">${i.need?`${esc(String(i.have))} / ${esc(String(i.need))}`:esc(String(i.have))}${i.note?" — "+esc(i.note):""}</small></div>`;
 const openSeat=!!(inc&&!inc.P&&k=="seat"&&!willRun(inc,"seat",nx,G.home));
 const who2=inc?`${inc===G.me?"You":esc(inc.nm)} ${inc===G.me?"":`<small class="m">(${esc(PN(inc.p))}${inc.yrs!=null?`, ${inc.yrs} year${inc.yrs==1?"":"s"} in office`:""})</small>`}${openSeat?` <small class="m">· not seeking re-election, so the seat is open</small>`:""}`:`<small class="m">No sitting incumbent; ${k=="seat"?"the seat is open or contested":"an open race"}.</small>`;
 const nxy=calOn()&&(!a.ok||over)?(over?nextBallotYr(k):calNext(k)):null,dates=(!a.ok||over)&&nxy?`<div class="n"><b>Next election for this office:</b> ${esc(elDay(nxy))}</div>`:k=="seat"&&G.off>=0&&!a.ok?"":`<div class="n"><b>Filing:</b> ${filingOpen()?`open until ${filTxt(G.home,nx)}`:`<span class="dn">closed — it ended ${filTxt(G.home,nx)}</span>`}</div><div class="n"><b>Primary:</b> ${priTxt(G.home,nx)} <small class="m">· Debates: third quarter</small></div><div class="n"><b>General election:</b> ${esc(elDay(nx))}</div>`;
 let act="";
 if(over){const nom=G.camp.nom[G.me.p],nxo=calOn()?nextBallotYr(k):null;
  act=`<p class="m"><b>Your campaign for this office is over.</b> ${G.camp.out=="primary"?`You lost the ${PN(G.me.p)} primary, so you are not on the November ballot${nom?`; ${esc(nom.nm)} is the party’s nominee`:""}.`:"You are not on this election’s ballot."}</p><p class="m">${G.off>=0?`You keep your ${esc(OFFN())} seat.`:"You hold no office."} The campaign tools are closed for this race${nxo?`; this office is next on the ballot in ${nxo}`:""}. Use the rest of the year for your record and relationships.</p>`}
 else if(!a.ok)act=`<p class="m">${esc(a.why)} Nothing to declare for this office this cycle.</p>`;
 else if(!lg.ok){const ballot=!open||eligP(balKey(k))?null:balRoute(k);
  act=`<p class="m"><b>You cannot run:</b> ${esc(lg.bar)}.</p>`;
  if(ballot)act+=`<p>${ballot.b.sig?`<button onclick="balDrive('${k}')">Collect petition signatures <small>(1 slot)</small></button> `:""}${ballot.b.fee?`<button class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>`:""}</p>`;
 }
 else if(live)act=`<p class="m"><b>${k=="seat"&&G.off>=0?"You are defending your seat.":"You are a declared candidate."}</b> Campaigning, ads, field work, town halls and endorsements are on this tab, below the race cards.</p><p><button onclick="jumpCamp()">Open the campaign</button> <button class="s" onclick="fund()">Raise money <small>(1 slot)</small></button></p>`;
 else if(!open&&k!=G.run)act=`<p class="m">The filing deadline has passed for this year’s election.</p>`;
 else if(CD.ask==k)act=`<div class="c" data-office-confirm style="background:var(--p2);margin:8px 0"><h3>${ic("ballot",14)} Declaring for ${esc(o.t)}</h3>${consequences(k).map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}<p><button onclick="cdFile('${k}')">File as a candidate</button> <button class="s" onclick="cdCancel()">Not yet</button></p></div>`;
 else act=`<p><button onclick="cdAsk('${k}')">${k=="seat"&&G.off>=0?"Seek re-election":"Declare candidacy"}…</button> ${k!="seat"?`<button class="s" onclick="sound('${k}')">Sound out party leaders <small>(1 slot)</small></button> <button class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>`:""}</p>`;
 return`<div class="c" data-office-brief><h3 id="el-detail-title">${esc(o.t)} <small class="m">${esc(calTerm(G.home,k)||o.term)}</small></h3><p class="m">${esc(a.why)}</p>
 <div class="cols"><div><h3 class="ch">What the office does</h3>${o.pw.map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}<h3 class="ch" style="margin-top:12px">Legal eligibility <small class="m">(not a measure of ability)</small></h3>${lg.items.map(ck).join("")}<small class="m">${esc(o.law)}</small></div>
 <div><h3 class="ch">Political viability: <b>${esc(v.lbl)}</b></h3>${v.items.length?v.items.map(i=>`<div class="n"><small class="${i.fr>=1?"up":"dn"}">${i.fr>=1?"✓":"○"}</small> ${esc(i.t)} <small class="m">${i.need?`${esc(String(i.have))} / ${esc(String(i.need))}`:esc(String(i.have))}</small></div>`).join("")+`<small class="m">Nothing here is required. Experience, recognition, money and endorsements decide how voters see you, and a thin record makes the race uphill.</small>`+viabAdviceH(k,"m"):`<small class="m">${k=="seat"?"Incumbency and your record carry into the race.":""}</small>`}
 <h3 class="ch" style="margin-top:12px">The race</h3><div class="n"><b>Constituency:</b> ${esc(distOf(k,nx))}</div>${a.ok?(()=>{const o=outlookOf(k,nx);return`<div class="n"><b>Outlook:</b> <span class="candidacy-outlook">${esc(o.lbl)}</span> <small class="m">— ${esc(o.why.join("; "))}.</small></div>`})():""}<div class="n"><b>Incumbent:</b> ${who2}</div>${inc&&!inc.P&&inc.p==G.me.p&&G.off<0?`<div class="n"><b>First contest:</b> the ${esc(PN(G.me.p))} primary. That seat is held by a member of your own party, so the incumbent is your first opponent; incumbency, name recognition and organization decide it, not a general-election poll.</div>`:""}${fld.length?`<div class="n"><b>${G.camp&&G.camp.k==k&&G.camp.yr==nx&&!G.camp.dead?"Current opponents":"Potential opponents"}:</b> ${fld.map(x=>`${esc(x.nm)} <small class="m">(${esc(x.p)})</small>`).join(", ")}</div>`:`<div class="n"><b>Rivals:</b> <small class="m">${k=="gov"||k=="pres"?"No one has said anything yet.":"No named challengers are known yet."}</small></div>`}
 <h3 class="ch" style="margin-top:12px">Calendar</h3>${dates}</div></div>
 ${X?`<h3 class="ch">What party leaders told you <small class="m">(${esc(qlab(X.q))})</small></h3>${X.rep.map(r=>`<div class="n"><b>${esc(r.nm)}</b> ${esc(r.t)}.</div>`).join("")}`:""}
 ${act}</div>`}
// Once a campaign is live the office ladder is history: the player needs the race, not seven more ways to file.
// "Exploring another office" reopens it; nothing is hidden permanently.
function filedH(nx){const C=G.camp,k=C?contestOffice(C):G.run&&OFC[G.run]?G.run:"seat";
 // The card tracks the race, not the filing. A lost primary leaves the campaign object alive until November, but the
 // player is no longer a candidate: saying "On the ballot" there was simply false, and "Withdraw" withdrew nothing.
 if(C&&!C.dead&&!inRace(C)){const nom=C.nom[G.me.p],prim=C.out=="primary",nxo=calOn()?nextBallotYr(k):null;
  return`<div class="c"><h3>${ic("ballot",14)} ${prim?"Not on the November ballot":`Campaign over: ${esc(OFC[k].t)}`}</h3><p class="m" style="margin-top:0">${prim?`You lost the ${PN(G.me.p)} primary for ${esc(kn(k))}.`:`You are not a candidate for ${esc(kn(k))} in the ${nx} election.`}${nom?` ${esc(nom.nm)} is the ${PN(G.me.p)} nominee.`:""} You are not on the ballot, so the campaign tools are closed.</p>
  <p class="m" style="margin:0"><button class="s" onclick="cdOpen()">Explore another office</button></p><p class="m" style="margin:6px 0 0">${G.off>=0?`You keep your ${esc(OFFN())} seat.`:"You hold no office."} ${prim?"The primary result is on your record; your relationships and name recognition carry into the next race.":"Your record and relationships carry into the next campaign."}${nxo?` This office is next on the ballot in ${nxo}.`:""}</p></div>`}
 const heldKind={0:"seat",3:"ss",1:"gov",2:"pres",4:"ush",5:"uss"}[G.off];
 if(C&&!C.dead&&inRace(C)&&!C.fl&&C.yr===nx&&k===heldKind) return `<div class="c"><h3>${ic("ballot",14)} Re-election campaign open: ${esc(OFC[k].t)}</h3><p class="m" style="margin-top:0">Your seat is on the ${nx} ballot. ${balRoute(C.k).ok?"You qualify for automatic filing at the deadline.":"You still need to qualify before the filing deadline."}</p>
 <p class="m" style="margin:0"><button class="s" onclick="cdOpen()">Exploring another office</button> <button class="s" onclick="cdAsk('none')">Withdraw from the race</button></p><p class="m" style="margin:6px 0 0">Withdrawing records that you will not seek re-election and ends this campaign.</p></div>`;
 return `<div class="c"><h3>${ic("ballot",14)} On the ballot: ${esc(OFC[k].t)}</h3><p class="m" style="margin-top:0">You filed for the ${nx} election. ${C&&C.dead?"The race is over; your record and relationships carry forward.":"Filing is behind you; the campaign below decides the result."}</p>
 <p class="m" style="margin:0"><button class="s" onclick="cdOpen()">Exploring another office</button> ${C&&!C.dead?`<button class="s" onclick="cdAsk('none')">Withdraw from the race</button>`:""}</p>${C&&!C.dead?`<p class="m" style="margin:6px 0 0">Setting aside your filed campaign for the ${esc(kn(k))} ends this race; petition signatures and any filing fee are not returned.</p>`:""}</div>`}
function cdOpen(){CD.open=!CD.open;render()}
function cdView(){const nx=NEXTY();if(!CD.sel||!OFC[CD.sel])CD.sel=G.run&&G.run!="none"?G.run:G.off==2?"pres":G.off==1?"gov":"seat";
 const dec=G.off>=0&&G.me.nr,C=G.camp&&!G.camp.dead?G.camp:null,
 // A campaign that ended in a lost primary has nothing left to withdraw, and a sit-out card would record a decision
 // about the *next* election that the player did not make. Neither card is offered once the race is over.
 outC=!!(C&&!inRace(C)),
 none=outC?"":`<button class="k s cdc${G.run=="none"||dec?" on":""}" onclick="cdAsk('none')" style="text-align:left"><b>${G.off>=0?"Not seeking re-election":G.run=="none"?"Not running":"Withdraw from the race"}</b> <span class="tag" style="color:var(--mu)">${G.run=="none"||dec?"Your decision":C?"Withdraw":"Sit out"}</span><small class="m" style="display:block">${dec?`Decided in ${esc(qlab(G.me.nr.q))}: you will not run in ${G.me.nr.yr}.`:C?`Setting aside your filed campaign for the ${esc(kn(contestOffice(C)))}.`:"Build your record and relationships instead."}</small></button>`;
 const conf=CD.ask=="none"?`<div class="c" style="background:var(--p2)"><h3>${ic("ballot",14)} Sitting out the ${G.off>=0?seatYr():nx} election</h3>${consequences("none").map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}<p><button onclick="cdFile('none')">${C?"Withdraw and sit out":"Confirm"}</button> <button class="s" onclick="cdCancel()">Not yet</button></p></div>`:"";
 if(G.camp&&!G.camp.dead&&!CD.open)return filedH(nx)+conf;
 return`<div class="c"><h3>${ic("ballot",14)} The ${nx} election</h3><p class="m">Choose a path. You may explore offices freely. Eligibility, election timing and filing deadlines govern declaration; how far you get depends on the campaign you build.</p>
 ${calOn()?`<p class="m"><small>${esc(calNote(G.home))}</small></p>`:""}
 <div class="g candidacy-grid">${CDO.map(k=>candCard(k,nx)).join("")}${none}</div>${G.camp&&!G.camp.dead?outC?`<p class="m" style="margin:10px 0 0">Your campaign for the ${esc(kn(contestOffice(C)))} is over; you are not on the November ballot. Your record and relationships carry into the next race.</p>`:`<p class="m" style="margin:10px 0 0"><button class="s" onclick="cdOpen()">Back to the campaign</button> Your filed campaign is still running.</p>`:""}</div>${conf}${detailH(CD.sel,nx)}`}

// The first-day card is long and its "Continue to your desk" / "Close briefing" buttons sit far down the page. Closing it shrinks the page
// but the render keeps the old scroll offset, so a new player landed about 500 px down the Office screen, past their own header and desk.
// Return to the top when the card is dismissed. Presentation only.
if(typeof document!=="undefined"&&document.addEventListener&&!window.__ch153Briefing){window.__ch153Briefing=1;
 document.addEventListener("click",e=>{const b=e.target&&e.target.closest?e.target.closest("button"):null;
  if(!b||!/^\s*(Continue to your desk|Close briefing)\s*$/.test(b.textContent))return;
  setTimeout(()=>{const m=document.querySelector(".main");if(m&&m.scrollTo)m.scrollTo(0,0)},0)})}
