const { newGame } = require("../../tests/harness.js");
const J=(g,c)=>JSON.parse(g.run(`JSON.stringify((()=>{${c}})())`)||"null");
for(const seed of [41,42,43,44,45,46]){
const g=newGame("OH","D",seed);g.run("render=function(){}");
const T=()=>{g.run("tick()");g.run("try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}")};
g.run(`G.off=-1;G.me.held=1;G.cash=9000;syncSeat&&syncSeat()`);
const a=J(g,`return avail("ush",NEXTY())`);const l=J(g,`return legal("ush").ok`);
if(!a.ok||!l){console.log(seed,"ss unavailable",JSON.stringify(a),l);continue}
g.run(`setRun("ush")`);g.run(`const s=cs(G.camp,G.me);s.nid=90;s.fav=50;s.ad=50;s.gnd=50`);
let n=0;while(n++<10&&!J(g,`return !!(G.camp&&G.camp.ph=="gen"&&inRace(G.camp))`))T();
const pre=J(g,`const C=G.camp;return {q:G.n.q,run:G.run,k:C&&C.k,ph:C&&C.ph,nom:C&&C.nom[G.me.p]===G.me}`);console.log(seed,"pre",JSON.stringify(pre));
if(!pre.nom)continue;
const id=J(g,`return post('run',{key:'r',yr:calNext("seat")||NEXTY(),t:'Supporters urge you to run again',body:'x',why:'y',dl:3,opts:[{id:'yes',l:'y'},{id:'no',l:'n'}],pri:1}).id`);
g.run(`inboxAct(${id},'yes')`);
console.log("after yes",JSON.stringify(J(g,`return {run:G.run,k:G.camp&&G.camp.k}`)));
T();console.log("after tick",JSON.stringify(J(g,`const C=G.camp;return {run:G.run,k:C&&C.k,ph:C&&C.ph,nom:C&&C.nom&&C.nom[G.me.p]===G.me,inRace:!!inRace(C),cst:Object.keys(G.cst||{})}`)));break}
