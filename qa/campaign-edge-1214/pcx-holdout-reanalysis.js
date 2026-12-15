// Pre-fix repro (run on the base commit 6856d2a to see the defect). pcx-holdout input: the three holdout-12000-12011-*.json.gz files from #257 (qa/primary-challenge-1214/), unpacked as holdout/<arm>.gz.
const z=require("zlib"),fs=require("fs");let rows=[];
for(const s of["legislator","strategist","cautious"]){const d=JSON.parse(z.gunzipSync(fs.readFileSync("holdout/"+s+".gz")));for(const c of d)if(c.px==1)for(const y in c.seen){const e=c.seen[y];if(e.inc&&e.pcx)rows.push({s,sd:c.sd,se:c.se,...e})}}
const hit=rows.filter(r=>r.pcx.hit);
console.log("cycles",rows.length,"contested",hit.length,"out values",[...new Set(hit.map(r=>r.out))],"pw",[...new Set(hit.map(r=>r.pw))]);
const lost=r=>r.out=="primary"||r.pw===0;
const W=(k,n)=>{const p=k/n,z=1.96,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return `[${((c-a)/d*100).toFixed(1)}-${((c+a)/d*100).toFixed(1)}]`};
const rep=(name,L)=>{const n=L.length,k=L.filter(lost).length;console.log(name.padEnd(28),"n",String(n).padStart(3),"lost",String(k).padStart(2),(100*k/(n||1)).toFixed(1)+"%",n?W(k,n):"")};
rep("all contested",hit);
for(const s of["legislator","strategist","cautious"])rep(s,hit.filter(r=>r.s==s));
for(const [a,b] of[[0,.4],[.4,.55],[.55,.7],[.7,1]])rep(`ql ${a}-${b}`,hit.filter(r=>r.pcx.ql>=a&&r.pcx.ql<b));
for(const [a,b] of[[0,.15],[.15,.25],[.25,.4],[.4,1]])rep(`p ${a}-${b}`,hit.filter(r=>r.pcx.p>=a&&r.pcx.p<b));
for(const [a,b] of[[0,30],[30,45],[45,60],[60,100]])rep(`approval ${a}-${b}`,hit.filter(r=>r.appr>=a&&r.appr<b));
// legislator only, non-extreme record
const leg=hit.filter(r=>r.s=="legislator");rep("legislator ql<.6",leg.filter(r=>r.pcx.ql<.6));
// share contested by p bands (all cycles)
for(const [a,b] of[[0,.1],[.1,.2],[.2,.35],[.35,1]]){const L=rows.filter(r=>r.pcx.p>=a&&r.pcx.p<b);console.log("p",a,b,"cycles",L.length,"contested",L.filter(r=>r.pcx.hit).length,"mean p",(L.reduce((x,r)=>x+r.pcx.p,0)/L.length).toFixed(3))}
console.log("mean p all",(rows.reduce((x,r)=>x+r.pcx.p,0)/rows.length).toFixed(3),"expected contested share",(rows.reduce((x,r)=>x+r.pcx.p,0)/rows.length*100).toFixed(1)+"%","actual",(100*hit.length/rows.length).toFixed(1)+"%");
// ql distribution mean
console.log("mean ql",(hit.reduce((x,r)=>x+r.pcx.ql,0)/hit.length).toFixed(2));
