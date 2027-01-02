"use strict";
const path=require("node:path"),test=require("node:test"),assert=require("node:assert/strict");
const {chromium}=require("playwright");

test("Automatic interprets political records once, after results, without changing a save",{timeout:90000},async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage();
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.evaluate(()=>{
    // Minimal records in the same format as alog, recVote and mkNight.
    window.ST={music:1,musicVolume:40,soundtrack:"auto"};
    window.MN={on:0};window.tab="Office";
    window.G={home:"OH",me:{nm:"Alex Field",vr:[]},al:{ev:[],eid:1}};
    window.notes=[];
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(time){
      notes.push(Math.round(69+12*Math.log2(this.frequency.value/440)));
      return start.call(this,time);
    };
  });
  await page.addScriptTag({path:path.resolve(process.env.FEDERALIS_ENGINE||path.resolve(__dirname,"../../desktop-preview"),"src/score.js")});
  await page.keyboard.press("Shift");
  const results=await page.evaluate(()=>{
    const capture=()=>{
      notes.length=0;
      const save=JSON.stringify(G);
      syncScore();
      if(JSON.stringify(G)!==save)throw Error("music changed the career");
      return notes.slice();
    };
    const reset=()=>{ST.music=0;syncScore();ST.music=1;syncScore()};
    const log=(k,data={})=>G.al.ev.push({i:G.al.eid++,k,...data});
    const result={};
    for(const key of ["law","signature","court","division","office","crisis"]){
      reset();
      if(key==="division")G.me.vr.push([2,6,1,"Budget",1]);
      else if(key==="signature")log("law",{ids:[0]});
      else if(key==="office"){G.off=2;log("exec",{ids:[0]})}
      else log(key,{w:2});
      result[key]=capture();
      if(capture().length)throw Error("repeated cue "+key);
    }
    const budget={l:"F",st:"open",fy:2028};
    G.ex={bud:budget};reset();
    for(const [st,out,key] of [["talks",null,"bargain"],["done","passed","funded"]]){
      Object.assign(budget,{st,out});result[key]=capture();
      if(capture().length)throw Error("repeated budget cue");
    }
    reset();if(capture().length)throw Error("historic budget played");
    G.off=1;G.ex.bud={l:"S",st:"talks"};reset();
    Object.assign(G.ex.bud,{st:"done",out:"stalled"});result.stalled=capture();
    G.ex.bud={l:"F",st:"open"};reset();G.ex.bud.st="talks";
    if(capture().length)throw Error("governor heard congressional talks");
    G.off=2;delete G.ex;reset();
    const c={id:1,src:"law",sp:0,st:"trial"};
    G.ct={cs:[c]};
    for(const outcome of ["upheld","partial","struck"]){
      reset(); c.id++; c.st="closed"; c.res=outcome; log("court");
      result[outcome]=capture();
      if(capture().length)throw Error("repeated decision");
      reset();if(capture().length)throw Error("played a historical verdict");
    }
    reset();G.ct.cs.push({...c,id:7,sp:8});log("court");result.unrelated=capture();
    reset();G.ct.cs.push({...c,id:8,res:"moot"});
    if(capture().length)throw Error("moot case played a verdict");
    for(const key of ["won","lost","returns"]){
      reset();
      const night=document.createElement("div");night.className="night";document.body.append(night);
      G.en={mine:key!=="returns",myShare:51,w:key==="won"?G.me.nm:"Rival",seen:0};
      log("exec",{ids:[0]});
      if(capture().length)throw Error("election spoiler");
      night.remove();G.en.seen=1;
      result[key]=capture();
      if(capture().length)throw Error("repeated election");
    }
    reset();
    log("exec",{ids:[0]});result.routineExec=capture();
    G.ex={em:{F:{q0:1}}};log("exec",{ids:[0]});result.emergency=capture();
    reset();log("crisis",{st:"OH",w:1});result.routine=capture();
    ST.soundtrack="record";log("court");result.manual=capture();
    ST.soundtrack="auto";result.returnToAuto=capture();
    ST.musicVolume=0;log("law");result.muted=capture();
    ST.musicVolume=40;result.unmute=capture();
    G=JSON.parse(JSON.stringify(G));result.reload=capture();
    log("law",{ids:[0]});log("court");result.batched=capture();
    // Follow mutable exec.js records, including an anniversary with a
    // renewal request still on the player's desk. It is not a lapse.
    G.ex={oid:1,ord:[],em:{}};G.off=2;G.inbox=[];
    reset();
    const play=(name,change)=>{
      change();result[name]=capture();
      if(capture().length)throw Error("repeated cue "+name);
    };
    const trial=q=>({q,tq:q+1,l:"F",st:"trial",d:0});
    play("declined",()=>G.ex.imp={q:4,end:4,st:"done"});
    play("articles",()=>G.ex.imp=trial(12));
    play("defense",()=>G.ex.imp.d=1);
    play("acquitted",()=>Object.assign(G.ex.imp,{st:"done",end:13}));
    play("decree",()=>G.ex.ord.push({id:G.ex.oid++,by:0,l:"F",kind:"order"}));
    play("npcOrder",()=>G.ex.ord.push({id:G.ex.oid++,by:3,l:"F",kind:"order"}));
    const em=G.ex.em.F={nat:"trade",q0:14,q1:18,rvn:0};
    reset();
    play("review",()=>em.rvn++);
    play("pending",()=>{em.done=1;G.inbox=[{st:"open",sub:"emx",l:"F",emQ:14}]});
    play("renew",()=>{em.done=0;em.q1=22;G.inbox[0].st="done"});
    play("pendingAgain",()=>{em.done=1;G.inbox[0].st="open"});
    play("lapse",()=>G.inbox[0].st="done");
    play("anotherTrial",()=>G.ex.imp=trial(24));
    play("removed",()=>{G.ex.imp.st="done";G.off=-1});
    play("hiddenTrial",()=>{G.off=2;G.en={seen:0};G.ex.imp=trial(36)});
    play("hiddenVerdict",()=>G.ex.imp.st="done");
    play("showResults",()=>G.en.seen=1);
    ST.music=0;syncScore();
    return result;
  });
  assert.deepEqual(results.law,[38,57,62,66,69,74,78,62]);
  assert.deepEqual(results.signature,[38,57,62,66,69,71,74,78,74,62]);
  for(const k of ["bargain","funded","stalled"])assert.ok(results[k].length,k);
  assert.equal(new Set(["bargain","funded","stalled"].map(k=>results[k].join(","))).size,3);
  assert.deepEqual(results.unrelated,results.court);
  assert.equal(new Set(["court","upheld","partial","struck"].map(k=>results[k].join(","))).size,4);
  assert.deepEqual(results.court,[38,57,69,74,67,69,62]);
  assert.deepEqual(results.division,[38,57,62,69,62,69,74,62]);
  assert.deepEqual(results.crisis,[38,56,50,57,50,58,50,57,56,57,62]);
  assert.deepEqual(results.routineExec,[]);
  assert.deepEqual(results.emergency,results.crisis);
  assert.deepEqual(results.office,[38,57,69,74,76,78,74,62]);
  // Background notes may be due when the election desk relinquishes audio.
  assert.deepEqual(results.won.slice(0,9),[38,57,62,69,74,78,81,74,62]);
  assert.deepEqual(results.lost.slice(0,8),[38,57,74,72,69,65,62,62]);
  assert.deepEqual(results.returns.slice(0,8),[38,57,69,64,69,71,69,62]);
  // Only the Office downbeat, without an event replay.
  assert.deepEqual(results.reload,[38,57,62,66,57]);
  for(const key of ["routine","manual","returnToAuto","muted"])
    assert.deepEqual(results[key],[],key);
  // Resume can schedule one ordinary beat, but must not replay a muted law.
  assert.notDeepEqual(results.unmute.slice(0,results.law.length),results.law);
  assert.deepEqual(results.batched,results.signature);
  for(const k of ["npcOrder","pending","pendingAgain","hiddenTrial","hiddenVerdict"])assert.deepEqual(results[k],[],k);
  assert.deepEqual(results.articles,results.anotherTrial);
  assert.deepEqual(results.showResults,results.returns.slice(0,8));
  const expected={
    declined:[7,5,2,0,7],articles:[-12,-12,-5,-6,-12,-6],
    defense:[-12,-12,0,2,5,2,7],acquitted:[-12,-12,0,4,7,12,14,12],
    removed:[-12,-12,3,2,-2,-5,-12],decree:[0,7,12,7,9,16,12],
    review:[7,0,7,2,7,0,5],renew:[0,5,7,0,5,9,7],lapse:[12,7,4,2,0,7,12]
  };
  for(const [key,steps] of Object.entries(expected)){
    const notes=steps.map(x=>62+x);
    notes.splice(2,0,notes[2]-12);
    assert.deepEqual(results[key].slice(2),[...notes,62],key);
  }
  assert.deepEqual(errors,[]);
});
