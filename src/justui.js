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
function jStandH(s,J){const ids=Object.keys(G.S).filter(id=>G.S[id]&&G.S[id].jx),mine=s.id;
 const rows=[["Violent crime","per 100,000 residents",id=>G.S[id].jx.O.v,id=>Math.round(G.S[id].jx.O.v)],
  ["Prison population","per 100,000 residents",id=>jsum(G.S[id].jx.inm)/Math.max(1,G.S[id].pop*10),id=>Math.round(jsum(G.S[id].jx.inm)/Math.max(1,G.S[id].pop*10))],
  ["Re-offending","released and re-arrested within three years",id=>G.S[id].jx.rr*100,id=>Math.round(G.S[id].jx.rr*100)+"%"]];
 return `<div class="c just-stand"><h3>${ic("map",14)} Where ${esc(sn(mine))} stands</h3><p class="m">Every state runs its own police, courts and prisons. The ticks are the other forty-nine; yours is marked.</p>
 ${rows.map(([nm,unit,f,fmt])=>{const V=ids.map(f),mn=Math.min(...V),mx=Math.max(...V),rng=mx-mn||1,me=f(mine),rank=1+ids.filter(id=>f(id)<me).length,
  ticks=ids.map(id=>`<i style="left:${((f(id)-mn)/rng*100).toFixed(1)}%"${id===mine?' class="me"':""}></i>`).join("");
  return `<figure class="stand-row"><figcaption><b>${esc(nm)}</b><span>${esc(String(fmt(mine)))}</span><small>${ord(rank)} lowest of ${ids.length} · ${esc(unit)}</small></figcaption><div class="stand-track" role="img" aria-label="${esc(nm+": "+fmt(mine)+", "+rank+" of "+ids.length+" states, lowest first")}">${ticks}</div></figure>`}).join("")}</div>`}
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
 <section class="c just-draft just-levers" aria-labelledby="just-lev-h"><div class="lever-head"><h3 id="just-lev-h">${ic("draft",14)} What you can do: draft a justice bill</h3><p class="m">Each lever opens a ready bill on the Drafting tab, sized for ${esc(sn(s.id))}. Read the analysis before you file it: every lever helps one thing and costs another.</p></div>
  <div class="lever-grid">${T.map((t,i)=>`<article class="lever"><div><b>${esc(t[0])}</b><small class="m">${esc(t[3])}</small></div><button class="s sm" onclick="jDraft(${i})" aria-label="Draft: ${esc(t[0])}">Draft bill</button></article>`).join("")}</div></section>
 <div class="cols"><div>
 <div class="c"><h3>${ic("chart",14)} Crime, quarter by quarter</h3>${reportSeriesH([{label:"Violent crime",unit:"per 100,000 residents",color:EC[0],values:H.map(x=>x[0])},{label:"Property crime",unit:"per 100,000 residents",color:EC[2],values:H.map(x=>x[1])}],qs)}<p class="m">Reported offenses, not arrests: policing changes how many are cleared, not how many happen.</p></div>
 <div class="c"><h3>${ic("office",14)} Prisons</h3>${lineChart([{n:"Prison population",c:EC[1],d:H.map(x=>x[3])},{n:"Beds (as built at the time)",c:EC[0],d:H.map(x=>x[8]!=null?x[8]:null)}],{labels:qs,title:"Prison population and beds"})}<p class="m">Prison numbers follow arrests, convictions and sentence length, not the crime rate alone, and they respond slowly: a sentence imposed today is still being served years from now.</p></div>
 </div><div>
 ${jStandH(s,J)}
 <div class="c"><h3>${ic("people",14)} Who runs it</h3>${jInst(s,J)}</div>
 <div class="c"><h3>${ic("laws",14)} Justice laws in force</h3>${act.length?act.map(a=>`<div class="n"><b>${esc(a[0])}</b><br><small class="m">${esc(PROV[a[1].p.t].desc(a[1].p,s))}${a[1].st=="pending"?" · starts later":a[1].st=="enj"?" · blocked by a court":""}</small></div>`).join(""):`<p class="m">Nothing yet. Your state’s justice system runs on its starting budgets, sentencing rules and courts.</p>`}
 <p class="m" style="margin-top:8px">Police, prosecutors, courts and prisons are state and local; federal drug and immigration law is not yours to change.</p></div>
