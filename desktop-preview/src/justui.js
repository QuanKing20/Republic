// Justice tab (Milestone 14): the home state's criminal-justice system as the player sees it, with ready-made drafts and a comparison of states.
let JSUB="st";
function jTpl(s){const J=s.jx||jxInit(s),m=x=>Math.max(1,Math.round(x));
 const n=Math.round(s.pop*230/50)*50||50,bd=Math.max(100,Math.round(J.cap0*.08/100)*100);
 return[
  ["Hire police","Safer Streets Act",`Hire ${n.toLocaleString("en-US")} police officers.`,"More officers raise the chance an offender is caught, which deters and incapacitates. Expensive, and arrests feed courts and prisons."],
  ["Violence prevention","Violence Prevention Act",`Increase funding for violence prevention by $${m(jb(s,"v",.5)*s.pop)} million.`,"Outreach, youth jobs and street mediation. Slow and uncertain, cheap per offense avoided, and it never fills a cell."],
  ["Rehabilitation and reentry","Second Chances Act",`Increase funding for rehabilitation and reentry programs by $${m(jb(s,"r",.4)*s.pop)} million.`,"Education, treatment and job placement for inmates. Cuts re-offending years later, so it pays back slowly."],
  ["Court capacity","Speedy Justice Act",`Increase court funding by $${m(jb(s,"c",.4)*s.pop)} million.`,"Judges and prosecutors. A backlog means cases collapse and offenders walk; clearing it raises convictions (and prison numbers)."],
  ["More prison beds","Prison Capacity Act",`Build ${bd.toLocaleString("en-US")} new prison beds.`,"Relieves crowding but ready only after two years, and beds cost money to build and to run."],
  ["Treatment, not prison","Treatment Diversion Act","Divert non-violent drug cases to drug courts and treatment.","Half of eligible convictions go to supervised treatment at a quarter of the cost, with less re-offending."],
  ["Longer violent sentences","Truth in Sentencing Act","Lengthen sentences for violent crime by 20%.","Offenders stay inside longer: crime falls a little and prison numbers climb for years."],
  ["End mandatory minimums","Sentencing Discretion Act","End mandatory minimum sentences for drug offenses.","Judges decide. Fewer and shorter sentences, lower costs, and a political target."],
  ["Decriminalise drugs","Decriminalization Act","Decriminalize possession of drugs.","Possession stops producing arrests and admissions. Treatment funding decides whether use falls."]]}
function jDraft(i){const s=G.S[G.home],t=jTpl(s)[i];TTL="";DFID=0;TXT="Title: "+t[1]+"\n"+t[2];tab="Draft";PRO=null;render()}
const JLAW=["jus","prison","sent","mand","decrim","divert"];
function jActive(s){const o=[];for(const L of s.laws)if(L.st!="repealed")for(const it of L.items)if(JLAW.includes(it.p.t)&&it.st!="ended"&&it.st!="void"){o.push([L.title,it]);break}return o}
function vJust(){const s=G.S[G.home],J=s.jx;if(!J)return`<section class="economic-report institutional-report" aria-label="Justice report">${reportMastH("Public safety and justice",sn(G.home)+" · justice system")}<div class="c"><p class="m">The justice system fills in after your first quarter.</p></div></section>`;
 const T=[["st","Your state"],["cmp","Compare states"]];
 return`<section class="economic-report institutional-report" aria-label="Justice report">${reportMastH("Public safety and justice",sn(G.home)+" · "+(JSUB==="cmp"?"state comparison":"justice system"))}<div class="subnav">${T.map(t=>`<button class="${t[0]==JSUB?"on":""}" aria-pressed="${t[0]===JSUB}" onclick="JSUB='${t[0]}';render()">${t[1]}</button>`).join("")}</div>`+(JSUB=="cmp"?jCmp():jMine(s,J))+"</section>"}
