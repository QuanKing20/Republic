"use strict";
// View-only tools. Selections belong to the displayed career, never to the save or random stream.
const DeskTools = (() => {
  const preferences = new WeakMap();
  const metric = {
    population:["Population",s=>s.pop," million"],
    jobs:["Unemployment",s=>s.u,"%"],
    pay:["Average pay",s=>s.w,"k"],
    poverty:["Poverty",s=>s.pov,"%"],
    home:["Home price",s=>s.h,"× income"],
    power:["Electricity price",s=>s.en?.p,"¢/kWh"],
    clean:["Clean power",s=>s.en?.g?enPct(s.en.g,["win","sol","hyd","nuc"]):null,"%"],
    reserve:["Spare capacity",s=>s.en?.rm*100,"%"],
    carbon:["CO₂ per person",s=>s.en?.co2/s.pop," t"],
    crime:["Violent crime",s=>s.jx?.O?.v," per 100k"],
    repeat:["Re-arrest within 3 years",s=>s.jx?.rr*100,"%"],
    prison:["Prison occupancy",s=>s.jx?.oc*100,"%"],
    officers:["Police",s=>s.jx?.po," per 1,000"]
  };
  const fields={Economy:["jobs","pay","poverty","home"],Energy:["power","clean","reserve","carbon"],
    Justice:["crime","repeat","prison","officers"],State:["population","pay","home","power"]};
  function comparison(view) {
    const keys=fields[tab];
    if(!keys || !G.S?.[G.home])return;
    const anchor=view.querySelector(tab==="State"?":scope > .scene":".economic-report > .subnav") || view.querySelector(".economic-report > .report-hero");
    if(!anchor||view.querySelector(".pair-desk"))return;
    const ids=Object.keys(G.S).filter(id=>id!==G.home).sort((a,b)=>sn(a).localeCompare(sn(b)));
    if(!ids.length)return;
    if(!preferences.has(G))preferences.set(G,{});
    const pref=preferences.get(G);
    if(!ids.includes(pref.peer))pref.peer=ids.reduce((best,id)=>Math.abs(G.S[id].pop-G.S[G.home].pop)<Math.abs(G.S[best].pop-G.S[G.home].pop)?id:best);
    const host=document.createElement("section");
    host.className="pair-desk";
    host.setAttribute("aria-label","Compare state indicators");
    host.innerHTML='<div class="pair-top"><span class="peer-purpose">Independent benchmark</span><label>'+esc(sn(G.home))+' <span>vs.</span> <select aria-label="Comparison state">'+ids.map(id=>'<option value="'+esc(id)+'">'+esc(sn(id))+'</option>').join("")+'</select></label><div class="pair-summary"></div><button type="button" aria-expanded="false">Compare figures</button></div><div class="pair-grid" hidden></div>';
    const select=host.querySelector("select"),button=host.querySelector("button"),grid=host.querySelector(".pair-grid");
    select.value=pref.peer;
    function paint(){
      const parts=[];
      const preview=keys.includes("power")&&(!G.S[G.home].en||!G.S[pref.peer].en);
      const justiceStart=keys.includes("crime")&&(!G.S[G.home].jx||!G.S[pref.peer].jx);
      function state(id) {
        const s=G.S[id];
        if(preview)return enPreviewGrid(s);
        if(justiceStart&&!s.jx){
          const initial={...s};
          jxInit(initial);
          return initial;
        }
        return s;
      }
      const left=state(G.home),right=state(pref.peer);
      for(const key of keys){
        const [name,read,unit]=metric[key], a=read(left), b=read(right);
        if(!Number.isFinite(a)||!Number.isFinite(b))continue;
        const fmt=n=>(unit==="k"?"$":"")+n.toFixed(unit===" per 100k"?0:1)+unit;
        const max=Math.max(0,a,b),min=Math.min(0,a,b),span=max-min||1;
        const row=(id,n)=>'<div><span>'+esc(id)+'</span><i><u style="left:'+100*(Math.min(0,n)-min)/span+'%;width:'+100*Math.abs(n)/span+'%"></u></i><strong>'+esc(fmt(n))+'</strong></div>';
        parts.push('<article><b>'+esc(name)+'</b>'+row(G.home,a)+row(pref.peer,b)+'</article>');
      }
      grid.innerHTML=parts.join("")||"<p>Figures will appear as the career advances.</p>";
      host.querySelector(".pair-summary").textContent=parts.length+" measures · "+dt()+(preview?" · Starting grid estimate":justiceStart?" · Starting justice estimate":"");
    }
    function expand(open){
      button.setAttribute("aria-expanded",String(open));
      button.textContent=open?"Hide figures":"Compare figures";
      grid.hidden=!open;
    }
    select.onchange=()=>{pref.peer=select.value;paint();expand(true)};
    button.onclick=()=>expand(grid.hidden);
    paint();
    (view.querySelector(":scope > .economic-report")||view).append(host); // after the page's own subject, never above it
  }
  function election(view){
    const road=view.querySelector(".cp-road"),table=road?.querySelector("table");
    if(!table||road.querySelector(".year-pick"))return;
    const menu=document.createElement("div");
    menu.className="year-pick";
    menu.innerHTML='<label>Election year <select aria-label="Filter election year"><option value="0">All years</option></select></label><span role="status">Choose a year to see which offices are on the ballot.</span>';
    const picker=menu.querySelector("select");
    for(const th of table.querySelectorAll('thead th[scope="col"]'))picker.add(new Option(th.textContent,th.cellIndex));
    picker.onchange=()=>{
      const c=Number(picker.value);
      let count=0;
      for(const row of table.rows){
        const hit=!!row.cells[c]?.querySelector(".cp-dot");
        row.hidden=!!c&&row.parentElement.tagName==="TBODY"&&!hit;
        if(hit)count++;
        for(const cell of row.cells)cell.classList.toggle("year-focus",!!c&&cell.cellIndex===c);
      }
      menu.querySelector("span").textContent=c?count+" "+(count===1?"office":"offices")+" on the ballot · Eligibility rules still apply.":"Choose a year to see which offices are on the ballot.";
      if(c){
        const scroll=table.closest(".cp-scroll"),cell=table.tHead.rows[0].cells[c];
        if(scroll&&cell)scroll.scrollLeft+=cell.getBoundingClientRect().left-scroll.getBoundingClientRect().left-(scroll.clientWidth-cell.offsetWidth)/2;
      }
    };
    road.querySelector(".cp-scroll")?.before(menu);
  }
  function seats(st) {
    const total=st.M.length;
    if(!total)return "";
    const need=Math.floor(total/2)+1,d=st.d,r=total-d;
    return '<div class="seat-math"><span><b>'+d+'</b> D</span><i aria-hidden="true"><u style="width:'+100*d/total+'%"></u></i><span>R <b>'+r+'</b></span><strong>'+need+' for a majority</strong></div>';
  }
  function bills(ideas) {
    if(!ideas?.length)return "";
    const rows=ideas.map(x=>{
      const margin=x.yy-Math.floor(x.tot/2)-1;
      const hearing=x.c?.me?"Your call":x.p>=.85?"Very likely":x.p>.15?"Uncertain":"Unlikely";
      return '<tr><th scope="row">'+esc(x.text)+'</th><td>'+hearing+'</td><td>'+x.yy+' / '+x.tot+'</td><td>'+(margin===0?"Exactly enough":Math.abs(margin)+(margin>0?" above":" short"))+'</td></tr>';
    });
    return '<details class="bill-math"><summary>Compare hearings and vote margins</summary><div><table><thead><tr><th>Proposal</th><th>Hearing</th><th>Likely yeas</th><th>Simple majority</th></tr></thead><tbody>'+rows.join("")+'</tbody></table></div></details>';
  }
  function install(){
    const view=document.getElementById("main-content");
    if(!view||view.dataset.screen!==tab||!G||MN.on)return;
    if(tab==="Elections")election(view);
    if(Object.hasOwn(fields,tab))comparison(view);
  }
  return {install,seats,bills};
})();
