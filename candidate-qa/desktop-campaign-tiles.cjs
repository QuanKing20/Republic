"use strict";
// The campaign brief is inside a collapsed file in the packaged desktop.
// Exercise a real warning with the file open so hidden nodes cannot pass.
const assert=require("node:assert/strict");
const root=require("path").resolve(process.argv[2]||"desktop-preview"),app=require(root+"/tools/runtime-profile/launch.cjs").start(root,{desktop:true,testPort:49384});
(async()=>{
 await app.listen();
 let b;
 try{
 b=await require("playwright").chromium.launch({executablePath:process.env.REPUBLIC_BROWSER||undefined});
 const p=await b.newPage({viewport:{width:1440,height:900}});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(app.url);await p.waitForFunction(()=>typeof newGame==='function'&&SB.ready);
 await p.evaluate(()=>{
  ST.pf=1;const pid=PFL[0]?.i;
  newGame({st:"OH",pt:"D",sd:21,ix:-40,app:{...lkRand(21,0),pid},se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
  G.intro=0;G.plat=["edu","hlt"];G.foc=null;
  const sv0=sv,r=render;try{sv=()=>true;render=()=>{};for(let i=0;i<5;i++)tick(1);}finally{sv=sv0;render=r;}
  G.en=null;G.intro=0;tab="Elections";PRO=null;HLP=0;MNU=0;render();
 });
 await p.locator(".rk-file > summary").click();
 for(const [width,height] of [[1440,900],[1280,720],[1024,576],[1920,1080],[2560,1600]]){
  await p.setViewportSize({width,height});
  await p.evaluate(async()=>{
   await document.fonts.ready;
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
  const tiles=await p.locator(".rk-file[open] .career-task").evaluateAll(cards=>cards.map(t=>{
   const s=t.querySelector("small"),button=t.querySelector("button");
   const text=s.getBoundingClientRect(),b=button.getBoundingClientRect(),card=t.getBoundingClientRect();
   return {
    outreach:button.getAttribute("onclick")==="outreach()",
    full:Math.abs(t.parentElement.clientWidth-t.offsetWidth)<=4,
    width:text.width,lines:Math.round(s.offsetHeight/parseFloat(getComputedStyle(s).lineHeight)),
    fits:s.scrollWidth<=s.clientWidth+1&&s.scrollHeight<=s.clientHeight+1&&
     b.left>=card.left-1&&b.right<=card.right+1&&b.top>=text.bottom-1&&b.bottom<=card.bottom+1
   };
  }));
  assert.equal(tiles.length,4);
  assert.ok(tiles.some(t=>t.outreach&&t.full),"expected a full outreach row "+JSON.stringify(tiles));
  for(const t of tiles)assert.ok(t.width>=200&&t.lines>=1&&t.lines<=3&&t.fits,JSON.stringify({width,t}));
  assert.deepEqual(errors,[]);
  console.log("PASS campaign tasks",width,height,"lines",tiles.map(t=>t.lines));
 }
 }finally{await b?.close();app.server.close();app.server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
