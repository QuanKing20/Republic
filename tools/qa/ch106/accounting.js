// CH106: deterministic sample accounting, versioned per newly recorded poll.
function pw106On(){return typeof document!=="undefined"&&document.documentElement.dataset.ch106==="1"}
function pw106Allocate(field,undecided,playerAmongDecided,main){
 const n=field.length,weights=field.map(c=>Number.isFinite(c.sh)&&c.sh>0?c.sh:0),mine=field.findIndex(c=>c.you);
 const other=weights.map((v,i)=>i===mine?0:v),total=other.reduce((a,b)=>a+b,0);
 let und=Math.round(Math.min(100,Math.max(0,Number.isFinite(undecided)?undecided:100)));
 if(!n||!weights.some(x=>x>0))und=100;
 const decided=100-und,player=mine<0?0:total===0?decided:Math.min(decided,Math.max(0,decided*(Number.isFinite(playerAmongDecided)?playerAmongDecided:0)/100));
 const quotas=weights.map((v,i)=>i===mine?player:total?(decided-player)*v/total:0);
 const shares=quotas.map(Math.floor),order=quotas.map((v,i)=>({i,r:v-shares[i]})).sort((a,b)=>b.r-a.r||a.i-b.i);
 const remainder=decided-shares.reduce((a,b)=>a+b,0);
 if(remainder<0||remainder>n)throw new Error("poll accounting remainder");
 for(let i=0;i<remainder;i++)shares[order[i].i]++;
 const f=field.map((c,i)=>c.you?[c.nm,c.p,shares[i],1]:[c.nm,c.p,shares[i]]);
 const opponents=field.map((c,i)=>i).filter(i=>i!==mine&&!field[i].you);
 let opp=opponents.find(i=>field[i]===main);
 if(opp===undefined)opp=opponents.sort((a,b)=>shares[b]-shares[a]||a-b)[0];
 return{accounting:1,f,you:mine<0?0:shares[mine],opp:opp===undefined?0:shares[opp],und};
}
function pw106Total(x){return Array.isArray(x?.f)&&Number.isFinite(x.und)&&x.f.every(c=>Number.isFinite(c[2]))?x.f.reduce((a,c)=>a+c[2],x.und):null}
function pw106Contest(x){
 return Array.isArray(x?.f)&&x.f.length>1&&x.f.filter(c=>!!c[3]).length===1&&x.f.some(c=>!!c[3]&&c[2]===x.you)&&x.f.some(c=>!c[3]&&c[2]===x.opp)&&pw106Total(x)===100;
}
