"use strict";
// A short packaged UI sweep, separate from the full release endurance campaign.
const {chromium}=require("playwright"),path=require("node:path"),assert=require("node:assert/strict");
const game=require("../../desktop-preview/tools/runtime-profile/launch.cjs").start(path.resolve(__dirname,"../../desktop-preview"),{desktop:true,testPort:30790});
(async()=>{
 await game.listen();
 try {
 const b=await chromium.launch();
 try {
 let count=0;const errors=[];
 await Promise.all([0,1,2,3].map(async worker=>{
   for(let base=worker*25;base<1000;base+=100){
     const p=await b.newPage();
     p.on("pageerror",e=>errors.push(e.message));
     p.on("request",r=>{if(r.url().endsWith(".ogg"))errors.push("unexpected audio")});
     await p.goto(game.origin);
     // The game can define newGame while IndexedDB is still reading the archive.
     await p.waitForFunction(()=>typeof newGame==="function" && typeof SB!=="undefined" && SB.ready && !SB.busy && MN.on);
     for(let sd=base+1;sd<=base+25;sd++){
       const result=await p.evaluate(sd=>{
         MN.on=0;startFresh();newGame({st:["OH","TX","CA","NY","MI"][sd%5],pt:sd%2?"D":"R",sd,ix:sd%2?-40:40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
         G.intro=0;
         for(let q=0;q<4;q++){if(G.en)enClose();G.inbox=[];tick(1)}
         G.mm=[];tab="Legislature";render();
         return [sd,document.querySelector("#main-content")?.dataset.screen,ST.amb,chamberAmbience===null];
       },sd);
       assert.deepEqual(result,[sd,"Legislature",0,true]);console.log(JSON.stringify(result));count++;
     }
     await p.close();
   }
 }));
 assert.deepEqual(errors,[]);assert.equal(count,1000);console.log(JSON.stringify({count,errors,receipt:game.receipt}));
 }finally{await b.close()}
 }finally{game.server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
