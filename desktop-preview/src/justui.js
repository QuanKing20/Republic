// Justice tab (Milestone 14): the home state's criminal-justice system as the player sees it, with ready-made drafts and a comparison of states.
let JSUB="st",JSUA=null;
function jTpl(s){const J=s.jx||jxInit(s),m=x=>Math.max(1,Math.round(x));
 const n=Math.round(s.pop*230/50)*50||50,bd=Math.max(100,Math.round(J.cap0*.08/100)*100);
 return[
  ["Hire police","Safer Streets Act",`Hire ${n.toLocaleString("en-US")} police officers.`,"More officers raise the chance an offender is caught, which deters and incapacitates. Expensive, and arrests feed courts and prisons."],
  ["Violence prevention","Violence Prevention Act",`Increase funding for violence prevention by $${m(jb(s,"v",.5)*s.pop)} million.`,"Outreach, youth jobs and street mediation. Slow and uncertain, cheap per offense avoided, and it never fills a cell."],
  ["Rehabilitation and reentry","Second Chances Act",`Increase funding for rehabilitation and reentry programs by $${m(jb(s,"r",.4)*s.pop)} million.`,"Education, treatment and job placement for inmates. Cuts re-offending years later, so it pays back slowly."],
  ["Court capacity","Speedy Justice Act",`Increase court funding by $${m(jb(s,"c",.4)*s.pop)} million.`,"Judges and prosecutors. Cases move faster, so fewer people sit in jail waiting for trial. If there is a backlog, clearing it raises convictions."],
  ["More prison beds","Prison Capacity Act",`Build ${bd.toLocaleString("en-US")} new prison beds.`,"Relieves crowding but ready only after two years, and beds cost money to build and to run."],
  ["Treatment, not prison","Treatment Diversion Act","Divert non-violent drug cases to drug courts and treatment.","Half of eligible convictions go to supervised treatment at a quarter of the cost, with less re-offending."],
  ["Longer violent sentences","Truth in Sentencing Act","Lengthen sentences for violent crime by 20%.","Offenders stay inside longer. Prison numbers climb for years, but studies find longer terms do little to stop crime."],
  ["End mandatory minimums","Sentencing Discretion Act","End mandatory minimum sentences for drug offenses.","Judges decide. Fewer and shorter sentences, lower costs, and a political target."],
  ["Decriminalize drugs","Decriminalization Act","Decriminalize possession of drugs.","Possession stops producing arrests and admissions; dealing is still a crime. Treatment funding decides whether use falls."]]}
const jCanFile=()=>introOpts().some(c=>!FEDQ(c));
// What the federal government does here, for the people who work for it.
const jFedH=(h="")=>usView()?`<p class="jfed">${h?`<strong class="jfed-h">${esc(h)}</strong>`:""}<span>Police, courts and most prisons belong to the states. Washington can change what drives crime: jobs, poverty and the grants states live on.</span> <button type="button" class="jgo" onclick="tab='Economy';ESUB='fed';render()">Open the federal budget</button> <button type="button" class="jgo" onclick="tab='Economy';ESUB='ov';render()">Open the economy</button></p>`:"";
function jDraft(i){const s=G.S[G.home],t=jTpl(s)[i];if(!dfMayReplace(t[2],t[1]))return;TTL="";DFID=0;DR=null;DRC=0;TXT="Title: "+t[1]+"\n"+t[2];tab="Draft";PRO=null;render()}
const JLAW=["jus","prison","sent","mand","decrim","divert"];
function jActive(s){const o=[];for(const L of s.laws)if(L.st!="repealed")for(const it of L.items)if(JLAW.includes(it.p.t)&&it.st!="ended"&&it.st!="void"){o.push([L.title,it]);break}return o}
function vJust(){if(JSUA!==G){JSUA=G;J109SEL="";JSUB=usView()&&G.S[G.home].jx?"cmp":"st"}const s=G.S[G.home],J=s.jx;if(!J)return`<section class="economic-report institutional-report" aria-label="Justice report">${reportMastH("Public safety and justice","Justice in "+sn(G.home))}<div class="c"><p class="m">The justice system fills in after your first quarter.</p></div></section>`;
 const T=[["st",usView()?sn(G.home):"Your state"],["cmp","Compare states"]];
 return`<section class="economic-report institutional-report" aria-label="Justice report">${reportMastH("Public safety and justice",JSUB==="cmp"?"Justice across the states":"Justice in "+sn(G.home))}<div class="subnav">${T.map(t=>`<button class="${t[0]==JSUB?"on":""}" aria-pressed="${t[0]===JSUB}" onclick="JSUB='${t[0]}';render()">${t[1]}</button>`).join("")}</div>`+(JSUB=="cmp"?jCmp():jMine(s,J))+"</section>"}
