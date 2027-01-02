"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {newGame}=require("./desktop-hourly-harness.js");

for(const leader of ["D","R"])test("independent targets the leading "+leader+" nominee in the same Ohio race",()=>{
  const {run}=newGame("OH","D",311);
  run(`for(let i=0;i<4;i++){G.inbox=[];tick(1)}
    G.inbox=[];globalThis.race=G.camp;
    race.depth=0;
    race.ind={...G.leg[3],p:"I"};
    race.cs[race.ind.id]={...race.cs[G.me.id],nid:1,cash:80,gnd:0,fav:0};
    race.cs[race.nom.R.id].cash=0; race.cs[race.nom.${leader==="D"?"R":"D"}.id].fav=-30;
    race.cs[race.nom.${leader}.id].fav=50`);
  const other=leader==="D"?"R":"D";
  assert.equal(run("race.ph"),"gen");
  assert.ok(run(`shareOf(race,{poll:1}).V.${leader}>0.5`));
  const fav=p=>run(`race.cs[race.nom.${p}.id].fav`);
  const before=fav(other);
  run("aiAct(race,.3)");
  assert.equal(run("race.cs[race.ind.id].st"),"attack");
  assert.ok(fav(leader)<50);
  assert.equal(fav(other),before);
});

test("opponent choice respects ties, two-party races and a leading independent",()=>{
  const {run}=newGame("OH","D",311);
  const targets=run(`(()=>{
    const D={p:"D"},R={p:"R"},I={p:"I"},C={nom:{D,R},ind:I};
    const target=(c,V)=>campaignAttackTarget(C,c,{V})?.p||null;
    const tied={D:.45,R:.45,I:.10},ahead={D:.30,R:.25,I:.45};
    const result=[target(I,tied),target(D,ahead),target(R,ahead)];
    C.ind=null;
    return JSON.stringify([...result,target(D),target(R)]);
  })()`);
  assert.deepEqual(JSON.parse(targets),[null,"I","I","R","D"]);
});

test("plurality pressure follows the strongest rival and preserves actual shares",()=>{
  const {run}=newGame("OH","D",311);
  const rows=run(`(()=>{
    const D={p:"D",id:1},R={p:"R",id:2},I={p:"I",id:3};
    const C={st:"OH",k:"gov",nom:{D,R},ind:I,depth:1,cs:{1:{end:0},2:{end:0},3:{end:0}}};
    const poll={V:{D:.45,R:.32,I:.23}},before=JSON.stringify(poll);
    const row=c=>{const x=campaignStanding(C,c,poll);return [campaignOwnShare(C,c,poll),x,aiStyle(x,30,40,"air"),donorFactor(C,c,true,poll)]};
    const result=[row(D),row(R),row(I)];
    C.st="GA";result.push(row(D));
    C.st="ME";C.k="uss";result.push(row(D));
    C.st="OH";C.ind=null;poll.sh=45;result.push(row(D));
    delete poll.sh;result.push(before===JSON.stringify(poll));
    return JSON.stringify(result);
  })()`);
  const [leader,second,third,runoff,ranked,two,unchanged]=JSON.parse(rows);
  assert.deepEqual(leader.slice(0,3),[45,56.5,"frontrunner"]);
  assert.ok(leader[3]>1&&second[3]<1);
  assert.deepEqual(second.slice(0,3),[32,43.5,"attack"]);
  assert.equal(third[1],39);
  for(const r of [runoff,ranked,two])assert.equal(r[1],45);
  assert.ok(unchanged);
});

test("presidential buyers use the noisy split and the side an independent draws from",()=>{
  const {run}=newGame("OH","D",311);
  const choices=run(`(()=>{
    const C={nom:{D:{p:"D"},R:{p:"R"}},ind:{p:"I"}};
    const prior=G.S,oldPoll=pollOf,oldInd=indT;
    let fromD=1,calls=0;
    try{
      G.S={OH:{lean:0},PA:{lean:0},MI:{lean:0}};
      pollOf=(c,o)=>{calls++;return {sh:{OH:50,PA:60,MI:40}[o.st],V:{D:.4,R:.4,I:.2}}};
      indT=()=>({t:.2,wD:fromD});
      const snapshot=adTargets(C);
      fromD=0;
      const other=adTargets(C);
      const results=[snapshot(C.nom.D)[0],snapshot(C.nom.R)[0],other(C.nom.D)[0]];
      C.ind=null;
      return JSON.stringify([...results,adTargets(C)(C.nom.R)[0],calls]);
    }finally{G.S=prior;pollOf=oldPoll;indT=oldInd}
  })()`);
  assert.deepEqual(JSON.parse(choices),["PA","PA","MI","OH",9]);
});
