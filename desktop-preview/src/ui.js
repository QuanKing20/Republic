"use strict";
// Shell, opening, nation map, drafting desk, elections, press, and the drawers (profile, help, menu).
let PRO=null,HLP=0,MNU=0,NWS="led",SSEL="",PQ="";
const HELP={guide:"Optional suggestions based on your district and what you have done. They tick themselves off. There is no required path; hide the card any time.",cau:"Caucuses are standing coalitions of members who share a concern. The chair reads each bill on the subject and the caucus backs or opposes it; members, loyal ones especially, tend to follow. Amend a bill and the chair re-reads it. If you join, the chair expects you to stand with the caucus, and your votes are remembered.",dist:"District names and boundaries are fictional. Urbanization by state is based on approximate public Census figures; the mix of district types, incomes, industries and leans inside a state is generated to resemble how real legislatures are built. Districts drift a little each election (suburbs one way, farm country the other).",nid:"Name identification is the share of voters who have heard of you. You hold no office, so there is no job approval to measure; the Press screen shows your Poll Watch report.",appr:"Job approval is the public’s view of how you do your job, built from your record: laws passed, promises kept, constituent service, failures and scandals. It feeds the polls on election day.",org:"Volunteer organization: the people who knock doors, call voters and show up. It decays about 6% a quarter, so it has to be kept up in the field; it cannot be bought.",allies:"Party allies: members of your party who like you enough to back you. Work their races and committees to earn them.",staff:"Staff. Each staffer above the core team adds a schedule slot and a bill a quarter, and draws a salary from your office budget.",
 slots:"Your schedule: the meetings and actions you can take this quarter, shown as filled pips. Meeting someone who does not yet trust you uses a slot; people who trust you take your call for free. Slots refill each quarter.",bud:"Your office budget pays staff salaries and legislative counsel for amendments. It refills each quarter according to your office.",funds:"Campaign funds come from donors and pay for public rallies and campaigns. They are separate from your office budget.",mom:"Momentum is how hard you are pressing a bill. It fades every quarter; talking to members, amending and rallying keep it alive.",trust:"Trust comes only from what has happened between you: votes, kept or broken promises, favors and slights. Time softens most of it.",word:"Your word is the share of commitments you kept. Members and groups hear when you break one.",stf:"Staff add schedule slots and let you prepare more bills each quarter, but their salaries come from your office budget.",plat:"Your platform is what you promised voters to focus on. Passing laws on these issues earns credit; ignoring them for a year costs you."};
const hp=k=>`<span class="hp" tabindex="0"${typeof document!=="undefined"&&document.documentElement.dataset.ch95&&typeof tab!=="undefined"&&tab==="Office"?' role="img" aria-label="'+esc("Help: "+(HELP[k]||k))+'"':""} data-t="${esc(HELP[k]||"")}">?</span>`;
const spark=a=>{if(a.length<2)return"";const mn=Math.min(...a),mx=Math.max(...a),r=mx-mn||1;return`<svg viewBox="0 0 100 24" width="100%" height="24"><polyline fill="none" stroke="var(--br)" stroke-width="1.6" points="${a.map((v,i)=>`${i/(a.length-1)*100},${22-(v-mn)/r*20}`).join(" ")}"/></svg>`};
const seg=it=>{const t=it.reduce((a,x)=>a+x[1],0)||1,c=i=>`hsl(${i*47+30} 38% 52%)`;return`<div style="display:flex;height:12px;border-radius:6px;overflow:hidden;margin:6px 0">${it.map((x,i)=>`<i title="${esc(x[0])}" style="width:${x[1]/t*100}%;background:${c(i)}"></i>`).join("")}</div><small class="m">${it.map((x,i)=>`<i class="seg-sw" style="background:${c(i)}" aria-hidden="true"></i> ${esc(x[0])} $${Math.round(x[1])}`).join(" &nbsp;")}</small>`};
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
const ch103Signed=(v,n=1)=>Number.isFinite(v)?(v>0?"+":"")+v.toFixed(n):"—";
function ch103Value(k,v){
 if(!Number.isFinite(v))return "Not recorded";
 if(k==="lean"){const n=Math.round(v);return n===0?"Even":(n>0?"D+":"R+")+Math.abs(n)}
 if(k==="h")return f2(v)+"× income";
 if(k==="w")return "$"+f1(v)+"k";
 if(k==="pop")return f2(v)+"M";
 if(k==="mood")return f1(v);
 if(k==="mig")return ch103Signed(v)+"%";
 return f1(v)+"%";
}
function ch103Tip(id,k){return sn(id)+": "+(G.S[id]?ch103Value(k,G.S[id][k]):"Not recorded")}
function ch103Select(id){
 if(!Object.hasOwn(G.S,id))return;
 const active=document.activeElement, map=active?.matches(".nation-atlas path.st[data-id]");
 SSEL=id;render();
 if(map){document.querySelector('.nation-atlas path.st[data-id="'+id+'"]')?.focus({preventScroll:true})}
}
function ch103Picker(sid){
 return `<label class="c103-state-pick" for="c103-state">Inspect state <select id="c103-state" onchange="ch103Select(this.value)">${Object.keys(G.S).sort((a,b)=>sn(a).localeCompare(sn(b))).map(id=>`<option value="${esc(id)}"${id===sid?" selected":""}>${esc(sn(id))}${id===G.home?" (home)":""}</option>`).join("")}</select></label>`;
}
function ch103Dossier(sid){
 const s=G.S[sid],h=G.S[G.home],own=sid===G.home;
 const def=[["u","Unemployment"," pp",1],["w","Average pay","k",1],["pov","Poverty"," pp",1],["h","Housing ratio","×",2],["pop","Population","M",2],["lean","Partisan lean"," pts",0]];
 const delta=(k,a,b,suf,n)=>{if(!Number.isFinite(a)||!Number.isFinite(b))return "—";let v=+(a-b).toFixed(n);return k==="w"?(v>0?"+":v<0?"−":"")+"$"+Math.abs(v).toFixed(n)+suf:ch103Signed(v,n)+suf};
 const table=`<table class="c103-comparison"><thead><tr><th scope="col">Measure</th><th scope="col">${esc(sn(sid))}</th>${own?"":`<th scope="col">${esc(sn(G.home))}</th><th scope="col">Difference</th>`}</tr></thead><tbody>${def.map(([k,l,suf,n])=>`<tr><th scope="row">${l}</th><td>${esc(ch103Value(k,s[k]))}</td>${own?"":`<td>${esc(ch103Value(k,h[k]))}</td><td>${esc(delta(k,s[k],h[k],suf,n))}</td>`}</tr>`).join("")}</tbody></table>`;
 return `<div class="c103-dossier"><div class="c103-record-head"><h3>${esc(sn(sid))}</h3><span>${own?"Your state":"Compared with "+esc(sn(G.home))}</span></div>${table}${own?"":'<p class="c103-note">Difference = selected state minus home (rounded). Positive partisan points indicate a more Democratic lean; negative points indicate a more Republican lean.</p>'}<div class="c103-notes"><h4>Recorded conditions</h4><p>${esc(s.why.u||"No data yet.")}</p><p>${esc(s.why.b||"")}</p></div></div>`;
}

