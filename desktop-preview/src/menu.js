// Federalis — Milestone 12: main menu, character creation, load screen, settings, keyboard shortcuts, scroll/focus-safe rendering.
// Classic script; shares the global scope. Everything here is offline and procedural.
// ---- settings (kept in localStorage "rpsSet"; applied to <body> and CSS variables)
const STD={sc:100,ts:100,rm:0,nt:"urgent",toast:1,qr:"full",fx:1,au:1,pf:1,ex2:0,lg:0,nat:0,elx:0,ofx:0,pst:"new",snd:1,musv:80,fxv:85,amv:60,trk:"auto"};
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
// The caucus the career really assigns: the same rule as the game (facOf, office.js).
function wzFac(pt,ix,pa){if(pa=="I")return"Independent, caucusing with the "+(pt=="D"?"Democrats":"Republicans");return FACS[facOf({p:pt,ideo:ix/100})][0]}
const IXL=v=>v<-70?"Far left":v<-30?"Liberal":v<-10?"Center-left":v<=10?"Centrist":v<30?"Center-right":v<70?"Conservative":"Far right";
// the stances that define a person, strongest first
const posTop=(p,n=4)=>POL.map((a,i)=>[i,Math.abs(p[i])*POLW[i]]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0]);
const posBrief=(p,n=4)=>posTop(p,n).map(i=>`${POL[i][1].toLowerCase()}: ${stLab(i,p[i]).toLowerCase()}`);
// starting goodwill with interest groups follows the chosen positions
function grpOf(p){const g=k=>p[POLX[k]],c=x=>Math.max(-14,Math.min(14,Math.round(x)));return{lab:c(-(g("labor")*3.5+g("tax")*1.5+g("spend")*1.2)),tea:c(-(g("edu")*4+g("spend")*1.5+g("labor"))),ten:c(-(g("housing")*4+g("spend")+g("labor")*.8)),sen:c(-(g("health")*2.5+g("spend")*1.2)),cha:c(g("tax")*2.2+g("reg")*2.5+g("labor")*1.8),rea:c(g("housing")*3+g("reg")*2+g("tax")),tpa:c(g("tax")*2.5+g("spend")*3+g("gov")*1.5),hos:c(-(g("health")*4+g("spend")*1.5))}}
const FEMS=["Maria","Elena","Dana","Robin","Jordan","Taylor","Priya","Naomi","Grace","Camille","Imani","Sofia"],LASTS=LN;
// suggested names follow the chosen presentation: feminine and masculine names from the game's own pools, neutral names that suit anyone
const NMF=()=>[...FEMN],NMM=()=>[...MALN],NMN=()=>FN.filter(x=>!FEMN.has(x)&&!MALN.has(x));
function rndName(g,k){const N=NMN();return nmFit(g==0?"f":g==2?"m":N[Math.floor(hs(k,41)*N.length)],hs(k,42),hs(k,43),null,NG.st,NG.app.sk).join(" ")}
function ngPreset(i){const P=LK.presets[NG.app.g||0],p=P[((i%P.length)+P.length)%P.length];NG.pst=i;Object.assign(NG.app,{hair:p.hair,facial:p.facial,cloth:p.cloth,acc:p.acc,brows:p.brows,mouth:p.mouth,face:p.face,glasses:p.glasses});stpUp();pvUp()}
// a genuinely fresh character: new face, blank name, default beliefs of the default party
function NGD(){const t=(Date.now()%90000)+13,g=hs(t,1)<.5?0:2,a=lkRand(t,g);return{nm:"",pa:"D",cp:"D",st:"OH",se:"comp",start:"office",bg:"teacher",sd:"",age:30+Math.floor(hs(t,5)*25),idn:"mainD",pos:IDN.D[2][3].slice(),sty:0,pri:["edu","hlt"],app:a,app0:{...a},seed0:t,n:t}}
let NG=NGD();
const effP=()=>NG.pa=="I"?NG.cp:NG.pa;
// ---- helpers for targeted updates (typing never rebuilds the form)
const hasDom=()=>typeof document!="undefined"&&!!document.querySelectorAll;
function wzMark(g,v){if(!hasDom())return;document.querySelectorAll('[data-g="'+g+'"]').forEach(b=>{const on=String(b.dataset.v)==String(v);b.classList.toggle("on",on);if(b.getAttribute("role")==="radio"){b.setAttribute("aria-checked",on);b.tabIndex=on?0:-1}else b.setAttribute("aria-pressed",on)})}
function snap(){if(!hasDom())return null;const d=document,ae=d.activeElement,key=e=>{if(!e||e===d.body)return null;if(e.id)return"#"+e.id;if(e.classList&&e.classList.contains("nv")&&e.getAttribute("aria-label"))return'button.nv[aria-label="'+e.getAttribute("aria-label")+'"]';if(e.dataset&&e.dataset.k)return'[data-k="'+e.dataset.k+'"]';if(e.dataset&&e.dataset.g!=null)return'[data-g="'+e.dataset.g+'"][data-v="'+e.dataset.v+'"]';if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))return"@"+e.tagName+"#"+Array.from(d.querySelectorAll(e.tagName)).indexOf(e);return null};
 const sc={};["main.view","#stp",".pane",".drawer",".wz .pv",".mn .menu"].forEach(s=>{const e=d.querySelector(s);if(e)sc[s]=e.scrollTop});
 return{dw:!!d.querySelector(MODAL),k:key(ae),ss:ae&&ae.selectionStart,se:ae&&ae.selectionEnd,val:ae&&ae.tagName=="TEXTAREA"?ae.value:null,sc,tab,prev:typeof LT!="undefined"?LT:null,mn:MN.on?MN.v+MN.step:"",win:appMain()?appMain().scrollTop:window.scrollY}}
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
 if(s.win!=null&&!changed&&s.tab==tab&&s.mn==(MN.on?MN.v+MN.step:"")&&Math.abs((am?am.scrollTop:window.scrollY)-s.win)>1){if(am)am.scrollTop=s.win;else window.scrollTo(0,s.win)}
 if(s.k&&!dc){try{const e=s.k[0]=='@'?d.querySelectorAll(s.k.slice(1).split('#')[0])[+s.k.split('#')[1]]:d.querySelector(s.k);if(e&&e!==d.activeElement){e.focus({preventScroll:true});if(s.ss!=null&&e.setSelectionRange&&e.type!="range"&&e.type!="checkbox")try{e.setSelectionRange(s.ss,s.se)}catch(x){}if(s.val!=null&&e.tagName=="TEXTAREA"&&e.value!=s.val)e.value=s.val;
  if(e.matches?.(".drawer .svc-b button"))e.scrollIntoView({block:"nearest",inline:"nearest"});
 }}catch(x){}};dwFocus(s)}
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
// The age for a first seat belongs to the state (legAge, campaign.js). Until the Home state page the state is only a default, so the pages before it speak for every state.
const ngSeatAge=()=>legAge("seat",NG.st),ngStKnown=()=>!!(NG.stOk||NG.prm||MN.step>3);
const ngSeatAges=()=>{if(ngStKnown())return[ngSeatAge(),ngSeatAge()];const L=Object.values(LEGAGE).map(x=>x[0]);return[Math.min(...L),Math.max(...L)]};
const ngYoung=()=>NG.age<ngSeatAge();
// Too young for a seat here: the career begins without one, and the seat comes back with the years or with another state.
function ngFit(){if(ngYoung()&&NG.start==="office"){NG.start="citizen";NG.st0=1}else if(!ngYoung()&&NG.st0){if(NG.start==="citizen")NG.start="office";NG.st0=0}}
function ngAgeHelp(){const[lo,hi]=ngSeatAges();
 return NG.age<lo?"Begin as a citizen or organizer. You can run for a state legislative seat at "+lo+".":NG.age<hi?"Some states let you hold a legislative seat at your age. Others ask you to be as old as "+hi+".":"Your portrait ages with you. You can start in office or build support first.";
}
function ngAge(el){NG.age=+el.value;ngFit();
 const strip=$("ng-timeline");if(strip)strip.innerHTML=ngTimeline();const hint=$("ng-age-help");if(hint)hint.textContent=ngAgeHelp();const l=$("ng-agev");if(l)l.textContent=NG.age;el.style.setProperty("--p",(el.value-el.min)/(el.max-el.min)*100+"%");pvUp();if(pfOn()){pfgUp();const p=$("pf-identity-preview");if(p)p.innerHTML=ngPort(112,0,1)}}
