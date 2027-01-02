"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {chromium}=require("playwright");
const desktop=process.env.FEDERALIS_ENGINE||path.resolve(__dirname,"../../desktop-preview");
const {start}=require(path.join(desktop,"tools/runtime-profile/launch.cjs"));
test("stalled audio resumes in place and a pending recovery cannot override mute", {timeout:120000},async t=>{
  const game=start(desktop,{testPort:31943,desktop:true});
  await game.listen();
  t.after(()=>game.server.close());
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const p=await browser.newPage();
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(()=>{
    const Native=window.AudioContext;
    const q=window.probe={contexts:0,titles:0,attempts:0,resumes:0};
    window.AudioContext=class extends Native{
      constructor(...args){super(...args);q.ctx=this;q.contexts++}
      get state(){return q.stuck?"running":super.state}
      get actual(){return super.state}
      async freeze(){
        q.stuck=true;
        await super.suspend();
        q.frozen=this.currentTime;
        q.begin=performance.now();
      }
      async suspend(){
        if(q.stuck){
          q.attempts++;
          if(q.delay)await new Promise(resolve=>q.release=resolve);
        }
        return super.suspend();
      }
      resume(){q.stuck=false;q.resumes++;return super.resume()}
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.duration>150 && this.buffer.duration<160)q.titles++;
      return start.apply(this,args);
    };
  });
  await p.goto(game.origin);
  await p.getByRole("button",{name:"Settings",exact:true}).press("Enter");
  const toggle=p.getByRole("switch",{name:"Instrumental music",exact:true});
  await toggle.press("Space");
  await p.waitForFunction(()=>probe.titles===1 && probe.ctx.currentTime>1);
  await p.evaluate(()=>{probe.resumes=0;return probe.ctx.freeze()});
  await p.waitForFunction(()=>probe.ctx.currentTime>probe.frozen+.1,null,{timeout:4000});
  const result=await p.evaluate(()=>[probe.contexts,probe.titles,probe.attempts,probe.resumes,Math.round(performance.now()-probe.begin)]);
  t.diagnostic(JSON.stringify({receipt:game.receipt,msThroughFirst100msOfProgress:result[4]}));
  assert.deepEqual(result.slice(0,4),[1,1,1,1]);
  await p.evaluate(()=>{probe.delay=true;return probe.ctx.freeze()});
  await p.waitForFunction(()=>!!probe.release,null,{timeout:4000});
  await p.evaluate(()=>{ST.streamMute=1;syncScore();probe.release()});
  await p.waitForTimeout(900);
  assert.deepEqual(await p.evaluate(()=>[probe.ctx.actual,probe.resumes]),["suspended",1]);
  await p.evaluate(()=>{ST.streamMute=0;syncScore()});
  await p.waitForFunction(()=>probe.ctx.actual==="running" && probe.ctx.currentTime>probe.frozen+.1);
  await toggle.press("Space");
  await p.waitForFunction(()=>probe.ctx.actual==="suspended");
  assert.deepEqual(errors,[]);
});