function vO(){if(MET==="u"&&!vO.auto){const u=Object.values(G.S).map(x=>x.u).filter(Number.isFinite);if(u.length&&Math.min(...u)===Math.max(...u)){MET="lean";vO.auto=1}}const h=G.S[G.home],H=h.hist,sid=SSEL&&G.S[SSEL]?SSEL:G.home,s=G.S[sid],mets={lean:"Partisan lean",u:"Unemployment",pov:"Poverty",h:"Housing costs",hd:"Financial hardship",mig:"Net migration",mood:"Voter mood"},
 K=[["u","Unemployment",f1(h.u)+"%",0],["w","Average pay",`$${f1(h.w)}k`,1],["pov","Poverty",f1(h.pov)+"%",3],["h","Housing cost ratio",f2(h.h),4],["pop","Population",f2(h.pop)+"M",2],["b","Rainy-day fund",(h.res<0?`$${Math.abs(Math.round(h.res))} in debt each`:`$${Math.round(h.res)} each`),5]],cg=h.w/h.w0,qs=H.map((_,i)=>qlab(G.n.q-H.length+1+i)),kk=K.find(k=>k[0]==kp)||K[0];
 const rv=Object.keys(TX).map(k=>[TX[k],y(h)*RF[k]*h.tx[k]/100*(k=="corp"?h.inv:1)]),sp=[...Object.keys(CATS).map(k=>[CATS[k],h.sp[k]*cg]),["other",h.oth*cg]],ser=H.map(x=>x[kk[3]]);
 return`<div class="cols"><div><div class="c nation-atlas"><h3>${ic("map",14)} The United States <select ${ch103On()?'id="c103-metric"':""} aria-label="National map metric" onchange="MET=this.value;render()" style="margin-left:auto">${Object.keys(mets).map(k=>`<option value="${k}" ${k==MET?"selected":""}>${mets[k]}</option>`).join("")}</select></h3>
 ${ch103On()?ch103Picker(sid):""}
 ${usMap({fill:mapCol,sel:ch103On()?sid:SSEL,home:G.home,click:ch103On()?"ch103Select":"selSt",tip:id=>ch103On()?ch103Tip(id,MET):G.S[id]?`${sn(id)}: ${f1(G.S[id][MET])}${MET=="lean"?" (+ is Democratic)":""}`:sn(id)})}
 ${nationMapLegend(MET)}</div>
 <div class="c nation-trend"><h3>${ic("chart",14)} ${esc(kk[1])} in ${sn(G.home)}</h3>${lineChart([{n:kk[1],c:"var(--br)",d:ser}],{labels:qs,area:1,title:kk[1]})}<p class="m">${esc(h.why[kk[0]]||"Advance a quarter to see what is driving this.")}</p></div></div>
 <div class="stack"><div class="c nation-state-record">${ch103On()?ch103Dossier(sid):`<h3>${esc(sn(sid))}${sid==G.home?" · your state":""}</h3><div class="g nation-state-values" style="grid-template-columns:1fr 1fr">${[["Unemployment",f1(s.u)+"%"],["Average pay",`$${f1(s.w)}k`],["Poverty",f1(s.pov)+"%"],["Housing ratio",f2(s.h)],["Population",f2(s.pop)+"M"],["Lean",(s.lean>0?"D+":"R+")+Math.abs(Math.round(s.lean))]].map(x=>`<div><small class="m">${x[0]}</small><br><b>${x[1]}</b></div>`).join("")}</div><p class="m">${esc(s.why.u||"No data yet.")}</p><p class="m">${esc(s.why.b||"")}</p>`}</div>
 <div class="c nation-metric-panel"><h3>${ic("chart",14)} Conditions at home</h3><p class="m nation-metric-help">Choose a measure to change the ${esc(sn(G.home))} trend chart.</p><div class="g nation-metric-grid" style="grid-template-columns:1fr 1fr">${K.map(k=>`<button class="k s ${k[0]==kk[0]?"on":""}" aria-pressed="${k[0]==kk[0]}" onclick="kp='${k[0]}';render()"><small>${k[1]}</small><b>${k[2]}</b>${spark(H.map(x=>x[k[3]]))}<span class="nation-metric-indicator" aria-hidden="true">${k[0]==kk[0]?"✓ Showing trend":"View trend →"}</span></button>`).join("")}</div></div>
 <div class="c"><h3>${ic("coin",14)} ${ch103On()?esc(sn(G.home))+" budget per person":"State budget per person"}</h3><small class="m" style="display:block">Revenue</small>${seg(rv)}<small class="m" style="display:block;margin-top:8px">Spending</small>${seg(sp)}</div>
 <div class="c"><h3>National conditions</h3><p class="m">Output gap ${sg(G.n.gap)}%, inflation ${f1(G.n.inf)}%, policy rate ${f1(G.n.r)}%, average unemployment ${f1(G.n.u)}%. President’s party: ${G.n.pp}.</p><button class="s" onclick="stress()">Run 30-year stress test</button><p class="m">${esc(STX)}</p></div></div></div>`}
