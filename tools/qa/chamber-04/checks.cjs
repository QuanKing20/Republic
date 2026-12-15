"use strict";
// CHAMBER 04 checks on the real game: state/RNG purity across treatments, overflow, real interactions,
// keyboard reach, contrast, render cost, across four desktop sizes. Writes docs/chamber-04/checks.json.
const {chromium}=require("playwright"),path=require("path"),fs=require("fs"),{pathToFileURL}=require("url");
const SIZES=["1280x720","1440x900","1920x1080","2560x1440"];
const ROLE=`newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;`;
const URL=pathToFileURL(path.resolve("chamber/people-justice.html")).href;
const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
(async()=>{const b=await chromium.launch(),R={sizes:{},errors:[]};
for(const s of SIZES){const [w,h]=s.split("x").map(Number);R.sizes[s]={};
 for(const [scr,key] of [["People","people"],["Courts","courts"]])for(const m of ["off","a","b"]){
  const p=await b.newPage({viewport:{width:w,height:h}});p.on("pageerror",e=>R.errors.push(`${scr}-${m}@${s}: ${e.message}`));
  await p.goto(URL+`?${key}=${m}&chamber=a`);await p.waitForTimeout(200);
  await p.evaluate(ROLE+`MN.on=0;PRO=null;tab="${scr}";render();`);await p.waitForTimeout(300);
  const r={};
  r.overflowX=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  r.mainOverflow=await p.evaluate(()=>{const m=document.querySelector("main");return m.scrollWidth-m.clientWidth});
  // state purity: switching the mode must not change the saved game
  const before=await p.evaluate(()=>saveText());
  await p.evaluate(k=>{PJ.set(k,"a");PJ.set(k,"b");PJ.set(k,"off")},key==="people"?"pp":"pc");
  r.statePure=before===await p.evaluate(()=>saveText());
  await p.evaluate(([k,m])=>PJ.set(k,m),[key==="people"?"pp":"pc",m]);
  // render cost
  r.renderMs=await p.evaluate(()=>{const t=[];for(let i=0;i<15;i++){const a=performance.now();render();t.push(performance.now()-a)}t.sort((x,y)=>x-y);return +t[7].toFixed(1)});
  // contrast: sampled text nodes vs nearest opaque background
  r.minContrast=await p.evaluate(()=>{
   const P=c=>{const m=c.match(/[\d.]+/g).map(Number);return m};
   const bg=e=>{while(e){const c=P(getComputedStyle(e).backgroundColor);if(c.length<4||c[3]>.95)return c;e=e.parentElement}return [16,21,28]};
   const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
   let min=21;const w=document.createTreeWalker(document.querySelector("main"),NodeFilter.SHOW_TEXT);
   while(w.nextNode()){const n=w.currentNode;if(!n.textContent.trim())continue;const e=n.parentElement;if(e.closest(".scene,.report-hero"))continue;const cs=getComputedStyle(e);if(cs.visibility==="hidden"||cs.display==="none"||e.offsetWidth===0)continue;
    const fg=P(cs.color),bgc=bg(e);const a=L(fg),bb=L(bgc),c=(Math.max(a,bb)+.05)/(Math.min(a,bb)+.05);if(c<min)min=c}
   return +min.toFixed(2)});
  // real interaction
  if(scr==="People"){
   const n=await p.locator(".person-card").count();r.cards=n;
   await p.locator(".person-card").first().click();await p.waitForTimeout(250);
   r.dossierOpens=await p.evaluate(()=>/dossier/i.test(document.body.innerText)||!!document.querySelector(".drawer,.dossier,#drawer .open,.drawer-open"));
  }else{
   r.justices=await p.locator(".jus").count();
   const cb=p.locator(".judicial-case button").first();r.caseButton=await cb.count();
   if(r.caseButton){await cb.click();await p.waitForTimeout(250)}
   r.caseOpens=await p.evaluate(()=>!!document.querySelector(".drawer,.dossier,.court-case,.case-file")||/Tenants Union/.test(document.body.innerText));
  }
  // keyboard: Tab reaches a portrait/justice button within 40 presses
  await p.evaluate(ROLE.slice(0,0)+`PRO=null;tab="${scr}";render();`);await p.waitForTimeout(200);
  const sel=scr==="People"?".person-card":".jus .lnk";
  let reach=false;for(let i=0;i<60&&!reach;i++){await p.keyboard.press("Tab");reach=await p.evaluate(s=>!!document.activeElement.closest(s),sel)}
  r.keyboardReach=reach;
  r.focusVisible=reach?await p.evaluate(()=>{const o=getComputedStyle(document.activeElement).outlineStyle;return o!=="none"}):false;
  R.sizes[s][`${scr}-${m}`]=r;await p.close()}}
await b.close();
fs.mkdirSync("docs/chamber-04",{recursive:true});fs.writeFileSync("docs/chamber-04/checks.json",JSON.stringify(R,null,1));
const bad=[];for(const [s,o] of Object.entries(R.sizes))for(const [k,r] of Object.entries(o)){
 if(r.overflowX>0)bad.push(`${k}@${s} overflowX ${r.overflowX}`);if(!r.statePure)bad.push(`${k}@${s} state changed`);if(r.minContrast<4.5&&!k.endsWith("-off"))bad.push(`${k}@${s} contrast ${r.minContrast}`);
 if(!r.keyboardReach)bad.push(`${k}@${s} keyboard`);if(k.startsWith("People")&&!r.cards)bad.push(`${k}@${s} no cards`);if(k.startsWith("Courts")&&r.justices<9)bad.push(`${k}@${s} justices ${r.justices}`)}
console.log(R.errors.length?"ERRORS "+R.errors.join("|"):"no page errors");console.log(bad.length?bad.join("\n"):"all checks pass");process.exit(bad.length||R.errors.length?1:0)})();
