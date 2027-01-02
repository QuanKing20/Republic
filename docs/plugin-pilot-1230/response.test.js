"use strict";
// Schedule the production score against an offline Web Audio clock for repeatable listening tests.
const {test}=require("node:test"),assert=require("node:assert/strict");
const path=require("node:path"),fs=require("node:fs");
const {chromium}=require("playwright");
test("Four-bar responses follow the cue, resolve, and yield to manual selection", {timeout:90000},async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const results={};
  for(const kind of ["baseline","bargain","funded","stalled","upheld","partial","struck","canvassStart","halfway","sustained","override","signature","lost","crisis","cancel","trail","primary","general","manual","withdrawn"]){
    const p=await browser.newPage();
    await p.evaluate(()=>{
      const ctx=new OfflineAudioContext(2,22050*18,22050);
      window.ctx=ctx;
      window.starts=[];
      window.clock=0;
      window.AudioContext=function(){
        return new Proxy(ctx,{get(obj,k){
          if(k==="currentTime")return clock;
          if(k==="resume"||k==="suspend")return ()=>Promise.resolve();
          if(k==="createOscillator")return ()=>{
            const o=obj.createOscillator(),start=o.start.bind(o);
            o.start=when=>{starts.push(when);start(when)};
            return o;
          };
          const v=obj[k];return typeof v==="function"?v.bind(obj):v;
        }});
      };
      window.setInterval=fn=>{window.pulse=fn;return 1};
      window.ST={music:1,musicVolume:65,soundtrack:"auto"};
      window.MN={on:0};window.tab="Office";
      window.G={home:"NJ",me:{nm:"Jordan",vr:[]},al:{ev:[],eid:1}};
    });
    await p.addScriptTag({path:path.resolve(__dirname,"../../desktop-preview/src/score.js")});
    const campaign=["trail","primary","general","manual","withdrawn"].includes(kind);
    if(["bargain","funded","stalled"].includes(kind))await p.evaluate(()=>{
      G.off=1;G.ex={bud:{l:"S",fy:2028,st:"open"}};syncScore();
    });
    if(campaign)await p.evaluate(kind=>{
      tab="Elections";
      G.camp={yr:kind==="trail"?2032:2028,ph:kind==="primary"?"prim":"gen",out:kind==="withdrawn"};
      window.Y0=()=>2028;
      window.inRace=c=>!c.out;
      if(kind==="manual")ST.soundtrack="canvass";
    },kind);
    await p.keyboard.press("Shift");
    results[kind]=await p.evaluate(async ({kind,save,campaign})=>{
      for(let n=1;n<180;n++){
        clock=n/10;
        if(n===7&&kind==="lost"){G.en={mine:true,myShare:41,w:"Rival",seen:false};syncScore()}
        if(n===8&&!campaign){
          if(kind==="lost")G.en.seen=true;
          else if(kind==="sustained"||kind==="override"){
            G.off=1;
            G.me.xr=[{k:kind==="sustained"?"v":"w",q:1}];
          }
          else if(["canvassStart","halfway"].includes(kind)){window.grSigNeed=()=>100;G.me.gr={sig:kind==="halfway"?50:8}}
          else if(["bargain","funded","stalled"].includes(kind)){
            G.ex.bud.st=kind==="bargain"?"talks":"done";
            G.ex.bud.out=kind==="funded"?"passed":kind==="stalled"?"stalled":undefined;
          }
          else if(["upheld","partial","struck"].includes(kind)){
            G.ct={cs:[{id:3,st:"closed",sp:0,src:"law",res:kind}]};
            G.al.ev.push({i:G.al.eid++,k:"court"});
          }
          else if(kind!=="baseline")G.al.ev.push({i:G.al.eid++,k:kind==="signature"?"law":"crisis",ids:[0],w:4});
          syncScore();
        }
        if(n===40&&kind==="cancel"){ST.soundtrack="record";syncScore()}
        pulse();
      }
      const buf=await ctx.startRendering();
      let peak=0,energy=0;
      for(const v of buf.getChannelData(0)){peak=Math.max(peak,Math.abs(v));energy+=v*v}
      const pcm=[];
      if(save)for(let i=0;i<buf.length;i++){
        const ramp=Math.min(1,(buf.length-i)/11025);
        pcm.push(Math.round((buf.getChannelData(0)[i]+buf.getChannelData(1)[i])*16000*ramp));
      }
      return {peak,rms:Math.sqrt(energy/buf.length),late:starts.filter(x=>x>=5&&x<14).length,tail:starts.filter(x=>x>=17).length,pcm};
    },{kind,campaign,save:!!process.env.UNION_AUDIO&&["bargain","funded","stalled","upheld","partial","struck","canvassStart","halfway","sustained","override","lost","signature","crisis","primary","general"].includes(kind)});
    await p.close();
    const r=results[kind];
    if(r.pcm.length){
      const data=Buffer.alloc(44+r.pcm.length*2);
      data.write("RIFF");data.writeUInt32LE(data.length-8,4);data.write("WAVEfmt ",8);
      for(const [i,n] of [[16,16],[20,65537],[24,22050],[28,44100],[32,1048578],[40,data.length-44]])data.writeUInt32LE(n,i);
      data.write("data",36);r.pcm.forEach((v,i)=>data.writeInt16LE(v,44+i*2));
      fs.writeFileSync(path.join(process.env.UNION_AUDIO,kind+".wav"),data);
    }
    delete r.pcm;
    t.diagnostic(kind+" "+JSON.stringify(r));
    assert.ok(r.rms>.001&&r.peak<1);
    if(!campaign)assert.equal(r.tail,results.baseline.tail);
  }
  for(const k of ["sustained","override"])assert.ok(results[k].late>results.baseline.late);
  assert.equal(new Set(["baseline","upheld","partial","struck"].map(k=>results[k].rms)).size,4);
  assert.equal(new Set(["baseline","bargain","funded","stalled"].map(k=>results[k].rms)).size,4);
  assert.notEqual(results.halfway.rms,results.canvassStart.rms);
  for(const k of ["halfway","canvassStart"])assert.notEqual(results[k].rms,results.baseline.rms);
  assert.notEqual(results.override.rms,results.sustained.rms);
  assert.ok(results.general.late>results.primary.late);
  assert.ok(results.primary.late>results.trail.late);
  for(const k of ["withdrawn","manual"])assert.equal(results[k].late,results.trail.late);
  assert.ok(results.crisis.late>results.signature.late);
  assert.ok(results.signature.late>results.lost.late);
  assert.ok(results.lost.late>results.baseline.late);
  assert.equal(results.cancel.late,results.baseline.late);
});