function ngNm(el){MN.wip=1;NG.nm=el.value;const b=$("wnext");if(b)b.disabled=!NG.nm.trim();pvUp()}
function ngName(){NG.n++;NG.nm=rndName(NG.app.g,NG.n);const i=$("ng-nm");if(i)i.value=NG.nm;navUp();pvUp()}
function ngRand(){NG.n++;const g=NG.app.g;NG.app=lkRand(NG.seed0+NG.n*131,g);NG.pl=0;stpUp();pvUp()}
function ngReset(){const g=NG.app.g;NG.app=lkRand(NG.seed0,g);NG.pl=0;stpUp();pvUp()}
function ngTab(t){MN.tab=t;stpUp()}
// ---- beliefs
const stOf=x=>x[4]>=.4?1:x[4]<=-.25?-1:0;
// Before choosing a party the player is told what the national environment is at the start (the same formula the vote model uses, with the
// nation's starting figures) and what a midterm year would cost the party in the White House.
function setupTideH(){const n={u:4,mood:0,pp:"R"},a=natTide(n,2028).s*TWS.seat,m=natTide(n,2030).s*TWS.seat;return`<p class="m ng-tide">${a<.25?"At the start the national environment is neutral for a legislative race":`At the start voters lean ${a.toFixed(1)} points toward the Democrats in a legislative race`}. It moves with unemployment and the national mood. The Republicans hold the White House, and a midterm year (the first is 2030) would cost them about ${m.toFixed(1)} points more before the economy is counted.</p>`}
function ngParty(p){NG.paOk=1;NG.pa=p;NG.cp=p=="I"?(posIdeo(NG.pos)<=0?"D":"R"):p;if(NG.idn!="custom"&&!IDN[p].some(x=>x[0]==NG.idn)){const d=IDN[p][p=="R"?1:2];NG.idn=d[0];NG.pos=d[3].slice();NG.sty=stOf(d)}stpUp();pvUp()}
function ngCp(c){NG.cp=c;stpUp();pvUp()}
function ngIdn(id){const x=IDN_ALL.find(y=>y[0]==id);if(!x)return;NG.paOk=1;NG.idn=id;NG.pos=x[3].slice();NG.sty=stOf(x);NG.pa=IDN.I.includes(x)?"I":IDN.D.includes(x)?"D":"R";NG.cp=NG.pa=="I"?(posIdeo(NG.pos)<=0?"D":"R"):NG.pa;stpUp();pvUp()}
function ngPol(i,v){NG.pos[i]=v;NG.idn="custom";wzMark("pol"+i,v);const l=$("pl-"+i);if(l)l.textContent=POL[i][3][stanceOf(v)];wzMark("idn","custom");const s=$("bsum");if(s)s.innerHTML=bsumH();pvUp()}
function ngPolKey(e,i,v){const delta={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!delta)return;e.preventDefault();const next=((v+2+delta+5)%5)-2;ngPol(i,next);if(hasDom())document.querySelector('[data-g="pol'+i+'"][data-v="'+next+'"]')?.focus()}
function ngSty(v){NG.sty=v;wzMark("sty",v);pvUp()}
function bsumH(){const ix=ixOf(NG.pos),pp=effP(),f=wzFac(pp,ix,NG.pa),nr=nearestIdn(NG.pos),g=grpOf(NG.pos),sgn=pp=="D"?-1:1,
  brk=POL.map((a,i)=>[a[1],NG.pos[i]*sgn]).filter(x=>x[1]<=-1.5).map(x=>x[0].toLowerCase()).slice(0,4),
  top=Object.entries(g).filter(x=>x[1]!=0).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4).map(x=>GROUPS.find(y=>y[0]==x[0])[1]+" "+(x[1]>0?"+":"−")+Math.abs(x[1]));
 return`<div class="stat3"><div><small>Overall</small><b>${IXL(ix)}</b></div><div><small>You sit with</small><b style="font-size:calc(15px*var(--ts))">${f}</b></div><div><small>Closest identity</small><b style="font-size:calc(15px*var(--ts))">${nr.d<.34?nr.nm:"Your own mix"}</b></div></div>
 <p class="m" style="margin:10px 0 0">${brk.length&&NG.pa!="I"?`<b style="color:#e0a050">Breaks with your party on:</b> ${brk.join(", ")}. Expect friction in primaries and with leadership. `:NG.pa=="I"?`As an independent you have no party machine or primary, but nobody owes you a vote either. `:""}${top.length?`Starting goodwill: ${top.join(" · ")}.`:"You start with no strong group ties."}</p>`}
