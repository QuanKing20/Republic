"use strict";
// Everything before the first quarter, in the default opening (docs/research/opening.md): the title with the player's own career on it, four ready-made people, and the
// stage of character creation (a full-height portrait, a painted room, and a bar that says what each choice changes in the game). Display only: the character itself is
// still NG in menu.js, and every number shown here is read from the same tables newGame() uses. Nothing here draws from the seeded random stream.
const PR_CAP=s=>s?String(s).charAt(0).toUpperCase()+String(s).slice(1):"";
// ---- ready-made people. Invented names. `hard` describes the start truthfully: the seat setting and whether the person holds office.
const PR_PEOPLE=[
 {k:"nora",pid:"c102_25",nm:"Nora Whitlock",age:56,pa:"R",idn:"modR",bg:"nurse",pri:["hlt","edu"],st:"PA",se:"safe",start:"office",lv:1,hard:"Gentle start",hook:"Ran a hospital for years. Has a safe seat and little to show for it yet."},
 {k:"tessa",pid:"pilot3001",nm:"Tessa Monroe",age:38,pa:"D",idn:"mainD",bg:"teacher",pri:["edu","hlt"],st:"MI",se:"comp",start:"office",lv:2,hard:"Balanced start",hook:"Left the classroom for the State House. Her district could go either way."},
 {k:"marcus",pid:"c102_10",nm:"Marcus Bell",age:49,pa:"R",idn:"fisc",bg:"owner",pri:["inf"],st:"VA",se:"up",start:"office",lv:3,hard:"Hard start",hook:"A shop owner who won where his party loses. Now he has to hold on."},
 {k:"owen",pid:"pilot3012",nm:"Owen Calloway",age:26,pa:"D",idn:"prog",bg:"advocate",pri:["hou","wel"],st:"AZ",se:"comp",start:"organizer",lv:4,hard:"From scratch",hook:"No office and little money, but every tenant knows his name."}
];
function prStart(k){const x=PR_PEOPLE.find(y=>y.k===k);if(!x)return;if(typeof p102Ensure==="function")p102Ensure(true);
 const id=IDN[x.pa].find(y=>y[0]===x.idn)||IDN[x.pa][0];
 NG=Object.assign(NGD(),{nm:x.nm,age:x.age,pa:x.pa,cp:x.pa,idn:id[0],pos:id[3].slice(),sty:stOf(id),bg:x.bg,pri:x.pri.slice(),st:x.st,se:x.se,start:x.start,prm:x.k});
 if(pfIdx().has(x.pid))ngPid(x.pid);MN.wip=1;MN.step=wzAllowed(5);mnGo("new")}
const prChosen=()=>PR_PEOPLE.find(x=>x.k===NG.prm&&x.nm===NG.nm);
// The four stand in front of the capitol, cut out of their plain backdrops by stCut (startart.js); where that cannot be done they keep their framed picture.
function prPeopleH(){const L=PR_PEOPLE.map(x=>({x,e:pfKnown(x.pid)})).filter(o=>o.e);if(!pfOn()||!L.length)return"";
 return `<div class="pr-people st-cast" role="group" aria-label="Ready-made people">${L.map(({x,e})=>`<button type="button" class="pr-pp" data-k="prm-${x.k}" data-pa="${x.pa}" onclick="prStart('${x.k}')"><span class="st-fig">${pfThumb(e,x.age,420,x.pa).replace('alt="Portrait option" loading="lazy"','alt="" loading="eager" data-cut')}</span>
  <span class="pr-ppt"><small class="pr-hard">${x.hard}<i class="pr-pip" aria-hidden="true">${[1,2,3,4].map(n=>`<u${n<=x.lv?" class=\"on\"":""}></u>`).join("")}</i></small><b>${esc(x.nm)}</b><small>${x.pa==="D"?"Democrat":x.pa==="R"?"Republican":"Independent"}, ${x.age}<span class="pr-st">, </span><span>${esc(sn(x.st))}</span></small><em><span>${esc(x.hook)}</span></em><q class="st-runs"><i>Running on</i> ${esc(PR_CAP(x.pri.map(k=>CATS[k]).join(" and ")))}</q></span></button>`).join("")}</div>`}
