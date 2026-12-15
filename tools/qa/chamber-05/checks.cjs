"use strict";
// CHAMBER 05 checks on the real game: state/RNG purity, overflow, identical real controls across treatments,
// keyboard reach, contrast, render cost, four desktop sizes. Writes docs/chamber-05/checks.json.
const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),{pathToFileURL}=require("url");
const SIZES=["1280x720","1440x900","1920x1080","2560x1440"];
const ROLE=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;`;
const URL=pathToFileURL(path.resolve("chamber/stories-laws.html")).href;
(async()=>{const b=await chromium.launch(),R={sizes:{},errors:[]};
for(const s of SIZES){const [w,h]=s.split("x").map(Number);R.sizes[s]={};
 for(const [scr,key,k] of [["Stories","stories","ss"],["Laws","laws","sl"],["Draft","laws","sl"]])for(const m of ["off","a","b"]){
  const p=await b.newPage({viewport:{width:w,height:h}});p.on("pageerror",e=>R.errors.push(`${scr}-${m}@${s}: ${e.message}`));
  await p.goto(URL+`?${key}=${m}&chamber=a`);await p.waitForTimeout(200);
  await p.evaluate(ROLE+`MN.on=0;PRO=null;tab="${scr}";render();`);await p.waitForTimeout(900);
  const r={};
  r.overflowX=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  r.mainOverflow=await p.evaluate(()=>{const e=document.querySelector("main");return e.scrollWidth-e.clientWidth});
  const before=await p.evaluate(()=>saveText());
  await p.evaluate(k=>{SL.set(k,"a");SL.set(k,"b");SL.set(k,"off")},k);
  r.statePure=before===await p.evaluate(()=>saveText());
  await p.evaluate(([k,m])=>SL.set(k,m),[k,m]);
  r.renderMs=await p.evaluate(()=>{const t=[];for(let i=0;i<15;i++){const a=performance.now();render();t.push(performance.now()-a)}t.sort((x,y)=>x-y);return +t[7].toFixed(1)});
  // the same real controls exist in every treatment (CSS must not remove or add handlers)
  r.controls=await p.evaluate(()=>[...document.querySelectorAll("main button,main input,main textarea,main select,main summary")].filter(e=>e.offsetParent||e.tagName==="SUMMARY").length);
  r.docs=await p.evaluate(()=>document.querySelectorAll("main .doc,main .policy-outcome,main .case").length);
  r.minContrast=await p.evaluate(()=>{
   const P=c=>c.match(/[\d.]+/g).map(Number);
   const bg=e=>{while(e){const c=P(getComputedStyle(e).backgroundColor);if(c.length<4||c[3]>.95)return c;e=e.parentElement}return [16,21,28]};
   const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
   let min=21;const w=document.createTreeWalker(document.querySelector("main"),NodeFilter.SHOW_TEXT);
   while(w.nextNode()){const n=w.currentNode;if(!n.textContent.trim())continue;const e=n.parentElement;if(e.closest(".scene,.report-hero,.story-context"))continue;const cs=getComputedStyle(e);if(cs.backgroundImage!=="none"&&e.tagName==="BUTTON")continue;if(cs.visibility==="hidden"||cs.display==="none"||e.offsetWidth===0||e.disabled||e.closest("button:disabled"))continue;
    const a=L(P(cs.color)),bb=L(bg(e)),c=(Math.max(a,bb)+.05)/(Math.min(a,bb)+.05);if(c<min)min=c}
   return +min.toFixed(2)});
  // real interaction
  if(scr==="Stories"){
   r.optionButtons=await p.locator(".case .opts button.av").count();
   await p.locator(".side-files>summary").click();r.sideOpens=await p.evaluate(()=>document.querySelector(".side-files").open);
  }else if(scr==="Laws"){
   await p.locator("details summary").first().click().catch(()=>{});r.detailsOpen=await p.evaluate(()=>!!document.querySelector("main details[open]"));
  }else{
   await p.fill("#ttl","Tenant Protection Act");await p.fill("#tx","Cap rent increases at 3 percent a year.");
   r.typed=await p.evaluate(()=>TTL==="Tenant Protection Act"&&TXT.startsWith("Cap rent"));
   await p.getByRole("button",{name:"Analyze bill"}).click();await p.waitForTimeout(300);
   r.analysed=await p.evaluate(()=>/rent/i.test(document.querySelector("main").innerText)&&!!document.querySelector("#dst"));
  }
  // keyboard
  await p.evaluate(`PRO=null;tab="${scr}";render();`);await p.waitForTimeout(250);
  let reach=false,vis=false;for(let i=0;i<40&&!reach;i++){await p.keyboard.press("Tab");reach=await p.evaluate(()=>!!document.activeElement.closest("main"))}
  vis=reach&&await p.evaluate(()=>{const c=getComputedStyle(document.activeElement);return c.outlineStyle!=="none"||c.boxShadow!=="none"||document.activeElement.matches("input,textarea,select")});
  r.keyboardReach=reach;r.focusVisible=vis;
  R.sizes[s][`${scr}-${m}`]=r;await p.close()}}
await b.close();
fs.mkdirSync("docs/chamber-05",{recursive:true});fs.writeFileSync("docs/chamber-05/checks.json",JSON.stringify(R,null,1));
const bad=[];for(const [s,o] of Object.entries(R.sizes))for(const [k,r] of Object.entries(o)){
 if(r.overflowX>0)bad.push(`${k}@${s} overflowX ${r.overflowX}`);if(!r.statePure)bad.push(`${k}@${s} state changed`);if(r.minContrast<4.5&&!k.endsWith("-off"))bad.push(`${k}@${s} contrast ${r.minContrast}`);
 if(!r.keyboardReach)bad.push(`${k}@${s} keyboard`);
 const o0=o[k.split("-")[0]+"-off"];if(o0&&r.controls!==o0.controls)bad.push(`${k}@${s} controls ${r.controls} vs original ${o0.controls}`);if(o0&&r.docs!==o0.docs)bad.push(`${k}@${s} documents ${r.docs} vs ${o0.docs}`)}
console.log(R.errors.length?"ERRORS "+R.errors.join("|"):"no page errors");console.log(bad.length?bad.join("\n"):"all checks pass");process.exit(bad.length||R.errors.length?1:0)})();