function atlasMetricColor(t){t=cl(t,0,1);const a=[65,131,145],b=[211,164,93];return "rgb("+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(",")+")"}
function nationMapLegend(metric){
 const values=Object.values(G.S).map(x=>x[metric]).filter(Number.isFinite),lo=Math.min(...values),hi=Math.max(...values),unit=["u","pov"].includes(metric)?"%":"",fmt=v=>ch103On()?ch103Value(metric,v):f1(v)+unit;
 const scale=metric==="lean"?'<div class="atlas-legend-parties"><span><i style="background:#c78672"></i>Republican lean</span><span><i style="background:#52616b"></i>Even</span><span><i style="background:#73a1c7"></i>Democratic lean</span></div>':!values.length?'<p class="m">No metric data</p>':lo===hi?'<p class="m">All states have the same recorded value: '+fmt(lo)+'</p>':'<div class="atlas-scale"><div class="atlas-gradient" style="background:linear-gradient(90deg,'+atlasMetricColor(0)+','+atlasMetricColor(1)+')"></div><div><span>Low · '+fmt(lo)+'</span><span>'+fmt((lo+hi)/2)+'</span><span>High · '+fmt(hi)+'</span></div></div>';
 return '<div class="nation-map-legend atlas-key" aria-label="Map color legend">'+scale+'<div class="atlas-legend-parties"><span><i class="atlas-home-key"></i>Home state</span><span><i class="atlas-selected-key"></i>Selected state</span></div></div><p class="m nation-map-caption">Select a state to inspect its figures. '+(metric==="lean"?"Colors show partisan lean.":"Colors show relative recorded values, not a judgment of policy success.")+'</p>';
}
function mapCol(id){const s=G.S[id];if(!s||!Number.isFinite(s[MET]))return "#394854";if(MET==="lean")return col(s[MET],"lean");const v=Object.values(G.S).map(x=>x[MET]).filter(Number.isFinite),mn=Math.min(...v),mx=Math.max(...v);return mx===mn?"#52616b":atlasMetricColor((s[MET]-mn)/(mx-mn))}

const selSt=id=>{SSEL=id;render()};
// ---- laws
const badge=p=>p.sup=="partial"?'<span title="Partially supported: simplified model">◐</span>':'<span title="Fully supported">●</span>';
const SQ={pending:"scheduled",active:"in force",ended:"ended",done:"done",void:"struck down or canceled",enj:"suspended by a court"},OUTL={spent:"spent $",admin:"admin $",revenue:"revenue $",forgoneRevenue:"revenue forgone $",homesCompleted:"homes completed",started:"homes started",eligible:"eligible",enrolled:"enrolled",claims:"claims",suppressedPressure:"suppressed rent pressure",unitCost:"cost per home $",incomeShare:"income share covered"};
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
 if(!compact){const bdK={Unemployment:"u",Poverty:"p","Housing cost / income":"h"},quiet=(name,v)=>{const b=e.bd&&e.bd[bdK[name]];return Number.isFinite(b)&&Math.abs(v)<.5*b};
 html+='<div class="policy-measures">'+changes.map(([name,v])=>quiet(name,v)?'<div><small>'+esc(name)+'</small><b title="Smaller than the usual swing between states, so it cannot be told apart from chance.">within normal swing</b></div>':'<div><small>'+esc(name)+'</small><b>'+sg(v)+(name==="Housing cost / income"?"×":" pts")+'</b></div>').join("")+'</div><p class="m">Adjusted comparisons, not proof of a law’s causal effect.</p>';if(e.ev?.why?.length)html+='<details><summary>What limits the evidence?</summary><ul>'+e.ev.why.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ul></details>'}}
 else html+='<p class="m">No outcome review has been recorded yet. '+(next?"Next scheduled review: "+esc(qlab(s.q+next))+".":"")+'</p>';
 if(!compact)html+='<p class="m">'+(Number.isFinite(s.w)?"Recorded voter reaction: "+sg(s.w)+". ":"")+(s.rx?.length?esc(s.rx.join("; "))+".":"")+'</p>';
 return html+'</section>';
}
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
 const val=Math.abs(amount).toLocaleString("en-US",{maximumFractionDigits:2});
 const signed=amount>0?"+"+val:amount<0?"−"+val:val;
 return "Last activation: "+signed+(unit==="%"?"%":" "+unit)+" applied; "+(absolute?"target was set against the rate then in force.":"limited by the policy bounds.");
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
 return `<div class="c law-register${L.length?"":" law-register-empty"}"><h3>Enacted laws in ${esc(sn(G.home))}</h3><div class="law-register-summary"><div><b>${L.length}</b><small>Records</small></div><div><b>${n("inforce")}</b><small>Provisions in force</small></div>${n("sched")?`<div><b>${n("sched")}</b><small>Scheduled</small></div>`:""}${n("susp")+n("struck")?`<div><b>${n("susp")+n("struck")}</b><small>Suspended or struck</small></div>`:""}</div>
 ${L.length?`<div class="law-register-controls"><label>Search title, number or provision<input type="search" value="${esc(LR_SEARCH)}" oninput="lawRecordFilter(this.value,null)" placeholder="Search the lawbook"></label><label>Provision status<select onchange="lawRecordFilter(null,this.value)"><option value="all">All statuses</option>${Object.entries(LR_LABEL).map(([k,label])=>`<option value="${k}" ${LR_STATUS===k?"selected":""}>${label} (${n(k)})</option>`).join("")}</select></label></div><p class="law-record-result m" role="status">Showing ${shown} of ${L.length} records</p>`:""}
 <p class="m">To change a law, draft “Repeal law #123” or “Amend law #123 to …” with the number shown below.</p></div>${L.length?`<div class="c law-record-no-match" ${shown?"hidden":""}>No records match the selected filters.</div>`:""}`;
}
function lawBaselineH(h){
 const tm=k=>typeof calTerm==="function"&&calTerm(G.home,k)?calTerm(G.home,k).replace(" term",""):null,rows=[["Income tax, top rate",f1(h.tx.inc)+"%"],["Sales tax, state rate",f1(h.tx.sal)+"%"],["Corporate tax, top rate",f1(h.tx.corp)+"%"],["Property tax",f1(h.tx.prop)+"%"],["Minimum wage","$"+f2(h.mw)+" an hour"],["Regulation",f1(h.reg)+" on a 0 to 10 scale (5 is typical)"],["State House term",tm("seat")],["State Senate term",tm("ss")],["Governor’s term",tm("gov")]].filter(r=>r[1]);
 return `<div class="c law-baseline"><h3>Rules in force today in ${esc(sn(G.home))}</h3><p class="m">The framework the state already has. This is not a law you passed: it is the state’s current tax rates, wage floor and terms of office, and it changes only when a law above, a court or a later election changes it.</p><div class="law-register-summary" style="grid-template-columns:repeat(3,1fr)">${rows.map(r=>`<div><b>${esc(r[1])}</b><small>${esc(r[0])}</small></div>`).join("")}</div></div>`}