// ---- Justice tab, round 3: the state as a public-safety system rather than a row of cards.
// The bills that move the strained measure most, by the game's own two-year projection in OH, CA and AL (tests/justice-screen-1231.test.js repeats the check).
const JHELP={"Offenses":[0,2],"Cleared by police":[0],"Convicted":[3,8],"In prison":[5,8],"Arrested again":[2,5]};
const jRange=v=>{const V=v.filter(Number.isFinite),a=V.reduce((x,y)=>x+y,0)/Math.max(1,V.length);return{min:Math.min(...V,a*.9),max:Math.max(...V,a*1.1)}}; // a change of one in a thousand must not look like a cliff
// A sparkline is a trend, not a decoration: it is drawn only from the quarters the model actually recorded.
function jSpark(vals,col){const V=vals.filter(v=>v!=null);if(V.length<3)return"";
 const mx=Math.max(...V),mn=Math.min(...V),w=86,h=20,rng=mx-mn||1;
 const pts=V.map((v,i)=>`${(i/(V.length-1)*w).toFixed(1)},${(h-2-((v-mn)/rng)*(h-4)).toFixed(1)}`).join(" ");
 return `<svg class="kp-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linejoin="round"/></svg>`}
// Where this state stands among the fifty. Each row is one measure, one scale of its own, and the state's own rank;
// the ticks are the other states' real values, so the position is readable without a national average the model lacks.
const ord=n=>{const m=n%100;return n+(m>=11&&m<=13?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th")};
function jStandH(s,J){const ids=Object.keys(G.S).filter(id=>G.S[id]&&G.S[id].jx),mine=s.id;if(ids.length<10)return""; // the other states are measured when the first quarter closes
 const rows=[["Violent crime","per 100,000 residents",id=>G.S[id].jx.O.v,id=>Math.round(G.S[id].jx.O.v)],
  ["Prison population","per 100,000 residents",id=>jsum(G.S[id].jx.inm)/Math.max(1,G.S[id].pop*10),id=>Math.round(jsum(G.S[id].jx.inm)/Math.max(1,G.S[id].pop*10))],
  ["Re-offending","released and re-arrested within three years",id=>G.S[id].jx.rr*100,id=>Math.round(G.S[id].jx.rr*100)+"%"]];
 return `<div class="c just-stand"><h3>${ic("map",14)} Where ${esc(sn(mine))} stands</h3><p class="m">Every state runs its own police, courts and prisons. The ticks are the other forty-nine; yours is marked.</p>
 ${rows.map(([nm,unit,f,fmt])=>{const V=ids.map(f),mn=Math.min(...V),mx=Math.max(...V),rng=mx-mn||1,me=f(mine),rank=1+ids.filter(id=>f(id)<me).length,say=stRankSay(V,me),
  ticks=ids.map(id=>`<i style="left:${((f(id)-mn)/rng*100).toFixed(1)}%"${id===mine?' class="me"':""}></i>`).join("");
  return `<figure class="stand-row"><figcaption><b>${esc(nm)}</b><span>${esc(String(fmt(mine)))}</span><small>${say.replace(/^[a-z]/,c=>c.toUpperCase())} · ${esc(unit)}</small></figcaption><div class="stand-track" role="img" aria-label="${esc(nm+": "+fmt(mine)+", "+rank+" of "+ids.length+" states, lowest first")}">${ticks}</div></figure>`}).join("")}</div>`}
function jMine(s,J){const H=(J.h||[]).slice(-60),qs=H.map((x,i)=>qlab(G.n.q-H.length+1+i)),inm=jsum(J.inm),
 cf=J.cf!=null?J.cf:J.cr,
 kp=(label,value,note,bad,vals,col)=>`<div class="kp${bad?" bad":""}"><small>${esc(label)}</small><b>${esc(value)}</b><span>${esc(note)}</span>${jSpark(vals,col)}</div>`,
 kpRow=[kp("Violent crime",String(Math.round(J.O.v)),"per 100,000 residents",J.O.v>J.V0*1.1,H.map(x=>x[0]),"#e0796f"),
  kp("Property crime",Math.round(J.O.p).toLocaleString("en-US"),"per 100,000",J.O.p>J.P0*1.1,H.map(x=>x[1]),"#e6b45c"),
  kp("Prisons",Math.round(J.oc*100)+"% full",`${Math.round(inm).toLocaleString("en-US")} of ${Math.round(J.cap).toLocaleString("en-US")} beds`,J.oc>1.15,H.map(x=>x[4]*100),J.oc>1.15?"#e0796f":J.oc>.9?"#e6b45c":"#7fc79b"),
  kp("Re-offending",Math.round(J.rr*100)+"%","released and re-arrested within 3 years",J.rr>.6,H.map(x=>x[5]*100),"#e0796f"),
  kp("Police",f1(J.po),"officers per 1,000 residents",false,H.map(x=>x[6]),"#8fb7d6"),
  kp("Convictions",Math.round(cf*100)+"%","of cases filed end in conviction · courts "+(J.bl>.25?"backlogged":"keeping up"),J.bl>.25,H.map(x=>x[9]!=null?x[9]*100:null),"#c9a24e")].join(""),
 act=jActive(s),T=jTpl(s),weak=typeof cpJustWeak==="function"&&J.clr?cpJustWeak(J):"",top=JHELP[weak]||[],aim={"Offenses":"violent crime","Cleared by police":"unsolved crimes","Convicted":"the courts","In prison":"full prisons","Arrested again":"repeat arrests"}[weak],
 bill=i=>{const d=tplDone(T[i][1]);return`<div class="n jbill"><b>${esc(T[i][0])}</b><small class="m">${d&&d.law?"Already law here; another would add to it. ":""}${esc(T[i][3])}</small>${d&&d.run?`<button onclick="${tplOpen(d.run)}">Open your bill</button>`:`<button onclick="jDraft(${i})">${jCanFile()?"Use this bill":"Read it on the desk"}</button>`}</div>`},
 laws=`<div class="c"><h3>${ic("laws",14)} Justice laws in force</h3>${act.length?act.map(a=>`<div class="n"><b>${esc(a[0])}</b><br><small class="m">${esc(upFirst(PROV[a[1].p.t].desc(a[1].p,s)))}${a[1].st=="pending"?" · starts later":a[1].st=="enj"?" · blocked by a court":""}</small></div>`).join(""):`<p class="m">Nothing yet. Your state’s justice system runs on its starting budgets, sentencing rules and courts.</p>`}
 <p class="m" style="margin-top:8px">Police, prosecutors, courts and prisons are state and local; federal drug and immigration law is not yours to change.</p></div>`;
 return`<div class="kpis justice-kpis">${kpRow}</div>
 <div class="just-brief"><small class="command-kicker">This quarter · ${esc(qlab(G.n.q))}</small><p>${esc(jxBrief(s))}</p><p class="m">${esc(jxWhy(s,1))}</p></div>
 <div class="cols"><div>
 ${H.length<2?"":`<div class="c"><h3>${ic("chart",14)} ${j109On()?"Annualized crime rate by quarter":"Crime, quarter by quarter"}</h3>${reportSeriesH([{label:"Violent crime",unit:"per 100,000 residents",color:EC[0],values:H.map(x=>x[0]),...jRange(H.map(x=>x[0]))},{label:"Property crime",unit:"per 100,000 residents",color:EC[2],values:H.map(x=>x[1]),...jRange(H.map(x=>x[1]))}],qs)}<p class="m">${j109On()?"Modeled offenses, not arrests. Police capacity affects clearances and can also deter offending.":"Reported offenses, not arrests: policing changes how many are cleared, not how many happen."}</p></div>`}
 <div class="c"><h3>${ic("office",14)} Prisons</h3>${H.length<2?"":lineChart([{n:"Prison population",c:EC[1],d:H.map(x=>x[3])},{n:"Beds (as built at the time)",c:EC[0],d:H.map(x=>x[8]!=null?x[8]:null)}],{labels:qs,title:"Prison population and beds"})}<p class="m">Prison numbers follow arrests, convictions and sentence length, not the crime rate alone, and they respond slowly: a sentence imposed today is still being served years from now.</p></div>
 ${laws}</div><div>
 ${j109On()?`<div class="c"><h3>Court and public safety activity</h3>${j109Activity(s,J)}</div>`:""}
 ${jStandH(s,J)}
 <div class="c"><h3>${ic("people",14)} Who runs it</h3>${jInst(s,J)}</div>
 </div></div>
 <div class="c just-draft"><h3>What a law could change</h3><p class="m">${jCanFile()?"Pick a ready-made bill. It opens on your drafting desk, sized for your state, and you see its cost and its votes before you file.":usView()?"Police, courts and prisons belong to the states, so these bills can only be filed in a statehouse. You can still read what each one would do.":"You hold no office that can file a bill now. You can still read what each one would do."}</p>
  ${top.length?`<div class="jb-lead"><h4>${top.length>1?"These two do the most about "+aim:"This one does the most about "+aim}</h4>${top.map(bill).join("")}</div>`:""}<div class="jb-rest"><h4>${top.length?"Other ready-made bills":"Ready-made bills"}</h4>${T.map((_,i)=>i).filter(i=>!top.includes(i)).map(bill).join("")}</div></div>`}
// CH109: view-only justice comparison; never modifies G or RNG.
let J109SEL="",J109SORT="v";
const j109On=()=>document.documentElement.dataset.ch109==="1";
const j109Metrics=[
 ["v","Violent crime","annualized / 100,000",0],["dv","Change since start","%",1],
 ["im","Prison population","people / 100,000",0],["oc","Bed occupancy","%",1],
 ["rr","Re-arrest risk","% within 3 years",1],["po","Police","officers / 1,000",2]];
function j109Row(s){const J=s.jx;return{id:s.id,v:J.O.v,dv:J.V0?(J.O.v/J.V0-1)*100:null,im:jsum(J.inm)/(s.pop*10),oc:J.cap>0?jsum(J.inm)/J.cap*100:null,rr:J.rr*100,po:J.po}}
function j109Fmt(v,d){return Number.isFinite(v)?v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}).replace(/^-/,"−"):"—"}
function j109Change(k,v,focus){if(k==="state")J109SEL=v;else J109SORT=v;const m=document.querySelector("main.view"),y=m?.scrollTop||0,ly=document.querySelector(".j109-list")?.scrollTop||0;render();const n=document.querySelector("main.view");if(n)n.scrollTop=y;const list=document.querySelector(".j109-list");if(list)list.scrollTop=ly;document.getElementById(focus)?.focus({preventScroll:true})}
function j109MapPick(id){j109Change("state",id,"j109-state")}
// The national view opens on one finding for the measure on show.
function j109Lead(all,k){
 const L=all.filter(r=>Number.isFinite(r[k[0]])).sort((a,b)=>a[k[0]]-b[k[0]]);if(L.length<2)return"";
 const a=L[0],z=L.at(-1),lo=a[k[0]],hi=z[k[0]],A=sn(a.id),Z=sn(z.id),x=lo>0?hi/lo:0,t=x>=10?Math.round(x):f1(x);
 if(j109Fmt(lo,k[3])===j109Fmt(hi,k[3]))return "Every state is at the same level.";
 return{v:x>=1.5?`Violent crime is ${t} times as high in ${Z} as in ${A}.`:`${Z} has the most violent crime, ${A} the least.`,
  dv:`Violent crime has grown the most in ${Z}.`,im:x>=1.5?`${Z} locks up ${t} times as many of its people as ${A}.`:`${Z} locks up the largest share of its people.`,
  oc:hi>100?`${Z}’s prisons are the most crowded.`:`${Z}’s prisons are the closest to full.`,rr:`People leaving prison in ${Z} are the most likely to be arrested again.`,po:`${Z} has the most police for its size, ${A} the fewest.`}[k[0]]||""}
