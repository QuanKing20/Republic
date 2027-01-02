"use strict";
// Milestone 14 phase 2: the Energy tab, and the four institutional stories (rate case, grid emergency, plant dispute, employer demanding power).
let ENSUB="st",ENMET="price",ENSEL=null,ENSUA=null;
// Someone who works in Washington opens on the whole country; everyone else on their own state's grid. Applied once per career, so a later choice is remembered.
const usView=()=>[2,4,5].includes(G.off);
// The state the comparison opens on until the player picks one: the cheapest power in the country (or the second, when that is home). Comparing home with itself says nothing.
const enBest=()=>Object.keys(G.S).filter(id=>id!==G.home&&Number.isFinite(G.S[id].en?.p)).sort((a,b)=>G.S[a].en.p-G.S[b].en.p||(a<b?-1:1))[0]||G.home;
const enGWh=g=>Object.values(g||{}).reduce((a,b)=>a+b,0),
 enPct=(g,ks)=>Math.round(100*ks.reduce((a,k)=>a+(g[k]||0),0)/Math.max(1e-9,enGWh(g))),
 enPctT=(g,k)=>(g[k]||0)>0&&enPct(g,[k])===0?"under 1%":enPct(g,[k])+"%",
 enOwn={util:"the utility",merchant:"private developers",pub:"the state"},
 enJobs=E=>Math.round(ENS.reduce((a,k)=>a+E.c[k]*ENP[k].jb,0)),
 enPrivP=p=>`<span style="display:inline-block;width:10px;height:10px;background:${p};border-radius:2px;margin-right:5px"></span>`;
// generation over time as stacked bars (TWh a year by source), with capacity-factor-free honesty: it is what was actually dispatched
function enStack(E,w=560,h=280){const H=(E.h||[]).slice(-40),L=40,B=22,T=10,R=8;if(H.length<2)return`<p class="m">The chart fills in as quarters pass.</p>`;
 const tot=H.map(x=>x.slice(0,6).reduce((a,b)=>a+b,0)),mx=Math.max(1,...tot)*1.08,bw=(w-L-R)/H.length,Y=v=>h-B-(h-B-T)*v/mx;
 const bars=H.map((x,i)=>{let y0=h-B,sum=0;return ENS.map((k,j)=>{const v=x[j];if(v===0)return "";sum+=v;const y1=Y(sum),hh=y0-y1;const r=`<rect x="${(L+i*bw).toFixed(1)}" y="${y1.toFixed(1)}" width="${Math.max(1,bw-.6).toFixed(1)}" height="${Math.max(0,hh).toFixed(1)}" fill="${ENC[k]}"><title>${ENN[k]}: ${f1(v)} TWh</title></rect>`;y0=y1;return r}).join("")}).join("");
 const q0=G.n.q-H.length+1,ticks=[0,.5,1].map(f=>{const v=mx/1.08*f;return`<text x="${L-4}" y="${Y(v)+3}" text-anchor="end" class="ax">${Math.round(v)}</text><line x1="${L}" x2="${w-R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/>`}).join(""),
  xl=[...new Set([0,Math.floor(H.length/2),H.length-1])].map(i=>`<text x="${(L+(i+.5)*bw).toFixed(0)}" y="${h-6}" text-anchor="middle" class="ax">${esc(qlab(q0+i))}</text>`).join("");
 return`<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Electricity generation by source">${ticks}${bars}${xl}<text x="${L}" y="13" class="ax">TWh a year</text></svg><div class="lg">${ENS.map(k=>`<span>${enPrivP(ENC[k])}${ENN[k]}</span>`).join("")}</div>`}
const upFirst=t=>String(t).replace(/^./,c=>c.toUpperCase());
function enBrief(s,rest){const E=s.en,g=E.g||{},n=enGWh(g),cl_=enPct(g,["coal"]),gs_=enPct(g,["gas"]),nu=enPct(g,["nuc"]),rn=enPct(g,["win","sol"]),hy=enPct(g,["hyd"]),pj=E.pj.filter(j=>j.st!="dead"),bits=[];
 const mixT=[["Coal",cl_],["gas",gs_],["nuclear",nu],["wind and solar",rn],["hydro",hy]].filter(x=>x[1]>0).map(x=>`${x[0]} ${x[1]}%`).join(", ").replace(/^./,c=>c.toUpperCase());
 if(!rest)bits.push(`${sn(s.id)} generates ${Math.round(n)} TWh a year. ${mixT}. Households pay ${f1(E.p)}¢ per kWh ($${Math.round(E.bill).toLocaleString("en-US")} a year).`);
 bits.push(E.rm<.04?"There is almost no spare capacity: heat waves now mean blackouts.":E.rm<.12?"Spare capacity is thin: a hot summer or a plant outage could cause shortages.":rest?"":"There is enough spare capacity for a normal summer.");
 if(pj.length)bits.push(`\n${pj.length} project${pj.length>1?"s are":" is"} in the pipeline (${pj.map(j=>`${ENN[j.src].toLowerCase()} ${f1(j.gw)} GW`).join(", ")}). New plants take years, so nothing in the pipeline changes today’s bills.`);else bits.push("\nNothing is being built. Retirements will eat into spare capacity unless a plant is permitted soon.");
 if(E.rc)bits.push(`\n${E.ut} has asked the commission for a ${f1(E.rc.ask)}¢ increase; a decision is due ${G.n.q>(E.rc.q??G.n.q)?"next quarter":"within two quarters"}.`);return bits.join(" ").replace(/ \n/g,"\n").trim()}
function enWhy(s){const E=s.en,P=E.P||enBlank(),o=[];if(P.ct||E.lam)o.push(`carbon costs add ${f1((P.ct+E.lam)*(E.co2||0)/Math.max(1,E.D||1)/10)}¢`);if(P.std?.kind==="coal")o.push(E.c.coal===0?`the ${P.std.yr} coal phaseout is complete`:`the coal phaseout is due by the end of ${P.std.yr}, with ${f2(E.c.coal)} GW of coal capacity remaining`);if(P.rps)o.push(`utilities ${E.rsf>.05?`are behind the ${P.rps.clean?"clean":"renewable"} electricity target and buy credits for the rest`:`are on track for the ${P.rps.clean?"clean":"renewable"} electricity target`}${E.rcc>.05?`, which adds ${f1(E.rcc)}¢`:""}`);if(E.cur>.5)o.push(`${f1(E.cur)} TWh of wind and solar had to be wasted because the grid could not carry it`);if(E.imp>.3)o.push(`${f1(E.imp)} TWh was imported at peak prices`);
 return o.length?`What is moving it: ${o.join("; ")}.`:`Fuel is the main swing: gas is $${f1(enFuelSnapshot().g)} and coal $${f1(enFuelSnapshot().c)} per million BTU.`}
