// Share of quarters with falling real output over N careers, with the player-record election term on or off (RTM=0).
//   node tools/qa/political/macro-share.js <on|off|prs> <seed0> <careers>
const {newGame}=require("../../../tests/harness.js");
const [,,mode,s0,n]=process.argv;const S=["OH","TX","CA","NY","FL","WA","GA","MI"];let neg=0,tot=0;const per=[];
for(let i=0;i<+n;i++){const sd=+s0+i,st=S[i%8],pt=i%2?"R":"D";const g=newGame(st,pt,sd);g.run("render=function(){}");if(mode=="off")g.run("RTM=0");if(mode=="prs")g.run("PRS=1;HXS=1");let a=0,t=0;
 for(let q=0;q<112;q++){g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");if(q>=8){t++;if(g.run("G.n.gg")<0)a++}}neg+=a;tot+=t;per.push(Math.round(100*a/t))}
console.log(mode,s0,"share",(100*neg/tot).toFixed(1),per.join(","))