function j109Cmp(){
 const all=Object.values(G.S).filter(s=>s.jx&&s.pop>0).map(j109Row),home=all.find(r=>r.id===G.home);
 if(!home)return '<p class="m">No state comparison data yet.</p>';
 const selected=all.find(r=>r.id===J109SEL)||all.filter(r=>r.id!==home.id).sort((a,b)=>a.v-b.v)[0]||home;
 const k=j109Metrics.find(m=>m[0]===J109SORT)||j109Metrics[0],rank=all.slice().sort((a,b)=>(b[k[0]]??-Infinity)-(a[k[0]]??-Infinity)||sn(a.id).localeCompare(sn(b.id)));
 const opts=all.slice().sort((a,b)=>sn(a.id).localeCompare(sn(b.id))).map(r=>`<option value="${r.id}" ${r.id===selected.id?"selected":""}>${esc(sn(r.id))}</option>`).join("");
 const both=j109Metrics.map(([key,n,u,d])=>{const at=v=>Number.isFinite(v)?+v.toFixed(d):null,a=at(selected[key]),b=at(home[key]);return{key,n,u,d,a,b,diff:a!=null&&b!=null?a-b:null}}),same=[];/* every measure has its row: an equal figure is an answer too */
 const drows=both.map(({key,n,u,d,a,b,diff})=>`<tr data-j109-key="${key}"><th scope="row">${n}<small>${u}</small></th><td>${j109Fmt(a,d)}</td><td>${j109Fmt(b,d)}</td><td>${diff>0?"+":""}${j109Fmt(diff,d)}</td></tr>`).join("");
 const list=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1],sameH=same.length&&selected!==home?`<p class="m">The same in both: ${esc(list(same.map(x=>x.n.toLowerCase()+" ("+j109Fmt(x.a,x.d)+(x.key==="oc"||x.key==="rr"||x.key==="dv"?"%":"")+")")))}.</p>`:"";
 const heat=rankHeat(all.map(r=>r[k[0]]).filter(Number.isFinite),k[0]==="po"),byId=Object.fromEntries(all.map(r=>[r.id,r]));
 const map=usMap({fill:id=>Number.isFinite(byId[id]?.[k[0]])?heat.of(byId[id][k[0]]):"#223140",sel:selected.id,home:home.id,click:"j109MapPick",tip:id=>sn(id)+(byId[id]?": "+j109Fmt(byId[id][k[0]],k[3])+" "+k[2]:"")});
 return `${jFedH(j109Lead(all,k))}<div class="j109-wrap"><section class="c j109-pair" aria-label="State comparison"><div class="j109-mapside"><div class="j109-heading"><h3>${esc(k[1])}</h3><label for="j109-sort">Show and rank by <select id="j109-sort" onchange="j109Change('sort',this.value,this.id)">${j109Metrics.map(([key,n])=>`<option value="${key}" ${key===k[0]?"selected":""}>${n}</option>`).join("")}</select></label></div>${map}<p class="m">Colored by rank: ${k[0]==="po"?"teal has the most officers, red the fewest":"teal is the lowest, red the highest"}. Pick a state to compare it.</p></div><div class="j109-tabside"><div class="j109-heading"><h3>${esc(sn(selected.id))} vs. ${esc(sn(home.id))}</h3><label for="j109-state">Compare state <select id="j109-state" onchange="j109Change('state',this.value,this.id)">${opts}</select></label></div>${J109SEL?"":`<p class="c107-why">${esc(sn(selected.id))} has ${all.some(r=>r.v<selected.v)?"some of ":""}the least violent crime in the country.</p>`}<table class="j109-table"><thead><tr><th scope="col">Measure</th><th scope="col">${esc(sn(selected.id))}</th><th scope="col">${esc(sn(home.id))} (home)</th><th scope="col">Difference</th></tr></thead><tbody>${drows}</tbody></table><p class="m">Crime is this quarter’s pace over a full year. Re-arrest is the game’s estimate.</p>${sameH}</div></section>
 <section class="c j109-ranks" aria-label="State rankings"><div class="j109-heading"><h3>All ${all.length} states</h3></div><p class="m">${esc(k[1])}, highest first · ${k[2]}. A high rank is not a good mark.</p><ol class="j109-list">${rank.map((r,i)=>{const v=r[k[0]],scale=Math.max(1,...rank.map(x=>Math.abs(x[k[0] ]||0)));return `<li data-j109-id="${r.id}"><span>${i+1}</span><button class="s" id="j109-${r.id}" aria-pressed="${r.id===selected.id}" onclick="j109Change('state','${r.id}',this.id)">${esc(sn(r.id))}${r.id===home.id?' <small>Home</small>':""}</button><span class="j109-track" aria-hidden="true"><i class="${v<0?'negative':''}" style="width:${100*Math.abs(v||0)/scale}%"></i></span><b>${j109Fmt(v,k[3])}</b></li>`}).join("")}</ol></section></div>`;
}
function j109Activity(s,J){
 const stages=[["Offenses",jsum(J.O)*s.pop*10],["Arrests",jsum(J.A)],...(J.h?.length?[["Cases processed",J.prA],["Convictions",J.cvA],["Prison admissions",J.adm],["Prison releases",J.rel]].filter(x=>Number.isFinite(x[1])):[])];
 const max=Math.max(1,...stages.map(x=>Number.isFinite(x[1])?x[1]:0));
 return `<div class="j109-activity"><p class="m">Counts for a full year at this quarter’s pace. Each is its own count, not one group of people followed through. Offenses are violent, property and drug crimes together.</p><dl>${stages.map(([n,v])=>`<div><dt>${n}</dt><dd>${Number.isFinite(v)?j109Fmt(v,0):"—"}<span aria-hidden="true" class="j109-track"><i style="width:${Number.isFinite(v)?100*v/max:0}%"></i></span></dd></div>`).join("")}</dl><p class="m">${J.h?.length?"Courts may process cases filed in earlier quarters. Convictions and prison admissions count all kinds of crime together.":"The courts and prisons report their first counts when the quarter closes."}</p></div>`;
}