const EN_TPL_STATE_ONLY=new Set([3,7]),EN_TPL_DATED=new Set([0,5]);
function enDraftCh(){const opts=introOpts();return opts.includes(ICH)?ICH:opts[0]||"SH"}
function enTemplateTarget(s,fed){
 const ks=["win","sol","hyd","nuc"],grids=Object.values(G.S);
 if(fed){if(!grids.every(x=>x.en?.g))return 50;const all=grids.map(x=>x.en.g),total=all.reduce((a,g)=>a+enGWh(g),0),clean=all.reduce((a,g)=>a+ks.reduce((z,k)=>z+(g[k]||0),0),0);return total>0?Math.min(100,Math.round(clean/total*100)+25):50}
 return Math.min(100,enPct(s.en.g,ks)+25)
}
const enTpl=s=>{s=enPreviewGrid(s);const E=s.en,pop=s.pop,gm=Math.max(.5,Math.min(2,Math.round(pop*.1*10)/10)),year=enYr(),standard=Math.min(2060,year+15),coal=Math.min(2060,year+9),fed=FEDQ(enDraftCh()),target=enTemplateTarget(s,fed);return[
 ["Clean-electricity standard","Clean Energy Standard Act",`Require ${target} percent clean electricity by ${standard}.`,"Utilities must build or buy clean power. Credits make developers build wind and solar within a couple of years, but they do not provide firm power on a calm winter evening: watch the reserve margin."],
 ["Carbon price on power","Carbon Pricing Act","Impose a carbon tax of $30 per ton on power plants.","Coal gets expensive first, gas next. Bills rise, revenue comes in, and the state loses coal jobs; whether the lights stay on depends on what replaces the coal."],
 ["Production credits for wind and solar","Renewable Production Credit Act","Provide a production credit of $15 per megawatt-hour for wind and solar power.","Cheaper than a mandate and quicker to act on, but it costs the budget every year the plants run."],
 [`A ${f1(gm)} GW nuclear plant`,"Nuclear Authorization Act",`Authorize a ${f1(gm)} gigawatt nuclear plant.`,"The utility builds it and recovers the cost through rates (write “state-owned” for a public plant, paid by the state). Zero-carbon firm power, but permits take years, construction takes most of a decade, costs overrun, and ratepayers pay its capital cost. It cannot help for a long time."],
 ["Faster permits","Energy Permitting Reform Act",fed?"Streamline permitting for nuclear projects by 35 percent.":"Streamline permitting for solar, wind, gas and nuclear projects by 35 percent.",fed?"Congress can speed federal nuclear licensing; state permits and construction still take time.":"Projects move faster, and there are fewer reviews, so more local opposition and lawsuits."],
 ["Retire coal","Coal Phase-out Act",`Phase out coal power plants by ${coal}.`,"Closing plants on a schedule works only if replacements are permitted and built first; otherwise spare capacity vanishes."],
 ["Grid investment","Grid Modernization Act","Invest $20 per person a year in the electric grid.","Fewer outages and less wasted wind and solar, but it is slow and the spending is yours."],
 ["Cap rate increases","Ratepayer Protection Act","Limit increases in electricity rates to 3 percent a year.","Popular, but a utility that cannot recover its costs builds less and maintains less; reliability slips years later."]]};
function enTemplateBlock(i,ch=enDraftCh()){
 if(EN_TPL_STATE_ONLY.has(i)&&FEDQ(ch))return "State authority only";
 if(EN_TPL_DATED.has(i)&&enYr()>=2060)return "No future target year in the supported range";
 return ""
}
function eDraft(i){
 const ch=enDraftCh(),t=enTpl(G.S[G.home])[i];if(!t||enTemplateBlock(i,ch))return;
 if(!dfMayReplace(t[2],t[1]))return;
 TTL=t[1];TTLX=0;TXT=t[2];DFID=0;DR=null;DRC=0;ICH=ch;tab="Draft";PRO=null;render()
}
function enPeopleH(s){const E=s.en,A=E.act||{},row=(r,id,t)=>{const m=id!=null&&who(id);if(!m)return"";return`<div class="n"><b>${esc(m.nm)}</b> <small class="m">${esc(t)}</small><br><small class="m">${esc(r)}</small></div>`};
 const biz=(G.sx?.biz||[]).filter(b=>b.st==s.id&&[1,0].includes(b.ind)).slice(0,2);
 return row(`${E.ut}: owns the wires and most plants, may earn a set profit on ${sxM(E.rb)} of equipment`,A.ceo,"President and CEO of "+E.ut)+row("Sets rates through hearings; a new party in the governor’s office usually brings a new chair",A.puc,"Chair, Public Utilities Commission")+row("Speaks for residential customers in every rate case",A.adv,"Consumer advocate")+row("Files comments and lawsuits against new plants and permits",A.env,"Clean Air Alliance")
  +(biz||[]).map(b=>`<div class="n"><b>${esc(b.nm)}</b> <small class="m">${esc(b.ceo)}, ${b.emp.toLocaleString("en-US")} employees</small><br><small class="m">An energy-intensive employer; its margins move with electricity prices and reliability.</small></div>`).join("")}
const yrN=n=>`${n} year${n==1?"":"s"}`;
function vEnergy(s0){if(ENSUA!==G){ENSUA=G;ENSEL=null;ENSUB=usView()&&G.S[G.home].en?"map":"st"}let s=G.S[G.home],E=s.en,base="";const s0E=E;
 if(!E){s=enPreviewGrid(s);E=s.en;const ch=enDraftCh(),can=introOpts().length?enTpl(s).filter((_,i)=>!enTemplateBlock(i,ch)).length:0;
  base=ENSUB!=="st"?"":`<div class="c en-open"><div><p class="m">This is the grid you inherit. What you change shows from the end of this quarter.</p></div><button type="button" class="s en-all" onclick="ENSUB='law';render()">${can?`Choose from ${can} energy bill${can===1?"":"s"}`:"Read the energy bills"}</button></div>`}

 const T=[["st",usView()?sn(G.home)+"’s grid":"Your grid"],["map","The nation"],["law","Energy bills"]];
 return `<section class="economic-report institutional-report" aria-label="Energy report">${reportMastH("Grid operations",ENSUB==="map"?"Power across the nation":ENSUB==="law"?"Energy bills":"The power grid of "+sn(G.home))}`+base+`<div class="subnav">${T.map(t=>`<button class="${t[0]==ENSUB?"on":""}" aria-pressed="${t[0]===ENSUB}" onclick="ENSUB='${t[0]}';render()">${t[1]}</button>`).join("")}</div>`+(ENSUB=="map"?(!s0E?`<div class="c"><p class="m">The national comparison fills in after the first quarter, when every state’s grid has been measured. Until then only your own state’s inherited grid is shown (see Your grid).</p></div>`:enMapH()):ENSUB=="law"?enLawH(s):enMine(s,E))+"</section>"}
// What the average state shows in this game today, so a figure can be judged. Read only: a state whose grid is not running yet is worked out on a copy.
let ENUS=null;
// The air today, on the scale of energy.js (enDisp), from the same soot the early deaths are counted from; E.aq follows it slowly and could rise while the deaths fell.
const enAir=E=>Number.isFinite(E.PIpc)?25+110*(1-Math.exp(-E.PIpc/3)):E.aq;
function enUsual(){const k=G.n.q+"|"+G.S[G.home].en?.p;if(ENUS&&ENUS.g===G&&ENUS.k===k)return ENUS;
 const S=Object.values(G.S).map(enPreviewGrid),L={p:S.map(x=>x.en.p),cl:S.map(x=>enPct(x.en.g||{},["win","sol","hyd","nuc"])),co2:S.map(x=>x.en.co2/x.pop),aq:S.map(x=>enAir(x.en))},av=v=>v.reduce((a,x)=>a+x,0)/v.length;
 return ENUS={g:G,k,L,p:av(L.p),cl:av(L.cl),co2:av(L.co2),aq:av(L.aq)}}
