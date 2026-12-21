// Regression: pending private crew decisions cannot survive accession to office.
// Run: node candidate-qa/hourly-crew-office-lifecycle.cjs desktop-preview
"use strict";
function run(read) {
  const sources=["util.js","story.js","crew.js"].map(read).join("\n");
  // Controlled career snapshots; actual crew, story receipt/action and RNG code.
  // Adapters for rendering, dates/names, and relationship output.
  const adapters="function dt(){return 'Q2 2028'} function sn(s){return s} function render(){} function alog(){} function digest(){} function remember(m,k,w){m.rel=(m.rel||0)+w} function oo(){return G.me.oo} function ooOrg(v){oo().org+=v} function ooC(k,v){G.me[k]=(G.me[k]||0)+v}";
  return new Function(sources+"\n"+adapters+"\n"+(function suite(){
    const results=[];
    function check(name,fn){try{if(!fn())throw Error("assertion failed");results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}}
    function init(home,p,seed,kind){
      R=seed;
      G={home,off:-1,n:{q:9},cap:4,me:{p,nm:"Player",oo:{org:12},crew:{ld:[{m:{id:501,nm:"Organizer",rel:0},pr:"door",loy:.6,sk:.8,fat:3,rest:0,amb:.8}],cm:0,hist:[],ev:{},riv:{m:{id:502,nm:"Rival"},str:8}}},sx:{sid:1,st:[],hist:[],r:seed+100,halt:null},inbox:[]};
      const s=sxMake("crw",home,{}, {kd:kind,i:501,tt:"Crew decision"},"Crew request");
      Object.assign(s,{pend:1,due:11,askId:44,t:"Crew decision"});
      G.inbox.push({id:44,k:"sx",sid:s.id,stage:0,q:9,dl:2,due:11,st:"open"});
      return s;
    }
    const snapshot=()=>JSON.stringify({crew:G.me.crew,oo:G.me.oo,cap:G.cap,r:G.sx.r,R});
    for(const [home,p,seed] of [["OH","D",42],["TX","R",43]]){
      for(const off of [0,1,2,3,4,5]){
        check(home+" office "+off+" blocks pending manager decision",()=>{
          const s=init(home,p,seed,"ask");G.off=off;
          const before=snapshot(),res=sxDo(s.id,"mgr",0,11,44);
          return res===""&&before===snapshot()&&s.act.length===0;
        });
        check(home+" office "+off+" expiration leaves private crew intact",()=>{
          const s=init(home,p,seed,"burn");G.off=off;G.n.q=11;
          const before=snapshot();sxRng(()=>sxExpire(G.inbox[0]));
          return before===snapshot()&&s.pend===0;
        });
      }
      check(home+" citizen manager remains available",()=>{
        const s=init(home,p,seed,"ask");
        const res=sxDo(s.id,"mgr",0,11,44);
        return !!res&&G.me.crew.cm===501&&G.cap===3&&G.me.crew.ld[0].loy===.75&&s.open===0;
      });
      check(home+" citizen expiration still affects loyalty",()=>{
        init(home,p,seed,"ask");G.n.q=11;sxRng(()=>sxExpire(G.inbox[0]));
        return G.me.crew.ld[0].loy===.48&&G.me.crew.ld[0].asked===1;
      });
      check(home+" officer closes obsolete story at regular step",()=>{
        const s=init(home,p,seed,"ask");G.off=1;STY.crw.step(s);
        return s.open===0&&G.inbox[0].st==="done"&&G.sx.hist[0].you===0;
      });
      check(home+" JSON reload preserves protected state and story RNG",()=>{
        init(home,p,seed,"burn");G.off=2;G.n.q=11;
        const saved=JSON.stringify(G),r=R,before=snapshot();
        sxRng(()=>sxExpire(G.inbox[0]));const first=JSON.stringify(G),after=snapshot();
        G=JSON.parse(saved);R=r;sxRng(()=>sxExpire(G.inbox[0]));
        return first===JSON.stringify(G)&&before===after&&before===snapshot();
      });
      check(home+" direct action also refuses obsolete decision",()=>{
        const s=init(home,p,seed,"ask");G.off=1;const before=snapshot();
        return STY.crw.act(s,"mgr")===false&&before===snapshot();
      });
    }
    return results;
  }).toString()+"\nreturn suite();")();
}
if(typeof module!=="undefined"){
  module.exports=run;
  if(require.main===module){
    const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";
    const results=run(p=>fs.readFileSync(path.join(root,"src",p),"utf8"));
    for(const r of results)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?" "+r.error:""));
    console.log(results.filter(r=>r.pass).length+"/"+results.length+" passed");
    if(results.some(r=>!r.pass))process.exitCode=1;
  }
}
