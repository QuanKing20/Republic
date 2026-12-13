const {newGame}=require(process.cwd()+"/tests/harness.js");
const g=newGame("FL","R",5);
g.run("render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=2;syncSeat();setExec('pres',G.me);");
for(let q=0;q<=204;q++){
 console.log(q,g.run("JSON.stringify([R,G.off,G.ct.sc.F.filter(Boolean).length,G.ct.vac.filter(v=>v.lv==='F'),G.ex.nom.filter(n=>n.jud&&n.st!='done').map(n=>[n.st,n.l,n.id])])"));
 g.run("(()=>{if(G.off==2)for(const n of G.ex.nom.filter(n=>n.jud&&n.st=='pick'))appoint(n.id,null)})();tick(1)");
}