// Green edge: better than the average state. Amber: worse. No color: about average. Red stays for an alarm.
// What the grid is worst at beside the average state, as {k,t}: the measure and its headline; null when it is behind on nothing (the margin of enTone).
function enWorst(E,pop){const U=enUsual(),n=esc(sn(G.home)),c=enPct(E.g||{},["win","sol","hyd","nuc"]),L=[["p",U.L.p,E.p,1,`Electricity costs more in ${n} than in the average state.`],["cl",U.L.cl,c,-1,`${n} gets less clean power than the average state.`],["co2",U.L.co2,E.co2/pop,1,`${n}’s power plants emit more carbon per person than the average state’s.`],["aq",U.L.aq,enAir(E),1,`${n}’s air is dirtier than the average state’s.`]];
 const g=L.map(([k,v,me,bad,t])=>[(me-v.reduce((a,b)=>a+b,0)/v.length)*bad/(Math.max(...v)-Math.min(...v)||1),{k,t}]).sort((a,b)=>b[0]-a[0])[0];return g[0]>=.06?g[1]:null}
// The ready-made bill (a row of enTpl) that answers the headline: too little spare power, dear power, dirty power. "" when none fits, this office cannot file it, or it is already filed or law.
const ENFIT={short:[4,"Write a faster permits bill"],p:[7,"Write a rate cap bill"],cl:[0,"Write a clean power bill"],co2:[1,"Write a carbon price bill"],aq:[5,"Write a coal phase-out bill"]};
// Congress can only speed reactor licenses, which answers no power cut: there the grid itself is the fit.
function enFitH(k){const f=k==="short"&&introOpts().length&&FEDQ(enDraftCh())?[6,"Write a grid investment bill"]:ENFIT[k];if(!f||!introOpts().length||enTemplateBlock(f[0],enDraftCh())||tplDone(enTpl(G.S[G.home])[f[0]][1]))return"";if(k==="aq"&&!(enPreviewGrid(G.S[G.home]).en.c.coal>.05))return"";return`<button type="button" class="s en-fit" onclick="eDraft(${f[0]})">${f[1]}</button>`}
const enTone=(v,me,good)=>{const a=v.reduce((x,y)=>x+y,0)/v.length,sp=Math.max(...v)-Math.min(...v);return Math.abs(me-a)<sp*.06?"":(me-a)*good>0?"kg":"kb"};
function enMine(s,E){const g=E.g||{},H=(E.h||[]).slice(-60),qs=H.map((x,i)=>qlab(G.n.q-H.length+1+i)),cap=ENS.map(k=>[k,E.c[k]]).filter(x=>x[1]>.005),pj=E.pj.filter(j=>j.st!="dead");
 const U=enUsual(),kp=[kpi("Electricity price",f1(E.p)+"¢","A kilowatt-hour; the average state pays "+f1(U.p)+"¢. Bill: $"+Math.round(E.bill).toLocaleString("en-US")+" a year",E.p>E.p0*1.12?"bad":enTone(U.L.p,E.p,-1)),
 
  kpi("Clean power",enPct(g,["win","sol","hyd","nuc"])+"%","of generation; the average state has "+Math.round(U.cl)+"%",enTone(U.L.cl,enPct(g,["win","sol","hyd","nuc"]),1)),
  kpi("Emissions",f1(E.co2/s.pop)+" t","of CO₂ per resident a year; the average state "+f1(U.co2)+" t",E.co2>(E.co20||0)*1.1?"bad":enTone(U.L.co2,E.co2/s.pop,-1)),
  Number.isFinite(E.rm)?kpi("Spare capacity",Math.round(E.rm*100)+"%",E.rm<.08?"Dangerously thin":E.rm<.15?"Thin; planners want 15 to 20%":"Planners want 15 to 20%",E.rm<.08?"bad":E.rm>=.15?"kg":"kb"):"",
  kpi("Outages",Math.round(E.H)+" min","per customer a year"+(E.H>E.H0*1.8?"; "+Math.round(E.H0)+" is usual here":""),E.H>E.H0*1.8?"bad":""),
  kpi("Air quality",Math.round(enAir(E)),"lower is cleaner; the average state has "+Math.round(U.aq)+". Costs about "+Math.round(E.deaths||0)+" lives a year",enAir(E)>(E.aq0||70)*1.1?"bad":enTone(U.L.aq,enAir(E),-1))].join("");
 const acts=(s.laws||[]).filter(L=>L.st!="repealed").flatMap(L=>L.items.filter(it=>["ecredit","ctax","erps","estd","epermit","egrid","eeff","eenv","erate","eplant"].includes(it.p.t)&&it.st!="ended"&&it.st!="void").map(it=>[L.title,it])),
  fed=(s.laws||[]).filter(L=>L.st!="repealed"&&L.fed).length;
 return`<div class="kpis">${kp}</div><div class="cols"><div>
 <div class="c"><h3>${ic("coin",14)} Briefing</h3>${enBrief(s,1).split("\n").map(t=>`<p>${esc(t.trim())}</p>`).join("")}<p class="m">${esc(enWhy(s))}</p></div>
 ${H.length<2?"":`<div class="c"><h3>${ic("chart",14)} How the power mix has changed</h3>${enStack(E)}</div>`}
 ${H.length<2?"":`<div class="c"><h3>${ic("chart",14)} Price, reserve and emissions</h3>${reportSeriesH([{label:"Retail price",unit:"¢/kWh",color:EC[0],values:H.map(x=>x[6])},{label:"Spare capacity",unit:"% of peak",color:EC[1],values:H.map(x=>x[7])},{label:"Carbon emissions",unit:"million tons",color:EC[2],values:H.map(x=>x[8])}],qs)}
  <p class="m">Prices move with fuel quickly and with building costs slowly: a rate case lets the utility pass its capital and operating costs to customers a few quarters after it spends them.</p></div>`}
 <div class="c"><h3>${ic("office",14)} Power plants</h3><table class="tb"><thead><tr><th>Source</th><th>Capacity</th><th>Share of output</th><th>Running</th></tr></thead><tbody>${cap.map(([k,v])=>`<tr><td>${enPrivP(ENC[k])}${ENN[k]}</td><td>${f1(v)} GW</td><td>${enPctT(g,k)}</td><td>${Math.round(100*(g[k]||0)/Math.max(.01,v*8.76))}% of capacity</td></tr>`).join("")}</tbody></table>
  <p class="m" style="margin-top:6px">${enJobs(E).toLocaleString("en-US")} people work in generation here. Wind and solar contribute only a fraction of their size when demand peaks; coal, gas and nuclear are mostly available on demand.</p></div>
 <div class="c"><h3>${ic("gavel",14)} Energy policy record</h3>${acts.length?acts.map(a=>`<div class="n"><b>${esc(a[0])}</b><br><small class="m">${esc(upFirst(PROV[a[1].p.t].desc(a[1].p,s)))}${a[1].fed?" · federal":""}${a[1].st=="pending"?" · starts later":a[1].st=="enj"?" · blocked by a court":""}</small></div>`).join(""):`<p class="m">None. ${fed?"Federal laws still apply.":"The grid runs on its starting rules."}</p>`}
  <p class="m" style="margin-top:8px">Retail rates, siting and utilities are state matters; the federal government can tax, subsidize, set emissions rules and license reactors, but cannot authorize a plant or set your rates.</p></div>
 </div><div>
 <div class="c"><h3>${ic("laws",14)} Projects in the pipeline</h3>${en107On()?en107Pipe(E):pj.length?pj.map(j=>`<div class="n"><b>${esc(j.nm)}</b> <small class="m">${f1(j.gw)} GW ${ENN[j.src].toLowerCase()} · ${enOwn[j.own]||""}</small><br><small class="m">${j.st=="permit"?`In permitting: about ${yrN(Math.max(1,Math.round(j.tp/4*10)/10))} left${j.lit>0?`; in court (environmental lawsuit)`:j.opp>.5?`; strong local opposition`:""}`:`Under construction: ${yrN(Math.round(Math.max(1,j.tb)/4*10)/10)} to go, $${Math.round(j.cost).toLocaleString("en-US")} million${j.ov>.1?` (${Math.round(j.ov*100)}% over budget)`:""}`}</small>${j.why?`<br><small class="m">${esc(j.why)}</small>`:""}</div>`).join(""):`<p class="m">Nothing is permitted or under construction.</p>`}
  <p class="m" style="margin-top:6px">Once permitted, wind and solar take one to two years; gas two to three; nuclear most of a decade. Cost, delay and opposition vary by plant.</p></div>
 <div class="c"><h3>${ic("people",14)} Who runs the grid</h3>${enPeopleH(s)||`<p class="m">The utility’s chief executive, the rate regulator, the consumer advocate and the environmental group are named when the first quarter closes. Until then, the grid runs on its starting rules.</p>`}</div>
 ${E.rl&&E.rl.length?`<div class="c"><h3>${ic("coin",14)} Rate cases</h3>${E.rl.map(r=>`<div class="n"><small class="m">${esc(qlab(r.q))}</small> asked +${f2(r.ask)}¢, granted +${f2(r.got)}¢</div>`).join("")}</div>`:""}
 </div></div>`}
