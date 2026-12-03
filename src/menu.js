// Republic — Milestone 12: main menu, character creation, load screen, settings, keyboard shortcuts, scroll/focus-safe rendering.
// Classic script; shares the global scope. Everything here is offline and procedural.
// ---- settings (kept in localStorage "rpsSet"; applied to <body> and CSS variables)
const STD={sc:100,ts:100,rm:0,nt:"urgent",toast:1,fx:1,au:1};
let ST=(()=>{try{return Object.assign({},STD,JSON.parse(localStorage.getItem("rpsSet")||"{}"))}catch(e){return{...STD}}})();
function stApply(){const d=typeof document!="undefined"?document:null;if(!d||!d.documentElement||!d.documentElement.style||!d.body)return;
 const r=d.documentElement;r.style.setProperty("--ts",ST.ts/100);const w=typeof window!="undefined"&&window.innerWidth||1920,auto=ST.au?Math.max(1,Math.min(1.4,w/1920)):1;const z=+(ST.sc/100*auto).toFixed(3);d.body.style.zoom=z;r.style.setProperty("--z",z);d.body.classList.toggle("rm",!!ST.rm||!ST.fx)}
function stSet(k,v,quiet){ST[k]=v;try{localStorage.setItem("rpsSet",JSON.stringify(ST))}catch(e){}stApply();if(!quiet)render()}
function stRange(k,el,lab){stSet(k,+el.value,1);el.style.setProperty("--p",(el.value-el.min)/(el.max-el.min)*100+"%");const l=$("sv-"+k);if(l)l.textContent=el.value+"%"}
function fsToggle(){const d=document,e=d.documentElement;if(!e||!e.requestFullscreen){msg="This browser does not allow fullscreen from the page. Press F11 instead.";render();return}if(d.fullscreenElement)d.exitFullscreen();else e.requestFullscreen().catch(()=>{})}
// ---- menu state
const MN={on:1,v:"main",step:0,tab:"Face",bye:0};
const WST=["Identity","Appearance","Beliefs","Background","Constituency","Summary"];
// ---- character creation data
const BEL=[
 ["eco","Economy","Redistribution & public investment","Free markets & low taxes",["Strongly favors redistribution and public investment","Leans toward public investment and a strong safety net","A mixed-economy pragmatist","Leans toward markets and lower taxes","Strongly favors free markets and low taxes"],"Decides how unions, teachers, tenants and seniors feel about you at the start, against business, taxpayers and builders."],
 ["soc","Social values","Progressive","Traditional",["Strongly progressive on social questions","Leans progressive","Socially moderate","Leans traditional","Strongly traditional on social questions"],"Shapes where you sit among your party’s members and which wing claims you."],
 ["gov","Role of government","Active & regulating","Limited & restrained",["Wants an active, regulating government","Leans toward active government","Judges each programme on its merits","Leans toward limited government","Wants a small, restrained government"],"Colours your relationship with hospitals and health groups versus the taxpayers’ lobby."],
 ["sty","Political style","Establishment","Insurgent",["Institutionalist: works through party and committee","Leans establishment","Pragmatic: both inside and outside","Leans insurgent","Insurgent: runs against the system"],"Insurgents are less loyal to leadership and take bigger risks; institutionalists get along with the whips."]];
const IDN={
 D:[["prog","Progressive","Bold public investment and social change; the party’s activist wing.",[-78,-72,-68,38]],["labor","Labor Democrat","Wages, unions and working families first; socially mixed.",[-62,-8,-45,5]],["mainD","Mainstream Democrat","Pragmatic liberal: expand opportunity, protect the safety net.",[-42,-40,-34,-6]],["blue","Blue Dog","Fiscally careful, culturally moderate, wary of big programmes.",[-8,6,6,-14]],["reformD","Reform Democrat","Clean government and growth-minded liberalism.",[-28,-32,-12,32]]],
 R:[["fisc","Fiscal Conservative","Low taxes, balanced budgets, lighter regulation.",[62,12,72,-10]],["mainR","Mainstream Republican","Traditional conservatism: markets, order, strong families.",[42,36,42,-10]],["soccon","Social Conservative","Faith, family and community values come first.",[14,76,34,6]],["pop","Populist","Economically protective, culturally traditional, hostile to elites.",[-6,56,-6,58]],["modR","Moderate Republican","Pragmatic and suburban; plays well with independents.",[20,-6,14,-16]]]};
