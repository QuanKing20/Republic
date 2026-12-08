const path=require("path"),fs=require("fs");const [,, wt, out]=process.argv;
const {newGame}=require(path.join(wt,"tests/harness.js"));
for(const [st,pt,sd] of [["OH","D",4],["TX","R",9]]){
  const g=newGame(st,pt,sd); g.run("render=function(){}");
  for(let i=0;i<24;i++)g.run("tick(1)");
  const t=g.run("saveText()"); const v=JSON.parse(t).v; fs.writeFileSync(path.join(out,`v${v}-${st}${pt}${sd}.json`),t); console.log("wrote",v,st,t.length);
}
