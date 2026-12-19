/* CH107: energy comparison display only; no simulation or save mutations. */
const en107On=()=>document.documentElement.dataset.ch107==="1";
const en107Rows=[
 ["price","Retail price","¢/kWh",e=>e.p,1],
 ["rm","Reserve margin","%",e=>e.rm*100,1],
 ["clean","Clean generation","%",e=>enPct(e.g,["win","sol","hyd","nuc"]),0],
 ["coal","Coal generation","%",e=>enPct(e.g,["coal"]),0],
 ["co2","Emissions per person","t/person/yr",(e,s)=>e.co2/s.pop,1],
 ["outages","Outages","min/customer/yr",e=>e.H,0]
];
const en107Num=(n,d)=>Number.isFinite(n)?n.toFixed(d):"—";
const en107Delta=(n,d)=>Number.isFinite(n)?(Math.abs(n)<.5*10**-d?en107Num(0,d):(n>0?"+":"")+en107Num(n,d)):"—";
const en107Dur=q=>q===1?"1 quarter":q+" quarters";
function en107Metric(k){if(!Object.hasOwn(ENM,k))return;ENMET=k;render();document.querySelector('[data-en107-metric="'+k+'"]')?.focus()}
function en107Pick(id,control="map"){
 if(!G.S[id]?.en)return;ENSEL=id;render();
 document.querySelector(control==="select"?"#en107-state":'.c107-map path[data-id="'+id+'"]')?.focus()
}
function en107Map(){
 const ids=Object.keys(G.S).filter(id=>G.S[id].en).sort((a,b)=>sn(a).localeCompare(sn(b)));
 if(!ids.length)return '<p class="m">No measured grids yet.</p>';
 const sel=ids.includes(ENSEL)?ENSEL:ids.includes(G.home)?G.home:ids[0],s=G.S[sel],E=s.en,home=G.S[G.home],m=ENM[ENMET]||ENM.clean;
 const vals=ids.map(id=>m[1](G.S[id])).filter(Number.isFinite),lo=Math.min(...vals),hi=Math.max(...vals);
 const mix=t=>"#"+[0,1,2].map(i=>Math.round(parseInt("232c3a".slice(i*2,i*2+2),16)*(1-t)+parseInt(m[3].slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,"0")).join("");
 const fill=id=>{const v=G.S[id]?.en?m[1](G.S[id]):NaN;return Number.isFinite(v)?mix(lo===hi?.6:.2+.8*(v-lo)/(hi-lo)):"var(--un)"};
 const n=v=>en107Num(v,ENMET==="price"||ENMET==="co2"?1:0)+m[2];
 const tab=Object.keys(ENM).map(k=>`<button class="${k===ENMET?"on":""}" aria-pressed="${k===ENMET}" data-en107-metric="${k}" onclick="en107Metric('${k}')">${esc(ENM[k][0])}</button>`).join("");
 const options=ids.map(id=>`<option value="${id}" ${id===sel?"selected":""}>${esc(sn(id))}${id===G.home?" (home)":""}</option>`).join("");
 const rows=en107Rows.map(([key,label,unit,read,d])=>{const a=read(E,s),b=home?.en?read(home.en,home):NaN;return `<tr data-en107-key="${key}"><th scope="row">${label}<small>${unit}</small></th><td>${en107Num(a,d)}</td><td>${en107Num(b,d)}</td><td>${en107Delta(a-b,d)}</td></tr>`}).join("");
 return `<div class="c107-energy"><div class="subnav c107-metrics">${tab}</div><div class="c107-layout">
 <section class="c c107-map" aria-label="National grid map"><h3>${esc(m[0])} by state</h3><label class="c107-select" for="en107-state">Compare state<select id="en107-state" onchange="en107Pick(this.value,'select')">${options}</select></label>
 ${usMap({fill,sel,home:G.home,click:"en107Pick",tip:id=>G.S[id]?.en?`${sn(id)}: ${n(m[1](G.S[id]))}`:`${id}: no measured grid`})}
 <div class="c107-legend"><span>Low · ${n(lo)}</span><i style="background:linear-gradient(90deg,${mix(lo===hi?.6:.2)},${mix(lo===hi?.6:1)})"></i><span>High · ${n(hi)}</span></div><p class="m">${lo===hi?"All measured states have the same value.":"Dark colors indicate lower values; brighter colors indicate higher values."} Unmeasured areas are not included.</p></section>
 <section class="c c107-record" aria-label="Selected state grid"><div class="c107-head"><h3>${esc(sn(sel))}</h3><span>${sel===G.home?"Home grid":esc(sn(G.home))+" comparison"}</span></div>
 <p class="c107-utility">${esc(E.ut)} · ${cnt(E.pj.filter(j=>j.st!=="dead").length,"project")} in the pipeline</p>
 <table class="c107-table"><thead><tr><th scope="col">Measure</th><th scope="col">Selected</th><th scope="col">Home</th><th scope="col">Difference</th></tr></thead><tbody>${rows}</tbody></table>
 <p class="m">Difference = selected minus home, using unrounded values. Percentage differences are percentage points. Higher values are not always better.</p>
 <h3>Generation history</h3>${enStack(E)}</section></div></div>`;
}
function en107Pipe(E){
 const pj=(E.pj||[]).filter(j=>j.st==="permit"||j.st==="build");
 if(!pj.length)return '<p class="m">Nothing is permitted or under construction.</p>';
 const parts=j=>[j.st==="permit"?Math.max(0,j.tp):0,Math.max(0,j.st==="permit"?(j.tb0||j.tb||0):j.tb)];
 const max=Math.max(1,...pj.map(j=>parts(j).reduce((a,b)=>a+b,0)));
 return `<div class="c107-pipe"><div class="c107-pipe-scale"><span>Now</span><span>${en107Dur(max)} remaining</span></div>${pj.map(j=>{const [p,b]=parts(j),status=j.st==="permit"?"Permitting":"Construction";return `<article class="c107-project"><div class="c107-project-top"><b>${esc(j.nm)}</b><span>${f1(j.gw)} GW · $${Math.round(j.cost).toLocaleString("en-US")}M</span></div><div class="c107-pipebar" aria-hidden="true"><i class="permit" style="width:${p/max*100}%"></i><i class="build" style="width:${b/max*100}%;background:${ENC[j.src]}"></i></div><p>${status} · ${en107Dur(j.st==="permit"?p:b)} left${p?" + "+en107Dur(b)+" construction":""}${j.lit>0?" · Court delay: "+en107Dur(j.lit):""}${j.ov>.1?" · "+Math.round(j.ov*100)+"% over budget":""}</p></article>`}).join("")}<p class="m">Hatched: permits. Solid: construction. Remaining estimates exclude additional future delays.</p></div>`;
}