// ---- Justice tab, round 3: the state as a public-safety system rather than a row of cards.
// A sparkline is a trend, not a decoration: it is drawn only from the quarters the model actually recorded.
function jSpark(vals,col){const V=vals.filter(v=>v!=null);if(V.length<3)return"";
 const mx=Math.max(...V),mn=Math.min(...V),w=86,h=20,rng=mx-mn||1;
 const pts=V.map((v,i)=>`${(i/(V.length-1)*w).toFixed(1)},${(h-2-((v-mn)/rng)*(h-4)).toFixed(1)}`).join(" ");
 return `<svg class="kp-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linejoin="round"/></svg>`}
// Where this state stands among the fifty. Each row is one measure, one scale of its own, and the state's own rank;
// the ticks are the other states' real values, so the position is readable without a national average the model lacks.
const ord=n=>{const m=n%100;return n+(m>=11&&m<=13?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th")};
// At Q1 the engine initializes states lazily. Compute opening comparisons
// on copies so visiting Justice never changes saved state or RNG.
function justiceStates(){
 return Object.values(G.S).filter(s=>s&&s.pop>0&&(s.jx||G.n.q===0)).map(s=>{
  if(s.jx)return s;
  const copy={...s};jxInit(copy);return copy
 })
}
function jStandH(s,J){const states=Object.fromEntries(justiceStates().map(r=>[r.id,r])),ids=Object.keys(states),mine=s.id;
 const rows=[["Violent crime","per 100,000 residents",id=>states[id].jx.O.v,id=>Math.round(states[id].jx.O.v)],
  ["Prison population","per 100,000 residents",id=>jsum(states[id].jx.inm)/Math.max(1,states[id].pop*10),id=>Math.round(jsum(states[id].jx.inm)/Math.max(1,states[id].pop*10))],
  ["Re-offending","released and re-arrested within three years",id=>states[id].jx.rr*100,id=>Math.round(states[id].jx.rr*100)+"%"]];
 return `<div class="c just-stand"><h3>${ic("map",14)} Where ${esc(sn(mine))} stands</h3><p class="m">Every state runs its own police, courts and prisons. The ticks are the other forty-nine; yours is marked.</p>
 ${rows.map(([nm,unit,f,fmt])=>{const V=ids.map(f),mn=Math.min(...V),mx=Math.max(...V),rng=mx-mn||1,me=f(mine),rank=1+ids.filter(id=>f(id)<me).length,
  ticks=ids.map(id=>`<i style="left:${mn===mx?"50":((f(id)-mn)/rng*100).toFixed(1)}%"${id===mine?' class="me"':""}></i>`).join("");
  return `<figure class="stand-row"><figcaption><b>${esc(nm)}</b><span>${esc(String(fmt(mine)))}</span><small>${mn===mx?"All states tied":ord(rank)+" lowest of "+ids.length} · ${esc(unit)}</small></figcaption><div class="stand-track" role="img" aria-label="${esc(nm+": "+fmt(mine)+", "+(mn===mx?"all states tied":rank+" of "+ids.length+" states, lowest first"))}">${ticks}</div></figure>`}).join("")}</div>`}
function jMine(s,J){const H=(J.h||[]).slice(-60),qs=H.map((x,i)=>qlab(G.n.q-H.length+1+i)),inm=jsum(J.inm),
 cf=J.cf!=null?J.cf:J.cr,
 kp=(label,value,note,bad,vals,col)=>`<div class="kp${bad?" bad":""}"><small>${esc(label)}</small><b>${esc(value)}</b><span>${esc(note)}</span>${jSpark(vals,col)}</div>`,
 kpRow=[kp("Violent crime",String(Math.round(J.O.v)),"per 100,000 residents",J.O.v>J.V0*1.1,H.map(x=>x[0]),"#e0796f"),
  kp("Property crime",String(Math.round(J.O.p)),"per 100,000",J.O.p>J.P0*1.1,H.map(x=>x[1]),"#e6b45c"),
  kp("Prisons",Math.round(J.oc*100)+"% full",`${Math.round(inm).toLocaleString("en-US")} of ${Math.round(J.cap).toLocaleString("en-US")} beds`,J.oc>1.15,H.map(x=>x[4]*100),"#7fc79b"),
  kp("Re-offending",Math.round(J.rr*100)+"%","released and re-arrested within 3 years",J.rr>.6,H.map(x=>x[5]*100),"#e0796f"),
  kp("Police",f1(J.po),"officers per 1,000 residents",false,H.map(x=>x[6]),"#8fb7d6"),
  kp("Convictions",Math.round(cf*100)+"%","of cases filed end in conviction · courts "+(J.bl>.25?"backlogged":"keeping up"),J.bl>.25,H.map(x=>x[9]!=null?x[9]*100:null),"#c9a24e")].join(""),
 act=jActive(s),T=jTpl(s);
 return`<div class="kpis justice-kpis">${kpRow}</div>
 <div class="just-brief"><small class="command-kicker">This quarter · ${esc(qlab(G.n.q))}</small><p>${esc(jxBrief(s))}</p><p class="m">${esc(jxWhy(s))}</p></div>
 <div class="cols"><div>
 <div class="c"><h3>${ic("chart",14)} ${j109On()?"Annualized crime rate by quarter":"Crime, quarter by quarter"}</h3>${reportSeriesH([{label:"Violent crime",unit:"per 100,000 residents",color:EC[0],values:H.map(x=>x[0])},{label:"Property crime",unit:"per 100,000 residents",color:EC[2],values:H.map(x=>x[1])}],qs)}<p class="m">${j109On()?"Modeled offenses, not arrests. Police capacity affects clearances and can also deter offending.":"Reported offenses, not arrests: policing changes how many are cleared, not how many happen."}</p></div>
 ${j109On()?`<div class="c"><h3>Court and public safety activity</h3>${j109Activity(s,J)}</div>`:""}<div class="c"><h3>${ic("office",14)} Prisons</h3>${lineChart([{n:"Prison population",c:EC[1],d:H.map(x=>x[3])},{n:"Beds (as built at the time)",c:EC[0],d:H.map(x=>x[8]!=null?x[8]:null)}],{labels:qs,title:"Prison population and beds"})}<p class="m">Prison numbers follow arrests, convictions and sentence length, not the crime rate alone, and they respond slowly: a sentence imposed today is still being served years from now.</p></div>
 </div><div>
 ${jStandH(s,J)}
 <div class="c"><h3>${ic("people",14)} Who runs it</h3>${jInst(s,J)}</div>
 <div class="c"><h3>${ic("laws",14)} Justice laws in force</h3>${act.length?act.map(a=>`<div class="n"><b>${esc(a[0])}</b><br><small class="m">${esc(PROV[a[1].p.t].desc(a[1].p,s))}${a[1].st=="pending"?" · starts later":a[1].st=="enj"?" · blocked by a court":""}</small></div>`).join(""):`<p class="m">Nothing yet. Your state’s justice system runs on its starting budgets, sentencing rules and courts.</p>`}
 <p class="m" style="margin-top:8px">Police, prosecutors, courts and prisons are state and local; federal drug and immigration law is not yours to change.</p></div>
 </div></div>
 <div class="c just-draft"><h3>${ic("draft",14)} Draft a justice bill</h3><p class="m" style="margin:0 0 6px">Each button writes a ready bill on the Drafting tab, sized for your state. Read the analysis before you file it: every lever helps one thing and costs another.</p>
  ${T.map((t,i)=>`<div class="n"><div class="row"><span><b>${esc(t[0])}</b><br><small class="m">${esc(t[3])}</small></span><button class="s sm" onclick="jDraft(${i})">Draft</button></div></div>`).join("")}</div>`}
// CH109: view-only justice comparison; never modifies G or RNG.
let J109SEL="",J109SORT="v";
const j109On=()=>document.documentElement.dataset.ch109==="1";
const j109Metrics=[
 ["v","Violent crime","annualized / 100,000",0],["dv","Change since start","%",1],
 ["im","Prison population","people / 100,000",0],["oc","Bed occupancy","%",1],
 ["rr","Re-arrest risk","modeled 3-year %",1],["po","Police","officers / 1,000",2]];
function j109Row(s){const J=s.jx;return{id:s.id,v:J.O.v,dv:J.V0?(J.O.v/J.V0-1)*100:null,im:jsum(J.inm)/(s.pop*10),oc:J.cap>0?jsum(J.inm)/J.cap*100:null,rr:J.rr*100,po:J.po}}
function j109Fmt(v,d){return Number.isFinite(v)?v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}):"—"}
function j109Change(k,v,focus){if(k==="state")J109SEL=v;else J109SORT=v;const m=document.querySelector("main.view"),y=m?.scrollTop||0,ly=document.querySelector(".j109-list")?.scrollTop||0;render();const n=document.querySelector("main.view");if(n)n.scrollTop=y;const list=document.querySelector(".j109-list");if(list)list.scrollTop=ly;document.getElementById(focus)?.focus({preventScroll:true})}
function j109Cmp(){
 const all=justiceStates().map(j109Row),home=all.find(r=>r.id===G.home);
 if(!home)return '<p class="m">No state comparison data yet.</p>';
 const selected=all.find(r=>r.id===J109SEL)||all.find(r=>r.id!==home.id)||home;
 const k=j109Metrics.find(m=>m[0]===J109SORT)||j109Metrics[0],rank=all.slice().sort((a,b)=>(b[k[0]]??-Infinity)-(a[k[0]]??-Infinity)||sn(a.id).localeCompare(sn(b.id)));
 const opts=all.slice().sort((a,b)=>sn(a.id).localeCompare(sn(b.id))).map(r=>`<option value="${r.id}" ${r.id===selected.id?"selected":""}>${esc(sn(r.id))}</option>`).join("");
 const drows=j109Metrics.map(([key,n,u,d])=>{const a=selected[key],b=home[key],diff=Number.isFinite(a)&&Number.isFinite(b)?a-b:null;return `<tr data-j109-key="${key}"><th scope="row">${n}<small>${u}</small></th><td>${j109Fmt(a,d)}</td><td>${j109Fmt(b,d)}</td><td>${diff>0?"+":""}${j109Fmt(diff,d)}${diff!==null&&["oc","rr","dv"].includes(key)?" pp":""}</td></tr>`}).join("");
 return `<div class="j109-wrap"><section class="c j109-pair" aria-label="State comparison"><div class="j109-heading"><h3>${esc(sn(selected.id))} vs. ${esc(sn(home.id))}</h3><label for="j109-state">Compare state <select id="j109-state" onchange="j109Change('state',this.value,this.id)">${opts}</select></label></div><table class="j109-table"><thead><tr><th scope="col">Measure</th><th scope="col">${esc(sn(selected.id))}</th><th scope="col">${esc(sn(home.id))} (home)</th><th scope="col">Difference</th></tr></thead><tbody>${drows}</tbody></table><p class="m">Crime is an annualized rate at the current quarter. Population and beds are current stocks. Re-arrest risk is a modeled estimate, not a measured cohort. pp = percentage points.</p></section>
 <section class="c j109-ranks" aria-label="State rankings"><div class="j109-heading"><h3>National comparison</h3><label for="j109-sort">Rank by <select id="j109-sort" onchange="j109Change('sort',this.value,this.id)">${j109Metrics.map(([key,n])=>`<option value="${key}" ${key===k[0]?"selected":""}>${n}</option>`).join("")}</select></label></div><p class="m">${all.length} states · highest first · ${k[2]}. Rank is not a quality score.</p><ol class="j109-list">${rank.map((r,i)=>{const v=r[k[0]],scale=Math.max(1,...rank.map(x=>Math.abs(x[k[0] ]||0)));return `<li data-j109-id="${r.id}"><span>${i+1}</span><button class="s" id="j109-${r.id}" aria-pressed="${r.id===selected.id}" onclick="j109Change('state','${r.id}',this.id)">${esc(sn(r.id))}${r.id===home.id?' <small>Home</small>':""}</button><span class="j109-track" aria-hidden="true"><i class="${v<0?'negative':''}" style="width:${100*Math.abs(v||0)/scale}%"></i></span><b>${j109Fmt(v,k[3])}</b></li>`}).join("")}</ol></section></div>`;
}
function j109Activity(s,J){
 const stages=[["Offenses",jsum(J.O)*s.pop*10],["Arrests",jsum(J.A)],["Cases processed",J.prA],["Convictions",J.cvA],["Prison admissions",J.h?.length?J.adm:null],["Prison releases",J.h?.length?J.rel:null]];
 const max=Math.max(1,...stages.map(x=>Number.isFinite(x[1])?x[1]:0));
 return `<div class="j109-activity"><p class="m">Annualized activity at the current quarter; these are separate counts, not a single group of people followed through the system.</p><dl>${stages.map(([n,v])=>`<div><dt>${n}</dt><dd>${Number.isFinite(v)?j109Fmt(v,0):"Not recorded"}<span aria-hidden="true" class="j109-track"><i style="width:${Number.isFinite(v)?100*v/max:0}%"></i></span></dd></div>`).join("")}</dl><p class="m">Courts may process cases filed in earlier quarters. Convictions and admissions are model totals, not estimated offense-type allocations.</p></div>`;
}

