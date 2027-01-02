"use strict";
const fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
const out=path.resolve(process.argv[2]||"../Federalis-Campaign-QA");
const read=file=>JSON.parse(fs.readFileSync(path.join(out,file)));
const {rows,pin}=read("results.json"),candidate=read("candidate/results.json");
assert.deepEqual(rows,candidate.rows);
const states=[...new Set(rows.map(x=>x.state))],actions=[...new Set(rows.map(x=>x.action))];
assert.equal(states.length,50);assert.equal(actions.length,8);
assert.equal(rows.length,4000);
for(const s of states){
 const subset=rows.filter(x=>x.state===s);
 for(const party of ["D","R"])for(let seed=71201;seed<=71205;seed++){
   const set=subset.filter(x=>x.seed===seed&&x.party===party);
   assert.equal(set.length,8);assert.equal(new Set(set.map(x=>x.action)).size,8);
   assert.equal(set[0].action,"hold");
   for(const x of set)assert.ok(Math.abs(x.share-set[0].share-x.delta)<1e-9);
 }
}
const summary={baseline:pin,candidate:candidate.pin,states:states.length,matched:500,rows:rows.length};
for(const a of actions){
 const r=rows.filter(x=>x.action===a),u=r.filter(x=>x.lean<0);
 const sum=(rs,k)=>rs.reduce((s,x)=>s+x[k],0);
 summary[a]={mean:sum(r,"delta")/r.length,wins:sum(r,"win"),under:[0,2,5,10].map(t=>sum(u,t?"win"+t:"win")),aboveLean:u.filter(x=>x.aboveLean>0).length,accepted:sum(r,"accepted"),backfires:sum(r,"backfire"),lossOfShare:r.filter(x=>x.delta<0).length};
}
fs.writeFileSync(path.join(out,"summary.json"),JSON.stringify(summary,null,2));
const labels=["Hold cash","Fundraise","Ask for support","Established ally","Record ad","Contrast ad","Moderate","Fundraise + ask + record ad"];
const clips=read("event-cues.json");
fs.writeFileSync(path.join(out,"Review.html"),`<!DOCTYPE html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Federalis · Campaign studio</title>
<style>
body{font:16px/1.55 system-ui;background:#0b1724;color:#dfebf0;margin:0}main{max-width:1060px;padding:4vw;margin:auto}h1,h2{font:normal 42px Georgia;color:#fff0d3;margin:10px 0}h2{font-size:28px}section{border-top:1px solid #536675;margin-top:28px;padding-top:18px}p{max-width:81ch}
button,select{cursor:pointer;background:#19354c;color:inherit;font:inherit;border-radius:6px;padding:8px 12px;border:1px solid #547690;margin:4px}button[aria-pressed=true],button:hover{background:#ffda94;color:#142738}
small,a,output{color:#ffda94}label{display:inline-block;margin-right:15px}input{accent-color:#ffda94;vertical-align:middle}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{padding:10px;text-align:right;border-bottom:1px solid #364c5e}td:first-child,th:first-child{text-align:left}i{height:5px;display:block;background:#88dfcc;margin-top:4px}audio,img{width:100%;margin-top:12px}</style>
<main><small>FEDERALIS &nbsp; / &nbsp; 31 DEC 2026</small><h1>Campaign studio</h1>
<p>500 staged, two-party Senate matchups across 50 states. Each nominee faces eight scenarios with the same opponent and starting conditions. A win means more than half the modeled vote after the closing ad spend.</p>
<a href="races.csv">Explore all 4,000 rows</a>
<section><h2>How much could crossover change?</h2>
<label>State <select id=place><option value="">All states</option></select></label>
<label>Party position <select id=group><option value="-1">Underdog</option><option value="1">Favored</option><option value="0">Both</option></select></label>
<p><label>Hypothetical transfer <input type=range min=0 max=10 step=0.5 value=5 id=flow> <output id=percent></output></label></p>
<p id=caption></p>
<div style="overflow:auto"><table><thead><tr><th>Scenario</th><th>Mean change<br>in share</th><th>Wins</th><th>Wins with transfer</th></tr></thead><tbody id=results></tbody></table></div>
<p>The slider moves a fraction of the opposing candidate’s modeled votes to the player, with turnout fixed. It cannot identify real party switching. The change in share is measured in percentage points against holding cash before applying the transfer.</p>
<p>The game spends remaining money in a closing push. All scenarios start with 101% of the tested buy price. The ally case sets one relationship to 20. Moderate moves ideology from ±32 to ±8. Fresh starts have no campaigning history. These experiments do not simulate full careers.</p></section>
<section><h2>Three campaign desks</h2><select id=view aria-label="Panel"><option value=support>Endorsements</option><option value=funds>Fundraising</option><option value=ads>Advertising</option></select><select aria-label="Window width" id=size><option>960</option><option selected>1280</option><option>1440</option><option>1706</option></select><img id=shot alt="Game preview"></section>
<section><h2>Automatic music</h2><div id=list></div><audio controls src="Campaign-Studio.wav"></audio></section></main>
<script>
const el=id=>document.getElementById(id),data=${JSON.stringify({labels,actions,states,clips,rows:rows.map(x=>[x.state,Math.sign(x.lean),x.action,x.share,x.delta])})};
for(const s of data.states)el("place").add(new Option(s,s));
function show(){
 const p=el("place").value,g=+el("group").value,t=+el("flow").value;
 const a=data.rows.filter(x=>(!p||x[0]===p)&&(!g||x[1]===g)),n=a.length/8;
 el("percent").value=t+"%";
 el("caption").textContent=n+" matchups per scenario. The teal bars show wins after the hypothetical transfer.";
 el("results").innerHTML=data.actions.map((k,i)=>{
 const rows=a.filter(x=>x[2]===k),count=rows.filter(x=>x[3]+(100-x[3])*t/100>50).length;
 return "<tr><td>"+data.labels[i]+"</td><td>"+(rows.reduce((s,x)=>s+x[4],0)/n).toFixed(3)+"</td><td>"+rows.filter(x=>x[3]>50).length+"</td><td>"+count+'<i style="width:'+100*count/n+'%"></i></td></tr>';
 }).join("");
}
el("group").onchange=el("place").onchange=el("flow").oninput=show;show();
function image(){el("shot").src=el("view").value+el("size").value+".png"}
el("size").onchange=el("view").onchange=image;image();
const music=document.querySelector("audio");
data.clips.forEach(c=>{const b=document.createElement("button");b.textContent=c.title;b.onclick=()=>{music.currentTime=c.start;music.play()};el("list").append(b)});
music.ontimeupdate=()=>[...el("list").children].forEach((b,i)=>b.setAttribute("aria-pressed",Math.floor(music.currentTime/6)===i));
</script></html>`);