// ---- the room behind the page
const prRoomH=k=>`<div class="pr-room" aria-hidden="true">${/^(start|wide)-/.test(k)?stScene(k):scenePaintH(k,"pr-paint")}</div>`;
// ---- title
const prKept=()=>{const n=["A","1","2","3"].filter(k=>slotMeta(k)).length;return n>1?n+" saved careers":""};
const prAct=(label,fn,sub,cls)=>`<button type="button" class="op-act${cls?" "+cls:""}" onclick="${fn}"><span>${label}${sub?`<small>${sub}</small>`:""}</span><span aria-hidden="true">→</span></button>`;
function prTitleH(o){const b=G?null:bestSlot(),m=G?metaOf():b&&b[1],notes=(!G&&typeof saveBrowserUnopenedH==="function"?saveBrowserUnopenedH():"")+(!G&&typeof saveBrowserElsewhereH==="function"?saveBrowserElsewhereH():"");
 const wip=MN.wip?prAct("Resume character creation","mnGo('new')",esc(NG.nm||"New candidate")+" · step "+(MN.step+1)+" of 6"):"",load=prAct(G?"Save & load":"Load career","mnGo('load')",G?"":m?prKept():typeof loadNone==="function"&&!loadNone()?"":"No saves yet. Open one from a file.");
 const foot=`<footer class="op-foot"><button onclick="mnGo('set')">${ic("gear",17)} Settings</button><button onclick="mnExit()">${G?"Save and quit":"Exit"}</button><span class="op-made-up">The people in this game are made up. Any likeness to a real person is a coincidence.</span></footer>`;
 const brand=`<header class="pr-brand"><h1>${fedWord()}</h1>${o.switcher}</header>`;
 if(m){const facts=[m.home?esc(sn(m.home)):"",m.age?"Age "+m.age:"",m.ap!=null&&m.ap!==50/* every career opens at 50: no news */?m.ap+"% approval":""].filter(Boolean).join(" · ");
  return `<main class="pr-title pr-has st">${prRoomH(/^President/.test(m.off||"")?"president-office":"start-dawn")}${brand}
  <section class="pr-hero" aria-label="Your career"><div class="pr-heroface st-fig">${metaPort(m,640).replace("<img ","<img data-cut ")}</div>
   <div class="pr-herotext"><small class="pr-kick">${esc(m.when||"Your career")}</small><h2>${esc(m.nm)}</h2><p class="pr-off">${esc(m.off||"")}</p><p class="pr-facts">${facts}</p>${m.ny?`<p class="pr-next">Next: the November ${+m.ny} election</p>`:""}
   <div class="op-play">${prAct(G?"Resume career":"Continue",G?"mnClose()":typeof SB!=="undefined"&&SB.enabled?"saveBrowserContinue()":`mnLoad('${b[0]}')`)}${wip}${prAct("New career","mnNew()",!G&&typeof keptHint==="function"?esc(keptHint()):"")}${load}</div>${notes}</div></section>${foot}</main>`}
 const people=prPeopleH();if(people&&typeof setTimeout==="function")setTimeout(stWarm,600);
 return `<main class="pr-title pr-new st">${prRoomH("start-dawn")}${brand}
  <section class="pr-pitch"><p class="pr-tag"><span class="nb">Start with one seat.</span> Go as far as the voters let you.</p><p class="pr-what">Write bills, count votes, make promises and face the election. Everyone remembers what you did.</p>
  <div class="op-play">${prAct("New career","mnNew()","Create your own politician")}${wip}${load}</div>${notes}</section>
  ${people?`<section class="pr-ready"><h2>Or play one of these four</h2>${people}</section>`:""}${foot}</main>`}