function vLaws(){const h=G.S[G.home],qn=q=>qlab(q),big=n=>n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?Math.round(n/1e3)+"k":String(Math.round(n*100)/100);
 const L=[...(h.laws||[])].reverse(),overlay=typeof CH52!=="undefined"&&CH52.on(),head=lawRecordHead(L,h,overlay);
 const docsA=L.map((l,li)=>{const counts=lawRecordCounts(l),total=l.items.length;
 return `<div class="doc law-record" data-law-id="${l.id}" ${!overlay&&!lawRecordMatch(l,LR_SEARCH,LR_STATUS,h)?"hidden":""}><h3>${esc(l.title)} <small class="m">#${l.id} · ${l.ord?"Executive order":l.fed?"Federal law":"State law"} · ${qn(l.q)}</small>${typeof lawSponsorH==="function"?lawSponsorH(l,26):""}</h3>
 <details class="law-fold"${li<2||LR_SEARCH||LR_STATUS!=="all"?" open":""}><summary><span class="law-fold-n">${total} provision${total===1?"":"s"}</span>${total?`<span class="law-record-legend">${Object.entries(counts).map(([k,n])=>`<span><i data-law-cat="${k}"></i>${n} ${LR_LABEL[k]}</span>`).join("")}</span>`:""}</summary>
 ${total?`<div class="law-record-distribution" role="img" aria-label="${esc(Object.entries(counts).map(([k,n])=>n+" "+LR_LABEL[k]).join(", "))}">${Object.entries(counts).map(([k,n])=>`<i data-law-cat="${k}" style="flex:${n}"></i>`).join("")}</div>`:""}
 ${l.items.map(it=>{const [k,why]=lawRecordInfo(l,it);const applied=lawRecordBoundedNote(it),outputs=Object.entries(it.out||{}).filter(([key,n])=>key!=="superseded"&&Number.isFinite(n));return `<div class="n law-record-provision" data-law-cat="${k}"><small>${badge(it.p)} ${LR_LABEL[k]}${why?" · "+esc(why):""}${it.st==="active"&&it.end!=null?" · scheduled end "+qn(it.end):""}</small><p>${esc(D(it.p,h,it.fed))}</p>${applied?'<small class="law-record-applied">'+esc(applied)+'</small>':""}<small class="m">${outputs.map(([key,n])=>esc((OUTL[key]||key)+" "+big(n))).join(" · ")||(applied?"No other outcomes recorded":"No measurable outcomes recorded")}</small></div>`}).join("")}</details></div>`});
 const LAW_KEEP=8,fold=!LR_SEARCH&&LR_STATUS==="all"&&!overlay&&docsA.length>LAW_KEEP+2,docs=fold?docsA.slice(0,LAW_KEEP).join("")+`<details class="law-older"><summary>Earlier laws <b>${docsA.length-LAW_KEEP}</b> more, oldest last</summary>${docsA.slice(LAW_KEEP).join("")}</details>`:docsA.join("");
 const empty='<div class="c"><p class="m">No laws enacted yet. Draft a bill and carry it through the legislature.</p></div>',reports=policyPortfolioH()+npcLawsH();
 const base=lawBaselineH(h);if(!L.length)return base+head+empty+reports;return overlay?reports+head+base+docs:head+docs+base+reports;
}
// ---- drafting desk
const TPL=[["Raise sales tax by 0.5 points.","Sales tax"],["Raise the income tax by 1 point on incomes over $200,000.","Income tax"],["Spend $200 million on education.","Spending"],["Pay $500 a year to every veteran.","Targeted program"],["Create a $1,000 child tax credit.","Tax credit"],["Build 20,000 homes over 5 years at $200,000 each.","Housing"],["Raise the minimum wage by $1.","Minimum wage"],["Cap rent increases at 3%.","Rent cap"],["Grant $100 million to schools over 3 years.","Grant"],["This program expires in 5 years.","Sunset"]];
const PIC={tax:"coin",bracket:"coin",credit:"coin",exempt:"coin",program:"coin",grant:"coin",sp:"coin",mw:"clock",reg:"gavel",rentcap:"gavel",repeal:"gavel",housing:"office"};
// ---- elections
// ---- press
// "Why you won": the model terms behind an election result, drawn as a small diverging bar chart beside the front-page story.
function pressWhyH(x){const R=typeof G!=="undefined"&&G&&G.rwl&&x.rk&&G.rwl[x.rk];if(!R||!R.terms||!R.terms.length||!String(x.q||"").includes(String(R.yr)))return"";
 const T=R.who?`Why ${R.who} won`:R.won?"Why you won":"Why you lost",
 mx=Math.max(1,...R.terms.map(t=>Math.abs(t[1]))),lev=typeof CAMP_TERMS!=="undefined"?CAMP_TERMS:[],grp=(name,list)=>list.length?`<div role="group" aria-label="${name}"><h5>${name}</h5>`+list.map(t=>`<div class="pw-row" role="listitem"><span>${esc(t[0])}</span><div class="pw-bar" aria-hidden="true"><i class="${t[1]>=0?"up":"dn"}" style="width:${Math.round(Math.abs(t[1])/mx*50)}%"></i></div><b class="${t[1]>=0?"up":"dn"}">${t[1]>0?"+":"−"}${Math.abs(t[1]).toFixed(1)}</b></div>`).join("")+"</div>":"";
 return `<aside class="press-why" aria-label="${esc(T)}"><h4>${esc(T)}</h4><div role="list">${grp(R.who?"Campaign":"Your campaign",R.terms.filter(t=>lev.includes(t[0])))}${grp(R.who?"Conditions":"Circumstances",R.terms.filter(t=>!lev.includes(t[0])))}</div><small>${R.who?"Points added to or taken from the winner’s vote, as the model counted them.":"Points added to or taken from your vote, as the model counted them. Circumstances were outside your control."}</small></aside>`}