const ENM={clean:["Clean power share",s=>enPct(s.en.g,["win","sol","hyd","nuc"]),"%","#4ea36a"],coal:["Coal share",s=>enPct(s.en.g,["coal"]),"%","#7d756a"],price:["Electricity price",s=>s.en.p,"¢/kWh","#d9a441"],rm:["Spare capacity",s=>Math.round(s.en.rm*100),"%","#5b9ad9"],co2:["CO₂ per person",s=>s.en.co2/s.pop,"t","#b55a5a"]};
/* CH107: energy comparison display only; no simulation or save mutations. */
const en107On=()=>document.documentElement.dataset.ch107==="1";
const en107Rows=[
 ["price","Retail price","¢/kWh",e=>e.p,1],
 ["rm","Spare capacity","%",e=>e.rm*100,1],
 ["clean","Clean generation","%",e=>enPct(e.g,["win","sol","hyd","nuc"]),0],
 ["coal","Coal generation","%",e=>enPct(e.g,["coal"]),0],
 ["co2","Emissions per person","tons/person/year",(e,s)=>e.co2/s.pop,1],
 ["outages","Outages","min/customer/year",e=>e.H,0]
];
const en107Num=(n,d)=>Number.isFinite(n)?n.toFixed(d).replace(/^-/,"−"):"—";
const en107Delta=(n,d)=>Number.isFinite(n)?(Math.abs(n)<.5*10**-d?en107Num(0,d):(n>0?"+":"")+en107Num(n,d)):"—";
const en107Dur=q=>q===1?"1 quarter":q+" quarters";
function en107Metric(k){if(!Object.hasOwn(ENM,k))return;ENMET=k;render();document.querySelector('[data-en107-metric="'+k+'"]')?.focus()}
function en107Pick(id,control="map"){
 if(!G.S[id]?.en)return;ENSEL=id;render();
 document.querySelector(control==="select"?"#en107-state":'.c107-map path[data-id="'+id+'"]')?.focus()
}
// Colors states by rank: teal at the better end, red at the worse. Shared by the Energy and Justice maps.
function rankHeat(vals,good){const L=vals.slice().sort((a,b)=>a-b),A=[63,143,138],B=[216,195,122],C=[200,88,77];
 const at=t=>{t=good?1-t:t;const z=t<.5?A.map((x,i)=>x+(B[i]-x)*t*2):B.map((x,i)=>x+(C[i]-x)*(t-.5)*2);return "#"+z.map(x=>Math.round(x).toString(16).padStart(2,"0")).join("")};
 return{at,of:v=>at(L.length<2||L[0]===L[L.length-1]?.5:Math.max(0,L.findIndex(x=>x>=v))/(L.length-1))}}
// The national view opens on one finding for the measure on show, the average state and home.
function enNatlH(ids,m,n){
 const L=ids.map(id=>[id,m[1](G.S[id])]).filter(x=>Number.isFinite(x[1])).sort((a,b)=>a[1]-b[1]);if(L.length<2)return"";
 const u=v=>n(v).replace(/t$/," tons"),a=L[0],z=L.at(-1),avg=L.reduce((t,x)=>t+x[1],0)/L.length,A=sn(a[0]),Z=sn(z[0]),h=L.find(x=>x[0]===G.home),x=z[1]/Math.max(1e-9,a[1]),most=L.filter(r=>r[1]>50).length,thin=L.filter(r=>r[1]<15).length;
 const t=a[1]===z[1]?"Every state is at the same level.":{price:x>=1.5?`Power costs ${x>=10?Math.round(x):f1(x)} times as much in ${Z} as in ${A}.`:`${Z} pays the most for power, ${A} the least.`,
  clean:`${Z} has the cleanest power, ${A} the least clean.`,coal:most?`${most===1?"One state still gets":most+" states still get"} most of ${most===1?"its":"their"} power from coal.`:"No state gets most of its power from coal.",
  rm:thin?`${thin===1?"One state has":thin+" states have"} less spare power than planners want.`:"Every state has the spare power planners want.",co2:`${Z}’s power plants put out the most carbon per person.`}[ENMET]||"";
 return `<section class="ch76-lead en-natl" aria-label="The nation in one line"><h3>${esc(t)}</h3><p>The average state is at ${u(avg)}${h?` and ${esc(sn(G.home))} at ${u(h[1])}`:""}.</p>${usView()?`<p class="jfed"><span>Congress can tax fuel, pay for clean power and set national rules. Only a state can approve a plant or set what its people pay.</span> <button type="button" class="jgo" onclick="ENSUB='law';render()">See the energy bills</button></p>`:""}</section>`}
