"use strict";
// Navigation runs through the existing rail buttons, preserving each screen's render lifecycle.
(function () {
  if (typeof window === "undefined" || typeof document === "undefined" || !document.addEventListener) return;
  const aliases={Draft:"drafting legislation propose tax",News:"press polling polls newspaper",Legislature:"congress assembly senate house",Elections:"vote ballot district primary",Executive:"president cabinet",State:"nation geography",Economy:"gdp unemployment interest rates",People:"relationships friends",Laws:"statutes",Office:"budget desk inbox"};
  const descriptions = {
    Office:"Review your schedule, staff and decisions",
    Stories:"Respond to events and follow their outcomes",
    People:"Find colleagues, allies and rivals",
    Elections:"Plan your campaign and check races",
    Legislature:"See seats, bills and votes in the Chamber",
    Draft:"Write a bill and estimate its cost",
    Laws:"Browse enacted laws and policy changes",
    Executive:"Review the governor and presidency",
    Courts:"Follow judges and court decisions",
    Justice:"Inspect crime and the justice system",
    State:"Explore the map and compare states",
    Economy:"Track jobs, growth and inflation",
    Energy:"Review power, demand and supply",
    News:"Read newspapers and check Poll Watch",
    History:"Revisit events and your career record"
  };
  function openScreenFinder() {
    const rail = document.querySelector(".shell .rail");
    if (!rail || document.querySelector("dialog[open], .drawer, .night, [aria-modal=true], .scrim")) return;
    const panel = document.createElement("dialog");
    if (typeof panel.showModal !== "function") return;
    panel.id = "screen-finder";
    panel.setAttribute("aria-labelledby","finder-title");
    panel.innerHTML = '<header><h2 id="finder-title">Find a screen</h2><button type="button" title="Close (Esc)" aria-label="Close">×</button></header>' +
      '<input type="search" aria-label="Search screens" placeholder="Search by screen or task" autocomplete="off" autofocus>' +
      '<div class="finder-list"></div><p role="status" class="finder-count"></p>';
    const input=panel.querySelector("input"), list=panel.querySelector(".finder-list");
    let group="";
    const rows=TABS.map(([id,icon,name])=>{
      if (NAVG[id]) group=NAVG[id];
      const row=document.createElement("button");
      row.type="button";
      row.dataset.section=group;
      row.innerHTML=ic(icon,20)+'<span><b>'+esc(name)+'</b><small>'+esc(descriptions[id] || group)+'</small></span><span class="finder-section">'+esc(group)+'</span>';
      if (tab===id) row.setAttribute("aria-current","page");
      row.addEventListener("click",()=>{
        panel.close();
        const target=Array.from(document.querySelectorAll(".shell .rail nav button.nv")).find(button=>button.getAttribute("aria-label")===name);
        if(target) {
          target.click();
          document.getElementById("main-content")?.focus({preventScroll:true});
        }
      });
      list.append(row);
      return {row,terms:[name,group,id,descriptions[id],aliases[id]].join(" ").toLowerCase()};
    });
    function filter(){
      const words=input.value.trim().toLowerCase().split(/\s+/);
      let count=0;
      for(const {row,terms} of rows) {
        row.hidden=!words.every(word=>terms.includes(word));
        if(!row.hidden) count++;
      }
      list.scrollTop=0;
      panel.querySelector(".finder-count").textContent=count?count+(count===1?" screen":" screens")+" · Use ↑ and ↓ to move, Enter to open":"No matching screens. Try another word.";
    }
    panel.querySelector("header button").onclick=()=>panel.close();
    panel.addEventListener("close",()=>panel.remove(),{once:true});
    panel.addEventListener("click",e=>{const r=panel.getBoundingClientRect();if(e.target===panel && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()});
    input.addEventListener("input",filter);
    panel.addEventListener("keydown",e=>{
      e.stopPropagation();
      const items=rows.filter(x=>!x.row.hidden).map(x=>x.row);
      if(e.key==="Escape"){e.preventDefault();panel.close()}
      if(e.key==="Enter"&&e.target===input){e.preventDefault();items[0]?.click()}
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){
        e.preventDefault();
        const index=e.target===input && e.key==="ArrowUp" ? items.length : items.indexOf(e.target);
        (items[index+(e.key==="ArrowDown"?1:-1)]||input).focus();
      }
    });
    document.body.append(panel);
    filter();
    panel.showModal();
    input.focus();
  }
  window.openScreenFinder=openScreenFinder;
  document.addEventListener("keydown",event=>{
    if(!(event.ctrlKey||event.metaKey)||event.altKey||event.shiftKey||event.key?.toLowerCase()!=="k")return;
    if(!document.querySelector(".shell .rail")||event.target.closest?.("input,textarea,select,[contenteditable=true]"))return;
    event.preventDefault();
    openScreenFinder();
  });
})();