// ---- background and platform
// A job suggests its own field as a promise until the player has touched the promises; after that they are the player's.
function ngBg(id){NG.bg=id;const b=BGS.find(x=>x.id===id);if(b&&!NG.priT&&!NG.prm)NG.pri=[b.x,...["edu","hlt"].filter(k=>k!==b.x)];stpUp();pvUp()}
function ngPri(k){NG.priT=1;const i=NG.pri.indexOf(k);if(i>=0)NG.pri.splice(i,1);else if(NG.pri.length<3)NG.pri.push(k);else{const w=$("pri-n");if(w&&w.closest&&w.closest(".pz")){w.textContent="Three is the limit.";w.classList.add("lim");return}msg="Pick at most three: a platform is a promise you will be held to.";render();return}wzMark("pri",k);const n=$("pri-n");if(n){n.textContent=NG.pri.length+" of 3 chosen";n.classList&&n.classList.remove("lim")}document.querySelectorAll&&document.querySelectorAll('[data-g="pri"]').forEach(b=>b.setAttribute("aria-pressed",b.classList.toggle("on",NG.pri.includes(b.dataset.v))));pvUp()}
// ---- constituency
const ngEc={};
function ngEcon(st){if(ngEc[st])return ngEc[st];const R0=R;R=17;let s;try{s=mk(st)}finally{R=R0}const e0=typeof ECOSTART!=="undefined"?ECOSTART[st]:null;if(e0)s.u=e0[0];const ind=s.ec.ind.map((x,i)=>[IND[i][1],x.e]).sort((a,b)=>b[1]-a[1]).slice(0,3);return ngEc[st]={ind,u:s.u,pov:s.pov}}
function ngState(id){if(RAW.split(",").some(a=>a.split(":")[0]==id)){NG.st=id;NG.stOk=1;ngFit();stpUp();pvUp()}}
const suState=ngState;
function ngSeat(k){NG.se=k;stpUp();pvUp()}
function ngStart(k){if(k==="office"&&ngYoung())return;NG.st0=0;NG.start=k;stpUp();pvUp();render()}
const STARTS=[["office","Sitting legislator","You already hold a seat in the state legislature and begin with a desk, a budget, staff and a chamber to work. The traditional path."],["organizer","Community organizer","No office, but you have a volunteer base and a coalition that backs you. You build standing, then run for a seat that belongs to someone else."],["citizen","Private citizen","Nobody knows your name and nobody owes you anything. You build a network, win allies and money, and earn a place on the ballot from the ground up."]];
// ---- the preview side-panel
function ngMe(yrs){return{id:0,P:1,app:NG.app,agx:NG.age+(yrs||0),p:effP(),pp:ppNew(),nm:NG.nm}}
// Painted career setup is portrait-first; the chosen ID is authoritative.
const ngHasPortrait=()=>!!(NG.pl&&pfIdx().has(NG.app.pid));
function ngPort(sz,yrs,named){if(pfOn()&&!ngHasPortrait())return `<div class="pfempty" role="img" aria-label="No portrait selected" style="width:${sz}px;max-width:100%;aspect-ratio:4/5">Choose a portrait</div>`;const m=ngMe(yrs),pi=pfImg(m,sz,"");return pi||portraitUnavailable({sz,nm:NG.nm})}
const PFKEYS={g:1,sk:1,hairC:1,facial:1,glasses:1};
function ngPid(i){const e=pfIdx().get(i);if(!e)return;const a=NG.app;Object.assign(a,{pid:e.i,g:e.g,sk:e.sk[0],hairC:Math.max(0,PFHC.indexOf(e.hc)),facial:e.fh?1:0,glasses:e.gl?1:0});NG.pl=1;MN.wip=1;cwMark();pvUp();navUp()}
const PFF_DEF=()=>({g:-1,gl:0,fh:0,h:"",sk:""});
const pffOf=()=>Object.assign(PFF_DEF(),NG&&NG.pff||{});
function pfList(f=pffOf()){return PFL.filter(e=>!PF_OUT.has(e.i)&&(f.g<0||e.g===f.g)&&(!f.gl||naGlasses(e))&&(!f.fh||naFacial(e,NG.age))&&cwHairOk(e,f.h)&&(!f.sk||cwTag(e.i)[1]===f.sk))}
const pfAny=()=>{const f=pffOf(),d=PFF_DEF();return Object.keys(d).some(k=>f[k]!==d[k])};
function pfFilter(k,v){const f=pffOf();f[k]=f[k]===v?PFF_DEF()[k]:v;NG.pff=f;render()}
function pfHair(v){NG.pff=Object.assign(pffOf(),{h:CW_HAIR[v]?v:""});render()}
function pfClear(){NG.pff=PFF_DEF();render()}
// "Pick for me": a fresh portrait each press, inside the filters. Every look is equally likely, so a large group of similar faces does not dominate.
// Deterministic (hn of a counter), never rnd(), so it cannot disturb a game seed.
function pfPickForMe(){let L=cwLooks();if(!L.length)return;if(L.length>1)L=L.filter(m=>!m.some(e=>e.i===cwPid()));NG.pk=(NG.pk||0)+1;const at=(n,s)=>Math.floor(hn(NG.pk*7919+n+(NG.seed0||0),s)*n)%n,m=L[at(L.length,11)];ngPid(m[at(m.length,13)].i);cwShow()}
// The wall itself (pfFilterH, pfGridH, cwMark) is in castwall.js.
function pfgUp(){const e=$("pfg");if(e)wzKeep(()=>{e.innerHTML=pfGridH()})}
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
  ${setupTideH()}
  ${pa=="I"?`${fl("You caucus with")}<div class="chips2">${[["D","Democrats"],["R","Republicans"]].map(x=>`<button class="cp${NG.cp==x[0]?" on":""}" onclick="ngCp('${x[0]}')">${x[1]}</button>`).join("")}</div><small class="m" style="display:block;margin-top:6px">Committees, leadership and whips follow your caucus; voters see you as an independent.</small>`:""}
  ${fl("Political identity")}<div class="fgrid g3">${IDN[pa].map(x=>`<button class="opt${NG.idn==x[0]?" on":""}" data-g="idn" data-v="${x[0]}" onclick="ngIdn('${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}<button class="opt${NG.idn=="custom"?" on":""}" data-g="idn" data-v="custom" onclick="NG.idn='custom';stpUp()"><b>Your own mix</b><small>Change any stance below.</small></button></div>
  ${themes.map(t=>`${fl(t[0])}<div class="fgrid g2">${t[1].map(i=>`<div class="pol"><div class="pt2"><b>${POL[i][1]}</b></div><small>${esc(POL[i][2])}</small><div class="stance-options" role="radiogroup" aria-label="${esc(POL[i][1])}">${[-2,-1,0,1,2].map(v=>`<button type="button" class="stance-option${NG.pos[i]==v?" on":""}" role="radio" aria-checked="${NG.pos[i]==v}" tabindex="${NG.pos[i]==v?0:-1}" data-g="pol${i}" data-v="${v}" onclick="ngPol(${i},${v})" onkeydown="ngPolKey(event,${i},${v})">${esc(POL[i][3][stanceOf(v)])}</button>`).join("")}</div><div class="pl" id="pl-${i}">${esc(POL[i][3][stanceOf(NG.pos[i])])}</div></div>`).join("")}</div>`).join("")}
  ${fl("Political style")}<div class="fgrid g3">${STYL.map(x=>`<button class="opt${NG.sty==x[3]?" on":""}" data-g="sty" data-v="${x[3]}" onclick="ngSty(${x[3]})"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}</div>
  <div id="bsum" style="margin-top:16px">${bsumH()}</div>`}
 if(s==3){return`<h2>Where did you come from?</h2><p class="lede">Your working life before politics gives you credibility, allies and a field you know cold.</p>
  <div class="fgrid g2">${BGS.map(b=>careerBackground(b,NG.age)).map(b=>`<button class="opt${b.id==NG.bg?" on":""}" data-g="bg" data-v="${b.id}" onclick="ngBg('${b.id}')"><b>${b.n}</b><small>${b.d}</small><small style="color:#c9a24e">Allies: ${Object.entries(b.g).map(x=>GROUPS.find(y=>y[0]==x[0])[1]).join(", ")} · Expertise: ${CATS[b.x]}</small></button>`).join("")}</div>
  ${fl("Campaign platform: up to three promises <span id='pri-n' style='letter-spacing:0;color:#8493a8;text-transform:none'>"+NG.pri.length+" of 3 chosen</span>")}<div class="chips2">${Object.keys(CATS).map(k=>`<button class="cp${NG.pri.includes(k)?" on":""}" data-g="pri" data-v="${k}" onclick="ngPri('${k}')">${CATS[k][0].toUpperCase()+CATS[k].slice(1)}</button>`).join("")}</div><small class="m" style="display:block;margin-top:8px">Your platform is a promise. Delivering on it wins trust; ignoring it is remembered by voters and rivals.</small>`}
 if(s==4)return conH();
 return sumH()}
function conH(){const row=RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==NG.st)||RAW.split(",")[0].split(":"),pop=+row[1],ln=+row[2],N=SIZES[NG.st],u=URB[NG.st]||70,w=dkw(u/100),T=w.reduce((a,b)=>a+b,0),ec=ngEcon(NG.st),
  home=(effP()=="D")==(ln>0),opp=effP()=="D"?"Republican":"Democratic";
 return`<h2>Where will you serve?</h2><p class="lede">Choose a state and how your career begins. Every start is a real path with its own early game.</p>
${fl("How does your career begin?")}<div class="fgrid g3">${STARTS.map(x=>`<button class="opt${NG.start==x[0]?" on":""}" ${x[0]==="office"&&ngYoung()?'disabled title="Available at age '+ngSeatAge()+'"':""} data-g="start" data-v="${x[0]}" onclick="ngStart('${x[0]}')"><b>${x[1]}</b><small>${x[0]==="office"&&ngYoung()?"You must be "+legAge("seat",NG.st)+" to hold a seat in "+esc(sn(NG.st))+". Start another way and run when you are old enough.":x[2]}</small></button>`).join("")}</div>
 <div class="fgrid" style="grid-template-columns:minmax(240px,340px) minmax(0,1fr);align-items:start"><div><div class="c" style="margin:0;padding:10px">${usMap({fill:id=>col(+((RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==id)||[0,0,0])[2])*1.6,"lean"),sel:NG.st,click:"ngState",labels:false,tip:id=>sn(id)})}</div>
  <select id="ng-st" style="width:100%;margin-top:10px" onchange="ngState(this.value)" aria-label="State">${RAW.split(",").map(a=>a.split(":")[0]).sort((a,b)=>sn(a).localeCompare(sn(b))).map(id=>`<option value="${id}"${id==NG.st?" selected":""}>${sn(id)}</option>`).join("")}</select></div>
 <div><h3 style="margin:0 0 4px;font-size:26px">${sn(NG.st)}</h3><div class="stat3"><div><small>People</small><b>${pop}M</b></div><div><small>State leans</small><b style="color:${ln>=0?"#7fa6e0":"#e08a82"}">${ln>=0?"D +"+Math.round(ln):"R +"+Math.round(-ln)}</b></div><div><small>Urban</small><b>${u}%</b></div><div><small>Legislature</small><b>${NG.st=="NE"?"Unicameral":N[0]+" seats"}</b></div></div>
 ${fl("The state economy")}<p class="m" style="margin:0">${ec.ind.map(x=>`${x[0]} (${Math.round(x[1]*100)}% of jobs)`).join(", ")}. Unemployment ${(+ec.u).toFixed(1)}%, poverty about ${Math.round(+ec.pov)}%.</p>
 ${fl("Where its people live")}<div class="mix">${DK.map((k,i)=>`<div class="rw"><span>${k.n}</span><div class="bar2"><i style="width:${Math.round(w[i]/T*100)}%;background:${k.off>=10?"#5d8fd4":k.off<=-8?"#d0605a":"#9a8ac4"}"></i></div><b>${Math.round(w[i]/T*100)}%</b></div>`).join("")}</div></div></div>
 ${fl(NG.start=="office"?"Your seat":"Your home district")}<div class="fgrid g3">${[["safe","Safe seat","Your party wins here comfortably. The work is in the chamber, not on the doorstep."],["comp","Competitive","A genuine contest every two years. Every vote and every promise matters."],["up","Uphill","The district leans the other way. Hard to hold, and a win means something."]].map(x=>`<button class="opt${NG.se==x[0]?" on":""}" data-g="se" data-v="${x[0]}" onclick="ngSeat('${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}</div>
 <p class="m" style="margin-top:10px">${home?"The state leans your way, so most districts are friendly.":`The state leans ${opp}, so even a “safe” seat is a smaller margin than it sounds.`} The exact district — its neighborhoods, economy and concerns — is drawn when your career starts; you will see its full profile in your office.</p>`}
/* What the seat setting really gives the player: sim.js picks the district nearest +20 (safe), 0 (competitive) or -10 (uphill) for the player's party, so the wizard says exactly that. */
/* The player's state alone, cropped to its own outline (shapes from mapdata.js, absolute coordinates). */
function stateShape(st){const m=typeof MAPD!="undefined"&&MAPD[st];if(!m)return"";const n=m.d.match(/-?\d+(?:\.\d+)?/g).map(Number);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i+1<n.length;i+=2){x0=Math.min(x0,n[i]);x1=Math.max(x1,n[i]);y0=Math.min(y0,n[i+1]);y1=Math.max(y1,n[i+1])}const p=8,w=x1-x0+2*p,h=y1-y0+2*p;return`<svg viewBox="${(x0-p).toFixed(1)} ${(y0-p).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" role="img" aria-label="${esc(sn(st))}"><path d="${m.d}" fill="#d9b765" stroke="#fff1c8" stroke-width="1.4" stroke-linejoin="round"/></svg><small>${esc(sn(st))}</small>`}
function seatLean(){const own=NG.pa=="I"?"your caucus":"your party";return({safe:`a safe seat, leaning toward ${own} by about 20 points`,comp:"a competitive seat, close to even between the parties",up:`an uphill seat, leaning about 10 points against ${own}`})[NG.se]||"a competitive seat"}
function sumH(){const bg=careerBackground(BGS.find(b=>b.id==NG.bg)||BGS[0],NG.age),ix=ixOf(NG.pos),N=SIZES[NG.st],cp=x=>String(x).charAt(0).toUpperCase()+String(x).slice(1);
 const card=(k,t,step,body)=>`<section class="rv-c rv-${k}"><header><h3>${t}</h3><button type="button" data-k="rv-${k}" onclick="wzSet(${step})" aria-label="Change: ${t}">Change</button></header>${body}</section>`;
 // the positions the player holds most strongly (posTop), on the same five steps as the Politics page, left to right
 const bel=posTop(NG.pos,5).map(i=>{const v=stanceOf(NG.pos[i]);return`<div><dt>${esc(cp(POL[i][1]))}</dt><dd>${esc(cp(stLab(i,NG.pos[i])))}</dd><span class="rv-sc" aria-hidden="true">${[0,1,2,3,4].map(k=>`<i${k===v?' class="on"':""}></i>`).join("")}</span></div>`}).join("");
 return`<h2>Your candidate file</h2><p class="lede">Check the file below. When you begin, the quarters start to move.</p>
 <div class="rv-who"><strong class="rv-name">${esc(NG.nm.trim()||"You")}</strong><span class="rv-sub">${partyLab()} · ${NG.pa=="I"?wzFac(effP(),ix,NG.pa):"Caucus you would join: "+wzFac(effP(),ix,NG.pa)} · age ${NG.age}</span></div>
 <div class="rv">${card("start",NG.start=="office"?"First office":"Where you start",4,`<div class="wz-office"><p>${NG.start=="office"?`${NG.st=="NE"?"State senator in the unicameral Legislature":"Member of the "+N[0]+"-seat "+loHouse(NG.st)} of <b>${sn(NG.st)}</b>, in ${seatLean()}.`:`${NG.start=="citizen"?"A private citizen":"A community organizer"} in <b>${sn(NG.st)}</b>, living in ${seatLean()}. You hold no office yet and must earn a place on the ballot.`}</p><div class="wz-map" aria-label="${esc(sn(NG.st))} on the map">${stateShape(NG.st)}</div></div>`)}
 ${card("life","Before politics",3,`<p><b>${esc(bg.n)}</b></p><p>${esc(bg.d)}</p><dl class="rv-f"><div><dt>Allies</dt><dd>${esc(Object.keys(bg.g).map(k=>GROUPS.find(y=>y[0]==k)[1]).join(", "))}</dd></div><div><dt>Expertise</dt><dd>${esc(cp(CATS[bg.x]))}</dd></div></dl>`)}
 ${card("bel","Beliefs",2,`<dl class="wz-tbl">${bel}<div><dt>Style</dt><dd>${esc(STYL.find(x=>x[3]==NG.sty)[1])}</dd><small>${esc(STYL.find(x=>x[3]==NG.sty)[2])}</small></div></dl>`)}
 ${card("plat","Platform",3,`${NG.pri.length?`<div class="wz-chips">${NG.pri.map(k=>`<span class="plat-chip on">${esc(cp(CATS[k]))}</span>`).join("")}</div><p class="rv-m">Voters will hold you to ${NG.pri.length>1?"these promises":"this promise"}.</p>`:`<p>No promises made.</p>`}`)}</div>
 <details class="wz-adv"><summary>Advanced: world seed</summary> ${fl("World seed (optional)")}<input id="ng-sd" value="${esc(NG.sd)}" placeholder="Same seed, same world" size="20" maxlength="9" oninput="NG.sd=this.value.replace(/[^0-9]/g,'');this.value=NG.sd" inputmode="numeric"><small class="m" style="margin-left:10px">A number. Share it to replay the same world.</small></details>`}
