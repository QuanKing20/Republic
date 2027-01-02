// Opens every screen of the game through the real launcher and photographs it at 1440x900, 1280x720 and full height.
// Usage: OUT=folder ONLY=press-*,office-citizen node tools/qa/screens/tour.js [part ...]   (parts: start, role_legislator, campaign, ...; none = all)
const L=require("./lib"),fs=require("fs"),path=require("path");
const OUT=process.env.OUT||"shots",ONLY=(process.env.ONLY||"").split(",").filter(Boolean);fs.mkdirSync(OUT,{recursive:true});
const only=id=>!ONLY.length||ONLY.some(o=>o.endsWith("*")?id.startsWith(o.slice(0,-1)):id===o);
const log=fs.createWriteStream(OUT+"/log-"+process.pid+".txt",{flags:"a"});const say=(...a)=>{console.log(...a);log.write(a.join(" ")+"\n")};
async function snap(s,id){const p=s.p;if(!only(id))return;
 // Keep incidental hover previews out of static reviews. Intentional hover cases live in rare.js.
 await p.mouse.move(2,2);
 const save=async(w,h,suf)=>{await p.setViewportSize({width:w,height:h});await L.settle(p,350);
  // Keep the reviewed controls in frame after a width change.
  const anchor={"draft-filing-sheet":".dfconf","draft-loaded":".draft-analysis","draft-analysis":".draft-analysis","draft-rejected-text":".draft-analysis","press-search-empty":"input[type=search]"}[id];
  if(anchor)await p.locator(anchor).first().evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}),null,{timeout:1500}).catch(()=>{});
 if(id==="night-president-result"){
   const track=p.locator(".nva-tally").first(), bounds=await track.boundingBox();
   const shares=await track.evaluate(el=>[...el.children].map(c=>[+c.style.flexGrow,c.getBoundingClientRect().width]));
   const sum=shares.reduce((acc,row)=>acc+row[0],0);
   if(!bounds||!sum||shares.some(([value,pixels])=>Math.abs(pixels-bounds.width*value/sum)>1))throw Error("Vote bar does not match the results");
   say("vote widths",w,JSON.stringify(shares));
  }
 if(id==="start-settings-layouts")await p.evaluate(()=>document.querySelector(".set-keys")?.scrollIntoView({block:"start",behavior:"instant"}));
 await p.waitForFunction(()=>![...document.querySelectorAll("[data-chx]:not([data-done])")].some(e=>e.offsetParent),null,{timeout:15000}).catch(()=>say(id,"forecast still pending"));
 await p.screenshot({animations:"disabled",path:`${OUT}/${id}-${suf}.png`,timeout:60000})};
 try{await save(1440,900,"1440");
 const m=await p.evaluate(()=>{const vis=e=>e.offsetParent!==null||getComputedStyle(e).position==="fixed";const sc=[...document.querySelectorAll("*")].filter(e=>e.scrollHeight>e.clientHeight+24&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.clientHeight>200&&vis(e)).map(e=>[e.className||e.tagName,e.scrollHeight,e.clientHeight]);
  const de=document.documentElement;let small=0,n=0;const root=document.querySelector("[role=dialog]")||document.querySelector("main.view")||document.body;for(const e of root.querySelectorAll("*")){if([...e.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())&&vis(e)){n++;if(parseFloat(getComputedStyle(e).fontSize)<12)small++}}
  return{doc:de.scrollHeight,ovx:Math.max(de.scrollWidth-innerWidth,...[...document.querySelectorAll("main.view,.drawer")].map(e=>e.scrollWidth-e.clientWidth)),sc,small,n,words:root.innerText.split(/\s+/).length}});
 const extra=Math.max(m.doc-900,0,...m.sc.map(x=>x[1]-x[2]));if(extra>30)await save(1440,Math.min(900+extra,4200),"tall");
 await save(1280,720,"1280");await p.setViewportSize({width:1440,height:900});
 say(id,"height",900+extra,"ovx",m.ovx,"small",m.small+"/"+m.n,"words",m.words,s.errs.length?JSON.stringify(s.errs.splice(0)):"")}catch(e){say(id,"FAIL",String(e).slice(0,200))}}
