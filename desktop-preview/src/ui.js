"use strict";
// Shell, opening, nation map, drafting desk, elections, press, and the drawers (profile, help, menu).
let PRO=null,HLP=0,MNU=0,NWS="led",SSEL="",PQ="";
const HELP={guide:"Optional suggestions based on your district and what you have done. They tick themselves off. There is no required path; hide the card any time.",cau:"Caucuses are standing coalitions of members who share a concern. The chair reads each bill on the subject and the caucus backs or opposes it; members, loyal ones especially, tend to follow. Amend a bill and the chair re-reads it. If you join, the chair expects you to stand with the caucus, and your votes are remembered.",dist:"District names and boundaries are fictional. Urbanization by state is based on approximate public Census figures; the mix of district types, incomes, industries and leans inside a state is generated to resemble how real legislatures are built. Districts drift a little each election (suburbs one way, farm country the other).",nid:"Name identification is the share of voters who have heard of you. You hold no office, so there is no job approval to measure; the Press screen shows your Poll Watch report.",appr:"Job approval is the public’s view of how you do your job, built from your record: laws passed, promises kept, constituent service, failures and scandals. It feeds the polls on election day.",org:"Volunteer organization: the people who knock doors, call voters and show up. It decays about 6% a quarter, so it has to be kept up in the field; it cannot be bought.",allies:"Party allies: members of your party who like you enough to back you. Work their races and committees to earn them.",staff:"Staff. Each staffer adds a schedule slot and a bill a quarter, and draws a salary from your office budget.",
 slots:"Your schedule: the meetings and actions you can take this quarter, shown as filled pips. Meeting someone who does not yet trust you uses a slot; people who trust you take your call for free. Slots refill each quarter.",bud:"Your office budget pays staff salaries and legislative counsel for amendments. It refills each quarter according to your office.",funds:"Campaign funds come from donors and pay for public rallies and campaigns. They are separate from your office budget.",mom:"Momentum is how hard you are pressing a bill. It fades every quarter; talking to members, amending and rallying keep it alive.",trust:"Trust comes only from what has happened between you: votes, kept or broken promises, favors and slights. Time softens most of it.",word:"Your word is the share of commitments you kept. Members and groups hear when you break one.",stf:"Staff add schedule slots and let you prepare more bills each quarter, but their salaries come from your office budget.",plat:"Your platform is what you promised voters to focus on. Passing laws on these issues earns credit; ignoring them for a year costs you."};
