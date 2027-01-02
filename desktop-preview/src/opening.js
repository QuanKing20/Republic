"use strict";
// Opt-in, ephemeral presentation. The original wizard owns every character and save field.
const Opening = (() => {
  let mode = Preview.opening;
  const active = () => ["A","B","C"].includes(mode);
  const originalStepH=stepH, originalMenu=menuScreen;
  const names = ["Civic", "Gazette", "Chamber"];
  const num = i => String(i).padStart(2,"0");
  const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join("");
  const wings = fedMark("op-wings");
  // Original two-ink illustration built from architectural bays, drum, ribs and lantern.
  function dome(){
    const bay = (x,y,n,w,h) => repeat(n,i=>`<g transform="translate(${x+i*w} ${y})">
      <path d="M0 0h${w-3}v${h}H0z" fill="var(--paper)"/><path d="M3 3h${w-9}v${h-5}H3z"/>
      <path stroke="var(--paper)" d="M5 6v${h-10}m3 0V6" fill="none"/></g>`);
    return `<svg class="op-dome" viewBox="0 0 660 373" fill="currentColor" aria-hidden="true">
    <defs><pattern id="op-hatch" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 2h4" stroke="currentColor" opacity=".43"/></pattern></defs>
    <circle cx="330" cy="201" r="169" fill="var(--red)" opacity=".88"/>
    <path d="M0 0h660v300H0z" fill="url(#op-hatch)" opacity=".26"/>
    <g stroke="currentColor" stroke-width="1.8">
    <path d="M324 39l4-13-1-8 3-10 4 10-2 8 5 13zM317 48l13-11 13 11v4h-26zM319 54h22v21h-22zM309 76h42v6h-42z"/>
    <path stroke="var(--paper)" d="M323 55v16m6-16v16m6-16v16"/>
    <path d="M223 192Q228 100 313 84h34q85 16 90 108Z" fill="var(--paper)"/>
    ${repeat(17,i=>`<path d="M${314+i*2} 84 Q${330+(i-8)*12} 114 ${330+(i-8)*13} 191" fill="none" stroke-width="${1.5+Math.abs(i-8)*.25}"/>`)}
    <path d="M230 160h200l3 6H227zM218 188h224v8H218zM211 202h238v6H211zM217 212h226v58H217z"/>
    ${bay(220,212,14,16,58)}
    <path d="M205 271h250v8H205zM200 284h260v8H200zM5 308h650v65H5zM0 303h660v-6H0z"/>
    ${bay(9,309,28,23,60)}
    <path fill="var(--paper)" d="M156 321l174-59 174 59z" stroke-width="5"/>
    <path d="M183 316l147-47 147 47z"/><path d="M271 307l59-25 59 25z" fill="url(#op-hatch)" stroke="var(--paper)"/>
    <path d="M157 324h346v48H157z"/>${bay(163,325,12,28,48)}
    <path d="M62 297v-58m1 5q18-7 42 2v19q-24-10-42-2zM598 297v-58m1 5q18-7 42 2v19q-24-10-42-2z"/>
    </g></svg>`;
  }
  function switcher(){
    if(!(ST&&ST.dsg))return ""; // design switches live in Settings (Opening screen designs), off by default
    return `<nav aria-label="Presentation" class="op-switch">${names.map((n,i)=>{
      const k="ABC"[i];return `<button type="button" data-k="op-${k}" onclick="Opening.choose('${k}')" aria-pressed="${mode===k}">${k} <span>${n}</span></button>`;
    }).join("")}<button onclick="Preview.open()">Designs</button></nav>`;
  }
  function choose(k){
    if(!["A","B","C"].includes(k))return;
    mode=k;Preview.opening=k;
    try{const u=new URL(location.href);u.searchParams.set("opening",k);history.replaceState(null,"",u)}catch{}
    render();
  }
  const heading = () => `<header class="op-head"><div class="fed-word">${fedWord()}</div>${switcher()}</header>`;
  const staged=()=>mode==="C"&&pfOn(); // the default opening is drawn by prologue.js; A and B stay as preview designs
  const stage=()=>({wings,switcher:switcher(),labels,step,nav,profile});
  function title(){
    if(staged())return prTitleH(stage());
    const b=G?null:bestSlot(), m=G?metaOf():b?.[1];
    const action=(label,fn,sub="")=>`<button type="button" class="op-act" onclick="${fn}"><span>${label}${sub?`<small>${sub}</small>`:""}</span><span aria-hidden="true">→</span></button>`;
    const play=`<div class="op-play">
      ${!G&&typeof saveBrowserUnopenedH==="function"?saveBrowserUnopenedH():""}
      ${!G&&typeof saveBrowserElsewhereH==="function"?saveBrowserElsewhereH():""}
      ${m?action(G?"Resume career":"Continue",G?"mnClose()":typeof SB!=="undefined"&&SB.enabled?"saveBrowserContinue()":`mnLoad('${b[0]}')`,[m.nm,m.off,m.when].filter(Boolean).map(esc).join(" · ")):""}
      ${MN.wip?action("Resume character creation","mnGo('new')",esc(NG.nm||"New candidate")+" · "+(MN.step+1)+" of 6"):""}
      ${action("New career","mnNew()",!G&&typeof keptHint==="function"?esc(keptHint()):"")}${action(G?"Save & load":"Load career","mnGo('load')")}
      </div>`;
    const foot=`<footer class="op-foot"><span>Political sandbox</span><button onclick="mnGo('set')">${ic("gear",17)} Settings</button><button onclick="mnExit()">${G?"Save and quit":"Exit"}</button><span class="op-made-up">The people in this game are made up. Any likeness to a real person is a coincidence.</span></footer>`;
    const content=mode==="A"?`<div class="op-civic"><div><h1>${fedWord()}</h1><p>From your first vote to the highest office.</p></div>${play}</div>`:
      mode==="B"?`<div class="op-paper"><div class="op-date"><span>American politics</span>✦<span>Career edition</span></div><h1>Federalis</h1>
        <div class="op-columns"><div>${dome()}<div class="op-caption">The United States Capitol &nbsp; / &nbsp; Washington, D.C.</div></div>
        <div><h2>Who will you represent?</h2><p>Start in your community or take a seat in the legislature. Every promise goes on the record.</p>${play}</div></div></div>`:
      `<div class="op-film"><h1>${fedWord()}</h1><p>The chamber is waiting.</p>${play}</div>`;
    return `<main class="op-home"><div class="op-top"><span>United States &nbsp; / &nbsp; Political simulation</span>${switcher()}</div>${content}${foot}</main>`;
  }
  const labels=()=>[...(pfOn()?["Portrait","Identity"]:["Identity","Appearance"]),"Politics","Background","Home state","Review"];
  function profile(){
    if(staged())return MN.step===0?cwStage():prPersonH();
    if(pfOn()&&MN.step===0)return cwStage();
    const bg=BGS.find(b=>b.id===NG.bg)||BGS[0], empty=pfOn()&&!ngHasPortrait();
    if(MN.step===5&&!empty)return `<div class="op-person">${ngPort(280,0,1)}<h2>${esc(NG.nm.trim()||"Your candidate")}</h2><p>${partyLab()} · ${NG.age} · ${esc(sn(NG.st))}</p></div>
      <div class="rv-first"><b>Your first quarter</b><p>${NG.start==="office"?"Meet your colleagues and decide which issue to bring to the floor.":NG.start==="organizer"?"Turn your volunteer base into a coalition for your first race.":"Build name recognition and raise money before seeking office."}</p></div>`;
    const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s,facts=[["Party",partyLab()],["Outlook",IXL(ixOf(NG.pos))],["Profession",esc(cap(careerBackground(bg,NG.age).job))],["Home",esc(sn(NG.st))],["Start",STARTS.find(x=>x[0]===NG.start)?.[1]||"Sitting legislator"]];
    return `<div class="op-person">${empty?`<div class="op-unset">${wings}<span>Select a face</span></div>`:ngPort(280,0,1)}
      <h2>${esc(NG.nm.trim()||"Your candidate")}</h2><p>${partyLab()} · ${NG.age} · ${esc(NG.st)}</p></div>
      ${empty?'<p>Browse every portrait, then choose a name and age. Your appearance has no effect on your politics.</p>':MN.step===1&&pfOn()?`<dl><div><dt>Born</dt><dd>${2027-NG.age}</dd></div><div><dt>First legislative run</dt><dd>${NG.age<21?"From "+(2027+21-NG.age):"Age eligible"}</dd></div></dl>`:
      `<dl>${facts.slice(1).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl><p>${NG.pri.map(k=>cap(CATS[k])).join(" · ")||"No promises yet"}</p>`}`;
  }
  function nav(){
    const i=MN.step,locked=wzAllowed(i+1)!==i+1,full=i===5&&typeof keptFullNote==="function"?keptFullNote():"",hint=i===5&&!full&&typeof keptHint==="function"?keptHint():"";
    return `<button class="op-prev" onclick="${i?"wzGo(-1)":"mnGo('main')"}">← ${i?"Back":"Menu"}</button>
      <span class="op-stat${hint||full?" keep":""}" role="status">${full?`<b>${esc(full)}</b> <button type="button" onclick="mnGo('load')">Open Load career</button>`:locked?(i===0&&pfOn()?"Select a portrait to continue":i===2?"Pick a party to continue":"Enter a name to continue"):`Step ${i+1} of 6`+(hint?" · "+esc(hint):"")}</span>
      ${staged()&&MN.rv&&i>0&&i<5&&!locked?`<button type="button" class="op-rv" onclick="wzSet(5)">Back to review</button>`:""}<button id="wnext" onclick="${i===5?"Opening.begin()":"wzGo(1)"}" ${locked||full?"disabled":""}>${i===5?"Begin your career":labels()[i+1]} →</button>`;
  }
  // Retain the original controls and bindings, including the alternate procedural editor.
  function step(){
    const i=MN.step, C=staged(), index=C?"":`<div class="op-index">Career &nbsp; / &nbsp; ${num(i+1)} &nbsp; ${labels()[i]}</div>`;
    const titles=["Choose your face","Sign your name","Set your politics","Life before politics","Choose your starting point","Review your candidacy"];
    const subtitles=[`Select a face to see it large, at every age. A number means there are more faces like that one, ${pfList(PFF_DEF()).length} portraits in all.`,
      "This is the name voters will see on the ballot.", "Choose a party and a starting outlook. Fine-tune individual issues below.",
      "Your old job brings allies and a subject you know. Your promises are below.",
      "Enter office now or earn your first seat. Then pick a state and district.",
      "This is who you will be on day one. Change anything before you begin."];
    if(pfOn()&&i===0){
      return index+`<h2>${titles[0]}</h2><p class="lede">${C?`${pfList(PFF_DEF()).length} faces. Point at one to see it large.`:subtitles[0]}</p><div id="pfg">${pfGridH()}</div>`;
    }
    if(C)return pzStep(i); // steps 2 to 6 of the default opening: steps.js
    if(i===4)return index+conH()
      .replace("Where will you serve?",titles[4])
      .replace("Choose a state and how your career begins. Every start is a real path with its own early game.",subtitles[4])
      .replaceAll('class="opt on" data-g=', 'class="opt on" aria-pressed="true" data-g=')
      .replaceAll('class="opt" data-g=', 'class="opt" aria-pressed="false" data-g=');
    const host=document.createElement("div");
    host.innerHTML=originalStepH();
    const find=s=>host.querySelector(s);
    if(pfOn()||i>=2){
      find("h2").textContent=titles[i];
      find(".lede").textContent=subtitles[i];
    }
    find(".pf-kicker")?.remove();
    if(!pfOn()&&i===0)find("p:last-child").textContent="Next, design the face voters will see.";
    if(!pfOn()&&i===1){
      host.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute("aria-selected",b.classList.contains("on")));
      find('input[type=range]')?.setAttribute("aria-label","How early you go gray");
    }
    if(pfOn()&&i===1)find("#pf-identity-preview")?.remove();
    if(i===2){
      host.querySelectorAll('.chips2 button').forEach((b,j)=>b.dataset.k="caucus-"+j);
      for(const label of host.querySelectorAll(".fld2")){
        if(!["Economy","Society","Nation"].includes(label.textContent))continue;
        const box=document.createElement("details"),title=document.createElement("summary"),options=label.nextElementSibling;
        title.textContent=label.textContent+" · "+options.children.length+" issues";
        label.replaceWith(box);box.append(title,options);
      }
    }
    if(i===3){
      const grid=find(".fgrid");
      grid.classList.add("op-jobs");
      grid.querySelectorAll("button.opt").forEach(btn=>{const b=BGS.find(x=>x.id===btn.dataset.v);if(!b)return;const first=Object.keys(b.g||{}).map(k=>(GROUPS.find(y=>y[0]===k)||[])[1]).filter(Boolean)[0],cx=CATS[b.x]||"";const l=document.createElement("span");l.className="op-line";l.textContent=(cx?cx.charAt(0).toUpperCase()+cx.slice(1)+" expertise":"")+(first?" · Ally: "+first:"");btn.append(l)});
      const choice=grid.querySelector(".on");
      if(choice){
        const brief=document.createElement("div");brief.className="op-brief";
        brief.append(...Array.from(choice.children,c=>c.cloneNode(true)).filter(c=>!c.classList.contains("op-line")));
        grid.after(brief);
      }
    }
    if(i===5){
      if(mode==="B"){
        find("h2").textContent=NG.nm+" enters "+sn(NG.st)+" politics";
        find(".rv-name").remove();
        find(".lede").textContent="Career edition   /   "+sn(NG.st)+"   /   First quarter";
      }
      find("#ng-sd").setAttribute("aria-label","World seed (optional)");
    }
    find("#ng-nm")?.setAttribute("aria-label","Full name");
    find("#ng-age")?.setAttribute("aria-label","Starting age");
    host.querySelectorAll("button.opt,button.cp").forEach(b=>b.setAttribute("aria-pressed",b.classList.contains("on")));
    return index+host.innerHTML;
  }
  function wizard(){
    if(staged())return prWizardH(stage());
    return `<main class="op-stage op-step-${MN.step}">${heading()}
    <nav class="op-route" aria-label="Character creation">${labels().map((t,i)=>`<button onclick="wzSet(${i})" data-k="op-step${i}" ${i===MN.step?'aria-current="step"':""} ${wzAllowed(i)!==i?"disabled":""}><span>${i<MN.step?"✓":num(i+1)}</span> ${t}</button>`).join("")}</nav>
    <section id="stp" tabindex="-1" aria-label="${labels()[MN.step]}">${step()}</section>
    <aside id="pv" aria-label="Candidate preview">${profile()}</aside>
    <footer id="wnav">${nav()}</footer></main>`;
  }
  function archive(){
    const host=document.createElement("div"),load=MN.v==="load";
    if(!load&&staged())return prChoiceH(stage());
    host.innerHTML=load?loadH():newChoiceH();
    const pane=host.querySelector(".pane"), slots=host.querySelectorAll(".slotc");
    const title=load?{A:"Your careers",B:"The archives",C:G?"Save or load":"Your careers"}[mode]:"New career";
    pane.querySelector("h2").textContent=title;
    slots.forEach((slot,i)=>{
      const lab=slot.querySelector("b"),name=lab?lab.textContent.toLowerCase():(i?"slot "+i:"autosave");
      slot.querySelectorAll("button").forEach(b=>b.setAttribute("aria-label",b.textContent+" · "+name));
    });
    return (load&&staged()?prRoomH(loadNone()?"start-desk-new":"start-desk"):"")+heading()+host.innerHTML;
  }
  function screen(){
    if(!["main","new","load","newchoice"].includes(MN.v))return "";
    const view=MN.v==="main"?title():MN.v==="new"?wizard():archive();
    return `<div class="op op-${mode} op-${MN.v}">${view}</div>`;
  }
  function begin(){
    if(G)return wzBegin(); // a career is open: wzBegin asks first
    const go=$("wnext");if(go&&go.disabled)return;
    const start=()=>{wzBegin();if(G&&!MN.on&&staged())stArrive()};
    if(ST.rm||!ST.fx||!document.startViewTransition||matchMedia("(prefers-reduced-motion: reduce)").matches)return start();
    go.disabled=true;go.classList.add("busy");go.textContent="Starting your career…"; // the world takes a moment to build: say so instead of turning grey
    document.startViewTransition(start);
  }
  {
    // Only the separate preview entry loads this adapter. Leave gameplay renderers alone.
    window.menuScreen=()=>screen()||originalMenu();
    window.stepH=step;
    window.pvH=profile;
    window.navH=nav;
    // Keep partial updates from the original wizard in sync with preview-only controls.
    document.addEventListener("input",e=>{
      if(e.target.id!=="ng-nm"||!e.target.closest(".op"))return;
      navUp();
      document.querySelectorAll(".op-route button").forEach((b,i)=>b.disabled=wzAllowed(i)!==i);
    });
    document.addEventListener("click",e=>{
      if(!active())return;const button=e.target.closest("button");
      if(!button||!e.composedPath().some(node=>node.classList?.contains("op")))return;
      const key=button.dataset.k;
      if(button.dataset.g==="pid"||key==="cw-pick"||button.getAttribute("onclick")==="ngName()")
        document.querySelectorAll(".op-route button").forEach((b,i)=>b.disabled=wzAllowed(i)!==i);
      if(button.dataset.g==="pri")
        document.querySelectorAll('.op [data-g="pri"]').forEach(b=>b.setAttribute("aria-pressed",b.classList.contains("on")));
      if((button.id==="wnext"||button.classList.contains("op-prev")||key?.startsWith("op-step")||key?.startsWith("rv-"))&&$("stp")){ $("stp").scrollTop=0; $("stp").focus(); }
      else if(!button.isConnected&&document.activeElement===document.body)
        (document.querySelector(".op #stp")||document.querySelector(".op .op-act"))?.focus();
    });
  }
  return {select:k=>{mode=k},active,screen,step,profile,nav,choose,begin};
})();