const BELDEF={D:IDN.D[2][3],R:IDN.R[1][3]};
const bnd=v=>v<-60?0:v<-20?1:v<=20?2:v<60?3:4;
const ixOf=b=>Math.round(.42*b.eco+.22*b.soc+.36*b.gov);
const belOf=a=>({eco:a[0],soc:a[1],gov:a[2],sty:a[3]});
function wzFac(pt,ix){return pt=="D"?(ix<-60?"Progressive Caucus":ix<-25?"Mainstream Democrats":ix<=10?"Blue Dog Coalition":"Maverick Democrat"):(ix>60?"Freedom Caucus":ix>25?"Mainstream Republicans":ix>=-10?"Moderate Republicans":"Maverick Republican")}
const IXL=v=>v<-70?"Far left":v<-30?"Liberal":v<-10?"Center-left":v<=10?"Centrist":v<30?"Center-right":v<70?"Conservative":"Far right";
function grpOf(b){const c=x=>Math.max(-14,Math.min(14,Math.round(x)));return{lab:c(-b.eco*.14),tea:c(-b.eco*.08-b.soc*.06),ten:c(-b.eco*.1-b.soc*.04),sen:c(-b.eco*.04+b.soc*.03),cha:c(b.eco*.13+b.gov*.04),rea:c(b.eco*.06+b.gov*.07),tpa:c(b.eco*.08+b.gov*.12),hos:c(-b.gov*.1-b.eco*.03)}}
function NGD(){const a=lkRand(11,2);return{nm:"Alex Rivera",pt:"D",st:"OH",se:"comp",bg:"teacher",sd:"",age:38,idn:"mainD",bel:belOf(BELDEF.D),pri:["edu","hlt"],app:a,app0:{...a},n:0}}
let NG=NGD();
const FEMS=["Maria","Elena","Dana","Robin","Jordan","Taylor","Priya","Naomi","Grace","Camille","Imani","Sofia"],LASTS=LN;
// ---- helpers for targeted updates (typing never rebuilds the form)
const hasDom=()=>typeof document!="undefined"&&!!document.querySelectorAll;
function wzMark(g,v){if(!hasDom())return;document.querySelectorAll('[data-g="'+g+'"]').forEach(b=>{const on=String(b.dataset.v)==String(v);b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)})}
function snap(){if(!hasDom())return null;const d=document,ae=d.activeElement,key=e=>{if(!e||e===d.body)return null;if(e.id)return"#"+e.id;if(e.dataset&&e.dataset.k)return'[data-k="'+e.dataset.k+'"]';if(e.dataset&&e.dataset.g!=null)return'[data-g="'+e.dataset.g+'"][data-v="'+e.dataset.v+'"]';if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))return"@"+e.tagName+"#"+Array.from(d.querySelectorAll(e.tagName)).indexOf(e);return null};
 const sc={};["main.view","#stp",".pane",".drawer",".wz .pv",".mn .menu"].forEach(s=>{const e=d.querySelector(s);if(e)sc[s]=e.scrollTop});
 return{k:key(ae),ss:ae&&ae.selectionStart,se:ae&&ae.selectionEnd,val:ae&&ae.tagName=="TEXTAREA"?ae.value:null,sc,tab,mn:MN.on?MN.v+MN.step:"",win:window.scrollY}}
function restore(s){if(!s||!hasDom())return;const d=document;for(const k in s.sc){if(k=="main.view"&&s.tab!=tab)continue;if((k==".pane"||k=="#stp")&&s.mn!=(MN.on?MN.v+MN.step:""))continue;const e=d.querySelector(k);if(e)e.scrollTop=s.sc[k]}
 if(s.win!=null&&s.tab==tab&&s.mn==(MN.on?MN.v+MN.step:"")&&Math.abs(window.scrollY-s.win)>1)window.scrollTo(0,s.win);
 if(s.k){try{const e=s.k[0]=='@'?d.querySelectorAll(s.k.slice(1).split('#')[0])[+s.k.split('#')[1]]:d.querySelector(s.k);if(e&&e!==d.activeElement){e.focus({preventScroll:true});if(s.ss!=null&&e.setSelectionRange&&e.type!="range"&&e.type!="checkbox")try{e.setSelectionRange(s.ss,s.se)}catch(x){}if(s.val!=null&&e.tagName=="TEXTAREA"&&e.value!=s.val)e.value=s.val}}catch(x){}}}
const wzKeep=fn=>{const s=snap();fn();restore(s)};
function stpUp(){const e=$("stp");if(!e)return;wzKeep(()=>{e.innerHTML=stepH()});navUp()}
function pvUp(){const e=$("pv");if(e)e.innerHTML=pvH()}
function navUp(){const e=$("wnav");if(e)e.innerHTML=navH()}
// ---- appearance
const swC={sk:i=>LK.skin[i][1],hairC:i=>LK.hair[i][1],eyeC:i=>LK.eye[i][0],clothC:i=>LK.cloth[i][0]};
const swL={sk:i=>"Skin tone "+(i+1),hairC:i=>LK.hair[i][2],eyeC:i=>LK.eye[i][1],clothC:i=>LK.cloth[i][1]};
function ngA(k,v){NG.app[k]=v;wzMark(k,v);pvUp()}
function ngAge(el){NG.age=+el.value;const l=$("ng-agev");if(l)l.textContent=NG.age;el.style.setProperty("--p",(el.value-el.min)/(el.max-el.min)*100+"%");pvUp()}
function ngNm(el){NG.nm=el.value;const b=$("wnext");if(b)b.disabled=!NG.nm.trim();pvUp()}
function ngName(){NG.n++;const g=NG.app.g==0?FEMS:FN.split(" ").filter(x=>!FEMS.includes(x)),f=g[Math.floor(hs(NG.n,41)*g.length)],l=LASTS.split(" ");NG.nm=f+" "+l[Math.floor(hs(NG.n,43)*l.length)];const i=$("ng-nm");if(i)i.value=NG.nm;navUp();pvUp()}
function ngRand(){NG.n++;const g=NG.app.g;NG.app=lkRand((Date.now()%90000)+NG.n*131,g);stpUp();pvUp()}
function ngReset(){NG.app={...NG.app0};stpUp();pvUp()}
function ngTab(t){MN.tab=t;stpUp()}
// ---- beliefs
function ngParty(p){NG.pt=p;if(!IDN[p].some(x=>x[0]==NG.idn)&&NG.idn!="custom"){NG.idn=IDN[p][p=="D"?2:1][0];NG.bel=belOf(IDN[p][p=="D"?2:1][3])}else if(NG.idn=="custom"){}stpUp();pvUp()}
function ngIdn(id){const x=IDN.D.concat(IDN.R).find(y=>y[0]==id);if(!x)return;NG.idn=id;NG.pt=IDN.D.includes(x)?"D":"R";NG.bel=belOf(x[3]);stpUp();pvUp()}
function ngBel(k,el){NG.bel[k]=+el.value;NG.idn="custom";el.style.setProperty("--p",(+el.value+100)/2+"%");const l=$("bl-"+k);if(l)l.textContent=BEL.find(b=>b[0]==k)[4][bnd(+el.value)];wzMark("idn","custom");const s=$("bsum");if(s)s.innerHTML=bsumH();pvUp()}
function bsumH(){const ix=ixOf(NG.bel),f=wzFac(NG.pt,ix),odd=NG.pt=="D"?ix>10:ix<-10,g=grpOf(NG.bel),top=Object.entries(g).filter(x=>x[1]!=0).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4).map(x=>GROUPS.find(y=>y[0]==x[0])[1]+" "+(x[1]>0?"+":"")+x[1]);
 return`<div class="stat3"><div><small>Overall</small><b>${IXL(ix)}</b></div><div><small>You will sit with</small><b style="font-size:calc(16px*var(--ts))">${f}</b></div><div><small>Style</small><b style="font-size:calc(16px*var(--ts))">${BEL[3][4][bnd(NG.bel.sty)].split(":")[0]}</b></div></div>
 <p class="m" style="margin:10px 0 0">${odd?`<b style="color:var(--wr,#e0a050)">Out of step with your party:</b> your beliefs sit on the ${NG.pt=="D"?"right":"left"} of most ${NG.pt=="D"?"Democrats":"Republicans"}, so expect friction in primaries and with leadership. `:""}${top.length?`Starting goodwill: ${top.join(" · ")}.`:"You start with no strong group ties."}</p>`}
