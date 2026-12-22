const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const source=fs.readFileSync(process.argv[2],'utf8'),ct=vm.createContext({});vm.runInContext(source,ct);const allocate=ct.pw106Allocate;
let seed=106,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),cases=0,classes={empty:0,solePlayer:0,soleOther:0,multiplePlayer:0,multipleNoPlayer:0,zeroWeight:0},maxError=0;
const check=(field,und,player,main)=>{
 const input=JSON.stringify(field),r=allocate(field,und,player,main),r2=allocate(field,und,player,main);
 assert.equal(JSON.stringify(r),JSON.stringify(r2));assert.equal(JSON.stringify(field),input);assert.equal(r.accounting,1);assert.equal(r.f.length,field.length);assert.equal(r.f.reduce((a,x)=>a+x[2],r.und),100);
 const mine=field.findIndex(c=>c.you);assert.equal(r.you,mine<0?0:r.f[mine][2]);let otherIdx=field.map((x,i)=>i).filter(i=>i!==mine);const m=otherIdx.find(i=>field[i]===main);assert.equal(r.opp,m!==undefined?r.f[m][2]:Math.max(0,...otherIdx.map(i=>r.f[i][2])));
 const total=otherIdx.reduce((a,i)=>a+field[i].sh,0),zero=!field.some(x=>x.sh>0);
 const targetUnd=zero?100:Math.round(Math.max(0,Math.min(100,und)));assert.equal(r.und,targetUnd);
 const decided=100-r.und,p=mine<0?0:total===0?decided:Math.min(decided,Math.max(0,decided*player/100));
 for(let [i,x] of r.f.entries()){assert.equal(x[0],field[i].nm);assert.equal(x[1],field[i].p);assert.equal(!!x[3],!!field[i].you);assert(Number.isInteger(x[2])&&x[2]>=0&&x[2]<=100);const quota=i===mine?p:total?(decided-p)*field[i].sh/total:0;const err=Math.abs(x[2]-quota);maxError=Math.max(maxError,err);assert(err<1.000000001)}
 if(!field.length)classes.empty++;else if(field.length===1)classes[mine>=0?'solePlayer':'soleOther']++;else classes[mine>=0?'multiplePlayer':'multipleNoPlayer']++;if(zero)classes.zeroWeight++;cases++;
};
for(let n=0;n<=8;n++)for(let pos=-1;pos<n;pos++)for(let und=0;und<=100;und++)for(let p of [0,2,17.25,50,98,100]){
 let f=Array.from({length:n},(_,i)=>({nm:'C'+i,p:i%2?'R':'D',you:i===pos,sh:i+1}));check(f,und,p,f.find(x=>!x.you))}
for(let x=0;x<25000;x++){let n=Math.floor(rand()*15),pos=Math.floor(rand()*(n+1))-1,f=Array.from({length:n},(_,i)=>({nm:'C'+i,p:i%2?'R':'D',you:i===pos,sh:x%17===0?0:rand()*100}));check(f,rand()*100,rand()*100,f.filter(x=>!x.you).at(-1))}
const r={cases,classes,maxError,sourceSha256:crypto.createHash('sha256').update(source).digest('hex'),pass:true};fs.writeFileSync(process.argv[3],JSON.stringify(r,null,2));console.log(r);