function vN(){if(PWV)return pollWatchH();const o=OUT[NWS]?NWS:"led",O=OUT[o],pr=pressOf(o);if(!pr.lead)return`${pwHead()}<div class="c"><p class="m">No news yet.</p></div>`;const f=x=>framed(x,o),L=f(pr.lead),act=actorOf(pr.lead),buz=(G.buzz||[]).slice(0,6),named=typeof cpNameMatcher==="function"?cpNameMatcher():()=>null;
 return`${pwHead()}
 <div class="ticker">${buz.length?buz.map(b=>`<span><b>${b.k.toUpperCase()}</b> ${esc(b.t)}</span>`).join(""):"<span>Capitol quiet this quarter.</span>"}</div>
 <section class="paper press-edition" data-outlet="${esc(o)}"><div class="mast"><div class="press-mast-kicker"><span>Republic press service</span><span>${esc(dt())}</span></div><h2>${esc(O.n)}</h2><small><span>${esc(O.s)}</span><span>${esc(sn(G.home))} edition</span></small></div>
 <div class="press-columns${pr.rest.length?"":" single-story"}"><div class="lead"><span class="kick">${pr.lead.k=="law"?"New law":pr.lead.k=="scandal"?"Scandal":pr.lead.k=="politics"?"Politics":pr.lead.k=="econ"?"Economy":"Top story"} · ${esc(pr.lead.q)}</span><div class="press-lead-title">${act?`<div class="press-lead-portrait">${portrait(act,104)}</div>`:""}<h3>${esc(L.h)}</h3></div><div class="press-body-row"><p>${esc(pr.lead.b)}${esc(L.d)}</p>${pressWhyH(pr.lead)}</div><div class="ed"><small class="press-opinion-label">EDITORIAL COMMENT</small>${esc(opinion(o,pr.lead))}<br><small>— The editors</small></div>${buz.length?`<div style="margin-top:16px"><span class="kick">Capitol notebook</span>${buz.slice(0,4).map(b=>`<article><p>${esc(b.t)}</p></article>`).join("")}</div>`:""}<div style="margin-top:12px"><span class="kick">Poll Watch · ${G.off>=0?"Approval of ":"Name recognition and favorability of "}${esc(G.me.nm)} · <button class="lnk" onclick="PWV=1;render()">Open the full report</button></span><div class="press-poll">${G.off>=0?lineChart([{n:"Approval",c:"var(--br2)",d:(G.apH||[]).slice(-16)}],{min:0,max:100,h:110,labels:[],title:"Approval"}):`<p>Name recognition: ${f1(pwTrue().nid)}%. No job approval is measured while out of office.</p>`}</div></div></div>
 ${pr.rest.length?`<aside class="side"><h4 class="press-section-label">More from this edition</h4>${pr.rest.slice(0,7).map(x=>{const g=f(x);return`<article>${(()=>{const a=named(x.h);return a?`<span class="press-side-face">${cpFace(a,34,"",a.nm)}</span>`:""})()}<span class="kick">${esc(x.k)} · ${esc(x.q)}</span><h4>${esc(g.h)}</h4><p>${esc(x.b.slice(0,150))}${x.b.length>150?"…":""}</p></article>`}).join("")}</aside>`:""}</div></section>`}
// ---- shell
const TABS=[["Office","office","Office"],["Stories","book","Stories"],["People","people","People"],["Elections","ballot","Elections"],["Legislature","chamber","Chamber"],["Draft","draft","Drafting"],["Laws","laws","Laws"],["Executive","flag","Executive"],["Courts","gavel","Courts"],["Justice","shield","Justice"],["State","map","Nation"],["Economy","coin","Economy"],["Energy","bolt","Energy"],["News","news","Press"],["History","history","History"]],
 NAVG={Office:"Career",Legislature:"Legislature",Executive:"Government",State:"The Nation",News:"Information"};