</div></div>`}
function jCmp(){const me=G.home,rows=Object.keys(G.S).filter(id=>G.S[id].jx).map(id=>{const s=G.S[id],J=s.jx;return{id,v:J.O.v,im:jsum(J.inm)/(s.pop*10),oc:J.oc,rr:J.rr,po:J.po,dv:J.V0?(J.O.v-J.V0)/J.V0:0}}).sort((a,b)=>b.v-a.v);
 const row=r=>`<tr class="${r.id==me?"me":""}"><td>${esc(sn(r.id))}</td><td>${Math.round(r.v)}</td><td>${(r.dv>=0?"+":"")+Math.round(r.dv*100)}%</td><td>${Math.round(r.im)}</td><td>${Math.round(r.oc*100)}%</td><td>${Math.round(r.rr*100)}%</td><td>${f1(r.po)}</td></tr>`;
 return`<div class="c"><h3>${ic("map",14)} Fifty justice systems</h3><p class="m" style="margin:0 0 8px">Other states run their own police, courts and prisons and pass their own sentencing laws (see each state’s lawbook under History). The same laws do different things in different places: crowded, backlogged systems respond differently from lean ones. Ranked by violent crime.</p>
 <div style="max-height:520px;overflow:auto"><table class="tb"><thead><tr><th>State</th><th>Violent crime /100k</th><th>Since start</th><th>Imprisoned /100k</th><th>Prisons full</th><th>Re-offend</th><th>Police /1,000</th></tr></thead><tbody>${rows.map(row).join("")}</tbody></table></div></div>`}

// the institutions behind the numbers: the attorney general's department, the courts, corrections and policing, each with its condition
function jInst(s,J){const a=G.ex&&G.ex.ag&&agOf("S","jus"),h=a&&headOf(a),row=(n,r,t)=>`<div class="n"><b>${esc(n)}</b> <small class="m">${esc(r)}</small><br><small class="m">${esc(t)}</small></div>`;
 return row(h?h.nm:"Vacant","Attorney General"+(a?` · department performance ${Math.round(a.perf)}`:""),"Runs the state justice department, prosecutes the largest cases and defends the state’s laws in court.")
  +row("State courts",`${Math.round((J.cf!=null?J.cf:J.cr)*100)}% of cases filed end in conviction · ${J.bl>.25?"backlogged":"keeping up"}`,J.bl>.25?"Cases pile up: delays free some offenders and push others to plead.":"Judges and prosecutors are keeping pace with arrests.")
  +row("Department of Corrections",`${Math.round(J.oc*100)}% full · ${Math.round(jsum(J.inm)).toLocaleString("en-US")} inmates`,J.oc>1.15?"Crowding strains staff and programs and raises re-offending.":"Capacity is adequate for now.")
  +row("Police departments",`${f1(J.po)} officers per 1,000 residents`,"Local forces whose size sets the odds of an arrest.")}

// ---- Laws tab (CH48): task-first lawbook index. Replaces the plain list from ui.js; presentation only, reads state and never writes G.
let LAWF="all";
function lawStat(l){const st=l.items.map(i=>i.st);return st.includes("enj")?"enj":st.includes("active")?"active":st.includes("pending")?"pending":st.every(x=>x==="void")?"void":"ended"}
function lawBookH(L){const n=k=>L.filter(l=>lawStat(l)===k).length,tiles=[["all","All laws",L.length,"enacted in "+sn(G.home)],["active","In force",n("active"),"taking effect now"],["pending","Scheduled",n("pending"),"start in a later quarter"],["enj","Suspended",n("enj"),"paused by a court"],["void","Struck down",n("void"),"canceled by a court or repeal"],["ended","Ended",n("ended"),"ran their course"]];
 return`<section class="c law-index" aria-label="Lawbook index"><div class="law-index-head"><h3>${ic("laws",14)} The lawbook</h3><p class="m">Choose a status to list those laws. Repeal or amend a law by drafting “Repeal the … Act” or “Amend the … Act to …”. ● fully supported · ◐ partially supported.</p></div><div class="law-tiles" role="group" aria-label="Filter laws by status">${tiles.map(t=>`<button class="law-tile${LAWF===t[0]?" on":""}" aria-pressed="${LAWF===t[0]}" ${t[2]||t[0]==="all"?"":"disabled"} onclick="LAWF='${t[0]}';render()"><small>${esc(t[1])}</small><b>${t[2]}</b><span>${esc(t[3])}</span></button>`).join("")}</div></section>`}
vLaws=function(){const h=G.S[G.home],qn=q=>qlab(q),big=n=>n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?Math.round(n/1e3)+"k":String(Math.round(n*100)/100);
 const A=[...(h.laws||[])].reverse();if(LAWF!=="all"&&!A.some(l=>lawStat(l)===LAWF))LAWF="all";const L=LAWF==="all"?A:A.filter(l=>lawStat(l)===LAWF);
 return lawBookH(A)+policyPortfolioH()+npcLawsH()+(L.length?L.map(l=>`<div class="doc law-entry" data-status="${lawStat(l)}"><h3>${esc(l.title)} <small class="m">${qn(l.q)} · ${esc(SQ[lawStat(l)]||l.st)}</small></h3>${l.items.map(it=>`<div class="n"><small>${badge(it.p)} ${SQ[it.st]}${it.st=="pending"?" from "+qn(it.start):""}${it.end!=null&&it.st!="ended"?" until "+qn(it.end):""}</small><br>${D(it.p,h,it.fed)}<br><small class="m">${Object.keys(it.out).map(k=>(OUTL[k]||k)+" "+big(it.out[k])).join(" · ")||"no measurable outcomes yet"}</small></div>`).join("")}</div>`).join(""):'<div class="c"><p class="m">No laws enacted yet. Draft a bill and carry it through the legislature.</p></div>')};
