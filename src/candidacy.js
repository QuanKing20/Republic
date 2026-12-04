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
const CDO=["seat","ss","ush","uss","gov","pres"],cdLean=x=>x>.5?"D+"+Math.round(x):x<-.5?"R+"+Math.round(-x):"even";
let CD={sel:null,ask:null};
// the November general election: the Tuesday after the first Monday
function elDay(yr){const d=new Date(Date.UTC(yr,10,1));while(d.getUTCDay()!=1)d.setUTCDate(d.getUTCDate()+1);d.setUTCDate(d.getUTCDate()+1);return`November ${d.getUTCDate()}, ${yr}`}
// is there a race for this office in the coming election, and can the player stand in it from where they sit?
function avail(k,nx){const c=pch(),o=G.off;
 if(k=="seat"){if(o==1||o==2)return{ok:0,why:"You hold executive office; select your executive office to seek re-election."};if(!c)return{ok:1,why:G.me.cit&&!G.me.held?"You hold no office. Any resident who meets the legal requirements may file for the legislative seat in their district.":"You are between offices and may seek a legislative seat."};if(c=="SS"&&nx%4!=0)return{ok:0,why:"Your State Senate seat is not on the ballot this cycle."};if(c=="USS"&&!G.USS.find(m=>m.P&&m.cls==clsOf(nx)))return{ok:0,why:"Your Senate seat is not on the ballot this cycle."};return{ok:1,why:"Your own seat is on the ballot."}}
 if(k=="ss"){if(nx%4!=0)return{ok:0,why:"State Senate seats are elected in presidential years."};if(!G.sen.length)return{ok:0,why:"Your state has no separate Senate seat to seek."};if(c&&c!="SH")return{ok:0,why:"You already sit in a higher chamber."};if(o==1||o==2)return{ok:0,why:"You hold executive office."};return{ok:1,why:"Seats are on the ballot this year."}}
 if(k=="ush"){if(nx%2!=0)return{ok:0,why:"House elections are held in even-numbered years."};if(c&&c!="SH"&&c!="SS")return{ok:0,why:"You already sit in Congress."};if(o==1||o==2)return{ok:0,why:"You hold executive office."};return{ok:1,why:"All House seats are on the ballot."}}
 if(k=="uss"){if(!raceSeat("uss",nx))return{ok:0,why:"Neither of your state’s Senate seats is up this cycle."};if(c=="USS")return{ok:0,why:"You already sit in the Senate."};if(o==2)return{ok:0,why:"You are President."};return{ok:1,why:"One of your state’s two Senate seats is on the ballot."}}
 if(k=="gov"){if(nx%4!=2)return{ok:0,why:"Governors are elected in midterm years."};return{ok:1,why:"The governorship is on the ballot."}}
 if(k=="pres"){if(nx%4!=0)return{ok:0,why:"Presidents are elected in years divisible by four."};return{ok:1,why:"The presidency is on the ballot."}}
 return{ok:1,why:""}}
// legal eligibility only: nothing here depends on how much you have achieved
function legal(k){const it=[],key=k=="seat"?({SS:"ss",USH:"ush",USS:"uss"}[pch()]||k):k,bar=eligP(key),age=plAge(),m=MINAGE[key]||0,ageBar=bar&&/must be/.test(bar);
 it.push({t:"Minimum age",have:`${age}`,need:`${m}`,ok:age>=m});
 it.push({t:key=="pres"?"Natural-born citizen, 14 years a resident":key=="uss"?"Citizen for nine years, resident of "+sn(G.home):key=="ush"?"Citizen for seven years, resident of "+sn(G.home):"Resident of "+sn(G.home),have:"met",need:"",ok:true,note:"Your character is a lifelong resident of "+sn(G.home)+"."});
 if(k=="pres"||k=="gov")it.push({t:"Term limits",have:bar&&!ageBar?"barred":"none reached",need:"",ok:!(bar&&!ageBar),note:bar&&!ageBar?bar:""});
 if(k=="seat"&&G.me.cit&&!G.me.held&&G.off<0){const have=Math.round((G.me.gr&&G.me.gr.sig)||0),need=grSigNeed();it.push({t:"Petition signatures",have:String(have),need:String(need),ok:have>=need,note:have>=need?"Enough valid signatures to file.":"Gather them in the Stories tab: a first-time candidate needs "+need+" valid signatures from voters in the district."});if(have<need)return{ok:false,bar:"you need "+need+" valid petition signatures and have "+have,items:it,sig:1}}
 return{ok:!bar,bar,items:it}}