// What happens to a career that exists only in the autosave when a new one begins (see saveBrowserKeepEarlier).
function keptHint(){if(G||typeof SB==='undefined'||!SB.enabled)return '';const a=SB.metas&&SB.metas.A;return a&&!a.bad&&a.nm?'Your saved career, '+a.nm+', will be kept automatically. Find it under Load career.':''}
function keptFullNote(){return typeof saveBrowserFull==='function'&&saveBrowserFull()?saveBrowserFullText():''}
function keptNoteText(){if(G||typeof SB==='undefined'||!SB.enabled)return '';const a=SB.metas&&SB.metas.A;return a&&!a.bad&&a.nm?' · Your saved career, '+a.nm+', will be kept automatically. Find it under Load career.':''}
function navH(){const s=MN.step,ok=pfOn()?(ngHasPortrait()&&(s===0||!!NG.nm.trim())):!!NG.nm.trim();return`<button class="s" onclick="${s?"wzGo(-1)":"mnGo('main')"}">${s?"← Back":"← Menu"}</button><span class="sp"></span><small>Step ${s+1} of ${WST.length}${s===WST.length-1?esc(keptNoteText()):""}</small>${s<WST.length-1?`<button id="wnext" onclick="wzGo(1)"${ok?"":" disabled"}>Continue →</button>`:`<button class="big" id="wnext" onclick="wzBegin()"${ok&&!keptFullNote()?"":" disabled"}>Begin your career</button>`}${s===WST.length-1&&keptFullNote()?`<small class="m" role="alert" style="flex-basis:100%">${esc(keptFullNote())} <button class="s" onclick="mnGo('load')">Open Load career</button></small>`:""}`}
function wzAllowed(n){if(pfOn()){if(n>0&&!ngHasPortrait())return 0;if(n>1&&!NG.nm.trim())return 1}else if(n>0&&!NG.nm.trim())return 0;if(n>2&&!ngPicked())return 2;return n}
// A party is a choice: nothing is filled in for the player, and the poster stays gray until one is pressed (posters.js ppNew).
const ngPicked=()=>!!(NG.paOk||NG.prm||MN.step>2);
function wzGo(d){MN.wip=1;const n=MN.step+d;if(n<0||n>=WST.length)return;wzSet(n)}
function wzSet(n){n=wzAllowed(n);const e=n!==MN.step&&hasDom()&&$("stp");if(e)e.scrollTop=0;MN.step=n;if(n>2)NG.paOk=1;if(n>3){NG.stOk=1;ngFit()}if(n===5)MN.rv=0;render()} // a new page opens at its top
const partyLab=()=>NG.pa=="I"?"Independent":NG.pa=="D"?"Democrat":"Republican";
function cfgOf(){const pos=NG.pos.slice();return{start:NG.start||"office",st:NG.st,pt:effP(),aff:NG.pa=="I"?"I":"",sd:NG.sd,se:NG.se,nm:NG.nm,ix:ixOf(pos),bg:NG.bg,app:{...NG.app,...(pfOn()?{pid:(ngMe(),NG.app.pid)}:{})},age:NG.age,pos,idn:NG.idn,pri:NG.pri.slice(),grp:grpOf(pos),loy:-NG.sty*.12,rsk:NG.sty*.12}}
// starting a career never silently replaces a running one: the player is asked, and can save it first
function wzBegin(ok){NG.paOk=1; // Begin is only offered on the last page, after the party page
 if(keptFullNote()){msg=keptFullNote();render();return}if(wzAllowed(WST.length-1)!==WST.length-1){MN.step=wzAllowed(WST.length-1);render();return}if(G&&ok!==1){MN.on=1;MN.v="ask";MN.ask="replace";render();return}
 try{localStorage.setItem("rpsLast",JSON.stringify({...NG,app0:null}))}catch(e){}
 MN.on=0;MN.v="main";MN.step=0;MN.wip=0;newGame(cfgOf())}
