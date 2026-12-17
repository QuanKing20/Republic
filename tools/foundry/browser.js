"use strict";
const {pathToFileURL}=require("node:url");
const {fs,path,snapshot,check,hash}=require("./core");
const {decode,encode}=require("../qa/visual/png");
const sizes=[[1280,720],[1440,900],[1920,1080],[2560,1600]];
// The browser owns the pixels. Compare exact RGB differences with a small antialiasing tolerance.
function pixels(a,b,width,height){
 const parse=buf=>{
  check(buf.readUInt32BE(16)===width&&buf.readUInt32BE(20)===height,"Unexpected screenshot dimensions");
  const img=decode(buf);
  check(img.w===width&&img.h===height,"Image mismatch");return img;
 };
 const x=parse(a),y=parse(b);let changed=0;
 for(let i=0;i<x.data.length;i+=4){
  const d=Math.max(Math.abs(x.data[i]-y.data[i]),Math.abs(x.data[i+1]-y.data[i+1]),Math.abs(x.data[i+2]-y.data[i+2]));
  if(d>12)changed++;
  x.data[i]=d>12?248:20;x.data[i+1]=d>12?172:31;x.data[i+2]=d>12?89:40;
 }
 return {changed,mask:encode(x)};
}
async function shot(browser,dir,source,side,[width,height],variant){
 const p=await browser.newPage({offline:true,viewport:{width,height},deviceScaleFactor:1,reducedMotion:"reduce"});
 try{
  const errors=[];
  p.on("pageerror",()=>errors.push("script"));
  p.on("console",m=>{if(m.type()==="error")errors.push("console")});
  p.on("request",r=>{if(/^https?:/i.test(r.url()))errors.push("network")});
  p.setDefaultTimeout(8000);
  await p.goto(pathToFileURL(path.join(source,"index.html")).href+"?el="+variant);
  const before=await p.evaluate(()=>{
   newGame({st:"OH",pt:"D",sd:42,ix:-45,start:"office",nm:"Jordan Brooks"});
   MN.on=0;tick(1);tab="Office";render();return saveText();
  });
  await p.locator('button[aria-label="Elections"]').click();
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.width).map(i=>i.decode()))});
  const stats=await p.evaluate(()=>{
   const t=[];for(let i=0;i<22;i++){
    const start=performance.now();render();void document.body.offsetHeight;
    if(i>=5)t.push(performance.now()-start);
   }
   t.sort((x,y)=>x-y);
   return {median:+t[8].toFixed(2),p95:+t[16].toFixed(2)};
  });
  await p.mouse.move(1,1);await p.waitForTimeout(400);
  const cdp=await p.context().newCDPSession(p);await cdp.send("HeapProfiler.collectGarbage");
  stats.heap=(await cdp.send("Runtime.getHeapUsage")).usedSize;
  const measure=await p.evaluate(()=>{
   const el=document.querySelector(".elw"),poll=document.querySelector("#polling"),fund=el.querySelector('button[onclick="fund()"]');
   const y=n=>Math.round(n.getBoundingClientRect().top);
   return {dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],mode:elVariant(),q:G.n.q,phase:G.camp.ph,
    pollY:y(poll),fundY:y(fund),fundBottom:Math.ceil(fund.getBoundingClientRect().bottom),headlineY:y(el.querySelector("h1")||el),fieldSize:G.camp.hop[G.me.p].length,fold:y(document.querySelector("#bar")),pollText:poll.innerText.length,
    zoom:getComputedStyle(document.body).zoom,overflow:Math.max(0,el.scrollWidth-el.clientWidth,document.documentElement.scrollWidth-innerWidth),
    cap:G.cap,cash:G.cash};
  });
  await p.screenshot({path:path.join(dir,side+width+".png"),animations:"disabled"});
  await p.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
  const audit=await p.evaluate(async()=>{
   const r=await axe.run(".elw",{preload:false,runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}});
   const findings=list=>list.map(x=>[x.id,x.nodes.length,x.nodes.map(node=>node.target)]);
   return {version:axe.version,violations:findings(r.violations),incomplete:findings(r.incomplete),passed:r.passes.length};
  });
  const button=p.locator('.elw button[onclick="fund()"]:visible').first();
  await button.focus();
  const focus=await button.evaluate(n=>n.matches(":focus")&&n.getBoundingClientRect().width>0);
  const after=await p.evaluate(()=>saveText());
  await button.press("Enter");
  const action=await p.evaluate(()=>({cap:G.cap,cash:G.cash}));
  return {width,height,stats,measure,audit,focus,action,errors,before:hash(before),after:hash(after)};
 }finally{await p.close()}
}
// Resolve the same binary in doctor and capture. Never launch an override during diagnosis.
function chromiumPath(){
 const file=process.env.CHROME??require("playwright").chromium.executablePath();
 check(file&&fs.statSync(file).isFile()&&(process.platform!=="win32"||/\.exe$/i.test(file)),"Expected Chromium executable");
 fs.accessSync(file,fs.constants.X_OK);
 return path.resolve(file);
}
async function capture(dir,plan){
 const b=await require("playwright").chromium.launch({executablePath:chromiumPath(),args:["--disable-gpu"]});
 const rows={browser:b.version(),base:[],head:[]};
 try{
  for(const side of ["base","head"]){
   const source=snapshot(plan[side]);
   try{for(const size of sizes)rows[side].push(await shot(b,dir,source.tmp,side,size,plan.variant))}
   finally{source.cleanup()}
  }
  return rows;
 }finally{await b.close()}
}
module.exports={sizes,pixels,capture,chromiumPath};
