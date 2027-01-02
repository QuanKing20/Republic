"use strict";
// Analyze a completed real-time playtest. Repeated note patterns can be
// intentional. Exact runs here are a listening aid, not a fatigue rating.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const dir=path.resolve(process.argv[2]),read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"));
const report=read("session.json"), {levels,notes,buffers,transitions}=read("signal.json");
const bank=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../ensemble-sources.json"),"utf8")).notes;
const round=n=>Math.round(n*100)/100;
const events=notes.sort((a,b)=>a[0]-b[0]).map(([t,desk,slot,rate])=>{
 const source=bank[slot];
 return {t,desk,part:source.part,midi:Math.round(source.midi+12*Math.log2(rate))};
});
const silent=[];let begin=null;
for(const [t,rms] of levels){
 if(rms<.0001){begin??=t}
 else if(begin!==null){if(t-begin>2)silent.push([round(begin),round(t)]);begin=null}
}
if(begin!==null && levels.at(-1)[0]-begin>2)silent.push([round(begin),round(levels.at(-1)[0])]);
const visits=[];
for(const [i,a] of report.actions.entries()){
 const end=report.actions[i+1]?.clock??report.last.clock;
 const section=events.filter(e=>e.t>=a.clock && e.t<end);
 const meters=levels.filter(([t])=>t>=a.clock&&t<end);
 const energy=meters.reduce((s,[,rms])=>s+rms*rms,0)/meters.length;
 if(end-a.clock<1)continue;
 visits.push({at:round(a.clock),duration:round(end-a.clock),action:a.label,desk:a.screen,notes:section.length,
  levelDb:energy?round(10*Math.log10(energy)):null,
  instruments:[...new Set(section.map(n=>n.part))],opening:section.slice(0,8).map(n=>n.part+n.midi).join(" ")});
}
// Require same part, pitch and time between onsets (within 20 ms per
// interval). Do not join a run across a screen change or a long silence.
const starts=new Map(),runs=[];
const token=e=>e.part+"."+e.midi;
const matches=(i,j)=>events[j]&&token(events[i])===token(events[j]);
for(let j=0;j+8<events.length;j++){
 const key=events.slice(j,j+8).map(token).join("/");
 const prior=starts.get(key)||[];
 for(const i of prior){
  if(j-i<8)continue;
  if(i&&matches(i-1,j-1)&&events[i-1].desk===events[i].desk&&events[j-1].desk===events[j].desk&&
    Math.abs(events[i].t-events[i-1].t-events[j].t+events[j-1].t)<.02)continue;
  let k=0;
  while(i+k<j && matches(i+k,j+k) && events[i+k].desk===events[i].desk && events[j+k].desk===events[j].desk){
   if(k){
     const dt=events[i+k].t-events[i+k-1].t;
     if(dt>4 || Math.abs(dt-events[j+k].t+events[j+k-1].t)>.02)break;
   }
   k++;
  }
  if(k>=8){
    const seconds=events[j+k-1].t-events[j].t;
    if(seconds>=5)runs.push({first:round(events[i].t),again:round(events[j].t),seconds:round(seconds),from:events[i].desk,to:events[j].desk,notes:k});
  }
 }
 prior.push(j);starts.set(key,prior);
}
runs.sort((a,b)=>b.seconds-a.seconds);
const desks=["Office","Stories","People","Elections","Legislature","Draft","Laws","Executive","State","Energy","Economy","News","Courts","Justice","History"];
const deskStats=desks.map(name=>{
  const entries=visits.filter(v=>v.desk===name && (v.action===name||v.action==="New career"));
  return {name,entries:entries.length,openings:new Set(entries.map(v=>v.opening)).size,
    notes:entries.reduce((n,v)=>n+v.notes,0)};
});
const holds=buffers.filter(([,phase,,loop])=>phase!=="Menu"&&loop).map(([start,phase,duration])=>{
  const next=report.actions.find(a=>a.clock>start+.5 && a.screen!==phase)?.clock??report.last.clock;
  const expected=start+duration*2;
  if(next<expected+2)return null;
  const handoff=events.find(e=>e.t>=expected-.2&&e.t<next&&e.desk===phase);
  return {phase,expected:round(expected),firstLiveNote:handoff?round(handoff.t):null,until:round(next)};
}).filter(Boolean);
// Compare independent clocks. Separate explicit suspension on the result
// screen and device startup from playback. A late meter tick by itself
// isn't a gap if Web Audio advanced by the same amount.
function timing(){
 if(!transitions || levels[0]?.length<5)return null;
 const gaps=[],suspensions=[];
 let prev=null,pauseAt=null,worst=0,largestTick=0;
 for(const [clock,,,state,wall] of levels){
   if(clock===0)continue;
   if(state!=="running"){
     pauseAt??=wall;
     prev=null;
     continue;
   }
   if(pauseAt!=null){
     suspensions.push({at:round(clock),seconds:round(wall-pauseAt)});
     pauseAt=null;
   }
   if(prev){
     const elapsed=wall-prev.wall,drift=elapsed-(clock-prev.clock);
     largestTick=Math.max(largestTick,elapsed);
     worst=Math.max(worst,drift);
     if(drift>.25)gaps.push({audioAt:round(prev.clock),lag:round(drift)});
     if(clock===prev.clock)continue;
   }
   prev={clock,wall};
 }
 return {transitions,largestTick:round(largestTick),maxClockLag:round(worst),gaps,suspensions};
}
const result={timing:timing(),deskStats,holds,receipt:report.receipt,started:report.start,ended:report.end,wallSeconds:round(report.last.wall),
 audioSeconds:round(report.last.clock),levels:levels.length,
 peak:Math.max(...levels.map(l=>l[2])),sustainedQuiet:silent,
 portraitsLoaded:report.portraits,requests:report.requests,errors:report.errors,warnings:report.warnings,
 notes:events.length,physicalParts:[...new Set(events.map(n=>n.part))],buffers,visits,
 repeatedRuns:runs.length,longest:runs.slice(0,15)};
