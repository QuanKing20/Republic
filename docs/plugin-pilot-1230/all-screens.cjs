"use strict";
// Synthetic desktop sweep. node docs/plugin-pilot-1230/all-screens.cjs [output folder] [desktop-preview folder]
const path = require("node:path");
const fs = require("node:fs");
const {chromium} = require("playwright");
const root = path.resolve(process.argv[3] || path.join(__dirname,"../../desktop-preview"));
const out = path.resolve(process.argv[2] || path.join(__dirname,"../../../Federalis-Wide-QA"));
fs.mkdirSync(out,{recursive:true});
const dir = fs.mkdtempSync(path.join(out,"screens-"));
const views = [["Office","Office"],["Stories","Stories"],["People","People"],["Elections","Elections"],
  ["Legislature","Chamber"],["Draft","Drafting"],["Laws","Laws"],["Executive","Executive"],
  ["Courts","Courts"],["Justice","Justice"],["State","Nation"],["Economy","Economy"],
  ["Energy","Energy"],["News","Press"],["History","History"]];
const menus = [["Settings",".set-mn"],["How to play",'[role="dialog"][aria-label="How to Play"]'],
  ["Save and load",'[role="dialog"][aria-label="Game menu"]'],["Main menu","main.pr-title.pr-has"]];
const sizes = [[1440,900],[1280,720],[960,600]];
const report = {root,seed:5,state:"OH",party:"D",planned:sizes.length*(views.length+menus.length),
  checks:[],findings:[],complete:false,passed:false};
const save = () => fs.writeFileSync(path.join(dir,"report.json"),JSON.stringify(report,null,2)+"\n");
function finding(size,screen,kind,message) {
  const row = {size,screen,kind,message};
  report.findings.push(row);
  console.log(JSON.stringify(row));
}
async function sweep(browser,game,width,height) {
  const size = width+"x"+height;
  const ctx = await browser.newContext({viewport:{width,height}});
  let current = "startup";
  try {
    const p = await ctx.newPage();
    p.setDefaultTimeout(4500);
    const flag=(kind,msg)=>finding(size,current,kind,String(msg).slice(0,600));
    p.on("pageerror",e=>flag("page",e.message));
    p.on("console",m=>{if(m.type()==="error")flag("console",m.text())});
    p.on("response",r=>{if(r.status()>=400)flag("http",r.status()+" "+r.url())});
    await p.goto(game.origin,{timeout:30000});
    await p.waitForFunction(()=>typeof newGame==="function"&&typeof MN!=="undefined",null,{timeout:20000});
    await p.evaluate(sd=>{
      MN.on=0;startFresh();
      newGame({st:"OH",pt:"D",sd,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
      G.intro=0;tab="Office";render();
    },report.seed);
    await p.waitForTimeout(600);
    async function check(name,selector,id) {
      current=name;
      const shot=size+"-"+name.toLowerCase().replaceAll(" ","-")+".png";
      const result={size,screen:name,kind:id?"view":"menu",shot,loaded:false};
      report.checks.push(result);
      try {
        const btn=p.locator(".rail").getByRole("button",{name,exact:true});
        await btn.scrollIntoViewIfNeeded();
        await btn.focus();
        const focused=await btn.evaluate(e=>{
          const r=e.getBoundingClientRect();
          return document.activeElement===e&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
        result.controlFocusedAndVisible=focused;
        if(!focused)flag("focus","Rail control is unfocused, clipped or covered");
        await p.keyboard.press("Enter");
        const target=p.locator(selector);
        await target.waitFor({state:"visible"});
        await p.waitForTimeout(450);
        Object.assign(result,await target.evaluate(e=>{
          const rail=document.querySelector(".rail nav [aria-current=page]");
          return {screenId:e.dataset.screen||null,currentTab:rail?.getAttribute("aria-label")||null,
            visibleTextLength:e.innerText.trim().length,
            documentOverflow:document.documentElement.scrollWidth-innerWidth,
            contentOverflow:e.scrollWidth-e.clientWidth};
        }));
        result.loaded=result.visibleTextLength>0&&(!id||(result.screenId===id&&result.currentTab===name));
        if(!result.loaded)flag("navigation","Expected selected rail entry and nonempty target");
        if(result.documentOverflow>1||result.contentOverflow>1)flag("overflow","Horizontal overflow in px, document "+result.documentOverflow+", content "+result.contentOverflow);
      }catch(e){flag("navigation",e.message)}
      try{await p.screenshot({path:path.join(dir,shot),timeout:12000})}catch(e){flag("screenshot",e.message)}
      if(!id){
        try {
          await p.keyboard.press("Escape");
          await p.locator(selector).waitFor({state:"hidden"});
          await p.locator("#main-content[data-screen=History]").waitFor({state:"visible"});
          result.escapeReturned=true;
        }catch(e){flag("return",e.message)}
      }
      save();
    }
    for(const [id,name] of views)await check(name,'#main-content[data-screen="'+id+'"]',id);
    for(const [name,selector] of menus)await check(name,selector);
  }catch(e){finding(size,current,"runner",e.message)}
  finally{await ctx.close()}
}
(async()=>{
  console.log("Evidence",dir);
  const game=require(path.join(root,"tools/runtime-profile/launch.cjs")).start(root,{desktop:true,testPort:30664});
  report.receipt=game.receipt;
  await game.listen();
  try {
    const browser=await chromium.launch();
    try {
      report.chromium=browser.version();
      await Promise.all(sizes.map(([w,h])=>sweep(browser,game,w,h)));
    }finally{await browser.close()}
  }finally{game.server.close()}
  report.complete=report.checks.length===report.planned;
  report.passed=report.complete&&!report.findings.length;
})().catch(e=>finding(null,"setup","error",e.message)).finally(()=>{
  save();
  console.log(JSON.stringify({directory:dir,receipt:report.receipt,checks:report.checks.length,
    loaded:report.checks.filter(r=>r.loaded).length,findings:report.findings.length,passed:report.passed}));
  if(!report.passed)process.exitCode=1;
});
