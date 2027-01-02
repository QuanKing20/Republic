"use strict";
// Run after balance-report.cjs. With --preview, produce just the media review.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const out=path.resolve(process.argv[2]||"../Federalis-Session-QA"),prior=path.resolve(process.argv[3]||"../Federalis-Returns-QA");
const save=(n,s)=>fs.writeFileSync(path.join(out,n),s);
const preview=process.argv.includes("--preview");
function csv(dir){
 const [h,...lines]=fs.readFileSync(path.join(dir,"careers.csv"),"utf8").trim().split(/\r?\n/);
 const names=h.split(",");
 return lines.map(line=>Object.fromEntries(line.split(",").map((v,i)=>[names[i],v])));
}
let table=[],stats="";
if(!preview){
 const a=csv(prior),b=csv(out);
 assert.equal(a.length,3000);assert.equal(b.length,a.length);
 for(let i=0;i<a.length;i++)for(const k of ["state","seed","strategy","party","group","start","ideology","quarters"])assert.equal(b[i][k],a[i][k],k+" "+i);
 function compare(label,filter){
  const ids=b.map((r,i)=>filter(r)?i:-1).filter(i=>i>=0);
  const row={label,n:ids.length};
  for(const office of ["senate","president"]){
   const count=f=>ids.filter(i=>f(+a[i][office],+b[i][office])).length;
   row[office+"Before"]=count(x=>x);
   row[office+"After"]=count((x,y)=>y);
   row[office+"Gain"]=count((x,y)=>!x&&y);
   row[office+"Loss"]=count((x,y)=>x&&!y);
  }
  table.push(row);
 }
 compare("All careers",()=>true);
 const plans=[...new Set(b.map(x=>x.strategy))];
 for(const p of plans){
  compare(p,x=>x.strategy===p);
  for(const g of ["favored","underdog"])compare(p+" "+g,x=>x.strategy===p&&x.group===g);
  compare(p+" strong opposition",x=>x.strategy===p&&x.group==="underdog"&&Math.abs(+x.stateLeanD)>=15);
 }
 for(const st of [...new Set(b.map(x=>x.state))].sort())compare(st,x=>x.state===st);
 save("comparison.csv",[Object.keys(table[0]),...table.map(r=>Object.values(r))].join("\n")+"\n");
 console.log(table.slice(0,5));
 stats=`<h2>Forty years in politics</h2><p>3,000 careers · 50 states · 10 seeds · 6 strategies. Each row compares the same starting configurations across the previous career benchmark and the new voter model. Gains and losses count careers changing outcome in each direction.</p><label>Group <select id="group">${table.map(x=>"<option>"+x.label+"</option>").join("")}</select></label><div id="numbers"></div>
 <p><a href="comparison.csv">Paired changes</a> · <a href="careers.csv">Careers</a> · <a href="states.csv">State and strategy</a> · <a href="senate-attempts.csv">Senate attempts</a></p>
 <script>const rows=${JSON.stringify(table)},group=document.querySelector("#group");group.onchange=()=>{let r=rows[group.selectedIndex];document.querySelector("#numbers").innerHTML="<h3>"+r.n+" careers</h3>"+["senate","president"].map(k=>"<p>"+(k==="senate"?"US Senate":"Presidency")+" · "+r[k+"Before"]+" → "+r[k+"After"]+" · "+r[k+"Gain"]+" gained / "+r[k+"Loss"]+" lost</p><meter min=0 max="+r.n+" value="+r[k+"After"]+"></meter>").join("")};group.onchange()</script>`;
}
save("Review.html",`<!doctype html><html lang=en><meta charset=utf-8><title>Federalis · Legislative session</title><style>
body{background:#112533;color:#fff4d9;font:16px/1.55 system-ui;margin:3em auto;max-width:1080px;padding:0 18px}h1,h2{font:36px Georgia;color:#f3cf88}h2{font-size:27px}a{color:#efce8e}img,audio,meter{width:100%}select{font:inherit;padding:6px}p{max-width:82ch}button{background:#f1cb84;border:none;padding:10px;margin:0 5px 8px 0;border-radius:5px;cursor:pointer}</style>
<h1>Federalis · Legislative session</h1><a href="Federalis-Session.zip">Play build</a> · <a href="Plugin-utilization.md">Plugin report</a>
<h2>Music by activity</h2><p>Eight seconds per excerpt. Select a cue to hear it with the accompanying arrangement.</p>
${["Writing","Analysis","Floor","Lobbying","Voting"].map((x,i)=>'<button onclick="const a=document.querySelector(\'audio\');a.currentTime='+i*8+';a.play()">'+x+'</button>').join("")}
<audio controls src="Session.wav"></audio>
${stats}
<h2>From proposal to vote</h2>
${["Draft","Review","Lobby","Vote"].map(k=>'<img alt="'+k+'" src="'+k+'1280.png">').join("")}</html>`);