// ---- background and platform
function ngBg(id){NG.bg=id;const b=BGS.find(x=>x.id==id);if(b&&!NG.pri.includes(b.x)){NG.pri=[b.x].concat(NG.pri.filter(x=>x!=b.x)).slice(0,3)}stpUp();pvUp()}
function ngPri(k){const i=NG.pri.indexOf(k);if(i>=0)NG.pri.splice(i,1);else if(NG.pri.length<3)NG.pri.push(k);else{msg="Pick at most three: a platform is a promise you will be held to.";render();return}wzMark("pri",k);const n=$("pri-n");if(n)n.textContent=NG.pri.length+" of 3 chosen";document.querySelectorAll&&document.querySelectorAll('[data-g="pri"]').forEach(b=>b.classList.toggle("on",NG.pri.includes(b.dataset.v)));pvUp()}
// ---- constituency
const ngEc={};
function ngEcon(st){if(ngEc[st])return ngEc[st];const R0=R;R=17;let s;try{s=mk(st)}finally{R=R0}const ind=s.ec.ind.map((x,i)=>[IND[i][1],x.e]).sort((a,b)=>b[1]-a[1]).slice(0,3);return ngEc[st]={ind,u:s.u,pov:s.pov}}
function ngState(id){if(RAW.split(",").some(a=>a.split(":")[0]==id)){NG.st=id;stpUp();pvUp()}}
const suState=ngState;
function ngSeat(k){NG.se=k;stpUp();pvUp()}
// ---- the preview side-panel
function ngMe(yrs){return{id:0,P:1,app:NG.app,agx:NG.age+(yrs||0),p:NG.pt,nm:NG.nm}}
function pvH(){const bg=BGS.find(b=>b.id==NG.bg)||BGS[0],ix=ixOf(NG.bel),row=RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==NG.st)||["OH",11,0];
 return`<div class="band ${NG.pt}"></div><div class="pvp">${lkSvg(NG.app,{age:NG.age,sz:224,nm:NG.nm,p:NG.pt})}</div><div class="pvn">${esc(NG.nm.trim()||"Your name")}</div><div class="pvt">${NG.pt=="D"?"Democrat":"Republican"} · ${esc(bg.job)} · age ${NG.age}</div>
 <div class="pvf"><div><span>Beliefs</span><b>${wzFac(NG.pt,ix)}</b></div><div><span>Seat</span><b>${sn(NG.st)} · ${{safe:"safe",comp:"competitive",up:"uphill"}[NG.se]}</b></div><div><span>Platform</span><b>${NG.pri.length?NG.pri.map(k=>CATS[k]).join(", "):"none yet"}</b></div></div>
 <div style="width:100%;border-top:1px solid #243145;padding-top:10px"><div class="fld2" style="margin:0 0 8px">Through the years</div><div style="display:flex;justify-content:space-between;gap:6px">${[0,8,18,30].map(y=>`<div style="text-align:center">${lkSvg(NG.app,{age:NG.age+y,sz:58,p:NG.pt})}<small class="m" style="display:block">${NG.age+y}</small></div>`).join("")}</div></div>`}
