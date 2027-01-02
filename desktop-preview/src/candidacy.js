"use strict";
// Candidacy (M16): offices are pathways. Legal eligibility (Constitution, statute, term limits) is kept apart from political viability (what voters and your party see),
// and a campaign begins with a deliberate declaration that states what it will cost you. Inexperience lowers viability; it never locks a legally eligible person out.
// The legal line of a state office, for the home state: the age the state sets, and the governor's term limit.
const stLaw=k=>{const st=typeof G!=="undefined"&&G&&G.home,age=MINAGE[k],who=st?sn(st)+" law":"State law";
 if(k!=="gov")return`${who}: minimum age ${age}; resident of the state and district.${st&&plMin(k)<age?` You may run at ${plMin(k)}, because this career began under the game’s earlier rule.`:""}`;
 const n=st?govCap(st):2;return`${who}: minimum age ${age}; `+(n>=99?"no limit on terms.":st&&govLife(st)?"two terms in a lifetime.":n===1?"no two terms in a row.":"no more than two terms in a row.")};
const OFC={
 seat:{t:"State legislative seat",term:"Two-year term",el:"One legislative district",pw:["Vote on state law and the state budget.","Sit on committees, file bills and serve your district.","Confirm or override the governor through the chamber."],get law(){return stLaw("seat")}},
 ss:{t:"State Senate",term:"Four-year term",el:"One Senate district, larger than a House district",pw:["Vote on state law, the budget and gubernatorial appointments.","Longer terms and a smaller chamber give each member more influence.","Often the step before Congress or a statewide race."],get law(){return stLaw("ss")}},
 ush:{t:"U.S. House",term:"Two-year term",el:"One congressional district",pw:["Vote on federal taxes, spending, tariffs and war powers.","Originate revenue bills; impeach federal officials.","Run every two years, so campaigning never stops."],law:"Article I, Section 2: at least 25 years old when sworn in, a citizen for seven years, an inhabitant of the state."},
 uss:{t:"U.S. Senate",term:"Six-year term",el:"The whole state",pw:["Vote on federal law, treaties and the budget.","Confirm Cabinet officers, judges and ambassadors; try impeachments.","One of two senators for the state; a statewide profile is expected."],law:"Article I, Section 3: at least 30 years old when sworn in, a citizen for nine years, an inhabitant of the state."},
 gov:{t:"Governor",term:"Four-year term",el:"The whole state",pw:["Sign or veto state bills; propose the budget.","Issue executive orders and run the state agencies.","Appoint state officials and, with the legislature, shape the courts."],get law(){return stLaw("gov")}},
 pres:{t:"President",term:"Four-year term",el:"The nation, through the Electoral College (270 of 538 to win)",pw:["Sign or veto federal law and issue executive orders.","Lead the executive branch, nominate Cabinet officers and judges.","Command the armed forces and conduct foreign policy."],law:"Article II, Section 1, and the Twenty-Second Amendment: natural-born citizen, at least 35 years old, 14 years a resident, no more than two elected terms."}};
// the incumbent whose seat class decides whether a district seat is up (staggered chambers), without creating anyone
const calSeatM=(k,nx)=>{try{return(k=="ss"?raceSeat("ss",nx):incOf("seat",nx))||{id:0}}catch(e){return{id:0}}};
const CDO=["seat","ss","ush","uss","gov","pres"],cdLean=x=>x>.5?"D+"+Math.round(x):x<-.5?"R+"+Math.round(-x):"even";
let CD={sel:null,ask:null,open:false};
// the November general election: the Tuesday after the first Monday
function elDay(yr,plus){const d=new Date(Date.UTC(yr,10,1));while(d.getUTCDay()!=1)d.setUTCDate(d.getUTCDate()+1);d.setUTCDate(d.getUTCDate()+1+(plus||0));return`${d.getUTCMonth()==11?"December":"November"} ${d.getUTCDate()}, ${yr}`}
// is there a race for this office in the coming election, and can the player stand in it from where they sit?
function avail(k,nx){const c=pch(),o=G.off;
 if(k=="seat"){if(o==1||o==2)return{ok:0,why:`Not while you are ${o==2?"President":"governor"}.`};if(!c&&!seatUpC(G.home,"SH",nx,calSeatM("seat",nx)))return{ok:0,why:`No seat in your district is on the ballot in ${nx}. The next election for this seat is ${calNext("seat",calSeatM("seat",nx))||"later"}.`};if(c=="SH"&&!seatUpC(G.home,"SH",nx,G.me))return{ok:0,why:`Your seat is not on the ballot in ${nx}. In ${sn(G.home)} it carries a ${(calTerm(G.home,"seat")||"two-year term").toLowerCase()} and is next up in ${calNext("seat")||"a later year"}.`};if(!c)return{ok:1,why:G.me.cit&&!G.me.held?"You hold no office. Any resident who meets the legal requirements may file for the legislative seat in their district.":"You are between offices and may seek a legislative seat."};if(c=="SS"&&!seatUpC(G.home,"SS",nx,G.me))return{ok:0,why:`Your State Senate seat is not on the ballot in ${nx}; it is next up in ${calNext("ss")||"a later year"}.`};if(c=="USH"&&nx%2!=0)return{ok:0,why:"Your U.S. House seat is not on the ballot in an odd-numbered year. House elections are held in even-numbered years."};if(c=="USS"&&!G.USS.find(m=>m.P&&m.cls==clsOf(nx)))return{ok:0,why:"Your Senate seat is not on the ballot this cycle."};return{ok:1,why:"Your own seat is on the ballot."}}
 if(k=="ss"){if(!G.sen.length)return{ok:0,why:"Your state has no separate Senate seat to seek."};if(!seatUpC(G.home,"SS",nx,calSeatM("ss",nx)))return{ok:0,why:`State Senate seats in ${sn(G.home)} are not on the ballot in ${nx}; the next election is ${calNext("ss",calSeatM("ss",nx))||"later"}.`};if(!G.sen.length)return{ok:0,why:"Your state has no separate Senate seat to seek."};if(c&&c!="SH")return{ok:0,why:"You already sit in a higher chamber."};if(o==1||o==2)return{ok:0,why:`Not while you are ${o==2?"President":"governor"}.`};return{ok:1,why:"Seats are on the ballot this year."}}
 if(k=="ush"){if(nx%2!=0)return{ok:0,why:"House elections are held in even-numbered years."};if(c&&c!="SH"&&c!="SS")return{ok:0,why:"You already sit in Congress."};if(o==1||o==2)return{ok:0,why:`Not while you are ${o==2?"President":"governor"}.`};return{ok:1,why:"All House seats are on the ballot."}}
 if(k=="uss"){if(!raceSeat("uss",nx))return{ok:0,why:"Neither of your state’s Senate seats is up this cycle."};if(c=="USS")return{ok:0,why:"You already sit in the Senate."};if(o==2)return{ok:0,why:"You are President."};return{ok:1,why:"One of your state’s two Senate seats is on the ballot."}}
 if(k=="gov"){if(!govUpC(G.home,nx))return{ok:0,why:`${sn(G.home)} elects its governor in ${calNext("gov")||"a later year"}, not in ${nx}.`};return{ok:1,why:govRest(G.home,nx)?"The governorship is on the ballot early, for the rest of the current term.":"The governorship is on the ballot."}}
 if(k=="pres"){if(nx%4!=0)return{ok:0,why:"Presidents are elected in years divisible by four."};return{ok:1,why:"The presidency is on the ballot."}}
 return{ok:1,why:""}}
// How the player gets onto the ballot for office k.
// Established candidates (they hold the office, have filed for it before, or are former state legislators seeking the state House) pay the filing fee from
// campaign funds, and the state party committee covers any shortfall. Everyone else, including a sitting official seeking a higher office for the first time,
// qualifies on their own: with their own candidate petition or by paying the fee out of their own campaign funds. Independents never receive party money,
// whatever their record. Nothing here depends on how much the candidate has achieved.
const balFor=k=>({seat:"a seat in the state legislature",ss:"the State Senate",ush:"the U.S. House",uss:"the U.S. Senate",gov:"governor",pres:"President"})[k]; // the office after "file for" or "the ballot for"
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
 if(!b.sig&&!(b.fee>0))return R({ok:true,route:"none"});
 if(!est){if(b.sig&&have>=b.sig)return R({ok:true,route:"petition"});if(b.fee>0&&fundsAvail(key)>=b.fee)return R({ok:true,route:"fee",fee:b.fee});return R({ok:false,route:null,fee:b.fee})}
 if(b.fee>0){const short=Math.max(0,b.fee-Math.max(0,fundsAvail(key)));
  // Independent incumbents cannot draw party funds, but the statutory petition alternative is still available.
  if(ind&&short>0&&b.sig>0&&have>=b.sig)return R({ok:true,route:"petition"});
  return R({ok:!ind||!short,route:"fee",fee:b.fee,short})}
 return R({ok:true,route:b.sig?(ind?"staff":"party"):"none"})}
// the moment of filing: the fee leaves the campaign account (and only that account); a petition costs nothing here
function balFile(C){if(!C||C.fl||C.dead)return false;const r=balRoute(C.k,false);if(!r.ok)return false;C.fl=1;C.how=r.route;C.fee=0;C.pty=0;G.me.fld=G.me.fld||{};G.me.fld[r.key]=1;
 if(r.route=="fee"){const pay=Math.min(Math.max(0,G.cr),r.fee);G.cr=Math.max(0,G.cr-pay);C.fee=pay;C.pty=r.est&&!r.ind?Math.max(0,r.fee-pay):0;C.log&&C.log.unshift({q:G.n.q,t:C.pty>0&&!(pay>0)?`you file for ${kn(balKey(C.k))}; your party committee pays the ${balMon(C.pty)} filing fee`:C.pty>0?`you file for ${kn(balKey(C.k))}: ${balMon(pay)} filing fee paid from your campaign funds, ${balMon(C.pty)} covered by your party committee`:`you file for ${kn(balKey(C.k))} and pay the ${balMon(pay)} filing fee`})}
 else if(r.route=="petition"&&C.log)C.log.unshift({q:G.n.q,t:`you file for ${kn(balKey(C.k))} with ${r.have} valid petition signatures`});
 else if(C.log)C.log.unshift({q:G.n.q,t:`you file for ${kn(balKey(C.k))}`});
 return true}
