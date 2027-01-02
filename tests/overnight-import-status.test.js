"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const profile=path.resolve(__dirname,"../tools/runtime-profile");
const {manifest}=require("../tools/runtime-profile/launch.cjs");
const read=k=>fs.readFileSync(path.join(profile,"overlay",k),"utf8");
async function archive(){
 const store={read:async k=>k==="A"?{text:"prior",meta:{nm:"Existing"}}:null,write:async()=>{}};
 let unload;
 const c=vm.createContext({URLSearchParams,location:{protocol:"http:",search:"?storage=idb&saveworker=0"},
  window:{addEventListener:(k,fn)=>{if(k==="beforeunload")unload=fn}},localStorage:{getItem:()=>null},
  FederalisSaveStore:{create:()=>store},unpackText:String,saveMetaFrom:(_,m)=>m,render(){},esc:String,
  G:null,MN:{on:1},tab:"",PRO:null,msg:"",SVWARN:0,SVFAIL:"",metaOf:()=>({nm:c.G.name}),
  loadText:t=>{if(!t)return false;c.G={name:t};return true},saveText:()=>JSON.stringify(c.G)});
 const run=s=>vm.runInContext(s,c);
 run(read("save-browser.js"));
 const menu=read("menu.js");
 run(menu.slice(menu.indexOf("function impDo()"),menu.indexOf("function wzH()")));
 await run("saveBrowserInit()");
 const guarded=()=>{let blocked=false;unload({preventDefault(){blocked=true}});return blocked};
 return {store,run,guarded,open:t=>{c.MN.txt=t;run("impDo()")},status:()=>run("saveBrowserStatusH()")};
}
test("unsaved import survives a failed write and clears only after a committed retry",async()=>{
 const x=await archive();
 x.open("");
 assert.equal(x.guarded(),false);
 x.open("New");
 assert.equal(x.guarded(),true);
 assert.match(x.status(),/Choose a save slot/);
 assert.equal(x.run("saveText()"),'{"name":"New"}');
 x.store.write=async()=>{throw Error("quota")};
 assert.equal(await x.run('saveBrowserWrite("1")'),false);
 assert.equal(x.guarded(),true);
 assert.match(x.status(),/Imported career is not saved/);
 x.store.write=async()=>{};
 assert.equal(await x.run('saveBrowserWrite("1")'),true);
 assert.equal(x.guarded(),false);
 assert.equal(x.status(),"");
 assert.equal(x.run("SB.metas.A.nm"),"Existing");
});
test("a previous career's late commit cannot dismiss the replacement import warning",async()=>{
 const x=await archive();
 x.open("First");
 let release;
 const held=new Promise(resolve=>{release=resolve});
 x.store.write=()=>held;
 const old=x.run('saveBrowserWrite("2")');
 x.open("Second");
 release();
 assert.equal(await old,true);
 assert.equal(x.guarded(),true);
 assert.match(x.status(),/Imported career is not saved/);
 assert.equal(await x.run('saveBrowserWrite("A",1)'),true);
 assert.equal(x.guarded(),false);
});
test("an altered import overlay manifest is rejected before launch",()=>{
 const copy=fs.mkdtempSync(path.join(os.tmpdir(),"import-profile-"));
 try{
  for(const f of ["manifest.json","manifest-import.json"])fs.copyFileSync(path.join(profile,f),path.join(copy,f));
  fs.appendFileSync(path.join(copy,"manifest-import.json")," ");
  assert.throws(()=>manifest(copy),/Import profile manifest pin mismatch/);
 }finally{fs.rmSync(copy,{recursive:true,force:true})}
});
