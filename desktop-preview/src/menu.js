// Republic — Milestone 12: main menu, character creation, load screen, settings, keyboard shortcuts, scroll/focus-safe rendering.
// Classic script; shares the global scope. Everything here is offline and procedural.
// ---- settings (kept in localStorage "rpsSet"; applied to <body> and CSS variables)
const STD={sc:100,ts:100,rm:0,nt:"urgent",toast:1,fx:1,au:1,pf:1,ex2:0,lg:0,nat:0,elx:0,ofx:0};
let ST=(()=>{try{return Object.assign({},STD,JSON.parse(localStorage.getItem("rpsSet")||"{}"))}catch(e){return{...STD}}})();
function stApply(){const d=typeof document!="undefined"?document:null;if(!d||!d.documentElement||!d.documentElement.style||!d.body)return;
 const r=d.documentElement;r.style.setProperty("--ts",ST.ts/100);const w=typeof window!="undefined"&&window.innerWidth||1920,auto=ST.au?Math.max(1,Math.min(1.4,w/1920)):1;const z=+(ST.sc/100*auto).toFixed(3);d.body.style.zoom=z;r.style.setProperty("--z",z);d.body.classList.toggle("rm",!!ST.rm||!ST.fx)}
function stSet(k,v,quiet){ST[k]=v;try{localStorage.setItem("rpsSet",JSON.stringify(ST))}catch(e){}stApply();if(!quiet)render()}
function stRange(k,el,lab){stSet(k,+el.value,1);el.style.setProperty("--p",(el.value-el.min)/(el.max-el.min)*100+"%");const l=$("sv-"+k);if(l)l.textContent=el.value+"%"}
function fsToggle(){const d=document,e=d.documentElement;if(!e||!e.requestFullscreen){msg="This browser does not allow fullscreen from the page. Press F11 instead.";render();return}if(d.fullscreenElement)d.exitFullscreen();else e.requestFullscreen().catch(()=>{})}
// ---- menu state
const MN={on:1,v:"main",step:0,tab:"Face",bye:0,wip:0};
const WST=["Identity","Appearance","Beliefs","Background","Constituency","Summary"];
// ---- character creation data
const STYL=[["inst","Institutionalist","Works through party and committee; trusted by the whips.",-1],["prag","Pragmatist","Inside when it helps, outside when it must.",0],["insg","Insurgent","Runs against the system: bolder, less loyal, louder.",1]];
const ixOf=p=>Math.round(100*posIdeo(p));
function wzFac(pt,ix,pa){if(pa=="I")return"Independent, caucusing with the "+(pt=="D"?"Democrats":"Republicans");return pt=="D"?(ix<-60?"Progressive Caucus":ix<-25?"Mainstream Democrats":ix<=10?"Blue Dog Coalition":"Maverick Democrat"):(ix>60?"Freedom Caucus":ix>25?"Mainstream Republicans":ix>=-10?"Moderate Republicans":"Maverick Republican")}
const IXL=v=>v<-70?"Far left":v<-30?"Liberal":v<-10?"Center-left":v<=10?"Centrist":v<30?"Center-right":v<70?"Conservative":"Far right";
// the stances that define a person, strongest first
const posBrief=(p,n=4)=>POL.map((a,i)=>[i,Math.abs(p[i])*POLW[i]]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>`${POL[x[0]][1].toLowerCase()}: ${stLab(x[0],p[x[0]]).toLowerCase()}`);
// starting goodwill with interest groups follows the chosen positions
function grpOf(p){const g=k=>p[POLX[k]],c=x=>Math.max(-14,Math.min(14,Math.round(x)));return{lab:c(-(g("labor")*3.5+g("tax")*1.5+g("spend")*1.2)),tea:c(-(g("edu")*4+g("spend")*1.5+g("labor"))),ten:c(-(g("housing")*4+g("spend")+g("labor")*.8)),sen:c(-(g("health")*2.5+g("spend")*1.2)),cha:c(g("tax")*2.2+g("reg")*2.5+g("labor")*1.8),rea:c(g("housing")*3+g("reg")*2+g("tax")),tpa:c(g("tax")*2.5+g("spend")*3+g("gov")*1.5),hos:c(-(g("health")*4+g("spend")*1.5))}}
const FEMS=["Maria","Elena","Dana","Robin","Jordan","Taylor","Priya","Naomi","Grace","Camille","Imani","Sofia"],LASTS=LN;
// suggested names follow the chosen presentation: feminine and masculine names from the game's own pools, neutral names that suit anyone
const NMF=()=>[...FEMN],NMM=()=>[...MALN],NMN=()=>FN.filter(x=>!FEMN.has(x)&&!MALN.has(x));
function rndName(g,k){const f=g==0?NMF():g==2?NMM():NMN(),l=LN;return f[Math.floor(hs(k,41)*f.length)]+" "+l[Math.floor(hs(k,43)*l.length)]}
function ngPreset(i){const P=LK.presets[NG.app.g||0],p=P[((i%P.length)+P.length)%P.length];NG.pst=i;Object.assign(NG.app,{hair:p.hair,facial:p.facial,cloth:p.cloth,acc:p.acc,brows:p.brows,mouth:p.mouth,face:p.face,glasses:p.glasses});stpUp();pvUp()}
// a genuinely fresh character: new face, blank name, default beliefs of the default party
function NGD(){const t=(Date.now()%90000)+13,g=hs(t,1)<.5?0:2,a=lkRand(t,g);return{nm:"",pa:"D",cp:"D",st:"OH",se:"comp",start:"office",bg:"teacher",sd:"",age:30+Math.floor(hs(t,5)*25),idn:"mainD",pos:IDN.D[2][3].slice(),sty:0,pri:["edu","hlt"],app:a,app0:{...a},seed0:t,n:t}}
let NG=NGD();
const effP=()=>NG.pa=="I"?NG.cp:NG.pa;
// ---- helpers for targeted updates (typing never rebuilds the form)
const hasDom=()=>typeof document!="undefined"&&!!document.querySelectorAll;
function wzMark(g,v){if(!hasDom())return;document.querySelectorAll('[data-g="'+g+'"]').forEach(b=>{const on=String(b.dataset.v)==String(v);b.classList.toggle("on",on);if(b.getAttribute("role")==="radio"){b.setAttribute("aria-checked",on);b.tabIndex=on?0:-1}else b.setAttribute("aria-pressed",on)})}
function snap(){if(!hasDom())return null;const d=document,am=appMain(),ae=d.activeElement,key=e=>{if(!e||e===d.body)return null;if(e.id)return"#"+e.id;if(e.classList&&e.classList.contains("nv")&&e.getAttribute("aria-label"))return'button.nv[aria-label="'+e.getAttribute("aria-label")+'"]';if(e.dataset&&e.dataset.k)return'[data-k="'+e.dataset.k+'"]';if(e.dataset&&e.dataset.g!=null)return'[data-g="'+e.dataset.g+'"][data-v="'+e.dataset.v+'"]';if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))return"@"+e.tagName+"#"+Array.from(d.querySelectorAll(e.tagName)).indexOf(e);return null};
 const sc={};["main.view","#stp",".pane",".drawer",".wz .pv",".mn .menu"].forEach(s=>{const e=d.querySelector(s);if(e)sc[s]=e.scrollTop});
 return{dw:!!d.querySelector(MODAL),k:key(ae),ss:ae&&ae.selectionStart,se:ae&&ae.selectionEnd,val:ae&&ae.tagName=="TEXTAREA"?ae.value:null,sc,tab,prev:typeof LT!="undefined"?LT:null,mn:MN.on?MN.v+MN.step:"",shell:!!am,win:am?am.scrollTop:window.scrollY}}
let DWRET=null;
// Every modal layer: the side drawers (guide, profile, save and load) and the election-night broadcast. Focus moves into it, Tab stays inside it, and focus returns to the opener when it closes.
const MODAL="div.drawer,.night[role=dialog]";
// The top bar is sticky and as tall as its content wraps, so the page reserves exactly that much room above a control the browser scrolls into view (WCAG 2.4.11 Focus Not Obscured).
let HDR_OBSERVER;
function hdrPad(){
 if(!hasDom()||typeof ResizeObserver==="undefined")return;
 HDR_OBSERVER??=new ResizeObserver(([entry])=>{
  const size=entry.borderBoxSize?.[0]?.blockSize??entry.target.getBoundingClientRect().height;
  const value=Math.ceil(size)+"px",style=document.documentElement.style;
  if(style.getPropertyValue("--hdr")!==value)style.setProperty("--hdr",value);
 });
 HDR_OBSERVER.disconnect();
 const header=document.querySelector("header.top");
 if(header)HDR_OBSERVER.observe(header,{box:"border-box"});
}
if(typeof window!=="undefined"&&window.addEventListener)window.addEventListener("resize",hdrPad);
// A dialog (guide, profile, save and load) takes keyboard focus when it opens and gives it back to the control that opened it when it closes.
function dwFocus(s){const d=document,dr=d.querySelector(MODAL);
 // Prevent shortcuts, pointer interaction and assistive navigation behind the dialog.
 for(const el of d.querySelectorAll("#bar,#app > .shell,#app > .skip-link"))el.inert=!!dr;
 if(dr&&s.dw&&dr.matches(".night")&&!dr.contains(d.activeElement)){
  // The last report replaces both controls while the dialog stays open.
  const next=dr.querySelector(".broadcast-result button")||dr.querySelector("button");
  if(next)next.focus();
  return true;
 }
 if(dr&&!s.dw){DWRET=s.k;const x=dr.querySelector("button.x")||dr.querySelector("button,[tabindex]");if(x)try{x.focus({preventScroll:true})}catch(e){}return true}
 if(!dr&&s.dw){const k=DWRET;DWRET=null;if(k&&k[0]!='@')try{const e=d.querySelector(k);if(e)e.focus({preventScroll:true})}catch(x){}return true}
 return false}
