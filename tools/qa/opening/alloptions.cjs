"use strict";
const assert=require("node:assert/strict");
(async()=>{const b=await require("playwright").chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});try{
for(const mode of 'ABC'){
const p=await b.newPage({viewport:{width:1440,height:900},offline:true}),errors=[];
p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(5000);
await p.goto("file://"+process.cwd()+'/dist/FirstImpressions'+"/index.html?opening="+mode);
await p.click('[onclick="mnNew()"]');
const result=await p.evaluate(()=>{
 const check=(ok,k)=>{if(!ok)throw Error(k)};
 let count=0;
 const group=(g,key=g)=>{
 const values=[...document.querySelectorAll('[data-g="'+g+'"]')].map(b=>b.dataset.v);
 check(values.length>0,g);
 for(const v of values){
  document.querySelector('[data-g="'+g+'"][data-v="'+v+'"]').click();
  check(String(key==="pid"?NG.app.pid:NG[key])===v,g+" "+v);count++;
 }
 };
 for(let i=0;i<9;i++){ngGalleryPage(i-(NG.pgp||0));group("pid")}
 NG.nm="Avery West";wzSet(2);
 for(const pa of ["D","R","I"]){
  ngParty(pa);group("idn");
 }
 group("sty");
 for(const d of document.querySelectorAll("details"))d.open=true;
 for(let i=0;i<14;i++)for(const btn of document.querySelectorAll('[data-g="pol'+i+'"]')){
  btn.click();check(NG.pos[i]===Number(btn.dataset.v),"position");count++;
 }
 wzSet(3);group("bg");
 for(const b of document.querySelectorAll('[data-g=pri].on'))b.click();
 for(const b of document.querySelectorAll('[data-g=pri]')){b.click();check(NG.pri.includes(b.dataset.v),"promise");b.click();count++}
 wzSet(4);group("se");group("start");
 const states=[...document.querySelector('#ng-st').options].map(o=>o.value);
 for(const id of states){
  const s=document.querySelector('#ng-st');s.value=id;s.dispatchEvent(new Event('change'));check(NG.st===id,"state");count++
 }
 ST.pf=0;startFresh();NG.nm="Avery West";wzSet(1);
 let editor=0;
 for(const t of ["Face","Hair","Attire","Backdrop"]){
  document.querySelector('[data-k="tab'+t+'"]').click();
  for(const b of document.querySelectorAll('#stp [data-g]')){b.click();check(String(NG.app[b.dataset.g])===b.dataset.v,b.dataset.g);editor++}
 }
 return {count,editor,states:states.length,portraitCount:PFL.length};
});
assert.equal(result.portraitCount,100);assert.equal(result.states,50);assert.equal(result.editor,97);console.log(mode,result,errors);assert.deepEqual(errors,[]);await p.close()
}}finally{await b.close()}})()
