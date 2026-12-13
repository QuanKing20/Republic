const {newGame}=require(process.cwd()+"/tests/harness.js");
const g=newGame("FL","R",5);
g.run("render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=2;syncSeat();setExec('pres',G.me);");
for(let q=0;q<=115;q++){
 if(q===115)g.run("const ob=npcBill; npcBill=function(ch,m){const r=R;const b=ob(ch,m);console.log(JSON.stringify([ch,m.id,r,R,b?.title,b&&fedNet(b),fedBrake()]));return b}");
 g.run("(()=>{if(G.off==2)for(const n of G.ex.nom.filter(n=>n.jud&&n.st=='pick'))appoint(n.id,null)})();tick(1)");
}