function restore(s){if(!s||!hasDom())return;const d=document,dc=!!d.querySelector(MODAL)!=s.dw,changed=s.prev!==s.tab;for(const k in s.sc){if(changed&&k=="main.view")continue;if(k=="main.view"&&s.tab!=tab)continue;if((k==".pane"||k=="#stp")&&s.mn!=(MN.on?MN.v+MN.step:""))continue;const e=d.querySelector(k);if(e)e.scrollTop=s.sc[k]}
 const am=appMain();
 // A scrolled report and the full-window menu have different scroll owners.
 if(s.shell!==!!am){if(window.scrollY)window.scrollTo(0,0)}
 else if(s.win!=null&&!changed&&s.tab==tab&&s.mn==(MN.on?MN.v+MN.step:"")&&Math.abs((am?am.scrollTop:window.scrollY)-s.win)>1){if(am)am.scrollTop=s.win;else window.scrollTo(0,s.win)}
 if(s.k&&!dc){try{const e=s.k[0]=='@'?d.querySelectorAll(s.k.slice(1).split('#')[0])[+s.k.split('#')[1]]:d.querySelector(s.k);if(e&&e!==d.activeElement){e.focus({preventScroll:true});if(s.ss!=null&&e.setSelectionRange&&e.type!="range"&&e.type!="checkbox")try{e.setSelectionRange(s.ss,s.se)}catch(x){}if(s.val!=null&&e.tagName=="TEXTAREA"&&e.value!=s.val)e.value=s.val}}catch(x){}};dwFocus(s)}
const wzKeep=fn=>{const s=snap();fn();restore(s)};
function stpUp(){const e=$("stp");if(!e)return;wzKeep(()=>{e.innerHTML=stepH()});navUp()}
function pvUp(){const e=$("pv");if(e)e.innerHTML=pvH()}
function navUp(){const e=$("wnav");if(e)e.innerHTML=navH()}
// ---- appearance
const swC={sk:i=>LK.skin[i][1],hairC:i=>LK.hair[i][1],eyeC:i=>LK.eye[i][0],clothC:i=>LK.cloth[i][0]};
const swL={sk:i=>"Skin tone "+(i+1),hairC:i=>LK.hair[i][2],eyeC:i=>LK.eye[i][1],clothC:i=>LK.cloth[i][1]};
function ngA(k,v){const changed=NG.app[k]!==v;NG.app[k]=v;if(k==="g"&&changed){delete NG.app.pid;NG.pl=0}if(PFKEYS[k]&&pfOn()&&!NG.pl)delete NG.app.pid;if(k=="g"){ngPreset(0);return}wzMark(k,v);pvUp();if(PFKEYS[k]&&pfOn())pfgUp()}
function ngTimeline(){
 const ages=[18,25,35,45,55,65,75],band=pfBandOf(NG.age);
 return ages.map((age,i)=>`<figure class="${i===band?"age-current":""}" ${i===band?'aria-current="true"':""}>${ngPort(104,age-NG.age,1)}<figcaption>${age}${i===6?"+":"–"+(ages[i+1]-1)}</figcaption></figure>`).join("");
}
function ngAgeHelp(){
 return NG.age<MINAGE.seat?"Begin as a citizen or organizer. You can run for a state legislative seat at "+MINAGE.seat+".":"Your portrait ages with you. You can start in office or build support first.";
}
function ngAge(el){NG.age=+el.value;if(NG.age<MINAGE.seat&&NG.start==="office")NG.start="citizen";
 const strip=$("ng-timeline");if(strip)strip.innerHTML=ngTimeline();const hint=$("ng-age-help");if(hint)hint.textContent=ngAgeHelp();const l=$("ng-agev");if(l)l.textContent=NG.age;el.style.setProperty("--p",(el.value-el.min)/(el.max-el.min)*100+"%");pvUp();if(pfOn()){pfgUp();const p=$("pf-identity-preview");if(p)p.innerHTML=ngPort(112,0,1)}}
function ngNm(el){MN.wip=1;NG.nm=el.value;const b=$("wnext");if(b)b.disabled=!NG.nm.trim();pvUp()}
function ngName(){NG.n++;NG.nm=rndName(NG.app.g,NG.n);const i=$("ng-nm");if(i)i.value=NG.nm;navUp();pvUp()}
function ngRand(){NG.n++;const g=NG.app.g;NG.app=lkRand(NG.seed0+NG.n*131,g);NG.pl=0;stpUp();pvUp()}
function ngReset(){const g=NG.app.g;NG.app=lkRand(NG.seed0,g);NG.pl=0;stpUp();pvUp()}
function ngTab(t){MN.tab=t;stpUp()}
// ---- beliefs
const stOf=x=>x[4]>=.4?1:x[4]<=-.25?-1:0;
function ngParty(p){NG.pa=p;NG.cp=p=="I"?(posIdeo(NG.pos)<=0?"D":"R"):p;if(NG.idn!="custom"&&!IDN[p].some(x=>x[0]==NG.idn)){const d=IDN[p][p=="R"?1:2];NG.idn=d[0];NG.pos=d[3].slice();NG.sty=stOf(d)}stpUp();pvUp()}
function ngCp(c){NG.cp=c;stpUp();pvUp()}
function ngIdn(id){const x=IDN_ALL.find(y=>y[0]==id);if(!x)return;NG.idn=id;NG.pos=x[3].slice();NG.sty=stOf(x);NG.pa=IDN.I.includes(x)?"I":IDN.D.includes(x)?"D":"R";NG.cp=NG.pa=="I"?(posIdeo(NG.pos)<=0?"D":"R"):NG.pa;stpUp();pvUp()}
function ngPol(i,v){NG.pos[i]=v;NG.idn="custom";wzMark("pol"+i,v);const l=$("pl-"+i);if(l)l.textContent=POL[i][3][stanceOf(v)];wzMark("idn","custom");const s=$("bsum");if(s)s.innerHTML=bsumH();pvUp()}
function ngPolKey(e,i,v){const delta={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!delta)return;e.preventDefault();const next=((v+2+delta+5)%5)-2;ngPol(i,next);if(hasDom())document.querySelector('[data-g="pol'+i+'"][data-v="'+next+'"]')?.focus()}
function ngSty(v){NG.sty=v;wzMark("sty",v);pvUp()}
function bsumH(){const ix=ixOf(NG.pos),pp=effP(),f=wzFac(pp,ix,NG.pa),nr=nearestIdn(NG.pos),g=grpOf(NG.pos),sgn=pp=="D"?-1:1,
  brk=POL.map((a,i)=>[a[1],NG.pos[i]*sgn]).filter(x=>x[1]<=-1.5).map(x=>x[0].toLowerCase()).slice(0,4),
  top=Object.entries(g).filter(x=>x[1]!=0).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4).map(x=>GROUPS.find(y=>y[0]==x[0])[1]+" "+(x[1]>0?"+":"−")+Math.abs(x[1]));
 return`<div class="stat3"><div><small>Overall</small><b>${IXL(ix)}</b></div><div><small>You sit with</small><b style="font-size:calc(15px*var(--ts))">${f}</b></div><div><small>Closest identity</small><b style="font-size:calc(15px*var(--ts))">${nr.d<.34?nr.nm:"Your own mix"}</b></div></div>
 <p class="m" style="margin:10px 0 0">${brk.length&&NG.pa!="I"?`<b style="color:#e0a050">Breaks with your party on:</b> ${brk.join(", ")}. Expect friction in primaries and with leadership. `:NG.pa=="I"?`As an independent you have no party machine or primary, but nobody owes you a vote either. `:""}${top.length?`Starting goodwill: ${top.join(" · ")}.`:"You start with no strong group ties."}</p>`}
// ---- background and platform
function ngBg(id){NG.bg=id;const b=BGS.find(x=>x.id==id);if(b&&NG.pri.length<3&&!NG.pri.includes(b.x)){NG.pri=[b.x].concat(NG.pri.filter(x=>x!=b.x)).slice(0,3)}stpUp();pvUp()}
function ngPri(k){
 const notice=$("platform-limit"), i=NG.pri.indexOf(k);
 if(i>=0)NG.pri.splice(i,1);else if(NG.pri.length<3)NG.pri.push(k);else{
  if(notice){
   notice.textContent="All three promises are set. Remove one to add "+CATS[k]+".";
   notice.parentElement.scrollIntoView({block:"nearest"});
  }
  return;
 }
 if(notice)notice.textContent="";
 wzMark("pri",k);const n=$("pri-n");if(n)n.textContent=NG.pri.length+" of 3 chosen";document.querySelectorAll&&document.querySelectorAll('[data-g="pri"]').forEach(b=>{const selected=NG.pri.includes(b.dataset.v);b.classList.toggle("on",selected);b.setAttribute("aria-pressed",String(selected))});pvUp()}