function en107Map(){
 const ids=Object.keys(G.S).filter(id=>G.S[id].en).sort((a,b)=>sn(a).localeCompare(sn(b)));
 if(!ids.length)return '<p class="m">No measured grids yet.</p>';
 const sel=ids.includes(ENSEL)?ENSEL:enBest(),own=!ids.includes(ENSEL)&&sel!==G.home,s=G.S[sel],E=s.en,home=G.S[G.home],m=ENM[ENMET]||ENM.clean;
 const vals=ids.map(id=>m[1](G.S[id])).filter(Number.isFinite),lo=Math.min(...vals),hi=Math.max(...vals);
 const mix=t=>"#"+[0,1,2].map(i=>Math.round(parseInt("232c3a".slice(i*2,i*2+2),16)*(1-t)+parseInt(m[3].slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,"0")).join("");
 const fill=id=>{const v=G.S[id]?.en?m[1](G.S[id]):NaN;return Number.isFinite(v)?heat.of(v):"var(--un)"};
 // Colored by rank, not by distance: one very dear state (Hawaii) would otherwise turn the other forty-nine the same color. Green is the better end where there is one.
 const good=ENMET==="clean"||ENMET==="rm",heat=rankHeat(vals,good);
 const n=v=>en107Num(v,ENMET==="price"||ENMET==="co2"?1:0)+m[2];
 const tab=Object.keys(ENM).map(k=>`<button class="${k===ENMET?"on":""}" aria-pressed="${k===ENMET}" data-en107-metric="${k}" onclick="en107Metric('${k}')">${esc(ENM[k][0])}</button>`).join("");
 const options=ids.map(id=>`<option value="${id}" ${id===sel?"selected":""}>${esc(sn(id))}${id===G.home?" (home)":""}</option>`).join("");
 const rows=en107Rows.map(([key,label,unit,read,d])=>{const at=(e,z)=>+read(e,z).toFixed(d),a=at(E,s),b=home?.en?at(home.en,home):NaN;return `<tr data-en107-key="${key}"><th scope="row">${label}<small>${unit}</small></th><td>${en107Num(a,d)}</td><td>${en107Num(b,d)}</td><td>${en107Delta(a-b,d)}</td></tr>`}).join("");
 return `${enNatlH(ids,m,n)}<div class="c107-energy"><div class="subnav c107-metrics">${tab}</div><div class="c107-layout">
 <section class="c c107-map" aria-label="National grid map"><h3>${esc(m[0])} by state</h3><label class="c107-select" for="en107-state">Compare state<select id="en107-state" onchange="en107Pick(this.value,'select')">${options}</select></label>
 ${usMap({fill,sel,home:G.home,click:"en107Pick",tip:id=>G.S[id]?.en?`${sn(id)}: ${n(m[1](G.S[id]))}`:`${id}: no measured grid`})}
 <div class="c107-legend"><span>Low · ${n(lo)}</span><i style="background:linear-gradient(90deg,${heat.at(0)},${heat.at(.5)},${heat.at(1)})"></i><span>High · ${n(hi)}</span></div><p class="m">${lo===hi?"All measured states have the same value.":`Colored by rank among the states. Teal is ${good?"the most":"the least"}, red is ${good?"the least":"the most"}.`}</p></section>
 <section class="c c107-record" aria-label="Selected state grid"><div class="c107-head"><h3>${esc(sn(sel))}</h3><span>${sel===G.home?"Your home state":"compared with "+esc(sn(G.home))}</span></div>
 ${own?`<p class="c107-why">The cheapest power ${enBest()===Object.keys(G.S).filter(id=>G.S[id].en).sort((a,b)=>G.S[a].en.p-G.S[b].en.p)[0]?"in the country":"outside your state"}. Pick any state on the map to compare it.</p>`:""}<p class="c107-utility">${esc(E.ut)} · ${cnt(E.pj.filter(j=>j.st!=="dead").length,"project")} in the pipeline</p>
 <table class="c107-table"><thead><tr><th scope="col">Measure</th><th scope="col">${esc(sn(sel))}</th><th scope="col">${esc(sn(G.home))}</th><th scope="col">Difference</th></tr></thead><tbody>${rows}</tbody></table>
 <p class="m">A plus sign means ${esc(sn(sel))} has more than ${esc(sn(G.home))}. More is not always better.</p>
 </section></div>${(E.h||[]).length<2?"":`<section class="c c107-history"><h3>How ${esc(sn(sel))} makes its power</h3>${enStack(E,innerWidth<900?560:1120,innerWidth<900?280:230)}</section>`}</div>`;
}
function en107Pipe(E){
 const pj=(E.pj||[]).filter(j=>j.st==="permit"||j.st==="build");
 if(!pj.length)return '<p class="m">Nothing is permitted or under construction.</p>';
 const parts=j=>[j.st==="permit"?Math.max(0,j.tp):0,Math.max(0,j.st==="permit"?(j.tb0||j.tb||0):j.tb)];
 const max=Math.max(1,...pj.map(j=>parts(j).reduce((a,b)=>a+b,0)));
 return `<div class="c107-pipe"><div class="c107-pipe-scale"><span>Now</span><span>${en107Dur(max)} remaining</span></div>${pj.map(j=>{const [p,b]=parts(j),status=j.st==="permit"?"Permitting":"Construction";return `<article class="c107-project"><div class="c107-project-top"><b>${esc(j.nm)}</b><span>${f1(j.gw)} GW · ${usdMs(j.cost)}</span></div><div class="c107-pipebar" aria-hidden="true"><i class="permit" style="width:${p/max*100}%"></i><i class="build" style="width:${b/max*100}%;background:${ENC[j.src]}"></i></div><p>${status} · ${en107Dur(j.st==="permit"?p:b)} left${p?" + "+en107Dur(b)+" construction":""}${j.lit>0?" · Court delay: "+en107Dur(j.lit):""}${j.ov>.1?" · "+Math.round(j.ov*100)+"% over budget":""}</p></article>`}).join("")}<p class="m">Hatched: permits. Solid: construction. Remaining estimates exclude additional future delays.</p></div>`;
}

function enMapH(){if(en107On())return en107Map();const m=ENM[ENMET],ids=Object.keys(G.S).filter(id=>G.S[id].en),vals=ids.map(id=>m[1](G.S[id])),lo=Math.min(...vals),hi=Math.max(...vals),sel=ENSEL&&G.S[ENSEL]&&G.S[ENSEL].en?ENSEL:G.home;
 const mix=(a,b,t)=>{const A=a.match(/\w\w/g).map(x=>parseInt(x,16)),B=b.match(/\w\w/g).map(x=>parseInt(x,16));return"#"+A.map((x,i)=>Math.round(x+(B[i]-x)*t).toString(16).padStart(2,"0")).join("")},
  fill=id=>{const s=G.S[id];if(!s||!s.en)return"var(--un)";const t=(m[1](s)-lo)/Math.max(1e-9,hi-lo);return mix("232c3a",m[3].slice(1),.2+.8*t)},S=G.S[sel],E=S.en,g=E.g;
 return`<div class="subnav">${Object.keys(ENM).map(k=>`<button class="${k==ENMET?"on":""}" onclick="ENMET='${k}';render()">${ENM[k][0]}</button>`).join("")}</div><div class="cols"><div class="c"><h3>${ic("map",14)} ${ENM[ENMET][0]} by state</h3>
 ${usMap({fill,sel,home:G.home,click:"enPick",tip:id=>G.S[id]&&G.S[id].en?`${sn(id)}: ${f1(m[1](G.S[id]))}${m[2]}`:sn(id)})}<p class="m">Lightest ${f1(lo)}${m[2]}, brightest ${f1(hi)}${m[2]}. Click a state. The same laws behave differently here because each state starts with a different mix of coal, gas, nuclear, hydro, wind and sun, and regulators with different habits.</p></div>
 <div class="c"><h3>${ic("flag",14)} ${esc(sn(sel))}${sel==G.home?" (your state)":""}</h3><div class="kpis">${kpi("Price",f1(E.p)+"¢","per kWh")+kpi("Spare capacity",Math.round(E.rm*100)+"%","at peak",E.rm<.08?"bad":"")+kpi("Coal",enPct(g,["coal"])+"%","of power")+kpi("Clean",enPct(g,["win","sol","hyd","nuc"])+"%","of power")}</div>
 ${enStack(E)}<p class="m">${esc(E.ut)} serves ${sn(sel)}. ${cnt(E.pj.filter(j=>j.st!="dead").length,"project")} in the pipeline. </p>
 ${enLawsH(sel)}</div></div>`}
function enPick(id){ENSEL=id;render()}
function enLawH(s){const T=enTpl(s),ch=enDraftCh(),fed=FEDQ(ch),available=T.filter((_,i)=>!enTemplateBlock(i,ch)).length;
 return `<section class="c energy-policy-desk"><header><div><h3>${introOpts().length?"Pick a bill to start from":"Eight bills to read and test"}</h3><p class="m">${introOpts().length?"Each one opens on your drafting desk, where you see what it costs and who would vote for it before you file.":"You hold no office that can file a bill now. You can still open each one and see what it would do."}${available<T.length?` ${T.length-available} of them only a state can pass.`:""}</p></div></header>
 <div class="energy-policy-grid">${T.map((t,i)=>{const d=tplDone(t[1]),blocked=!(d&&d.run)&&enTemplateBlock(i,ch);return `<article class="energy-policy-card"><div class="energy-policy-card-head"><i class="ebc-i" aria-hidden="true">${ic(["target","coin","bolt","office","draft","fire","chart","gavel"][i],26)}</i><h4>${esc(t[0])}</h4></div><p class="energy-policy-text">${esc(t[2])}</p><p>${d&&d.law?"Already law here; another would add to it. ":""}${esc(t[3])}</p><button type="button" onclick="${d&&d.run?tplOpen(d.run):`eDraft(${i})`}" ${blocked?"disabled":""}>${blocked?(EN_TPL_STATE_ONLY.has(i)&&fed?"Only a state can pass this":"No later date is possible"):d&&d.run?"Open your bill":introOpts().length?"Use this bill":"Read it on the desk"}</button></article>`}).join("")}</div></section>`
}
// ================================================================== stories
SXC.rate=["#d9a441","coin","Utility rates"];SXC.grid=["#b55a5a","bell","Grid emergency"];SXC.plant=["#5b9a6a","office","Power plant"];SXC.ind=["#c9863e","fire","Employer"];
for(const o in OUTX)for(const k of["rate","grid","plant","ind"])OUTX[o].w[k]=OUTX[o].w[k]||(o=="dis"&&k=="rate"?1.2:1);
const enHome=()=>G.S[G.home].en;
STY.rate={title:s=>`${enHome().ut} asks for higher rates`,gap:6,
 scan(){const E=enHome();return E&&E.rc&&!E.rc.sid&&E.act&&E.act.ceo?[{key:"rate"+E.rc.q,sc:G.home,w:6,cool:8,go:()=>STY.rate.mk()}]:[]},
 mk(){const st=G.home,E=enHome(),A=E.act,rc=E.rc;rc.sid=1;const bill=Math.round(110*E.hf*rc.ask);
  const t=sxMake("rate",st,{u:{k:"p",id:A.ceo},c:{k:"p",id:A.puc},a:{k:"p",id:A.adv}},{ask:rc.ask,bill,q:rc.q},`${E.ut} says new plants, wires and maintenance have raised its costs; it wants ${f1(rc.ask)}¢ more per kWh, about $${bill} more on a typical household bill. The commission has until ${qlab(G.n.q+2)} to decide.`,{her:"Consumer groups say customers are paying for the utility’s mistakes.",dis:"Utility analysts say the company has to recover what it spends."});
  sxLog(t,`${E.ut} files a rate case asking for ${f1(rc.ask)}¢ per kWh.`);sxCover(t,`${E.ut} wants a rate increase`,`${who(A.ceo).nm}, the utility’s chief executive, told the commission that bills must rise about $${bill} a year. ${who(A.adv).nm} of the Ratepayers’ Council called it “a bill for every mistake the company ever made.”`,`${E.ut} asks customers for $${bill} more a year`,`${E.ut} seeks a rate increase to cover investment`);return t},
 urgent:s=>s.stg==0,
 step(s){const E=enHome(),age=G.n.q-s.t0;if(!E.rc||E.rc.q!=s.d.q){const r=E.rl&&E.rl[0];sxEnd(s,r?`The commission granted ${f2(r.got)}¢ of the ${f2(r.ask)}¢ requested.`:"The case is over.");if(s.act.length&&r){const got=r.got/Math.max(.01,r.ask);if(got<.45)remember(who(s.cast.u.id),"snub",-1,"lost the rate case after you stepped in",0);if(got>.85)remember(who(s.cast.a.id),"snub",-1,"the utility got nearly everything",0)}}},
 ask(s){const E=enHome();if(!E.rc||E.rc.q!=s.d.q||s.sc!=G.home||G.off<0)return null;const opts=[];
  opts.push({id:"back",l:"Tell the commission the utility needs this to keep the lights on (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")});
  opts.push({id:"cons",l:"Testify with the consumer advocate (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")});
  opts.push({id:"chair",l:"Call the commission chair about the schedule",lock:sxLock(PLGOV(),"the chair is the governor’s appointee")});
  opts.push({id:"bill",l:"Draft a bill limiting rate increases",lock:sxLock(PLLEG()||PLGOV(),"you hold no lawmaking office")});opts.push({id:"ign",l:"Stay out of it"});
  return{t:"A rate case before the commission",body:s.why,why:"The commission usually grants most of what a utility proves it spent. Lobbying changes how much, but a utility that gets less builds and maintains less, and customers who pay more have less to spend. Stepping in is remembered by both sides.",dl:1,opts}},
 act(s,oid){const E=enHome(),rc=E.rc,u=who(s.cast.u.id),a=who(s.cast.a.id),c=who(s.cast.c.id);if(!rc)return"The case had already closed.";rc.a=rc.a==null?E.pa:rc.a;
  if(oid=="back"){if(!sxSlot())return false;rc.a=cl(rc.a+.15,.1,1);remember(u,"help",2,"backed the rate case",0);remember(a,"snub",-2,"sided with the utility",0);return`${u.nm} thanked you; ${a.nm} did not. The commission is likely to grant a bit more.`}
  if(oid=="cons"){if(!sxSlot())return false;rc.a=cl(rc.a-.22,.1,1);remember(a,"help",3,"stood with consumers at the hearing",0);remember(u,"snub",-2,"testified against the rate case",0);return`You testified beside ${a.nm}. The commission is likely to grant less.`}
  if(oid=="chair"){rc.a=cl(rc.a-.12,.1,1);remember(c,"snub",-1,"phoned about a pending case",0);return`${c.nm} listened, and noted that it is the commission’s decision, not yours.`}
  if(oid=="bill")return sxDraft("Limit increases in electricity rates to 3 percent a year");return""},auto:()=>"You stayed out of it; the commission decided."};