function lastCfg(){try{return JSON.parse(localStorage.getItem("rpsLast")||"null")}catch(e){return null}}
function startFresh(){if(typeof p102Ensure==="function")p102Ensure(true);NG=NGD();MN.step=0;MN.tab="Face";MN.wip=0;mnGo("new")}
function startReuse(){if(typeof p102Ensure==="function")p102Ensure(true);const o=lastCfg();if(!o)return startFresh();NG=Object.assign(NGD(),o,{sd:""});NG.paOk=NG.stOk=NG.priT=1;NG.app0={...NG.app};NG.keep=NG.app.pid;if(pfOn()&&pfIdx().has(NG.app.pid)){NG.pl=1}NG.seed0=o.seed0||NG.seed0;MN.step=0;MN.tab="Face";MN.wip=1;mnGo("new")}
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
function askH(){if(!G)return mainH();const m=G.me,done=epOver()/* a finished career has nothing left to lose but its closing page */,k=["1","2","3"].find(askSlotEmpty),what=MN.ask=="replace"?"Begin a new career":MN.ask=="imp"?"Import this file":"Load that save";
 const to=MN.ask=="load"&&MN.arg!=null?slotMeta(String(MN.arg)):null;
 return`<div class="mn mn-ask">${typeof prRoomH==="function"?prRoomH("archives"):""}<div class="pane ask-pane"><div class="ask-face">${portrait(m,420)}</div><div class="ask-t"><h2>${done?"Keep this career before you go on?":"Replace your current career?"}</h2><p class="ask-now"><b>${esc(m.nm)}</b> ${done?`${G.epi.how=="died"?"died in office":"left public life"} in ${epYr(G.epi.q)}. The career is over, and its closing page is open now.`:`is open now. ${esc(OFF())}, ${sn(G.home)}, ${dt()}.`}</p>
 ${to&&!to.bad&&to.nm?`<div class="ask-to">${metaPort(to,46)}<span><small>${MN.arg==="A"?"Autosave":/^R/.test(MN.arg)?"Kept automatically":"Slot "+esc(String(MN.arg))} · You are about to open</small><b>${esc(to.nm)}</b><i>${esc([to.off,to.when].filter(Boolean).join(" · "))}</i></span></div>`:""}
 ${MN.saveError?`<p role="alert">${esc(MN.saveError)}</p>`:""}
 <p class="ask-why">Only one career is open at a time. Save this one first and you can come back to ${done?"its closing page any time":"this exact moment"}. ${done?"If you don’t, the last autosave is kept while a slot is free.":"If you don’t, the last autosave is kept while a slot is free, and anything you did after it is lost."}</p>
 <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">${k?`<button onclick="askSave('${k}')">Save this career to Slot ${k}, then continue</button>`:`<p role="status">No empty manual save slot is available. Existing archives will not be overwritten from this prompt. Export a file copy, cancel to manage the archive, or continue without saving.</p>`}<button class="s" onclick="exportSave()">Export this career to file</button><button class="s ask-discard" onclick="proceed()">${what} without saving</button><button class="s" onclick="askCancel()">${done?"Back to the closing page":"Cancel: keep my career"}</button></div></div></div></div>`}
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
  MN.on=1;MN.v="load";MN.importError=msg||"That save could not be read; your current game is untouched.";MN.bad={nm:MN.fname||"",for:MN.importError};
 }
 MN.txt=null;MN.ask=null;MN.fname=null;render();
 if(imported&&fresh)saveBrowserImportedCareer();
}
function wzH(){return`<div class="wz"><aside class="steps"><div class="brand" style="border:0">${sealSvg()}<div><h1>Federalis</h1><small>New career</small></div></div>${(pfOn()?["Portrait","Identity","Beliefs","Background","Constituency","Summary"]:WST).map((t,i)=>`<button class="stp-i${i==MN.step?" on":""}${i<MN.step?" ok":""}" onclick="wzSet(${i})"><i>${i<MN.step?"✓":i+1}</i><span>${t}</span></button>`).join("")}</aside>
 <div class="main" id="stp">${stepH()}</div><aside class="pv" id="pv">${pvH()}</aside><div class="nav" id="wnav">${navH()}</div></div>`}
// ---- main menu, load, settings
function slotMeta(k){if(typeof SB!=="undefined"&&SB.enabled)return SB.metas[String(k)]||null;const raw=localStorage.getItem("rps"+k);if(raw==null)return null;let m=null;try{m=JSON.parse(localStorage.getItem("rpm"+k)||"null")}catch(e){}
 if(!m){const t=unpackText(raw);if(t==null)return{bad:1};m=saveMetaFrom(t,null);if(m.bad)return m}return m}
function saveMetaFrom(raw,m){if(!m){try{const g=JSON.parse(raw).G,me=g.me||g.leg.find(x=>x.P),q=g.n.q;m={nm:me.nm,off:OFFN(g),home:g.home,when:"Q"+(q%4+1)+" "+(2027+Math.floor(q/4)),p:me.p,app:me.app||null,age:me.age0!=null?me.age0+Math.floor(q/4):null,ap:null}}catch(e){return{bad:1}}}return m}
function metaOf(){
 const m=G.me,meta={nm:m.nm,off:epLabel()||OFF(),home:G.home,when:dt(),p:m.p,app:m.app||null,age:ageFor(m),ap:G.off>=0&&typeof pwJob=="function"&&pwJob()?appr():null,ts:Date.now()};
  {const id=typeof careerIdOf==="function"?careerIdOf(G):null;if(id)meta.careerId=id}
 if(typeof SB!=="undefined"&&SB.enabled){
  // Reserve order before the worker runs. Only committed metadata is
  // visible to Continue. Keep the real timestamp for the archive label.
  let previous=SB.lastOrder||0;
  for(const slot of Object.values(SB.metas)){
   if(slot&&!slot.bad)previous=Math.max(previous,desktopSaveOrder(slot));
  }
  SB.lastOrder=Math.max(meta.ts,previous+1);
  if(SB.lastOrder>meta.ts)meta.continueOrder=SB.lastOrder;
 }
 return meta;
}
function desktopSaveOrder(meta){
 const ts=Number.isSafeInteger(meta.ts)?meta.ts:0;
 return Number.isSafeInteger(meta.continueOrder)&&meta.continueOrder>ts?meta.continueOrder:ts;
}
function metaPort(m,sz){return portrait({id:0,P:1,app:m.app,agx:m.age||45,p:m.p,nm:m.nm},sz)}
function slotC(k,btn){const m=slotMeta(k),lab=k=="A"?"Autosave":/^R\d$/.test(k)?"Kept automatically":"Slot "+k;if(!m)return`<div class="slotc empty"><div class="t"><b>${lab}</b><small class="m">${k=="A"&&G?"Empty until you advance a quarter":"Empty"}</small></div>${G?btn:""}</div>`;if(m.bad){const own=!(typeof SB!=="undefined"&&SB.enabled),u=!own&&typeof SBUnopened!=="undefined"?SBUnopened[k]:null;return`<div class="slotc"><div class="t"><b>${u&&u.nm?esc(u.nm):lab}</b><small class="m">${u&&u.nm?`${[u.off,u.when].filter(Boolean).map(esc).join(" · ")}<br>${lab} · This version of the game could not open this career. It is still stored; nothing was deleted.`:`This save could not be read.${own&&G?" Saving here replaces it.":""}`}</small></div>${own&&G?btn:""}</div>`}
 return`<div class="slotc">${metaPort(m,46)}<div class="t"><b>${esc(m.nm)}</b><small class="m">${esc(m.off||"")} · ${sn(m.home)} · ${esc(m.when||"")}${m.ap!=null&&/^(State Rep|State Sen|U\.S\.|Governor|President)/.test(m.off||"")?" · "+m.ap+"% approval":""}</small><small class="m" style="display:block">${lab}${m.ts?" · saved "+new Date(m.ts).toLocaleString("en-US",{dateStyle:"medium",timeStyle:"short"}):""}</small></div>${btn}</div>`}
