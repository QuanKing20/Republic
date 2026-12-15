const { newGame } = require("../../tests/harness.js");
const J=(g,c)=>JSON.parse(g.run(`JSON.stringify((()=>{${c}})())`)||"null");
const g=newGame("OH","D",41);g.run("render=function(){}");
g.run(`G.off=-1;G.me.held=1;G.cash=400;syncSeat&&syncSeat();setRun("none")`);
const T=()=>{g.run("tick()");g.run("try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}")};
for(let i=0;i<5;i++)T();
const id=J(g,`return post('run',{key:'r',yr:calNext("seat")||NEXTY(),t:'Supporters urge you to run again',body:'x',why:'y',dl:3,opts:[{id:'yes',l:'y'},{id:'no',l:'n'}],pri:1}).id`);
console.log("q",g.run("G.n.q"),"setRun refuses?",J(g,`const was=G.run;setRun("seat");return {run:G.run,msg}`));
g.run(`G.run="none";G.camp=null;msg=""`);
g.run(`inboxAct(${id},'yes')`);
for(let i=0;i<5;i++){T();console.log(J(g,`const C=G.camp;return {q:G.n.q,off:G.off,run:G.run,camp:C&&{ph:C.ph,yr:C.yr,out:C.out||null,dead:!!C.dead,inRace:!!inRace(C),log:C.log.slice(0,2).map(x=>x.t)},hist:(G.me.hist||[]).length}`))}