STY.grid={title:s=>"The grid is stretched thin",gap:8,
 scan(){const E=enHome();if(!E)return[];const bad=(.08-E.rm)*8+(E.ue>0?1.5:0)+Math.max(0,E.H/E.H0-2)*.4;return bad>.3?[{key:"grid"+G.home,sc:G.home,w:2+bad*3,cool:10,go:()=>STY.grid.mk()}]:[]},
 mk(){const st=G.home,E=enHome(),A=E.act,S=G.S[st],b=G.sx.biz.find(x=>x.st==st&&x.ind==1)||sxNewBiz(st,1),cost=Math.round(S.pop*6+10);
  const t=sxMake("grid",st,{u:{k:"p",id:A.ceo},c:{k:"p",id:A.puc},b:{k:"b",id:b.id}},{rm:E.rm,cost,over:0},`Spare capacity at the peak is ${Math.round(E.rm*100)}%. ${E.ut} warns that a heat wave could force rolling blackouts; ${E.hold>0?"retirements are on hold":"coal and gas plants are scheduled to keep retiring"}.`,{her:"Workers worry about plant closures and shutdowns.",dis:"Critics blame energy policy for the shortage."});
  sxLog(t,`${E.ut} warns of shortages at the summer peak.`);sxCover(t,`${E.ut} warns of rolling blackouts`,`${who(A.ceo).nm} told lawmakers the margin has fallen to ${Math.round(E.rm*100)}%. “We have the plants we have,” the executive said. “Anything new takes years.”`,`Blackout warning in ${sn(st)}`,`${sn(st)}’s grid is running out of room`);return t},
 urgent:s=>s.stg==0,
 step(s){const E=enHome(),age=G.n.q-s.t0;const did=(s.d.did||[]),tail=did.length?` Your steps: ${did.join("; ")}.`:" You took no action.";if(E.rm>.11&&age>=2)sxEnd(s,`Spare capacity recovered to ${Math.round(E.rm*100)}%.`+tail);else if(age>=10)sxEnd(s,(E.rm<.04?`The strain continued at ${Math.round(E.rm*100)}% spare capacity.`:`The summer passed with ${Math.round(E.rm*100)}% spare capacity.`)+tail)
  else if(E.ue>0&&!s.d.out){s.d.out=1;sxStage(s,1);sxLog(s,"Rolling blackouts hit customers.");sxCover(s,`Rolling blackouts across ${sn(s.sc)}`,`${E.ut} cut power to customers in rotation for hours. Employers lost output and the commission opened an investigation.`);G.S[s.sc].sh+=.4;pub("infrastructure",-1.5,"Rolling blackouts hit the state")}},
 ask(s){const E=enHome(),d=s.d;if(s.sc!=G.home||G.off<0)return null;const opts=[];
  opts.push({id:"hold",l:"Order coal and gas retirements paused for two years",lock:sxLock(PLGOV(),"only the governor can")||sxLock(!(E.hold>0),"already in force")});
  opts.push({id:"dr",l:"Ask big industrial customers to cut peak load (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")||sxLock(!(E.dr>0),"already agreed")});
  opts.push({id:"imp",l:`Pay for emergency imports (${sxM(d.cost)})`,lock:sxLock(PLGOV(),"only the governor can")||sxLock(sxRes(G.home)>d.cost*1.5,"the reserve is too thin")});
  opts.push({id:"harden",l:`Fund grid hardening (${sxM(d.cost*2)})`,lock:sxLock(PLGOV(),"only the governor can")||sxLock(sxRes(G.home)>d.cost*3,"the reserve is too thin")});
  opts.push({id:"hurry",l:"Press the commission to hurry pending permits (1 slot)",lock:sxLock(E.pj.some(j=>j.st=="permit"&&j.tp>1),"no plant is waiting on a permit")});opts.push({id:"build",l:"Direct the commission to order new firm capacity",lock:sxLock(PLGOV(),"only the governor can")});opts.push({id:"ign",l:"Wait"});
  return{t:"A thin grid",body:s.why,why:"Every fix costs something. Delaying retirements keeps old, dirty plants running; asking industry to cut costs output and jobs; imports cost money but only help for a season; new plants take years.",dl:1,opts}},
 act(s,oid){const E=enHome(),d=s.d,st=G.home;
  if(oid=="hold"){E.hold=8;(d.did=d.did||[]).push("paused retirements");remember(who(E.act.env),"snub",-3,"ordered old plants to keep running",0);remember(who(E.act.ceo),"help",1,"kept the plants available",0);return"Plants scheduled to close stay open for two years. The Clean Air Alliance noted it."}
  if(oid=="dr"){if(!sxSlot())return false;E.dr=6;(d.did=d.did||[]).push("asked industry to cut peak load");sxJobs(st,1,-Math.round(40+G.S[st].pop*30));remember(G.sx.biz.find(b=>b.id==s.cast.b.id),"snub",-2,"asked to cut load at the peak",0);return"Several manufacturers agreed to shift shifts and shed load at the peak. Some output was lost."}
  if(oid=="imp"){sxPay(st,d.cost);E.imx=4;(d.did=d.did||[]).push("bought emergency imports");return`You bought emergency power from neighboring states for ${sxM(d.cost)}. It helps this season only.`}
  if(oid=="harden"){sxPay(st,d.cost*2);E.gxq=8;(d.did=d.did||[]).push("funded grid hardening");return`Crews upgrade lines and substations over two years.`}
  if(oid=="hurry"){if(!sxSlot())return false;let n=0;for(const j of E.pj)if(j.st=="permit"&&j.tp>1){j.tp=Math.max(1,j.tp>>1);n++}(d.did=d.did||[]).push("pressed the commission on pending permits");remember(who(E.act.puc),"note",1,"you pressed them on a reliability backlog",0);return n?`You pressed the commission; ${cnt(n,"pending permit")} will move at twice the pace.`:"The commission said nothing was waiting on it."}
  if(oid=="build"){(d.did=d.did||[]).push("ordered new firm capacity");const k=E.pj.some(j=>j.src=="gas"&&j.st=="permit")?null:enStart(G.S[st],"gas",Math.max(.1,.04*(E.D||50)/8.76*1.55),"util","ordered after a reliability warning");if(k){k.tp=Math.max(1,k.tp>>1)}return k?`${E.ut} was ordered to site gas capacity; permits will move at half the usual pace.`:`A gas plant is already waiting for a permit; the commission was told to hurry it.`}return""},auto:()=>"The warning went unanswered."};