// Remember a stable control across the full shell replacement on Escape.
let menuReturn=null;
function focusCareer(opener){
 if(!hasDom()||!G||MN.on||document.querySelector('[role="dialog"]'))return;
 const main=document.getElementById("main-content");
 if(!main)return;
 const visible=el=>el&&!el.disabled&&!el.closest("[hidden],[inert]")&&el.getClientRects().length&&getComputedStyle(el).visibility==="visible";
 let target=opener?.node;
 if(!visible(target))target=opener?.key&&document.querySelector(opener.key);
 if(!visible(target))target=Array.from(main.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=heading]"))
  .find(el=>visible(el)&&el.textContent.trim())||main;
 if(!target.matches("button,a[href],input,select,textarea,summary,[tabindex]"))target.tabIndex=-1;
 target.classList.add("focus-landing");
 target.focus();
}
function rememberMenuOpener(){
 const node=document.activeElement;
 if(!node||node===document.body)return null;
 const label=node.getAttribute("aria-label");
 const key=node.id?"#"+CSS.escape(node.id):node.dataset.key?'button[data-key="'+CSS.escape(node.dataset.key)+'"]':
  label&&node.matches("button.nv")?'button.nv[aria-label="'+CSS.escape(label)+'"]':null;
 return {node,key};
}
const mnGo=v=>{
 const opening=hasDom()&&G&&!MN.on;
 if(opening)menuReturn=rememberMenuOpener();
 MN.importError="";MN.on=1;MN.v=v;render();
 if(opening&&v==="main")document.querySelector('#app button[onclick="mnClose()"]')?.focus();
 if(v==="load"&&!G&&typeof SB!=="undefined"&&SB.enabled)return saveBrowserRefreshArchive()};
function mnClose(){
 const returning=MN.on&&G;
 MN.saveError="";if(G){MN.on=0}else MN.v="main";render();
 if(returning)focusCareer(menuReturn);
 menuReturn=null;
}
function mnLoad(k,ok){if(G&&ok!==1){MN.v="ask";MN.ask="load";MN.arg=k;render();return}if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserLoad(k);const raw=slotRaw(k);if(raw==null){msg="That slot is empty.";render();return}const t=unpackText(raw);if(t==null){msg="That save could not be read; your current game is untouched.";render();return}if(loadText(t)){try{careerAdopt(JSON.parse(localStorage.getItem("rpm"+k)||"null"))}catch(e){}MN.on=0;tab="Office";PRO=null;msg="Loaded "+(k=="A"?"autosave":"slot "+k)+"."}render()}
function mnExit(){if(typeof SB!=="undefined"&&SB.enabled)return saveBrowserExit();if(G){if(!sv("A",1)){msg="Save failed. Your career remains open.";render();return false}byeKeep();G=null}MN.on=1;MN.v="bye";render();return true}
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
 return`<div class="mn mn-title" role="main">${scenePaintH("legislative-office","sky menu-paint")}<div class="title-frame" aria-hidden="true"></div><div class="box"><div class="title-identity"><div class="title-kicker">The American political experience</div><h1>${fedWord()}</h1><div class="title-rule" aria-hidden="true"><i></i><span>✦</span><i></i></div><div class="tag-l">Power is earned. Every choice leaves a record.</div><p class="m title-description">Begin as a citizen, build a coalition, serve in the legislature and shape the nation. Your promises, alliances and decisions become part of its history.</p><div class="title-chapters" role="group" aria-label="Political career possibilities"><span>Citizen</span><i></i><span>Legislator</span><i></i><span>National leader</span></div></div>
 <div class="menu"><div class="menu-section-title"><small>Federalis</small><h2>Your political career</h2></div>${G?mbtn("office","Resume career",esc(G.me.nm)+" · "+esc(OFF())+" · "+dt(),"mnClose()","")+mbtn("save","Save game","Slots A, 1, 2 and 3","mnGo('load')"):b?mbtn("office","Continue",esc(b[1].nm)+" · "+esc(b[1].off||"")+" · "+esc(b[1].when||""),(typeof SB!=="undefined"&&SB.enabled?"saveBrowserContinue()":"mnLoad('"+b[0]+"')"),""):""}
 ${(MN.wip?mbtn("quill","Resume character creation",esc(NG.nm||"Unnamed character")+" · step "+(MN.step+1)+" of 6","mnGo('new')","s"):"")+mbtn("flag","New career",(!G&&b?esc(keptHint()||"Your saved career is kept; you can load it later"):"Create a character and enter politics"),"mnNew()",G||b?"s":"")}${mbtn("laws","Load career","Slots, autosave and save files","mnGo('load')")}${mbtn("fire","Settings","Display, accessibility, notifications, shortcuts","mnGo('set')")}${G?mbtn("save","Save and quit","Saves your career and ends the session","mnExit()"):mbtn("clock","Exit","Saves your career and says goodbye","mnExit()")}</div></div><div class="ver">Political sandbox <span aria-hidden="true">·</span> Offline career simulation</div></div>`}
// The last screen of a session: who you were, that it is kept, and what waits. Filled just before the career is put away (byeKeep), so nothing is read from a career that is no longer open.
function byeKeep(){MN.byeC=null;if(!G||!G.me||!G.n)return;let face="",wait=0,nx=null;try{face=portrait(G.me,220,"priority")}catch(e){}try{wait=officeWork().total;nx=NEXTY()}catch(e){}
 MN.byeC={face,nm:G.me.nm,line:[OFF(),G.home&&G.off!==2?sn(G.home):"",dt()].filter(Boolean).join(" · "),wait,nx}}
function byeH(){const c=MN.byeC;return`<div class="mn sb-wait bye">${typeof scenePaintH==="function"?scenePaintH("legislative-office","sky menu-paint"):""}<div class="sb-wait-in${c&&c.face?" has-face":""}">${c&&c.face?`<div class="sb-face">${c.face}</div>`:""}<div class="sb-say"><h2>Until next time</h2>${c?`<p class="sb-who">${esc(c.nm)} · ${esc(c.line)}</p>`:""}<p>Your career is saved. You can close this window.</p>${c?`<p>${c.wait?`When you come back, ${c.wait===1?"one matter is":nn(c.wait,"matter")+" are"} waiting on your desk${c.nx?`, and the next general election is in ${c.nx}`:""}.`:c.nx?`The next general election is in ${c.nx}.`:""}</p>`:""}<div class="bye-go"><button class="big" onclick="mnGo('main')">Return to the menu</button></div></div></div></div>`}
function keptDelH(k){const m=slotMeta(k)||{},nm=m.nm||"this career";return`<div class="slotc slot-ask" role="alertdialog" aria-label="Delete the kept career ${esc(nm)}"><div class="t"><b>Delete the kept career ${esc(nm)}?</b><small class="m">${esc([m.off,m.when].filter(Boolean).join(" · "))}. This removes it from this computer for good, and it cannot be brought back. To keep a copy, load it and export it to a file first.</small></div><span class="slot-del"><button class="s" onclick="MN.del='';render()">Keep it</button><button class="danger" onclick="saveBrowserDeleteKept('${k}')">Delete ${esc(nm)}</button></span></div>`}
// What went wrong with a file, at the top where the player is looking, with the next step on it.
function loadNoteH(){const t=MN.importError||msg;if(!t)return"";const bad=MN.bad&&MN.bad.for===MN.importError?MN.bad:null;
 return bad?`<div class="load-note bad" role="alert"><span class="load-note-i" aria-hidden="true">!</span><div><b>${bad.nm?`“${esc(bad.nm)}” could not be opened`:"That file could not be opened"}</b><p>${esc(t)} Choose a file that Federalis exported; its name ends in “.json”. Files saved before the game was renamed still open.</p></div><button onclick="$('imp').click()">Choose another file</button></div>`:`<div class="load-note" role="status"><p>${esc(t)}</p></div>`}
