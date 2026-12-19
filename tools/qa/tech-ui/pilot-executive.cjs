// Usage: node pilot-executive.cjs OUTDIR   (runs against the repository's own index.html; no real saves are touched)
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const out=path.resolve(process.argv[2]||'tech-ui-evidence/pilot');fs.mkdirSync(out,{recursive:true});
const root=path.resolve(__dirname,'..','..','..'),legacy=path.join(__dirname,'legacy-fixed-header.css'),pilot=path.join(__dirname,'pilot-executive.css');
const sizes=[[1280,720],[1440,900],[1920,1080],[2560,1600]];
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});const rows=[],errors=[];
for(const [w,h] of sizes){
 const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));
 await p.goto(pathToFileURL(path.join(root,'index.html')).href);
 await p.evaluate(()=>{newGame({st:'OH',pt:'D',sd:7,ix:-40,se:'comp',nm:'Dana Whitfield',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Executive';render()});
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 const inspect=()=>p.evaluate(()=>{const h=document.querySelector('main.view>header.scene'),q=h.querySelector('.scene-heading p'),a=h.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(q);const t=r.getBoundingClientRect(),m=document.querySelector('main.view');
  const next=h.nextElementSibling.getBoundingClientRect();return {clipped:+Math.max(0,t.bottom-a.bottom).toFixed(2),headerHeight:+a.height.toFixed(2),textBottom:+t.bottom.toFixed(2),headerBottom:+a.bottom.toFixed(2),nextTop:+next.top.toFixed(2),overflow:m.scrollWidth-m.clientWidth,state:JSON.stringify([G,typeof R!=='undefined'?R:null])}});
 const shot=async(n)=>{if(w===1440||w===2560)await p.screenshot({path:path.join(out,`${n}-${w}.png`),clip:{x:0,y:0,width:Math.min(w,1500),height:Math.min(h,520)}})};
 const plain=await inspect();await shot('1-plain');
 await p.addStyleTag({path:pilot});await p.waitForTimeout(80);const plainPilot=await inspect();await shot('2-plain+pilot');
 await p.reload();await p.evaluate(()=>{newGame({st:'OH',pt:'D',sd:7,ix:-40,se:'comp',nm:'Dana Whitfield',start:'office',pri:['edu','hlt']});G.intro=0;MN.on=0;PRO=null;tab='Executive';render()});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 await p.addStyleTag({path:legacy});await p.waitForTimeout(80);const leg=await inspect();await shot('3-legacy-fixed');
 await p.addStyleTag({path:pilot});await p.waitForTimeout(80);const legPilot=await inspect();await shot('4-legacy+pilot');
 const stateEq=plain.state===plainPilot.state&&leg.state===legPilot.state&&plain.state===leg.state;
 const strip=o=>{const {state,...r}=o;return r};
 const noClip=o=>o.clipped<=1&&o.nextTop>=o.headerBottom&&o.overflow<=1;
 rows.push({w,h,plain:strip(plain),plainPilot:strip(plainPilot),legacyReproduction:strip(leg),legacyPlusPilot:strip(legPilot),parity:stateEq,
  pass:noClip(plain)&&noClip(plainPilot)&&noClip(legPilot)&&stateEq&&legPilot.clipped<leg.clipped+1e-9&&plainPilot.headerHeight>=84});
 await c.close()}
await b.close();const r={rows,errors,legacyReproducedClipping:rows.some(x=>x.legacyReproduction.clipped>1),pass:rows.every(x=>x.pass)&&!errors.length};
fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(r,null,2));console.log(JSON.stringify(r,null,1));process.exitCode=r.pass?0:1})().catch(e=>{console.error(e);process.exit(1)});