STY.plant={title:s=>`${s.d.nm}: a fight over a new plant`,gap:6,
 scan(){const E=enHome();if(!E||!E.act)return[];return E.pj.filter(j=>j.st=="permit"&&(j.opp>.38||j.lit>0)&&!j.story).map(j=>({key:"plant"+j.id,sc:G.home,w:2+j.opp*4+(j.src=="nuc"?1:0),cool:10,go:()=>STY.plant.mk(j.id)}))},
 mk(id){const st=G.home,E=enHome(),A=E.act,j=E.pj.find(x=>x.id==id);j.story=1;
  const t=sxMake("plant",st,{u:{k:"p",id:A.ceo},e:{k:"p",id:A.env},c:{k:"p",id:A.puc}},{jid:id,nm:j.nm,src:j.src,gw:j.gw},`${j.nm} would add ${f1(j.gw)} GW of ${ENN[j.src].toLowerCase()} power (about ${usdM(Math.round(j.cost))}). Neighbors and environmental groups ${j.lit>0?"have sued to stop it":"oppose it"}; the utility says the region needs the power.`,{her:"Residents say they were not consulted.",dis:"Developers say the delays drive up everyone’s bills."});
  sxLog(t,`Opposition forms against ${j.nm}.`);sxCover(t,`Fight over ${j.nm}`,`${who(A.env).nm} of the Clean Air Alliance said the project ${j.src=="coal"||j.src=="gas"?"would foul the air and lock in emissions":j.src=="nuc"?"leaves unresolved questions about waste and cost":"would harm local land and wildlife"}. ${who(A.ceo).nm} replied that ${j.src=="nuc"?"the state cannot meet its goals without it":"the region will run short of power without it"}.`,`Neighbors fight ${j.nm}`,`Developers say red tape is blocking ${j.nm}`);return t},
 urgent:s=>s.stg==0,
 step(s){const E=enHome(),j=E.pj.find(x=>x.id==s.d.jid),did=s.d.did||[],tail=did.length?` Your steps: ${did.join("; ")}.`:" You took no action.";
  if(!j||j.st=="dead")sxEnd(s,`${s.d.nm} was denied a permit.`+tail);else if(j.st!="permit")sxEnd(s,`${s.d.nm} cleared its permits with ${Math.round(j.opp*100)}% of the community opposed.`+tail)},
 ask(s){const E=enHome(),j=E.pj.find(x=>x.id==s.d.jid);if(!j||j.st!="permit"||s.sc!=G.home||G.off<0)return null;const opts=[];
  opts.push({id:"fast",l:"Fast-track the permit",lock:sxLock(PLGOV(),"permits are the executive’s to speed")});
  opts.push({id:"meet",l:"Broker a community benefits agreement (1 slot)",lock:sxLock(G.cap>=1,"your schedule is full")});
  opts.push({id:"side",l:"Side with the opponents",lock:sxLock(PLGOV()||PLLEG(),"you have no office to act from")});opts.push({id:"ign",l:"Let the process run"});
  return{t:`${j.nm}`,body:s.why,why:"Speeding a permit lowers the cost of delay and raises the odds of a lawsuit; a benefits agreement costs money but calms opposition; siding with opponents may kill the project and the capacity it would have added.",dl:2,opts}},
 act(s,oid){const E=enHome(),j=E.pj.find(x=>x.id==s.d.jid),A=E.act;if(!j||j.st!="permit")return"It has moved on.";
  if(oid=="fast"){(s.d.did=s.d.did||[]).push("fast-tracked the permit");j.tp=Math.max(1,j.tp-3);j.opp=cl(j.opp+.08,0,.95);E.eg=cl(E.eg+.06,0,1);remember(who(A.env),"snub",-3,"fast-tracked the permit over objections",0);remember(who(A.ceo),"help",2,"cleared the way",0);return"The permit schedule shrinks. Opponents say they will go to court."}
  if(oid=="meet"){if(!sxSlot())return false;(s.d.did=s.d.did||[]).push("brokered a community benefits agreement");const c=Math.round(j.cost*.02),gv=PLGOV();if(gv)sxPay(G.home,Math.round(c*.3));j.cost=Math.round(j.cost*(gv?1.015:1.02));j.opp=cl(j.opp-.2,0,.95);j.lit=0;remember(who(A.env),"help",1,"brokered a community agreement",0);return`A benefits package for the host community lowers opposition. ${gv?`The state pays ${sxM(Math.round(c*.3))} of it, and the utility adds about ${sxM(c*.7)} to the cost.`:`The utility pays for it and adds about ${sxM(c)} to the cost.`}`}
  if(oid=="side"){(s.d.did=s.d.did||[]).push("sided with the opponents");j.opp=cl(j.opp+.3,0,.98);j.tp+=4;if(j.opp>.8&&hn(s.id,j.id)<.7){j.st="dead";news(`${j.nm} is canceled`,`${f1(j.gw)} GW of planned ${ENN[j.src].toLowerCase()} power will not be built after opponents prevailed.`)}remember(who(A.env),"help",3,"stood with the community",0);remember(who(A.ceo),"snub",-3,"sided against the project",0);return"You said publicly that the plant should not be built."}return""},auto:()=>"The process ran without you."};
