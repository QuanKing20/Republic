"use strict";
// CH44 candidate: implementation-only optimization of CH32 224-bit math.
// Same constants, ranges, series truncation, rounding and return values as
// tools/qa/ch32/math.cjs. No precision or formula change. QA only.
(function(root){
 const S=1n<<224n,scale=Number(S);
 const HALF_PI=42348585195346540338387124098107435583764847522647170112325361827148n;
 const LN2=18687211020381960287278961438292188228571477255688502128730264377180n;
 const LN10=62077571303695567935298536767992793449646380134047817447223175182856n;
 const fixed=x=>BigInt(x*scale), out=x=>Number(x)/scale;
 const nearest=(x,u)=>(x+(x<0n?-u/2n:u/2n))/u;
 const view=new DataView(new ArrayBuffer(8));
 // Precomputed exact BigInt divisors used by the unchanged series loops.
 const BIG=new Array(160);
 for(let i=0;i<BIG.length;i++)BIG[i]=BigInt(i);
 const TRIG_DIV=new Array(50);
 for(let i=2;i<=49;i++)TRIG_DIV[i]=BigInt(i*(i-1));
 // Exact powers of two (same expressions as the original two(k)).
 const TWO=new Array(1024);
 for(let k=0;k<=1023;k++)TWO[k]=Number(1n<<BigInt(k));
 const TWO_NEG=new Array(1075);
 for(let k=0;k<=1074;k++)TWO_NEG[k]=1/Number(1n<<BigInt(k));
 function two(k){
  if(k>=0)return k<=1023?TWO[k]:Number(1n<<BigInt(k));
  return k>=-1074?TWO_NEG[-k]:1/Number(1n<<BigInt(-k));
 }
 function split(x){
  let k=0;
  if(x<2**-1022){x*=2**54;k=-54}
  view.setFloat64(0,x);
  const h=view.getUint32(0);
  k+=(h>>>20)-1023;
  view.setUint32(0,(h&1048575)|0x3ff00000);
  return [fixed(view.getFloat64(0)),k];
 }
 function trig(x,cosine){
  if(Math.abs(x)>2**60)throw RangeError("trig range");
  if(Math.abs(x)<2**-28)return cosine?1:x;
  const a=fixed(x),n=nearest(a,HALF_PI),r=a-n*HALF_PI;
  const quadrant=Number((n+(cosine?1n:0n))&3n);
  const square=(r*r)>>224n;
  const sq=-square;
  let term=quadrant&1?S:r,sum=term;
  for(let i=quadrant&1?2:3;i<=49;i+=2){
   term=((term*sq)>>224n)/TRIG_DIV[i];
   if(!term)break;
   sum+=term;
  }
  return out(quadrant>=2?-sum:sum);
 }
 function expParts(x){
  const n=nearest(x,LN2),r=x-n*LN2;
  let term=S,sum=S;
  for(let i=1;i<=44;i++){
   term=((term*r)>>224n)/BIG[i];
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
  if(k< -1022)return (out(m)*two(k+1022))*two(-1022);
  if(k>1023)return (out(m)*2)*two(1023);
  return out(m)*two(k);
 }
 function log(x,base10){
  if(x===0)return -Infinity;
  if(x<0)throw RangeError("negative log");
  if(x===Infinity)return x;
  const [m,k]=split(x);
  const z=(m-S)*S/(m+S),z2=(z*z)>>224n;
  let sum=z,t=z;
  for(let i=3;i<=151;i+=2){
   t=(t*z2)>>224n;
   if(!t)break;
   sum+=t/BIG[i];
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