// ---- constituency
const ngEc={};
function ngEcon(st){if(ngEc[st])return ngEc[st];const R0=R;R=17;let s;try{s=mk(st)}finally{R=R0}const e0=typeof ECOSTART!=="undefined"?ECOSTART[st]:null;if(e0)s.u=e0[0];const ind=s.ec.ind.map((x,i)=>[IND[i][1],x.e]).sort((a,b)=>b[1]-a[1]).slice(0,3);return ngEc[st]={ind,u:s.u,pov:s.pov}}
function ngState(id){if(RAW.split(",").some(a=>a.split(":")[0]==id)){NG.st=id;stpUp();pvUp()}}
const suState=ngState;
function ngSeat(k){NG.se=k;stpUp();pvUp()}
function ngStart(k){if(k==="office"&&NG.age<MINAGE.seat)return;NG.start=k;stpUp();pvUp();render()}
const STARTS=[["office","Sitting legislator","You already hold a seat in the state legislature and begin with a desk, a budget, staff and a chamber to work. The traditional path."],["organizer","Community organizer","No office, but you have a volunteer base and a coalition that backs you. You build standing, then run for a seat that belongs to someone else."],["citizen","Private citizen","Nobody knows your name and nobody owes you anything. You build a network, win allies and money, and earn a place on the ballot from the ground up."]];
// ---- the preview side-panel
function ngMe(yrs){return{id:0,P:1,app:NG.app,agx:NG.age+(yrs||0),p:effP(),nm:NG.nm}}
// Painted career setup is portrait-first; the chosen ID is authoritative.
const ngHasPortrait=()=>!!(NG.pl&&pfIdx().has(NG.app.pid));
function ngPort(sz,yrs,named){if(pfOn()&&!ngHasPortrait())return `<div class="pfempty" role="img" aria-label="No portrait selected" style="width:${sz}px;max-width:100%;aspect-ratio:4/5">Choose a portrait</div>`;const m=ngMe(yrs),pi=pfImg(m,sz,"");return pi||portraitUnavailable({sz,nm:NG.nm})}
const PFKEYS={g:1,sk:1,hairC:1,facial:1,glasses:1};
const PF_PAGE=12;
function ngPid(i){const e=pfIdx().get(i);if(!e)return;const a=NG.app;Object.assign(a,{pid:e.i,g:e.g,sk:e.sk[0],hairC:Math.max(0,PFHC.indexOf(e.hc)),facial:e.fh?1:0,glasses:e.gl?1:0});NG.pl=1;MN.wip=1;pfgUp();pvUp();navUp()}
const PFF_DEF=()=>({g:-1,gl:0,fh:0});
const pffOf=()=>Object.assign(PFF_DEF(),NG&&NG.pff||{});
function pfList(){const f=pffOf();return PFL.filter(e=>(f.g<0||e.g===f.g)&&(!f.gl||e.gl)&&(!f.fh||e.fh))}
function pfFilter(k,v){const f=pffOf();f[k]=f[k]===v?PFF_DEF()[k]:v;NG.pff=f;NG.pgp=0;render()}
function pfClear(){NG.pff=PFF_DEF();NG.pgp=0;render()}
// "Pick for me": a fresh portrait from the filtered list each press. Deterministic (hn of a counter), never rnd(), so it cannot disturb a game seed.
function pfPickForMe(){const L=pfList();if(!L.length)return;NG.pk=(NG.pk||0)+1;const e=L[Math.floor(hn(NG.pk*7919+L.length,11)*L.length)%L.length];ngPid(e.i);NG.pgp=Math.floor(L.indexOf(e)/PF_PAGE);render()}
function pfFilterH(){const f=pffOf(),on=(k,v)=>f[k]===v,chip=(k,v,l)=>`<button type="button" class="cp${on(k,v)?" on":""}" aria-pressed="${on(k,v)}" onclick="pfFilter('${k}',${v})">${l}</button>`,any=f.g<0&&!f.gl&&!f.fh;
 return `<div class="pf-filters" role="group" aria-label="Narrow the portraits"><span class="pf-fl">Show</span>${chip("g",0,"Feminine")}${chip("g",2,"Masculine")}${chip("gl",1,"Glasses")}${chip("fh",1,"Facial hair")}${any?"":`<button type="button" class="cp" onclick="pfClear()">Show all</button>`}<span class="sp"></span><button type="button" class="s pf-pick" onclick="pfPickForMe()">Pick for me</button></div>`}
function ngGalleryPage(d){const n=Math.max(1,Math.ceil(pfList().length/PF_PAGE));NG.pgp=Math.max(0,Math.min(n-1,(NG.pgp||0)+d));pfgUp()}
function pfgUp(){const e=$("pfg");if(e)wzKeep(()=>{e.innerHTML=pfGridH()})}
function pfGridH(){const FL=pfList(),n=Math.max(1,Math.ceil(FL.length/PF_PAGE)),page=Math.min(n-1,Math.max(0,NG.pgp||0)),L=FL.slice(page*PF_PAGE,(page+1)*PF_PAGE),cur=ngHasPortrait()?NG.app.pid:null,num=e=>PFL.indexOf(e)+1;
 return pfFilterH()+(L.length?`<div class="pfgrid pf-gallery">${L.map(e=>`<button type="button" class="pfo${e.i===cur?" on":""}" data-g="pid" data-v="${esc(e.i)}" aria-pressed="${e.i===cur}" aria-label="Choose portrait ${num(e)}" onclick="ngPid('${esc(e.i)}')">${pfThumb(e,NG.age,128)}<span class="pfnum">${e.i===cur?"Selected":"Portrait "+num(e)}</span></button>`).join("")}</div>`:`<p class="m pf-none">No portrait matches all of those. Remove a filter to see more.</p>`)+`<div class="pfpages"><button class="s" data-k="pf-prev" onclick="ngGalleryPage(-1)" ${page===0?"disabled":""}>← Previous</button><span aria-live="polite">${page+1} / ${n} · ${FL.length===PFL.length?PFL.length+" portraits":FL.length+" of "+PFL.length+" portraits"}</span><button class="s" data-k="pf-next" onclick="ngGalleryPage(1)" ${page+1>=n?"disabled":""}>Next →</button></div>`}
function pvH(){const bg=BGS.find(b=>b.id==NG.bg)||BGS[0],ix=ixOf(NG.pos),row=RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==NG.st)||["OH",11,0];
 return`<div class="band ${effP()}"></div><div class="pvp">${ngPort(224,0,1)}</div><div class="pvn">${esc(NG.nm.trim()||"Your name")}</div><div class="pvt">${partyLab()} · ${esc(careerBackground(bg,NG.age).job)} · age ${NG.age}</div>
 <div class="pvf"><div><span>${NG.pa=="I"?"Beliefs":"Caucus"}</span><b>${wzFac(effP(),ix,NG.pa)}</b></div><div><span>${NG.start=="office"?"Seat":"Start"}</span><b>${NG.start=="citizen"?"Citizen · ":NG.start=="organizer"?"Organizer · ":""}${sn(NG.st)} · ${{safe:"safe",comp:"competitive",up:"uphill"}[NG.se]}</b></div><div><span>Platform</span><b>${NG.pri.length?NG.pri.map(k=>CATS[k]).join(", "):"none yet"}</b></div></div>
 <div style="width:100%;border-top:1px solid #243145;padding-top:10px"><div class="fld2" style="margin:0 0 8px">Through the years</div><div style="display:flex;justify-content:space-between;gap:6px">${[0,8,18,30].map(y=>`<div style="text-align:center">${ngPort(58,y)}<small class="m" style="display:block">${NG.age+y}</small></div>`).join("")}</div></div>`}