function jCmp(){if(j109On())return j109Cmp();const me=G.home,rows=Object.keys(G.S).filter(id=>G.S[id].jx).map(id=>{const s=G.S[id],J=s.jx;return{id,v:J.O.v,im:jsum(J.inm)/(s.pop*10),oc:J.oc,rr:J.rr,po:J.po,dv:J.V0?(J.O.v-J.V0)/J.V0:0}}).sort((a,b)=>b.v-a.v);
 const row=r=>`<tr class="${r.id==me?"me":""}"><td>${esc(sn(r.id))}</td><td>${Math.round(r.v)}</td><td>${sg(r.dv*100,0)}%</td><td>${Math.round(r.im)}</td><td>${Math.round(r.oc*100)}%</td><td>${Math.round(r.rr*100)}%</td><td>${f1(r.po)}</td></tr>`;
 return`<div class="c"><h3>${ic("map",14)} Fifty justice systems</h3><p class="m" style="margin:0 0 8px">Other states run their own police, courts and prisons and pass their own sentencing laws (see each state’s lawbook under History). The same laws do different things in different places: crowded, backlogged systems respond differently from lean ones. Ranked by violent crime.</p>
 <div style="max-height:520px;overflow:auto"><table class="tb"><thead><tr><th>State</th><th>Violent crime /100k</th><th>Since start</th><th>Imprisoned /100k</th><th>Prisons full</th><th>Re-offend</th><th>Police /1,000</th></tr></thead><tbody>${rows.map(row).join("")}</tbody></table></div></div>`}

