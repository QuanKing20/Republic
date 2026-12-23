"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const src=file=>fs.readFileSync(path.join(process.argv[2]||"desktop-preview","src",file+".js"),"utf8");
const menu=src("menu"),part=(a,b)=>menu.slice(menu.indexOf(a),menu.indexOf(b,menu.indexOf(a)));
const make=new Function("assert",src("save-browser")+"\n"+
 part("function slotMeta(","function metaOf(")+part("function desktopSaveOrder(","function metaPort(")+part("function bestSlot(","const mbtn=")+`
let G=null,MN={on:1},tab,PRO,MNU,msg,SVFAIL,SVWARN,frames=[],loads=0;
const saveText=()=>"career",metaOf=()=>({nm:"Pat"}),esc=String,render=()=>frames.push(SB.busy),loadText=text=>{loads++;G={text};return true};
let record={text:"first",revision:1,meta:{nm:"Pat",ts:2}},fail=false,changed=false;
Object.assign(SB,{ready:true,enabled:true,store:{
 peek:async k=>{if(fail&&k==="2")throw Error("read");return k==="A"?record:null},
 read:async()=>changed?{...record,revision:2}:record,forget(){},acknowledge(){}
}});
saveBrowserRemember("A",record);
return async name=>{
 if(name==="retry"){
  fail=true;assert.equal(await saveBrowserContinue(),false);assert.equal(loads,0);assert(SB.continueNotice);
  fail=false;await saveBrowserRefreshArchive();assert(!SB.continueNotice);assert(!SB.errors["2"]);
 }else if(name==="continue"){
  assert(await saveBrowserContinue());assert.equal(loads,1);assert.equal(frames.filter(x=>!x).length,1);
 }else if(name==="race"){
  changed=true;assert.equal(await saveBrowserContinue(),false);assert.equal(loads,0);assert(SB.continueNotice);
 }else if(name==="relabel"){
  record={...record,meta:{nm:"Other",ts:3}};assert.equal(await saveBrowserContinue(),false);assert.equal(loads,0);
  assert(await saveBrowserContinue());assert.equal(loads,1);
 }else if(name==="full"){
  G={};SB.pending=3;assert.equal(await saveBrowserWrite("A",1),false);assert.equal(SB.pending,3);
  SB.pending=0;assert(SBUnsavedAutosaves.has(G));assert.match(saveBrowserStatusH(),/not saved/i);
 }else if(name==="drain"){
  G={};SB.store.write=async()=>true;
  const writes=["1","2","3"].map(k=>saveBrowserWrite(k,1));
  assert.equal(await saveBrowserWrite("A",1),false);assert((await Promise.all(writes)).every(Boolean));
  assert(SBUnsavedAutosaves.has(G));assert.match(saveBrowserStatusH(),/not saved/i);
  assert(await saveBrowserWrite("1",1));assert(!SBUnsavedAutosaves.has(G));assert.doesNotMatch(saveBrowserStatusH(),/not saved/i);
 }else if(name==="navigate"){
  MN.v="main";const pending=saveBrowserContinue();MN.v="settings";
  assert.equal(await pending,false);assert.equal(loads,0);assert.equal(frames.at(-1),"");
 }else if(name==="manual"){
  G={};SB.pending=3;assert.equal(await saveBrowserWrite("2",1),false);assert(!SBUnsavedAutosaves.has(G));
 }
 assert.equal(SB.busy,"");
}`);
(async()=>{for(const name of ["retry","continue","race","relabel","full","drain","navigate","manual"]){
 try{await make(assert)(name);console.log("PASS",name)}catch(e){console.error("FAIL",name,e.message);process.exitCode=1}
}})();
