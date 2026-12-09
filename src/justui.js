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
function jMine(s,J){const H=(J.h||[]).slice(-60),qs=H.map((x,i)=>qlab(G.n.q-H.length+1+i)),inm=jsum(J.inm);
 const kp=[kpi("Violent crime",Math.round(J.O.v),"per 100,000 residents",J.O.v>J.V0*1.1?"bad":""),kpi("Property crime",Math.round(J.O.p),"per 100,000",J.O.p>J.P0*1.1?"bad":""),
  kpi("Prisons",Math.round(J.oc*100)+"% full",`${Math.round(inm).toLocaleString("en-US")} of ${Math.round(J.cap).toLocaleString("en-US")} beds`,J.oc>1.15?"bad":""),
  kpi("Re-offending",Math.round(J.rr*100)+"%","released and re-arrested within 3 years",J.rr>.6?"bad":""),
  kpi("Police",f1(J.po),"officers per 1,000 residents"),kpi("Convictions",Math.round(J.cr*100)+"%","of cases filed end in conviction · courts "+(J.bl>.25?"backlogged":"keeping up"),J.bl>.25?"bad":"")].join("");
 const act=jActive(s),T=jTpl(s);
 return`<div class="kpis">${kp}</div><div class="cols"><div>
 <div class="c"><h3>${ic("gavel",14)} Briefing</h3><p>${esc(jxBrief(s))}</p><p class="m">${esc(jxWhy(s))}</p></div>
 <div class="c"><h3>${ic("chart",14)} Crime</h3>${reportSeriesH([{label:"Violent crime",unit:"per 100,000 residents",color:EC[0],values:H.map(x=>x[0])},{label:"Property crime",unit:"per 100,000 residents",color:EC[2],values:H.map(x=>x[1])}],qs)}</div>
 <div class="c"><h3>${ic("office",14)} Prisons</h3>${lineChart([{n:"Prison population",c:EC[1],d:H.map(x=>x[3])},{n:"Beds (as built at the time)",c:EC[0],d:H.map(x=>x[8]!=null?x[8]:null)}],{labels:qs,title:"Prison population and beds"})}<p class="m">Prison numbers follow arrests, convictions and sentence length, not the crime rate alone, and they respond slowly: a sentence imposed today is still being served years from now.</p></div>
 </div><div>
 <div class="c"><h3>${ic("people",14)} Who runs it</h3>${jInst(s,J)}</div>
 <div class="c"><h3>${ic("laws",14)} Justice laws in force</h3>${act.length?act.map(a=>`<div class="n"><b>${esc(a[0])}</b><br><small class="m">${esc(PROV[a[1].p.t].desc(a[1].p,s))}${a[1].st=="pending"?" · starts later":a[1].st=="enj"?" · blocked by a court":""}</small></div>`).join(""):`<p class="m">Nothing yet. Your state’s justice system runs on its starting budgets, sentencing rules and courts.</p>`}
 <p class="m" style="margin-top:8px">Police, prosecutors, courts and prisons are state and local; federal drug and immigration law is not yours to change.</p></div>
 <div class="c"><h3>${ic("draft",14)} Draft a justice bill</h3><p class="m" style="margin:0 0 6px">Each button writes a ready bill on the Drafting tab, sized for your state. Read the analysis before you file it: every lever helps one thing and costs another.</p>
  ${T.map((t,i)=>`<div class="n"><div class="row"><span><b>${esc(t[0])}</b><br><small class="m">${esc(t[3])}</small></span><button class="s sm" onclick="jDraft(${i})">Draft</button></div></div>`).join("")}</div>
 </div></div>`}
function jCmp(){const me=G.home,rows=Object.keys(G.S).filter(id=>G.S[id].jx).map(id=>{const s=G.S[id],J=s.jx;return{id,v:J.O.v,im:jsum(J.inm)/(s.pop*10),oc:J.oc,rr:J.rr,po:J.po,dv:J.V0?(J.O.v-J.V0)/J.V0:0}}).sort((a,b)=>b.v-a.v);
 const row=r=>`<tr class="${r.id==me?"me":""}"><td>${esc(sn(r.id))}</td><td>${Math.round(r.v)}</td><td>${(r.dv>=0?"+":"")+Math.round(r.dv*100)}%</td><td>${Math.round(r.im)}</td><td>${Math.round(r.oc*100)}%</td><td>${Math.round(r.rr*100)}%</td><td>${f1(r.po)}</td></tr>`;
 return`<div class="c"><h3>${ic("map",14)} Fifty justice systems</h3><p class="m" style="margin:0 0 8px">Other states run their own police, courts and prisons and pass their own sentencing laws (see each state’s lawbook under History). The same laws do different things in different places: crowded, backlogged systems respond differently from lean ones. Ranked by violent crime.</p>
 <div style="max-height:520px;overflow:auto"><table class="tb"><thead><tr><th>State</th><th>Violent crime /100k</th><th>Since start</th><th>Imprisoned /100k</th><th>Prisons full</th><th>Re-offend</th><th>Police /1,000</th></tr></thead><tbody>${rows.map(row).join("")}</tbody></table></div></div>`}

// the institutions behind the numbers: the attorney general's department, the courts, corrections and policing, each with its condition
function jInst(s,J){const a=G.ex&&G.ex.ag&&agOf("S","jus"),h=a&&headOf(a),row=(n,r,t)=>`<div class="n"><b>${esc(n)}</b> <small class="m">${esc(r)}</small><br><small class="m">${esc(t)}</small></div>`;
 return row(h?h.nm:"Vacant","Attorney General"+(a?` · department performance ${Math.round(a.perf)}`:""),"Runs the state justice department, prosecutes the largest cases and defends the state’s laws in court.")
  +row("State courts",`${Math.round(J.cr*100)}% of cases reach a conviction · ${J.bl>.25?"backlogged":"keeping up"}`,J.bl>.25?"Cases pile up: delays free some offenders and push others to plead.":"Judges and prosecutors are keeping pace with arrests.")
  +row("Department of Corrections",`${Math.round(J.oc*100)}% full · ${Math.round(jsum(J.inm)).toLocaleString("en-US")} inmates`,J.oc>1.15?"Crowding strains staff and programs and raises re-offending.":"Capacity is adequate for now.")
  +row("Police departments",`${f1(J.po)} officers per 1,000 residents`,"Local forces whose size sets the odds of an arrest.")}