function jCmp(){if(j109On())return j109Cmp();const me=G.home,rows=justiceStates().map(s=>{const id=s.id,J=s.jx;return{id,v:J.O.v,im:jsum(J.inm)/(s.pop*10),oc:J.oc,rr:J.rr,po:J.po,dv:J.V0?(J.O.v-J.V0)/J.V0:0}}).sort((a,b)=>b.v-a.v);
 const row=r=>`<tr class="${r.id==me?"me":""}"><td>${esc(sn(r.id))}</td><td>${Math.round(r.v)}</td><td>${(r.dv>=0?"+":"")+Math.round(r.dv*100)}%</td><td>${Math.round(r.im)}</td><td>${Math.round(r.oc*100)}%</td><td>${Math.round(r.rr*100)}%</td><td>${f1(r.po)}</td></tr>`;
 return`<div class="c"><h3>${ic("map",14)} Fifty justice systems</h3><p class="m" style="margin:0 0 8px">Other states run their own police, courts and prisons and pass their own sentencing laws (see each state’s lawbook under History). The same laws do different things in different places: crowded, backlogged systems respond differently from lean ones. Ranked by violent crime.</p>
 <div style="max-height:520px;overflow:auto"><table class="tb"><thead><tr><th>State</th><th>Violent crime /100k</th><th>Since start</th><th>Imprisoned /100k</th><th>Prisons full</th><th>Re-offend</th><th>Police /1,000</th></tr></thead><tbody>${rows.map(row).join("")}</tbody></table></div></div>`}