const openPro=id=>{PRO=id;HLP=0;MNU=0;render()},closeDw=()=>{PRO=null;HLP=0;MNU=0;render()};
function sealSvg(){return`<svg class="seal" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="none" stroke="#c9a24e" stroke-width="1.600"/><circle cx="20" cy="20" r="14" fill="#151d28" stroke="#c9a24e" stroke-width=".8"/><path d="M20 9l2.700 6.500 7 .6-5.300 4.600 1.600 6.900L20 24l-6 3.600 1.600-6.900-5.300-4.600 7-.6z" fill="#c9a24e"/></svg>`}
/* The dossier ribbon presents existing values; it never updates the simulation. */
function ribbonMetric(key,label,value,detail,extra=""){
 return `<div class="chip dossier-metric dossier-${key}" tabindex="0" data-t="${esc(HELP[key]||"")}" data-metric="${key}"><small class="dossier-label">${esc(label)}</small><div class="dossier-value">${esc(String(value))}</div>${extra}<small class="dossier-detail">${esc(detail)}</small></div>`;
}
function dossierRibbonH(ap){
 const job=pwJob(),rating=job?ap:Math.round(pwNid()),mx=slotMax(),open=G.cap;
 const meter=`<span class="dossier-meter" aria-hidden="true"><i style="width:${cl(rating,0,100)}%"></i></span>`;
 const slots=`<span class="dossier-slot-track" aria-hidden="true">${Array.from({length:mx},(_,i)=>`<i class="${i<open?"on":""}"></i>`).join("")}</span>`;
 const party=G.me.aff==="I"?`Independent, caucuses with the ${G.me.p==="D"?"Democrats":"Republicans"}`:G.me.p==="D"?"Democrat":"Republican";
 return `<header class="top dossier-ribbon" aria-label="Career status"><div class="who dossier-identity">${portrait(G.me,48,"sq priority")}<div class="dossier-person"><small class="dossier-label">Political dossier</small><h2>${esc(G.me.nm)}</h2><div class="sub">${esc(OFF())} · ${esc(G.off===2?"Washington, D.C.":sn(G.home))} · ${esc(party)}</div></div></div>
 <div class="chips dossier-resources">
 ${ribbonMetric(job?"appr":"nid",job?"Job approval":"Name recognition",rating+"%",job?"Public job rating":"Voters who know you",meter)}
 ${ribbonMetric("slots","Quarter schedule",open+" / "+mx,"Actions available",slots)}
 ${job?`<div class="dossier-group" role="group" aria-label="Office resources">
 ${ribbonMetric("bud",budLabel(),omny(G.bud||0),budTip())}
 ${ribbonMetric("staff",staffLabel(),staffVal(),staffTip())}
 </div>`:`${ribbonMetric("org","Volunteers",String(Math.round(G.me.oo?.org||0)),"Your volunteer network")}${ribbonMetric("allies","Party allies",String(CHALL.flatMap(members).filter(m=>!m.P&&m.p===G.me.p&&m.rel>=8).length),"Support in your party")}`}
 ${ribbonMetric("funds","Campaign funds",mny(Math.round(G.cash)),"Campaign cash on hand")}
 </div><button class="s dossier-guide" onclick="openGuide()" data-t="Open the guide to this screen. Shortcut: H" aria-label="Guide to this screen">${ic("help",18)}<span>Guide</span></button></header>`;
}
const dKey=()=>PRO+"|"+HLP+"|"+MNU;
function drawerH(){const nw=dKey()!=LD?" nw":"";if(PRO!=null){const m=who(PRO);if(m)return`<div class="scrim${nw}" onclick="closeDw()"></div><div class="drawer${nw}" role="dialog" aria-modal="true" aria-label="Profile"><button class="x" onclick="closeDw()" aria-label="Close">×</button>${proH(m)}</div>`}
 if(HLP)return`<div class="scrim${nw}" onclick="closeDw()"></div><div class="drawer gdw${nw}" role="dialog" aria-modal="true" aria-label="How to Play"><button class="x" onclick="closeDw()" aria-label="Close">×</button>${helpH()}</div>`;
 if(MNU)return`<div class="scrim${nw}" onclick="closeDw()"></div><div class="drawer${nw}" role="dialog" aria-modal="true" aria-label="Game menu"><button class="x" onclick="closeDw()" aria-label="Close">×</button>${menuH()}</div>`;return""}