// Nothing stored and nothing open: say so, with the way to start, instead of a list of empty rows.
const loadNone=()=>!G&&!["A","1","2","3"].some(k=>slotMeta(k))&&!(typeof SB_KEPT!=="undefined"&&SB_KEPT.some(k=>slotMeta(k)));
function loadH(){return`<div class="mn" role="main"><button class="s back" onclick="mnGo('main')">← Back</button><div class="pane menu-pane"><div class="pane-eyebrow">Career archive</div><h2>Load career</h2><p class="m">Your careers are kept on this computer. ${G?"To keep a spare copy or move one to another computer, export it to a file.":"To export a backup, load a career first. Then open Save &amp; Load and choose Export."}</p>${loadNoteH()}
 ${loadNone()?`<div class="load-none"><b>No saved careers yet</b><p>The game saves by itself every quarter, and you get three slots of your own.</p><button onclick="mnNew()">Start a new career</button></div>`:["A","1","2","3"].map(k=>slotC(k,`<span style="display:flex;gap:8px">${G&&k!=="A"?`<button class="s" onclick="sv('${k}')">Save here</button>`:""}<button onclick="mnLoad('${k}')" ${slotMeta(k)&&!slotMeta(k).bad?"":"disabled"}>Load</button></span>`)).join("")}
 ${typeof SB_KEPT!=="undefined"?SB_KEPT.filter(k=>slotMeta(k)).map(k=>MN.del===k?keptDelH(k):slotC(k,`<span style="display:flex;gap:8px"><button onclick="mnLoad('${k}')" ${slotMeta(k).bad?"disabled":""}>Load</button><button class="s" onclick="MN.del='${k}';render()">Delete</button></span>`)).join(""):""}
 <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">${G?`<button class="s" onclick="exportSave()">Export career to file</button>`:""}<button class="s" onclick="$('imp').click()">Import save file</button><input id="imp" type="file" accept=".json,application/json" hidden onchange="impPick(this)"></div></div></div>`}
const setRow=(t,sub,ctl)=>`<div class="setr"><div><b>${t}</b><small>${sub}</small></div><div class="ctl">${ctl.replace('role="switch"','role="switch" aria-label="'+esc(t)+'"')}</div></div>`;
const swc=(on,fn)=>`<button class="sw2${on?" on":""}" role="switch" aria-checked="${!!on}" onclick="${fn}"></button>`;
const SHORT=[["Ctrl + K","Find a screen by name or task"],["1 – 9 or 0","Open a page, in the order of the menu: 1 is Office, 0 is Justice"],["[ ]","Previous or next screen"],["N","Advance one quarter"],["Y","Advance one year"],["M","Save &amp; Load"],["H or ?","How to Play (opens the guide for the current screen)"],[",","Settings"],["S","Sound on or off"],["F","Toggle fullscreen"],["Esc","Close a panel, or open the game menu"]];
let SETADV=0;
function setH(){/* the page address can pick a layout; read it before the lists below say which one is on */for(const f of[typeof rkUrl==="function"&&rkUrl,typeof dkUrl==="function"&&dkUrl,typeof nvUrl==="function"&&nvUrl])if(f)f();return`<div class="mn set-mn"><button class="s back" onclick="mnClose()">← Back</button><div class="pane menu-pane settings-pane"><div class="pane-eyebrow">Preferences</div><h2>Settings</h2><p class="m">Changes apply at once and are kept on this computer.</p>
 <div class="set-cols"><section>${typeof SND!=="undefined"?SND.settings():""}<h3 class="settings-group">Display and readability</h3>${setRow("Interface scale","Makes everything larger or smaller. Try 125% on high-resolution screens.",`<input type="range" min="75" max="150" step="5" value="${ST.sc}" style="--p:${(ST.sc-75)/75*100}%" aria-label="Interface scale" oninput="stRange('sc',this)"><b id="sv-sc" style="min-width:48px">${ST.sc}%</b>`)}
 ${setRow("Fit large screens","On a very large screen, everything grows so text stays easy to read.",swc(ST.au,"stSet('au',"+(ST.au?0:1)+")"))}
 ${setRow("Text size","Scales text on top of the interface scale.",`<input type="range" min="85" max="140" step="5" value="${ST.ts}" style="--p:${(ST.ts-85)/55*100}%" aria-label="Text size" oninput="stRange('ts',this)"><b id="sv-ts" style="min-width:48px">${ST.ts}%</b>`)}
 ${setRow("Portrait style","The new portraits, or the original paintings. Everybody keeps the same face.",`<select id="pst-view" aria-label="Portrait style" onchange="stSet('pst',this.value)">${[["new","New portraits"],["old","Original paintings"]].map(([v,l])=>`<option value="${v}" ${(naOn()?"new":"old")===v?"selected":""}>${l}</option>`).join("")}</select>`)}
 ${setRow("Animations","Interface transitions and subtle visual effects.",swc(ST.fx,"stSet('fx',"+(ST.fx?0:1)+")"))}

 ${setRow("Reduce motion","Turns off all animation and transitions, whatever the setting above.",swc(ST.rm,"stSet('rm',"+(ST.rm?0:1)+")"))}
 ${setRow("Fullscreen","Fill the whole screen (the F key does the same).",`<button class="s" onclick="fsToggle()">Toggle fullscreen</button>`)}</section>
 <section><h3 class="settings-group">Gameplay and notifications</h3>${setRow("Pop-up notices","Show short notices in the corner after actions.",swc(ST.toast,"stSet('toast',"+(ST.toast?0:1)+")"))}
 ${setRow("Report after advancing","A full report with what changed and what mattered, or just a short notice in the corner.",`<select aria-label="Report after advancing" onchange="stSet('qr',this.value)"><option value="full"${ST.qr!="brief"?" selected":""}>Full report</option><option value="brief"${ST.qr=="brief"?" selected":""}>Short notice</option></select>`)}
 ${setRow("Stop advancing time for","Multi-quarter advances always stop for votes, hearings and elections. Choose how much else interrupts you.",`<select aria-label="Interruptions" onchange="stSet('nt',this.value)"><option value="urgent"${ST.nt=="urgent"?" selected":""}>Only urgent matters</option><option value="all"${ST.nt=="all"?" selected":""}>Any new inbox item</option></select>`)}
 <h3 class="settings-group set-keys">Keyboard shortcuts</h3>${SHORT.map(s=>`<div class="setr" style="padding:8px 0"><div><small style="color:var(--tx)">${s[1]}</small></div><div class="ctl" style="min-width:0">${s[0].split(" ").map(k=>/^(or|–)$/.test(k)?k:`<span class="kbd">${k}</span>`).join(" ")}</div></div>`).join("")}</section></div>
 <details class="set-adv"${SETADV?" open":""} ontoggle="const was=SETADV;SETADV=this.open?1:0;if(SETADV&&!was)this.scrollIntoView({block:'end',behavior:'instant'})"><summary>Other page layouts</summary><p class="m">You can leave these alone. Each page also has older layouts: the same page and numbers, arranged another way. Switching never changes your career.</p><div class="set-advg">
 ${setRow("Chamber","Where the seats, your bills and the calendar stand.",`<select id="leg-layout" aria-label="Legislature layout" onchange="stSet('lg',Number(this.value))">${["Original layout","Chamber floor","Printed calendar","Chamber hall (standard)","Floor schedule"].map((s,i)=>`<option value="${i}" ${ST.lg===i?"selected":""}>${s}</option>`).join("")}</select>`)}
 ${setRow("Nation, Economy, Energy, Justice and History","Bigger map, or equal tiles.",`<select id="nat-view" aria-label="National screens" onchange="stSet('nat',Number(this.value))">${["Standard","Large map and tables","Equal tiles and tables"].map((s,i)=>`<option value="${i}" ${ST.nat===i?"selected":""}>${s}</option>`).join("")}</select>`)}
 ${setRow("Elections","How your race is shown.",`<select id="elx-view" aria-label="Elections screen" onchange="stSet('elx',Number(this.value))">${["Original layout","Race board (standard)","Standings sheet","Map of the race"].map((s,i)=>`<option value="${i}" ${ST.elx===i?"selected":""}>${s}</option>`).join("")}</select>`)}
 ${setRow("Office","How the decisions waiting for you are shown.",`<select id="ofx-view" aria-label="Office screen" onchange="stSet('ofx',Number(this.value))">${["Original layout","One matter at a time (standard)","Day sheet","By authority"].map((s,i)=>`<option value="${i}" ${ST.ofx===i?"selected":""}>${s}</option>`).join("")}</select>`)}
 ${setRow("Older Executive desk","An earlier look for the Executive page. It replaces the Executive layout chosen above.",swc(ST.ex2,"stSet('ex2',"+(ST.ex2?0:1)+")"))}
 ${setRow("Older opening designs","Adds a way to try three earlier designs of the title and character pages.",swc(ST.dsg,"stSet('dsg',"+(ST.dsg?0:1)+")")+(ST.dsg?`<button class="s" style="margin-left:10px" onclick="Preview.open()">Open Designs</button>`:""))}
 </div></details></div></div>`}