const ev=(s,f,a)=>s.p.evaluate(f,a);
const go=(s,t,f)=>s.p.evaluate(([t,f])=>{QREP=null;PRO=null;HLP=0;MNU=0;msg="";MN.on=0;ADV=null;SXV=null;G.mm=[];if(G.en)G.en.seen=1;if(typeof CXR!=="undefined"&&CXR)try{CXR=null}catch(e){}tab=t;if(f)(0,eval)(f);render();const m=document.querySelector("main.view");if(m)m.scrollTop=0;scrollTo(0,0)},[t,f||""]);
const tryClick=async(s,sel)=>{try{const l=s.p.locator(sel).first();await l.click({timeout:4000});await s.p.waitForTimeout(500);return true}catch(e){say("  click miss",sel);return false}};
const parts={
async start(){const s=await L.boot();await snap(s,"start-title-new");
 await ev(s,()=>mnGo("set"));await snap(s,"start-settings");await ev(s,()=>{SETADV=1;render();document.querySelector(".set-adv")?.scrollIntoView()});await snap(s,"start-settings-layouts");
 await ev(s,()=>{SETADV=0;mnGo("load")});await snap(s,"start-load-empty");
 await ev(s,()=>mnGo("main"));await ev(s,()=>mnNew());await s.p.waitForTimeout(900);say("mn.v",await ev(s,()=>MN.v));
 const N=["portrait","identity","politics","background","state","review"];
 for(let i=0;i<6;i++){await snap(s,"create-"+(i+1)+"-"+N[i]);if(i===0){await tryClick(s,"[data-k=cw-pick], .cw-face, [data-g=pid]")}if(i===1){await s.p.fill("#ng-nm","Dana Whitfield").catch(()=>say("no name field"))}
  if(i<5){const ok=await tryClick(s,"#wnext");if(!ok)await ev(s,i=>{MN.step=i+1;render()},i)}}
 await tryClick(s,"#wnext");await s.p.waitForTimeout(3500);await snap(s,"arrival-first-day");
 await ev(s,()=>{G.intro=0;render()});await snap(s,"office-first-quarter");
 for(const t of ["Laws","History","Draft"]){await go(s,t);await snap(s,"empty-"+t.toLowerCase())}
 await ev(s,()=>{nq(1);if(ADV)advGo()});await s.p.waitForTimeout(1200);await snap(s,"pop-quarter-report");
 await ev(s,()=>{QREP=null;msg="";MNU=1;render()});await snap(s,"pop-save-load");
 await ev(s,()=>{MNU=0;sv("1");sv("2")});await s.p.waitForTimeout(1500);await ev(s,()=>{mnGo("main")});await snap(s,"start-title-career");
 await ev(s,()=>mnGo("load"));await snap(s,"start-load-slots");await ev(s,()=>mnLoad("1"));await snap(s,"start-confirm-load");
 await ev(s,()=>{MN.ask=null;MN.v="main";render();mnNew()});await snap(s,"start-new-choice");say("v",await ev(s,()=>MN.v));
 await ev(s,()=>{MN.v="ask";MN.ask="replace";render()});await snap(s,"start-confirm-replace");
 await ev(s,()=>{MN.ask=null;MN.v="load";MN.importError="That save is damaged. Your current game is safe.";render()});await snap(s,"start-import-error");
 await ev(s,()=>{SB.busy="Saving your career";render()});await snap(s,"start-busy");await ev(s,()=>{SB.busy="";MN.v="bye";render()});await snap(s,"start-goodbye");
 await ev(s,()=>{MN.on=0;render();Preview.open()});await snap(s,"start-designs");await s.close()},
...Object.fromEntries(["citizen","organizer","legislator","governor","president","senator"].map(r=>["role_"+r,async()=>{const s=await L.boot();await L.career(s.p,r);
 const early=r==="governor"||r==="president";
 if(early){
  await L.adv(s.p,1);
  for(const t of ["Office","Executive"]){await go(s,t);await snap(s,t.toLowerCase()+"-"+r)}
 }
 await L.adv(s.p,early?2:3);
 const all=await ev(s,()=>TABS.map(t=>t[0]));
 const tabs=r==="citizen"||r==="president"||r==="legislator"?all:r==="governor"?["Office","Stories","Elections","Executive","Legislature","Draft","Courts","Economy","State","Justice","History"]:["Office","Elections","Stories","Legislature"];
 for(const t of tabs){if(early&&(t==="Office"||t==="Executive"))continue;await go(s,t);await snap(s,`${t.toLowerCase()}-${r}`)}
 const sub=async(id,t,f)=>{if(!only(id))return;await go(s,t,f);await snap(s,id)};
 if(r==="legislator"){
  await sub("economy-nation","Economy","ESUB='ov'");await sub("economy-state","Economy","ESUB='st'");await sub("economy-federal-budget","Economy","ESUB='fed'");
  await sub("justice-compare","Justice","JSUB='cmp'");await sub("energy-nation","Energy","ENSUB='map'");await sub("energy-policy","Energy","ENSUB='law'");
  await sub("courts-federal","Courts","CTV='F'");await sub("courts-state","Courts","CTV='S'");
  await sub("history-world","History","hSet('world')");
  await sub("nation-other-state","State","SSEL='CA';selSt&&0");
  for(const o of await ev(s,()=>Object.keys(OUT)))await sub("press-"+o,"News",`NWS='${o}';PWV=0`);await sub("press-pollwatch","News","PWV=1");await ev(s,()=>{PWV=0});
  await go(s,"News");if(await tryClick(s,"main.view [data-c105-story], main.view .ch-sans[data-act=story], main.view [data-media=story]"))await snap(s,"press-story-open");
  await go(s,"News");await s.p.locator("main.view input").first().fill("zzzz").catch(()=>0);await s.p.waitForTimeout(500);await snap(s,"press-search-empty");
  await sub("people-senate","People","PCH='SS'");await sub("people-former","People","PCH='FORMER'");await sub("people-no-match","People","PCH='SH';PQ='zzzz'");await ev(s,()=>{PQ=""});
  await sub("chamber-senate","Legislature","CHV='SS'");await sub("chamber-us-house","Legislature","CHV='USH'");
  await go(s,"Legislature","CHV='SH'");await ev(s,()=>{const b=G.bills.find(b=>b.ch==="SH");HM="b"+b.id;render()});await snap(s,"chamber-whip-count");
  await ev(s,()=>{HM="party";const b=G.bills.find(b=>b.ch==="SH");G.foc=b.id;render()});await snap(s,"chamber-bill-open");
  await go(s,"Draft");await ev(s,()=>{starterUse(0)});await snap(s,"draft-loaded");await ev(s,()=>an());await snap(s,"draft-analysis");
  await ev(s,()=>{dfReview()});await snap(s,"draft-filing-sheet");await ev(s,()=>{DRC=0;TXT="Make everyone happy forever. Raise the minimum wage by $2.";an()});await snap(s,"draft-rejected-text");await ev(s,()=>{TXT="";DR=null;render()});await snap(s,"draft-blank");
  await ev(s,()=>{starterUse(0);an();DRC=1;try{intro()}catch(e){}});await go(s,"Legislature");await ev(s,()=>{const b=G.bills.find(b=>b.sp&&b.sp.id===0);if(b){G.foc=b.id;CHV=b.ch}render()});await snap(s,"chamber-own-bill");
  await go(s,"Office");await ev(s,()=>openPro(0));await snap(s,"pop-own-dossier");
  await ev(s,()=>openPro(G.ld.SH.lead||members("SH")[3].id));await snap(s,"pop-colleague-dossier");
  await ev(s,()=>{const c=G.ct.J||G.ct;const j=(who&&Object.values(G.ct).flat(2).find(x=>x&&x.id&&x.nm&&!x.t));openPro(j?j.id:members("SS")[2].id)});await snap(s,"pop-other-dossier");
  await ev(s,()=>{PRO=null;openGuide("welcome",0)});await snap(s,"guide-index");await ev(s,()=>{HLP=0;openGuide()});await snap(s,"guide-for-screen");
  await ev(s,()=>openGuide("walk-law",0));await snap(s,"guide-long-topic");
  const gi=s.p.locator(".drawer input").first();await gi.fill("filibuster").catch(()=>0);await s.p.waitForTimeout(500);await snap(s,"guide-search");await gi.fill("zzzzq").catch(()=>0);await s.p.waitForTimeout(500);await snap(s,"guide-search-empty");
  await ev(s,()=>{HLP=0;moment("law-x","Signed into law","The Family Support Act is law",[["Final vote","62 to 37"],["What changes","Paid leave begins in Q1 2028."],["Who helped","Speaker Ada Mahoney"]]);render()});await snap(s,"pop-moment-law");
  await ev(s,()=>{G.mm=[];msg="You met with Silas Jablonski. They will remember it.";render()});await snap(s,"pop-notice");
  // meeting open: first office visit
  await go(s,"Stories");if(await tryClick(s,"main.view button[onclick^='sxDo']:not([disabled])"))await snap(s,"stories-after-choice");
  await go(s,"Elections","cdOpen()");await snap(s,"elections-other-office");await ev(s,()=>cdAsk("none"));await snap(s,"elections-withdraw");
 }
 if(r==="citizen"){await go(s,"Elections","cdAsk('seat')");await snap(s,"elections-declare");await ev(s,()=>openPro(0));await snap(s,"pop-citizen-dossier")}
 if(r==="governor"||r==="president"){const ex=await ev(s,()=>[...document.querySelectorAll(".x")].length);
  await go(s,"Executive");const T=await s.p.evaluate(()=>[...document.querySelectorAll("main.view [role=tab]")].map(b=>b.id||b.innerText));say("exec tabs",JSON.stringify(T));
  for(const t of T.filter(t=>/^xgt-/.test(t))){await go(s,"Executive",`xgGo('${t.slice(4)}')`);await snap(s,`executive-${r}-${t.slice(4)}`)}
  await go(s,"Executive");await ev(s,()=>document.querySelectorAll("main.view details").forEach(d=>d.open=true));await snap(s,`executive-${r}-all-open`);
  const lv=r==="governor"?"S":"F";await ev(s,()=>{for(const b of G.bills)if(b.st!=="desk"){}});
 }
 await s.close()}])),
async campaign(){const s=await L.boot();await L.career(s.p,"legislator");await L.adv(s.p,4);await go(s,"Elections");await snap(s,"elections-primary");await L.adv(s.p,2);await go(s,"Elections");await snap(s,"elections-general");
 await L.toNight(s.p,6);say("night",await ev(s,()=>JSON.stringify({q:G.n.q,n:!!G.en,fr:G.en&&G.en.fr.length})));await snap(s,"night-opening");await ev(s,()=>{G.en.t=Math.ceil(G.en.fr.length/2);render()});await snap(s,"night-midway");
 await ev(s,()=>enSkip());await snap(s,"night-result");await ev(s,()=>enClose());await snap(s,"elections-after-night");
 await L.adv(s.p,1);await ev(s,()=>{const b=G.bills.find(x=>x);});await go(s,"History");await snap(s,"history-after-term");await go(s,"Laws");await snap(s,"laws-later");await s.close()},
async former(){const s=await L.boot();for(const sd of [3,5,8,13,34,55,89]){await ev(s,sd=>{MN.on=0;startFresh();newGame({st:"PA",pt:"D",sd,ix:-60,se:"up",nm:"Dana Whitfield",age:44,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.mm=[];render()},sd);
  await L.toNight(s.p,9);await ev(s,()=>{if(G.en)enSkip()});await s.p.waitForTimeout(300);const lost=await ev(s,()=>JSON.stringify([G.ms.map(m=>m.k),(document.querySelector(".night")||{innerText:""}).innerText.slice(0,200)]));say("seed",sd,lost);if(/"lost|primlose/.test(lost))break}
 await snap(s,"night-result-lost");await ev(s,()=>enClose());await ev(s,()=>{nq(1);if(ADV)advGo()});await s.p.waitForTimeout(900);await snap(s,"pop-moment-defeat");await ev(s,()=>{G.mm=[];render()});await snap(s,"pop-quarter-report-loss");await L.adv(s.p,1);
 for(const t of ["Office","Stories","Elections","History"]){await go(s,t);await snap(s,t.toLowerCase()+"-former")}await s.close()},
async extras(){const s=await L.boot();await L.career(s.p,"legislator");await L.adv(s.p,3);await go(s,"Office");await ev(s,()=>nq(1));await ev(s,()=>{if(!ADV){render()}});say("adv",await ev(s,()=>!!ADV));await snap(s,"pop-advance-warning");await ev(s,()=>{ADV=null});
 await go(s,"Legislature");await ev(s,()=>{starterUse(0);an();try{intro()}catch(e){}});const mid=await ev(s,()=>{const b=G.bills.find(b=>b.sp&&b.sp.id===0);if(!b)return null;const c=cmte(b.ch,b.cm);tab="Legislature";G.foc=b.id;G.cap=4;try{(typeof talk=="function"?talk:meet)(c.chair,b.id)}catch(e){return String(e)}render();return !!G.cv});say("meeting",mid);await snap(s,"chamber-meeting");
 await go(s,"News");const lab=await ev(s,()=>[...document.querySelectorAll("main.view button")].map(b=>[b.className,Object.keys(b.dataset).join(),b.innerText.slice(0,30)].join("|")).slice(4,20).join("\n"));say(lab);
 const b=s.p.locator("main.view button").filter({hasText:/POLITICS|EXECUTIVE|INTEGRITY|ECONOMY/i}).first();await b.click({timeout:3000}).catch(()=>say("miss"));await snap(s,"press-story-open");
 await go(s,"News");await s.p.locator("main.view input[type=search],main.view input[placeholder*=eadline],main.view input").first().fill("zzzz").catch(()=>say("nofill"));await s.p.keyboard.press("Enter");await s.p.waitForTimeout(600);await snap(s,"press-search-empty");
 await L.adv(s.p,14);for(const t of ["Office","Laws","History","People","Legislature","Stories","News"]){await go(s,t);await snap(s,t.toLowerCase()+"-year4")}await s.close()},
async pres_night(){const s=await L.boot();await L.career(s.p,"president");await L.toNight(s.p,9);await snap(s,"night-president-opening");await ev(s,()=>{G.en.t=Math.ceil(G.en.fr.length/2);render()});await snap(s,"night-president-midway");await ev(s,()=>enSkip());await snap(s,"night-president-result");await s.close()},
async desks(){for(const r of ["governor","president"]){const s=await L.boot();await L.career(s.p,r);for(let i=0;i<7;i++){await L.adv(s.p,1);if(await ev(s,()=>(G.bills||[]).some(b=>b.st==="exec"&&(G.off===2?b.lvl==="F":b.lvl!=="F"))))break}
  say("stages",await ev(s,()=>JSON.stringify([...new Set(G.bills.map(b=>b.st))])));await go(s,"Office");await snap(s,"office-"+r+"-bill-waiting");await go(s,"Executive");await snap(s,"executive-"+r+"-bill-waiting");await L.adv(s.p,1);await go(s,"Office");await snap(s,"office-"+r+"-later");
  await go(s,"Courts");await snap(s,"courts-"+r);await s.close()}},
async layouts(){const s=await L.boot();await L.career(s.p,"legislator");await L.adv(s.p,3);
 const set=(k,v)=>ev(s,([k,v])=>stSet(k,v),[k,v]);const base=await ev(s,()=>({lg:ST.lg,nat:ST.nat,elx:ST.elx,ofx:ST.ofx,shell:ST.shell}));say("defaults",JSON.stringify(base));
 for(const [k,t,n] of [["lg","Legislature",5],["elx","Elections",6],["ofx","Office",6]])for(let v=0;v<n;v++){if(v===base[k])continue;const okv=await ev(s,([k,v])=>k==="elx"?v<RKN.length:k==="ofx"?v<DKN.length:true,[k,v]);if(!okv)continue;await set(k,v);await go(s,t);await snap(s,`old-${t.toLowerCase()}-${v}`);await set(k,base[k])}
 for(let v=0;v<3;v++){if(v===base.nat)continue;await set("nat",v);for(const t of ["State","Economy","Energy","Justice","History"]){await go(s,t);await snap(s,`old-${t.toLowerCase()}-nat${v}`)}}await set("nat",base.nat);
 for(let v=0;v<3;v++){if(v===(+base.shell||0))continue;await set("shell",v);await go(s,"Office");await snap(s,"old-shell-"+v)}await set("shell",base.shell||0);await s.close();
 const g=await L.boot();await L.career(g.p,"governor");await L.adv(g.p,3);await ev(g,()=>{stSet("exg","");stSet("ex2",1)});await go(g,"Executive");await snap(g,"old-executive-desk");await g.close()}};
(async()=>{const w=process.argv.slice(2);for(const k of w.length?w:Object.keys(parts)){try{await parts[k]()}catch(e){say(k,"PART FAIL",e.stack.slice(0,400))}}process.exit(0)})();
