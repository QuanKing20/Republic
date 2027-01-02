"use strict";
// Views of the live career. No saved filters or changes to the simulation.
const RecordTools=(()=>{
  function office(view){
    const links=[["Agenda",".office-agenda"],["District",".constituency-record"],["People",".office-people"],
      ["Standing",".office-standing"],["Casework",".office-casework"],["Platform",".office-platform"],["Staff & budget",".office-staff"],["Papers",".office-press"]]
      .map(([label,sel])=>[label,view.querySelector(sel)]).filter(([,e])=>e&&e.getClientRects().length);
    if(!links.length)return;
    const nav=document.createElement("nav");
    nav.className="rec-bar rec-index";
    nav.setAttribute("aria-label","Office sections");
    nav.innerHTML="<strong>Desk file</strong>";
    for(const [label,target] of links){
      const btn=document.createElement("button");
      btn.type="button";btn.textContent=label;
      btn.onclick=()=>{
        if(target.tagName==="DETAILS")target.open=true;
        target.tabIndex=-1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:"center"});
      };
      nav.append(btn);
    }
    // The desk itself comes first; the index stands where the long file below it begins.
    const file=view.querySelector(".dk-file>.dk-fh");
    if(file)file.after(nav);else links[0][1].before(nav);
  }
  function register(anchor,title,options,rows,empty){
    const box=document.createElement("details");
    box.className="rec-bar rec-"+tab;
    box.innerHTML='<summary><strong>'+title+'</strong><span>'+rows.length+(rows.length===1?" entry":" entries")+'</span></summary><div class="rec-body"><div class="rec-choices"></div><div class="rec-results" aria-live="polite"></div></div>';
    const controls=box.querySelector(".rec-choices"),output=box.querySelector(".rec-results");
    function draw(option){
      for(const b of controls.children)b.setAttribute("aria-pressed",String(b.textContent===option));
      const list=rows.filter(options[option]);
      output.replaceChildren();
      if(!list.length){output.textContent=rows.length?"No matching entries yet.":empty;return}
      for(const r of list.slice(0,12)){
        const item=document.createElement("article");
        item.innerHTML="<time>"+esc(r.date)+"</time><div><small>"+esc(r.kind)+"</small><b>"+esc(r.title)+"</b></div>";
        if(r.body){
          const p=document.createElement("p");p.textContent=r.body;item.lastChild.append(p);
        }
        output.append(item);
      }
      if(list.length>12)output.append("Showing the latest 12 of "+list.length+" matching entries.");
    }
    for(const key of Object.keys(options)){
      const b=document.createElement("button");
      b.type="button";b.textContent=key;b.onclick=()=>draw(key);controls.append(b);
    }
    box.ontoggle=()=>{if(box.open&&!output.childNodes.length)draw(Object.keys(options)[0])};
    const page=document.getElementById("main-content");
    (page.querySelector(":scope > .history-report")||page).append(box);
  }
  function install(){
    if(!G||MN.on||!["Office","Stories","News","History"].includes(tab))return;
    const view=document.getElementById("main-content");
    if(!view||view.dataset.screen!==tab||view.querySelector(".rec-bar"))return;
    if(tab==="Office")return office(view);
    const anchor=view.querySelector(tab==="History"?".history-report > .subnav":":scope > .scene");
    if(!anchor)return;
    if(tab==="Stories"){
      const rows=(G.sx?.st||[]).slice().reverse().map(s=>({
        date:qlab(s.q),kind:(s.open?"Open":"Closed")+" · "+(s.act.length?s.act.length+" actions":"No action taken"),
        title:s.t||"Story",body:s.act.at(-1)?.t||s.log.at(-1)?.t||s.why,open:s.open,acted:s.act.length
      }));
      register(anchor,"Story files",{"All files":()=>true,Open:r=>r.open,Closed:r=>!r.open,"My actions":r=>r.acted},rows,
        "When a story opens, its first quarter and your latest action will appear here.");
    }else if(tab==="News"){
      const rows=pdNews().map(x=>({date:x.q,kind:"News wire",title:x.h,body:x.b}));
      const byQuarter=new Set(rows.map(x=>x.date));
      const choices={"Latest":()=>true};
      for(const q of [...byQuarter].slice(0,5))choices[q]=r=>r.date===q;
      register(anchor,"Quarterly news wire",choices,rows,"The first dispatches arrive as the session unfolds.");
    }else{
      const rows=(G.al?.ev||[]).slice().reverse().map(e=>({
        date:alQ(e.q),kind:(ALK[e.k]?.[0]||"Event")+(e.st?" · "+e.st:""),title:e.t,home:e.st===G.home,me:e.ids?.includes(0),landmark:e.w>=3
      }));
      register(anchor,"Recent timeline",{"All events":()=>true,"My state":r=>r.home,"Involving me":r=>r.me,Landmarks:r=>r.landmark},rows,
        "Elections, laws and other events will appear here as your career progresses.");
    }
  }
  return {install};
})();