// the institutions behind the numbers: the attorney general's department, the courts, corrections and policing, each with its condition
function jInst(s,J){const a=G.ex&&G.ex.ag&&agOf("S","jus"),h=a&&headOf(a),row=(n,r,t)=>`<div class="n"><b>${esc(n)}</b> <small class="m">${esc(r)}</small><br><small class="m">${esc(t)}</small></div>`;
 return row(h?h.nm:"Vacant","Attorney General"+(a?` · department performance ${Math.round(a.perf)}`:""),"Runs the state justice department, prosecutes the largest cases and defends the state’s laws in court.")
  +row("State courts",`${Math.round((J.cf!=null?J.cf:J.cr)*100)}% of cases filed end in conviction · ${J.bl>.25?"backlogged":"keeping up"}`,J.bl>.25?"Cases pile up: delays free some offenders and push others to plead.":"Judges and prosecutors are keeping pace with arrests.")
  +row("Department of Corrections",`${Math.round(J.oc*100)}% full · ${Math.round(jsum(J.inm)).toLocaleString("en-US")} inmates`,J.oc>1.15?"Crowding strains staff and programs and raises re-offending.":"Capacity is adequate for now.")
  +row("Police departments",`${f1(J.po)} officers per 1,000 residents`,"Local forces whose size sets the odds of an arrest.")}