STY.ind={title:s=>`${sxWho(s,"b").nm} wants reliable power`,gap:8,
 scan(){const E=enHome();if(!E||!E.act)return[];const ps=Object.values(G.S).filter(x=>x.en).map(x=>x.en.p),nat=ps.reduce((a,b)=>a+b,0)/Math.max(1,ps.length),bad=E.ix*.35+(.12-E.rm)*4+Math.max(0,E.p/nat-1)*2;if(bad<.3)return[];const b=G.sx.biz.filter(x=>x.st==G.home&&(x.ind==1||x.ind==0)).sort((a,c)=>c.emp-a.emp)[0];return b?[{key:"ind"+G.home,sc:G.home,w:2+bad*2,cool:12,go:()=>STY.ind.mk(b)}]:[]},
 mk(b){const st=G.home,E=enHome(),A=E.act,jobs=Math.max(100,Math.round(b.emp*.6/10)*10);
  const t=sxMake("ind",st,{b:{k:"b",id:b.id},u:{k:"p",id:A.ceo},c:{k:"p",id:A.puc}},{jobs,ind:b.ind,ok:0,ix:E.ix},`${b.nm}, ${/^[aeiou]/i.test(IND[b.ind][1])?"an":"a"} ${IND[b.ind][1].toLowerCase()} employer with ${b.emp.toLocaleString("en-US")} workers, says electricity costs and interruptions are eating its margin. ${b.ceo} says it is weighing new capacity elsewhere unless the state acts: ${jobs.toLocaleString("en-US")} jobs are at stake.`,{her:"Workers are anxious about their jobs.",dis:"Business groups say high power costs make the state uncompetitive."});
  sxLog(t,`${b.nm} warns that power costs threaten its ${sn(st)} jobs.`);sxCover(t,`${b.nm} says power costs threaten jobs`,`${b.ceo}, chief executive, told officials the company pays more than its competitors and has lost production to outages.`,`${jobs.toLocaleString("en-US")} jobs depend on power at ${b.nm}`,`${b.nm} puts ${sn(st)} on notice over electricity costs`);return t},
 urgent:s=>s.stg==0,
 step(s){const b=sxBiz(s.cast.b.id),age=G.n.q-s.t0,E=enHome();if(age>=6&&s.open){const stay=s.d.ok||E.ix<.6;if(!stay){const lost=Math.round(s.d.jobs*.3/10)*10;sxJobs(s.sc,s.d.ind,-lost);sxEnd(s,`${b.nm} cut ${lost.toLocaleString("en-US")} jobs; nothing was done about its power costs.`);news(`${b.nm} cuts jobs, blames power costs`,`${lost.toLocaleString("en-US")} jobs end in ${sn(s.sc)}.`);remember(b,"snub",-2,"cut jobs after nothing was done about power",0)}else sxEnd(s,`${b.nm} stays${s.d.how?" "+s.d.how:E.ix<.6?" because the grid improved without any action from you":""}.`)}},
 ask(s){const E=enHome();if(s.sc!=G.home||G.off<0||s.d.ok)return null;const sd=sxM(Math.round(G.S[G.home].pop*3+5)),opts=[];
  opts.push({id:"rate",l:"Press for a special industrial rate",lock:sxLock(PLGOV(),"only the governor can lean on the commission")});
  opts.push({id:"build",l:"Ask the utility to site new firm power near the plant",lock:sxLock(PLGOV()||PLLEG(),"you hold no office from which to ask")});
  opts.push({id:"self",l:`Offer incentives for on-site generation (${sd})`,lock:sxLock(PLGOV(),"only the governor can commit state money")||sxLock(sxRes(G.home)>10,"the reserve is too thin")});opts.push({id:"ign",l:"Let the market decide"});
  return{t:"An employer wants cheaper, steadier power",body:s.why,why:"A special rate shifts costs to households; new firm capacity takes years; on-site generation costs the budget. Doing nothing means a company that may eventually leave.",dl:2,opts}},
 act(s,oid){const E=enHome(),b=sxBiz(s.cast.b.id),d=s.d;
  if(oid=="rate"){E.ixo=(E.ixo||0)-1;E.base+=.08;d.ok=1;d.how="on its special rate, which other customers are covering";remember(b,"help",3,"won a special rate",0);remember(who(E.act.adv),"snub",-2,"gave industry a special rate paid by households",0);return`The commission agreed to a discount for large customers; other customers cover it, about ${f1(.08)}¢ more per kWh.`}
  if(oid=="build"){const j=enStart(G.S[G.home],"gas",.2,"util","an employer needs reliable power");j.tp=Math.max(1,j.tp>>1);d.ok=1;d.how="on the promise of new firm power that is still in permitting";remember(b,"help",2,"got the utility to plan more firm power",0);return`${E.ut} will seek permits for a new unit. It takes years to run.`}
  if(oid=="self"){sxPay(G.home,Math.round(G.S[G.home].pop*3+5));E.ixo=(E.ixo||0)-.8;d.ok=1;d.how="running its own generation, which the state helped pay for";remember(b,"help",2,"funded on-site generation",0);return"The company builds its own generation and relies less on the grid."}return""},auto:()=>"The company will wait and see."};
// The energy laws a state has in force. The lawbook also keeps bills that failed or were vetoed; those are not laws. Pure.
function enLawsH(st){return(G.al&&G.al.lb&&G.al.lb[st]||[]).filter(e=>e.a=="env"&&e.st=="active"&&!["failed","vetoed","statement"].includes(e.r)).slice(0,3).map(e=>`<div class="n"><b>${esc(e.t)}</b> <small class="m">${esc(e.x||"")}</small></div>`).join("")}
