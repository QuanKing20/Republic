"use strict";
// Actual packaged scripts; mocked menu visibility and non-authorizing IDB read.
const assert=require("node:assert/strict");
const {runtime}=require("./long-career-continuity.cjs");
const g=runtime(process.argv[2]||"desktop-preview","&storage=idb");
(async()=>{
 g(`G=null;MN.on=1;MN.v="load";SB.enabled=SB.ready=true;SB.busy="";SB.pending=0;
 globalThis.paint=0;render=()=>paint++;globalThis.ver=2;globalThis.dialog=false;globalThis.input=false;
 const meta={nm:"Same career",when:"Q1 2027",home:"TX",off:"Former official",order:1};
 saveBrowserRemember("A",{revision:1,meta,text:"old"});
 document.querySelector=()=>dialog?{}:null;
 document.activeElement={matches:()=>input};
 SB.store={peekBatch:async()=>({results:{A:{revision:ver,meta,text:"new"}},errors:{}})};`);
 g("dialog=true");assert.equal(await g("saveBrowserSyncArchive()"),false);assert.equal(g("SBDisplayed.A"),1);assert.equal(g("paint"),0);
 console.log("PASS dialog blocks revision advance without a repaint");
 g("dialog=false;input=true");assert.equal(await g("saveBrowserSyncArchive()"),false);assert.equal(g("SBDisplayed.A"),1);assert.equal(g("paint"),0);
 console.log("PASS active text entry blocks revision advance without a repaint");
 g("input=false");assert.equal(await g("saveBrowserSyncArchive()"),true);assert.equal(g("SBDisplayed.A"),2);assert.equal(g("paint"),1);
 console.log("PASS identical metadata but different revision triggers a repaint");
 assert.equal(await g("saveBrowserSyncArchive()"),false);assert.equal(g("paint"),1);
 console.log("PASS repeated refresh of identical revision skips repaint");
 g("ver=3;MN.v='new'");assert.equal(await g("saveBrowserSyncArchive()"),false);assert.equal(g("SBDisplayed.A"),2);
 console.log("PASS wizard never refreshes displayed revision");
 g("MN.v='load';G={};");assert.equal(await g("saveBrowserSyncArchive()"),false);assert.equal(g("SBDisplayed.A"),2);
 console.log("PASS live career never refreshes displayed revision");
 console.log("6/6 passed");
})().catch(e=>{console.error(e);process.exitCode=1});
