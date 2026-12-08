// Impulse response of the national economy to a one-off output-gap shock, matched against an identical control run (same seed).
//   node tools/sim-macro-irf.js [rootDir]   (ROOT env also works). Prints mean change in gap, unemployment, real GDP (%), inflation and policy rate over 12 quarters for four states.
// Target (Okun's law, ~0.5 points of unemployment per point of output gap): unemployment peaks about 1.5 points up; real GDP ends near the gap.
const {newGame}=require((process.env.ROOT||process.argv[2]||require('path').resolve(__dirname,'..'))+'/tests/harness');
const out=[];
for(const [st,sd] of [['OH',31],['TX',32],['CA',33],['NY',34]]){
 const run=shock=>{const g=newGame(st,'D',sd);g.run('render=function(){}');for(let q=0;q<12;q++)g.run('tick(1);if(G.en)G.en.seen=1');
  if(shock)g.run(`G.n.gap-=${shock}`);const s=[];for(let q=0;q<12;q++){g.run('tick(1);if(G.en)G.en.seen=1');s.push(g.run('({u:G.n.u,y:G.n.rgdp,r:G.n.r,inf:G.n.inf,gap:G.n.gap})'))}return s};
 const a=run(0),b=run(4);out.push(b.map((x,i)=>({du:x.u-a[i].u,dy:(x.y/a[i].y-1)*100,dr:x.r-a[i].r,dinf:x.inf-a[i].inf,dgap:x.gap-a[i].gap})))}
const avg=k=>[...Array(12).keys()].map(i=>(out.reduce((s,o)=>s+o[i][k],0)/out.length).toFixed(2));
for(const k of ['dgap','du','dy','dinf','dr'])console.log(k.padEnd(5),avg(k).join(' '));
