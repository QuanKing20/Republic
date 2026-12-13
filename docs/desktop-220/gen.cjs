const {newGame}=require(process.cwd()+"/tests/harness.js");
const g=newGame("FL","R",5);
g.run("render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=2;syncSeat();setExec('pres',G.me);");
for(let q=0;q<=115;q++){
 if(q===115)g.run("const ob=genBill; genBill=function(...args){if(args[2]?.id===1478)console.log(JSON.stringify([BL.slice(0,STANDING).filter(x=>!args[3].has(x[0])).map(x=>x[0]),[...args[3]]]));return ob(...args)}");
 g.run("(()=>{if(G.off==2)for(const n of G.ex.nom.filter(n=>n.jud&&n.st=='pick'))appoint(n.id,null)})();tick(1)");
}