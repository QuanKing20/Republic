"use strict";
const test=require("node:test"), assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const raw=fs.readFileSync(path.join(__dirname,"../desktop-preview/src/ui.js"),"utf8"),render=raw.slice(raw.indexOf("function render(){"),raw.indexOf("// TECH-FIVE:"));
function run({kind="header",after=kind,changed=false,cancel=null,modal=false,conversation=false,shell=true,disconnect=false}={}){
 const main={isConnected:true,scrollTop:250},body={},frames=[],listeners=new Map(),make=k=>({isConnected:true,closest:s=>k==="header"&&s==="header.top"?{}:null,matches:s=>k==="nav"&&s==="nav .nv"});
 const first=kind==="body"?body:make(kind),second=after===kind?first:after==="body"?body:make(after),doc={body,activeElement:first,querySelector:()=>modal?{}:null,addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)}};
 const s={shell,win:250,prev:changed?"Office":"People",tab:"People",dw:false,k:kind==="nav"?'button.nv[aria-label="People"]':kind==="header"?null:kind==="body"?null:"#viewControl"};
 const c={document:doc,window:{},snap:()=>s,render0(){main.scrollTop=0;doc.activeElement=second;if(disconnect)first.isConnected=false},restore(){},hdrPad(){},tab:"People",G:{cv:conversation},TF_UI_ON:true,TF_UI_PREV:{},appMain:()=>main,MODAL:"dummy",requestAnimationFrame:f=>frames.push(f)};
 vm.runInNewContext(render+"\nrender()",c);if(cancel)listeners.get(cancel)?.();while(frames.length)frames.shift()();return {scroll:main.scrollTop,focus:doc.activeElement,expected:second,listeners:listeners.size};
}
test("deferred restore accepts only the same retained sticky header control",()=>{const x=run();assert.equal(x.scroll,250);assert.strictEqual(x.focus,x.expected);assert.equal(x.listeners,0);assert.equal(run({after:"view"}).scroll,0);assert.equal(run({disconnect:true}).scroll,0);assert.equal(run({kind:"view"}).scroll,0);});
test("existing body and navigation behavior, explicit conversation/tab/modal exclusions and user cancellation remain",()=>{for(const kind of ["body","nav"])assert.equal(run({kind}).scroll,250);for(const flag of [{changed:true},{modal:true},{conversation:true},{shell:false}])assert.equal(run(flag).scroll,0);for(const cancel of ["wheel","pointerdown","keydown","touchstart"]){const x=run({cancel});assert.equal(x.scroll,0);assert.equal(x.listeners,0);}});
