"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const root=path.join(__dirname,"../desktop-preview/src"), code=fs.readFileSync(path.join(root,"chamber-ch73.js"),"utf8");
function fixture(n=435){
 let list=[], writes=0,focus=null,screen="Legislature",queries=0, scheduled=null;
 const handlers={};
 function el(attrs={},me=false){
  const a=new Map(Object.entries(attrs));
  const node={getAttribute:k=>a.get(k)??null,setAttribute(k,v){writes++;a.set(k,String(v));},removeAttribute(k){writes++;a.delete(k);},classList:{contains:k=>k==="me"&&me},closest:()=>node,focus(){focus=node;handlers.focusin?.({target:node});}};
  return node;
 }
 const html=el(),make=(mode="party",ids=Array.from({length:n},(_,i)=>i))=>ids.map((id,i)=>el({"data-seat-person":String(id),"aria-label":`Candidate ${id%2} ${mode}`,tabindex:"0",role:"button"},id===7));
 list=make();
 const context={document:{documentElement:html,body:{},querySelectorAll(){queries++;return list;},getElementById:()=>({dataset:{screen}}),addEventListener:(k,f)=>handlers[k]=f},window:{},MutationObserver:class{observe(){}},requestAnimationFrame(f){scheduled=f;return 1;}};
 vm.runInNewContext(code,context);
 const seatIndex=()=>list.findIndex(s=>s.getAttribute("tabindex")==="0");
 const one=()=>assert.equal(list.filter(s=>s.getAttribute("tabindex")==="0").length,1);
 const key=(k,target=focus||list[seatIndex()])=>{let prevented=false;handlers.keydown({target,key:k,preventDefault(){prevented=true;}});return prevented;};
 return {html,one,key,seatIndex,focus:()=>focus,list:()=>list,writes:()=>writes,queries:()=>queries,decorate:()=>context.window.CH73.decorate(),replace(mode,ids){list=make(mode,ids);},leave(){screen="Office";list=[];},enter(){screen="Legislature";list=make();}};
}
test("435-seat arrows do constant DOM work, no repeated seat query or duplicate focus stop",()=>{
 const f=fixture();f.one();assert.equal(f.seatIndex(),7);f.list()[7].focus();
 const start=f.writes(),q=f.queries();
 for(let i=0;i<100;i++){assert.equal(f.key("ArrowRight"),true);f.one();}
 assert.equal(f.seatIndex(),107);assert.equal(f.focus(),f.list()[107]);
 assert.ok(f.writes()-start<=200,`too many attribute writes: ${f.writes()-start}`);assert.equal(f.queries(),q);
 const before=f.writes();f.decorate();assert.equal(f.writes(),before,"unchanged redraw must not rewrite attributes");
 for(const [k,i] of [["Home",0],["ArrowLeft",434],["ArrowDown",0],["End",434],["ArrowUp",433]]){assert.equal(f.key(k),true);assert.equal(f.seatIndex(),i);f.one();}
 const action=f.writes();assert.equal(f.key("Enter"),false);assert.equal(f.key(" "),false);assert.equal(f.writes(),action);
});
test("person identity, not changing label, preserves the roving seat through reordered redraws",()=>{
 const f=fixture(16);f.list()[10].focus();f.one();assert.equal(f.seatIndex(),10);
 f.replace("trust",[15,14,13,12,11,10,9,8,7,6,5,4,3,2,1,0]);
 f.decorate();assert.equal(f.seatIndex(),5);f.one();assert.equal(f.list()[5].getAttribute("data-seat-person"),"10");
 assert.equal(f.list()[5].getAttribute("aria-posinset"),"6");assert.equal(f.list()[5].getAttribute("aria-setsize"),"16");
 f.replace("vote",[1,2,7,3]);f.decorate();assert.equal(f.seatIndex(),2);f.one();
 f.leave();f.decorate();assert.equal(f.html.getAttribute("data-ch73kbd"),null);
 f.enter();f.decorate();assert.equal(f.seatIndex(),7);f.one();
});
test("fresh replacement before queued observer handles actual focus, original actions and non-scaling outlines remain",()=>{
 const f=fixture(15);f.replace("vote");f.list()[12].focus();assert.equal(f.seatIndex(),12);f.one();
 const art=fs.readFileSync(path.join(root,"art.js"),"utf8"),css=fs.readFileSync(path.join(root,"chamber-ch73.css"),"utf8");
 assert.match(art,/data-seat-person="'\+m\.id\+'"/);assert.match(art,/onclick="openPro\(/);
 assert.equal((css.match(/vector-effect: non-scaling-stroke/g)||[]).length,3);
 assert.doesNotMatch(code,/\b(?:rnd|Math\.random)\s*\(|\b(?:localStorage|sessionStorage)\b|\bG\./);
});