// ---- wizard steps
const wzOpts=(g,arr,cur)=>`<div class="chips2">${arr.map((l,i)=>`<button class="cp${cur==i?" on":""}" data-g="${g}" data-v="${i}" aria-pressed="${cur==i}" onclick="ngA('${g}',${i})">${l}</button>`).join("")}</div>`;
const sws=(g,n,cur)=>`<div class="sw">${Array.from({length:n},(_,i)=>`<button class="${cur==i?"on":""}" data-g="${g}" data-v="${i}" aria-pressed="${cur==i}" title="${swL[g](i)}" aria-label="${swL[g](i)}" style="background:${swC[g](i)}" onclick="ngA('${g}',${i})"></button>`).join("")}</div>`;
const fl=t=>`<label class="fld2">${t}</label>`;
function stepH(){const a=NG.app,s=MN.step;
 if(s===0&&pfOn())return`<div class="pf-kicker">CREATE YOUR CANDIDATE</div><h2>Choose your portrait</h2><p class="lede">Select the person you want to play. Your portrait stays with you as your career unfolds. Every painted identity is available; the filters only narrow what you see.</p><div id="pfg">${pfGridH()}</div><p class="m">You will choose your name and starting age next. Your appearance does not decide your politics.</p>`;
 if(s===1&&pfOn())return`<div class="pf-kicker">PERSONAL DOSSIER</div><h2>Give your character a name</h2><p class="lede">Your name will appear on ballots, bills and headlines. Choose the age at which your political story begins.</p><div class="pfidentity"><div id="pf-identity-preview">${ngPort(112,0,1)}</div><div><label class="fld2" for="ng-nm">Full name</label><div style="display:flex;gap:10px;flex-wrap:wrap"><input id="ng-nm" class="big-in" value="${esc(NG.nm)}" maxlength="30" autocomplete="off" spellcheck="false" placeholder="Your name" oninput="ngNm(this)" onkeydown="if(event.key=='Enter'&&this.value.trim())wzGo(1)"><button class="s" onclick="ngName()">Suggest a name</button></div><label class="fld2" for="ng-age">Starting age: <b id="ng-agev">${NG.age}</b></label><input type="range" id="ng-age" min="18" max="70" value="${NG.age}" style="width:100%;--p:${(NG.age-18)/52*100}%" oninput="ngAge(this)"><small class="m" id="ng-age-help">${ngAgeHelp()}</small></div></div><section class="ng-progression" aria-label="Portrait through the years"><h3>Through the years</h3><div id="ng-timeline">${ngTimeline()}</div></section>`;
 if(s==0)return`<h2>Who are you?</h2><p class="lede">Your name will be on ballots, bills and headlines for a long career. Everything you choose here stays with you, and your face will age with you.</p>
  ${fl("Full name")}<div style="display:flex;gap:10px"><input id="ng-nm" class="big-in" value="${esc(NG.nm)}" maxlength="30" autocomplete="off" spellcheck="false" placeholder="Your name" oninput="ngNm(this)" onkeydown="if(event.key=='Enter'&&this.value.trim())wzGo(1)"><button class="s" onclick="ngName()" title="Suggest a name">${ic("star",14)} Suggest</button></div>
  ${fl("Age at the start of your career: <b id='ng-agev' style='color:#f0d68e;letter-spacing:0'>"+NG.age+"</b>")}<input type="range" id="ng-age" min="18" max="70" value="${NG.age}" style="width:100%;--p:${(NG.age-18)/52*100}%" oninput="ngAge(this)"><small class="m">Younger candidates have more years ahead of them; older ones arrive with more history. You will visibly age as quarters pass.</small>
  ${fl("Gender presentation")}${wzOpts("g",LK.gender,a.g)}${pfOn()?`<p class="m">Choose a presentation to browse matching painted faces on the next page. Choose a painted face.</p>`:`${fl("Starting look")}<div class="chips2">${LK.presets[a.g||0].map((p,i)=>`<button class="cp${(NG.pst||0)==i?" on":""}" onclick="ngPreset(${i})">${p.n}</button>`).join("")}</div><small class="m" style="display:block;margin-top:6px">A starting point for hair, clothing and expression. Skin, eyes and hair color stay as you set them, and every feature can be changed on the next page.</small>`}
  <p class="m" style="margin-top:26px">Next you will design your look, set your beliefs and choose where to run. The portrait on the right updates as you go.</p>`;
 if(s==1){const T=MN.tab,tabs=["Face","Hair","Attire","Backdrop"];
  return`<h2>Your look</h2><p class="lede">Design the face voters will see. It is yours for the whole career.</p>
  <div style="display:flex;gap:10px;margin-bottom:14px"><button onclick="ngRand()">${ic("star",14)} Randomize</button><button class="s" onclick="ngReset()">Reset</button></div>
  <div class="tabs2" role="tablist">${tabs.map(t=>`<button role="tab" class="${t==T?"on":""}" data-k="tab${t}" onclick="ngTab('${t}')">${t}</button>`).join("")}</div>
  ${T=="Face"?`${fl("Skin tone")}${sws("sk",8,a.sk)}${fl("Face shape")}${wzOpts("face",LK.faces,a.face)}${fl("Eyes")}${wzOpts("eyes",LK.eyes,a.eyes)}${fl("Eye color")}${sws("eyeC",6,a.eyeC)}${fl("Eyebrows")}${wzOpts("brows",LK.brows,a.brows)}${fl("Nose")}${wzOpts("nose",LK.noses,a.nose)}${fl("Expression")}${wzOpts("mouth",LK.mouths,a.mouth)}`:
   T=="Hair"?`${fl("Hairstyle")}${wzOpts("hair",LK.hairs,a.hair)}${fl("Hair color")}${sws("hairC",10,a.hairC)}${fl("Facial hair")}${wzOpts("facial",LK.facial,a.facial)}${fl("How early you go gray")}<input type="range" min="0" max="100" value="${Math.round(a.gr*100)}" style="width:100%;--p:${a.gr*100}%" data-k="gr" oninput="NG.app.gr=this.value/100;this.style.setProperty('--p',this.value+'%');pvUp()"><div class="poles" style="display:flex;justify-content:space-between;color:#8493a8;font-size:12px"><span>Late</span><span>Early</span></div>`:
   T=="Attire"?`${fl("Clothing")}${wzOpts("cloth",LK.clothes,a.cloth)}${fl("Clothing color")}${sws("clothC",10,a.clothC)}${fl("Glasses")}${wzOpts("glasses",LK.glasses,a.glasses)}${fl("Accessory")}${wzOpts("acc",LK.accs,a.acc)}`:
   `${fl("Portrait backdrop")}${wzOpts("bg",LK.bgs,a.bg)}<p class="m" style="margin-top:14px">The backdrop appears on your portrait in dossiers, ballots and news.</p>`}`}
if(s==2){const pa=NG.pa,themes=[["Economy",[0,1,2,12]],["Society",[3,4,5,6,7,8]],["Nation",[9,10,11,13]]];
  return`<h2>What do you believe?</h2><p class="lede">Your positions decide how colleagues vote on your bills, which groups trust you on day one, and where you sit in your party. Start from an identity, then choose the statement that best represents your position on each issue. You can see all five alternatives before choosing.</p>
  ${fl("Party")}<div class="fgrid g3">${[["D","Democratic Party","Democratic primaries, caucus and leadership."],["R","Republican Party","Republican primaries, caucus and leadership."],["I","Independent","Your own label and no primary or party machine; you caucus with a party in the legislature."]].map(x=>`<button class="opt${pa==x[0]?" on":""}" data-g="pa" data-v="${x[0]}" onclick="ngParty('${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}</div>
  ${pa=="I"?`${fl("You caucus with")}<div class="chips2">${[["D","Democrats"],["R","Republicans"]].map(x=>`<button class="cp${NG.cp==x[0]?" on":""}" onclick="ngCp('${x[0]}')">${x[1]}</button>`).join("")}</div><small class="m" style="display:block;margin-top:6px">Committees, leadership and whips follow your caucus; voters see you as an independent.</small>`:""}
  ${fl("Political identity")}<div class="fgrid g3">${IDN[pa].map(x=>`<button class="opt${NG.idn==x[0]?" on":""}" data-g="idn" data-v="${x[0]}" onclick="ngIdn('${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}<button class="opt${NG.idn=="custom"?" on":""}" data-g="idn" data-v="custom" onclick="NG.idn='custom';stpUp()"><b>Your own mix</b><small>Change any stance below.</small></button></div>
  ${themes.map(t=>`${fl(t[0])}<div class="fgrid g2">${t[1].map(i=>`<div class="pol"><div class="pt2"><b>${POL[i][1]}</b></div><small>${esc(POL[i][2])}</small><div class="stance-options" role="radiogroup" aria-label="${esc(POL[i][1])}">${[-2,-1,0,1,2].map(v=>`<button type="button" class="stance-option${NG.pos[i]==v?" on":""}" role="radio" aria-checked="${NG.pos[i]==v}" tabindex="${NG.pos[i]==v?0:-1}" data-g="pol${i}" data-v="${v}" onclick="ngPol(${i},${v})" onkeydown="ngPolKey(event,${i},${v})">${esc(POL[i][3][stanceOf(v)])}</button>`).join("")}</div><div class="pl" id="pl-${i}">${esc(POL[i][3][stanceOf(NG.pos[i])])}</div></div>`).join("")}</div>`).join("")}
  ${fl("Political style")}<div class="fgrid g3">${STYL.map(x=>`<button class="opt${NG.sty==x[3]?" on":""}" data-g="sty" data-v="${x[3]}" onclick="ngSty(${x[3]})"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}</div>
  <div id="bsum" style="margin-top:16px">${bsumH()}</div>`}
 if(s==3){return`<h2>Where did you come from?</h2><p class="lede">Your working life before politics gives you credibility, allies and a field you know cold.</p>
  <div class="fgrid g2">${BGS.map(b=>careerBackground(b,NG.age)).map(b=>`<button class="opt${b.id==NG.bg?" on":""}" data-g="bg" data-v="${b.id}" onclick="ngBg('${b.id}')"><b>${b.n}</b><small>${b.d}</small><small style="color:#c9a24e">Allies: ${Object.entries(b.g).map(x=>GROUPS.find(y=>y[0]==x[0])[1]).join(", ")} · Expertise: ${CATS[b.x]}</small></button>`).join("")}</div>
  ${fl("Campaign platform: up to three promises <span id='pri-n' style='letter-spacing:0;color:#8493a8;text-transform:none'>"+NG.pri.length+" of 3 chosen</span>")}<div class="chips2 rp-promises" role="group" aria-label="Campaign promises">${Object.keys(CATS).map(k=>`<button class="cp${NG.pri.includes(k)?" on":""}" data-g="pri" aria-pressed="${NG.pri.includes(k)}" data-v="${k}" onclick="ngPri('${k}')">${CATS[k][0].toUpperCase()+CATS[k].slice(1)}</button>`).join("")}<span id="platform-limit" role="status" aria-atomic="true"></span></div><small class="m" style="display:block;margin-top:8px">A new background adds its specialty only if a slot is open. Your platform is a promise. Delivering on it wins trust; ignoring it is remembered by voters and rivals.</small>`}
 if(s==4)return conH();
 return sumH()}
function conH(){const row=RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==NG.st)||RAW.split(",")[0].split(":"),pop=+row[1],ln=+row[2],N=SIZES[NG.st],u=URB[NG.st]||70,w=dkw(u/100),T=w.reduce((a,b)=>a+b,0),ec=ngEcon(NG.st),
  home=(effP()=="D")==(ln>0),opp=effP()=="D"?"Republican":"Democratic";
 return`<h2>Where will you serve?</h2><p class="lede">Choose a state and how your career begins. Every start is a real path with its own early game.</p>
${fl("How does your career begin?")}<div class="fgrid g3">${STARTS.map(x=>`<button class="opt${NG.start==x[0]?" on":""}" ${x[0]==="office"&&NG.age<MINAGE.seat?'disabled title="Available at age 21"':""} data-g="start" data-v="${x[0]}" onclick="ngStart('${x[0]}')"><b>${x[1]}</b><small>${x[0]==="office"&&NG.age<MINAGE.seat?"You can hold this seat from age 21.":x[2]}</small></button>`).join("")}</div>
 <div class="fgrid" style="grid-template-columns:minmax(240px,340px) minmax(0,1fr);align-items:start"><div><div class="c" style="margin:0;padding:10px">${usMap({fill:id=>col(((RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==id)||[0,0,0])[2]),"lean"),sel:NG.st,click:"ngState",labels:false,tip:id=>sn(id)})}</div>
  <select id="ng-st" style="width:100%;margin-top:10px" onchange="ngState(this.value)" aria-label="State">${RAW.split(",").map(a=>a.split(":")[0]).sort((a,b)=>sn(a).localeCompare(sn(b))).map(id=>`<option value="${id}"${id==NG.st?" selected":""}>${sn(id)}</option>`).join("")}</select>${republicBattlegrounds()}</div>
 <div><h3 style="margin:0 0 4px;font-size:26px">${sn(NG.st)}</h3><div class="stat3"><div><small>People</small><b>${pop}M</b></div><div><small>Leans</small><b data-lean="${ln===0?"even":ln>0?"D":"R"}">${ln===0?"Even":(ln>0?"D +":"R +")+Math.abs(ln).toFixed(1)}</b></div><div><small>Urban</small><b>${u}%</b></div><div><small>Legislature</small><b>${NG.st=="NE"?"Unicameral":N[0]+" seats"}</b></div></div>
 ${fl("The state economy")}<p class="m" style="margin:0">${ec.ind.map(x=>`${x[0]} (${Math.round(x[1]*100)}% of jobs)`).join(", ")}. Unemployment ${(+ec.u).toFixed(1)}%, poverty about ${Math.round(+ec.pov)}%.</p>
 ${fl("Where its people live")}<div class="mix">${DK.map((k,i)=>`<div class="rw"><span>${k.n}</span><div class="bar2"><i style="width:${Math.round(w[i]/T*100)}%;background:${k.off>=10?"#5d8fd4":k.off<=-8?"#d0605a":"#9a8ac4"}"></i></div><b>${Math.round(w[i]/T*100)}%</b></div>`).join("")}</div></div></div>
 ${fl(NG.start=="office"?"Your seat":"Your home district")}<div class="fgrid g3">${[["safe","Safe seat","Your party wins here comfortably. The work is in the chamber, not on the doorstep."],["comp","Competitive","A genuine contest every two years. Every vote and every promise matters."],["up","Uphill","The district leans the other way. Hard to hold, and a win means something."]].map(x=>`<button class="opt${NG.se==x[0]?" on":""}" data-g="se" data-v="${x[0]}" onclick="ngSeat('${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}</div>
 <p class="m" style="margin-top:10px">${home?"The state leans your way, so most districts are friendly.":`The state leans ${opp}, so even a “safe” seat is a smaller margin than it sounds.`} The exact district — its neighborhoods, economy and concerns — is drawn when your career starts; you will see its full profile in your office.</p>`}
function sumH(){const bg=BGS.find(b=>b.id==NG.bg)||BGS[0],ix=ixOf(NG.pos),row=RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==NG.st)||["OH",11,0],N=SIZES[NG.st],g=grpOf(NG.pos);
 return`<h2>Your candidate file</h2><p class="lede">Check the file below. When you begin, the quarters start to move.</p>
 <div class="dossier"><div class="stamp">Confidential</div><div>${ngPort(150,0,1)}</div><div><h3>${esc(NG.nm.trim()||"You")}</h3><div class="m">${partyLab()} · ${NG.pa=="I"?wzFac(effP(),ix,NG.pa):"Caucus you would join: "+wzFac(effP(),ix,NG.pa)} · age ${NG.age}</div>
 <div class="kk">Before politics</div><p style="margin:0">${esc(bg.n)}. ${esc(bg.d)}</p>
 <div class="kk">Beliefs</div><ul class="wz-beliefs" style="margin:0;padding-left:18px">${posBrief(NG.pos,5).map(t=>{const i=String(t).indexOf(": ");return i>0?`<li><b>${esc(String(t).slice(0,i))}</b>: ${esc(String(t).slice(i+2))}</li>`:`<li>${esc(t)}</li>`}).join("")}<li><b>style</b>: ${STYL.find(x=>x[3]==NG.sty)[1].toLowerCase()}</li></ul>
 <div class="kk">Platform</div><p style="margin:0">${NG.pri.length?NG.pri.map(k=>CATS[k]).join(", "):"No promises made."}</p>
 <div class="kk">${NG.start=="office"?"First office":"Where you start"}</div><p style="margin:0">${NG.start=="office"?`${NG.st=="NE"?"State senator in the unicameral Legislature":"Member of the "+N[0]+"-seat State House"} of <b>${sn(NG.st)}</b>, in a ${{safe:"safe",comp:"competitive",up:"uphill"}[NG.se]} seat.`:`${NG.start=="citizen"?"A private citizen":"A community organizer"} in <b>${sn(NG.st)}</b>, living in a ${{safe:"safe",comp:"competitive",up:"uphill"}[NG.se]} district for your party. You hold no office yet and must earn a place on the ballot.`}</p></div></div>
 ${fl("World seed (optional)")}<input id="ng-sd" value="${esc(NG.sd)}" placeholder="Same seed, same world" size="20" maxlength="9" oninput="NG.sd=this.value.replace(/[^0-9]/g,'');this.value=NG.sd" inputmode="numeric"><small class="m" style="margin-left:10px">A number. Share it to replay the same world.</small>`}
function navH(){const s=MN.step,ok=pfOn()?(ngHasPortrait()&&(s===0||!!NG.nm.trim())):!!NG.nm.trim();return`<button class="s" onclick="${s?"wzGo(-1)":"mnGo('main')"}">${s?"← Back":"← Menu"}</button><span class="sp"></span><small>Step ${s+1} of ${WST.length}</small>${s<WST.length-1?`<button id="wnext" onclick="wzGo(1)"${ok?"":" disabled"}>Continue →</button>`:`<button class="big" id="wnext" onclick="wzBegin()"${ok?"":" disabled"}>Begin your career</button>`}`}
function wzAllowed(n){if(pfOn()){if(n>0&&!ngHasPortrait())return 0;if(n>1&&!NG.nm.trim())return 1}else if(n>0&&!NG.nm.trim())return 0;return n}
function wzGo(d){MN.wip=1;const n=MN.step+d;if(n<0||n>=WST.length)return;wzSet(n)}
function wzSet(n){MN.step=wzAllowed(n);render()}
const partyLab=()=>NG.pa=="I"?"Independent":NG.pa=="D"?"Democrat":"Republican";
function cfgOf(){const pos=NG.pos.slice();return{start:NG.start||"office",st:NG.st,pt:effP(),aff:NG.pa=="I"?"I":"",sd:NG.sd,se:NG.se,nm:NG.nm,ix:ixOf(pos),bg:NG.bg,app:{...NG.app,...(pfOn()?{pid:(ngMe(),NG.app.pid)}:{})},age:NG.age,pos,idn:NG.idn,pri:NG.pri.slice(),grp:grpOf(pos),loy:-NG.sty*.12,rsk:NG.sty*.12}}
// starting a career never silently replaces a running one: the player is asked, and can save it first
function wzBegin(ok){if(wzAllowed(WST.length-1)!==WST.length-1){MN.step=wzAllowed(WST.length-1);render();return}if(G&&ok!==1){MN.on=1;MN.v="ask";MN.ask="replace";render();return}
 try{localStorage.setItem("rpsLast",JSON.stringify({...NG,app0:null}))}catch(e){}
 MN.on=0;MN.v="main";MN.step=0;MN.wip=0;newGame(cfgOf())}
function lastCfg(){try{return JSON.parse(localStorage.getItem("rpsLast")||"null")}catch(e){return null}}
function startFresh(){if(typeof p102Ensure==="function")p102Ensure(true);NG=NGD();MN.step=0;MN.tab="Face";MN.wip=0;mnGo("new")}
function startReuse(){if(typeof p102Ensure==="function")p102Ensure(true);const o=lastCfg();if(!o)return startFresh();NG=Object.assign(NGD(),o,{sd:""});NG.app0={...NG.app};if(pfOn()&&pfIdx().has(NG.app.pid)){NG.pl=1;NG.pgp=Math.floor(PFL.findIndex(e=>e.i===NG.app.pid)/PF_PAGE)}NG.seed0=o.seed0||NG.seed0;MN.step=0;MN.tab="Face";MN.wip=1;mnGo("new")}
function mnNew(){if(lastCfg())mnGo("newchoice");else startFresh()}
function newChoiceH(){const o=lastCfg();return`<div class="mn"><button class="s back" onclick="mnGo('main')">← Back</button><div class="pane" style="width:min(760px,94vw)"><h2>New career</h2><p class="m">Start from a blank page, or begin again from the character you created last time.</p>
 <div class="fgrid g2" style="margin-top:18px"><button class="opt" onclick="startFresh()" style="align-items:center;text-align:center;padding:26px 18px"><div style="font-size:42px;color:#c9a24e">✦</div><b style="font-size:20px">Create a new character</b><small>A new face, a blank name and default beliefs.</small></button>
 <button class="opt" onclick="startReuse()" style="align-items:center;text-align:center;padding:26px 18px">${o?metaPort({app:o.app,age:o.age,nm:o.nm,p:o.cp||o.pa},76):""}<b style="font-size:20px">Reuse ${esc(o&&o.nm||"last character")}</b><small>Everything from your last setup, ready to change.</small></button></div></div></div>`}
// confirmation screens for anything that would replace the career in progress
function proceed(){MN.saveError="";const a=MN.ask;if(a=="replace")wzBegin(1);else if(a=="load")mnLoad(MN.arg,1);else if(a=="imp")impDo()}
// CH88: the prompt may remain open while another tab saves. Re-check the exact displayed
// slot; never choose a replacement destination silently. An orphan metadata record is occupied.
function askSlotEmpty(k){if(!["1","2","3"].includes(k)||(MN.ask==="load"&&String(MN.arg)===k))return false;
 try{if(typeof SB!=="undefined"&&SB.enabled&&(!SB.ready||SB.metas[k]!==null))return false;
 return localStorage.getItem("rps"+k)===null&&localStorage.getItem("rpm"+k)===null}catch(e){return false}}
function askSave(k){if(!G||MN.v!=="ask"||!askSlotEmpty(k)){MN.saveError=msg="That slot is no longer available. Nothing was overwritten. Review the updated choices, export your career, or cancel.";render();return}
 if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserThenProceed(k);
 if(sv(k,1))proceed();else{MN.saveError=msg="Save failed. Your current career has been kept. Cancel and export a file before continuing.";render()}}
function askCancel(){MN.saveError="";MN.v=MN.ask=="replace"?"new":MN.ask=="load"||MN.ask=="imp"?"load":"main";MN.ask=null;MN.txt=null;render()}
function askH(){if(!G)return mainH();const m=G.me,k=["1","2","3"].find(askSlotEmpty),what=MN.ask=="replace"?"Begin a new career":MN.ask=="imp"?"Import this file":"Load that save";
 return`<div class="mn"><div class="pane" style="width:min(640px,94vw)"><h2>Replace your current career?</h2><div class="slotc" style="margin-top:14px">${portrait(m,46)}<div class="t"><b>${esc(m.nm)}</b><small class="m">${esc(OFF())} · ${sn(G.home)} · ${dt()}</small></div></div>
 ${MN.saveError?`<p role="alert">${esc(MN.saveError)}</p>`:""}
 <p style="margin-top:14px">${what} and this career goes away. Autosave slot A is overwritten the next time a quarter passes, so anything since then is lost unless you save it now.</p>
 <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">${k?`<button onclick="askSave('${k}')">Save this career to Slot ${k}, then continue</button>`:`<p role="status">No empty manual save slot is available. Existing archives will not be overwritten from this prompt. Export a file copy, cancel to manage the archive, or continue without saving.</p>`}<button class="s" onclick="exportSave()">Export this career to file</button><button class="s" onclick="proceed()">${what} without saving</button><button class="s" onclick="askCancel()">Cancel: keep my career</button></div></div></div>`}
function impPick(inp){importSave(inp)}
function impDo(){
 const desktop=typeof SB!=="undefined"&&SB.enabled;
 const fresh=desktop&&!G&&saveBrowserFreshArchive();
 MN.importError="";
 const imported=loadText(MN.txt);
 if(imported){
  if(desktop)SBUnsavedImports.add(G);
  MN.on=0;tab="Office";PRO=null;msg="Imported "+MN.fname+".";
 }else{
  MN.on=1;MN.v="load";MN.importError=msg||"That save could not be read; your current game is untouched.";
 }
 MN.txt=null;MN.ask=null;MN.fname=null;render();
 if(imported&&fresh)saveBrowserImportedCareer();
}
function wzH(){return`<div class="wz"><aside class="steps"><div class="brand" style="border:0">${sealSvg()}<div><h1>Republic</h1><small>New career</small></div></div>${(pfOn()?["Portrait","Identity","Beliefs","Background","Constituency","Summary"]:WST).map((t,i)=>`<button class="stp-i${i==MN.step?" on":""}${i<MN.step?" ok":""}" onclick="wzSet(${i})"><i>${i<MN.step?"✓":i+1}</i><span>${t}</span></button>`).join("")}</aside>
 <div class="main" id="stp">${stepH()}</div><aside class="pv" id="pv">${pvH()}</aside><div class="nav" id="wnav">${navH()}</div></div>`}
// ---- main menu, load, settings
function slotMeta(k){if(typeof SB!=="undefined"&&SB.enabled)return SB.metas[String(k)]||null;const raw=localStorage.getItem("rps"+k);if(raw==null)return null;let m=null;try{m=JSON.parse(localStorage.getItem("rpm"+k)||"null")}catch(e){}
 if(!m){const t=unpackText(raw);if(t==null)return{bad:1};m=saveMetaFrom(t,null);if(m.bad)return m}return m}
function saveMetaFrom(raw,m){if(!m){try{const g=JSON.parse(raw).G,me=g.me||g.leg.find(x=>x.P),q=g.n.q;m={nm:me.nm,off:OFFN(g),home:g.home,when:"Q"+(q%4+1)+" "+(2027+Math.floor(q/4)),p:me.p,app:me.app||null,age:me.age0!=null?me.age0+Math.floor(q/4):null,ap:null}}catch(e){return{bad:1}}}return m}
function metaOf(){
 const m=G.me,meta={nm:m.nm,off:OFF(),home:G.home,when:dt(),p:m.p,app:m.app||null,age:ageFor(m),ap:appr(),ts:Date.now()};
 if(typeof SB!=="undefined"&&SB.enabled){
  // Reserve order before the worker runs. Only committed metadata is
  // visible to Continue. Keep the real timestamp for the archive label.
  let previous=SB.lastOrder||0;
  for(const slot of Object.values(SB.metas)){
   if(slot&&!slot.bad)previous=Math.max(previous,desktopSaveOrder(slot));
  }
  // Saves from another tab may be in different slots, so this tab's archive labels cannot order them.
  // A shared counter in localStorage puts every committed slot in request order even at the same millisecond.
  try{const shared=Number(localStorage.getItem("rpOrderSeq"));if(Number.isFinite(shared))previous=Math.max(previous,shared)}catch(e){}
  SB.lastOrder=Math.max(meta.ts,previous+1);
  if(SB.lastOrder>meta.ts)meta.continueOrder=SB.lastOrder;
  try{localStorage.setItem("rpOrderSeq",String(SB.lastOrder))}catch(e){}
 }
 return meta;
}
function desktopSaveOrder(meta){
 const ts=Number.isSafeInteger(meta.ts)?meta.ts:0;
 return Number.isSafeInteger(meta.continueOrder)&&meta.continueOrder>ts?meta.continueOrder:ts;
}
function metaPort(m,sz){return portrait({id:0,P:1,app:m.app,agx:m.age||45,p:m.p,nm:m.nm},sz)}
function slotC(k,btn){const m=slotMeta(k),lab=k=="A"?"Autosave":"Slot "+k;if(!m)return`<div class="slotc empty"><div class="t"><b>${lab}</b><small class="m">Empty</small></div>${G?btn:""}</div>`;if(m.bad){const own=!(typeof SB!=="undefined"&&SB.enabled);return`<div class="slotc"><div class="t"><b>${lab}</b><small class="m">This save could not be read.${own&&G?" Saving here replaces it.":""}</small></div>${own&&G?btn:""}</div>`}
 return`<div class="slotc">${metaPort(m,46)}<div class="t"><b>${esc(m.nm)}</b><small class="m">${esc(m.off||"")} · ${sn(m.home)} · ${esc(m.when||"")}${m.ap!=null?" · "+m.ap+"% approval":""}</small><small class="m" style="display:block">${lab}${m.ts?" · saved "+new Date(m.ts).toLocaleDateString():""}</small></div>${btn}</div>`}
const mnGo=v=>{MN.importError="";MN.on=1;MN.v=v;render();if(v==="load"&&!G&&typeof SB!=="undefined"&&SB.enabled)return saveBrowserRefreshArchive()};
function mnClose(){MN.saveError="";if(G){MN.on=0}else MN.v="main";render()}
function mnLoad(k,ok){if(G&&ok!==1){MN.v="ask";MN.ask="load";MN.arg=k;render();return}if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserLoad(k);const raw=slotRaw(k);if(raw==null){msg="That slot is empty.";render();return}const t=unpackText(raw);if(t==null){msg="That save could not be read; your current game is untouched.";render();return}if(loadText(t)){MN.on=0;tab="Office";PRO=null;msg="Loaded "+(k=="A"?"autosave":"slot "+k)+"."}render()}
function mnExit(){if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserExit();if(G){if(!sv("A",1)){msg="Save failed. Your career remains open.";render();return false}G=null}MN.on=1;MN.v="bye";render();return true}
function bestSlot(){
 const desktop=typeof SB!=="undefined"&&SB.enabled;
 let best=null,latest=0;
 for(const k of ["A","1","2","3"]){
  const m=slotMeta(k);
  if(!m||m.bad)continue;
  const order=desktop?desktopSaveOrder(m):(m.ts||0);
  if(!best||order>latest){best=[k,m];latest=order}
 }
 return best;
}
const mbtn=(ico,t,sub,on,cls)=>`<button class="${cls||"s"} menu-action" onclick="${on}"><span class="menu-action-icon">${ic(ico,22)}</span><span class="menu-action-copy">${t}${sub?`<small>${sub}</small>`:""}</span><span class="menu-chevron" aria-hidden="true">›</span></button>`;
function mainH(){const b=bestSlot();
 return`<div class="mn mn-title" role="main">${scenePaintH("legislative-office","sky menu-paint")}<div class="title-frame" aria-hidden="true"></div><div class="box"><div class="title-identity"><div class="title-kicker">The American political experience</div><svg class="seal" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="none" stroke="#c9a24e" stroke-width="1.600"/><circle cx="20" cy="20" r="14" fill="#151d28" stroke="#c9a24e" stroke-width=".8"/><path d="M20 9l2.700 6.500 7 .6-5.300 4.600 1.600 6.900L20 24l-6 3.600 1.600-6.900-5.300-4.600 7-.6z" fill="#c9a24e"/></svg><h1>Republic</h1><div class="title-rule" aria-hidden="true"><i></i><span>✦</span><i></i></div><div class="tag-l">Power is earned. Every choice leaves a record.</div><p class="m title-description">Begin as a citizen, build a coalition, serve in the legislature and shape the nation. Your promises, alliances and decisions become part of its history.</p><div class="title-chapters" role="group" aria-label="Political career possibilities"><span>Citizen</span><i></i><span>Legislator</span><i></i><span>National leader</span></div></div>
 <div class="menu"><div class="menu-section-title"><small>Republic</small><h2>Your political career</h2></div>${G?mbtn("office","Resume career",esc(G.me.nm)+" · "+esc(OFF())+" · "+dt(),"mnClose()","")+mbtn("save","Save game","Slots A, 1, 2 and 3","mnGo('load')"):b?mbtn("office","Continue",esc(b[1].nm)+" · "+esc(b[1].off||"")+" · "+esc(b[1].when||""),(typeof SB!=="undefined"&&SB.enabled?"saveBrowserContinue()":"mnLoad('"+b[0]+"')"),""):""}
 ${(MN.wip?mbtn("quill","Resume character creation",esc(NG.nm||"Unnamed character")+" · step "+(MN.step+1)+" of 6","mnGo('new')","s"):"")+mbtn("flag","New career","Create a character and enter politics","mnNew()",G||b?"s":"")}${mbtn("laws","Load career","Slots, autosave and save files","mnGo('load')")}${mbtn("fire","Settings","Display, accessibility, notifications, shortcuts","mnGo('set')")}${G?mbtn("save","Save and quit","Saves your career and ends the session","mnExit()"):mbtn("clock","Exit","Saves your career and says goodbye","mnExit()")}</div></div><div class="ver">Political sandbox <span aria-hidden="true">·</span> Offline career simulation</div></div>`}
function byeH(){return`<div class="mn"><div class="box" style="grid-template-columns:1fr;text-align:center;justify-items:center"><div><h1 style="font-size:clamp(30px,4vw,52px)">Until next time</h1><div class="tag-l">Your career has been saved. You can close this tab.</div><button class="big" onclick="mnGo('main')">Return to the menu</button></div></div></div>`}
function loadH(){return`<div class="mn" role="main"><button class="s back" onclick="mnGo('main')">← Back</button><div class="pane menu-pane"><div class="pane-eyebrow">Career archive</div><h2>Load career</h2><p class="m">Saves live in this browser. Export a file to keep or move a career; imports keep your character’s look.</p>
 ${["A","1","2","3"].map(k=>slotC(k,`<span style="display:flex;gap:8px">${G?`<button class="s" id="career-save-${k}" onclick="sv('${k}')">Save here</button>`:""}<button onclick="mnLoad('${k}')" ${slotMeta(k)&&!slotMeta(k).bad?"":"disabled"}>Load</button></span>`)).join("")}
 <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">${G?`<button class="s" onclick="exportSave()">Export career to file</button>`:""}<button class="s" onclick="$('imp').click()">Import save file</button><input id="imp" type="file" accept=".json,application/json" hidden onchange="impPick(this)"></div><small class="m" role="status" style="display:block;margin-top:10px">${esc(MN.importError||msg)}</small></div></div>`}
const setRow=(t,sub,ctl)=>`<div class="setr"><div><b>${t}</b><small>${sub}</small></div><div class="ctl">${ctl.replace('role="switch"','role="switch" aria-label="'+esc(t)+'"')}</div></div>`;
const swc=(on,fn)=>`<button class="sw2${on?" on":""}" role="switch" aria-checked="${!!on}" onclick="${fn}"></button>`;
const SHORT=[["1 – 9, 0","Open a screen in rail order (Office, Stories, People, Elections, Chamber, Drafting, Laws, Executive, Courts, Justice)"],["[  ]","Previous or next screen"],["N","Advance one quarter"],["Y","Advance one year"],["M","Save &amp; Load"],["H or ?","How to Play (opens the guide for the current screen)"],[",","Settings"],["F","Toggle fullscreen"],["Esc","Close a panel, or open the game menu"]];
function setH(){return`<div class="mn"><button class="s back" onclick="mnClose()">← Back</button><div class="pane menu-pane settings-pane"><div class="pane-eyebrow">Preferences</div><h2>Settings</h2><p class="m">Saved in this browser. Changes apply immediately.</p>
 <h3 class="settings-group">Display and readability</h3>${setRow("Interface scale","Makes everything larger or smaller. Try 125% on high-resolution screens.",`<input type="range" min="75" max="150" step="5" value="${ST.sc}" style="--p:${(ST.sc-75)/75*100}%" aria-label="Interface scale" oninput="stRange('sc',this)"><b id="sv-sc" style="min-width:48px">${ST.sc}%</b>`)}
 ${setRow("Fit large screens","On screens wider than 1920 pixels, enlarge the interface automatically so text stays comfortable.",swc(ST.au,"stSet('au',"+(ST.au?0:1)+")"))}
 ${setRow("Text size","Scales text on top of the interface scale.",`<input type="range" min="85" max="140" step="5" value="${ST.ts}" style="--p:${(ST.ts-85)/55*100}%" aria-label="Text size" oninput="stRange('ts',this)"><b id="sv-ts" style="min-width:48px">${ST.ts}%</b>`)}
 ${setRow("Animations","Interface transitions and subtle visual effects.",swc(ST.fx,"stSet('fx',"+(ST.fx?0:1)+")"))}

 ${setRow("Reduce motion","Turns off all animation and transitions, whatever the setting above.",swc(ST.rm,"stSet('rm',"+(ST.rm?0:1)+")"))}
 ${setRow("Fullscreen","Fill the whole screen (the F key does the same).",`<button class="s" onclick="fsToggle()">Toggle fullscreen</button>`)}
 ${setRow("Legislature (preview)","Choose a chamber layout. Original restores the standard view.",`<select id="leg-layout" aria-label="Legislature layout" onchange="stSet('lg',Number(this.value))">${["Original","M1 · Division Floor","M2 · Order Paper","A · Institutional Chamber","B · Floor Operations"].map((s,i)=>`<option value="${i}" ${ST.lg===i?"selected":""}>${s}</option>`).join("")}</select>`)}
 ${setRow("National screens (preview)","Redraw Nation, Economy, Energy, Justice and History. Original restores the standard screens at once.",`<select id="nat-view" aria-label="National screens" onchange="stSet('nat',Number(this.value))">${["Original","A · Atlas, ledger, pipeline, timeline","B · As A, with an equal-area tile map"].map((s,i)=>`<option value="${i}" ${ST.nat===i?"selected":""}>${s}</option>`).join("")}</select>`)}
 ${setRow("Elections screen (comparison build)","Redraw the Elections tab as a race board, a ballot-style standings sheet or a terrain desk. Original restores the standard screen at once.",`<select id="elx-view" aria-label="Elections screen" onchange="stSet('elx',Number(this.value))">${RKN.map((s,i)=>`<option value="${i}" ${ST.elx===i?"selected":""}>${s}</option>`).join("")}</select>`)}
 ${setRow("Office screen (comparison build)","Redraw the Office tab as a triage desk, a day sheet or an authority board. Original restores the standard screen at once.",`<select id="ofx-view" aria-label="Office screen" onchange="stSet('ofx',Number(this.value))">${DKN.map((s,i)=>`<option value="${i}" ${ST.ofx===i?"selected":""}>${s}</option>`).join("")}</select>`)}
 ${setRow("Executive desk (preview)","Draw the Executive tab with the new desk design. The current screen stays the default; switch this off to return to it immediately.",swc(ST.ex2,"stSet('ex2',"+(ST.ex2?0:1)+")"))}
 ${setRow("Opening screen designs (preview)","Show the A, B and C opening-screen switches and the Designs page at the top of the title and character screens. Off by default; the game does not need them.",swc(ST.dsg,"stSet('dsg',"+(ST.dsg?0:1)+")")+(ST.dsg?`<button class="s" style="margin-left:10px" onclick="Preview.open()">Open Designs</button>`:""))}
 <h3 class="settings-group">Gameplay and notifications</h3>${setRow("Pop-up notices","Show short notices in the corner after actions.",swc(ST.toast,"stSet('toast',"+(ST.toast?0:1)+")"))}
 ${setRow("Stop advancing time for","Multi-quarter advances always stop for votes, hearings and elections. Choose how much else interrupts you.",`<select aria-label="Interruptions" onchange="stSet('nt',this.value)"><option value="urgent"${ST.nt=="urgent"?" selected":""}>Only urgent matters</option><option value="all"${ST.nt=="all"?" selected":""}>Any new inbox item</option></select>`)}
 ${setRow("Audio","Republic has no sound yet, so there is nothing to adjust.",`<small>Not available</small>`)}
 <h3 style="margin:24px 0 4px">Keyboard shortcuts</h3>${SHORT.map(s=>`<div class="setr" style="padding:8px 0"><div><small style="color:var(--tx)">${s[1]}</small></div><div class="ctl" style="min-width:0">${s[0].split(" ").map(k=>/^(or|–)$/.test(k)?k:`<span class="kbd">${k}</span>`).join(" ")}</div></div>`).join("")}</div></div>`}
function menuScreen(){const v=MN.v;return v=="ask"?askH():v=="newchoice"?newChoiceH():v=="new"?wzH():v=="load"?loadH():v=="set"?setH():v=="bye"?byeH():mainH()}
// ---- keyboard shortcuts
// Tab stays inside an open dialog; Shift+Tab from its first control wraps to its last.
function dwTrap(e){const dr=hasDom()&&document.querySelector(MODAL);if(!dr||e.key!="Tab")return false;
 const F=Array.from(dr.querySelectorAll('button,[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')).filter(x=>!x.disabled&&x.offsetParent!==null);if(!F.length)return false;
 const f=F[0],l=F[F.length-1],a=document.activeElement,out=!dr.contains(a);
 if(out||(e.shiftKey&&a===f)||(!e.shiftKey&&a===l)){e.preventDefault();(e.shiftKey&&!out?l:f).focus();return true}return false}
function onKey(e){if(typeof SB!=="undefined"&&SB.enabled&&SB.busy){e.preventDefault();return}if(dwTrap(e))return;if(e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target,tn=t&&t.tagName,typing=tn=="INPUT"&&!/^(range|checkbox|radio|button)$/.test(t.type)||tn=="TEXTAREA"||tn=="SELECT";
 // CH98: dismiss the focused Poll Watch tooltip before the game menu.
 if(e.key=="Escape"&&typeof document!=="undefined"&&document.documentElement.dataset.ch98==="1"&&!MN.on&&PRO==null&&!HLP&&!MNU){const el=t?.closest?.('main.view[data-screen="News"] .pwc[data-t]'),tip=document.getElementById("tip");if(el&&tip?.getAttribute("aria-hidden")==="false"&&tip.textContent===el.getAttribute("data-t")){e.preventDefault();if(typeof tipHide==="function")tipHide();return}}
 if(e.key=="Escape"&&typeof document!=="undefined"&&document.documentElement.dataset.ch95&&t?.closest?.('main.view[data-screen="Office"] .hp')&&document.getElementById("tip")?.getAttribute("aria-hidden")==="false"){e.preventDefault();if(typeof tipHide==="function")tipHide();return}
 if(e.key=="Escape"){if(MN.on){if(MN.v=="new")mnGo("main");else if(MN.v!="main")mnClose();else if(G)mnClose();return}if(G){if(PRO!=null||HLP||MNU)closeDw();else mnGo("main")}return}
 if(hasDom()&&document.querySelector(MODAL))return;
 if(typing||MN.on||!G)return;const k=e.key,i="1234567890".indexOf(k);
 if(i>=0&&i<TABS.length){tab=TABS[i][0];PRO=null;render();return}
 if(k=="["||k=="]"){const j=Math.max(0,TABS.findIndex(x=>x[0]==tab)),n=(j+(k=="]"?1:-1)+TABS.length)%TABS.length;tab=TABS[n][0];PRO=null;render();return}
 if(k=="n"||k=="N"){nq(1);return}if(k=="y"||k=="Y"){nq(4);return}if(k=="m"||k=="M"){MNU=1;PRO=null;HLP=0;render();return}if(k=="h"||k=="H"||k=="?"){openGuide();return}if(k==","){mnGo("set");return}if(k=="f"||k=="F"){fsToggle()}}

// ---- scene banners: each major screen opens with its own atmosphere (procedural art, no assets)
// Presentation only: the office reflects the actual officeholder and existing live game values.
function officeCommandH(ni=openI().length){const me=G.me,off=G.off,role=OFF(),room=off===2?"The White House":off===1?"Governor’s office":off===4?"House of Representatives":off===5?"United States Senate":off===3?"State Senate":off===0?"State legislature":me.cit===2?"Community organizing":"Your political journey",kind=off<0?"career":off===1||off===2?"ceremony":"office";
 return `<section class="command-office" data-office="${off}" aria-label="Your political office">${officeSceneH(off,kind,G.home.charCodeAt(0))}<div class="command-office-inner"><div class="command-identity"><div class="command-portrait">${portrait(me,170,"priority")}</div><div><small class="command-kicker">${esc(room)} · ${esc(dt())}</small><h2>${esc(me.nm)}</h2><p>${esc(role)} · ${esc(sn(G.home))}</p><small class="command-aff">${PB(me.p)} ${me.aff==="I"?"Independent":esc(PN(me.p))}</small></div></div><div class="command-brief"><div class="command-stat" data-office-attention><small>Matters awaiting attention</small><strong>${ni}</strong><p>${ni?"Review the matters on your desk and in Stories.":"Your desk is clear for now."}</p></div></div></div></section>`}
function banner(ni){if(!G||!G.me)return"";if(typeof natOn==="function"&&natOn(tab))return"";if(typeof rkOn==="function"&&tab==="Elections"&&rkOn())return"";if(typeof dkOn==="function"&&tab==="Office"&&dkOn()&&!dkCit())return"";if(ni===undefined)ni=openI().length;const me=G.me,lv=G.off==2?"federal":G.off==1?"state":"";
 switch(tab){
  case"Office":return""; // the Office screen renders its own command header
  case"History":case"Courts":case"Justice":case"Economy":case"Energy":return""; // Their institutional report owns the screen title.
  case"Legislature":return sceneH("chamber",G.off>=3?"Congress":"The legislature",esc((CHN&&CHN[CHV])||"The chamber"),"Click any seat to read that member’s dossier.","",CHV?CHV.length:3);
  // The Executive hero right below this banner paints the officeholder's own room, so a governor's or president's banner keeps a text masthead instead of a second copy of the same plate.
  case"Executive":return sceneH(G.off==1||G.off==2?"executive":"office",lv?(lv=="federal"?"The White House":"The Governor’s office"):"Executive branch",lv?esc(G.off==2?"President "+me.nm:"Governor "+me.nm):"The executive branch",lv?"Your orders, appointments, budget and crises.":"Who runs the agencies, and how well.","",5);
  case"Elections":return typeof electionsBannerH==="function"?electionsBannerH():sceneH("hq","Elections",esc(me.nm)+" · "+sn(G.home),"Candidacy, campaign, polling and the count.",portrait(me,104,"priority"),11);
  case"Stories":return sceneH("crisis","Briefing room","Developing situations","","",13);
  case"People":return peopleStripH(sceneH("people","Who’s who","People","Everyone who matters to your career.","",17));
  case"Draft":return sceneH("draft","Drafting desk","Write the law","Draft, analyze and introduce bills. Every provision is explained, costed and counted.","",5);
  case"Laws":return sceneH("laws","The lawbook","Laws in force","Every enacted law, its provisions, its effects and its challenges.","",9);
  case"State":return sceneH("nation","The Nation","The fifty states",ch103On()&&!(+ST.nat)?"Inspect state conditions and compare them with your home state.":"Click a state to see who governs it and what it has done.","",4);
  case"News":return sceneH("press","The press","Newspapers and polls","What the papers say, and what the numbers show.","",15)}
 return""}
function momentScene(m){const k=(m.kicker||"")+" "+(m.title||"");const kd=/^(law|veto|office|removed)\d/.test(String(m.k||""))?"ceremony":/^lose\d/.test(String(m.k||""))?"hq":/scandal|setback|crisis|lost|fail|veto|strike|default/i.test(k)?"crisis":/elect|won|comeback|campaign|mandate/i.test(k)?"hq":"ceremony";return sceneH(kd,"","","","",String(m.k||"").length+3)}

// People banner: the chamber's leaders and committee chairs, read from the real organisation (pure: creates nothing, draws no random numbers).
function peopleStripH(h){try{const ch=(typeof chOf==="function"&&G.me&&chOf(G.me))||"SH",ld=G.ld&&G.ld[ch],ids=[ld&&ld.lead,ld&&ld.min,...((G.cm&&G.cm[ch])||[]).map(c=>c&&c.chair)].filter((id,i,a)=>id!=null&&id!==0&&a.indexOf(id)===i);
 const ms=ids.map(id=>who(id)).filter(m=>m&&!m.P).slice(0,6);if(ms.length<3)return h;
 const strip=`<div class="people-strip" role="group" aria-label="Chamber leaders and committee chairs">${ms.map(m=>`<span class="ps" data-t="${esc(m.nm)}">${portrait(m,58)}</span>`).join("")}</div>`;
 return h.replace(/<\/header>\s*$/,strip+"</header>")}catch(e){return h}}

function republicBattlegrounds(){
 const rows=RAW.split(",").map(x=>x.split(":")).filter(x=>SIZES[x[0]]&&Number.isFinite(+x[2]))
  .sort((a,b)=>Math.abs(+a[2])-Math.abs(+b[2])||a[0].localeCompare(b[0])).slice(0,3);
 return '<section class="rp-races" aria-label="Closest states"><strong>Closest state leans</strong><div>'+rows.map(([id,,v])=>{
  const label=+v===0?"Even":(+v>0?"D +":"R +")+Math.abs(+v).toFixed(1);
  return '<button type="button" data-race="'+id+'" aria-pressed="'+(id===NG.st)+'" onclick="ngState(this.dataset.race);document.querySelector(&quot;[data-race='+id+']&quot;).focus()">'+sn(id)+'<span class="'+(+v>0?'blue':'red')+'">'+label+'</span></button>';
 }).join("")+'</div><small>State lean only. Your district can differ.</small></section>';
}
