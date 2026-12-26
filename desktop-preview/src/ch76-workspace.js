/* CH76: read-only desktop analytical layer; no engine calls, persistence or new actions. */
(() => {
  "use strict";
  if (new URLSearchParams(location.search).get("ch76") !== "on") return;
  const e = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const finite = Number.isFinite;
  const num = (v,d=1) => finite(v) ? v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}) : "Unavailable";
  const money = v => finite(v) ? (v < 0 ? "−" : "") + "$" + (Math.abs(v)>=1000?num(Math.abs(v)/1000,2)+"T":num(Math.abs(v),0)+"B") : "Unavailable";
  const pct = v => num(v)+"%";
  const lab = q => qlab(q);
  const color = ["#d2ae68","#71aacd","#d58e85","#90bba3","#b5a4d4","#a9a39a"];
  const series = (title,rows,idx,fmt,unit,c) => {
    const a=rows.map(r=>[r[0],r[idx]]).filter(r=>finite(r[0])&&finite(r[1])).slice(-12);
    const last=a.at(-1), prev=last&&a.find(r=>r[0]===last[0]-1);
    const change=prev?last[1]-prev[1]:null;
    const all=a.map(r=>r[1]),lo=Math.min(...all),hi=Math.max(...all),pad=Math.max((hi-lo)*.15,Math.abs(hi)*.015,.05);
    const x=q=>13+(q-a[0][0])/Math.max(1,last[0]-a[0][0])*234,y=v=>8+(hi+pad-v)/(hi-lo+2*pad)*58;
    const points=a.map((r,i)=>i&&r[0]===a[i-1][0]+1?'<line x1="'+x(a[i-1][0])+'" y1="'+y(a[i-1][1])+'" x2="'+x(r[0])+'" y2="'+y(r[1])+'" stroke="'+c+'" stroke-width="2.6" stroke-linecap="round"/>':"").join("");
    const dots=a.map(r=>'<circle cx="'+x(r[0])+'" cy="'+y(r[1])+'" r="3" fill="'+c+'"><title>'+e(lab(r[0])+": "+fmt(r[1]))+'</title></circle>').join("");
    return '<article class="ch76-trend" data-ch76-count="'+a.length+'"><h4>'+e(title)+'</h4><div class="ch76-reading"><strong>'+e(last?fmt(last[1]):"—")+'</strong><span>'+e(change===null?(last?(a.length===1?"Single model reading":"No adjacent reading"):"No recorded history"):(change>0?"+":"")+num(change,2)+" "+unit+" QoQ")+'</span></div>'+(last?'<svg viewBox="0 0 260 74" role="img" aria-label="'+e(title+", "+a.map(r=>lab(r[0])+" "+fmt(r[1])).join("; "))+'"><path d="M13 8H247 M13 37H247 M13 66H247" stroke="#324252" stroke-width="1"/>'+points+dots+'</svg><div class="ch76-axis"><span>'+e(lab(a[0][0]))+'</span><span>'+e(a.length>1?lab(last[0]):"Single reading")+'</span></div>'+(a.length>1?'<div class="ch76-range">Range '+e(fmt(lo))+' – '+e(fmt(hi))+'</div>':""):'<div class="ch76-empty">Measured after quarters close.</div>')+'</article>';
  };
  const bars=(title,rows,fmt,scale,subtitle="",graphic="")=>'<article class="ch76-bars"><h4>'+e(title)+'</h4>'+(subtitle?'<p>'+e(subtitle)+'</p>':"")+graphic+rows.filter(r=>finite(r[1])).map((r,i)=>'<div class="ch76-bar"><span>'+e(r[0])+'</span><div class="ch76-track"><i style="width:'+Math.min(100,Math.max(0,Math.abs(r[1])/Math.max(1e-9,scale)*100))+'%;background:'+color[i%color.length]+'"></i></div><b>'+e(fmt(r[1]))+'</b></div>').join("")+'</article>';
  const group=(heading,note,body)=>'<section class="ch76-workspace" aria-label="'+e(heading)+'"><div class="ch76-head"><h3>'+e(heading)+'</h3><span>'+e(note)+'</span></div>'+body+'</section>';
  const grid=(items,cls="")=>'<div class="ch76-grid '+cls+'">'+items.join("")+'</div>';
  function economy(){
    const n=G.n,F=G.F,s=G.S[G.home],H=(n.hist||[]).slice(-12);
    if(ESUB==="ov")return group("Economic trajectory","Model history · includes opening baseline · latest 12",grid([series("Real growth",H,2,pct,"pp",color[0]),series("Inflation",H,3,pct,"pp",color[1]),series("Unemployment",H,4,pct,"pp",color[2]),series("Federal policy rate",H,5,pct,"pp",color[3])],"ch76-four"));
    if(ESUB==="fed")return group("Federal fiscal position","Annual model totals · common dollar scale",grid([bars("Revenue and spending",[["Revenue",F.rev.tot],["Outlays",F.out.tot],["Deficit / surplus",F.out.tot-F.rev.tot]],money,Math.max(F.rev.tot,F.out.tot,Math.abs(F.out.tot-F.rev.tot)),"Positive gap = deficit; negative = surplus."),series("Annual deficit / GDP",H,7,pct,"pp",color[2]),series("Federal debt / GDP",H,8,pct,"pp",color[1])],"ch76-three"));
    if(ESUB==="st"){
      const ind=s.ec.ind.map((r,i)=>[IND[i][1],r.sh*100]).sort((a,b)=>b[1]-a[1]);
      const hh=s.ec.hh.map((r,i)=>[QN5[i],r.hd*100]);
      return group("Jobs and household exposure","Current state model · share of jobs / hardship",grid([bars("Employment by industry",ind,pct,100,"Share of statewide jobs; full 0–100% scale."),bars("Hardship by income fifth",hh,pct,100,"Percentage of households in hardship in each fifth.")],"ch76-two"));
    }
    return "";
  }
  // Same rounded shares and source colors as the adjacent accessible bars.
  // Omit the ring if the inherited grid is incomplete or has no output.
  function generationRing(rows, generation) {
    if (!rows.length || rows.some(r=>!finite(r[1]) || r[1]<0) ||
        rows.reduce((sum,r)=>sum+r[1],0)!==100) return "";
    let start=0;
    const stops=rows.map(([,share],i)=>{
      const end=start+share, arc=color[i%color.length]+" "+start+"% "+end+"%";
      start=end;
      return arc;
    });
    // Whole-point allocations can split true ties or erase a narrow lead.
    // The inherited table has no exact output, so label the whole mix there.
    let label="Grid mix", share=100;
    if(generation){
      const values=ENS.map(k=>Math.max(0,Number(generation[k])||0));
      const total=values.reduce((n,v)=>n+v,0), high=Math.max(...values);
      if(!finite(total)||!total)return "";
      label=values.filter(v=>v===high).length>1?"Joint leaders":ENN[ENS[values.indexOf(high)]];
      share=Math.round(high/total*1000)/10;
    }
    return '<div class="grid-ring" aria-hidden="true" style="background:conic-gradient('+stops.join(",")+')"><div><b>'+share+'%</b><span>'+e(label)+'</span></div></div>';
  }
  function energy(sec){
    if(ENSUB!=="st")return "";
    const E=G.S[G.home].en;
    // Opening grid data is generated in the original renderer on a clone. Read its displayed shares, never regenerate.
    const shares=E&&enDisplayMix(E.g||{});
    const mix=E?(shares?ENS.map(k=>[ENN[k],shares[k]]):[]):Array.from(sec.querySelectorAll("table.tb tbody tr")).map(r=>[r.cells[0]?.textContent.trim(),Number.parseFloat(r.cells[2]?.textContent)]).filter(r=>r[0]&&finite(r[1]));
    const H=E?(E.h||[]).slice(-12).map((r,i,a)=>[G.n.q-a.length+1+i,...r]):[];
    return group("Grid performance",E?"Recorded quarterly measurements · latest 12":"Inherited modeled grid • not a recorded quarter",grid([bars("Power generation mix",mix,v=>v+"%",100,mix.length?"Rounded shares of modeled generation.":"No generation to compare.",generationRing(mix,E?.g)),series("Retail electricity price",H,7,v=>num(v)+"¢/kWh","¢",color[0]),series("Spare capacity",H,8,pct,"pp",color[1]),series("Carbon emissions",H,9,v=>num(v)+" Mt","Mt",color[2])],"ch76-energy"));
  }
  let scheduled=false;
  function apply(){
    if(typeof G==="undefined"||!G)return;
    const main=document.querySelector('main.view[data-screen="Economy"],main.view[data-screen="Energy"]');
    const sec=main?.querySelector(".economic-report");
    if(!sec||sec.querySelector(".ch76-workspace"))return;
    const kind=main.dataset.screen,html=kind==="Economy"?economy():energy(sec);
    if(!html)return;
    sec.dataset.ch76=kind.toLowerCase();
    const nav=sec.querySelector(".subnav");
    if(!nav)return;
    // Keep the native KPI strip first, and keep all native controls, charts and detail cards intact.
    const kpi=sec.querySelector(":scope > .kpis");
    (kpi||nav).insertAdjacentHTML("afterend",html);
    // Preserve the native opening explanation beneath the explicitly labeled inherited grid.
    if(kind==="Energy"&&!G.S[G.home].en){
      const note=Array.from(sec.children).find(el=>el.classList.contains("c")&&el.querySelector("h3")?.textContent.includes("Opening grid report"));
      if(note)sec.querySelector(".ch76-workspace").after(note);
    }
  }
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;apply();});}
  window.CH76Workspace = {apply};
  new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
  schedule();
})();