// an automatic campaign (an incumbent's default run for re-election) is filed when the filing period closes; if the candidate cannot qualify, the filing deadline is missed
function balDeadline(C){if(balFile(C))return;C.dead=1;G.me.nr={yr:C.yr,q:G.n.q,missed:1};campStaffEnd();G.camp=null;post("camp",{key:"miss"+C.yr,sub:"info",t:"You missed the filing deadline",body:`You did not qualify for the ballot for ${balFor(balKey(C.k))} before the filing period closed.${filWhy(G.home,C.yr)} ${balText(balKey(C.k))}. You can try again at the next election.`,why:"Ballot access is decided by the filing deadline, not by how well you were polling. Nothing is lost except the chance to run this time.",opts:[{id:"ok",l:"Noted"}]});news("Filing deadline passes",`${G.me.nm} did not file for ${balFor(balKey(C.k))} in ${C.yr}.`)}
// signatures for a candidate petition: one slot of door-to-door and desk work; staff and name recognition make a slot go further
// A citizen collecting for their own State House seat drives the same count Elections shows,
// so there is one implementation of the petition work instead of two counters.
// A statewide or large-district drive runs through volunteer networks and paid circulators, so one schedule slot collects more names when the state asks for more (docs/research/ballot-access-50-states.md, simplification 3). Capped so no office is trivial.
// What a player needs to know before the deadline: how many names, how fast they come in, and when filing closes. Pure: reads state only.
function balPlan(k){const r=balRoute(k);if(!r||!r.b||!r.b.sig||r.ok)return"";const key=r.key,need=r.b.sig,have=r.have,left=Math.max(0,need-have);
 const pace=Math.max(1,key==="seat"&&typeof grCit==="function"&&grCit()?grFieldMoves()[0].n:Math.round((30+(G.stf||0)*18+(G.me.nid||0)*.5)*balScale(need)*(typeof grRunUp==="function"?grRunUp():1))),slots=Math.ceil(left/pace);
 const yr=NEXTY(),reach=balReach(key,pace,balLeft(yr),G.cap),F=balFirm(k),short=reach<left&&!r.fee&&!r.b.fee,num=x=>x.toLocaleString("en-US"),when=(typeof filTxt==="function"?` Filing closes ${filTxt(G.home,yr,key)}.`:"")+(short&&F?` Your own team would bring in about ${num(reach)} by then if every slot went to it. A petition firm can collect the rest at about $15 a name, ${balMon((left-reach)*FIRM$)} from your campaign funds.`:short?` That cannot be done in time: every slot from now until then would bring in about ${reach} of the ${left} you still need. Signatures do not carry over to the next election, so your slots are better spent elsewhere until then.`:"");
 return`${r.fee||r.b.fee?`You can instead pay the ${balMon(r.b.fee)} filing fee at filing. `:""}Each schedule slot spent collecting brings in about ${pace} valid signatures, so you need about ${nn(slots,"slot")} in all.${balVol(key)&&filingLeft()!==0?` Once you have started collecting, your volunteers and staff add about ${balVol(key)} more each quarter on their own.`:""}${F&&!short?` A petition firm can also collect them for about $15 each, paid from your campaign funds.`:""}${when}`}
// Signatures still within reach before filing closes: every slot of this quarter and of the `left` quarters after it, and the volunteers who join once collecting has begun. Pure.
function balReach(key,pace,left,now=slotMax()){return now*pace+Math.max(0,left)*(slotMax()*pace+balVol(key))}
const balPace=need=>Math.max(1,Math.round((30+(G.stf||0)*18+(G.me.nid||0)*.5)*balScale(need)*(typeof grRunUp==="function"?grRunUp():1)));
const balLeft=yr=>filQ(G.home,yr)-(G.n.q-(yr-2027)*4); // whole quarters after this one in which filing is still open
const balScale=sig=>Math.min(75,Math.max(1,sig/400));
// Volunteers and staff collect names between the player's own drives (a real candidate does not gather 10,000 signatures alone). Per quarter a base of local supporters (60),
// the organization built so far (3 per point, `oo().org`) and each staff member (30) bring in names, scaled like a drive by the size of the requirement.
// Only for the office the player has begun collecting for (`G.me.ptk`, set by their first drive; an optional saved field), while filing is open and the petition is not yet complete or filed.
function balVol(key){const b=balOf(G.home,key);if(!b.sig)return 0;const org=typeof oo==="function"?(oo().org||0):0;return Math.round((60+org*3+(G.stf||0)*30)*balScale(b.sig))}
// `pt` counts presidential terms won. Petition drives once stored their office in the same field, which stopped the turn after a presidential win. Saves from then may hold "gov" (a drive,
// which also wiped any earlier count, so a former or sitting president reads as one term), "gov1" (a drive, then one win) or "gov11" (two wins): each win added one "1".
const presTerms=m=>typeof m.pt==="string"?(m.pt.match(/1*$/)[0].length||((m.hi||0)>=3||m===G.me&&G.off===2?1:0)):m.pt||0;
const petKey=me=>me.ptk||(typeof me.pt==="string"&&OFC[me.pt]?me.pt:null);
// Signatures count only for the next election of that office, and the count is wiped after each election, so nothing is collected for an office that is not on the next ballot.
const balUp=k=>{const nx=NEXTY(),a=avail(k,nx);return a.ok||!/not on the ballot|in even-numbered|elects its governor in|is up this cycle/.test(a.why)?"":a.why};
// A paid petition firm, for every office above a state House seat (a citizen seeking a House seat has one of their own, grassroots.js). States may not forbid paying circulators (Meyer v. Grant, 486 U.S. 414, 1988).
// Price: $15 for each signature the state asks for, the 2024 average for ballot measures ($14.87, Ballotpedia News). Paid from campaign funds, as many names as the money buys (docs/research/ballot-access-50-states.md).
const FIRM$=.015;
function balFirm(k){const key=balKey(k),b=balOf(G.home,key);if(!b.sig||key==="seat"||key==="pres"||!filingOpen()||balUp(k)||balRoute(k).route==="filed")return null;const left=b.sig-petHave(key);if(left<1)return null;
 const can=Math.floor(Math.max(0,G.cr||0)/FIRM$+1e-6),n=Math.min(left,can);return{key,left,n,cost:n*FIRM$,all:left*FIRM$,ok:n>=Math.min(left,100)}}
