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
 const all=Object.values(G.S).filter(s=>s.jx&&s.pop>0).map(j109Row),home=all.find(r=>r.id===G.home);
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