// political viability: what the electorate and your party will see. Never a lock.
function viab(k){if(k=="seat"&&G.off<0&&G.me.cit&&!G.me.held){const o=oo(),al=ooStand().al,nid=Math.round(G.me.nid!=null?G.me.nid:fame()),it=[{t:"Name recognition (% of voters)",have:nid,need:25},{t:"Volunteer organization",have:Math.round(o.org),need:6},{t:"Party colleagues who back you",have:al,need:3},{t:"Campaign funds ($k)",have:Math.round(G.cash),need:10}],fr=it.map(i=>Math.min(1,i.have/i.need)),s=fr.reduce((a,b)=>a+b,0)/fr.length;return{s,lbl:s>=.9?"Strong challenger":s>=.65?"Credible challenger":s>=.4?"Underdog":"Long shot",items:it.map((i,x)=>({...i,fr:fr[x]}))}}
 if(k=="seat")return{s:G.off>=0?1:.5,lbl:G.off>=0?"Incumbent":"Newcomer",items:[]};
 const n=NEED[k];if(!n)return{s:1,lbl:"Strong contender",items:[]};const r=ready(k),items=r.items.filter(i=>i.t!="Eligibility");
 const fr=items.map(i=>i.need>0?Math.min(1,Number(i.have)/i.need):i.ok?1:0),s=fr.length?fr.reduce((a,b)=>a+b,0)/fr.length:1;
 const lbl=s>=.9?"Strong contender":s>=.65?"Competitive":s>=.4?"Underdog":"Long shot";return{s,lbl,items:items.map((i,x)=>({...i,fr:fr[x]}))}}
function filingOpen(){return NEXTY()>Y0()||G.n.q%4<1}
function incOf(k,nx){const s=k=="seat"?(pch()?members(pch()).find(m=>m.P):G.off<0?G.leg.filter(m=>!m.P).sort((a,b)=>Math.abs(a.dl-G.me.dl)-Math.abs(b.dl-G.me.dl))[0]:null):k=="gov"?G.gov:k=="pres"?G.prs:raceSeat(k,nx);return s&&s.nm?s:null}
function fieldOf(k,nx){const C=G.camp;if(C&&C.k==k&&C.yr==nx&&!C.dead)return [...new Set([...C.hop.D,...C.hop.R,C.ind].filter(x=>x&&!x.P&&x!==G.me))];if(k!="gov"&&k!="pres")return[];const out=[];for(const p of["D","R"])for(const x of hopefuls(k,p,3,false))if(x!==G.me&&!out.includes(x))out.push(x);return out}
// "seat" means the player's actual legislative office, not always the State House.
function officeFor(k){if(k!="seat")return OFC[k];const c=pch(),key={SS:"ss",USH:"ush",USS:"uss"}[c];return key?OFC[key]:{...OFC.seat,t:c=="SH"?(G.home=="NE"?"Nebraska Legislature":"State House of Representatives"):OFC.seat.t}}
function distOf(k,nx){const h=G.S[G.home];
 if(k=="seat")return G.me.dst&&G.me.dst.nm?`${G.me.dst.nm}, ${cdLean(G.me.dl||0)}`:"Your legislative district";
 if(k=="ss"||k=="ush"){const s=raceSeat(k,nx);return s?`A district near yours (${cdLean(s.dl)}), in ${sn(G.home)}`:"A district in "+sn(G.home)}
 if(k=="pres")return"The nation: 538 electoral votes";return`All of ${sn(G.home)} (${cdLean(h.lean)})`}
function consequences(k){const nx=NEXTY(),o=[],c=pch(),C=G.camp,up=G.off>=0&&seatUp(G.off,nx),r=viab(k);
 if(C&&!C.dead&&C.k!=k&&k!="none"&&inRace(C))o.push(`Your campaign for ${kn(C.k)} is set aside.${filingOpen()?" You may return to it until the filing deadline.":" After the filing deadline you cannot return to it."}`);
 if(k=="none"){if(up&&G.off!=1&&G.off!=2)o.push("Your seat is on the ballot. If you do not run, your term ends and a successor is chosen.");else o.push("You will spend the year building your record and relationships.");return o}
 if(k!="seat"&&up&&G.off!=1&&G.off!=2)o.push(`Your ${c?CHN[c]:"current"} seat is on the same ballot. You cannot run for both, so a successor will hold it whatever happens in this race.`);
 if(k!="seat"&&(G.off==1||G.off==2)&&k!=G.run)o.push("You keep your current office until the election is decided.");
 if(r.s<.65&&k!="seat")o.push(`Voters and party leaders will see a ${r.lbl.toLowerCase()}. You can still win, but the race will be uphill until you build recognition, money and endorsements.`);
 o.push(`Campaigning takes schedule slots away from your office${k=="seat"?"":"; absences are noticed at home"}.`);if(k!="seat")o.push(`Money matters: a modest advertising buy for this race costs about $${Math.round(TIERS[0]*UNT(k,G.home))}k.`);
 return o}