function balHire(k){const f=balFirm(k);if(!f){msg="No petition firm can help with this office now.";return render()}if(!f.ok){msg=`A petition firm asks about $15 a signature: ${balMon(f.all)} for the ${f.left.toLocaleString("en-US")} you still need. Raise money first.`;return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 G.cap--;G.cr=Math.max(0,G.cr-f.cost);if(typeof G.me.pt==="string")G.me.pt=presTerms(G.me);G.me.ptk=f.key;G.me.pet=G.me.pet||{};G.me.pet[f.key]=(G.me.pet[f.key]||0)+f.n;
 msg=`The petition firm collected ${f.n.toLocaleString("en-US")} valid signatures for ${balMon(f.cost)} (${petHave(f.key).toLocaleString("en-US")} of ${balOf(G.home,f.key).sig.toLocaleString("en-US")}).`;render()}
function balFirmH(k){const f=balFirm(k);return f?`<button type="button" class="s" onclick="balHire('${k}')" ${f.ok&&G.cap>0?"":"disabled"}>Hire a petition firm <small>(${f.ok?`${f.n.toLocaleString("en-US")} signatures for ${balMon(f.cost)}, 1 slot`:`${balMon(f.all)} for the rest`})</small></button> `:""}
function balVolTick(){const key=G.me&&petKey(G.me);if(!key||key==="pres"||key==="seat"&&typeof grCit==="function"&&grCit())return;const k=key,b=balOf(G.home,key);if(!b.sig||!filingOpen()||balUp(k))return;
 const r=balRoute(k);if(r.route==="filed")return;if(petHave(key)>=b.sig)return;
 const n=balVol(key);if(n<1)return;if(key==="seat"){G.me.gr=G.me.gr||{sig:0};G.me.gr.sig=(G.me.gr.sig||0)+n}else{G.me.pet=G.me.pet||{};G.me.pet[key]=(G.me.pet[key]||0)+n}
 if(typeof post==="function")post("camp",{key:"vol"+G.n.q+key,sub:"info",t:"Volunteers collected petition signatures",body:`Your volunteers and staff gathered about ${n} valid signatures for the ${officeFor(k).t} petition this quarter (${petHave(key)} of ${b.sig}).`});if(typeof runFresh==="function")runFresh()}
function balDrive(k){k=k||CD.sel||"seat";const key=balKey(k);if(key==="seat"&&typeof grCit==="function"&&grCit())return grPetition("walk");const b=balOf(G.home,key);if(!b.sig){msg="This office takes a filing fee, not signatures.";return render()}
 if(balUp(k)){msg=`${balUp(k)} Signatures count only for the election they are collected for.`;return render()}
 // Do not spend a schedule slot on a closed or already-qualified petition drive.
 if(!filingOpen()){msg="The filing period is closed.";return render()}
 if(balRoute(k).route==="filed"){msg="Your filing for this election is already recorded.";return render()}
 if(petHave(key)>=b.sig){msg="You already have enough petition signatures.";return render()}
 if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 G.cap--;if(typeof G.me.pt==="string")G.me.pt=presTerms(G.me);G.me.ptk=key;const n=Math.round((30+(G.stf||0)*18+(G.me.nid||0)*.5)*balScale(b.sig)*(typeof grRunUp==="function"?grRunUp():1));if(key=="seat"){G.me.gr=G.me.gr||{sig:0};G.me.gr.sig=(G.me.gr.sig||0)+n}else{G.me.pet=G.me.pet||{};G.me.pet[key]=(G.me.pet[key]||0)+n}
 msg=`Your team collected ${n} valid signatures for the ${officeFor(k).t} petition (${petHave(key)} of ${b.sig}).`;render()}
// legal eligibility only: nothing here depends on how much you have achieved
function legal(k){const it=[],key=k=="seat"?({SS:"ss",USH:"ush",USS:"uss"}[pch()]||k):k,bar=eligP(key),age=ageAt(key),m=plMin(key)||0,ageBar=bar&&/must be/.test(bar);
 it.push({t:`Age ${age}${agIn(key)?" when sworn in":""} (the law asks for ${m})`,have:"",need:"",ok:!ageBar});
 it.push({t:key=="pres"?"Natural-born citizen, 14 years a resident":key=="uss"?"Citizen for nine years, resident of "+sn(G.home):key=="ush"?"Citizen for seven years, resident of "+sn(G.home):"Resident of "+sn(G.home)+" all your life",have:"",need:"",ok:true,note:""});
 if(k=="pres"||k=="gov")it.push({t:bar&&!ageBar?"Term limit":"No term limit reached",have:bar&&!ageBar?"reached":"",need:"",ok:!(bar&&!ageBar),note:bar&&!ageBar?bar:""});
 const ba=balRoute(k);if(ba.route==="filed"){it.push({t:"Ballot access",have:"already filed",need:"",ok:true,note:"Your filing for this election is already recorded; no new fee or petition is required."});return{ok:!bar,bar,perm:!!bar&&eligPerm(key),items:it}}
 if(ba.b&&ba.key!="pres"&&!ba.b.sig&&!(ba.b.fee>0)){it.push({t:"Ballot access",have:"nothing to file",need:"",ok:true,note:`${sn(G.home)} asks a major-party candidate for this office for neither a filing fee nor a petition. You file a declaration of candidacy.`});return{ok:!bar,bar,perm:!!bar&&eligPerm(key),items:it}}
 if(ba.b&&ba.key!="pres"){const t=ba.first?(ba.b.sig&&!ba.b.fee?"Your own petition":ba.b.fee&&!ba.b.sig?"Filing fee":"Ballot access: petition or fee"):ba.b.fee>0?"Filing fee":ba.b.sig?"Candidate petition":"Ballot access";
  if(ba.first||ba.ind)it.push({t,have:ba.b.sig?(ba.b.fee?`${ba.have} signatures, ${balMon(Math.max(0,fundsAvail(ba.key)))} in campaign funds`:String(ba.have)):balMon(Math.max(0,fundsAvail(ba.key)))+" in campaign funds",need:ba.b.sig?`${ba.b.sig} signatures`+(ba.b.fee?` or ${balMon(ba.b.fee)}`:""):balMon(ba.b.fee),ok:ba.ok,note:ba.ok?(ba.route=="petition"?"Your signatures qualify you for the ballot.":`The ${balMon(ba.fee)} fee will be paid from your own campaign funds when you file.`):`${ba.ind?"An independent":"A candidate who does not hold this office"} in ${sn(G.home)} qualifies with ${balText(ba.key)}, on their own.${ba.b.sig?" Names on a community petition do not count; only names on your own candidate petition do.":""}`});
  if(!(ba.first||ba.ind)&&(ba.b.fee>0||ba.b.sig))it.push({t,have:ba.b.fee>0?balMon(Math.max(0,fundsAvail(ba.key)))+" in campaign funds":"party petition",need:ba.b.fee>0?balMon(ba.b.fee):String(ba.b.sig)+" signatures",ok:true,note:ba.b.fee>0?(ba.short>0&&!ba.ind?`Your funds fall short by ${balMon(ba.short)}; your state party committee covers the difference.`:`The ${balMon(ba.fee)} filing fee is paid from your campaign funds when you file.`):(ba.ind?"Your own staff gathers the signatures an incumbent needs.":"Your party organization gathers the signatures for an established candidate.")});
  if(!ba.ok&&!bar)return{ok:false,bar:ba.b.fee&&!ba.b.sig?`you need ${ba.b.v?"":"about "}${balMon(ba.b.fee)} to file for ${({seat:"this office",ss:"State Senate",ush:"the U.S. House",uss:"the U.S. Senate",gov:"governor"})[ba.key]||"this office"}; your campaign has ${balMon(Math.max(0,fundsAvail(ba.key)))}. Raise money first`:"you need "+balText(ba.key)+(ba.b.sig?" and have "+ba.have.toLocaleString("en-US")+" signatures":"")+(ba.b.fee?` (campaign funds: ${balMon(Math.max(0,fundsAvail(ba.key)))})`:""),items:it,sig:ba.b.sig?1:0}}
 return{ok:!bar,bar,perm:!!bar&&eligPerm(key),items:it}}
// political viability: what the electorate and your party will see. Never a lock.
function viab(k){if(k=="seat"&&G.off<0&&G.me.cit&&!G.me.held){const o=oo(),al=ooStand().al,nid=Math.round(G.me.nid!=null?G.me.nid:fame()),it=[{t:"Name recognition (% of voters)",have:nid,need:25},{t:"Volunteer organization",have:Math.round(o.org),need:6},{t:"Party colleagues who back you",have:al,need:3},{t:"Campaign funds (thousands of dollars)",have:Math.round(G.cr),need:10}],fr=it.map(i=>Math.min(1,i.have/i.need)),s=fr.reduce((a,b)=>a+b,0)/fr.length;return{s,lbl:s>=.9?"Strong challenger":s>=.65?"Credible challenger":s>=.4?"Underdog":"Long shot",items:it.map((i,x)=>({...i,fr:fr[x]}))}}
 if(k=="seat"&&G.off<0&&(G.yrs||0)>0){
  // A defeated or retired member is not a newcomer. Voters and party leaders weigh what the record built: recognition that survived the
  // loss, years served, colleagues who still back the member, a record of keeping promises (word() counts only the last six years, so it
  // heals), and money in hand. Each item is capped at its need, and the weakest one limits the score, like every other rung.
  const al=ooStand().al,nid=Math.round(pwNidFor("seat")),wd=Math.round(word()*100),
   it=[{t:"Name recognition (% of voters)",have:nid,need:30},{t:"Years of public service",have:Math.round(G.yrs),need:4},{t:"Party colleagues who back you",have:al,need:3},{t:"Record of keeping your word (%)",have:wd,need:50},{t:"Campaign funds (thousands of dollars)",have:Math.round(G.cr),need:10}],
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
 [/^Laws you got/,"File bills, then work the committee chair and the undecided members until they pass. Each enacted law counts.","Send the legislature a request and win the votes for it. Each one enacted counts."],
 [/^Party colleagues/,"Meet fellow members of your party in the People tab (a meeting takes a schedule slot until they trust you), help with their bills and keep your promises. Each good meeting or kept promise moves a colleague toward backing you."],
 [/^Standing with your party/,"Meet your party's chamber leaders, back their bills and keep your word. Chairing a committee or leading your chamber adds to it."],
 [/^Held higher office/,"Get four laws enacted and build statewide recognition with town halls and press, or win a higher office first."],
 [/^Governor or U\.S\. senator/,"Win a governorship or Senate seat first, or build a national profile."],
 [/^National name/,"Raise your recognition with press, speeches and a record voters have heard of."],
 [/^Name recognition/,"Hold town halls, buy record ads and earn press; recognition builds with each."],
 [/^Campaign funds/,"Use the Raise money action; donors and allies give more as your standing grows."]];
// A requirement's name inside a sentence: only its first letter goes small, so "U.S." keeps its capitals.
const reqSay=t=>String(t).charAt(0).toLowerCase()+String(t).slice(1);
function viabAdvice(k){const v=viab(k),low=(v.items||[]).filter(i=>(i.fr||0)<1).sort((a,b)=>(a.fr||0)-(b.fr||0));if(!low.length)return null;
 const w=low[0],a=VADV.find(x=>x[0].test(w.t));return{item:w.t,have:w.have,need:w.need,text:a?(G.off===1||G.off===2)&&a[2]||a[1]:"Build this up before you declare.",more:low.slice(1).map(i=>i.t)}}
function viabAdviceH(k,cls){const a=viabAdvice(k);return a?`<div class="n"><small class="${cls}"><b>Holding you back: ${esc(a.item)}</b> (${esc(/^Years/.test(a.item)&&+a.have<1?"less than 1 year":String(a.have).replace(/\.0$/,""))}${a.need?" of "+esc(String(a.need)):""}). ${esc(a.text)}${a.more.length?" Also short: "+a.more.map(x=>esc(vName(x))).join(", ")+".":""}</small></div>`:""}
function filingOpen(){const ny=NEXTY();return G.n.q-(ny-2027)*4<=filQ(G.home,ny)}
// The seat this race will actually be run for: buildContest picks it with recruitSeat, so the screen must show the same
// holder (an incumbent, or the member whose retirement leaves the seat open) rather than a different one.
function incOf(k,nx){const s=k=="seat"?(pch()?members(pch()).find(m=>m.P):G.off<0?recruitSeat(G.me,nx):null):k=="gov"?G.gov:k=="pres"?G.prs:raceSeat(k,nx);return s&&s.nm?s:null}
function fieldOf(k,nx){const C=G.camp;if(C&&C.k==k&&C.yr==nx&&!C.dead)return [...new Set([...C.hop.D,...C.hop.R,C.ind].filter(x=>x&&!x.P&&x!==G.me))];if(k!="gov"&&k!="pres")return[];const out=[];for(const p of["D","R"])for(const x of hopefuls(k,p,3,false))if(x!==G.me&&!out.includes(x))out.push(x);return out}
// The U.S. House districts the player could run in for this cycle: open ones first, then the one they live in, then by how the district leans. Pure.
function houseDistricts(nx){const sg=G.me.p==="D"?1:-1,h=homeHD(),cur=raceSeat("ush",nx);return G.USH.filter(m=>m.st===G.home&&!m.P).map(m=>({m,d:m.dist,open:!willRun(m,"ush",nx,G.home),home:m===h,on:m===cur,own:(m.dl||0)*sg})).sort((a,b)=>b.open-a.open||b.home-a.home||b.own-a.own||a.d-b.d)}
function hdPick(d){const nx=NEXTY(),m=G.USH.find(x=>x.st===G.home&&x.dist===d&&!x.P);if(!m||G.camp&&!G.camp.dead&&G.camp.k==="ush"&&inRace(G.camp))return;
 G.me.hdp={yr:nx,st:G.home,d};if(G.cst)delete G.cst[nx+"ush"];render()}
// A district's lean is a two-party margin: a lean of 50 is 75% to 25% (docs/research/moving-up.md).
// A member first elected against the district's lean has votes of their own there (ownPts, congress.js); points of margin, like the lean.
const ownSay=m=>{const o=Math.round(2*Math.abs(ownPts(m,"USH")));return o>=4?` · ${m.nm.split(" ").pop()} runs about ${o} points ahead of the party here`:""};
const leanSay=dl=>Math.abs(dl)<=3?"either party can win here":`${dl>0?"Democrats":"Republicans"} usually win here by about ${Math.round(Math.abs(dl))} points`;
function houseDistrictsH(nx){const L=houseDistricts(nx);if(L.length<2)return"";const row=x=>`<li class="hd-row${x.on?" on":""}"><div><b>District ${x.d} <span>${esc(cdLean(x.m.dl))}</span>${x.open?`<em class="hd-open">Open seat</em>`:""}${x.home?`<em>You live here</em>`:""}</b><small>${esc(x.open?`${x.m.nm} (${x.m.p}) is leaving`:`${x.m.nm} (${x.m.p}) is running again${x.m.p===G.me.p?": you would face them in the primary":""}`)} · ${esc(leanSay(x.m.dl))}${x.open?"":esc(ownSay(x.m))}</small></div><button type="button" class="s" onclick="hdPick(${x.d})" aria-pressed="${x.on}" ${x.on?"disabled":""}>${x.on?"Chosen":"Run here"}</button></li>`,
 first=L.filter((x,i)=>x.open||x.home||x.on||i<4),rest=L.filter(x=>!first.includes(x)),n=L.filter(x=>x.open).length;
 return`<div class="hd-pick"><h3 class="el-subhead">Choose a district<small> · ${n?`${n} open seat${n===1?"":"s"} in ${esc(sn(G.home))}`:`no open seat in ${esc(sn(G.home))} this time`}</small></h3><p class="el-note">You may run anywhere in the state. Outside the district you live in, voters know you half as well, and it costs about ${f1(AWAYPTS)} points in November.</p><ul class="hd-list">${first.map(row).join("")}</ul>${rest.length?`<details class="hd-more"><summary>${rest.length} more district${rest.length===1?"":"s"}</summary><ul class="hd-list">${rest.map(row).join("")}</ul></details>`:""}</div>`}
// Higher offices with no one standing again, from the offices the player could move up to (every open House seat in the state). Pure.
function openSeats(yr){const nx=yr||NEXTY(),me=G.me,out=[];if(!me||G.off===1||G.off===2)return out;const sg=me.p==="D"?1:-1;
 for(const k of["ss","ush","uss","gov"]){let a=false;try{a=runOpts(nx).some(x=>x[0]===k)}catch(e){}if(!a||eligP(k))continue;
  if(k==="ush"){for(const x of houseDistricts(nx))if(x.open)out.push({k,m:x.m,own:x.own,home:x.home,d:x.d});continue}
  const m=incOf(k,nx);if(!m||m.P||willRun(m,k,nx,G.home))continue;out.push({k,m,own:(k==="gov"||k==="uss"?G.S[G.home].lean:m.dl||0)*sg})}return out}
const openTag=(k,nx,c)=>{const n=openSeats(nx).filter(x=>x.k===k).length;return n?`<span class="${c}">${n===1?"Open seat":n+" open seats"}</span> `:""};
// Members who are leaving say so in the spring of the year before the vote, and then they do leave (m.rt, read by willRun and by the chambers' own elections). One note names every such office,
// because an open seat is worth waiting for: sitting members rarely lose (docs/research/moving-up.md).
function openNotice(){if(G.off===1||G.off===2||!G.me||typeof post!=="function")return;const nx=NEXTY();if(G.n.q!==(nx-2027)*4-3)return;const L=openSeats(nx);if(!L.length)return;
 for(const x of L)if(x.k!=="gov")x.m.rt=nx;const left=(nx-2027)*4+filQ(G.home,nx)-G.n.q,H=L.filter(x=>x.k==="ush").sort((a,b)=>(b.home||0)-(a.home||0)||b.own-a.own),O=L.filter(x=>x.k!=="ush"),cap=t=>t.replace(/^./,m=>m.toUpperCase());
 const b=O.map(x=>`${{ss:"State Senate",uss:"U.S. Senate",gov:"Governor"}[x.k]}: ${x.m.nm} (${x.m.p}) ${x.k==="gov"&&(x.m.tm||1)>=govCap(G.home)?"has reached the limit on terms":"will not run again"}. ${cap(leanSay(x.own*(G.me.p==="D"?1:-1)))}.`);
 if(H.length)b.push(`U.S. House: ${H.slice(0,3).map(x=>`District ${x.d} (${leanSay(x.m.dl)}${x.home?"; you live there":""})`).join(", ")}${H.length>3?`, and ${H.length-3} more`:""}.`);
 post("camp",{key:"open"+nx,sub:"info",t:L.length===1?`An open seat in ${nx}`:`${L.length} open seats in ${nx}`,body:b.join(" ")+` No sitting official is in the way, so this is the best time to move up. The election is in November ${nx}, and filing closes in about ${left} quarter${left===1?"":"s"}: use them to raise money, get known and win over your party.`,why:"Sitting officials rarely lose, so most people who move up do it when a seat comes open.",dl:3})}
// "seat" means the player's actual legislative office, not always the State House.
function officeFor(k){if(k!="seat")return OFC[k];const c=pch(),key={SS:"ss",USH:"ush",USS:"uss"}[c];return key?OFC[key]:{...OFC.seat,t:c=="SH"?(G.home=="NE"?"Nebraska Legislature":LOWHOUSE[G.home]?loHouse(G.home):"State House of Representatives"):OFC.seat.t}}
function distOf(k,nx){const h=G.S[G.home];
 if(k=="seat"){const s=G.off<0&&!pch()?recruitSeat(G.me,nx):null,own=G.me.dst&&G.me.dst.nm;
  if(s&&own&&cdLean(s.dl)!==cdLean(G.me.dl||0))return`The district next door (${cdLean(s.dl)}), in ${sn(G.home)}: you would move there to run${willRun(s,"seat",nx,G.home)?", challenging the incumbent":"; the seat is open this cycle"}`;
  return own?`${G.me.dst.nm}, ${cdLean(G.me.dl||0)}`:"Your legislative district"}
 if(k=="ss"||k=="ush"){const s=raceSeat(k,nx);const hh=k=="ush"?homeHD():null;return s?`${k=="ush"?`District ${s.dist}${s===hh?", where you live":", away from home"}`:"A district near yours"} (${cdLean(s.dl)}), in ${sn(G.home)}${willRun(s,k,nx,G.home)?"":"; no sitting member is running"}`:"A district in "+sn(G.home)}
 if(k=="pres")return"The nation: 538 electoral votes";return`All of ${sn(G.home)} (${cdLean(h.lean)})`}
// Before filing against a sitting member of the player's own party: what the primary would look like held today, from the same score the primary uses, between the two of them.
// Null when there is no such contest. Pure: it works on a throwaway race with average starting figures, draws no random numbers and creates nobody.
function primAhead(k,nx){try{const me=G.me,inc=incOf(k,nx);if(!inc||inc.P||inc===me||inc.p!==me.p||me.aff==="I"||inc.aff==="I"||!willRun(inc,k,nx,G.home))return null;
 const ch={ss:"SS",ush:"USH",uss:"USS",gov:"GOV",pres:"PRES"}[k]||pch()||"SH",C={k,yr:nx,st:G.home,ch,dl:k=="pres"?0:["gov","uss"].includes(k)||ch==="USS"?G.S[G.home].lean:inc.dl||0,seat:inc,hop:{D:[],R:[]},nom:{D:null,R:null},ind:null,ph:"prim",cs:{},sa:{},log:[],abs:0,rev:0,hid:{sd:0}};
 C.hop[me.p]=[inc,me];const a=C.cs[inc.id]=csNew0(C,inc,1),s=C.cs[me.id]=csNew0(C,me,1);if(typeof rvPressed=="function")a.fav-=1.5*rvPressed(inc);
 s.nid=cl(G.me.nid||fame(),4,97);s.fav=cl(me.fav||0,-60,60);if(me.oo){s.gnd=cl(s.gnd+(me.oo.gnd||0),0,100);s.end=Math.min(3,(me.oo.end||0)+ooEndorse())}
 const you=Math.round(primShares(C,C.hop[me.p],me.p)[me.id]);return{inc,you,them:100-you,lbl:you<35?"Very hard":you<45?"Uphill":"Competitive",
  t:`Your first contest is the ${PN(me.p)} primary against ${inc.nm}, who holds this office. If it were held today, you would get about ${you}% to their ${100-you}%. ${you<45?"Sitting members rarely lose one.":"That is close, though sitting members rarely lose one."}`}}catch(e){return null}}
// Before declaring for an office nobody in office holds the player's way to: where the player would stand in the party primary today, what holds them back and what can still be done in time.
// It uses the same measures the primary uses (pTerms) on a throwaway race. The rivals of an open House or Senate race do not exist until the player files, so typical ones stand in for them, made the way buildContest makes them;
// for governor and President they are the people most likely to run. Null when the first contest is a sitting member (primAhead) or when no rival is expected. Pure: no random numbers, nobody created, nothing in G touched.
function primFore(k,nx){try{const me=G.me;if(me.aff==="I"||!["ush","uss","gov","pres"].includes(k)||primAhead(k,nx))return null;const inc=incOf(k,nx);if(inc===me)return null;
 const runs=!!(inc&&!inc.P&&willRun(inc,k,nx,G.home)),st=k==="uss"||k==="gov",dl=k==="pres"?0:st?G.S[G.home].lean:inc?inc.dl||0:0,sg=me.p==="D"?1:-1,fit=cl(dl*sg/DSIG,-1,1),ql=cl(.445+.48*fit,0,1),
  std=(i,x)=>({id:-900-i,p:me.p,ideo:-sg*(.22+.5*Math.min(1,Math.abs(dl)/45)),amb:.5,loy:.5,rsk:.5,cash:35,hi:0,yrs:Math.round(ql*ql*7),birthYear:careerYear()-50,...x}),
  R=k==="ush"?(runs?[]:[std(0,{amb:.9,cash:80,hi:1}),std(1,{})]):k==="uss"?[std(0,{})]:hopefuls(k,me.p,k==="pres"?5:3,false).filter(x=>x!==me&&x!==inc).slice(0,k==="pres"?4:2);if(!R.length)return null;
 const C={k,yr:nx,st:G.home,ch:{ush:"USH",uss:"USS",gov:"GOV",pres:"PRES"}[k],dl,seat:null,hop:{D:[],R:[]},nom:{D:null,R:null},ind:null,ph:"prim",cs:{},sa:{},log:[],abs:0,rev:0,hid:{sd:0}};C.hop[me.p]=[me,...R];
 if(k==="ush"&&inc&&inc!==homeHD())C.away=1;R.forEach(r=>C.cs[r.id]=csNew0(C,r,1));const s=C.cs[me.id]=csNew0(C,me,1);s.nid=cl(Math.max((me.nid||fame())*natKnown(k)*(C.away?AWAYNID:1),C.away||C.sp?0:homeKnown(k)),4,97);s.fav=cl(me.fav||0,-60,60);
 if(me.oo){s.gnd=cl(s.gnd+(me.oo.gnd||0),0,100);s.end=Math.min(3,(me.oo.end||0)+ooEndorse())}
 const sum=c=>Object.values(pTerms(C,c,me.p)).reduce((a,b)=>a+b,0),share=()=>{const e=C.hop[me.p].map(c=>Math.exp(sum(c)/1.5));return Math.round(100*e[0]/e.reduce((a,b)=>a+b,0))},you=share(),
  lead=R.slice().sort((a,b)=>sum(b)-sum(a))[0],left=Math.max(0,(nx-2027)*4+(k==="pres"?1:priQ(G.home,nx))-G.n.q),does=[],keep=s.end,real=k==="gov"||k==="pres",rat=cs(C,lead).cash/Math.max(.01,G.cash),rich=G.cash<1?"You have almost none, and your strongest rival would start with plenty.":rat>=1.5?`Your strongest rival would start with about ${rat>=20?"far more than you have":rat<1.75?"one and a half times what you have":(Math.round(rat)===2?"twice":Math.round(rat)+" times")+" what you have"}.`.replace("about far","far"):rat>.7?"Your strongest rival would start with about as much as you have.":"You already have more than your strongest rival would start with.";
 // Anyone who wants this office may be in the race by the time the player files, so nobody on that list is suggested as an endorser; if they are the only friends, the line says so.
 let T=[],may=[];try{const W=real?hopefuls(k,me.p,99,false):[],Y=endTargets().filter(x=>{const m=who(x.id);return m&&m!==inc&&endYes(m)}).sort((a,b)=>b.v-a.v),own=x=>{const m=who(x.id);return R.includes(m)||W.includes(m)};T=Y.filter(x=>!own(x)).slice(0,3);may=Y.filter(own)}catch(e){}
 if(T.length){s.end=Math.min(3,s.end+T.reduce((a,x)=>a+x.v,0));does.push({k:"end",t:`Ask for endorsements. ${T.map(x=>x.nm+" ("+x.t+")").join(", ").replace(/, ([^,]*)$/," and $1")} would say yes today. That alone could add about ${(n=>n+(n===1?" point":" points"))(Math.max(1,share()-you))}.`});s.end=keep}
 else if(may.length)does.push({k:"end",t:`Win over more of your party’s leaders. ${may[0].nm} (${may[0].t}) likes you, but may run for this office too. Work with others on bills, or meet them privately once you are running, then ask.`});
 else does.push({k:"end",t:"Win over your party’s leaders. None would endorse you today, and endorsements count for a lot in a primary. Work with them on bills, or meet them privately once you are running, then ask."});
 if(s.nid<cs(C,lead).nid)does.push({k:"nid",t:`Meet voters. About ${Math.round(s.nid)}% know you${k==="pres"?" nationally":st?" in the state":" in this district"}, and about ${Math.round(cs(C,lead).nid)}% would know your strongest rival.`});
 does.push({k:"ad",t:`Raise money, and spend it on ads just before the primary, because ads fade. ${rich}`});
 // The estimate against the race really built when the player files, in 40 test races: from 1 point low to 15 points high, 4 high on average. The range shown covers all but one of them.
 const lo=Math.max(1,you-10),hi=Math.min(99,you+4);
 return{you,lo,hi,left,n:R.length,does,t:`Your first contest is the ${PN(me.p)} primary, ${left<1?"this quarter":left===1?"next quarter":`in ${left} quarters`}. ${real?"":`Expect ${R.length===1?"one rival":`${R.length===2?"two":R.length} rivals, one of them well known and well funded`}. `}Our estimate, if it were held today${real?" against the people most likely to run":""}: you would get between ${lo}% and ${hi}%.`};}catch(e){return null}}
const foreH=(k,nx,c)=>{const x=primFore(k,nx);return x?`<div class="prim-fore"><p class="${c}"><b>Your party’s primary.</b> ${esc(x.t).replace(/between \d+% and \d+%/,"<b>$&</b>")}</p><ul class="el-bullets">${x.does.map(d=>`<li>${esc(d.t)}</li>`).join("")}</ul></div>`:""};
// A plain-language read of how the race looks before declaring, from facts the screen already shows: how the electorate leans toward the player's party, who holds the
// seat and whether they are standing again, and the player's own standing (viab). Pure: it reads state and never creates people or draws random numbers.
function outlookOf(k,nx){const me=G.me,sg=me.p=="D"?1:-1;let lean=0;
 try{if(k=="gov"||k=="uss")lean=G.S[G.home].lean;else if(k=="pres")lean=0;else if(k=="seat")lean=((pch()?members(pch()).find(m=>m.P):G.off<0?recruitSeat(me,nx):null)||{}).dl||me.dl||0;else{const t=raceSeat(k,nx);lean=t?t.dl:0}}catch(e){lean=0}
 const own=lean*sg,inc=incOf(k,nx),rivalInc=!!(inc&&!inc.P&&inc.p!=me.p&&(typeof willRun!="function"||willRun(inc,k,nx,G.home))),openSeat=!inc||inc.P||(typeof willRun=="function"&&!willRun(inc,k,nx,G.home)),v=viab(k).s,pa=primAhead(k,nx);
 const sc=own-(rivalInc?4:0)+(v-.65)*10,lbl0=sc>=4?"Favorable":sc>-4?"Competitive":"Uphill",lbl=pa&&(pa.lbl!=="Competitive"||lbl0==="Favorable")&&!(pa.lbl==="Uphill"&&lbl0==="Uphill")?pa.lbl:lbl0,
  why=[k=="pres"?"the nation is closely divided":`the electorate leans ${own>.5?"toward your party":own<-.5?"against your party":"neither way"} (${cdLean(lean)})`,rivalInc?`the seat is held by a ${inc.p=="D"?"Democratic":"Republican"} incumbent who is standing again`:inc&&inc.P?"you hold this seat":openSeat?"no rival incumbent is standing":pa?`your own party’s incumbent is standing again, and in a primary held today you would get about ${pa.you}%`:"your own party holds the seat",`your own standing: ${viab(k).lbl.toLowerCase()}`];
 return{lbl,sc,why,own,rivalInc,openSeat}}
// One line that leads the declaration: the chance and the reason. Reads state only.
function cdLead(k){const r=viab(k),lbl=r.lbl.replace(/^Strong comeback$/,"Strong comeback"),st=k=="gov"||k=="uss"||k=="pres";let n=null;try{n=typeof pwNidFor=="function"?Math.round(pwNidFor(k)):null}catch(e){}
 return st&&n!=null&&n<40?`${lbl}: about ${n}% of voters know you.`:`${lbl}: ${r.s>=.65?"your record and standing support this run.":"the race will be uphill until you build recognition, money and endorsements."}`}
// Who the player would have to beat for this office, said in plain words above the declare button and again before filing. {hard,t} or null. Pure.
// House members who sought another term, 2012 to 2022: 2,328, of whom 49 lost the primary and 100 lost in November (Brookings, Vital Statistics on Congress, table 2-7; docs/research/moving-up.md).
const SITLOSS={ran:2328,pri:49,gen:100};
function sitSay(k,nx){const me=G.me;if(k==="seat"||k==="none"||k==="pres")return null;const m=incOf(k,nx);if(!m||m.P||m===me)return null;const hs=k==="ush",in100=n=>Math.round(100*n/SITLOSS.ran);
 const d=x=>`District ${x.dist}`,h=hs?homeHD():null,best=hs?bestOpen(seatsNear(G.USH.filter(x=>x.st===G.home)),nx):null;
 if(!willRun(m,k,nx,G.home)){const away=hs&&m!==h&&h,pick=me.hdp&&me.hdp.yr===nx&&me.hdp.st===G.home;return{hard:0,t:`${away?`${d(m)} is an open seat: nobody in office is running for it.${pick?"":" We chose it for you."} You live in ${d(h)}${willRun(h,k,nx,G.home)?`, where ${h.nm} is running again`:""}. You can choose another district below.`:"This is an open seat: nobody in office is running for it."}`}}
 const alt=best&&best!==m?` ${d(best)} is open, with nobody in office running. You can choose it below.`:"";
 if(m.p===me.p&&me.aff!=="I"&&m.aff!=="I")return{hard:2,t:`${m.nm} already holds this office, is in your own party and is running again. You would have to beat them in the primary first.${hs?` Only about ${in100(SITLOSS.pri)} in 100 House members lose a primary.`:""} You may still run.${alt}`};
 return{hard:1,t:`${m.nm} (${PN(m.p)}) holds this office and is running again.${hs?` Only about ${in100(SITLOSS.gen)} in 100 House members lose in November.`:""} You may still run.${alt}`}}
const sitH=(k,nx,c)=>{const x=sitSay(k,nx);return x?`<p class="${c} sit-say" data-hard="${x.hard}">${x.hard===2?"<b>Hard race.</b> ":""}${esc(x.t)}</p>`:""};
function consequences(k){const nx=NEXTY(),o=[],c=pch(),C=G.camp,up=G.off>=0&&seatUp(G.off,nx),r=viab(k),pa=k=="none"?null:primAhead(k,nx);
 const pf=k=="none"||pa?null:primFore(k,nx);if(pf){o.push(pf.t);o.push(pf.does[0].t)}
 if(pa)o.push(pa.t);else{const x=sitSay(k,nx);if(x&&x.hard)o.push(x.t.replace(/ You can choose it below\.$/,""))}
 if(C&&!C.dead&&C.k!=k&&k!="none"&&inRace(C))o.push(`Your campaign for ${C.k=="seat"?"your state legislative seat":kn(contestOffice(C))} is set aside.${filingOpen()?" You may return to it until the filing deadline.":" After the filing deadline you cannot return to it."}`);
 if(k=="none"){const sy=G.off>=0?seatYr():nx;if(G.off>=0){o.push(`This applies to the ${sy} election for your ${G.off==1?"governorship":G.off==2?"presidency":"seat"}. You can change your mind by declaring again before the filing deadline.`);o.push(`Your term ends in January after the ${sy} election, when your successor takes over. You keep your office until then.`)}else{if(C&&!C.dead&&inRace(C))o.push(`You withdraw from the ${kr(contestOffice(C))} race. The campaign you filed is set aside${contestOffice(C)==="pres"?"":", and petition signatures or a filing fee already spent are not returned"}.`);o.push("You will spend the year building your record and relationships.")}return o}
 if(k!="seat"&&up&&G.off!=1&&G.off!=2)o.push(`Your ${c?CHN[c]:"current"} seat is on the same ballot. You cannot run for both, so a successor will hold it whatever happens in this race.${filingOpen()?" Filing for your own seat closes with the deadline for this race: if you change your mind, go back to your own seat before then, because after it the seat goes to someone else.":""}`);
 if(k!="seat"&&k!="none"&&G.off>=0&&G.off!=1&&G.off!=2&&typeof leaveRisk=="function"){const L=leaveRisk();if(L.lost.length)o.push(`${up?"Your term in":"If you win, you leave"} the ${CHN[L.ch]}${up?" ends in January whether you win or lose this race":""}, and ${L.lost.length==1?"this bill has no co-sponsor there to take it over and will die":L.lost.length+" of your bills have no co-sponsor there to take them over and will die"}: ${L.lost.slice(0,3).map(t=>"“"+t+"”").join(", ")}${L.lost.length>3?", and others":""}. Ask a colleague to co-sponsor first.${L.safe?` ${L.safe} more ${L.safe==1?"has a co-sponsor who can carry it":"have co-sponsors who can carry them"}.`:""}`);else if(L.safe)o.push(`${up?"When your term ends":"If you win"}, your ${L.safe==1?"bill in the "+CHN[L.ch]+" passes":L.safe+" bills in the "+CHN[L.ch]+" pass"} to ${L.safe==1?"a co-sponsor":"co-sponsors"} and you stay on as a co-sponsor.`)}
 if(k!="seat"&&(G.off==1||G.off==2)&&k!=G.run)o.push("You keep your current office until the election is decided.");
 if(r.s<.65&&k!="seat")o.push(`Voters and party leaders will see ${aAn(r.lbl)} ${r.lbl.toLowerCase()}. You can still win, but the race will be uphill until you build recognition, money and endorsements.`);
 if((k=="gov"||k=="uss"||k=="pres")&&typeof pwNidFor=="function"){const n=Math.round(pwNidFor(k));if(n<40)o.push(`Few voters know you yet: about ${n}% ${k==="pres"?"of voters nationwide":"in a statewide race"}. Donors give to candidates they have heard of, so each fundraising call raises ${n<15?"very little":"well under what a household name would"}. Appearances, town halls and earned press build recognition, and the money follows it.`)}
 {const ba=balRoute(k);if(ba.route=="fee")o.push(`Filing fee: ${balMon(ba.fee)}, paid from your campaign funds the moment you file${ba.short>0?` (you have ${balMon(fundsAvail(k))}, so your party committee covers ${balMon(ba.short)})`:""}. It is not refunded if you withdraw.`);else if(ba.route=="petition")o.push("Your candidate petition qualifies you; no filing fee is due.")}
 o.push(G.off<0?"Campaigning uses your schedule slots, the same ones you use for everything else.":`Campaigning takes schedule slots away from your office${k=="seat"?"":"; absences are noticed at home"}.`);if(k!="seat")o.push(`Money matters: a modest advertising buy for this race costs about ${mny(Math.round(TIERS[0]*UNT(k,G.home)),k)}.`);
 return o}
// The office brief (and the declare/confirm step) is rendered below the race cards, often a screen or more below the card just clicked.
// Bring it into view so the click visibly does something, and give keyboard focus back: the re-render replaces the clicked button, which
// used to drop focus to the top of the page. Selecting moves it to the office brief heading and asking to the confirmation heading, so the next Tab reaches the actions.
function cdReveal(ask){if(typeof setTimeout!=="function"||typeof document==="undefined")return;setTimeout(()=>{
 const c=document.querySelector(".el-confirm"),e=c||document.querySelector(".el-detail")||document.querySelector(".cdp-detail");
 if(e&&e.scrollIntoView)e.scrollIntoView({block:"start",behavior:"instant"});
 const t=ask&&c?c.querySelector("h3"):document.getElementById("el-detail-title")||document.querySelector(".cdp-detail h3");
 if(t&&t.focus){if(t.tagName!=="BUTTON"&&!t.hasAttribute("tabindex"))t.setAttribute("tabindex","-1");t.focus({preventScroll:true})}},0)}
function cdSel(k){CD.sel=k;CD.ask=null;CD.why="";render();cdReveal(false)}
function cdAsk(k){CD.sel=k;CD.ask=k;render();cdReveal(true)}
function cdCancel(){CD.ask=null;CD.why="";render()}
function cdFile(k){
 // setRun renders before returning. Close the confirmation for that render.
 CD.ask=null;CD.why="";
 const why=setRun(k);
 if(why){CD.ask=k;CD.why=why;render();return}
 if(k!=="none"&&G.camp?.fl&&typeof document!=="undefined"){
  // The race itself is what the player came for: show it from the top. The filing receipt stays in its fold below.
  const h=document.querySelector?.(".rk-bar-head h2");
  try{const m=appMain();if(m)m.scrollTop=0;document.querySelector(".rkv")?.scrollIntoView({block:"start",behavior:"instant"});if(m)m.scrollTop=0}catch(e){}
  if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}
 }
}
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
function jumpCamp(){tab="Elections";if(typeof RKF==="object")RKF={q:G.n.q,o:1};render();if(typeof setTimeout==="function")setTimeout(()=>{revealWorkspaceSection("campaign")},0)}
// exploratory step: spend a schedule slot sounding out your party's leaders. Their answers come from their real relationship with you.
function sound(k){const nx=NEXTY();if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 const L=CHALL.map(c=>G.ld[c]).filter(Boolean).map(l=>who(l.maj==G.me.p?l.lead:l.min)).filter(m=>m&&!m.P);if(!L.length){msg="There are no party leaders to ask.";return render()}
 G.cap--;const rep=L.map(m=>({id:m.id,nm:m.nm,t:(m.rel||0)>=8?"would back you":(m.rel||0)>=3?"is open to it":(m.rel||0)>=0?"is reserved":"would oppose you"}));
 G.exp={k,yr:nx,q:G.n.q,rep};msg=`You sounded out ${rep.length} party leader${rep.length==1?"":"s"}.`;render()}
// A missing petition is not a legal bar: say what is missing and that collecting it is the next step, or a first-time
// candidate reads "Barred by law" on the one office they can actually win.
// The room that goes with each office: the paintings already used on the Office page.
const CDART={seat:"legislative-office",ss:"legislative-chamber",ush:"house-office",uss:"senate-office",gov:"governor-office",pres:"president-office"};
function candCard(k,nx){const a=avail(k,nx),lg=legal(k),v=viab(k),o=officeFor(k),sel=CD.sel==k,
 // A filed campaign that ended in a lost primary is not a live candidacy, and offering ballot access there would be false.
 over=!!(G.camp&&!G.camp.dead&&G.camp.k==k&&!inRace(G.camp)),
 run=G.run==k&&a.ok&&!!(G.camp&&!G.camp.dead&&G.camp.k==k&&inRace(G.camp)),bar=eligP(balKey(k)),ballot=lg.ok||bar?null:balRoute(k),
 reason=over?`You lost the ${PN(G.me.p)} primary${G.camp.nom[G.me.p]?`; ${G.camp.nom[G.me.p].nm} is the nominee`:""}.`:ballot&&ballot.b.sig&&!ballot.b.fee?`${ballot.have} of ${ballot.b.sig.toLocaleString("en-US")} signatures collected.`:lg.bar,
 tag=over?["Not on the ballot","off"]:!a.ok?["Not on the ballot","off"]:ballot?[ballot.b.sig?(ballot.b.fee?"Ballot access needed":"Signatures needed"):"Filing fee needed","sig"]:bar?[lg.perm?"Barred by law":"Cannot run yet","bar"]:run?["Running","run"]:[v.lbl,v.s>=.65?"run":"off"];
 return`<button class="k s cdc cdp-${tag[1]}${sel?" on":""}" onclick="cdSel('${k}')" aria-pressed="${sel}" data-availability="${!a.ok||over?"off-cycle":!lg.ok?"ineligible":run?"running":"eligible"}"><img class="cdp-art" src="assets/scenes/${CDART[k]||"citizen-office"}.webp" alt=""><b>${esc(o.t)}</b>${a.ok&&!over&&!run&&k!="seat"?openTag(k,nx,"tag candidacy-status st-run"):""}<span class="tag candidacy-status st-${tag[1]}">${esc(tag[0])}</span><small class="m">${esc(calTerm(G.home,k)||o.term)} · ${esc(o.el)}</small>${!a.ok||!lg.ok||over?`<small class="candidacy-reason">${esc((t=>/^you must/.test(t)?"Y"+t.slice(1):t)(String(!a.ok&&!over?a.why:reason)))}</small>`:""}</button>`}
const vName=t=>String(t).replace(/ \((?:%[^)]*|thousands of dollars)\)$/,"");
function detailH(k,nx){const o=officeFor(k),a=avail(k,nx),lg=legal(k),v=viab(k),inc=incOf(k,nx),fld=fieldOf(k,nx),X=G.exp&&G.exp.k==k&&G.exp.yr==nx?G.exp:null,open=filingOpen(),run=G.run==k,
 // A filed campaign that is no longer live (a lost primary) is not a candidacy: the card must say so, not offer a declaration.
 live=!!(G.camp&&!G.camp.dead&&G.camp.k==k&&inRace(G.camp)),over=!!(G.camp&&!G.camp.dead&&G.camp.k==k&&!inRace(G.camp));
 const topPet=k==="seat"&&!lg.ok&&typeof grPetitionH==="function"&&!!grPetitionH();/* the panel at the top of the page explains the petition */
 const ck=i=>`<div class="n"><small class="${i.ok?"up":"dn"}">${i.ok?"✓":"✗"}</small> ${esc(i.t)} <small class="m">${i.need?`${esc(String(i.have))} / ${esc(String(i.need))}`:esc(String(i.have))}${i.note&&!(topPet&&/petition/i.test(i.t))?" — "+esc(i.note):""}</small></div>`;
// "Name recognition (% of voters) 9 / 25" reads as "Name recognition: 9% of the 25% a strong candidate has"
 const unit=i=>/\(%|name recognition/i.test(i.t)?x=>x+"%":/thousands of dollars/.test(i.t)?x=>"$"+x+"k":x=>String(x),vItem=i=>`<div class="n"><small class="${i.fr>=1?"up":"dn"}">${i.fr>=1?"✓":"○"}</small> ${esc(vName(i.t))}: <b>${esc(/^Years/.test(i.t)&&+i.have<1?"less than 1 year":+i.have===0&&i.fr<1&&/^(Laws|Party|Standing)/.test(i.t)?"none yet":unit(i)(i.have))}</b>${i.need?` <small class="m">${i.fr>=1?`(${esc(unit(i)(i.need))} is enough)`:+i.have===0&&/^(Laws|Party|Standing)/.test(i.t)||/^Years/.test(i.t)&&+i.have<1?`(${esc(unit(i)(i.need))} is strong)`:`of ${esc(unit(i)(i.need))}`}</small>`:""}</div>`;
 const openSeat=!!(inc&&!inc.P&&!willRun(inc,k,nx,G.home));
 const who2=inc?`${inc===G.me?"You":esc(inc.nm)} ${inc===G.me?"":`<small class="m">(${esc(PN(inc.p))}${!(openSeat&&(tlRace(inc,k,nx)||k==="pres"&&(inc.pt||0)>=2))&&inc.yrs!=null?`, ${servedSay(inc)} in office`:""})</small>`}${openSeat?` <small class="m">· ${tlRace(inc,k,nx)?tlSay(inc):k==="pres"&&(inc.pt||0)>=2?"may not run again after two terms":"not seeking re-election"}, so the seat is open</small>`:""}`:`<small class="m">No sitting incumbent; ${k=="seat"?"the seat is open or contested":"an open race"}.</small>`;
 const nxy=calOn()&&(!a.ok||over)?(over?nextBallotYr(k):calNext(k)):null,dates=(!a.ok||over)&&nxy?`<div class="n"><b>Next election for this office:</b> ${esc(elDay(nxy))}</div>`:k=="seat"&&G.off>=0&&!a.ok?"":`<div class="n"><b>Filing:</b> ${filingOpen()?`open until ${filTxt(G.home,nx,filKey(k))}`:`<span class="dn">closed — it ended ${filTxt(G.home,nx,filKey(k))}</span>`}</div><div class="n"><b>${k==="pres"?"Your party’s primaries:":"Primary:"}</b> ${k==="pres"?"decided by "+qlab((nx-2027)*4+1):priTxt(G.home,nx)} <small class="m">· Debates: Q3 ${nx}</small></div><div class="n"><b>General election:</b> ${esc(elDay(nx))}</div>`;
 let act="",split="";
 if(over){const nom=G.camp.nom[G.me.p],nxo=calOn()?nextBallotYr(k):null;
  act=`<p class="m"><b>Your campaign for this office is over.</b> ${G.camp.out=="primary"?`You lost the ${PN(G.me.p)} primary, so you are not on the November ballot${nom?`; ${esc(nom.nm)} is the party’s nominee`:""}.`:"You are not on this election’s ballot."}</p><p class="m">${G.off>=0?`You keep your ${esc(OFFN())} seat.`:noOfficeTxt()} The campaign tools are closed for this race${nxo?`; this office is next on the ballot in ${nxo}`:""}. Use the rest of the year for your record and relationships.</p>`}
 else if(!a.ok)act=`<p class="m">${esc(a.why)} Nothing to declare for this office this cycle.</p>`;
 else if(!lg.ok){const ballot=eligP(balKey(k))?null:balRoute(k);
  const top=k==="seat"&&ballot&&typeof grPetitionH==="function"&&!!grPetitionH();/* the panel at the top of the page has the count, the deadline and every way to collect */
  act=top?`<p class="m"><b>Before you can file:</b> ${nn(Math.max(0,ballot.b.sig-ballot.have),"more signature")}. Collect them at the top of this page.</p>`:`<p class="m"><b>${ballot?"Before you can file:":"You cannot run:"}</b> ${esc(lg.bar)}.</p>`+(ballot&&balPlan(k)?`<p class="m">${esc(balPlan(k))}</p>`:"");
  if(ballot&&!top)act+=`<p>${ballot.b.sig?`<button onclick="balDrive('${k}')">Collect petition signatures <small>(1 slot)</small></button> ${balFirmH(k)}`:""}${ballot.b.fee||balFirm(k)?`<button class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>`:""}</p>${fundNote(k)?`<p class="m">${esc(fundNote(k))}</p>`:""}`;
 }
 else if(live)act=`<p class="m"><b>${k=="seat"&&G.off>=0?"You are defending your seat.":"You are a declared candidate."}</b> Campaigning, ads, field work, town halls and endorsements are on the Elections page.</p><p><button onclick="jumpCamp()">Open the campaign</button> <button class="s" onclick="fund()">Raise money <small>(1 slot)</small></button></p>`;
 else if(!open&&k!=G.run)act=`<p class="m">The filing deadline has passed for this year’s election.</p>`;
 else if(CD.ask==k&&CD.top)act=`<p class="m">You are deciding this at the top of the page.</p>`;
 else if(CD.ask==k){split=`<div class="c cd-ask" style="background:var(--p2);margin:8px 0"><h3>${ic("ballot",14)} Declaring for ${esc(o.t)}</h3><p class="m"><b>${esc(cdLead(k))}</b></p>${CD.why&&CD.ask==k?`<p class="m" role="alert"><b>You could not file:</b> ${esc(CD.why)}</p>`:""}${consequences(k).map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}<p><button onclick="cdFile('${k}')">File as a candidate</button> <button class="s" onclick="cdCancel()">Not yet</button></p></div>`}
 else act=`<p><button onclick="cdAsk('${k}')">${k=="seat"&&G.off>=0?"Seek re-election":"Declare candidacy"}…</button> ${k!="seat"?`<button class="s" onclick="sound('${k}')">Sound out party leaders <small>(1 slot)</small></button> <button class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>`:""}</p>${fundNote(k)?`<p class="m">${esc(fundNote(k))}</p>`:""}`;
 // An office that is not on this ballot: why, when it is, and what it does. Nothing else about it can be true yet.
 if(!a.ok&&!over&&!live)return`<div class="c cdp-detail cdp-off"><h3>${esc(o.t)} <small class="m">${esc(calTerm(G.home,k)||o.term)}</small></h3><p class="m">${esc(a.why)}${nxy&&nxy!==nx?` This office is next on the ballot on ${esc(elDay(nxy))}.`:""}</p><h3 class="ch">What the office does</h3>${o.pw.map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}</div>`;
 const doesH=`<h3 class="ch">What the office does</h3>${o.pw.map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}`,lawH=`<h3 class="ch" style="margin-top:12px">Legal eligibility <small class="m">(not a measure of ability)</small></h3>${lg.items.map(ck).join("")}<small class="m">${esc(o.law)}</small>`;
 return`<div class="c cdp-detail"><h3>${esc(o.t)} <small class="m">${esc(calTerm(G.home,k)||o.term)}</small></h3>${/^You hold no office/.test(a.why)?"":`<p class="m">${esc(a.why)}</p>`}
 <div class="cdp-act">${act}</div>
 ${a.ok&&!live&&!over&&open&&CD.ask!=k?sitH(k,nx,"m")+foreH(k,nx,"m"):""}${split}${k=="ush"&&a.ok&&!live&&!over&&open?houseDistrictsH(nx):""}
 ${lg.ok?`<details class="cdp-known"><summary>What the office does, and the law <span class="up">✓ you may run</span></summary><div class="cdp-known-in"><div>${doesH}</div><div>${lawH}</div></div></details>`:""}<div class="cols">${lg.ok?"":`<div>${doesH}${lawH}</div>`}
 <div><div class="cdp-keep"><h3 class="ch" style="margin-top:12px">The race</h3><div class="n"><b>Constituency:</b> ${esc(distOf(k,nx))}</div>${a.ok?(()=>{const o=outlookOf(k,nx);return`<div class="n"><b>Outlook:</b> <span class="candidacy-outlook">${esc(o.lbl)}</span> <small class="m">— ${esc(o.why.join("; "))}.</small></div>`})():""}<div class="n"><b>Incumbent:</b> ${who2}</div>${live||over?"":(x=>x?`<div class="n"><b>First contest:</b> ${esc(x.t)}</div>`:"")(primAhead(k,nx))}${fld.length?`<div class="n"><b>${G.camp&&G.camp.k==k&&G.camp.yr==nx&&!G.camp.dead?"Current opponents":"Potential opponents"}:</b><div class="cdp-faces">${fld.map(x=>`<button type="button" class="lnk" onclick="openPro(${x.id})">${portrait(x,52)}<span>${esc(x.nm)} <small class="m">(${esc(x.p)})</small></span></button>`).join("")}</div></div>`:`<div class="n"><b>Rivals:</b> <small class="m">${k=="gov"||k=="pres"?"No one has said anything yet.":"No named challengers are known yet."}</small></div>`}
 </div><div class="cdp-keep"><h3 class="ch" style="margin-top:12px">Calendar</h3>${dates}</div><div class="cdp-keep"><h3 class="ch">Political viability: <b>${esc(v.lbl)}</b></h3>${v.items.length?`<div class="cdp-pips" role="img" aria-label="${v.items.filter(i=>i.fr>=1).length} of ${v.items.length} in place">${v.items.map((_,n)=>`<i class="${n<v.items.filter(i=>i.fr>=1).length?"on":""}"></i>`).join("")}<b>${v.items.filter(i=>i.fr>=1).length} of ${v.items.length} in place</b></div><p class="m">What you have, of what a strong candidate brings. None of it is required.</p>`+v.items.map(vItem).join("")+viabAdviceH(k,"m"):`<small class="m">${k=="seat"?"Incumbency and your record carry into the race.":""}</small>`}</div></div></div>
 ${X?`<h3 class="ch">What party leaders told you <small class="m">(${esc(qlab(X.q))})</small></h3>${X.rep.map(r=>`<div class="n"><b>${esc(r.nm)}</b> ${esc(r.t)}.</div>`).join("")}`:""}</div>`}
// Once a campaign is live the office ladder is history: the player needs the race, not seven more ways to file.
// "Look at another office" reopens it; nothing is hidden permanently.
function filedH(nx){const C=G.camp,k=C?contestOffice(C):G.run&&OFC[G.run]?G.run:"seat";
 // The card tracks the race, not the filing. A lost primary leaves the campaign object alive until November, but the
 // player is no longer a candidate: saying "On the ballot" there was simply false, and "Withdraw" withdrew nothing.
 if(C&&!C.dead&&!inRace(C)){const nom=C.nom[G.me.p],prim=C.out=="primary",nxo=calOn()?nextBallotYr(k):null;
  return`<div class="c"><h3>${ic("ballot",14)} ${prim?"Not on the November ballot":`Campaign over: ${esc(OFC[k].t)}`}</h3><p class="m" style="margin-top:0">${prim?`You lost the ${PN(G.me.p)} primary for ${esc(kn(k))}.`:`You are not a candidate for ${esc(kn(k))} in the ${nx} election.`}${nom?` ${esc(nom.nm)} is the ${PN(G.me.p)} nominee.`:""} You are not on the ballot, so the campaign tools are closed.</p>
  <p class="m" style="margin:0"><button class="s" onclick="cdOpen()">Explore another office</button></p><p class="m" style="margin:6px 0 0">${G.off>=0?`You keep your ${esc(OFFN())} seat.`:noOfficeTxt()} ${prim?"The primary result is on your record; your relationships and name recognition carry into the next race.":"Your record and relationships carry into the next campaign."}${nxo?` This office is next on the ballot in ${nxo}.`:""}</p></div>`}
 const heldKind={0:"seat",3:"ss",1:"gov",2:"pres",4:"ush",5:"uss"}[G.off];
 if(C&&!C.dead&&inRace(C)&&!C.fl&&C.yr===nx&&k===heldKind) return `<div class="c"><h3>${ic("ballot",14)} Re-election campaign open: ${esc(OFC[k].t)}</h3><p class="m" style="margin-top:0">${k==="pres"?"The presidency":"Your seat"} is on the ${nx} ballot. ${balRoute(C.k).ok?contestedPrimary(C)?"Your name goes on your party’s primary ballot by itself. You still have to win the nomination.":"Your name goes on it by itself at the deadline.":"You still need to qualify before the filing deadline."}</p>
 <p class="m" style="margin:0"><button class="s" onclick="cdOpen()">Look at another office</button> <button class="s" onclick="cdAsk('none')">Withdraw from the race</button></p><p class="m" style="margin:6px 0 0">Withdrawing records that you will not seek re-election and ends this campaign.</p></div>`;
 return `<div class="c"><h3>${ic("ballot",14)} On the ballot: ${esc(OFC[k].t)}</h3><p class="m" style="margin-top:0">You filed for the ${nx} election. ${C&&C.dead?"The race is over; your record and relationships carry forward.":"Your next step is to campaign for votes."}</p>
 <p class="m" style="margin:0"><button class="s" onclick="cdOpen()">Look at another office</button> ${C&&!C.dead?`<button class="s" onclick="cdAsk('none')">Withdraw from the race</button>`:""}</p>${C&&!C.dead?`<p class="m" style="margin:6px 0 0">${esc(setAsideTxt(k))}</p>`:""}</div>`}
// A presidential candidate gathers no signatures and pays no fee here (balRoute), so nothing of that kind is lost by leaving.
const setAsideTxt=k=>k==="pres"?"Leaving the race for President ends your campaign.":`Setting aside your filed campaign for the ${kn(k)} ends this race; petition signatures and any filing fee are not returned.`;
function cdOpen(){CD.open=!CD.open;if(CD.open)CD.sel=null;render();if(typeof document!=="undefined"&&document.querySelector){const v=appMain();if(v)v.scrollTop=0}}
// The question itself, in place of the page's header while it is open: leaving a race or entering one is the only thing on the first view. The words come from consequences().
function cdStepH(){const k=CD.ask;if(!k||k!=="none"&&!OFC[k])return"";const C=G.camp&&!G.camp.dead&&inRace(G.camp)?G.camp:null,no=k==="none",o=no?null:officeFor(k),yr=no&&G.off>=0?seatYr():NEXTY(),L=consequences(k);
 if(no&&C&&G.off>=0)L.unshift(`Your campaign in the ${kr(contestOffice(C))} race ends now.${contestOffice(C)==="pres"?"":" Petition signatures and any filing fee are not returned."}`);
 return`<section class="cd-step el-confirm" role="region" aria-label="${no?"Confirm sitting out":"Confirm your candidacy"}"><div class="cd-step-face">${portrait(G.me,190,"priority")}</div><div class="cd-step-t"><small class="command-kicker">Your decision · ${esc(qlab(G.n.q))}</small><h3>${no?C?"Leave this race?":`Sit out the ${yr} election?`:`Run for ${({gov:"governor",pres:"president",ss:"the State Senate",ush:"the U.S. House",uss:"the U.S. Senate"})[OFC[k]===o?k:({SS:"ss",USH:"ush",USS:"uss"})[pch()]]||"the state legislature"}?`}</h3>${no?"":`<p class="cd-step-lead">${esc(cdLead(k))}</p>`}${CD.why?`<p class="cd-step-why" role="alert"><b>You could not file:</b> ${esc(CD.why)}</p>`:""}<ul>${L.filter(t=>no||!/^Voters and party leaders will see /.test(t)).map(t=>`<li>${esc(t).replace(/(\$[\d.,]+(?: (?:thousand|million))?k?|\d+%(?: to their \d+%)?)/g,"<b>$1</b>")}</li>`).join("")}</ul><div class="cd-step-go">${no?`<button type="button" class="cd-out" onclick="cdFile('none')">${C?"Withdraw and sit out":"Sit out"}</button><button type="button" class="s" onclick="cdCancel()">${C?"Stay in the race":"Not yet"}</button>`:`<button type="button" onclick="cdFile('${k}')">File as a candidate</button><button type="button" class="s" onclick="cdCancel()">Not yet</button>`}</div></div></section>`}
function cdView(){const nx=NEXTY();const at=G.off+":"+nx+":"+G.home;if(CD.at!==at&&!CD.ask){if(CD.at!=null)CD.sel=null;CD.at=at}/* a new job or a new cycle: the choice made in the old one is not the one shown */if(!CD.sel||!OFC[CD.sel])CD.sel=G.run&&G.run!="none"&&(G.camp||avail(G.run,nx).ok)?G.run:(own=>avail(own,nx).ok?own:CDO.find(k=>avail(k,nx).ok&&legal(k).ok)||own)(G.off==2?"pres":G.off==1?"gov":"seat");/* opens on an office that is on this ballot */
 const heldK=typeof cpHeld==="function"&&G.off>=0?cpHeld():null,notUp=!!heldK&&!G.camp&&!G.me.nr&&calOn()&&calNext(heldK,null,nx)!==nx;/* a seat that is not on this ballot cannot be given up on it */
 const dec=G.off>=0&&G.me.nr,C=G.camp&&!G.camp.dead?G.camp:null,
 // A campaign that ended in a lost primary has nothing left to withdraw, and a sit-out card would record a decision
 // about the *next* election that the player did not make. Neither card is offered once the race is over.
 outC=!!(C&&!inRace(C)),
 none=outC||notUp?"":`<button class="k s cdc${G.run=="none"||dec?" on":""}" onclick="cdAsk('none')" style="text-align:left"><b>${G.off>=0?"Not seeking re-election":G.run=="none"?"Not running":"Withdraw from the race"}</b> <span class="tag" style="color:var(--mu)">${G.run=="none"||dec?"Your decision":C?"Withdraw":"Sit out"}</span><small class="m" style="display:block">${dec?`Decided in ${esc(qlab(G.me.nr.q))}: you will not run in ${G.me.nr.yr}.`:C?`Setting aside your filed campaign for the ${esc(kn(contestOffice(C)))}.`:"Build your record and relationships instead."}</small></button>`;
 const conf=CD.ask=="none"&&!CD.top?`<div class="c" style="background:var(--p2)"><h3>${ic("ballot",14)} Sitting out the ${G.off>=0?seatYr():nx} election</h3>${consequences("none").map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}<p><button onclick="cdFile('none')">${C?"Withdraw and sit out":"Confirm"}</button> <button class="s" onclick="cdCancel()">Not yet</button></p></div>`:"";
 if(G.camp&&!G.camp.dead&&!CD.open)return filedH(nx)+conf;
 const run=!!(G.camp&&!G.camp.dead);
 // when most offices are not on this ballot, a picture for each of them only pushes the open one down: they become one short list
 const shut=CDO.filter(k=>!avail(k,nx).ok&&!(G.camp&&G.camp.k==k)),offs=shut.length>=3?shut:[],cards=CDO.filter(k=>!offs.includes(k));
 return`<div class="c cdp"><header class="cdp-h"><div><h3>${run&&!outC?"Look at another office":!filingOpen()?"What a run takes":cards.length===1?`One office is open to you in ${nx}`:`Which office do you want in ${nx}?`}</h3><p class="m">${run&&!outC?`Your campaign for the ${esc(kn(contestOffice(C)))} keeps running while you look. `:!filingOpen()?"This is what each office asks of you, for next time. ":cards.length===1?"What it takes is below. Looking commits you to nothing. ":"Pick one to see what it takes. Looking commits you to nothing. "}${filingOpen()||run&&!outC?`<b>${esc(elFilingStatusLine(nx))}</b>`:`<b>${esc(filWhy(G.home,nx).trim())}</b>`}</p></div>${run?`<button class="s" onclick="cdOpen()">Back to the campaign</button>`:""}</header>
 <div class="g candidacy-grid">${cards.map(k=>candCard(k,nx)).join("")}${none}</div>${offs.length?`<details class="cdp-offs"${offs.includes(CD.sel)?" open":""}><summary><b>${offs.length} offices are not open to you in ${nx}</b> <small>see why</small></summary>${offs.map(k=>`<button type="button" class="s${CD.sel==k?" on":""}" aria-pressed="${CD.sel==k}" onclick="cdSel('${k}')"><span>${esc(officeFor(k).t)}</span> <small>${esc(avail(k,nx).why)}</small></button>`).join("")}</details>`:""}${outC?`<p class="m" style="margin:10px 0 0">Your campaign for the ${esc(kn(contestOffice(C)))} is over; you are not on the November ballot. Your record and relationships carry into the next race.</p>`:""}
 ${calOn()?`<p class="m cdp-cal"><small>${esc(calNote(G.home))}</small></p>`:""}</div>${conf}${detailH(CD.sel,nx)}`}

// The first-day card is long and its "Continue to your desk" / "Close briefing" buttons sit far down the page. Closing it shrinks the page
// but the render keeps the old scroll offset, so a new player landed about 500 px down the Office screen, past their own header and desk.
// Return to the top when the card is dismissed. Presentation only.
if(typeof document!=="undefined"&&document.addEventListener&&!window.__ch153Briefing){window.__ch153Briefing=1;
 document.addEventListener("click",e=>{const b=e.target&&e.target.closest?e.target.closest("button"):null;
  if(!b||!/^\s*(Continue to your desk|Close briefing)\s*$/.test(b.textContent))return;
  setTimeout(()=>{const m=document.querySelector(".main");if(m&&m.scrollTo)m.scrollTo(0,0)},0)})}
// The petition is the one thing a private citizen still owes this election: the bottom bar says so instead of "Desk clear". Pure.
function petOpen(){try{return!!(G.me.cit&&!G.me.held&&G.off<0&&G.run==="none"&&filingOpen()&&avail("seat",NEXTY()).ok&&(b=>!b.ok&&!!b.b.sig)(balRoute("seat")))}catch(e){return false}}
