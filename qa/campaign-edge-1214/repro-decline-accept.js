const { newGame } = require("../../tests/harness.js");
const J=(g,c)=>JSON.parse(g.run(`JSON.stringify((()=>{${c}})())`)||"null");
function mk(seed,run){const g=newGame("OH","D",seed);g.run("render=function(){}");
 g.run(`G.off=-1;G.me.held=1;G.cash=400;syncSeat&&syncSeat();setRun(${JSON.stringify(run)})`);return g}
const st=g=>J(g,`const C=G.camp;return {q:G.n.q,off:G.off,run:G.run,cst:Object.keys(G.cst||{}),camp:C&&{k:C.k,ph:C.ph,yr:C.yr,dead:!!C.dead,out:C.out||null,inRace:!!inRace(C),nom:C.nom&&C.nom[G.me.p]===G.me,cash:G.cash}}`);
const prompt=g=>J(g,`const it=post('run',{key:'run'+G.n.q,yr:calNext("seat")||NEXTY(),t:'Supporters urge you to run again',body:'x',why:'y',dl:3,opts:[{id:'yes',l:'y'},{id:'no',l:'n'}],pri:1});return it?it.id:null`);
const tickTo=(g,f)=>{for(let i=0;i<40;i++){if(J(g,`return !!(${f})`))return true;g.run("tick()");g.run("try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}")}return false};
// A live primary
{const g=mk(41,"seat");console.log("A0",JSON.stringify(st(g)));const id=prompt(g);g.run(`inboxAct(${id},'no')`);console.log("A decline in primary",JSON.stringify(st(g)));
 for(let i=0;i<3;i++)g.run("tick()");console.log("A +3q",JSON.stringify(st(g)))}
// B holding nomination
for(const seed of [41,42,43,44,45]){const g=mk(seed,"seat");
 g.run(`const C=G.camp,s=cs(C,G.me);s.nid=90;s.fav=50;s.ad=50;s.gnd=50`);
 const ok=tickTo(g,`G.camp&&G.camp.ph=="gen"&&inRace(G.camp)`);console.log("B reach",seed,ok,JSON.stringify(st(g)));
 if(!ok)continue;const id=prompt(g);g.run(`inboxAct(${id},'no')`);console.log("B decline w/ nomination",JSON.stringify(st(g)));
 for(let i=0;i<3;i++){g.run("tick()");g.run("try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}")}console.log("B +3q",JSON.stringify(st(g)));break}
// C no campaign
{const g=mk(41,"none");console.log("C0",JSON.stringify(st(g)));const id=prompt(g);g.run(`inboxAct(${id},'no')`);console.log("C decline",JSON.stringify(st(g)));
 g.run(`inboxAct(${prompt(g)},'yes')`);console.log("C accept",JSON.stringify(st(g)))}
console.log("---- D: accept after deadline");
for(const qq of [1,2,3]){const g=mk(41,"none");
 g.run("for(let i=0;i<4+"+qq+";i++){tick();try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}}");
 console.log("D pre",qq,JSON.stringify(st(g)),"cash",g.run("G.cash"));
 const id=prompt(g);if(id==null){console.log("no prompt");continue}
 g.run(`inboxAct(${id},'yes')`);console.log("D after accept",JSON.stringify(st(g)),"msg",g.run("msg"));
 g.run("tick()");console.log("D +1q",JSON.stringify(st(g)),"fl",g.run("G.camp?G.camp.fl:null"),"cash",g.run("G.cash"))}
