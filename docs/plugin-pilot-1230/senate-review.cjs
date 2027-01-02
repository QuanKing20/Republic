"use strict";
const fs=require("node:fs"),path=require("node:path");
const {stats,races,report}=require("./senate-report.cjs");
const dir=path.resolve(process.argv[2]||"../Federalis-Senate-QA");
const states=[...new Set(stats.map(r=>r.state))].sort();
const clips=JSON.parse(fs.readFileSync(path.join(dir,"event-cues.json")));
const widths=[960,1280,1440,1706];
const scenes=["Petition","Senate","Governor","Primary","Staff","Record","General","Concession"].filter(s=>widths.every(w=>fs.existsSync(path.join(dir,s+w+".png"))));
const data={stats,races,report,states,clips,scenes,widths};
fs.writeFileSync(path.join(dir,"Review.html"),`<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Federalis • Road to the Senate</title>
<style>
*{box-sizing:border-box}body{font:16px/1.5 system-ui;margin:0;background:#0b1621;color:#e5edf0}
main{max-width:1060px;padding:4vw 3vw;margin:auto}
h1,h2{font:normal clamp(2rem,5vw,3.7rem)/1.1 Georgia;color:#fff0cf;margin:.35em 0}
h2{font-size:2rem}header,section{border-top:1px solid #88724e;padding:24px 0}
small,th{color:#f6cc81;text-transform:uppercase;letter-spacing:.1em;font-weight:bold;font-size:12px}
button,select{font:inherit;color:inherit;border:1px solid #516679;border-radius:5px;padding:7px 11px;margin:4px;background:#1b3043;cursor:pointer}
button:hover,select:focus,button[aria-pressed=true]{color:#122236;background:#f8d594}
.bar{display:grid;grid-template-columns:minmax(105px,1fr) 3fr;align-items:center;margin:14px 0;gap:12px}
i{display:block;height:11px;background:#344656;margin:7px 0;border-radius:2px}
i b{display:block;background:#f5c575;height:100%}i+i b{background:#77cbd4}
p{max-width:78ch;color:#c2d0d9}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
td,th{text-align:left;padding:10px 12px 10px 0;border-bottom:1px solid #294055}
a{color:#83d7da}img{max-width:100%;display:block;margin:12px 0}audio{width:100%;margin:8px 0}
</style><main><header><small>Federalis &nbsp; ✦ &nbsp; Campaign research &nbsp; / &nbsp; 30 Dec 2026</small>
<h1>Road to the Senate</h1><p>Three paired seeds per state. Each career starts as a citizen or organizer and lasts 30 years. Both parties seek an uphill district. The statewide lean determines which party is favored.</p>
<a href="careers.csv">Career data</a> &nbsp; <a href="attempts.csv">Senate campaigns</a></header>
<section><h2>Where campaigns stall</h2>
<label>State lean <select id="lean"><option>All states</option><option>Under 5 points</option><option>5 to under 15</option><option>15 or more</option></select></label>
<p style="color:#f5c575">Underdog first &nbsp; <span style="color:#77cbd4">Favored second</span></p>
<div id="bars"></div><p id="note"></p></section>
<section><h2>Inspect a state</h2><select id="state" aria-label="State"></select><p id="facts"></p>
<div style="overflow:auto"><table><thead><tr><th>Seed</th><th>Party</th><th>Senate bids</th><th>First margin</th><th>Senate outcome</th><th>President</th></tr></thead><tbody id="rows"></tbody></table></div>
<p id="attempt"></p>
<p>Margins compare the player's vote with the strongest opposing candidate in a Senate general election. Campaigns after first taking office in the Senate are excluded. Pending means the run ended before the election. These samples describe one strategy, not odds of winning.</p></section>
<section><h2>Campaign score</h2><div id="clips"></div><audio controls src="Federalis-Campaign-Score.wav"></audio><p>Seven six-second excerpts from Automatic music. The game continues each response over the underlying theme.</p></section>
<section id="art"><h2>Campaign desks</h2><select id="scenes" aria-label="View"></select><select id="widths" aria-label="Viewport"></select><img id="picture" alt="Selected game panel"><p>Captured from in-game panels using staged career conditions. Width refers to the full game window.</p></section>
</main><script>
const data=${JSON.stringify(data)},get=id=>document.getElementById(id);
for(const id of ["scenes","widths","state"])for(const x of data[id==="state"?"states":id])get(id).add(new Option(x,x));
function show(){
 const a=get("lean").selectedIndex;
 const [u,f]=["underdog","favored"].map(k=>a?data.report[k].byLean[a-1]:data.report[k]);
 get("bars").innerHTML=Object.entries({office:"Any office",feeder:"State Senate or U.S. House",entered:"Senate bid",general:"General election",senate:"Senate seat",president:"President"}).map(([k,v])=>'<div class="bar"><div>'+v+'<br>'+u[k]+' / '+f[k]+'</div><div>'+[u,f].map(r=>'<i><b style="width:'+100*r[k]/r.careers+'%"></b></i>').join("")+'</div></div>').join("");
 get("note").textContent=u.careers+" careers per party group. Median first Senate general election margin in points for underdogs and favored candidates respectively was "+u.medianFirst+" and "+f.medianFirst+".";
}
function detail(){
 const state=get("state").value,r=data.stats.filter(x=>x.state===state).sort((a,b)=>a.seed-b.seed||a.party.localeCompare(b.party));
 get("facts").textContent="State lean "+(r[0].leanD>0?"D":"R")+" +"+Math.abs(r[0].leanD)+" · "+r[0].start+" start";
 get("rows").innerHTML=r.map(x=>'<tr>'+[x.seed,x.party+" · "+x.group,x.senateAttempts,x.firstMargin===""?"—":x.firstMargin.toFixed(1),x.stage,x.president?"Yes":"No"].map(c=>'<td>'+c+'</td>').join("")+'</tr>').join("");
 get("attempt").textContent="Senate bids by seed and party — "+r.map(x=>x.seed+" "+x.party+" ("+(data.races.filter(y=>y.state===state&&y.seed===x.seed&&y.party===x.party).map(y=>y.year+" "+(y.outcome==="primary"?"primary loss":y.outcome)+(y.margin===""?"":" "+y.margin.toFixed(1))).join(", ")||"none")+")").join(" · ");
}
function shot(){if(data.scenes.length)get("picture").src=get("scenes").value+get("widths").value+".png";else get("art").hidden=true}
get("lean").onchange=show;get("state").onchange=detail;get("widths").onchange=get("scenes").onchange=shot;
const music=document.querySelector("audio");
data.clips.forEach(c=>{const b=document.createElement("button");b.textContent=c.title;b.onclick=()=>{music.currentTime=c.start;music.play()};get("clips").append(b)});
music.ontimeupdate=()=>[...get("clips").children].forEach((b,i)=>b.setAttribute("aria-pressed",Math.floor(music.currentTime/6)===i));
get("state").value="TX";get("widths").value="1280";show();detail();shot();
</script></html>`);
