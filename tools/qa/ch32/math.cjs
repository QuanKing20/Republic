"use strict";
// Experiment only. No host transcendental operations or runtime lookup tables.
// 224 fractional bits. Constants are nearest integers to pi/2, ln 2, ln 10 times 2^224.
(function(root){
 const S=1n<<224n,scale=Number(S);
 const HALF_PI=42348585195346540338387124098107435583764847522647170112325361827148n;
 const LN2=18687211020381960287278961438292188228571477255688502128730264377180n;
 const LN10=62077571303695567935298536767992793449646380134047817447223175182856n;
 const fixed=x=>BigInt(x*scale), out=x=>Number(x)/scale;
 const mul=(x,y)=>(x*y)>>224n;
 const nearest=(x,u)=>(x+(x<0n?-u/2n:u/2n))/u;
 const view=new DataView(new ArrayBuffer(8));
 // Positive finite input expressed as m*2^k, 1 <= m < 2.
 function split(x){
  let k=0;
  if(x<2**-1022){x*=2**54;k=-54}
  view.setFloat64(0,x);
  const h=view.getUint32(0);
  k+=(h>>>20)-1023;
  view.setUint32(0,(h&1048575)|0x3ff00000);
  return [fixed(view.getFloat64(0)),k];
 }
 function two(k){return k>=0?Number(1n<<BigInt(k)):1/Number(1n<<BigInt(-k))}
 function trig(x,cosine){
  if(Math.abs(x)>2**60)throw RangeError("trig range");
  if(Math.abs(x)<2**-28)return cosine?1:x;
  const a=fixed(x),n=nearest(a,HALF_PI),r=a-n*HALF_PI;
  const quadrant=Number((n+(cosine?1n:0n))&3n);
  const square=-mul(r,r);
  let term=quadrant&1?S:r,sum=term;
  for(let i=quadrant&1?2n:3n;i<=49n;i+=2n){
   term=mul(term,square)/(i*(i-1n));
   if(!term)break;
   sum+=term;
  }
  return out(quadrant>=2?-sum:sum);
 }
 function expParts(x){
  const n=nearest(x,LN2),r=x-n*LN2;
  let term=S,sum=S;
  for(let i=1n;i<=44n;i++){
   term=mul(term,r)/i;
   if(!term)break;
   sum+=term;
  }
  return [sum,Number(n)];
 }
 function exp(x){
  if(x===-Infinity||x< -746)return 0;
  if(x>710)return Infinity;
  if(Math.abs(x)<2**-55)return 1;
  const [m,k]=expParts(fixed(x));
  // Split extreme scale factors so no intermediate power underflows or overflows.
  if(k< -1022)return (out(m)*two(k+1022))*two(-1022);
  if(k>1023)return (out(m)*2)*two(1023);
  return out(m)*two(k);
 }
 function log(x,base10){
  if(x===0)return -Infinity;
  if(x<0)throw RangeError("negative log");
  if(x===Infinity)return x;
  const [m,k]=split(x);
  const z=(m-S)*S/(m+S),z2=mul(z,z);
  let sum=z,t=z;
  for(let i=3n;i<=151n;i+=2n){
   t=mul(t,z2);
   if(!t)break;
   sum+=t/i;
  }
  const natural=BigInt(k)*LN2+2n*sum;
  return out(base10?natural*S/LN10:natural);
 }
 function tanh(x){
  const a=Math.abs(x);
  if(a<2**-28)return x;
  if(a>=20)return x<0?-1:1;
  const [m,k]=expParts(fixed(2*a)),e=m<<BigInt(k);
  const t=out((e-S)*S/(e+S));
  return x<0?-t:t;
 }
 function sqrt(x){
  if(x===0||x===Infinity)return x;
  if(x<0)throw RangeError("negative sqrt");
  const [m,k]=split(x),odd=k&1;
  const a=m<<(224n+BigInt(odd));
  let r=2n*S;
  for(;;){
   const next=(r+a/r)>>1n;
   if(next>=r)return out(r)*two((k-odd)/2);
   r=next;
  }
 }
 const functions={exp,log:x=>log(x,false),log10:x=>log(x,true),sin:x=>trig(x,false),cos:x=>trig(x,true),sqrt,tanh};
 for(const [key,f] of Object.entries(functions)){
  functions[key]=x=>{
   if(typeof x!=="number"||Number.isNaN(x))throw TypeError("numeric input required: "+key);
   return f(x);
  };
 }
 Object.freeze(functions);
 if(typeof module==="object"&&module.exports)module.exports=functions;
 else Object.assign(root.Math,functions);
})(globalThis);