const hp=k=>`<span class="hp" tabindex="0"${typeof document!=="undefined"&&document.documentElement.dataset.ch95&&typeof tab!=="undefined"&&tab==="Office"?' role="img" aria-label="'+esc("Help: "+(HELP[k]||k))+'"':""} data-t="${esc(HELP[k]||"")}">?</span>`;
const spark=a=>{if(a.length<2)return"";const mn=Math.min(...a),mx=Math.max(...a),r=mx-mn||1;return`<svg viewBox="0 0 100 24" width="100%" height="24"><polyline fill="none" stroke="var(--br)" stroke-width="1.6" points="${a.map((v,i)=>`${i/(a.length-1)*100},${22-(v-mn)/r*20}`).join(" ")}"/></svg>`};
const seg=it=>{const t=it.reduce((a,x)=>a+x[1],0)||1,c=i=>`hsl(${i*47+30} 38% 52%)`;return`<div style="display:flex;height:12px;border-radius:6px;overflow:hidden;margin:6px 0">${it.map((x,i)=>`<i title="${esc(x[0])}" style="width:${x[1]/t*100}%;background:${c(i)}"></i>`).join("")}</div><small class="m">${it.map((x,i)=>Math.round(x[1])?`<span style="white-space:nowrap"><i class="seg-sw" style="background:${c(i)}" aria-hidden="true"></i> ${esc(x[0])} $${Math.round(x[1])}</span>`:"").filter(Boolean).join(" &nbsp;")}</small>`};
const col=(v,k)=>{if(k=="lean")return !Number.isFinite(v)||v===0?"#52616b":`hsl(${v>0?208:10} ${30+Math.min(30,Math.abs(v)*.8)}% ${47+Math.min(13,Math.abs(v)*.3)}%)`;const r={u:[3,9],pov:[7,17],h:[3,9],mood:[3,-3]}[k]||[0,1],t=cl((v-r[0])/(r[1]-r[0]),0,1);return`hsl(${130-130*t} 38% 38%)`};
const OFF=()=>OFFN();
const STN={AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming",DC:"District of Columbia"};
const sn=id=>STN[id]||id;
// ---- nation: map, state conditions, charts
// The content column is the app's scroll region: the command bar takes its own space below it (src/interface.css), so the
// document itself never scrolls while the shell is up. Anything that used to move the window moves this instead.
function appMain(){return typeof document!="undefined"&&document.querySelector?document.querySelector(".shell > .main"):null}
// WCAG 2.4.1: the first Tab stop on every screen lets a keyboard user skip the 25 navigation stops and land on the screen content itself
function skipToMain(){const m=document.getElementById("main-content");if(m){const a=appMain();if(a)a.scrollTop=0;m.focus();m.scrollIntoView({block:"start"})}return false}
// CH103: read-only, opt-in comparison; no simulation or save writes.
const ch103On=()=>typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch103")==="1";
const ch103Signed=(v,n=1)=>Number.isFinite(v)?sg(v,n):"—";
function ch103Value(k,v){
 if(!Number.isFinite(v))return "Not recorded";
 if(k==="lean"){const n=Math.round(v);return n===0?"Even":(n>0?"D+":"R+")+Math.abs(n)}
 if(k==="h")return homeYrs(v);
 if(k==="w")return "$"+f1(v)+"k";
 if(k==="pop")return f2(v)+"M";
 if(k==="mood")return moodWord(v);
 if(k==="mig")return ch103Signed(v)+"%";
 return f1(v)+"%";
}
const nationTxt=n=>`The national economy is ${n.rec?"in recession":n.gap>1.5?"running hot":n.gap<-1.5?"weaker than usual":"not far from its usual size"}${n.rec||!Number.isFinite(n.gg)?"":n.gg<0?" and shrinking":n.gg<1.5?" and growing slowly":" and growing"}. Prices are rising ${f1(n.inf)}% a year, ${f1(n.u)}% of workers are out of a job, and the Federal Reserve’s interest rate is ${f1(n.r)}%. ${G.off===2?"You are the President.":`The President is ${G.prs&&G.prs.nm?esc(G.prs.nm)+", a":"a"} ${(G.prs&&G.prs.p||n.pp)==="D"?"Democrat":(G.prs&&G.prs.p||n.pp)==="I"?"independent":"Republican"}.`}`;
function ch103Tip(id,k){return sn(id)+": "+(G.S[id]?ch103Value(k,G.S[id][k]):"Not recorded")}
function ch103Select(id){
 if(!Object.hasOwn(G.S,id))return;
 const active=document.activeElement, map=active?.matches(".nation-atlas path.st[data-id]");
 SSEL=id;render();
 if(map){document.querySelector('.nation-atlas path.st[data-id="'+id+'"]')?.focus({preventScroll:true})}
}
function ch103Picker(sid){
 return `<label class="c103-state-pick" for="c103-state">State <select id="c103-state" onchange="ch103Select(this.value)">${Object.keys(G.S).sort((a,b)=>sn(a).localeCompare(sn(b))).map(id=>`<option value="${esc(id)}"${id===sid?" selected":""}>${esc(sn(id))}${id===G.home?" (home)":""}</option>`).join("")}</select></label>`;
}
// One subject for the page: the state on show among the fifty. A President's page is about the country itself.
const natTitleH=()=>{const id=SSEL&&G.S[SSEL]?SSEL:G.home;return`${G.off===2&&id===G.home?"The fifty states":esc(sn(id))+" among the fifty states"} <time class="nat-q">${esc(dt())}</time>`};
// On the first day nothing has changed yet, so the list says how far home stands from the average state instead.
// Who governs the home state today, read from the two chambers and the governor's office.
function homeRuleH(){const pn=p=>p==="D"?"Democrat":p==="R"?"Republican":"independent",row=ch=>{const M=members(ch);if(!M||!M.length)return"";const n={D:0,R:0,I:0};for(const m of M)n[m.p]=(n[m.p]||0)+1;const t=n.D===n.R?"Evenly split":n.D>n.R?"Democrats":"Republicans",a=Math.max(n.D,n.R),b=Math.min(n.D,n.R);return`<tr><th scope="row">${CHN[ch]}</th><td>${t}, ${a} to ${b}${n.I?`, ${nn(n.I,"independent")}`:""}</td></tr>`};
 return`<table class="c103-comparison c103-rule"><tbody><tr><th scope="row">Governor</th><td>${G.off===1?"You":G.gov&&G.gov.nm?`${esc(G.gov.nm)}, ${pn(G.gov.p)}`:"Vacant"}</td></tr>${row("SS")}${row("SH")}</tbody></table>`}
function ch103Dossier(sid){
 const s=G.S[sid],h=G.S[G.home],own=sid===G.home;
 const def=[["u","Unemployment"," points",1],["w","Average pay","k",1],["pov","Poverty"," points",1],["h","Home price"," years",1],["pop","Population","M",2],["lean","Partisan lean"," points",0]];
 const delta=(k,a,b,suf,n)=>{if(!Number.isFinite(a)||!Number.isFinite(b))return "—";let v=+(a-b).toFixed(n);return k==="w"?(v>0?"+":v<0?"−":"")+"$"+Math.abs(v).toFixed(n)+suf:ch103Signed(v,n)+suf};
 const table=`<table class="c103-comparison"><thead><tr><th scope="col">Measure</th><th scope="col">${esc(sn(sid))}</th>${own?"":`<th scope="col">${esc(sn(G.home))}</th><th scope="col">Difference</th>`}</tr></thead><tbody>${def.filter(d=>!own||d[0]==="pop"||d[0]==="lean").map(([k,l,suf,n])=>`<tr><th scope="row">${l}</th><td>${esc(ch103Value(k,s[k]))}</td>${own?"":`<td>${esc(ch103Value(k,h[k]))}</td><td>${esc(delta(k,s[k],h[k],suf,n))}</td>`}</tr>`).join("")}</tbody></table>`;
 return `<div class="c103-dossier"><div class="c103-record-head"><h3>${esc(sn(sid))}</h3><span>${own?"Your state":"Compared with "+esc(sn(G.home))}</span></div>${own?`<p class="c103-lean">${Math.round(Math.abs(s.lean))?`${esc(sn(sid))} leans ${s.lean>0?"Democratic":"Republican"} by ${nn(Math.round(Math.abs(s.lean)),"point")}.`:`${esc(sn(sid))} is evenly split between the parties.`}</p>`:table}${own?"":`<p class="c103-note">A plus sign means ${esc(sn(sid))} has more than ${esc(sn(G.home))}. For partisan lean, plus is more Democratic.</p>`}${own?homeRuleH():`<div class="c103-notes"><h4>What is behind these figures</h4><p>${esc(s.why.u||"No data yet.")}</p>`}${own?"":`<p>${esc((s.why.b||"").replace(/It has [^.]*\./,`It has ${resTxt(s.res)} per person.`))}</p></div>`}</div>`;
}

function vO(){if(MET==="u"&&!vO.auto){const u=Object.values(G.S).map(x=>x.u).filter(Number.isFinite);if(u.length&&Math.min(...u)===Math.max(...u)){MET="lean";vO.auto=1}}const h=G.S[G.home],H=h.hist,sid=SSEL&&G.S[SSEL]?SSEL:G.home,s=G.S[sid],mets={lean:"Partisan lean",u:"Unemployment",pov:"Poverty",h:"Home price",hd:"Financial hardship",mig:"Net migration",mood:"Voter mood"},
 K=[["u","Unemployment",f1(h.u)+"%",0],["w","Average pay",`$${f1(h.w)}k`,1],["pov","Poverty",f1(h.pov)+"%",3],["h","Home price",homeYrs(h.h),4],["pop","Population",f2(h.pop)+"M",2],["b","Rainy-day fund",(Math.round(h.res)<0?`$${Math.abs(Math.round(h.res))} in debt each`:`$${Math.abs(Math.round(h.res))} each`),5]],cg=h.w/h.w0,qs=H.map((_,i)=>qlab(G.n.q-H.length+1+i)),kk=K.find(k=>k[0]==kp)||K[0];
 const rv=Object.keys(TX).map(k=>[TX[k],y(h)*RF[k]*h.tx[k]/100*(k=="corp"?h.inv:1)]),sp=[...Object.keys(CATS).map(k=>[CATS[k],h.sp[k]*cg]),["other",h.oth*cg]],fit=(L,t)=>{/* the parts shown always add up to the total the page states: what the model books elsewhere (prisons, program costs, lost or extra tax) goes to "other", or is taken evenly off the parts */const a=L.reduce((x,p)=>x+p[1],0),d=t-a;if(!Number.isFinite(t)||!(a>0)||Math.abs(d)<.5)return;if(d>0){const o=L.find(p=>p[0]==="other");if(o)o[1]+=d;else L.push(["other",d])}else for(const p of L)p[1]*=t/a},ser=H.map(x=>x[kk[3]]),avg=["u","w","pov","h"].includes(kk[0])?natAvg(kk[3]):null;
 fit(rv,h.rv);fit(sp,h.tot);return`<div class="cols"><div><div class="c nation-atlas"><h3><label for="c103-metric">Show</label> <select ${ch103On()?'id="c103-metric"':""} aria-label="National map metric" onchange="MET=this.value;render()" >${Object.keys(mets).map(k=>`<option value="${k}" ${k==MET?"selected":""}>${mets[k]}</option>`).join("")}</select></h3>
 ${ch103On()?ch103Picker(sid):""}
 ${usMap({fill:mapCol,sel:ch103On()?sid:SSEL,home:G.home,click:ch103On()?"ch103Select":"selSt",tip:id=>ch103On()?ch103Tip(id,MET):G.S[id]?`${sn(id)}: ${f1(G.S[id][MET])}${MET=="lean"?" (+ is Democratic)":""}`:sn(id)})}
 ${nationMapLegend(MET)}</div>
 <div class="c nation-trend"><h3>${ic("chart",14)} ${esc(kk[1])} in ${sn(G.home)}${avg?" and the average state":""}</h3>${ser.length<2&&typeof cpEconFirstH==="function"&&["u","w","pov","h"].includes(kk[0])?(S=>cpEconFirstH(S,S.T.find(t=>t[7]===kk[0]),1))(cpEconSrc("st")):lineChart([{n:(avg?sn(G.home)+" · ":"")+({u:"Percent of workers without a job",w:"Thousands of dollars a year",pov:"Percent of residents",h:"Years of income",pop:"Millions of people",b:"Dollars for each resident"}[kk[0]]||kk[1]),c:"var(--br)",d:ser},...(avg?[{n:"The average state",c:"#9db4c8",d:avg}]:[])],{labels:qs,area:1,title:kk[1],...ecSpan(avg?[...ser,...avg]:ser)})}<p class="m">${esc(h.why[kk[0]]||"Advance a quarter to see what is driving this.")}</p></div></div>
 <div class="stack"><div class="c nation-state-record">${ch103On()?ch103Dossier(sid):`<h3>${esc(sn(sid))}${sid==G.home?" · your state":""}</h3><div class="g nation-state-values" style="grid-template-columns:1fr 1fr">${[["Unemployment",f1(s.u)+"%"],["Average pay",`$${f1(s.w)}k`],["Poverty",f1(s.pov)+"%"],["Housing ratio",f2(s.h)],["Population",f2(s.pop)+"M"],["Lean",(s.lean>0?"D+":"R+")+Math.abs(Math.round(s.lean))]].map(x=>`<div><small class="m">${x[0]}</small><br><b>${x[1]}</b></div>`).join("")}</div><p class="m">${esc(s.why.u||"No data yet.")}</p><p class="m">${esc(s.why.b||"")}</p>`}</div>
 <div class="c nation-metric-panel"><h3>${ic("chart",14)} Conditions at home</h3><p class="m nation-metric-help">${H.length>1?`What has changed since ${qs[0]}. Choose a measure to see its chart.`:"Choose a measure to see it beside the lowest and highest states. Changes show from next quarter."}</p><div class="g nation-metric-grid" style="grid-template-columns:1fr 1fr">${K.map(k=>`<button class="k s ${k[0]==kk[0]?"on":""}" aria-pressed="${k[0]==kk[0]}" onclick="kp='${k[0]}';render()"><small>${k[1]}</small><b>${esc(natChange(k[0],k[2],H.length>1?H[H.length-1][k[3]]-H[0][k[3]]:null))}</b>${spark(H.map(x=>x[k[3]]))}<span class="nation-metric-indicator" aria-hidden="true">${k[0]==kk[0]?(H.length>1?"✓ Showing trend":"✓ Showing"):H.length>1?"View trend →":["u","w","pov","h"].includes(k[0])?"Compare →":""}</span></button>`).join("")}</div></div>
 <div class="c nation-budget"><h3>${ic("coin",14)} ${ch103On()?esc(sn(G.home))+" budget per person":"State budget per person"}</h3><small class="m" style="display:block">Revenue, ${h.why.b?"$"+Math.round(h.rv).toLocaleString("en-US")+" in all":"by source"}</small>${seg(rv)}<small class="m" style="display:block;margin-top:8px">Spending, ${h.why.b?"$"+Math.round(h.tot).toLocaleString("en-US")+" in all":"by purpose"}</small>${seg(sp)}</div>
 <div class="c nation-conditions${G.off===2?" first":""}"><h3>National conditions</h3><p class="m">${esc(nationTxt(G.n))}</p></div></div></div>`}
// The picker under the map says what moved, not the level: the level of the first four stands beside the map already. Population and savings stand nowhere else, so they keep theirs.
function natChange(k,now,d){const own=k==="pop"||k==="b",v=Math.abs(d||0),t=k==="u"||k==="pov"?f1(v)+(f1(v)==="1.0"?" point":" points"):k==="w"?"$"+f1(v)+"k":k==="h"?f1(v)+" years":k==="pop"?f2(v)+"M":"$"+Math.round(v),none=d==null||!/[1-9]/.test(t),c=none?d==null?"":"About the same":(d>0?"Up ":"Down ")+t;
 return own?d==null?now:now+", "+c.charAt(0).toLowerCase()+c.slice(1):c}
// The same measure for the average state, quarter by quarter, from each state's own record. Only where every state holds as many quarters as home does.
function natAvg(i){const S=Object.values(G.S).map(s=>s.hist||[]),n=(G.S[G.home].hist||[]).length;return i==null||n<2||S.some(r=>r.length!==n||!Number.isFinite(r[0][i]))?null:Array.from({length:n},(_,q)=>S.reduce((a,r)=>a+r[q][i],0)/S.length)}
function atlasMetricColor(t){t=cl(t,0,1);const a=[65,131,145],b=[211,164,93];return "rgb("+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(",")+")"}
function nationMapLegend(metric){
 const values=Object.values(G.S).map(x=>x[metric]).filter(Number.isFinite),lo=Math.min(...values),hi=Math.max(...values),unit=["u","pov"].includes(metric)?"%":"",fmt=v=>ch103On()?ch103Value(metric,v):f1(v)+unit;
 const scale=metric==="lean"?'<div class="atlas-legend-parties"><span><i style="background:#c78672"></i>Republican lean</span><span><i style="background:#52616b"></i>Even</span><span><i style="background:#73a1c7"></i>Democratic lean</span></div>':!values.length?'<p class="m">No metric data</p>':lo===hi?'<p class="m">All states have the same recorded value: '+fmt(lo)+'</p>':'<div class="atlas-scale"><div class="atlas-gradient" style="background:linear-gradient(90deg,'+rankHeat([0,1],natGood(metric)).at(0)+','+rankHeat([0,1],natGood(metric)).at(.5)+','+rankHeat([0,1],natGood(metric)).at(1)+')"></div><div><span>Lowest · '+fmt(lo)+'</span><span>Highest · '+fmt(hi)+'</span></div></div>';
 return '<div class="nation-map-legend atlas-key" aria-label="Map color legend">'+scale+'<div class="atlas-legend-parties"><span><i class="atlas-home-key"></i>Home state</span><span><i class="atlas-selected-key"></i>Selected state</span></div></div><p class="m nation-map-caption">Click a state to see its figures. '+(metric==="lean"?"":"Colors follow rank: teal is the better end, red the worse.")+'</p>'+"";
}
function mapCol(id){const s=G.S[id];if(!s||!Number.isFinite(s[MET]))return "#394854";if(MET==="lean")return col(s[MET],"lean");const v=Object.values(G.S).map(x=>x[MET]).filter(Number.isFinite),mn=Math.min(...v),mx=Math.max(...v);return mx===mn?"#52616b":rankHeat(v,natGood(MET)).of(s[MET])}
// Measures where more is better; for the others less is better.
const natGood=k=>k==="mood"||k==="mig";

const selSt=id=>{SSEL=id;render()};
// ---- laws
const badge=p=>p.sup=="partial"?'<span title="Partially supported: simplified model">◐</span>':'<span title="Fully supported">●</span>';
const SQ={pending:"scheduled",active:"in force",ended:"ended",done:"done",void:"struck down or canceled",enj:"suspended by a court"};
// What a law has done so far, in words a reader knows. Every key a provision records in it.out needs a line here (tests/law-outcome-words-1230.test.js). "" means there is nothing to report yet.
const outN=n=>n>=1e9?`${f1(n/1e9)} billion`:n>=1e6?`${f1(n/1e6)} million`:Math.round(n).toLocaleString("en-US");
const OUTW={spent:v=>`$${outN(v)} spent`,admin:v=>`$${outN(v)} to run it`,revenue:v=>v<0?`$${outN(-v)} less tax collected`:`$${outN(v)} more tax collected`,forgoneRevenue:v=>`$${outN(v)} in tax not collected`,improper:v=>`$${outN(v)} paid out by mistake`,
 homesCompleted:v=>`${outN(v)} homes finished`,started:v=>`${outN(v)} homes started`,eligible:v=>`${outN(v)} people can get it`,enrolled:v=>`${outN(v)} people get it`,claims:v=>`${outN(v)} people claim it`,unitCost:v=>`$${outN(v)} for each home`,
 incomeShare:v=>`it covers ${Math.round(v*100)}% of all income`,rate:v=>`tariffs are ${f1(v)} points above normal`,retaliation:v=>`other countries match about ${Math.round(v*100)}% of it`,level:v=>Math.abs(v)<.5?"":`legal immigration is ${Math.round(Math.abs(v))}% ${v<0?"below":"above"} its usual level`,
 index:v=>Math.abs(v-1)<.005?"":`defense spending is ${Math.round(Math.abs(v-1)*100)}% ${v<1?"below":"above"} where it began`,rentGap:v=>v>=.1?`rents are ${f1(v)}% lower than without it`:"no effect yet: rents rise more slowly than the limit",suppressedPressure:()=>"",superseded:()=>""};
const OUTUS=new Set(["rate","retaliation","level","index"]);
const outSay=(k,v)=>OUTW[k]&&Number.isFinite(v)&&(v||k=="rentGap")?OUTW[k](v):"",outsOf=it=>{const L=Object.entries(it.out||{}).map(([k,v])=>[k,outSay(k,v)]).filter(x=>x[1]),i=it.fed?L.findIndex(x=>!OUTUS.has(x[0])):-1;if(i>=0)L[i][1]=`in ${sn(G.home)}, ${L[i][1]}`;return L.map(x=>x[1])}; // a federal law is counted in the player's own state, so the first count says so
// Read-only policy record grounded in actual enactment and recorded outcome reviews.
function policyOutcomeH(s,compact=false){
 const l=policyLaw(s,h0()),age=Math.max(0,G.n.q-s.q),reviews=s.lg||{},keys=[2,6,12],latest=keys.filter(k=>reviews[k]).at(-1),e=latest?reviews[latest]:null;
 const counts={};for(const it of l?.items||[])counts[it.st]=(counts[it.st]||0)+1;
 const next=keys.find(k=>!reviews[k]&&k>age),scope=(s.scope==="F"||l?.fed)?"Federal":"State";
 const status=Object.entries(counts).map(([k,n])=>n+" "+(SQ[k]||k)).join(" · ");
 const changes=e?[["Unemployment",e.du],["Poverty",e.dp],["Housing cost / income",e.dh]].filter(([,v])=>Number.isFinite(v)):[];
 let html='<section class="c policy-outcome" data-policy-bill="'+(Number(s.id)||0)+'"><header><small class="command-kicker">'+scope+' law · enacted '+esc(qlab(s.q))+'</small><h3>'+esc(s.t)+'</h3></header><p class="m">'+(l?esc(status||"No provision records"):"Exact enacted record unavailable")+' · '+qCount(age)+' since enactment</p>';
 html+='<div class="policy-checkpoints">'+keys.map(k=>'<span class="'+(reviews[k]?"complete":"")+'">'+(reviews[k]?"✓ ":"")+k+'Q '+(reviews[k]?"reviewed":age>=k?"not recorded":"pending")+'</span>').join("")+'</div>';
 if(e){html+='<p><b>Latest review: '+latest+' quarters after enactment.</b> '+["Inconclusive","Limited evidence","Moderate evidence","Stronger evidence"][Math.max(0,Math.min(3,e.ev?.n||0))]+'.</p>';
 if(!compact){const bdK={Unemployment:"u",Poverty:"p","Housing cost / income":"h"},quiet=(name,v)=>{const b=e.bd&&e.bd[bdK[name]];return Number.isFinite(b)&&Math.abs(v)<b};
 html+='<div class="policy-measures">'+changes.map(([name,v])=>quiet(name,v)?'<div><small>'+esc(name)+'</small><b title="Smaller than the usual swing between states, so it cannot be told apart from chance.">within normal swing</b></div>':'<div><small>'+esc(name)+'</small><b>'+sg(v)+(name==="Housing cost / income"?"×":" points")+'</b></div>').join("")+'</div><p class="m">Adjusted comparisons, not proof of a law’s causal effect.</p>';if(e.ev?.why?.length)html+='<details><summary>What limits the evidence?</summary><ul>'+e.ev.why.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ul></details>'}}
 else html+='<p class="m">No outcome review has been recorded yet. '+(next?"Next scheduled review: "+esc(qlab(s.q+next))+".":"")+'</p>';
 if(!compact)html+='<p class="m">'+(Number.isFinite(s.w)?"Recorded voter reaction: "+sg(s.w)+". ":"")+(s.rx?.length?esc(s.rx.join("; "))+".":"")+'</p>';
 return html+'</section>';
}
// What happened since one law passed, as a picture: the game's own verdict first (lgStory, the same one History shows), then its review (lawLedger) set against the full normal swing between states, with the state's figure then and now.
// Laws that overlap share the same figures, so a difference is called good or bad only when the verdict itself says the evidence is good enough.
// Unemployment, poverty and housing cost are the three measures the review keeps, and lower is better for each. Reads the record only.
function lawChangedH(L){
 const h=h0(),s=(G.snap||[]).concat(G.nlaws||[]).find(x=>(!x.state||x.state===G.home)&&policyLaw(x,h)===L),K=[2,6,12],R=s&&s.lg||{},k=K.filter(x=>R[x]).at(-1),e=k?R[k]:null,H=h.hist||[],a=H[H.length-1-(G.n.q-L.q)],b=H[H.length-1],here=esc(sn(G.home)),ago=G.n.q-L.q,idle=L.items.length>0&&L.items.every(it=>it.p.t==="tax"&&it.rt&&it.rt.taxDelta===0);
 if(!e&&!ago)return`<p class="lc-none">Passed this quarter, so there is nothing to measure yet.${s?` The first review comes in ${esc(qlab(s.q+2))}.`:""}</p>`;
 const M=[["Unemployment","du","u",0,v=>f1(v)+"%"," points",1],["Poverty","dp","p",3,v=>f1(v)+"%"," points",1],["Cost of a home","dh","h",4,v=>f1(v),"",2]];
 const row=([n,f,m,i,fm,un,dg])=>{const v=e&&Number.isFinite(e[f])?e[f]:null,w=e&&e.bd&&Number.isFinite(e.bd[m])?e.bd[m]:null,then=a&&b?`${fm(a[i])}${i===4?" years of income":""} then, ${fm(b[i])} now`:"";
  if(v==null)return`<li><b>${n}</b><span class="lc-now">${then}</span></li>`;
  const q=w!=null&&Math.abs(v)<=w,mx=Math.max(Math.abs(v),w||0,.01)*1.35,x=t=>(50+t/mx*50).toFixed(1),amt=Math.abs(v).toFixed(Math.abs(v)<.1?2:dg),zero=+amt===0,say=q||zero?"No clear change":`${amt}${un}${i===4?" years":""} ${v<0?"below":"above"} the trend elsewhere`;
  return`<li class="${q||zero?"lc-q":!sure?"lc-n":v<0?"lc-g":"lc-b"}"><b>${n}</b><span class="lc-track" role="img" aria-label="${n}: ${say}">${w!=null?`<i class="lc-band" style="left:${x(-w)}%;width:${(w/mx*100).toFixed(1)}%"></i>`:""}<i class="lc-mid"></i><i class="lc-dot" style="left:${x(v)}%"></i></span><em>${say}</em><span class="lc-now">${then}</span></li>`};
 const st=e&&typeof lgStory==="function"?lgStory(s):null,sure=!!st&&["good","bad","mixed","hint"].includes(st.v.k),far=M.some(([,f,m,i])=>{const v=e&&e[f],w=e&&e.bd&&e.bd[m];return Number.isFinite(v)&&Number.isFinite(w)&&Math.abs(v)>w&&Math.abs(v)>=.05});
 const next=s?K.find(x=>!R[x]&&s.q+x>G.n.q):null,why=e&&e.ev&&e.ev.why||[];
 const verdict=st?`<div class="lc-verdict lc-v-${st.v.k}"><b>${esc(st.v.l)}</b>${sure&&st.g.length?`<p>Better: ${esc(st.g.join("; "))}.</p>`:""}${sure&&st.b.length?`<p>Worse: ${esc(st.b.join("; "))}.</p>`:""}${!sure&&far?`<p>${here} has moved differently from the other states, but nothing shows that this law is the reason.</p>`:""}<p>${["Not sure","Weak evidence","Fair evidence","Good evidence"][Math.max(0,Math.min(3,e.ev?e.ev.n||0:0))]}${why.length?`: ${esc(why.join("; "))}`:""}.</p></div>`:"";
 return`${verdict}${e?`<p class="lc-say">Checked ${k} quarters after it passed, against the other states.${next?` Next check: ${esc(qlab(s.q+next))}.`:""}${idle?" This law moved no tax rate, so any difference below has other causes.":""}</p>`:`<p class="lc-say">${s?`Not checked against the other states yet.${next?` First check: ${esc(qlab(s.q+next))}.`:""}`:"This law has not been compared with other states."} Here is how ${here} has moved since it passed, for any reason.</p>`}<ul class="lc">${M.map(row).join("")}</ul>${e?`<p class="lc-key"><i class="lc-band"></i> <span>normal swing between states</span> <i class="lc-dot"></i> ${here}</p><p class="lc-share">Left is lower, which is better. Laws passed close together share these figures.</p>`:""}`}
function npcLawsH(){const a=(G.nlaws||[]).filter(s=>!s.state||s.state===G.home).slice(-4).reverse();if(!a.length)return"";
 return '<section class="policy-portfolio npc-laws"><h2>Laws the legislature passed without you</h2><p class="m">Carried by other members. They change the state the same way your laws do, and are measured the same way: against the other states, with the normal swing shown as “±”. A law you voted for counts in your own record.</p>'+a.map(s=>policyOutcomeH(s)).join("")+'</section>'}
function policyPortfolioH(){const a=(G.snap||[]).slice(-6).reverse();return a.length?'<section class="policy-portfolio"><h2>Your laws in practice</h2><p class="m">Follow implementation, court interruptions, measured outcomes and political reactions. Latest six accomplishments; all enacted laws remain below.</p>'+a.map(s=>policyOutcomeH(s)).join("")+'</section>':""}
// Native desktop law register. Derive status from provisions, not the aggregate engine flag.
const LR_LABEL={inforce:"In force",sched:"Scheduled",susp:"Suspended",struck:"Struck down",repealed:"Repealed / withdrawn",ended:"Expired / ended",carried:"Carried out",unres:"Unresolved"};
function lawRecordCause(L){
 const order=(G.ex?.ord||[]).find(o=>(o.refs||[]).some(r=>r[0]===G.home&&r[1]===L.id));
 const other=(G.al?.lb?.[G.home]||[]).find(e=>e.lid===L.id);
 return {order,other};
}
function lawRecordInfo(L,it){
 const cause=lawRecordCause(L),blocks=Array.isArray(it.blk)?it.blk:[],ids=blocks.map(b=>"#"+b.c).join(", ");
 if(it.st==="active")return ["inforce",""];
 if(it.st==="pending")return ["sched","Starts "+qlab(it.start)];
 if(it.st==="done")return ["carried","Completed action"];
 if(it.st==="enj")return ["susp","Court suspension"+(ids?" · case "+ids:"")];
 if(it.st==="void"&&blocks.some(b=>b.m==="void"))return ["struck","Court ruling"+(ids?" · case "+ids:"")];
 if(it.st==="ended"&&it.out?.superseded)return ["ended","Replaced by a later provision"];
 if(L.st==="repealed"||it.rep){
  if(cause.other?.st==="struck")return ["struck","Court decision recorded in state history"];
  if(cause.order)return ["repealed",cause.order.st==="revoked"?"Order revoked":cause.order.st==="lapsed"?"Emergency order lapsed":"Order provision withdrawn"];
  return ["repealed","Law record marked repealed"+(it.st==="void"?" · provision canceled":"")];
 }
 if(it.st==="ended")return ["ended",it.end!=null&&it.end<=G.n.q?"Scheduled end "+qlab(it.end):"End cause not recorded"];
 return ["unres","No recorded cause for this status"];
}
// Distinguish the scheduled wording from the change that actually took
// effect. Receipts are historical facts, not estimates of broader outcomes.
function lawRecordBoundedNote(it){
 const r=it.rt||{},p=it.p||{};let amount,unit,absolute=false;
 if(Number.isFinite(r.absoluteDelta)&&["tax","mw"].includes(p.t)){amount=r.absoluteDelta;unit=p.t==="tax"?"percentage points":"dollars per hour";absolute=true}
 else if(Number.isFinite(r.taxDelta)&&p.t==="tax"){amount=r.taxDelta;unit="percentage points"}
 else if(Number.isFinite(r.bedDelta)&&p.t==="prison"){amount=r.bedDelta;unit="beds"}
 else if(Number.isFinite(r.boundedRatio)&&p.t==="defense"){amount=(r.boundedRatio-1)*100;unit="%"}
 else if(Number.isFinite(r.boundedDelta)){
  amount=r.boundedDelta;unit={mw:"dollars per hour",cmw:"dollars per hour",sp:"dollars per resident",reg:"regulation points",tariff:"percentage points",immig:"percentage points"}[p.t];
 }
 if(unit==null||!Number.isFinite(amount))return "";
 if(p.t==="tax"&&!absolute&&amount===0)return `This changed nothing: the rate was already as ${p.d<0?"low":"high"} as it can go.`;
 const val=Math.abs(amount).toLocaleString("en-US",{maximumFractionDigits:2}),dir=amount>0?"up":amount<0?"down":"unchanged";
 const usd2=Math.abs(amount).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}),money=unit==="dollars per resident"?"$"+usd2+" per resident":unit==="dollars per hour"?"$"+usd2+" an hour":unit==="%"?val+"%":val+" "+unit;
 return "Latest change: "+(amount===0?"none":dir+" "+money)+(absolute?", measured against the rate in force at the time.":", because one law can move this only so far at a time.");
}
function lawRecordCounts(L){const counts={};for(const it of L.items){const k=lawRecordInfo(L,it)[0];counts[k]=(counts[k]||0)+1}return counts}
let LR_SEARCH="",LR_STATUS="all",LR_HOME=null;
function lawRecordMatch(L,query,status,h){return (status==="all"||Object.hasOwn(lawRecordCounts(L),status))&&(!query||((L.title+" #"+L.id+" "+L.items.map(it=>D(it.p,h,it.fed)).join(" ")).toLowerCase().includes(query.toLowerCase())))}
function lawRecordFilter(query,status){
 if(query!==null)LR_SEARCH=String(query);if(status!==null)LR_STATUS=status;
 const laws=(G.S[G.home].laws||[]),byId=new Map(laws.map(l=>[String(l.id),l]));let count=0;
 const view=document.querySelector('.view[data-screen="Laws"]');if(!view)return;
 for(const card of view.querySelectorAll(".law-record[data-law-id]")){const law=byId.get(card.dataset.lawId);card.hidden=!law||!lawRecordMatch(law,LR_SEARCH,LR_STATUS,G.S[G.home]);if(!card.hidden)count++}
 const result=view.querySelector(".law-record-result");if(result)result.textContent="Showing "+count+" of "+laws.length+" records";
 const empty=view.querySelector(".law-record-no-match");if(empty)empty.hidden=count!==0||laws.length===0;
}
function lawRecordHead(L,h,overlay){
 if(LR_HOME!==G.home){LR_HOME=G.home;LR_SEARCH="";LR_STATUS="all"}
 const provisions=L.flatMap(l=>l.items.map(it=>lawRecordInfo(l,it)[0])),n=k=>provisions.filter(x=>x===k).length,shown=L.filter(l=>lawRecordMatch(l,LR_SEARCH,LR_STATUS,h)).length;
 if(overlay)return '<div class="c"><h3>Enacted laws in '+esc(sn(G.home))+'</h3><p class="m">● fully supported · ◐ partially supported. Specify a register number when amending or repealing a law.</p></div>';
 return `<div class="c law-register${L.length?"":" law-register-empty"}"><h3>Enacted laws in ${esc(sn(G.home))}</h3><div class="law-register-summary"><div><b>${L.length}</b><small>${L.length==1?"Record":"Records"}</small></div><div><b>${n("inforce")}</b><small>${n("inforce")==1?"Provision":"Provisions"} in force</small></div>${n("sched")?`<div><b>${n("sched")}</b><small>Scheduled</small></div>`:""}${n("susp")+n("struck")?`<div><b>${n("susp")+n("struck")}</b><small>Suspended or struck</small></div>`:""}</div>
 ${L.length?`<div class="law-register-controls"><label>Search title, number or provision<input type="search" value="${esc(LR_SEARCH)}" oninput="lawRecordFilter(this.value,null)" placeholder="Search the lawbook"></label><label>Provision status<select onchange="lawRecordFilter(null,this.value)"><option value="all">All statuses</option>${Object.entries(LR_LABEL).map(([k,label])=>`<option value="${k}" ${LR_STATUS===k?"selected":""}>${label} (${n(k)})</option>`).join("")}</select></label></div><p class="law-record-result m" role="status">Showing ${shown} of ${L.length} records</p>`:""}
 <p class="m">To change a law, draft “Repeal law #123” or “Amend law #123 to …” with the number shown below.</p></div>${L.length?`<div class="c law-record-no-match" ${shown?"hidden":""}>No records match the selected filters.</div>`:""}`;
}
function lawBaselineH(h){
 const tm=k=>typeof calTerm==="function"&&calTerm(G.home,k)?calTerm(G.home,k).replace("-year term"," years"):null,rows=[["Income tax, top rate",h.tx.inc>.04?f1(h.tx.inc)+"%":"None"],["Sales tax, state rate",h.tx.sal>.04?f1(h.tx.sal)+"%":"None"],["Corporate tax, top rate",h.tx.corp>.04?f1(h.tx.corp)+"%":"None"],["Property tax",f1(h.tx.prop)+"%"],["Minimum wage","$"+f2(h.mw)+" an hour"],["Business rules, on a 0 to 10 scale (5 is typical)",f1(h.reg)],[loHouse(G.home)+" term",tm("seat")],["State Senate term",tm("ss")],["Governor’s term",tm("gov")]].filter(r=>r[1]);
 return `<div class="c law-baseline"><h3>Rules in force today in ${esc(sn(G.home))}</h3><p class="m">The state’s current tax rates, wage floor and terms of office. Only a law, a court or an election changes them.</p><div class="law-register-summary" style="grid-template-columns:repeat(3,1fr)">${rows.map(r=>`<div><b>${esc(r[1])}</b><small>${esc(r[0])}</small></div>`).join("")}</div></div>`}
// Bills now before Congress (fed) or before the home state's legislature: one count for every page that says it. Left out, `fed` follows the player's own office. Pure.
const billsFed=()=>G.off===2||G.off===4||G.off===5;
function billsNow(fed=billsFed()){return(G.bills||[]).filter(b=>["exec","conference","calendar","committee"].includes(b.st)&&(b.lvl?b.lvl==="F":!!isFedCh(b.ch))===!!fed).length}
// What is before the legislature now (pure: reads G.bills, creates nothing). A new player's lawbook is empty; this shows where the law is being made.
function lawPendingH(){try{const ST_ORD={exec:0,conference:1,calendar:2,committee:3},L=(G.bills||[]).filter(b=>Object.hasOwn(ST_ORD,b.st)&&(b.lvl?b.lvl==="F":!!isFedCh(b.ch))===(G.off===2||G.off===4||G.off===5)).sort((a,b)=>ST_ORD[a.st]-ST_ORD[b.st]||a.id-b.id);if(!L.length)return"";
 const row=b=>{const sp=b.sp&&b.sp.id?who(b.sp.id):null;return`<div class="law-pending-row"><span><b>${esc(b.t)}</b><small>${esc(STG[b.st]||b.st)} · ${esc(CHN[b.ch]||"")} · ${b.sp&&b.sp.id===0?"your bill":sp?esc(sp.nm)+" ("+esc(sp.p)+")":"leadership"}</small></span><button class="s" onclick="tab='Legislature';CHV='${b.ch}';G.foc=${b.id};render()">Open</button></div>`};
 return`<section class="doc law-pending" aria-label="Bills not yet law"><h3>${G.off===2||G.off===4||G.off===5?"Before Congress":"Before the legislature"} <small class="m">${L.length} bill${L.length===1?"":"s"} not yet law</small></h3>${L.slice(0,6).map(row).join("")}${L.length>6?`<p class="m">and ${L.length-6} more in the Chamber.</p>`:""}</section>`}catch(e){return""}}
function vLaws(){const h=G.S[G.home],qn=q=>qlab(q),big=n=>n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?Math.round(n/1e3)+"k":String(Math.round(n*100)/100);
 const L=[...(h.laws||[])].reverse(),overlay=typeof CH52!=="undefined"&&CH52.on(),head=lawRecordHead(L,h,overlay);
 const docsA=L.map((l,li)=>{const counts=lawRecordCounts(l),total=l.items.length;
 return `<div class="doc law-record" data-law-id="${l.id}" ${!overlay&&!lawRecordMatch(l,LR_SEARCH,LR_STATUS,h)?"hidden":""}><h3>${esc(l.title)} <small class="m">#${l.id} · ${l.ord?"Executive order":l.fed?"Federal law":"State law"} · ${qn(l.q)}</small>${typeof lawSponsorH==="function"?lawSponsorH(l,26):""}</h3>
 <details class="law-fold"${li<2||LR_SEARCH||LR_STATUS!=="all"?" open":""}><summary><span class="law-fold-n">${total} provision${total===1?"":"s"}</span>${total?`<span class="law-record-legend">${Object.entries(counts).map(([k,n])=>`<span><i data-law-cat="${k}"></i>${n} ${LR_LABEL[k]}</span>`).join("")}</span>`:""}</summary>
 ${total?`<div class="law-record-distribution" role="img" aria-label="${esc(Object.entries(counts).map(([k,n])=>n+" "+LR_LABEL[k]).join(", "))}">${Object.entries(counts).map(([k,n])=>`<i data-law-cat="${k}" style="flex:${n}"></i>`).join("")}</div>`:""}
 ${l.items.map(it=>{const [k,why]=lawRecordInfo(l,it);const applied=lawRecordBoundedNote(it),outputs=outsOf(it);return `<div class="n law-record-provision" data-law-cat="${k}"><small>${badge(it.p)} ${LR_LABEL[k]}${why?" · "+esc(why):""}${it.st==="active"&&it.end!=null?" · scheduled end "+qn(it.end):""}</small><p>${esc(D(it.p,h,it.fed))}</p>${applied?'<small class="law-record-applied">'+esc(applied)+'</small>':""}<small class="m">${esc(outputs.join(" · "))||(applied?"No other outcomes recorded":"No measurable outcomes recorded")}</small></div>`}).join("")}</details></div>`});
 const LAW_KEEP=8,fold=!LR_SEARCH&&LR_STATUS==="all"&&!overlay&&docsA.length>LAW_KEEP+2,docs=fold?docsA.slice(0,LAW_KEEP).join("")+`<details class="law-older"><summary>Earlier laws <b>${docsA.length-LAW_KEEP}</b> more, oldest last</summary>${docsA.slice(LAW_KEEP).join("")}</details>`:docsA.join("");
 const empty='<div class="c"><p class="m">No laws enacted yet. Draft a bill and carry it through the legislature.</p></div>',reports=policyPortfolioH()+npcLawsH();
 const base=lawBaselineH(h);if(!L.length)return base+head+empty+reports;return overlay?reports+head+base+docs:head+docs+base+reports;
}
// ---- drafting desk
const TPL=[["Raise sales tax by 0.5 points.","Sales tax"],["Raise the income tax by 1 point on incomes over $200,000.","Income tax"],["Spend $200 million on education.","Fund a service"],["Pay $500 a year to every veteran.","Pay a group"],["Create a $1,000 child tax credit.","Tax credit"],["Build 20,000 homes over 5 years at $200,000 each.","Build homes"],["Raise the minimum wage by $1.","Minimum wage"],["Cap rent increases at 3%.","Limit rents"],["Grant $100 million to schools over 3 years.","Give a grant"],["This program expires in 5 years.","Set an end date"]];
const PIC={tax:"coin",bracket:"coin",credit:"coin",exempt:"coin",program:"coin",grant:"coin",sp:"coin",mw:"clock",reg:"gavel",rentcap:"gavel",repeal:"gavel",housing:"office"};
// ---- elections
// ---- press
// "Why you won": the model terms behind an election result, drawn as a small diverging bar chart beside the front-page story.
function pressWhyH(x){const R=typeof G!=="undefined"&&G&&G.rwl&&x.rk&&G.rwl[x.rk];if(!R||!R.terms||!R.terms.length||!String(x.q||"").includes(String(R.yr)))return"";
 const T=R.who?`Why ${R.who} won`:R.won?"Why you won":"Why you lost",
 mx=Math.max(1,...R.terms.map(t=>Math.abs(t[1]))),lev=typeof CAMP_TERMS!=="undefined"?CAMP_TERMS:[],grp=(name,list)=>list.length?`<div role="group" aria-label="${name}"><h5>${name}</h5>`+list.map(t=>`<div class="pw-row" role="listitem"><span>${esc(t[0])}</span><div class="pw-bar" aria-hidden="true"><i class="${t[1]>=0?"up":"dn"}" style="width:${Math.round(Math.abs(t[1])/mx*50)}%"></i></div><b class="${t[1]>=0?"up":"dn"}">${sg(t[1])}</b></div>`).join("")+"</div>":"";
 return `<aside class="press-why" aria-label="${esc(T)}"><h4>${esc(T)}</h4><div role="list">${grp(R.who?"Campaign":"Your campaign",R.terms.filter(t=>lev.includes(t[0])))}${grp(R.who?"Conditions":"Circumstances",R.terms.filter(t=>!lev.includes(t[0])))}</div><small>${R.who?"Points added to or taken from the winner’s vote, as the model counted them.":"Points added to or taken from your vote, as the model counted them. Circumstances were outside your control."}</small></aside>`}
function vN(){if(PWV)return pollWatchH();const o=OUT[NWS]?NWS:"led",O=OUT[o],pr=pressOf(o);if(!pr.lead)return`${pwHead()}<div class="c"><p class="m">No news yet.</p></div>`;const f=x=>framed(x,o),L=f(pr.lead),buz=(G.buzz||[]).slice(0,6);
 return`${pwHead()}
 <div class="ticker">${buz.length?buz.map(b=>`<span><b>${b.k.toUpperCase()}</b> ${esc(b.t)}</span>`).join(""):"<span>Capitol quiet this quarter.</span>"}</div>
 <section class="paper press-edition" data-outlet="${esc(o)}"><div class="mast"><div class="press-mast-kicker"><span>Federalis press service</span><span>${esc(dt())}</span></div><h2>${esc(O.n)}</h2><small><span>${esc(O.s)}</span><span>${esc(sn(G.home))} edition</span></small></div>
 <div class="press-columns${pr.rest.length?"":" single-story"}"><div class="lead"><span class="kick">${pr.lead.k=="law"?"New law":pr.lead.k=="scandal"?"Scandal":pr.lead.k=="politics"?"Politics":pr.lead.k=="econ"?"Economy":"Top story"} · ${esc(pr.lead.q)}</span><div class="press-lead-title"><h3>${esc(L.h)}</h3></div><div class="press-body-row"><p>${esc(L.b)}</p>${pressWhyH(pr.lead)}</div><div class="ed"><small class="press-opinion-label">EDITORIAL COMMENT</small>${esc(opinion(o,pr.lead))}<br><small>— The editors</small></div>${buz.length?`<div style="margin-top:16px"><span class="kick">Capitol notebook</span>${buz.slice(0,4).map(b=>`<article><p>${esc(b.t)}</p></article>`).join("")}</div>`:""}<div style="margin-top:12px"><span class="kick">Poll Watch · ${G.off>=0?"Approval of ":"Name recognition and favorability of "}${esc(G.me.nm)} · <button class="lnk" onclick="PWV=1;render()">Open the full report</button></span><div class="press-poll">${G.off>=0?lineChart([{n:"Approval",c:"var(--br2)",d:(G.apH||[]).slice(-16)}],{min:0,max:100,h:110,labels:[],title:"Approval"}):`<p>Name recognition: ${f1(pwTrue().nid)}%. No job approval is measured while out of office.</p>`}</div></div></div>
 ${pr.rest.length?`<aside class="side"><h4 class="press-section-label">More from this edition</h4>${pr.rest.slice(0,7).map(x=>{const g=f(x);return`<article><span class="kick">${esc(x.k)} · ${esc(x.q)}</span><h4>${esc(g.h)}</h4><p>${esc(g.b.slice(0,150))}${g.b.length>150?"…":""}</p></article>`}).join("")}</aside>`:""}</div></section>`}
// ---- shell
const TABS=[["Office","office","Office"],["Stories","book","Stories"],["People","people","People"],["Elections","ballot","Elections"],["Legislature","chamber","Chamber"],["Draft","draft","Drafting"],["Laws","laws","Laws"],["Executive","flag","Executive"],["Courts","gavel","Courts"],["Justice","shield","Justice"],["State","map","Nation"],["Economy","coin","Economy"],["Energy","bolt","Energy"],["News","news","Press"],["History","history","History"]],
 NAVG={Office:"Career",Legislature:"Legislature",Executive:"Government",State:"The Nation",News:"Information"};
const openPro=id=>{PRO=id;HLP=0;MNU=0;render()},closeDw=()=>{PRO=null;HLP=0;MNU=0;render()};
// The Federalis mark, a star between wings. Every place that shows the logo draws it with this one function (logo.css sets its gold and its lettering).
function fedMark(cls){return`<svg class="fed-mark ${cls||""}" viewBox="0 0 45 45" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M3 2H42L37 9H22V18H37L32.5 25H22V37H25V43H3V37H6V9H3ZM10.1 14.5V31.5A1.3 1.3 0 0 0 12.7 31.5V14.5A1.3 1.3 0 0 0 10.1 14.5ZM15.3 14.5V31.5A1.3 1.3 0 0 0 17.9 31.5V14.5A1.3 1.3 0 0 0 15.3 14.5Z"/></svg>`}
// The name is the logo: the column stands as its first letter. Copied or read aloud, it is still the whole word.
function fedWord(){return`<span class="fed-name"><span class="fed-sr">F</span>${fedMark("fed-f").replace("0 0 45 45","3 2 39 41")}<span class="fed-rest">ederalis</span></span>`}
function sealSvg(){return fedMark("seal")}
/* The dossier ribbon presents existing values; it never updates the simulation. */
function ribbonMetric(key,label,value,detail,extra=""){
 return `<div class="chip dossier-metric dossier-${key}" tabindex="0" data-t="${esc(HELP[key]||"")}" data-metric="${key}"><small class="dossier-label">${esc(label)}</small><div class="dossier-value">${esc(String(value))}</div>${extra}<small class="dossier-detail">${esc(detail)}</small></div>`;
}
function dossierRibbonH(ap){
 const job=pwJob(),rating=job?ap:Math.round(pwNid()),mx=slotMax(),open=G.cap;
 const meter=`<span class="dossier-meter" aria-hidden="true"><i style="width:${cl(rating,0,100)}%"></i></span>`;
 const slots=`<span class="dossier-slot-track" aria-hidden="true">${Array.from({length:mx},(_,i)=>`<i class="${i<open?"on":""}"></i>`).join("")}</span>`;
 const party=G.me.aff==="I"?`Independent, caucuses with the ${G.me.p==="D"?"Democrats":"Republicans"}`:G.me.p==="D"?"Democrat":"Republican";
 return `<header class="top dossier-ribbon" aria-label="Career status"><div class="who dossier-identity">${portrait(G.me,48,"sq priority")}<div class="dossier-person"><small class="dossier-label">Political dossier</small><h2>${esc(G.me.nm)}</h2><div class="sub"><span class="ds-job">${esc(OFF())}</span><span class="ds-long"> · ${esc(G.off===2?"Washington, D.C.":sn(G.home))} · ${esc(party)}</span></div></div></div>
 <div class="chips dossier-resources">
 ${ribbonMetric(job?"appr":"nid",job?"Job approval":"Name recognition",rating+"%",job?"Public job rating":"Voters who know you",meter)}
 ${ribbonMetric("slots","Schedule slots",open+" of "+mx+" left","Actions available",slots)}
 ${job?`<div class="dossier-group" role="group" aria-label="Office resources">
 ${ribbonMetric("bud",budLabel(),omny(G.bud||0),budTip())}
 ${ribbonMetric("staff",staffLabel(),staffVal(),staffTip())}
 </div>`:`${ribbonMetric("org","Volunteers",String(Math.round(G.me.oo?.org||0)),"Your volunteer network")}${ribbonMetric("allies","Party allies",String(CHALL.flatMap(members).filter(m=>!m.P&&m.p===G.me.p&&m.rel>=8).length),"Support in your party")}`}
 ${(h=>ribbonMetric("funds","Campaign funds",mnyF(G.cr*1000+h),h?G.cr>=.5?`${mnyF(h)} of it is held by your committee for a later campaign`:"Held by your committee for a later campaign":"Campaign cash on hand"))(G.left&&G.left.usd>0?G.left.usd:0)}
 </div><button class="s dossier-guide" onclick="openGuide()" data-t="Open the guide to this screen. Shortcut: H" aria-label="Guide to this screen">${ic("help",18)}<span>Guide</span></button></header>`;
}
const dKey=()=>PRO+"|"+HLP+"|"+MNU;
function drawerH(){const nw=dKey()!=LD?" nw":"";if(PRO!=null){const m=who(PRO);if(m)return`<div class="scrim${nw}" onclick="closeDw()"></div><div class="drawer${nw}" role="dialog" aria-modal="true" aria-label="Profile"><button class="x" onclick="closeDw()" aria-label="Close">×</button>${proH(m)}</div>`}
 if(HLP)return`<div class="scrim${nw}" onclick="closeDw()"></div><div class="drawer gdw${nw}" role="dialog" aria-modal="true" aria-label="How to Play"><button class="x" onclick="closeDw()" aria-label="Close">×</button>${helpH()}</div>`;
 if(MNU)return`<div class="scrim${nw}" onclick="closeDw()"></div><div class="drawer${nw}" role="dialog" aria-modal="true" aria-label="Game menu"><button class="x" onclick="closeDw()" aria-label="Close">×</button>${menuH()}</div>`;return""}
// Hand saves go to slots 1-3 only: slot A is the autosave and is rewritten every quarter, so a save made there is gone next quarter.
function svSlotPick(){const id=typeof careerIdOf==="function"?careerIdOf(G):null;let own=null,empty=null;for(const k of ["1","2","3"]){const m=slotMeta(k);if(!m){if(!empty)empty=k}else if(id&&m.careerId===id&&!own)own=k}return own||empty||""}
// One card per slot: whose career it holds, when it was saved, and what can be done with it. The autosave card can be loaded, never saved to by hand.
function svDrawer(k){if(!["1","2","3"].includes(k))return;
 const m=slotMeta(k),id=typeof careerIdOf==="function"?careerIdOf(G):null;
 if(m&&(m.bad||!id||m.careerId!==id)&&MNCONF!==k){MNCONF=k;render();return}
 MNCONF="";sv(k)}
let MNCONF="";
function svCardH(k,pick){const m=slotMeta(k),ok=m&&!m.bad,auto=k==="A",ask=MNCONF===k,id=typeof careerIdOf==="function"?careerIdOf(G):null,own=ok&&id&&m.careerId===id;
 const facts=ok?[m.off,m.home?sn(m.home):"",m.when,m.ap!=null&&/^(State Rep|State Sen|U\.S\.|Governor|President)/.test(m.off||"")?m.ap+"% approval":""].filter(Boolean).map(esc).join(" · "):"";
 return`<section class="svc${ok?"":" svc-empty"}${k===pick?" svc-pick":""}" data-slot="${k}" aria-label="${auto?"Autosave":"Slot "+k}"><div class="svc-face">${ok?metaPort(m,92):`<i aria-hidden="true">${ic(auto?"clock":"save",26)}</i>`}</div>
 <div class="svc-t"><small class="svc-k">${auto?"Autosave · every quarter":"Slot "+k}${own&&!auto?" · this career":""}</small><b>${ok?esc(m.nm||"Career"):m?"This save could not be read":auto?"Empty until you advance a quarter":"Empty"}</b>${facts?`<span>${facts}</span>`:""}${ok&&m.ts?`<span>Saved ${esc(new Date(m.ts).toLocaleString([],{dateStyle:"medium",timeStyle:"short"}))}</span>`:""}</div>
 ${ask?`<div class="svc-ask" role="alert"><p>Slot ${k} holds ${ok?esc(m.nm||"another career")+(m.when?" ("+esc(m.when)+")":""):"a save that could not be read"}. Saving here replaces it.</p><button onclick="svDrawer('${k}')">Replace it</button><button class="s" onclick="MNCONF='';render()">Keep it</button></div>`
 :`<div class="svc-b">${auto?"":`<button id="sv-save-${k}" class="${k===pick?"":"s"}" onclick="svDrawer('${k}')">${own?"Save again":"Save here"}</button>`}${ok?`<button class="s" onclick="ld('${k}')">Load</button>`:""}</div>`}</section>`}
function menuH(){const pick=svSlotPick();return`<div class="svp"><div class="pane-eyebrow">Career archive</div><h2>Save &amp; load</h2><p class="m">Your careers are kept on this computer.</p>
 ${["A","1","2","3"].map(k=>svCardH(k,pick)).join("")}
 <div class="svp-file"><h3>A copy you can keep</h3><p class="m">Export this career to a file to back it up or move it to another computer.</p><p><button class="s" onclick="exportSave()">Export file</button> <button class="s" onclick="$('imp').click()">Import file</button> <button class="s" onclick="mnGo('load')">All saved careers</button><input id="imp" type="file" accept=".json,application/json" hidden onchange="importSave(this)"></p></div></div>`}
let LT=null,LD=null;
/* Shared shell variants (ST.shell: 0 current, 1 Ledger, 2 Dispatch). Presentation only: reads state, never writes G. */
const SHELLS=["Original layout","Menu at the side (standard)","Side menu, everything in one strip"];
function shellAttrs(ni){const b=document.body;if(!b)return;const v=+ST.shell||0;if(v)b.dataset.shell=v==2?"b":"a";else delete b.dataset.shell;b.dataset.off=G&&G.off!=null?G.off:"";b.dataset.open=ni?1:0;b.dataset.rail=railOpenNow()?"open":"shut"}
function shellDecH(ni){if(!(+ST.shell))return"";const pet=!ni&&typeof petOpen==="function"&&petOpen(),w=ni?ni+(ni==1?" decision waiting":" decisions waiting"):pet?"Signatures needed":"Desk clear";return`<button class="s dec" aria-label="${w}, open your desk" onclick="tab='Office';PRO=null;render()" data-t="Open your desk: ${ni?ni+" matters need a decision":pet?"your name needs signatures before the ballot opens to you":"nothing is waiting"}">${ic("mail",16)}${pet?"":`<b>${ni}</b>`}<span>${w}</span></button>`}
/* Dispatch rail: names show and the page makes room for them; this button folds it to icons and the choice is remembered. It never lies over the page. */
function railOpenNow(){return ST.rail!==0}
function shellPinH(){if(+ST.shell!==2)return"";const o=railOpenNow();return`<button class="nv rail-pin" aria-pressed="${o}" aria-label="${o?"Collapse the menu to icons":"Keep the menu open with names"}" data-t="${o?"Collapse the menu to icons":"Keep the menu open with names"}" onclick="stSet('rail',railOpenNow()?0:1)">${ic("pin",19)}<span>${o?"Collapse menu":"Keep menu open"}</span></button>`}
function render(){
 const s=snap();render0();
 // Finish report layout before restoring scroll and measuring the header.
 // The observers also handle changes made outside the normal render path.
 if(tab==="History"||tab==="Energy"){
  const view=document.getElementById("main-content");
  if(view?.dataset?.screen===tab){
   if(tab==="History")window.CH70?.decorate?.();
   window.CH59?.decorate?.();
   if(tab==="Energy"){
    // The workspace inserts charts and moves readings above the fold.
    // Complete both passes before restore(), without a second browser anchor adjustment.
    view.style.overflowAnchor="none";
    window.CH76Workspace?.apply();
    window.graphicsDataLayout?.apply()
   }
  }
 }
 for(const T of [typeof DeskTools!=="undefined"&&DeskTools,typeof RecordTools!=="undefined"&&RecordTools,typeof CivicTools!=="undefined"&&CivicTools])if(T)T.install();
 restore(s);hdrPad();if(typeof SND!=="undefined")SND.sync()
}
// TECH-FIVE: keep only unchanged shell regions; always regenerate view and dialogs.
// Fallback on unexpected shell structure, menu/transition or disabled flag.
const TF_UI_ON=typeof location!=="undefined"&&new URLSearchParams(location.search).get("tfui")==="1";
let TF_UI_PREV=null,TF_UI_BAR=null;
const TF_UI_STATS={full:0,patch:0,railKept:0,headerKept:0,barKept:0};
function tfShellReset(){TF_UI_PREV=TF_UI_BAR=null}
function tfShell(a,rail,head,view,overlay,preview){
 const prefix='<a class="skip-link" href="#main-content" onclick="return skipToMain()">Skip to main content</a><div class="shell">';
 const full=()=>{a.innerHTML=prefix+rail+'\n <div class="main">'+head+'\n '+view+'</div></div>'+overlay;TF_UI_STATS.full++};
 if(!TF_UI_ON){full();return}
 const shell=a.querySelector(":scope > .shell"),oldRail=shell?.querySelector(":scope > aside.rail"),main=shell?.querySelector(":scope > .main"),oldHead=main?.querySelector(":scope > header.top"),oldView=main?.querySelector(":scope > main.view");
 // Reuse only original connected elements, with exact structural counts. Always replace the view. Only the just-painted report can survive this refresh.
 if(!TF_UI_PREV||TF_UI_PREV.shell!==shell||!oldRail||!oldHead||!oldView||shell.children.length!==2||main.children.length!==2){full()}
 else{
   // Windows over the page go, and the page goes back to its top, while the old page still stands: done after the new one is in, each made the browser lay the page out
   // before it was finished, and its buttons faded over from half-made colors.
   if(tab!==LT)main.scrollTop=0;
   // Keep focus, scroll position and open details when the same report is still on screen.
   const keep=preview&&preview.report===QREP&&shell.nextSibling===preview.node&&overlay.startsWith(preview.html),anchor=keep?preview.node:shell;
   if(keep)overlay=overlay.slice(preview.html.length);
   while(anchor.nextSibling)anchor.nextSibling.remove();
   if(TF_UI_PREV.rail===rail&&TF_UI_PREV.railNode===oldRail&&TF_UI_PREV.railSnapshot===oldRail.outerHTML)TF_UI_STATS.railKept++;else oldRail.outerHTML=rail;
   if(TF_UI_PREV.head===head&&TF_UI_PREV.headNode===oldHead&&TF_UI_PREV.headSnapshot===oldHead.outerHTML)TF_UI_STATS.headerKept++;else oldHead.outerHTML=head;
   oldView.outerHTML=view;
   if(overlay)anchor.insertAdjacentHTML("afterend",overlay);
   TF_UI_STATS.patch++;
 }
 const next=a.querySelector(":scope > .shell");
 TF_UI_PREV={shell:next,rail,head,railNode:next?.querySelector(":scope > aside.rail"),headNode:next?.querySelector(":scope > .main > header.top")};
 // Snapshot after the synchronous theme/accessibility decorators have run. Unknown DOM edits force replacement.
 const mark=TF_UI_PREV,capture=()=>{if(TF_UI_PREV===mark){mark.railSnapshot=mark.railNode?.outerHTML;mark.headSnapshot=mark.headNode?.outerHTML}};queueMicrotask(capture);requestAnimationFrame(()=>requestAnimationFrame(capture));
}
function tfBar(b,html){
 if(TF_UI_ON&&TF_UI_BAR?.el===b&&TF_UI_BAR.html===html&&b.firstElementChild===TF_UI_BAR.first&&b.innerHTML===TF_UI_BAR.snapshot){TF_UI_STATS.barKept++;return}
 b.innerHTML=html;TF_UI_BAR={el:b,html,first:b.firstElementChild};const mark=TF_UI_BAR,capture=()=>{if(TF_UI_BAR===mark)mark.snapshot=b.innerHTML};queueMicrotask(capture);requestAnimationFrame(()=>requestAnimationFrame(capture));
}
// The bottom bar names the next election on the calendar, which is often not the player's own (a governor is up in 2030 while the legislature votes in 2028).
// This returns the label of the player's own next election, or "" when it is the one already shown, when none remains (a term limit) or when they hold no office.
// The player's standing in the race now, as the headquarters shows it: the primary standing in a contested primary, else the polling model's two-party share. Reads only.
function qrStand(){const C=G.camp,me=G.me;if(!C||C.dead||typeof inRace!=="function"||!inRace(C)||C.ind===me)return null;
 if(C.ph==="prim"&&C.hop&&C.hop[me.p]&&C.hop[me.p].length>1){const v=primShares(C,C.hop[me.p],me.p)[me.id];return Number.isFinite(v)?{lab:"Primary standing",v}:null}
 if(C.ph==="prim")return null;if(C.k==="pres")return{lab:"Projected electoral votes",v:presPoll(C).ev,f:"n"};// a presidential race is won state by state
 const x=pollAsMe(C),v=me.p==="D"?x.sh:100-x.sh;return Number.isFinite(v)?{lab:"Race standing",v}:null}
const QRTOLD=new WeakSet(); // campaign entries an earlier report has already told
// A loaded career starts with its campaign log already told, or the first report after loading repeats the last one.
function qrToldAll(){for(const e of (G.camp&&G.camp.log)||[])QRTOLD.add(e)}
// The player's own news since the last report, which always leads: an election won or lost, then each of their bills that moved, in the order it happened. Reads only.
function qrOwn(s0,s1){const L=[],used=[];
 try{const qs=new Set();for(let q=s0.q+1;q<=s1.q;q++)qs.add(qlab(q));for(const m of G.ms||[]){const k=/^(won|lost|primlose|back)/.exec(m.k||"");if(!k||!qs.has(m.q)||k[1]==="back")continue;
   L.push({k:k[1]==="won"?"win":"loss",t:"You "+String(m.t).replace(/^./,c=>c.toLowerCase()),x:k[1]==="won"?"Your new term starts at the turn of the year.":G.off>=0?"You serve until the turn of the year.":""});used.push(m.t)}}catch(e){}
 try{const news=[];for(const e of G.dig||[]){if(e===s0.dg)break;news.push(e)}news.reverse();const told=new Set();/* lines written before lines carried the bill's id go to the newest bill of that name, once */
  for(const b of[...(G.bills||[]),...(G.done||[])]){if(b.req?!(exLv()&&exLv()===b.lvl):!b.sp||b.sp.id!==0)continue;/* a governor's or President's own request to lawmakers leads the report as a member's own bill does */const pre=b.t+": ",mine=e=>e.bid!=null?e.bid===b.id:!told.has(e),He=news.filter(e=>mine(e)&&String(e.t).startsWith(pre)),La=news.find(e=>mine(e)&&/ law enacted: /.test(e.t)&&String(e.t).endsWith(": "+b.t)),hit=He.map(e=>String(e.t)),law=La&&String(La.t);for(const e of[...He,La])if(e)told.add(e);if(!hit.length&&!law)continue;used.push(...hit,...(law?[law]:[]));
   const parts=hit.map(t=>t.slice(pre.length).trim()).filter((t,i,a)=>a.indexOf(t)===i).filter((t,i,a)=>!/ followed .+ in (?:support|opposition)\.$/.test(t)||a.every(z=>/ followed .+ in (?:support|opposition)\.$/.test(z)))/* what the committee or chamber did comes before who followed whom */;let x="";for(const t of parts.reverse()){if(x&&(t+" "+x).length>260)break;x=t+(x?" "+x:"")}
   L.push({bill:b.req?b.t:"",k:b.st==="law"?"law":b.st==="dead"?"dead":"bill",bid:b.st==="law"||b.st==="dead"?null:b.id,law:b.st==="law",t:b.st==="law"?"“"+b.t+"” is law":b.req&&b.st==="exec"?"“"+b.t+"” passed and is on your desk":b.t,x:x||"The bill was signed into law."})}}catch(e){}
 return{L:L.slice(0,3),used}}
function qrBill(id){const b=(G.bills||[]).find(x=>x.id===id);QREP=null;if(b){G.foc=id;if(typeof CHV!=="undefined")CHV=b.ch;tab="Legislature"}render();const m=appMain();if(m)m.scrollTop=0;qrBack()}
function qrCamp(s0){try{const C=G.camp;if(!C||C.dead)return"";const fresh=(C.log||[]).filter(e=>e.q>=s0.q&&e.t&&!QRTOLD.has(e)),kind=t=>t.split(/[.:]/)[0],raw=fresh.map(e=>String(e.t).replace(/[.\s]+$/,"").replace(/ for legislative seat/g," for the legislature")).filter((t,i,a)=>a.findIndex(x=>kind(x)===kind(t))===i).reverse(),out=[],back={};for(const e of C.log||[])QRTOLD.add(e);
 for(const t of raw){const m=t.match(/^(.+?) \((.+?)\) endorses (.+), the sitting member$/);if(m){(back[m[3]]=back[m[3]]||[]).push(m[1]+(m[2]?" ("+m[2]+")":""));if(back[m[3]].length===1)out.push({b:m[3]});continue}out.push(t)}
 const res=x=>typeof x==="string"&&/^you (win|lose) the .+ (nomination|primary|runoff)/.test(x)?0:1;out.sort((x,y)=>res(x)-res(y));// the nomination comes first: only five lines fit
 const L=out.map(x=>{if(typeof x==="string")return x.charAt(0).toUpperCase()+x.slice(1);const v=back[x.b],sh=v.slice(0,2).join(" and ");return v.length+" party leader"+(v.length>1?"s":"")+" back"+(v.length>1?"":"s")+" "+x.b+", the sitting member: "+sh+(v.length>2?" and "+(v.length-2)+" more":"")}).slice(0,5);
 return L.length?(L.join(". ")+".").replace(/\bYou (meet|file|win|lose|open|hire|spend|hold|raise|train|petition|pitch)\b/g,(m,v)=>"You "+({meet:"met",file:"filed",win:"won",lose:"lost",open:"opened",hire:"hired",spend:"spent",hold:"held",raise:"raised",train:"trained",petition:"petitioned",pitch:"pitched"})[v]).replace(/( filed for [^.]*? and) pay /g,"$1 paid ").replace(/\) endorses you\b/g,") endorsed you").replace(/\bVolunteers knock on doors for you/,"Volunteers knocked on doors for you").replace(/\band your volunteers knock on doors; you meet about/,"and your volunteers knocked on doors; you met about").replace(/\bVoters at home notice how/,"Voters at home noticed how").replace(/ is judged the winner; the exchange/," was judged the winner; the exchange").replace(/ attacks you on /g," attacked you on ").replace(/ answers your organization /g," answered your organization "):""}catch(e){return""}}
