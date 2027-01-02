"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const dir=path.resolve(process.argv[2]||"../Federalis-Floor-QA"),file=n=>path.join(dir,n);
const {pin,rows}=require(file("results.json")),old=require(path.resolve(process.argv[3]||"../Federalis-Campaign-QA/candidate/results.json"));
const unique=k=>[...new Set(rows.map(r=>r[k]))];
const mean=(r,fn)=>r.reduce((s,x)=>s+fn(x),0)/r.length;
const wins=r=>r.filter(x=>x.win).length;
const fixed=x=>Number(x.toFixed(3));
const states=unique("state"),actions=unique("action");
assert.equal(states.length,50);assert.equal(rows.length,4000);
rows.forEach((r,i)=>{
 const prev=old.rows[i];
 for(const k of ["state","seed","party","action","backfire"])assert.equal(r[k],prev[k]);
 const d=r.blue*r.stayD+r.red*(1-r.stayR)+r.free*r.split;
 assert.ok(Math.abs(100*(r.party==="D"?d:1-d)-r.share)<1e-8);
 assert.ok(Math.abs(r.blue+r.red+r.free-1)<1e-9);
 for(const k of ["blue","red","free","stayD","stayR","split"])assert.ok(r[k]>=0&&r[k]<=1);
});
const table=["All",...states].flatMap(state=>actions.map(action=>{
 const match=r=>r.action===action&&(state==="All"||state===r.state);
 const set=rows.filter(match),before=old.rows.filter(match);
 assert.equal(set.length,state==="All"?500:10);
 return {state,action,races:set.length,oldWins:wins(before),wins:wins(set),loyalty:fixed(100*mean(set,x=>x.party==="D"?x.stayD:x.stayR)),crossover:fixed(100*mean(set,x=>1-(x.party==="D"?x.stayR:x.stayD))),unaffiliated:fixed(100*mean(set,x=>x.party==="D"?x.split:1-x.split)),change:fixed(mean(set,x=>x.delta))};
}));
const back=r=>r.filter(x=>x.backfire);
const summary={pin,baseline:old.pin,attacks:back(rows).length,negative:back(rows).filter(r=>r.delta<0).length,oldMean:mean(back(old.rows),r=>r.delta),newMean:mean(back(rows),r=>r.delta),national:table.slice(0,8)};
console.log(summary);
fs.writeFileSync(file("summary.json"),JSON.stringify(summary,null,2));
fs.writeFileSync(file("states.csv"),[Object.keys(table[0]),...table.map(Object.values)].join("\n")+"\n");
fs.writeFileSync(file("Review.html"),`<!doctype html><html lang=en><meta charset=utf-8><title>Federalis • Committee room</title><style>
body{background:#0c1b27;color:#fff5df;font:16px/1.5 system-ui;max-width:1060px;margin:4vw auto;padding:0 16px}h1,h2{font:38px Georgia;color:#ffd393}h2{font-size:26px}table{border-collapse:collapse;width:100%;background:#182c3b}td,th{text-align:right;border-bottom:1px solid #365168;padding:10px}td:first-child,th:first-child{text-align:left}th,a{color:#efc888}select{font:inherit;padding:6px}img{max-width:100%}p{max-width:78ch}audio{width:100%}</style>
<h1>Federalis · Committee room</h1><p>31 December 2026 · <a href="Federalis-Floor.zip">Play build</a> · <a href="Plugin-utilization.md">Plugin report</a> · <a href="states.csv">State totals</a> · <a href="races.csv">Race data</a></p>
<h2>Which voters moved?</h2>
<p>Five seeds for each party in every state. Each Senate nominee faces the same opponent under eight strategies. Loyalty measures own-party retention. Crossover measures support among the opposing party. Unaffiliated shows the share of unaligned voters won. These simulated groups describe two-party races.</p>
<label>State <select id="state">${["All",...states].map(s=>"<option>"+s+"</option>").join("")}</select></label>
<div style="overflow:auto"><table><thead><tr><th>Strategy</th><th>Prior wins</th><th>New wins</th><th>Loyalty</th><th>Crossover</th><th>Unaffiliated</th><th>vs hold (pp)</th></tr></thead><tbody></tbody></table></div>
<p>All ${summary.negative} weak attacks lost support against holding cash. Their average effect moved from +${summary.oldMean.toFixed(2)} to ${summary.newMean.toFixed(2)} points. The ally scenario starts with an established relationship. Each state has only ten matchups per strategy.</p>
<h2>Automatic soundtrack</h2><audio controls src="Floor.wav"></audio><p>Six seconds each · Committee request / Private meeting / Counteroffer / Vote promised / Offer declined</p>
<h2>In the game</h2>${["committee","meeting","ads"].map(n=>'<img alt="'+n+'" src="'+n+'1280.png">').join("")}
<script>const data=${JSON.stringify(table)},s=document.querySelector("select");s.onchange=()=>document.querySelector("tbody").innerHTML=data.filter(r=>r.state===s.value).map(r=>"<tr>"+[r.action,r.oldWins+"/"+r.races,r.wins+"/"+r.races,...[r.loyalty,r.crossover,r.unaffiliated].map(x=>x.toFixed(2)+"%"),r.change].map(x=>"<td>"+x+"</td>").join("")+"</tr>").join("");s.onchange()</script></html>`);