// the institutions behind the numbers: the attorney general's department, the courts, corrections and policing, each with its condition
function jInst(s,J){const a=G.ex&&G.ex.ag&&agOf("S","jus"),h=a&&headOf(a),row=(n,r,t)=>`<div class="n"><b>${esc(n)}</b> <small class="m">${esc(r)}</small><br><small class="m">${esc(t)}</small></div>`;
 return row(h?h.nm:"Vacant","Attorney General"+(a?` · department performance ${Math.round(a.perf)}`:""),h?"Runs the state justice department, prosecutes the largest cases and defends the state’s laws in court.":a?"Nobody holds this post. "+(G.off===1?"You can name someone on the Executive page.":"The governor names someone for it."):"This post is filled when the first quarter closes.")
  +row("State courts",`${Math.round((J.cf!=null?J.cf:J.cr)*100)}% of cases filed end in conviction · ${J.bl>.25?"backlogged":"keeping up"}`,J.bl>.25?"Cases pile up: delays free some offenders and push others to plead.":"Judges and prosecutors are keeping pace with arrests.")
  +row("Department of Corrections",`${Math.round(J.oc*100)}% full · ${Math.round(jsum(J.inm)).toLocaleString("en-US")} inmates`,J.oc>1.15?"Crowding strains staff and programs and raises re-offending.":J.oc>=.995?"No beds to spare.":J.oc>.92?"Nearly every bed is taken.":"There are beds to spare for now.")
  +row("Police departments",`${f1(J.po)} officers per 1,000 residents`,"Local forces whose size sets the odds of an arrest.")}