function menuScreen(){const v=MN.v;return v=="ask"?askH():v=="newchoice"?newChoiceH():v=="new"?wzH():v=="load"?loadH():v=="set"?setH():v=="bye"?byeH():mainH()}
// ---- keyboard shortcuts
// Tab stays inside an open dialog; Shift+Tab from its first control wraps to its last.
function dwTrap(e){const dr=hasDom()&&document.querySelector(MODAL);if(!dr||e.key!="Tab")return false;
 const F=Array.from(dr.querySelectorAll('button,[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')).filter(x=>!x.disabled&&x.offsetParent!==null);if(!F.length)return false;
 const f=F[0],l=F[F.length-1],a=document.activeElement,out=!dr.contains(a);
 if(out||(e.shiftKey&&a===f)||(!e.shiftKey&&a===l)){e.preventDefault();(e.shiftKey&&!out?l:f).focus();return true}return false}
function onKey(e){if(typeof SB!=="undefined"&&SB.enabled&&SB.busy){e.preventDefault();return}if(G&&epKey(e))return;if(dwTrap(e))return;if(e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target,tn=t&&t.tagName,typing=tn=="INPUT"&&!/^(range|checkbox|radio|button)$/.test(t.type)||tn=="TEXTAREA"||tn=="SELECT";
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
  case"Stories":return sceneH("crisis","Briefing room","Stories","","",13);
  case"People":return peopleStripH(sceneH("people","Who’s who","People","Everyone who matters to your career.","",17));
  case"Draft":return sceneH("draft","Drafting desk","Write the law","Draft, analyze and introduce bills. Every provision is explained, costed and counted.","",5);
  case"Laws":return sceneH("laws","The lawbook","Laws","Every enacted law, its provisions, its effects and its challenges.","",9);
  case"State":return sceneH("nation","The Nation",natTitleH(),ch103On()&&!(+ST.nat)?"":"Click a state to see who governs it and what it has done.","",4);
  case"News":return sceneH("press","The press","Newspapers and polls","What the papers say, and what the numbers show.","",15)}
 return""}
function momentScene(m){const k=(m.kicker||"")+" "+(m.title||"");const kd=/^(law|veto|office|removed)\d/.test(String(m.k||""))?"ceremony":/^lose\d/.test(String(m.k||""))?"hq":/scandal|setback|crisis|lost|fail|veto|strike|default/i.test(k)?"crisis":/elect|won|comeback|campaign|mandate/i.test(k)?"hq":"ceremony";return sceneH(kd,"","","","",String(m.k||"").length+3)}

// People banner: the chamber that is open in the list, its party balance, where you stand in it, and its leaders and chairs (pure: creates nothing, draws no random numbers).
function peopleBandH(ch){
 const M=members(ch).filter(m=>!m.P);if(!M.length)return"";const ld=(G.ld&&G.ld[ch])||{},cm=(G.cm&&G.cm[ch])||[],c={friendly:0,neutral:0,wary:0},P={D:0,R:0,I:0};
 for(const m of members(ch))P[m.aff==="I"?"I":m.p]++;for(const m of M)c[personTrust(m)]++;
 const met=M.filter(m=>(m.mem||[]).some(e=>e&&e.t)||m.rv).length,seats=P.D+P.R+P.I,
  you=c.friendly||c.wary?`${c.friendly} friendly, ${c.wary} wary, ${c.neutral} neutral`:met?`You have dealt with ${met} of them. None is a firm friend or opponent yet`:"You have not dealt with any of them yet";
 const ids=[ld.lead,ld.min,...cm.map(x=>x&&x.chair)].filter((id,i,a)=>id!=null&&id!==0&&a.indexOf(id)===i),ms=ids.map(id=>who(id)).filter(m=>m&&!m.P).slice(0,6),last=m=>String(m.nm).split(" ").slice(-1)[0],shortNm=m=>ms.some(x=>x!==m&&last(x)===last(m))?String(m.nm)[0]+". "+last(m):last(m);
 const roleOf=(m,full)=>m.id===ld.lead?((typeof LEADN!=="undefined"&&LEADN[ch])||"Leader").replace("Majority Leader","Majority leader"):m.id===ld.min?"Minority leader":(x=>x?"Chair, "+(full?x.nm:String(x.nm).replace("Ways and","Ways\u00a0and").split(/ & |, | and /)[0]):"")(cm.find(x=>x&&x.chair===m.id));
 return`<div class="people-band" data-band="${ch}"><div class="people-head-sum" aria-label="Chamber relationships"><small class="pb-ch">${esc(CHN[ch])}</small><h3>${M.length} ${chOf(G.me)===ch?"colleagues and you":"members"}</h3><div class="pb-bal"><span class="r80-split" role="img" aria-label="Democratic ${P.D}, Republican ${P.R}, Independent ${P.I}"><i class="d" style="width:${P.D/seats*100}%"></i><i class="i" style="width:${P.I/seats*100}%"></i><i class="r" style="width:${P.R/seats*100}%"></i></span><span>${P.D} D · ${P.R} R${P.I?" · "+P.I+" I":""}</span></div><p>${you}.</p></div>${ms.length>=3?`<div class="people-strip" role="group" aria-label="${esc(CHN[ch])} leaders and committee chairs">${ms.map(m=>`<button type="button" class="ps" onclick="openPro(${m.id})" data-t="${esc(m.nm+", "+roleOf(m,1))}" aria-label="Open dossier for ${esc(m.nm)}, ${esc(roleOf(m,1))}">${portrait(m,96)}<b>${esc(shortNm(m))}</b> <small>${esc(roleOf(m))}</small></button>`).join("")}</div>`:""}</div>`}
function peopleFormerBandH(){const n=former().length,x=[G.gov,G.prs].filter(m=>m&&!m.P).length,c=formerCands().length;return`<div class="people-band" data-band="FORMER"><div class="people-head-sum"><small class="pb-ch">Outside the chambers</small><h3>${n+x+c} people to know</h3><p>${x} in the executive branch, ${c?nn(c,"candidate")+", ":""}${nn(n,"former official")}. They keep their history and grudges, and some come back.</p></div></div>`}
function peopleStripH(h){try{const f=typeof PCH!=="undefined"&&PCH==="FORMER",b=f?peopleFormerBandH():peopleBandH(peopleResults().ch);return b?h.replace(/<\/header>\s*$/,b+"</header>"):h}catch(e){return h}}