// ---- Quarter report: what changed (old to new), the few events that mattered, one count for the desk. Built once when time advances, read-only afterwards.
function qrSnap(){const o={q:G.n.q,dg:(G.dig||[])[0],off:G.off,cash:G.cash,mf:cashF(),bud:G.bud};try{o.cp=qrStand();if(o.cp&&o.cp.lab==="Primary standing")o.ps=primSnap(G.camp)}catch(e){}try{o.cx=chxMark()}catch(e){}try{o.ap=Math.round(appr())}catch(e){}try{o.nid=Math.round(pwNid())}catch(e){}
 try{if(G.off>=0){const M=members(pch()).filter(m=>!m.P);o.fr=M.filter(m=>personTrust(m)=="friendly").length;o.wa=M.filter(m=>personTrust(m)=="wary").length}}catch(e){}return o}
function qrBuild(s0,k,desk,headlines,msgText){if(!s0)return null;const s1=qrSnap(),rows=[],row=(lab,a,b,f,up)=>{if(a==null||b==null||isNaN(a)||isNaN(b))return;if(a===b&&lab!=="Job approval"&&lab!=="Name recognition"&&!(s1.cp&&lab===s1.cp.lab))return;rows.push({lab,a,b,f,up})};
 if(G.off>=0){row("Job approval",s0.ap,s1.ap,"pct",1);if((G.off===1||G.off===2)&&rows[0]&&s0.ap!==s1.ap)try{const w=apprSince(s0.q+1,s1.ap-s0.ap);rows[0].why=w.length?`Mostly: ${w.join("; ")}.`:s1.ap>s0.ap?"Earlier bad news is fading.":"Earlier good news is fading."}catch(e){}}else row("Name recognition",s0.nid,s1.nid,"pct",1);
 if(s0.cp&&s1.cp&&s0.cp.lab===s1.cp.lab){row(s1.cp.lab,s0.cp.v,s1.cp.v,s1.cp.f||"pct",1);const C=G.camp,x=rows[rows.length-1];const mv=s1.cp.lab==="Primary standing"&&x&&x.lab===s1.cp.lab&&C&&s0.ps&&s1.ps?primMoved(C,s1.ps,s0.ps):[];if(mv.length)x.why=`What moved it: ${mv.map(([t,v])=>`${t} ${v<0?"−":"+"}${f1(Math.abs(v))}`).join(", ")}.`}row("Campaign funds",s0.cash*(s0.mf||s1.mf)/s1.mf,s1.cash,"mny",1);if(G.en&&!G.en.seen&&G.en.fps>=1000&&rows.length&&rows[rows.length-1].lab==="Campaign funds")rows[rows.length-1].why=`Your final push spent ${mnyF(G.en.fps)} on advertising in the last week.`/* the account is kept in the units of the race; when the race ends the units change, the dollars do not */;if(G.off>=0)row("Office budget",s0.bud,s1.bud,"omny",1);if(s0.fr!=null)row("Friendly colleagues",s0.fr,s1.fr,"n",1);if(s0.fr!=null&&Math.abs((s1.fr||0)-s0.fr)>=5&&rows.length&&rows[rows.length-1].lab==="Friendly colleagues"){/* many people stand right at the line, and one vote or its fading tips them together */const nr=members(pch()).filter(m=>!m.P&&Math.abs((m.rel||0)-15)<=2).length;if(nr>=5)rows[rows.length-1].why=`${nr} colleagues are close to the line between neutral and friendly, so one shared vote can tip many of them, and it can fade again.`}
 let came=[];try{came=typeof chxCame=="function"?chxCame(s0):[]}catch(e){}
 const ev=[];try{for(const st of (G.sx&&G.sx.st)||[]){const ent=(st.log||[]).filter(e=>e.q>s0.q&&e.t);if(!ent.length||came.some(c=>c.sid===st.id)||G.off<0&&st.sc&&st.sc!==G.home&&!ent.some(e=>e.y)&&!(st.act||[]).length/* far-away news is in the papers, not in a private citizen's report */||st.k==="crw"&&G.off>=0/* the crew of a citizen: nobody asks once the office is won */)continue;
   const pc=Object.values(st.cast||{}).find(c=>c.k=="p"&&who(c.id));let tx=[];const seen=new Set();
   for(const e of ent){const t=String(e.t).replace(/You let the moment pass on [“"][^”"]*[”"]\.?/,"You let it pass.").trim();const same=t.replace(/ is /g," was ");if(t&&!seen.has(same)&&t.replace(/\.$/,"")!==String(st.t||"").trim()){seen.add(same);tx.push(t)}}
   // "X is cleared." followed by "X was cleared. You took no action." says one thing twice
   tx=tx.filter((t,i)=>!tx.some((z,j)=>j>i&&z.replace(/ is /g," was ").startsWith(t.replace(/ is /g," was "))));
   let out="";for(const t of tx){if((out+" "+t).length>230&&out)break;out+=(out?" ":"")+t}out=onceSay(out);
   ev.push({sid:st.id,t:st.t||(SXC[st.k]||SXC.gen)[2],x:out,id:pc?pc.id:null,nm:pc?"":String(st.d&&st.d.pn&&st.d.pn.nm||""),w:(ent.some(e=>e.y)?3:0)+ent.length+(G.off===2?st.k==="frc"?6:PDK.includes(st.k)?2:0:st.sc==G.home?1:0)})}}catch(e){}
 const own=qrOwn(s0,s1),top=[];for(let i=ev.length;i--;)if(own.L.some(o=>o.bill&&String(ev[i].t).includes(o.bill)))ev.splice(i,1);came=came.filter(c=>!own.L.some(o=>String(o.t).includes(c.on)));/* a bill of the player's own is told once */for(let n=0;n<Math.max(1,3-own.L.length)&&ev.length;n++){let bi=0;for(let j=1;j<ev.length;j++)if(ev[j].w>ev[bi].w)bi=j;const e=ev.splice(bi,1)[0];if(e.id!=null&&top.some(t=>t.id===e.id))e.id=null;/* one face, once */top.push(e)}

 // Groups left without an answer make one line together, instead of the same sentence once for each.
 const snub=[],rest=(headlines||[]).map(h=>String(h).replace(/You left (the .+?) unanswered; they read it as a snub\.\s*/g,(m,g)=>{snub.push(g);return""})),also=[],sn0=new Set();
 if(snub.length)rest.push(`You left ${andList([...new Set(snub)])} unanswered. They read it as a snub.`);
 for(const h of rest){const t=String(h).trim().replace(/^./,c=>c.toUpperCase());if(t.length<12||/no longer applicable\.$/.test(t)||sn0.has(t)||own.used.includes(String(h))||own.used.includes(t)||top.some(e=>t.includes(e.t))||came.some(c=>c.on&&t.includes(c.on))||/ follow .+ and promise a vote on /.test(t)&&own.L.some(o=>t.includes(o.t)))continue;/* told above already */sn0.add(t);also.push(t)}
 const q1=s1.q;return{g:G,q:q1,k,msg:msgText,also,camp:qrCamp(s0),title:k>1?qlab(s0.q+1)+" to "+qlab(q1):qlab(q1),yr:k>=4,rows,own:own.L,came,ev:top,desk}}
function qrFmt(f,v){return f=="mny"?mny(v):f=="omny"?omny(v):f=="pct"?Math.round(v)+"%":String(Math.round(v))}
function qrepH(){if(typeof QREP==="undefined"||!QREP||QREP.g!==G||ST.qr==="brief")return"";const r=QREP,me=G.me;
 const figs=r.rows.map(x=>{const sc=x.f=="omny"?OFS:x.f=="mny"?mfac(moneyK()):1,whole=Math.abs(x.a*sc)<1000&&Math.abs(x.b*sc)<1000,/* the change is the difference between the two figures printed */d=whole?(Math.round(x.b*sc)-Math.round(x.a*sc))/sc:x.b-x.a,sg=qrFmt(x.f,x.a)===qrFmt(x.f,x.b)?"same":d>0?"up":"down";return`<div class="qr-fig qr-${sg}"><small>${esc(x.lab)}</small><b>${esc(qrFmt(x.f,x.b))}</b><span>${sg=="same"?"unchanged":`${d>0?"▲":"▼"} ${x.f=="pct"?(Math.round(Math.abs(d))==1?"1 point":Math.round(Math.abs(d))+" points"):(d>0?"+":"−")+esc(qrFmt(x.f,Math.abs(d)))}`}${sg=="same"?"":`<em>was ${esc(qrFmt(x.f,x.a))}</em>`}</span>${x.why?`<p class="qr-why">${esc(x.why)}</p>`:""}</div>`}).join("");
 const owns=(r.own||[]).map(o=>`<li class="qr-own own-${o.k}"><span class="qr-dot qr-ic" aria-hidden="true">${ic(o.k==="win"||o.k==="loss"?"ballot":"laws",26)}</span><div><b>${esc(o.t)}</b>${o.x?`<p>${esc(o.x)}</p>`:""}</div>${o.bid!=null?`<button class="qr-bill" onclick="qrBill(${+o.bid})" aria-label="Open your bill: ${esc(o.t)}">Open bill</button>`:o.law?`<button class="qr-bill" onclick="qrClose('Laws')" aria-label="Open the lawbook">Open laws</button>`:""}</li>`).join("");
 const two=owns&&r.came&&r.came.length,evs=(two?"":owns)+r.ev.map(e=>{const m=e.id!=null?who(e.id):null;return`<li${m||e.nm?"":` style="grid-template-columns:1fr auto"`}>${m?`<button class="lnk qr-face" onclick="openPro(${m.id})" aria-label="Open ${esc(m.nm)}">${portrait(m,56)}</button>`:e.nm?`<span class="qr-dot" aria-hidden="true" style="display:grid;place-items:center;font-weight:700">${esc(e.nm.split(" ").filter(Boolean).filter((x,i,a)=>i===0||i===a.length-1).map(x=>x[0]).join(""))}</span>`:""}<div><b>${esc(e.t)}</b>${e.x?`<p>${esc(e.x)}</p>`:""}</div>${e.sid!=null?`<button class="qr-open" onclick="qrOpen(${+e.sid})" aria-label="Open the story: ${esc(e.t)}">Open</button>`:""}</li>`}).join("");
 const stp=r.stop?`<p class="qr-stop"><b>Advance stopped.</b> ${esc(r.stop)}</p>`:"";const kk=r.k>1?(r.yr?"Year report":"Report"):"Quarter report";const dk=r.desk,al=r.also||[],alH=al.length?`<h3>Also this ${r.k>1?"year":"quarter"}</h3><ul class="qr-also">${al.slice(0,3).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>${al.length>3?`<details class="qr-more"><summary>and ${al.length-3} more</summary><ul class="qr-also">${al.slice(3).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></details>`:""}`:"";return`<div class="qr-back" onclick="qrClose()"><section class="qr" role="dialog" aria-modal="true" aria-label="${kk}" onclick="event.stopPropagation()"><header><div class="qr-scene">${typeof sceneH=="function"?sceneH("ceremony","","","","",3):""}</div><div class="qr-shade"></div><div class="qr-ht"><small>${kk}</small><h2>${esc(r.title)}</h2><span>${esc(me.nm)} · ${esc(OFF())}${G.home?" · "+esc(sn(G.home)):""}</span></div></header>
 ${stp}${figs?`<div class="qr-figs">${figs}</div>`:""}${r.camp?`<h3>Your campaign</h3><p class="qr-camp">${esc(r.camp)}</p>`:""}${two?`<h3>What mattered</h3><ul class="qr-ev">${owns}</ul>`:""}${r.came&&r.came.length?chxCameH(r.came):""}${evs?`<h3>${r.came&&r.came.length?"What else happened":"What mattered"}</h3><ul class="qr-ev">${evs}</ul>`:(al.length||dk>0||r.camp||r.came&&r.came.length?"":`<p class="qr-quiet">A quiet ${r.k>1?"year":"quarter"}: nothing needed you.</p>`)}${alH}
 
 <footer>${r.stop?"":`<p class="qr-desk">${dk>0?`<b>${dk}</b> decision${dk==1?" is":"s are"} waiting on your desk.`:"Your desk is clear."}</p>`}<button class="qr-go" onclick="qrClose('Office')">Go to my desk</button><button class="qr-ok" id="qr-ok" onclick="qrClose()">Continue</button></footer></section></div>`}
// Let Chrome paint the finished report before rebuilding the Office underneath it.
// The simulation, report contents and autosave have already been computed by nq.
let paintedQuarter=null;
function showQuarterFirst(){
 if(!TF_UI_ON||typeof requestAnimationFrame!=="function"||typeof document==="undefined"||
    !G||MN.on||tab!=="Office"||LT!==tab||ST.qr==="brief"||!QREP||QREP.g!==G||
    PRO!=null||HLP||MNU||ADV||G.mm?.length||(G.en&&!G.en.seen&&!G.en.none)||
    (typeof SB!=="undefined"&&SB.busy))return false;
 const app=document.getElementById("app"),shell=TF_UI_PREV?.shell;
 if(!app||!shell||shell.parentNode!==app||app.querySelector('[role="dialog"],.drawer'))return false;
 const html=qrepH();
 if(!html)return false;
 shell.insertAdjacentHTML("afterend",html);
 const entry=paintedQuarter={node:shell.nextElementSibling,report:QREP,html};
 msg="";
 document.getElementById("qr-ok")?.focus({preventScroll:true});
 // Dismissal, navigation or an intervening render already refreshed the shell.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(paintedQuarter===entry&&entry.node.isConnected&&QREP===entry.report&&QREP.g===G)render();
 }));
 return true;
}
function qrBack(){const m=document.querySelector("main.view");if(m){m.setAttribute("tabindex","-1");try{m.focus({preventScroll:true})}catch(e){}}}
function qrClose(go){
 QREP=null;if(go)tab=go;render();
 const retry=document.querySelector("#main-content > .sv-fail #sv-retry");
 if(retry&&!document.querySelector('[role="dialog"]')){
  retry.focus({preventScroll:true});
  retry.closest(".sv-fail").scrollIntoView({block:"nearest"});
 }else qrBack();
}
function qrOpen(id){QREP=null;SXV=id;tab="Stories";render();const m=document.querySelector("main.view");if(m){m.scrollTop=0}window.scrollTo(0,0);qrBack();
 const find=()=>[...document.querySelectorAll("main.view [data-sid]")].find(x=>x.dataset.sid==String(id)&&x.offsetParent!==null||x.dataset.sid==String(id));
 const go=(again)=>{const c=find();if(!c)return;let d=c.closest("details");while(d){d.open=true;d=d.parentElement&&d.parentElement.closest("details")}const bar=document.querySelector(".top"),up=bar?bar.offsetHeight:0,dn=document.querySelector("#bar"),room=innerHeight-up-(dn?dn.offsetHeight:0)-16;const tall=c.getBoundingClientRect().height>room;/* the bars cover part of the window, so a card that would not fit between them opens at its top, just under the upper bar */c.scrollIntoView({block:tall?"start":"center",behavior:"auto"});if(bar){const off=c.getBoundingClientRect().top-bar.getBoundingClientRect().bottom-10;if(tall?Math.abs(off)>1:off<0){for(let n=c.parentElement;n;n=n.parentElement){const was=n.scrollTop;n.scrollTop+=off;if(n.scrollTop!==was)break}}}if(again)return;c.classList.add("qr-hit");setTimeout(()=>c.classList.remove("qr-hit"),2600)};
 // The choices on the cards above finish drawing a moment later and move everything: keep the card in place until then, unless the player has already moved or points at an answer.
 let own=0;const mine=()=>{own=1},EV=["wheel","keydown","pointerdown","touchstart"];EV.forEach(e=>window.addEventListener(e,mine,{passive:true,once:true}));
 go();[120,450,900,1500].forEach(t=>setTimeout(()=>{if(!own&&SXV===id&&tab==="Stories"&&!document.querySelector(".chx:hover"))go(t>120)},t));setTimeout(()=>EV.forEach(e=>window.removeEventListener(e,mine)),1600)}
if(typeof document!=="undefined")document.addEventListener("keydown",e=>{if(e.key==="Tab"){const q=document.querySelector(".qr")||document.querySelector(".night[aria-modal]");/* the report can be waiting, not drawn yet, behind election night; the report and election night keep the keyboard inside their own window */if(q){const f=[...q.querySelectorAll("button,summary,[href],[tabindex]:not([tabindex='-1'])")].filter(x=>!x.disabled&&(x.checkVisibility?x.checkVisibility():x.offsetParent!==null));if(f.length){const a=document.activeElement,i=f.indexOf(a);if(!q.contains(a)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus({preventScroll:true})}else if(e.shiftKey&&i===0){e.preventDefault();f[f.length-1].focus({preventScroll:true})}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus({preventScroll:true})}}}}if(e.key==="Escape"&&typeof QREP!=="undefined"&&QREP&&QREP.g===G&&document.querySelector(".qr")){e.preventDefault();e.stopImmediatePropagation();qrClose()}});
// The quarter message ("Q4 2027: headline. headline. N items in your inbox.") is shown as a quarter report, one line per item and never cut mid-sentence;
// any other message keeps the plain toast.
function toastH(m){if(typeof SB!=="undefined"&&SB.enabled&&SB.keptShow===m)return"";if(typeof chxHas=="function"&&chxHas()&&CXR.msg===m&&(tab=="Office"||tab=="Stories"||CXR.src=="x"))return"";if(typeof QREP!=="undefined"&&QREP&&QREP.g===G&&ST.qr!=="brief"&&QREP.msg===m)return"";const q=/^(Q\d \d{4}(?: \(after \d+ quarters\))?): ([\s\S]*)$/.exec(String(m));
 if(q){const parts=q[2].split(/(?<=[.!?])\s+(?=[A-Z\u201c"0-9])/).map(x=>x.trim()).filter(x=>x.length>8).map(x=>x[0].toUpperCase()+x.slice(1));if(parts.length)return`<div class="toast toast-q" role="status"><small>Quarter report</small><h3>${esc(q[1])}</h3><ul>${parts.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`}
 const f=toastWho(m);return`<div class="toast${f?" toast-who":""}">${f?portrait(f,44):""}<span>${esc(String(m).slice(0,900))}</span></div>`}
// The person a notice is about, when it names somebody with a painting. Reads only.
function toastWho(m){if(!G||typeof members!=="function"||typeof pfOn!=="function"||!pfOn())return null;const t=String(m);for(const c of["SH","SS","USH","USS"])for(const x of members(c)||[])if(x&&!x.P&&x.nm&&t.includes(x.nm))return x;return null}
function ownElecLab(nxt){try{if(!G||!nxt||nxt.k!=="elect"||typeof calNext!=="function")return"";if(G.camp&&!G.camp.dead&&inRace(G.camp)&&G.camp.yr===NEXTY())return"";/* the election shown is the one the player is running in */const k=G.off==1?"gov":G.off==2?"pres":({0:"seat",3:"ss",4:"ush",5:"uss"})[G.off];if(!k)return"";const y=calNext(k,null,NEXTY());if(!y||y===NEXTY())return"";
 const lg=typeof legal=="function"?legal(k):null;if(lg&&lg.perm)return"";
 const own=k=="seat"&&G.off==0&&pch()=="SH"?"SH":k=="ss"&&G.off==3?"SS":"",tl=own&&typeof tlimOf=="function"?tlimOf(G.home,own):0;
 if(tl&&tlState(own,y).bar)return"";
 // the limit counts terms won (the road chart on Elections uses the same rule)
 const wins=k=="pres"?2:k=="gov"?govCap(G.home):0;if(wins&&Math.max(G.me.tm||1,k=="pres"?presTerms(G.me):0)>=wins)return"";
 return qlab((y-2027)*4+3)}catch(e){return""}}
function render0(){const a=$("app"),b=$("bar");
 const preview=paintedQuarter;paintedQuarter=null;
 if(typeof SB!=="undefined"&&SB.enabled&&SB.busy){tfShellReset();a.innerHTML=saveBrowserBusyH();b.style.display="none";LT=null;return}
 if(!G||MN.on){tfShellReset();a.innerHTML=menuScreen()+(typeof SB!=="undefined"&&SB.enabled?saveBrowserStatusH():"");msg="";b.style.display="none";LT=null;return}
 {const e=epScreen();if(e){tfShellReset();a.innerHTML=e+(msg?`<div class="ep-msg" role="status">${esc(msg)}</div>`:"");msg="";b.style.display="none";LT=null;return}} // retiring, or the page that closes a career (ending.js)
 const ni=officeWork().total,ap=pwJob()?appr():0,nxt=calendar()[0];b.style.display="flex";if(!TABS.some(t=>t[0]==tab))tab="Office";
 const nv_=(t,f)=>typeof nvPick==="function"?nvPick(t,f):f,dk_=f=>typeof dkPick==="function"?dkPick(f):f,rk_=f=>typeof rkPick==="function"?rkPick(f):f,V={Office:dk_(vOf),Stories:vSt,State:nv_("State",vO),Economy:nv_("Economy",vEc),Justice:nv_("Justice",vJust),Energy:nv_("Energy",vEnergy),Legislature:vL,People:vP,Draft:vD,Laws:vLaws,Elections:rk_(vE),News:vN,Executive:vX,Courts:vCt,History:nv_("History",vHist)};
 const tfRail=`<aside class="rail"><div class="brand"><h1>${fedWord()}</h1></div><nav>${TABS.map(t=>`${NAVG[t[0]]?`<div class="ng">${NAVG[t[0]]}</div>`:""}<button class="nv ${t[0]==tab?"on":""}" data-key="${TABS.indexOf(t)<10?"1234567890"[TABS.indexOf(t)]:""}" onclick="tab='${t[0]}';PRO=null;render()" title="${t[2]}${TABS.indexOf(t)<10?` (keyboard shortcut: press ${"1234567890"[TABS.indexOf(t)]})`:""}" aria-label="${t[2]}" ${t[0]=="Office"&&ni?`aria-description="${ni} open items"`:""} ${t[0]==tab?'aria-current="page"':""}>${ic(t[1],19)}<span>${t[2]}</span>${t[0]=="Office"&&ni?`<span class="nb" aria-hidden="true" data-count="${ni}"></span>`:""}</button>`).join("")}</nav><div class="foot"><button class="nv looks" onclick="Preview.open()" aria-label="Designs" title="Designs (Alt+G)">◈ <span>Designs</span></button>${shellPinH()}${typeof openScreenFinder==="function"?`<button class="nv nv-find" onclick="openScreenFinder()" aria-label="Find a screen" title="Find a screen (Ctrl+K)">${ic("search",19)}<span>Find a screen</span></button>`:""}<button class="nv" aria-label="How to play" onclick="openGuide('welcome',0)" title="Federalis Handbook: the full guide (the H key opens help for the current screen)">${ic("help",19)}<span>How to Play</span></button><button class="nv" onclick="MNU=1;PRO=null;HLP=0;render()" aria-label="Save and load" title="Save and load">${ic("save",19)}<span>Save and Load</span></button>${typeof SND!=="undefined"?SND.railH():""}<button class="nv" onclick="mnGo('set')" aria-label="Settings" title="Settings">${ic("gear",19)}<span>Settings</span></button><button class="nv" onclick="mnGo('main')" aria-label="Main menu" title="Main menu">${ic("home",19)}<span>Main Menu</span></button></div></aside>`,tfHead=dossierRibbonH(ap),tfView=`<main class="view${tab!=LT?" fx":""}" id="main-content" tabindex="-1" data-screen="${tab}">${typeof SB!=="undefined"&&SB.enabled?saveBrowserStatusH():""}${SVFAIL?`<div class="c sv-fail" role="alert"><div><b>This career was not saved</b><p>${esc(SVFAIL)} The last save on this computer may be older than what you see now.</p></div><div class="sv-fail-do"><button onclick="exportSave()">Export this career</button><button class="s" onclick="sv('A')">Retry autosave</button></div></div>`:""}${tab==="Elections"&&electionsPreviewActive()?cpInsert(tab,electionsView()):tab==="Legislature"&&typeof legRecoveryView==="function"?legRecoveryView(ni):banner(ni)+cpInsert(tab,V[tab]())}</main>`,tfOverlay=`${drawerH()}${(()=>nightH()||momentH()||qrepH())()}<div class="toasts">${msg&&ST.toast?toastH(msg):""}</div>`;tfShell(a,tfRail,tfHead,tfView,tfOverlay,preview);msg="";LT=tab;LD=dKey();
 // The bar has room for one short line: the quarter already carries the year, so the date is not repeated in the
 // visible label (it was ellipsized under the primary key at 200 % zoom) and the full wording stays on the tooltip.
 const nxW=nxLabel,nxtT=nxt?nxW(nxt.t).split(", November")[0]:null, own=ownElecLab(nxt),nxtFull=nxt?`Next: ${nxW(nxt.t)} · ${nxt.lab}${own?` · Your election: ${own}`:""}`:"Nothing scheduled",petLast=G.off<0&&G.me.cit&&!G.me.held&&G.run==="none"&&typeof filingLeft==="function"&&filingLeft()===0&&typeof grSigNeed==="function"&&petHave("seat")<grSigNeed();
 shellAttrs(ni);b.className="cmd";tfBar(b,`<span class="when">${dt()}</span>${shellDecH(ni)}${(typeof advBar==="function"&&advBar())||`<span class="nx" data-t="${esc(nxtFull)}" title="${esc(nxtFull)}">${petLast?`Last quarter to file for ${NEXTY()}`:nxt?`Next: ${nxt.k==="elect"&&G.camp&&!G.camp.dead&&inRace(G.camp)&&G.camp.yr===NEXTY()?"Your election"/* the player is on this ballot */:esc(nxtT)} · ${esc(nxt.lab)}${own?` · Your election: ${esc(own)}`:""}`:"Nothing scheduled"}</span><button onclick="nq(1)" class="big">${ic("clock",16)} Advance a quarter</button><button class="s" onclick="nq(4)"${+ST.shell==2?` aria-label="Advance a year" data-t="Advance a year (Y)"`:""}>${+ST.shell==2?"+1 year":"Advance a year"}</button>`}`)}
/* Settings row for the shell choice: wraps setH() (defined later in menu.js) at first use, so menu.js stays untouched. */
let shellRowDone=0;
(function () {
  const wrap = () => { if (shellRowDone || typeof setH !== "function" || typeof setRow !== "function") return; shellRowDone = 1; const base = setH;
  setH = function () {
    const html = base.apply(this, arguments), at = html.indexOf("Older Executive desk"), marker = at < 0 ? -1 : html.lastIndexOf('<div class="setr">', at);
    const row = setRow("Menu and status bars", "Where the page list and your figures sit.",
      `<select id="shell-sel" aria-label="Interface shell" onchange="stSet('shell',Number(this.value))">${SHELLS.map((s, i) => `<option value="${i}" ${(+ST.shell || 0) === i ? "selected" : ""}>${s}</option>`).join("")}</select>`);
    return marker < 0 ? html : html.slice(0, marker) + row + html.slice(marker);
  }; };
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("DOMContentLoaded", wrap); wrap();
})();
// The bottom bar already says "Next:", so a calendar entry that begins "Next election you can enter:" reads as "You can run for …".
function nxLabel(t){return String(t).replace(/^Next election you can enter:\s*/,"You can run for ").replace("run for State legislative seat","run for a full term in the state legislature")}
