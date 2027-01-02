"use strict";
const fs=require("node:fs"),path=require("node:path");
const {summary,rows,plans}=require("./balance-report.cjs");
const dir=path.resolve(process.argv[2]||"../Federalis-Returns-QA");
const clips=JSON.parse(fs.readFileSync(path.join(dir,"event-cues.json")));
const stats=rows.map(x=>[x.state,x.strategy,x.group,x.seed,x.office,x.senateGeneral?1:0,x.senate,x.governor,x.president,x.stateLeanD]);
const scenes={Reports:"Live returns",Result:"Final result",Stage:"Debate preparation",Debate:"Debate recap",USH:"House leadership",USS:"Senate leadership"};
const labels=["Standard","House route","Governor first","Governor to Senate","Moderate","Campaign control"];
fs.writeFileSync(path.join(dir,"Review.html"),`<!DOCTYPE html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Federalis • Election night</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#dce9f2;background:#0c1521;font:16px/1.5 system-ui}
main{max-width:1120px;margin:auto;padding:3vw}
h1,h2{font:normal clamp(26px,4vw,52px)/1.1 Georgia;color:#fff1d4;margin:10px 0 20px}h2{font-size:30px}
section{padding:22px 0;border-top:1px solid #536779}
a,small{color:#f6cb80}small{font-weight:bold;letter-spacing:2px;text-transform:uppercase}
p{max-width:78ch;color:#c8d5df}select,button{cursor:pointer;background:#1b3247;border:1px solid #59768f;border-radius:5px;padding:8px 10px;font:inherit;color:inherit;margin:3px}
button[aria-pressed=true],button:hover{background:#ffda95;color:#102336}img,audio{display:block;width:100%;margin:16px 0}img{border:1px solid #647d91}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
td,th{padding:10px;text-align:right;border-bottom:1px solid #394958}th{color:#f5ce8d}
td:first-child,th:first-child{text-align:left;white-space:nowrap}td:nth-child(6){color:#86e0d0;font-weight:bold}
td:last-child{min-width:98px}i{height:6px;display:block;margin-top:4px;background:#76d8c6}
</style><main>
<small>Federalis • Campaign edition</small><h1>Election night</h1>
<section><div id=tabs></div><label>Window <select id=width><option>960</option><option selected>1280</option><option>1440</option><option>1706</option></select></label>
<img id=screen alt="Campaign screen from the game"><p>Keyboard and mouse checks used staged campaigns. The game shows only the reports already released.</p></section>
<section><h2>Music from the count</h2><p>The first six clips follow the count. Four more cover debate rehearsal and results. In the game, turn on music and select Automatic.</p>
<div id=cues></div><audio src="Federalis-Election-Night.wav" controls></audio></section>
<section><h2>Forty years in politics</h2>
<p>${summary.partial?"Interim snapshot. Incomplete sets are omitted.":"3,000 careers · 50 states · 10 seeds per state · 6 strategies per seed. Each row counts careers, once per milestone."}</p>
<label>State <select id=state><option value="">All states</option></select></label>
<label>Party position <select id=position><option value="">Both</option><option value=underdog>Underdog</option><option value=favored>Favored</option><option value=strong>Underdog by 15+ points</option></select></label>
<p id=scope></p><div style="overflow:auto"><table><thead><tr><th>Strategy</th><th>Careers</th><th>Any office</th><th>Governor</th><th>Senate general</th><th>Senator</th><th>President</th></tr></thead><tbody id=body></tbody></table></div>
<p>Standard seeks the state Senate, then the U.S. Senate. The House route uses the U.S. House instead. Nebraska uses the House in both. Governor first prioritizes governor before the presidency. Governor to Senate targets the Senate after serving as governor. Both can take a Senate opening en route. Moderate uses ideology ±8 instead of ±32. The control skips optional campaign work but still pursues ballot access.</p>
<p>Each state uses five favored and five underdog seeds. Candidates share their seed, starting district and role across strategies. Party comparisons involve different seeds. Simulations use the baseline game without rendering or persistent saves. These are strategy outcomes, not estimates of human win rates.</p>
${summary.partial?"":'<a href="careers.csv">All careers</a> · <a href="states.csv">State totals</a> · <a href="senate-attempts.csv">Senate campaigns</a>'}</section></main>
<script>
const data=${JSON.stringify({scenes,clips,stats,plans,labels})},by=id=>document.getElementById(id),music=document.querySelector("audio");
let view="Reports";
function display(){
 by("screen").src=view+by("width").value+".png";
 by("screen").alt=data.scenes[view];
 [...by("tabs").children].forEach(b=>b.setAttribute("aria-pressed",b.textContent===data.scenes[view]));
}
for(const [k,v] of Object.entries(data.scenes)){const b=document.createElement("button");b.textContent=v;b.onclick=()=>{view=k;display()};by("tabs").append(b)}
by("width").onchange=display;display();
data.clips.forEach(c=>{const b=document.createElement("button");b.textContent=c.title;b.onclick=()=>{music.currentTime=c.start;music.play()};by("cues").append(b)});
music.ontimeupdate=()=>[...by("cues").children].forEach((b,i)=>b.setAttribute("aria-pressed",Math.floor(music.currentTime/6)===i));
const sets=new Map();
for(const x of data.stats){const id=x[0]+x[3];if(!sets.has(id))sets.set(id,[]);sets.get(id).push(x)}
const runs=[...sets.values()].filter(a=>a.length===6).flat();
for(const st of [...new Set(runs.map(r=>r[0]))].sort())by("state").add(new Option(st,st));
function show(){
 const st=by("state").value,g=by("position").value;
 const a=runs.filter(x=>(!st||x[0]===st)&&(!g||g===x[2]||g==="strong"&&x[2]==="underdog"&&Math.abs(x[9])>=15));
 by("scope").textContent=a.length?a.length+" careers across "+new Set(a.map(x=>x[0])).size+" states":"No matching careers for this selection.";
 by("body").innerHTML=data.plans.map((k,i)=>{
 const r=a.filter(x=>x[1]===k);
 return '<tr><td>'+data.labels[i]+'</td><td>'+r.length+'</td>'+[4,7,5,6,8].map(f=>{const n=r.filter(x=>x[f]).length;return '<td>'+n+(f===6?'<i style="width:'+100*n/Math.max(1,r.length)+'%"></i>':'')+'</td>'}).join("")+'</tr>';
 }).join("");
}
by("state").onchange=by("position").onchange=show;show();
</script></html>`);