function menuH(){return`<div class="pane-eyebrow">Career archive</div><h2>Save &amp; load</h2><p class="m">Saves live in this browser. Export a file to keep or move your career.</p><p><select id="sl" aria-label="Career save slot"><option>A</option><option>1</option><option>2</option><option>3</option></select> <button id="career-save-submit" onclick="sv($('sl').value)">Save</button> <button class="s" onclick="ld($('sl').value)">Load</button></p><p><button class="s" onclick="exportSave()">Export file</button> <button class="s" onclick="$('imp').click()">Import file</button><input id="imp" type="file" accept=".json,application/json" hidden onchange="importSave(this)"></p><p class="m">Autosave runs every quarter in slot A.</p>`}
let LT=null,LD=null;
/* Shared shell variants (ST.shell: 0 current, 1 Ledger, 2 Dispatch). Presentation only: reads state, never writes G. */
const SHELLS=["Current","Ledger (labelled rail, slim bars)","Dispatch (icon rail, command strip)"];
function shellAttrs(ni){const b=document.body;if(!b)return;const v=+ST.shell||0;if(v)b.dataset.shell=v==2?"b":"a";else delete b.dataset.shell;b.dataset.off=G&&G.off!=null?G.off:"";b.dataset.open=ni?1:0;b.dataset.rail=ST.rail===1?"open":ST.rail===0?"shut":"auto"}
function shellDecH(ni){if(!(+ST.shell))return"";const w=ni?ni+(ni==1?" decision waiting":" decisions waiting"):"Desk clear";return`<button class="s dec" aria-label="${ni?w+", open your desk":"Desk clear, open your desk"}" onclick="tab='Office';PRO=null;render()" data-t="Open your desk: ${ni?ni+" matters need a decision":"nothing is waiting"}">${ic("mail",16)}<b>${ni}</b><span>${w}</span></button>`}
/* Dispatch rail: the icon rail opens on hover; this button keeps it open (or shut) and the choice is remembered. Wide windows open it by default. */
function railOpenNow(){return ST.rail===1||(ST.rail!==0&&innerWidth>=1700)}
function shellPinH(){if(+ST.shell!==2)return"";const o=railOpenNow();return`<button class="nv rail-pin" aria-pressed="${o}" aria-label="${o?"Collapse the menu to icons":"Keep the menu open with names"}" data-t="${o?"Collapse the menu to icons":"Keep the menu open with names"}" onclick="stSet('rail',railOpenNow()?0:1)">${ic("pin",19)}<span>${o?"Collapse menu":"Keep menu open"}</span></button>`}
function render(){
 const s=snap(),focused=s&&document.activeElement;
 // A retained sticky header control remains visible despite report scroll. It is
 // safe to restore its report position, unlike a control inside changing content.
 const headerFocus=focused?.closest?.("header.top")?focused:null;
 render0();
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
 restore(s);hdrPad();
 // The roster mounts rows asynchronously. Report decorators can also
 // change panel height after restore() clamps the saved offset.
 if(s?.shell&&s.win>0&&s.prev===s.tab&&tab===s.tab&&!s.dw&&!G?.cv&&
    (!s.k||s.k.startsWith("button.nv[")||headerFocus)&&
    ["People","Justice","State","Legislature"].includes(tab)&&TF_UI_ON){
  const main=appMain(),mark=TF_UI_PREV;
  if(!main||!mark||document.querySelector(MODAL))return;
  let cancelled=false;
  const cancel=()=>{cancelled=true};
  const events=["wheel","pointerdown","keydown","touchstart"];
  for(const event of events)document.addEventListener(event,cancel,true);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   for(const event of events)document.removeEventListener(event,cancel,true);
   if(!cancelled&&TF_UI_PREV===mark&&tab===s.tab&&main.isConnected&&
      !G?.cv&&!document.querySelector(MODAL)&&
      (document.activeElement===document.body||document.activeElement?.matches("nav .nv")||
       (headerFocus?.isConnected&&document.activeElement===headerFocus)))main.scrollTop=s.win;
  }));
 }
}
// TECH-FIVE: keep only unchanged shell regions; always regenerate view and dialogs.
// Fallback on unexpected shell structure, menu/transition or disabled flag.
const TF_UI_ON=typeof location!=="undefined"&&new URLSearchParams(location.search).get("tfui")==="1";
let TF_UI_PREV=null,TF_UI_BAR=null;
const TF_UI_STATS={full:0,patch:0,railKept:0,headerKept:0,barKept:0};
function tfShellReset(){TF_UI_PREV=TF_UI_BAR=null}
// A tab change normally changes only two navigation buttons. Keep their
// native focus instead of refocusing a replacement after mounting the view.
function tfKeepRail(prev,node,html){
 if(prev.railNode!==node||prev.railSnapshot!==node.outerHTML)return false;
 if(prev.rail===html)return true;
 const from=TABS.findIndex(t=>t[0]===prev.screen),to=TABS.findIndex(t=>t[0]===tab);
 if(from<0||to<0||from===to)return false;
 const strip=s=>s.replace('class="nv on"','class="nv "').replace('aria-current="page"','');
 if(strip(prev.rail)!==strip(html))return false;
 const buttons=node.querySelectorAll("nav .nv");
 if(buttons.length!==TABS.length||!buttons[from].matches('.on[aria-current="page"]')||
    buttons[to].matches('.on,[aria-current]')||
    TABS.some((t,i)=>buttons[i].getAttribute("aria-label")!==t[2]))return false;
 buttons[from].classList.remove("on");
 buttons[from].removeAttribute("aria-current");
 buttons[to].classList.add("on");
 buttons[to].setAttribute("aria-current","page");
 return true;
}
function tfShell(a,rail,head,view,overlay){
 const prefix='<a class="skip-link" href="#main-content" onclick="return skipToMain()">Skip to main content</a><div class="shell">';
 const full=()=>{a.innerHTML=prefix+rail+'\n <div class="main">'+head+'\n '+view+'</div></div>'+overlay;TF_UI_STATS.full++};
 if(!TF_UI_ON){full();return}
 const shell=a.querySelector(":scope > .shell"),oldRail=shell?.querySelector(":scope > aside.rail"),main=shell?.querySelector(":scope > .main"),oldHead=main?.querySelector(":scope > header.top"),oldView=main?.querySelector(":scope > main.view");
 // Reuse only original connected elements, with exact structural counts. Never reuse the interactive view or modal.
 if(!TF_UI_PREV||TF_UI_PREV.shell!==shell||!oldRail||!oldHead||!oldView||shell.children.length!==2||main.children.length!==2){full()}
 else{
   // Reset the old scroll container before replacing the view to avoid a synchronous layout of the new panel.
   if(tab!==LT)main.scrollTop=0;
   if(tfKeepRail(TF_UI_PREV,oldRail,rail))TF_UI_STATS.railKept++;else oldRail.outerHTML=rail;
   if(TF_UI_PREV.head===head&&TF_UI_PREV.headNode===oldHead&&TF_UI_PREV.headSnapshot===oldHead.outerHTML)TF_UI_STATS.headerKept++;else oldHead.outerHTML=head;
   oldView.outerHTML=view;
   while(shell.nextSibling)shell.nextSibling.remove();
   if(overlay)shell.insertAdjacentHTML("afterend",overlay);
   TF_UI_STATS.patch++;
 }
 const next=a.querySelector(":scope > .shell");
 TF_UI_PREV={shell:next,screen:tab,rail,head,railNode:next?.querySelector(":scope > aside.rail"),headNode:next?.querySelector(":scope > .main > header.top")};
 // Snapshot after the synchronous theme/accessibility decorators have run. Unknown DOM edits force replacement.
 const mark=TF_UI_PREV,capture=()=>{if(TF_UI_PREV===mark){mark.railSnapshot=mark.railNode?.outerHTML;mark.headSnapshot=mark.headNode?.outerHTML}};queueMicrotask(capture);requestAnimationFrame(()=>requestAnimationFrame(capture));
}
function tfBar(b,html){
 if(TF_UI_ON&&TF_UI_BAR?.el===b&&TF_UI_BAR.html===html&&b.firstElementChild===TF_UI_BAR.first&&b.innerHTML===TF_UI_BAR.snapshot){TF_UI_STATS.barKept++;return}
 b.innerHTML=html;TF_UI_BAR={el:b,html,first:b.firstElementChild};const mark=TF_UI_BAR,capture=()=>{if(TF_UI_BAR===mark)mark.snapshot=b.innerHTML};queueMicrotask(capture);requestAnimationFrame(()=>requestAnimationFrame(capture));
}
function render0(){const a=$("app"),b=$("bar");
 if(typeof SB!=="undefined"&&SB.enabled&&SB.busy){tfShellReset();a.innerHTML=saveBrowserBusyH();b.style.display="none";LT=null;return}
 if(!G||MN.on){tfShellReset();a.innerHTML=menuScreen()+(typeof SB!=="undefined"&&SB.enabled?saveBrowserStatusH():"");msg="";b.style.display="none";LT=null;return}
 const ni=officeWork().total,ap=pwJob()?appr():0,nxt=calendar()[0];b.style.display="flex";if(!TABS.some(t=>t[0]==tab))tab="Office";
 const nv_=(t,f)=>typeof nvPick==="function"?nvPick(t,f):f,dk_=f=>typeof dkPick==="function"?dkPick(f):f,rk_=f=>typeof rkPick==="function"?rkPick(f):f,V={Office:dk_(vOf),Stories:vSt,State:nv_("State",vO),Economy:nv_("Economy",vEc),Justice:nv_("Justice",vJust),Energy:nv_("Energy",vEnergy),Legislature:vL,People:vP,Draft:vD,Laws:vLaws,Elections:rk_(vE),News:vN,Executive:vX,Courts:vCt,History:nv_("History",vHist)};
 const tfRail=`<aside class="rail"><div class="brand">${sealSvg()}<div><h1>Republic</h1><small>Political sandbox</small></div></div><nav>${TABS.map(t=>`${NAVG[t[0]]?`<div class="ng">${NAVG[t[0]]}</div>`:""}<button class="nv ${t[0]==tab?"on":""}" data-key="${TABS.indexOf(t)<10?"1234567890"[TABS.indexOf(t)]:""}" onclick="tab='${t[0]}';PRO=null;render()" title="${t[2]}${TABS.indexOf(t)<10?` (keyboard shortcut: press ${"1234567890"[TABS.indexOf(t)]})`:""}" aria-label="${t[2]}" ${t[0]=="Office"&&ni?`aria-description="${ni} open items"`:""} ${t[0]==tab?'aria-current="page"':""}>${ic(t[1],19)}<span>${t[2]}</span>${t[0]=="Office"&&ni?`<span class="nb" aria-hidden="true" data-count="${ni}"></span>`:""}</button>`).join("")}</nav><div class="foot"><button class="nv looks" onclick="Preview.open()" aria-label="Designs" title="Designs (Alt+G)">◈ <span>Designs</span></button>${shellPinH()}<button class="nv" aria-label="How to play" onclick="openGuide('welcome',0)" title="Republic Handbook: the full guide (the H key opens help for the current screen)">${ic("help",19)}<span>How to Play</span></button><button class="nv" onclick="MNU=1;PRO=null;HLP=0;render()" aria-label="Save and load" title="Save and load">${ic("save",19)}<span>Save and Load</span></button><button class="nv" onclick="mnGo('set')" aria-label="Settings" title="Settings">${ic("gear",19)}<span>Settings</span></button><button class="nv" onclick="mnGo('main')" aria-label="Main menu" title="Main menu">${ic("home",19)}<span>Main Menu</span></button></div></aside>`,tfHead=dossierRibbonH(ap),tfView=`<main class="view${tab!=LT?" fx":""}" id="main-content" tabindex="-1" data-screen="${tab}">${typeof SB!=="undefined"&&SB.enabled?saveBrowserStatusH():""}${SVFAIL?`<div class="c" role="alert" style="border-color:var(--warn)"><b>Autosave unsuccessful</b><p>${esc(SVFAIL)} Your previously stored save may be older than your current career.</p><button class="s" onclick="exportSave()">Export current career</button> <button class="s" onclick="sv('A')">Retry autosave</button></div>`:""}${tab==="Elections"&&electionsPreviewActive()?cpInsert(tab,electionsView()):tab==="Legislature"&&typeof legRecoveryView==="function"?legRecoveryView(ni):banner(ni)+cpInsert(tab,V[tab]())}</main>`,tfOverlay=`${drawerH()}${(()=>nightH()||momentH())()}<div class="toasts">${msg&&ST.toast?`<div class="toast">${esc(msg).slice(0,420)}</div>`:""}</div>`;tfShell(a,tfRail,tfHead,tfView,tfOverlay);msg="";LT=tab;LD=dKey();
 // The bar has room for one short line: the quarter already carries the year, so the date is not repeated in the
 // visible label (it was ellipsized under the primary key at 200 % zoom) and the full wording stays on the tooltip.
 const nxW=nxLabel,nxtT=nxt?nxW(nxt.t).split(",")[0]:null, nxtFull=nxt?`Next: ${nxW(nxt.t)} · ${nxt.lab}`:"Nothing scheduled";
 shellAttrs(ni);b.className="cmd";tfBar(b,`<span class="when">${dt()}</span>${shellDecH(ni)}<span class="nx" data-t="${esc(nxtFull)}" title="${esc(nxtFull)}">${nxt?`Next: ${esc(nxtT)} · ${esc(nxt.lab)}`:"Nothing scheduled"}</span><button onclick="nq(1)" class="big">${ic("clock",16)} Advance a quarter</button><button class="s" onclick="nq(4)"${+ST.shell==2?` aria-label="Advance a year" data-t="Advance a year (Y)"`:""}>${+ST.shell==2?"+1 year":"Advance a year"}</button>`)}
/* Settings row for the shell choice: wraps setH() (defined later in menu.js) at first use, so menu.js stays untouched. */
let shellRowDone=0;
(function () {
  const wrap = () => { if (shellRowDone || typeof setH !== "function" || typeof setRow !== "function") return; shellRowDone = 1; const base = setH;
  setH = function () {
    const html = base.apply(this, arguments), at = html.indexOf("Executive desk (preview)"), marker = at < 0 ? -1 : html.lastIndexOf('<div class="setr">', at);
    const row = setRow("Interface shell (preview)", "Choose the navigation and status layout. Current restores the standard shell.",
      `<select id="shell-sel" aria-label="Interface shell" onchange="stSet('shell',Number(this.value))">${SHELLS.map((s, i) => `<option value="${i}" ${(+ST.shell || 0) === i ? "selected" : ""}>${s}</option>`).join("")}</select>`);
    return marker < 0 ? html : html.slice(0, marker) + row + html.slice(marker);
  }; };
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("DOMContentLoaded", wrap); wrap();
})();
// The bottom bar already says "Next:", so a calendar entry that begins "Next election you can enter:" reads as "You can run for …".
function nxLabel(t){return String(t).replace(/^Next election you can enter:\s*/,"You can run for ")}