function cdSel(k){CD.sel=k;CD.ask=null;render()}
function cdAsk(k){CD.sel=k;CD.ask=k;render()}
function cdCancel(){CD.ask=null;render()}
function cdFile(k){CD.ask=null;setRun(k)}
// exploratory step: spend a schedule slot sounding out your party's leaders. Their answers come from their real relationship with you.
function sound(k){const nx=NEXTY();if(G.cap<1){msg="Your schedule is full this quarter.";return render()}
 const L=CHALL.map(c=>G.ld[c]).filter(Boolean).map(l=>who(l.maj==G.me.p?l.lead:l.min)).filter(m=>m&&!m.P);if(!L.length){msg="There are no party leaders to ask.";return render()}
 G.cap--;const rep=L.map(m=>({id:m.id,nm:m.nm,t:(m.rel||0)>=8?"would back you":(m.rel||0)>=3?"is open to it":(m.rel||0)>=0?"is reserved":"would oppose you"}));
 G.exp={k,yr:nx,q:G.n.q,rep};msg=`You sounded out ${rep.length} party leader${rep.length==1?"":"s"}.`;render()}
function candCard(k,nx){const a=avail(k,nx),lg=legal(k),v=viab(k),o=officeFor(k),sel=CD.sel==k,run=G.run==k&&a.ok,tag=!a.ok?["Not on the ballot","var(--mu)"]:!lg.ok?["Barred by law","var(--no)"]:run?["Running","var(--ok)"]:[v.lbl,v.s>=.65?"var(--ok)":"var(--mu)"];
 return`<button class="k s cdc${sel?" on":""}" onclick="cdSel('${k}')" aria-pressed="${sel}" style="text-align:left;${sel?"outline:2px solid var(--br);":""}"><b>${esc(o.t)}</b> <span class="tag" style="color:${tag[1]}">${esc(tag[0])}</span><small class="m" style="display:block">${esc(o.term)} · ${esc(o.el)}</small></button>`}