fs.writeFileSync(path.join(dir,"analysis.json"),JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,visits:visits.length,longest:runs.slice(0,4)},null,2));
assert(result.wallSeconds>=1800 && result.audioSeconds>=1800);
assert(result.peak<1 && result.peak>.001);
assert(result.portraitsLoaded>0);
assert.deepEqual(report.errors,[]);
assert.deepEqual(report.warnings,[]);

assert(deskStats.every(d=>d.entries>=2 && d.notes>0),"each desk revisited with samples");
assert(holds.length && holds.every(h=>h.firstLiveNote!=null && h.firstLiveNote-h.expected<1),"live music on extended reports");
assert.equal(buffers.filter(([,phase,,loop])=>phase==="final"&&!loop).length,1);
assert.equal(buffers.filter(([,phase])=>phase==="final").length,1);
assert.equal(buffers.filter(([,phase])=>phase==="Menu").length,1);
assert.equal(report.last.recording,"on");

if(process.argv.includes("--check-transport")){
  assert(result.timing,"requires dual-clock evidence");
  assert.deepEqual(result.timing.gaps,[],"audio clock lagged by over 250 ms during playback");
  // Older receipts deliberately suspended on the result screen.
  const warm=report.warmTransitions;
  const suspends=result.timing.transitions.filter(([kind,,clock])=>kind==="suspend" && clock>0);
  assert.equal(suspends.length,warm?0:1,"unexpected pause or recovery during playback");
  if(!warm){
    const final=buffers.find(([,phase])=>phase==="final");
    assert(Math.abs(suspends[0][2]-final[0]-final[2])<.15,"pause did not follow the finale");
  }
  assert.equal(result.repeatedRuns,0,"review repeated sampled passages");
  assert(deskStats.every(d=>d.entries===d.openings),"same sampled opening on a return visit");
}