// ---- New career, when there is a previous character to go back to
// Who you could be: six of the faces from the first page, so the empty sheet shows what waits there. The same six every time.
const stMany=()=>`<span class="st-many" aria-hidden="true">${["pilot3007","pilot3014","cast171","cast184","cast198","pilot3003"].map(i=>pfIdx().get(i)).filter(Boolean).map((e,i)=>pfThumb(e,[41,52,36,29,47,63][i],200).replace('loading="lazy"','loading="eager"').replace('decoding="async"','decoding="sync"').replace(/alt="[^"]*"/,'alt=""')).join("")}</span>`;
// Those faces are fetched while the first page is being read, so none of them arrives late on the next one.
let stWarmed=null;
function stWarm(){if(stWarmed||typeof Image!=="function"||typeof pfIdx!=="function")return;stWarmed=[...stMany().matchAll(/ src="([^"]+)"/g)].map(m=>{const i=new Image();i.src=m[1];return i})}
function prChoiceH(o){const c=lastCfg(),hint=typeof keptHint==="function"?keptHint():"",people=prPeopleH();
 const post=(fn,cls,pic,t,d)=>`<button type="button" class="op-act st-post ${cls}" onclick="${fn}"><span class="st-pic">${pic}</span><span class="st-cap"><b>${t}</b><small>${d}</small></span></button>`;
 return `<main class="pr-title pr-choice st"><div class="pr-room st-wall" aria-hidden="true">${stScene("start-office")}</div><header class="pr-brand"><button type="button" class="pr-back" onclick="mnGo('main')">← Menu</button>${hint?`<p class="pr-what">${esc(hint)}</p>`:""}${o.switcher}</header>
  <section class="pr-pitch"><h2>Who will you be?</h2><div class="op-play">${post("startFresh()","st-new",stMany(),"Create a new character","A new face, a blank name, your own beliefs")}${c?post("startReuse()","pr-reuse",metaPort({app:c.app,age:c.age,nm:c.nm,p:c.cp||c.pa},420),`Play ${esc(c.nm||"your last character")} again`,`${[c.pa==="I"?"Independent":c.pa==="R"?"Republican":"Democrat",c.age,c.st&&typeof sn==="function"?esc(sn(c.st)):""].filter(Boolean).join(", ")}. Change anything you like.`):""}</div></section>
  ${people?`<section class="pr-ready"><h2>Or play one of these four</h2>${people.replace("st-cast","st-hang").replaceAll(" data-cut","").replaceAll('decoding="async"','decoding="sync"')}</section>`:""}</main>`}
// ---- what a choice changes (the bar above the buttons). Goodwill is exactly what newGame() gives: the profession's ties plus the ties that follow from beliefs.
function prGoodwill(bg=NG.bg){const g=grpOf(NG.pos),b=(BGS.find(x=>x.id===bg)||BGS[0]).g,cl=x=>Math.max(-100,Math.min(100,x)),o={};for(const [k] of GROUPS)o[k]=cl((b[k]||0)+(g[k]||0));
 if(NG.start==="organizer"){const pk=NG.pri.map(x=>OOG[x]).filter(Boolean)[0]||"lab";o[pk]=cl(cl((b[pk]||0)+14)+(g[pk]||0))}
 return GROUPS.map(([k,n])=>[n,o[k],k]).filter(x=>x[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))}
const prChip=(t,v)=>`<li>${t}${v==null?"":` <b class="${v<0?"neg":"pos"}">${v<0?"−":"+"}${Math.abs(v)}</b>`}</li>`;
// The campaign account on the first day, in dollars. A seat costs more in a state with larger districts, so the same start is worth more there; the career's own conversion is used.
const prStartMoney=(k,st)=>mnyF(CITSTART[k].cash*1000*mfac("seat",st,{id:st,pop:+RAW.split(",").find(a=>a.split(":")[0]===st).split(":")[1]}));
const prAt=(min)=>NG.age>=min?"now":"from "+(2027+min-NG.age);
function wzJoin(pp,ix){return`${NG.pa==="I"?"You sit as an":"You join the"} <b>${esc(wzFac(pp,ix,NG.pa))}</b>`}
// Who holds the lower house, in words that stay true where a second party or a coalition sits with the majority (docs/research/state-chamber-splits.md).
const prHolds=(pw,n,L)=>{const of=`about <b>${n} of ${SIZES[NG.st][0]}</b>`;return NG.st==="NE"?`Nonpartisan, but ${of} are ${pw}`:NG.st==="AK"?`A bipartisan coalition holds ${of}`:`${pw}${L[3]>1?" and allies":""} hold ${of} seats`};
// A state can vote one way for president and give its House to the other side: say so, or the two figures look like a mistake.
const prSplit=L=>{const ln=+(RAW.split(",").map(a=>a.split(":")).find(a=>a[0]===NG.st)||[])[2];return L&&NG.st!=="NE"&&L[1]>L[2]&&Math.abs(ln)>=1&&(ln>0?"D":"R")!==L[0]?prChip(`The state votes ${ln>0?"Democratic":"Republican"} for president.`):""};
function prEffects(i){
 if(i===0)return["Your look",[prChip("Only a picture: it never changes a vote, and it ages with you.")]];
 if(i===1&&NG.age>=Math.max(MINAGE.ush,MINAGE.uss,MINAGE.pres,...ngSeatAges()))return["When you may run",[prChip(`At ${NG.age} you are old enough for <b>every office</b>, the White House included.`)]];
 if(i===1)return["When you may run",[[loHouse(NG.st),...ngSeatAges()],["U.S. House",MINAGE.ush],["U.S. Senate",MINAGE.uss],["President",MINAGE.pres]].map(([n,a,z])=>prChip(z>a&&NG.age<z?`${n} <b>at ${a} to ${z}, by state</b>`:`${n} <b>${prAt(a)}</b>`))];
 if(i===2&&!ngPicked())return["What your party changes",[prChip("Who you sit with, who opposes you, and the color of your signs.")]];
 if(i===2){const pp=effP(),sg=pp==="D"?-1:1,brk=NG.pa==="I"?[]:POL.map((a,k)=>[a[1],NG.pos[k]*sg]).filter(x=>x[1]<=-1.5).map(x=>x[0].toLowerCase());
  return['<span class="pr-gw">Goodwill from your beliefs</span><span class="pr-gs">Your beliefs</span>',[prChip(wzJoin(pp,ixOf(NG.pos))),...prGw(brk.length?0:1,grpOf(NG.pos)),brk.length?prChip(`Your party will fight you on <b class="neg">${esc(pzPol(brk.slice(0,2).join(", ")))}</b>${brk.length>2?` and ${brk.length-2} more`:""}`):""]]}
 if(i===3){const b=BGS.find(x=>x.id===NG.bg)||BGS[0],n=NG.pri.length;
  return["Your past",prGw(1)]}
 if(i===4){const st=NG.start,L=typeof LEGSPLIT!=="undefined"&&LEGSPLIT[NG.st]&&LEGSPLIT[NG.st].H,n0=L?L[1]+L[3]+L[4]:0,pw=L?(L[0]==="D"?"Democrats":"Republicans"):"",mine=L&&L[0]===effP();
  return["What you walk into",[L?prChip(n0===L[2]?"The chamber is tied, so every vote counts.":Math.abs(n0-L[2])<4?"The chamber is split almost evenly.":NG.pa==="I"&&st==="office"&&prSplit(L)?`${prHolds(pw,n0,L)} and your caucus <b class="${mine?"pos":"neg"}">${mine?"leads":"trails"}</b>, though the state leans ${L[0]==="D"?"Republican":"Democratic"}.`:`${prHolds(pw,n0,L)}: ${st==="office"&&NG.pa!=="I"?`you are in the <b class="${mine?"pos":"neg"}">${mine?"majority":"minority"}</b>.`:`${NG.pa==="I"?`your ${effP()==="D"?"Democratic":"Republican"} caucus`:"your party"} <b class="${mine?"pos":"neg"}">${mine?"leads":"trails"}</b>.`}`):"",
   st==="office"?"":prChip(`You start with <b>${prStartMoney(st,NG.st)}</b>${st==="organizer"?", volunteers":""} and <b>${CITSTART[st].nid}%</b> name recognition.`),NG.pa==="I"?"":prSplit(L)]]}
 return["Your first quarter",[prChip(`You ${NG.pa==="I"?"sit as an":"would join the"} <b>${esc(wzFac(effP(),ixOf(NG.pos),NG.pa))}</b>.`),prChip(NG.start==="office"?"First, pick an issue to bring to the floor.":NG.start==="organizer"?"Turn your volunteers into a coalition for your first race.":"Build name recognition and raise money before seeking office.")]]}
// The Politics step counts beliefs alone; the job is chosen on the next page and adds its own ties there.
const prBeliefs=g=>GROUPS.map(([k,n])=>[n,Math.max(-100,Math.min(100,g[k]||0)),k]).filter(x=>x[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
// Who starts out friendly and who does not, with the goodwill out of 100.
const prGw=(n,g)=>{const A=g?prBeliefs(g):prGoodwill(),L=[...A.filter(x=>x[1]>0).slice(0,n),...A.filter(x=>x[1]<0).slice(0,n)],say=(t,S)=>S.length?prChip(`<em>${t}</em> `+S.map(x=>`${x[0]} <b class="${x[1]<0?"neg":"pos"}">${x[1]<0?"−":"+"}${Math.abs(x[1])}</b>`).join(", ")):"";const W=(t,S)=>{const v=Math.max(0,...S.map(x=>Math.abs(x[1])));return v<10?"Slightly "+t:v<25?t.charAt(0).toUpperCase()+t.slice(1):"Very "+t},P=L.filter(x=>x[1]>0),Q=L.filter(x=>x[1]<0);return[say(W("pleased",P),P),say(W("annoyed",Q),Q)].filter(Boolean)};
function prFxH(){if(MN.step===3)return pzPledge();const [t,L]=prEffects(MN.step);return `<b class="pr-fxt">${t}</b><ul>${L.join("")}</ul>`}
// The plate never grows, so a long name is printed smaller.
const prNmK=nm=>nm.length<=14?1:nm.length<=20?.8:.66;
// ---- the person who stands beside every step
function prPersonH(){const bg=careerBackground(BGS.find(b=>b.id===NG.bg)||BGS[0],NG.age),nm=NG.nm.trim(),i=MN.step;
 return `<div class="pr-face op-person">${ngHasPortrait()?ngPort(640,0,1).replace('loading="lazy"','loading="eager"'):""}</div>
 <div class="pr-plate" ${ppPlate(ppPal(ngMe()))}><h2${nm?"":' class="un"'} style="--k:${prNmK(nm)}">${esc(nm||"Your name here")}</h2><p>${i>=2&&ngPicked()?partyLab()+" · ":""}Age ${NG.age}${i>=4?'<i class="pr-dot"> · </i><span class="pr-now">'+esc(sn(NG.st))+"</span>":""}</p>${i>=3?`<p class="pr-life">${esc(pzJobN(bg))}${i===5?'<i class="pr-dot"> · </i><span class="pr-now">'+(NG.start==="office"?(NG.st==="NE"?"State senator":"State representative"):NG.start==="organizer"?"Community organizer":"Private citizen")+'</span>':""}</p>`:""}${i>=2&&ngPicked()?`<span class="pr-kit" style="${paVars(ppNew())}" aria-hidden="true">${""}${pzPin(NG.idn)}</span>`:""}</div>`}
let PR_AT=null; // the step last drawn, so a page fades in when it opens and never while it is being edited
function prWizardH(o){const i=MN.step,moved=PR_AT!==i;PR_AT=i;const L=o.labels();
 return `<main class="pr pr-wiz op-step-${i}${moved?" pr-in":""}"><div class="pr-room st-wall" aria-hidden="true">${stScene("start-office")}</div>
 <aside id="pv" aria-label="Your character">${o.profile()}</aside>
 <nav class="op-route" aria-label="Character creation">${L.map((t,n)=>`<button onclick="wzSet(${n})" data-k="op-step${n}" ${n===i?'aria-current="step"':""} class="${n<i?"done":""}" ${wzAllowed(n)!==n?"disabled":""}><i aria-hidden="true"></i>${t}</button>`).join("")}${o.switcher}</nav>
 <section id="stp" tabindex="-1" aria-label="${L[i]}">${o.step()}</section>
 ${i?`<button type="button" id="pz-down" tabindex="-1" aria-hidden="true" hidden onclick="pzDown()">More<span> below</span> ↓</button>`:""}<div id="prfx" class="pr-fx" ${i===3?"":'role="status" aria-label="What this changes"'}>${prFxH()}</div>
 ${i===3?`<p class="pr-said"><b class="pr-fxt">Why promise</b> Voters press you on what you promised, so have a bill or a result to show.</p>`:""}<footer id="wnav">${o.nav()}</footer>${i===5?`<div id="pz-seed">${pzSeed(1)}</div>`:""}</main>`}
// Every small update of the wizard already calls pvUp(); the bar follows it.
{const up=pvUp;window.pvUp=()=>{up();const e=$("prfx");if(e&&!(MN.step===3&&pzPledgeUp()))e.innerHTML=prFxH()}}
// Pointing at a face (or reaching it with the arrow keys) shows it large before it is chosen, with that person's own ages, colors and similar faces.
function cwPeek(id){if(!hasDom())return;const pv=document.querySelector(".pr-wiz.op-step-0 #pv");if(!pv)return;const old=pv.querySelector(".cw-peek"),e=id&&id!==cwPid()?pfIdx().get(id):null;
 if(!e){if(old)old.remove();return}if(old&&old.dataset.i===id)return;const d=document.createElement("div");d.className="cw-peek";d.dataset.i=id;d.setAttribute("aria-hidden","true");
 d.inert=true;d.innerHTML=cwStage(e);pv.append(d);if(old)old.remove()}
if(typeof document!=="undefined"&&document.addEventListener){
 const tile=e=>e.target&&e.target.closest?e.target.closest(".cw-t"):null;
 // The page moving under a resting mouse (scrolling, arrow keys, a redraw) also fires mouseover: only a mouse that really moved counts.
 let at="";
 document.addEventListener("mouseover",e=>{const now=e.clientX+","+e.clientY,still=now===at;at=now;if(still||!MN.on||MN.v!=="new"||MN.step)return;const t=tile(e);cwPeek(t?t.dataset.v:null)});
 document.addEventListener("mousemove",e=>{at=e.clientX+","+e.clientY},{passive:true});
 document.addEventListener("focusin",e=>{if(!MN.on||MN.v!=="new"||MN.step)return;const t=tile(e);cwPeek(t?t.dataset.v:null)});
 document.addEventListener("click",e=>{if(tile(e))cwPeek(null)})}
// The first faces of the wall are fetched while the title is up, so step 1 opens with people instead of empty tiles. Pictures only; done once, after the page has settled.
if(typeof window!=="undefined"&&typeof Image==="function"&&typeof addEventListener==="function")addEventListener("load",()=>setTimeout(()=>{
 if(!pfOn()||(typeof G!=="undefined"&&G))return;
 prWarm.kept=CW_LOOKS.slice(0,20).map(r=>pfKnown(r.split(" ")[0].split(":")[0])).filter(Boolean).map(e=>{const i=new Image();i.decoding="async";i.src=ppSrc(e.i+pfBand(NGD().age,e));return i})},400));
function prWarm(){return (prWarm.kept||[]).length}