function detailH(k,nx){const o=officeFor(k),a=avail(k,nx),lg=legal(k),v=viab(k),inc=incOf(k,nx),fld=fieldOf(k,nx),X=G.exp&&G.exp.k==k&&G.exp.yr==nx?G.exp:null,open=filingOpen(),run=G.run==k;
 const ck=i=>`<div class="n"><small class="${i.ok?"up":"dn"}">${i.ok?"✓":"✗"}</small> ${esc(i.t)} <small class="m">${i.need?`${esc(String(i.have))} / ${esc(String(i.need))}`:esc(String(i.have))}${i.note?" — "+esc(i.note):""}</small></div>`;
 const who2=inc?`${inc===G.me?"You":esc(inc.nm)} ${inc===G.me?"":`<small class="m">(${esc(PN(inc.p))}${inc.yrs!=null?`, ${inc.yrs} year${inc.yrs==1?"":"s"} in office`:""})</small>`}`:`<small class="m">No sitting incumbent; ${k=="seat"?"the seat is open or contested":"an open race"}.</small>`;
 const dates=k=="seat"&&G.off>=0&&!a.ok?"":`<div class="n"><b>Filing:</b> ${filingOpen()?`open until the end of March ${nx}`:`<span class="dn">closed — it ended in March ${nx}</span>`}</div><div class="n"><b>Primary:</b> second quarter of ${nx} <small class="m">· Debates: third quarter</small></div><div class="n"><b>General election:</b> ${esc(elDay(nx))}</div>`;
 let act="";
 if(!a.ok)act=`<p class="m">${esc(a.why)} Nothing to declare for this office this cycle.</p>`;
 else if(!lg.ok)act=`<p class="m"><b>You cannot run:</b> ${esc(lg.bar)}.</p>`;
 else if(run&&G.camp&&!G.camp.dead&&G.camp.k==k)act=`<p class="m"><b>${k=="seat"&&G.off>=0?"You are defending your seat.":"You are a declared candidate."}</b> Manage the campaign below.</p>`;
 else if(!open&&k!=G.run)act=`<p class="m">The filing deadline has passed for this year’s election.</p>`;
 else if(CD.ask==k)act=`<div class="c" style="background:var(--p2);margin:8px 0"><h3>${ic("ballot",14)} Declaring for ${esc(o.t)}</h3>${consequences(k).map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}<p><button onclick="cdFile('${k}')">File as a candidate</button> <button class="s" onclick="cdCancel()">Not yet</button></p></div>`;
 else act=`<p><button onclick="cdAsk('${k}')">${k=="seat"&&G.off>=0?"Seek re-election":"Declare candidacy"}…</button> ${k!="seat"?`<button class="s" onclick="sound('${k}')">Sound out party leaders <small>(1 slot)</small></button> <button class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>`:""}</p>`;
 return`<div class="c"><h3>${esc(o.t)} <small class="m">${esc(o.term)}</small></h3><p class="m">${esc(a.why)}</p>
 <div class="cols"><div><h3 class="ch">What the office does</h3>${o.pw.map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}<h3 class="ch" style="margin-top:12px">Legal eligibility <small class="m">(not a measure of ability)</small></h3>${lg.items.map(ck).join("")}<small class="m">${esc(o.law)}</small></div>
 <div><h3 class="ch">Political viability: <b>${esc(v.lbl)}</b></h3>${v.items.length?v.items.map(i=>`<div class="n"><small class="${i.fr>=1?"up":"dn"}">${i.fr>=1?"✓":"○"}</small> ${esc(i.t)} <small class="m">${i.need?`${esc(String(i.have))} / ${esc(String(i.need))}`:esc(String(i.have))}</small></div>`).join("")+`<small class="m">Nothing here is required. Experience, recognition, money and endorsements decide how voters see you, and a thin record makes the race uphill.</small>`:`<small class="m">${k=="seat"?"Incumbency and your record carry into the race.":""}</small>`}
 <h3 class="ch" style="margin-top:12px">The race</h3><div class="n"><b>Constituency:</b> ${esc(distOf(k,nx))}</div><div class="n"><b>Incumbent:</b> ${who2}</div>${fld.length?`<div class="n"><b>${G.camp&&G.camp.k==k&&G.camp.yr==nx&&!G.camp.dead?"Current opponents":"Potential opponents"}:</b> ${fld.map(x=>`${esc(x.nm)} <small class="m">(${esc(x.p)})</small>`).join(", ")}</div>`:`<div class="n"><b>Rivals:</b> <small class="m">${k=="gov"||k=="pres"?"No one has said anything yet.":"No named challengers are known yet."}</small></div>`}
 <h3 class="ch" style="margin-top:12px">Calendar</h3>${dates}</div></div>
 ${X?`<h3 class="ch">What party leaders told you <small class="m">(${esc(qlab(X.q))})</small></h3>${X.rep.map(r=>`<div class="n"><b>${esc(r.nm)}</b> ${esc(r.t)}.</div>`).join("")}`:""}
 ${act}</div>`}
function cdView(){const nx=NEXTY();if(!CD.sel||!OFC[CD.sel])CD.sel=G.run&&G.run!="none"?G.run:"seat";
 const none=`<button class="k s cdc${G.run=="none"?" on":""}" onclick="cdAsk('none')" style="text-align:left"><b>Not running</b> <span class="tag" style="color:var(--mu)">${G.run=="none"?"Current plan":"Sit out"}</span><small class="m" style="display:block">Build your record and relationships instead.</small></button>`;
 const conf=CD.ask=="none"?`<div class="c" style="background:var(--p2)"><h3>${ic("ballot",14)} Sitting out the ${nx} election</h3>${consequences("none").map(t=>`<div class="n">• ${esc(t)}</div>`).join("")}<p><button onclick="cdFile('none')">Confirm</button> <button class="s" onclick="cdCancel()">Not yet</button></p></div>`:"";
 return`<div class="c"><h3>${ic("ballot",14)} The ${nx} election</h3><p class="m">Choose a path. You may explore offices freely. Eligibility, election timing and filing deadlines govern declaration; how far you get depends on the campaign you build.</p>
 <div class="g" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">${CDO.map(k=>candCard(k,nx)).join("")}${none}</div></div>${conf}${detailH(CD.sel,nx)}`}
