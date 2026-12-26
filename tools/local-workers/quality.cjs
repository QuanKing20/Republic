'use strict';
// This function is serialized to a blank browser page. The model sees only
// image statistics, never filenames, route identity, text or test labels.
async function features({png,variants=false}){
 const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();
 const c=document.createElement('canvas'),scale=Math.min(1,1440/Math.max(img.width,img.height)),w=c.width=Math.max(1,Math.round(img.width*scale)),h=c.height=Math.max(1,Math.round(img.height*scale));
 const g=c.getContext('2d',{willReadFrequently:true});
 function sample(filter){
  g.clearRect(0,0,w,h);g.filter=filter;g.drawImage(img,0,0,w,h);
  const a=g.getImageData(0,0,w,h).data;
  let n=0,s=0,s2=0,d1=0,d4=0,l=0;
  const y=i=>.213*a[i]+.715*a[i+1]+.072*a[i+2];
  for(let j=5;j<h-5;j+=3)for(let x=5;x<w-5;x+=3){
   const k=4*(j*w+x),v=y(k);
   n++;s+=v;s2+=v*v;
   d1+=Math.abs(v-y(k-4));d4+=Math.abs(v-y(k-16));
   l+=Math.abs(2*v-y(k-4)-y(k+4));
  }
  if(!n||s2/n-(s/n)**2<1)return null;
  return [s/n,Math.sqrt(Math.max(0,s2/n-(s/n)**2)),d1/n,d1/(d4||1),l/(d1||1)];
 }
 if(!variants)return sample('none');
 return ['none','blur(1.3px)','blur(2.4px)','contrast(35%)','contrast(55%)','brightness(235%)','brightness(320%)','blur(1.8px)','contrast(45%)','brightness(270%)'].map(sample);
}
function classify(vector,model=require('./quality-model.json')){
 if(!vector)return 'insufficient';
 const distances=model.examples.map(([label,x])=>[label,x.reduce((sum,v,i)=>sum+((v-vector[i])/model.scale[i])**2,0)]).sort((a,b)=>a[1]-b[1]);
 const [best]=distances;
 if(best[1]>6||distances.slice(0,3).some(d=>d[0]!==best[0]))return 'uncertain';
 return best[0];
}
module.exports={features,classify};