// ---- wizard steps
const wzOpts=(g,arr,cur)=>`<div class="chips2">${arr.map((l,i)=>`<button class="cp${cur==i?" on":""}" data-g="${g}" data-v="${i}" aria-pressed="${cur==i}" onclick="ngA('${g}',${i})">${l}</button>`).join("")}</div>`;
const sws=(g,n,cur)=>`<div class="sw">${Array.from({length:n},(_,i)=>`<button class="${cur==i?"on":""}" data-g="${g}" data-v="${i}" aria-pressed="${cur==i}" title="${swL[g](i)}" aria-label="${swL[g](i)}" style="background:${swC[g](i)}" onclick="ngA('${g}',${i})"></button>`).join("")}</div>`;
const fl=t=>`<label class="fld2">${t}</label>`;
function stepH(){const a=NG.app,s=MN.step;
 if(s==0)return`<h2>Who are you?</h2><p class="lede">Your name will be on ballots, bills and headlines for a long career. Everything you choose here stays with you, and your face will age with you.</p>
  ${fl("Full name")}<div style="display:flex;gap:10px"><input id="ng-nm" class="big-in" value="${esc(NG.nm)}" maxlength="30" autocomplete="off" spellcheck="false" placeholder="Your name" oninput="ngNm(this)" onkeydown="if(event.key=='Enter'&&this.value.trim())wzGo(1)"><button class="s" onclick="ngName()" title="Suggest a name">${ic("star",14)} Suggest</button></div>
  ${fl("Age at the start of your career: <b id='ng-agev' style='color:#f0d68e;letter-spacing:0'>"+NG.age+"</b>")}<input type="range" id="ng-age" min="25" max="70" value="${NG.age}" style="width:100%;--p:${(NG.age-25)/45*100}%" oninput="ngAge(this)"><small class="m">Younger candidates have more years ahead of them; older ones arrive with more history. You will visibly age as quarters pass.</small>
  ${fl("Gender presentation")}${wzOpts("g",LK.gender,a.g)}
  <p class="m" style="margin-top:26px">Next you will design your look, set your beliefs and choose where to run. The portrait on the right updates as you go.</p>`;
 if(s==1){const T=MN.tab,tabs=["Face","Hair","Attire","Backdrop"];
  return`<h2>Your look</h2><p class="lede">Design the face voters will see. It is yours for the whole career.</p>
  <div style="display:flex;gap:10px;margin-bottom:14px"><button onclick="ngRand()">${ic("star",14)} Randomize</button><button class="s" onclick="ngReset()">Reset</button></div>
  <div class="tabs2" role="tablist">${tabs.map(t=>`<button role="tab" class="${t==T?"on":""}" data-k="tab${t}" onclick="ngTab('${t}')">${t}</button>`).join("")}</div>
  ${T=="Face"?`${fl("Skin tone")}${sws("sk",8,a.sk)}${fl("Face shape")}${wzOpts("face",LK.faces,a.face)}${fl("Eyes")}${wzOpts("eyes",LK.eyes,a.eyes)}${fl("Eye colour")}${sws("eyeC",6,a.eyeC)}${fl("Eyebrows")}${wzOpts("brows",LK.brows,a.brows)}${fl("Nose")}${wzOpts("nose",LK.noses,a.nose)}${fl("Expression")}${wzOpts("mouth",LK.mouths,a.mouth)}`:
   T=="Hair"?`${fl("Hairstyle")}${wzOpts("hair",LK.hairs,a.hair)}${fl("Hair colour")}${sws("hairC",10,a.hairC)}${fl("Facial hair")}${wzOpts("facial",LK.facial,a.facial)}${fl("How early you go grey")}<input type="range" min="0" max="100" value="${Math.round(a.gr*100)}" style="width:100%;--p:${a.gr*100}%" data-k="gr" oninput="NG.app.gr=this.value/100;this.style.setProperty('--p',this.value+'%');pvUp()"><div class="poles" style="display:flex;justify-content:space-between;color:#8493a8;font-size:12px"><span>Late</span><span>Early</span></div>`:
   T=="Attire"?`${fl("Clothing")}${wzOpts("cloth",LK.clothes,a.cloth)}${fl("Clothing colour")}${sws("clothC",10,a.clothC)}${fl("Glasses")}${wzOpts("glasses",LK.glasses,a.glasses)}${fl("Accessory")}${wzOpts("acc",LK.accs,a.acc)}`:
   `${fl("Portrait backdrop")}${wzOpts("bg",LK.bgs,a.bg)}<p class="m" style="margin-top:14px">The backdrop appears on your portrait in dossiers, ballots and news.</p>`}`}
 if(s==2){const ix=ixOf(NG.bel);
  return`<h2>What do you believe?</h2><p class="lede">Pick an identity to start from, then adjust each belief. They decide which groups trust you on day one and where you sit in your party.</p>
  ${fl("Party")}<div class="fgrid g3"><button class="opt${NG.pt=="D"?" on":""}" data-g="pt" data-v="D" onclick="ngParty('D')"><b>Democratic Party</b><small>Primaries, caucus and leadership are Democratic.</small></button><button class="opt${NG.pt=="R"?" on":""}" data-g="pt" data-v="R" onclick="ngParty('R')"><b>Republican Party</b><small>Primaries, caucus and leadership are Republican.</small></button><div class="opt" style="opacity:.6;cursor:default"><b>Independent</b><small>Not simulated yet: every seat, caucus and primary is a two-party contest. Run as an independent-minded member by choosing Maverick beliefs below.</small></div></div>
  ${fl("Political identity")}<div class="fgrid g3">${IDN[NG.pt].map(x=>`<button class="opt${NG.idn==x[0]?" on":""}" data-g="idn" data-v="${x[0]}" onclick="ngIdn('${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}<button class="opt${NG.idn=="custom"?" on":""}" data-g="idn" data-v="custom" onclick="NG.idn='custom';stpUp()"><b>Custom</b><small>Your own mix. Move any slider below.</small></button></div>
  ${fl("Your beliefs")}${BEL.map(b=>`<div class="dim"><div class="poles"><span>${b[2]}</span><span>${b[3]}</span></div><input type="range" min="-100" max="100" value="${NG.bel[b[0]]}" style="width:100%;--p:${(NG.bel[b[0]]+100)/2}%" data-k="bel${b[0]}" aria-label="${b[1]}" oninput="ngBel('${b[0]}',this)"><div class="val" id="bl-${b[0]}">${b[4][bnd(NG.bel[b[0]])]}</div><div class="why2">${b[5]}</div></div>`).join("")}
  <div id="bsum" style="margin-top:14px">${bsumH()}</div>`}
 if(s==3){return`<h2>Where did you come from?</h2><p class="lede">Your working life before politics gives you credibility, allies and a field you know cold.</p>
  <div class="fgrid g2">${BGS.map(b=>`<button class="opt${b.id==NG.bg?" on":""}" data-g="bg" data-v="${b.id}" onclick="ngBg('${b.id}')"><b>${b.n}</b><small>${b.d}</small><small style="color:#c9a24e">Allies: ${Object.entries(b.g).map(x=>GROUPS.find(y=>y[0]==x[0])[1]).join(", ")} · Expertise: ${CATS[b.x]}</small></button>`).join("")}</div>
  ${fl("Campaign platform: up to three promises <span id='pri-n' style='letter-spacing:0;color:#8493a8;text-transform:none'>"+NG.pri.length+" of 3 chosen</span>")}<div class="chips2">${Object.keys(CATS).map(k=>`<button class="cp${NG.pri.includes(k)?" on":""}" data-g="pri" data-v="${k}" onclick="ngPri('${k}')">${CATS[k][0].toUpperCase()+CATS[k].slice(1)}</button>`).join("")}</div><small class="m" style="display:block;margin-top:8px">Your platform is a promise. Delivering on it wins trust; ignoring it is remembered by voters and rivals.</small>`}
 if(s==4)return conH();
 return sumH()}
function conH(){const row=RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==NG.st)||RAW.split(",")[0].split(":"),pop=+row[1],ln=+row[2],N=SIZES[NG.st],u=URB[NG.st]||70,w=dkw(u/100),T=w.reduce((a,b)=>a+b,0),ec=ngEcon(NG.st),
  home=(NG.pt=="D")==(ln>0),opp=NG.pt=="D"?"Republican":"Democratic";
 return`<h2>Where will you serve?</h2><p class="lede">You start in your state legislature, in a seat shaped by the state around it.</p>
 <div class="fgrid" style="grid-template-columns:minmax(240px,340px) minmax(0,1fr);align-items:start"><div><div class="c" style="margin:0;padding:10px">${usMap({fill:id=>col(((RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==id)||[0,0,0])[2]),"lean"),sel:NG.st,click:"ngState",labels:false,tip:id=>sn(id)})}</div>
  <select id="ng-st" style="width:100%;margin-top:10px" onchange="ngState(this.value)" aria-label="State">${RAW.split(",").map(a=>a.split(":")[0]).sort((a,b)=>sn(a).localeCompare(sn(b))).map(id=>`<option value="${id}"${id==NG.st?" selected":""}>${sn(id)}</option>`).join("")}</select></div>
 <div><h3 style="margin:0 0 4px;font-size:26px">${sn(NG.st)}</h3><div class="stat3"><div><small>People</small><b>${pop}M</b></div><div><small>Leans</small><b style="color:${ln>=0?"#7fa6e0":"#e08a82"}">${ln>=0?"D +"+Math.round(ln):"R +"+Math.round(-ln)}</b></div><div><small>Urban</small><b>${u}%</b></div><div><small>Legislature</small><b>${NG.st=="NE"?"Unicameral":N[0]+" seats"}</b></div></div>
 ${fl("The state economy")}<p class="m" style="margin:0">${ec.ind.map(x=>`${x[0]} (${Math.round(x[1]*100)}% of jobs)`).join(", ")}. Unemployment ${(+ec.u).toFixed(1)}%, poverty ${(+ec.pov).toFixed(1)}%.</p>
 ${fl("Where its people live")}<div class="mix">${DK.map((k,i)=>`<div class="rw"><span>${k.n}</span><div class="bar2"><i style="width:${Math.round(w[i]/T*100)}%;background:${k.off>=10?"#5d8fd4":k.off<=-8?"#d0605a":"#9a8ac4"}"></i></div><b>${Math.round(w[i]/T*100)}%</b></div>`).join("")}</div></div></div>
 ${fl("Your seat")}<div class="fgrid g3">${[["safe","Safe seat","Your party wins here comfortably. The work is in the chamber, not on the doorstep."],["comp","Competitive","A genuine contest every two years. Every vote and every promise matters."],["up","Uphill","The district leans the other way. Hard to hold, and a win means something."]].map(x=>`<button class="opt${NG.se==x[0]?" on":""}" data-g="se" data-v="${x[0]}" onclick="ngSeat('${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join("")}</div>
 <p class="m" style="margin-top:10px">${home?"The state leans your way, so most districts are friendly.":`The state leans ${opp}, so even a “safe” seat is a smaller margin than it sounds.`} The exact district — its neighbourhoods, economy and concerns — is drawn when your career starts; you will see its full profile in your office.</p>`}
function sumH(){const bg=BGS.find(b=>b.id==NG.bg)||BGS[0],ix=ixOf(NG.bel),row=RAW.split(",").map(a=>a.split(":")).find(a=>a[0]==NG.st)||["OH",11,0],N=SIZES[NG.st],g=grpOf(NG.bel);
 return`<h2>Your candidate file</h2><p class="lede">Check the file below. When you begin, the quarters start to move.</p>
 <div class="dossier"><div class="stamp">Confidential</div><div>${lkSvg(NG.app,{age:NG.age,sz:150,nm:NG.nm,p:NG.pt})}</div><div><h3>${esc(NG.nm.trim()||"You")}</h3><div class="m">${NG.pt=="D"?"Democrat":"Republican"} · ${wzFac(NG.pt,ix)} · age ${NG.age}</div>
 <div class="kk">Before politics</div><p style="margin:0">${esc(bg.n)}. ${esc(bg.d)}</p>
 <div class="kk">Beliefs</div><p style="margin:0">${BEL.map(b=>b[4][bnd(NG.bel[b[0]])]).join("; ")}.</p>
 <div class="kk">Platform</div><p style="margin:0">${NG.pri.length?NG.pri.map(k=>CATS[k]).join(", "):"No promises made."}</p>
 <div class="kk">First office</div><p style="margin:0">${NG.st=="NE"?"State senator in the unicameral Legislature":"Member of the "+N[0]+"-seat State House"} of <b>${sn(NG.st)}</b>, in a ${{safe:"safe",comp:"competitive",up:"uphill"}[NG.se]} seat.</p></div></div>
 ${fl("World seed (optional)")}<input id="ng-sd" value="${esc(NG.sd)}" placeholder="Same seed, same world" size="20" maxlength="9" oninput="NG.sd=this.value.replace(/[^0-9]/g,'');this.value=NG.sd" inputmode="numeric"><small class="m" style="margin-left:10px">A number. Share it to replay the same world.</small>`}
function navH(){const s=MN.step,ok=!!NG.nm.trim();return`<button class="s" onclick="${s?"wzGo(-1)":"mnGo('main')"}">${s?"← Back":"← Menu"}</button><span class="sp"></span><small>Step ${s+1} of ${WST.length}</small>${s<WST.length-1?`<button id="wnext" onclick="wzGo(1)"${ok?"":" disabled"}>Continue →</button>`:`<button class="big" id="wnext" onclick="wzBegin()"${ok?"":" disabled"}>Begin your career</button>`}`}
function wzGo(d){const n=MN.step+d;if(n<0||n>=WST.length)return;if(n>0&&!NG.nm.trim()){msg="Enter a name first.";MN.step=0;render();return}MN.step=n;render()}
function wzSet(n){if(n>0&&!NG.nm.trim()){MN.step=0;render();return}MN.step=n;render()}
function wzBegin(){const ix=ixOf(NG.bel),sty=NG.bel.sty;MN.on=0;MN.v="main";MN.step=0;newGame({st:NG.st,pt:NG.pt,sd:NG.sd,se:NG.se,nm:NG.nm,ix,bg:NG.bg,app:{...NG.app},age:NG.age,bel:{...NG.bel,idn:NG.idn},pri:NG.pri.slice(),grp:grpOf(NG.bel),loy:Math.max(-.25,Math.min(.25,-sty/400)),rsk:Math.max(-.25,Math.min(.25,sty/400))})}
function wzH(){return`<div class="wz">${skySvg(9).replace('class="sky"','class="bgart"')}<aside class="steps"><div class="brand" style="border:0">${sealSvg()}<div><h1>Republic</h1><small>New career</small></div></div>${WST.map((t,i)=>`<button class="stp-i${i==MN.step?" on":""}${i<MN.step?" ok":""}" onclick="wzSet(${i})"><i>${i<MN.step?"✓":i+1}</i><span>${t}</span></button>`).join("")}</aside>
 <div class="main" id="stp">${stepH()}</div><aside class="pv" id="pv">${pvH()}</aside><div class="nav" id="wnav">${navH()}</div></div>`}
// ---- main menu, load, settings
function slotMeta(k){const raw=localStorage.getItem("rps"+k);if(raw==null)return null;let m=null;try{m=JSON.parse(localStorage.getItem("rpm"+k)||"null")}catch(e){}
 if(!m){try{const g=JSON.parse(raw).G,me=g.me||g.leg.find(x=>x.P),q=g.n.q;m={nm:me.nm,off:"State legislator",home:g.home,when:"Q"+(q%4+1)+" "+(2027+Math.floor(q/4)),p:me.p,app:me.app||null,age:me.age0!=null?me.age0+Math.floor(q/4):null,ap:null}}catch(e){return{bad:1}}}return m}
function metaOf(){const m=G.me;return{nm:m.nm,off:OFF(),home:G.home,when:dt(),p:m.p,app:m.app||null,age:ageFor(m),ap:appr(),ts:Date.now()}}
function metaPort(m,sz){return lkSvg(m.app||lkRand(3,2),{age:m.age||45,sz,p:m.p,nm:m.nm})}
function slotC(k,btn){const m=slotMeta(k),lab=k=="A"?"Autosave":"Slot "+k;if(!m)return`<div class="slotc" style="opacity:.55"><div class="t"><b>${lab}</b><small class="m">Empty</small></div></div>`;if(m.bad)return`<div class="slotc"><div class="t"><b>${lab}</b><small class="m">This save could not be read.</small></div></div>`;
 return`<div class="slotc">${metaPort(m,46)}<div class="t"><b>${esc(m.nm)}</b><small class="m">${esc(m.off||"")} · ${sn(m.home)} · ${esc(m.when||"")}${m.ap!=null?" · "+m.ap+"% approval":""}</small><small class="m" style="display:block">${lab}${m.ts?" · saved "+new Date(m.ts).toLocaleDateString():""}</small></div>${btn}</div>`}
const mnGo=v=>{MN.on=1;MN.v=v;if(v=="new")MN.step=0;render()};
function mnClose(){if(G){MN.on=0}else MN.v="main";render()}
function mnLoad(k){const t=localStorage.getItem("rps"+k);if(t==null){msg="That slot is empty.";render();return}if(loadText(t)){MN.on=0;tab="Office";PRO=null;msg="Loaded "+(k=="A"?"autosave":"slot "+k)+"."}render()}
function mnExit(){if(G){sv("A",1);G=null}MN.on=1;MN.v="bye";render()}
function bestSlot(){let b=null;for(const k of["A","1","2","3"]){const m=slotMeta(k);if(m&&!m.bad&&(!b||(m.ts||0)>(b[1].ts||0)))b=[k,m]}return b}
const mbtn=(ico,t,sub,on,cls)=>`<button class="${cls||"s"}" onclick="${on}">${ic(ico,22)}<span>${t}${sub?`<small>${sub}</small>`:""}</span></button>`;
function mainH(){const b=bestSlot();
 return`<div class="mn">${skySvg(5)}<div class="box"><div><svg class="seal" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="none" stroke="#c9a24e" stroke-width="1.600"/><circle cx="20" cy="20" r="14" fill="#151d28" stroke="#c9a24e" stroke-width=".8"/><path d="M20 9l2.700 6.500 7 .6-5.300 4.600 1.600 6.900L20 24l-6 3.600 1.600-6.900-5.300-4.600 7-.6z" fill="#c9a24e"/></svg><h1>Republic</h1><div class="tag-l">A political career, one quarter at a time.</div><p class="m" style="max-width:44ch;line-height:1.55">Build a name in a state legislature, win a seat in Congress, and perhaps one day the White House. Every promise is remembered; every rival has a memory of their own.</p></div>
 <div class="menu">${G?mbtn("office","Resume career",esc(G.me.nm)+" · "+esc(OFF())+" · "+dt(),"mnClose()","")+mbtn("save","Save game","Slots A, 1, 2 and 3","mnGo('load')"):b?mbtn("office","Continue",esc(b[1].nm)+" · "+esc(b[1].off||"")+" · "+esc(b[1].when||""),"mnLoad('"+b[0]+"')",""):""}
 ${mbtn("flag","New career","Create a character and enter politics","mnGo('new')",G||b?"s":"")}${mbtn("laws","Load career","Slots, autosave and save files","mnGo('load')")}${mbtn("fire","Settings","Display, accessibility, notifications, shortcuts","mnGo('set')")}${G?mbtn("people","Exit to main menu","Autosaves, then returns to the title","mnExit()"):mbtn("clock","Exit","Close the game","mnExit()")}</div></div><div class="ver">Republic · political sandbox · plays offline in your browser</div></div>`}
function byeH(){return`<div class="mn">${skySvg(2)}<div class="box" style="grid-template-columns:1fr;text-align:center;justify-items:center"><div><h1 style="font-size:clamp(30px,4vw,52px)">Until next time</h1><div class="tag-l">Your career has been saved. You can close this tab.</div><button class="big" onclick="mnGo('main')">Return to the menu</button></div></div></div>`}
function loadH(){return`<div class="mn">${skySvg(4)}<button class="s back" onclick="mnGo('main')">← Back</button><div class="pane"><h2>Load career</h2><p class="m">Saves live in this browser. Export a file to wzKeep or move a career; imports wzKeep your character’s look.</p>
 ${["A","1","2","3"].map(k=>slotC(k,`<span style="display:flex;gap:8px">${G?`<button class="s" onclick="sv('${k}')">Save here</button>`:""}<button onclick="mnLoad('${k}')" ${slotMeta(k)&&!slotMeta(k).bad?"":"disabled"}>Load</button></span>`)).join("")}
 <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">${G?`<button class="s" onclick="exportSave()">Export career to file</button>`:""}<button class="s" onclick="$('imp').click()">Import save file</button><input id="imp" type="file" accept=".json,application/json" hidden onchange="importSave(this);if(G){MN.on=0}"></div><small class="m" style="display:block;margin-top:10px">${esc(msg)}</small></div></div>`}
const setRow=(t,sub,ctl)=>`<div class="setr"><div><b>${t}</b><small>${sub}</small></div><div class="ctl">${ctl}</div></div>`;
const swc=(on,fn)=>`<button class="sw2${on?" on":""}" role="switch" aria-checked="${!!on}" onclick="${fn}"></button>`;
const SHORT=[["1 – 9, 0","Open a tab (Office, Stories, Legislature, People, Draft, State, Executive, Courts, Economy, Laws)"],["[  ]","Previous / next tab"],["N","Advance one quarter"],["Y","Advance one year"],["M","Save &amp; load drawer"],["H or ?","How to play"],[",","Settings"],["F","Toggle fullscreen"],["Esc","Close a panel, or open the game menu"]];
function setH(){return`<div class="mn">${skySvg(6)}<button class="s back" onclick="mnClose()">← Back</button><div class="pane"><h2>Settings</h2><p class="m">Saved in this browser. Changes apply immediately.</p>
 ${setRow("Interface scale","Makes everything larger or smaller. Try 125% on high-resolution screens.",`<input type="range" min="75" max="150" step="5" value="${ST.sc}" style="--p:${(ST.sc-75)/75*100}%" aria-label="Interface scale" oninput="stRange('sc',this)"><b id="sv-sc" style="min-width:48px">${ST.sc}%</b>`)}
 ${setRow("Fit large screens","On screens wider than 1920 pixels, enlarge the interface automatically so text stays comfortable.",swc(ST.au,"stSet('au',"+(ST.au?0:1)+")"))}
 ${setRow("Text size","Scales text on top of the interface scale.",`<input type="range" min="85" max="140" step="5" value="${ST.ts}" style="--p:${(ST.ts-85)/55*100}%" aria-label="Text size" oninput="stRange('ts',this)"><b id="sv-ts" style="min-width:48px">${ST.ts}%</b>`)}
 ${setRow("Animations","Moving clouds, twinkling stars and gentle transitions.",swc(ST.fx,"stSet('fx',"+(ST.fx?0:1)+")"))}
 ${setRow("Reduce motion","Turns off all animation and transitions, whatever the setting above.",swc(ST.rm,"stSet('rm',"+(ST.rm?0:1)+")"))}
 ${setRow("Fullscreen","Fill the whole screen (the F key does the same).",`<button class="s" onclick="fsToggle()">Toggle fullscreen</button>`)}
 ${setRow("Pop-up notices","Show short notices in the corner after actions.",swc(ST.toast,"stSet('toast',"+(ST.toast?0:1)+")"))}
 ${setRow("Stop advancing time for","Multi-quarter advances always stop for votes, hearings and elections. Choose how much else interrupts you.",`<select aria-label="Interruptions" onchange="stSet('nt',this.value)"><option value="urgent"${ST.nt=="urgent"?" selected":""}>Only urgent matters</option><option value="all"${ST.nt=="all"?" selected":""}>Any new inbox item</option></select>`)}
 ${setRow("Audio","Republic has no sound yet, so there is nothing to adjust.",`<small>Not available</small>`)}
 <h3 style="margin:24px 0 4px">Keyboard shortcuts</h3>${SHORT.map(s=>`<div class="setr" style="padding:8px 0"><div><small style="color:var(--tx)">${s[1]}</small></div><div class="ctl" style="min-width:0">${s[0].split(" ").map(k=>/^(or|–)$/.test(k)?k:`<span class="kbd">${k}</span>`).join(" ")}</div></div>`).join("")}</div></div>`}
function menuScreen(){const v=MN.v;return v=="new"?wzH():v=="load"?loadH():v=="set"?setH():v=="bye"?byeH():mainH()}
// ---- keyboard shortcuts
function onKey(e){if(e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target,tn=t&&t.tagName,typing=tn=="INPUT"&&!/^(range|checkbox|radio|button)$/.test(t.type)||tn=="TEXTAREA"||tn=="SELECT";
 if(e.key=="Escape"){if(MN.on){if(MN.v=="new")mnGo("main");else if(MN.v!="main")mnClose();else if(G)mnClose();return}if(G){if(PRO!=null||HLP||MNU)closeDw();else mnGo("main")}return}
 if(typing||MN.on||!G)return;const k=e.key,i="1234567890".indexOf(k);
 if(i>=0&&i<TABS.length){tab=TABS[i][0];PRO=null;render();return}
 if(k=="["||k=="]"){const j=Math.max(0,TABS.findIndex(x=>x[0]==tab)),n=(j+(k=="]"?1:-1)+TABS.length)%TABS.length;tab=TABS[n][0];PRO=null;render();return}
 if(k=="n"||k=="N"){nq(1);return}if(k=="y"||k=="Y"){nq(4);return}if(k=="m"||k=="M"){MNU=1;PRO=null;HLP=0;render();return}if(k=="h"||k=="H"||k=="?"){HLP=1;PRO=null;MNU=0;render();return}if(k==","){mnGo("set");return}if(k=="f"||k=="F"){fsToggle()}}

// ---- scene banners: each major screen opens with its own atmosphere (procedural art, no assets)
function banner(){if(!G||!G.me)return"";const me=G.me,p=portrait(me,52,"sq"),ap=appr(),ni=openI().length,nm=esc(me.nm),lv=G.off==2?"federal":G.off==1?"state":"";
 switch(tab){
  case"Office":return sceneH("office",dt()+" · "+sn(G.home),esc(OFF())+" "+nm,`${ap}% approval · ${ni?ni+" matter"+(ni>1?"s":"")+" awaiting you":"nothing urgent on your desk"}`,p,G.home.charCodeAt(0));
  case"Legislature":return sceneH("chamber",G.off>=3?"Congress":"The legislature",esc((CHN&&CHN[CHV])||"The chamber"),"Click any seat to read that member’s dossier.","",CHV?CHV.length:3);
  case"Executive":return sceneH(G.off==1||G.off==2?"ceremony":"office",lv?(lv=="federal"?"The White House":"The Governor’s office"):"Executive branch",lv?esc(G.off==2?"President "+me.nm:"Governor "+me.nm):"The executive branch",lv?"Your orders, appointments, budget and crises.":"Who runs the agencies, and how well.","",5);
  case"Courts":return sceneH("court","The judiciary","The courts","Challenges, injunctions and the justices who decide them.","",8);
  case"Elections":return sceneH("hq","Campaign headquarters",esc(me.nm)+" for "+sn(G.home),"Races, polls and the machine that wins them.",p,11);
  case"Stories":return sceneH(ni>3?"crisis":"people","Developing situations","The week’s stories","What is unfolding, and what it asks of you.","",13);
  case"People":return sceneH("people","Who’s who","People","Everyone who matters to your career.","",17)}
 return""}
function momentScene(m){const k=(m.kicker||"")+" "+(m.title||"");const kd=/scandal|setback|crisis|lost|fail|veto|strike|default/i.test(k)?"crisis":/elect|won|comeback|campaign|mandate/i.test(k)?"hq":"ceremony";return sceneH(kd,"","","","",String(m.k||"").length+3)}
