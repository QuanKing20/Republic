// Automated review flags. A low score cannot establish identity or age.
const fs=require('node:fs'),path=require('node:path'),exec=require('node:child_process').execFileSync;
const [dir,report]=process.argv.slice(2);
const names=fs.readdirSync(dir).filter(n=>/^pilot30\d\d[a-g]\.webp$/.test(n)).sort();
const stats=[],flags=[],thumbs=[];
for(const name of names){
 const p=exec('magick',[path.join(dir,name),'-colorspace','Gray','-resize','48x60!','-depth','8','gray:-']);
 if(p.length!==2880)throw Error(name);
 const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
 const light=mean(p),delta=[],center=[];
 for(let y=4;y<38;y++)for(let x=3;x<45;x++){
  const i=48*y+x,v=Math.abs(p[i]-p[i-1])+Math.abs(p[i]-p[i-48]);
  delta.push(v);center.push(x*v);
 }
 const x=mean(center)/mean(delta)/48,detail=mean(delta);
 const row={name,light,detail,x};
 if(light<30||light>218||detail<5||!(x>.32&&x<.68))flags.push([name,'framing or exposure']);
 for(let j=0;j<thumbs.length;j++){
  const q=thumbs[j],other=names[j],related=other.slice(0,-6)===name.slice(0,-6);
  let diff=0;
  for(let k=0;k<p.length;k++)diff+=Math.abs(p[k]-q[k]);
  diff/=p.length;
  if(diff<(related?3:9))flags.push([name,other,'near duplicate',diff]);
  if(related&&Math.abs(light-stats[j].light)>38)flags.push([name,other,'brightness shift']);
 }
 thumbs.push(p);stats.push(row);
}
fs.writeFileSync(report,JSON.stringify({stats,flags},(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,2)+'\n');
console.log(names.length,'portraits',flags.length,'review flags',flags.slice(0,10));
