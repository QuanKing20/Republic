"use strict";
// Inspect the actual score's decisions in isolation. This advances a test
// clock and omits audio rendering. Use portrait-music-session.cjs for sound.
const test=require("node:test"),assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=process.env.FEDERALIS_ENGINE||path.resolve(__dirname,"../../desktop-preview");
const source=fs.readFileSync(path.join(root,"src/score.js"),"utf8");
function transport(){
  const noop=()=>{};
  const window={document:{addEventListener:noop,querySelector:()=>null},addEventListener:noop};
  const gain={cancelScheduledValues:noop,setValueAtTime:noop,linearRampToValueAtTime:noop};
  const clock={currentTime:0,createGain:()=>({gain,connect:noop})};
  const ctx={window,clock,ST:{soundtrack:"auto"},G:{}};
  const marker="})(typeof window";
  assert.ok(source.includes(marker));
  vm.runInNewContext(source.replace(marker,`
    engine=clock;
    active=true;
    let calls=[];
    voice=(kind,note)=>calls.push([step,instrument(kind,note,false),note]);
    root.visit=name=>{
      scene=name;
      arrange();
      return [step,current.beats,variation];
    };
    root.run=bars=>{
      calls=[];
      for(let i=0;i<current.beats*bars;i++){
        engine.currentTime=at-.19;
        schedule();
      }
      return JSON.stringify(calls);
    };
  `+marker),ctx);
  return {...window,ctx};
}
test("brief visits, redraws and new careers preserve the intended phrase boundaries",()=>{
  const {visit,run,ctx}=transport();
  const [,beats]=visit("Office");
  run(.5);
  visit("News");
  assert.equal(visit("Office")[0],0);
  run(5);
  assert.equal(visit("Office")[0],5*beats);
  visit("News");
  assert.equal(visit("Office")[0],8*beats);
  run(39);
  visit("News");
  assert.deepEqual([...visit("Office")],[0,beats,1]);
  ctx.G={};
  assert.deepEqual([...visit("Office")],[0,beats,0]);
});
test("successive 48-bar arrangements differ across ten cycles per desk",()=>{
  for(const name of ["Office","Legislature","Draft","Laws","Elections","News","Executive",
      "Economy","People","State","Energy","Stories","History","Courts","Justice"]){
    const {visit,run}=transport();
    visit(name);
    const cycles=Array.from({length:10},()=>run(48));
    if(name==="Office")assert.equal(new Set(cycles.slice(0,4)).size,4);
    assert.ok(cycles.every((v,i)=>v!=="[]" && v!==cycles[i-1]),name);
  }
});
