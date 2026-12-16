"use strict";
// Study-only arithmetic kernel. Positive normal inputs and a bounded normal output.
const assert=require("node:assert/strict"),crypto=require("node:crypto");
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const bits=new DataView(new ArrayBuffer(8));
const ln2=0.6931471805599453;
function power(x,y){
 if(!(x>=0&&Number.isFinite(x)&&Number.isFinite(y)))throw RangeError("power domain");
 if(!y||x===1)return 1;
 if(!x&&y>0)return 0;
 if(x<Number.MIN_VALUE*4503599627370496)throw RangeError("non-normal base");
 bits.setFloat64(0,x);
 const hi=bits.getUint32(0);
 let k=(hi>>>20)-1023;
 bits.setUint32(0,(hi&1048575)|0x3ff00000);
 let m=bits.getFloat64(0);
 if(m>1.4142135623730951){m/=2;k++}
 // log(m) = 2 atanh((m-1)/(m+1)), |t| <= 0.172
 const t=(m-1)/(m+1),z=t*t;
 let p=1/25;
 for(let i=23;i>=1;i-=2)p=1/i+z*p;
 const n=Math.round(y*k+2*y*t*p/ln2);
 if(!(n>=-1021&&n<=1022))throw RangeError("output exponent");
 const f=(y*k-n)*ln2+2*y*t*p;
 if(!(Math.abs(f)<0.35))throw RangeError("unstable reduction");
 let a=1;
 for(let i=16;i>=1;i--)a=1+a*f/i;
 bits.setUint32(0,(n+1023)<<20);bits.setUint32(4,0);
 return a*bits.getFloat64(0);
}
// Same small-array schedule as CH12, explicitly bounded. Compatibility probe only.
function schedule(xs,cmp){
 const a=xs.slice();
 if(a.length<2)return a;
 assert(a.length<64);
 const desc=cmp(a[1],a[0])<0;
 let n=2;
 while(n<a.length&&(cmp(a[n],a[n-1])<0)===desc)n++;
 if(desc)a.splice(0,n,...a.slice(0,n).reverse());
 for(let i=n;i<a.length;i++){
  const x=a[i];let l=0,r=i;
  while(l<r){const mid=(l+r)>>1;if(cmp(x,a[mid])<0)r=mid;else l=mid+1}
  a.splice(i,1);a.splice(l,0,x);
 }
 return a;
}
// Domain-separated counter draws. Rejection prevents modulo bias. No ambient RNG.
function ticket(key,total){
 if(!Number.isSafeInteger(total)||total<1||total>2**32)throw RangeError("ticket sum");
 const limit=Math.floor(2**32/total)*total;
 for(let counter=0;counter<64;counter++){
  const word=parseInt(hash(JSON.stringify([...key,counter])).slice(0,8),16);
  if(word<limit)return word%total;
 }
 throw Error("counter exhausted");
}
function select(xs,count,key,weight){
 const list=Array.from(xs,x=>({x,w:weight(x)}));
 const ids=new Set();
 for(const {x,w} of list){
  assert(typeof x.id==="string"&&x.id.length&&!ids.has(x.id),"invalid ID");
  ids.add(x.id);assert(Number.isSafeInteger(w)&&w>=0,"invalid weight");
 }
 list.sort((a,b)=>a.x.id<b.x.id?-1:a.x.id>b.x.id?1:0);
 const picks=[];
 for(let i=0;i<count&&list.length;i++){
  let target=ticket([...key,i],list.reduce((n,v)=>n+v.w,0));
  const j=list.findIndex(v=>(target-=v.w)<0);
  picks.push(list.splice(j,1)[0].x);
 }
 return picks;
}
const rules=Object.freeze(["native","schedule","weighted","portable"]);
function choice(rule,seed){
 assert(rules.includes(rule)&&rule!=="native"&&Number.isSafeInteger(seed));
 return {
  press(xs,q,rnd){
   if(rule==="schedule")return schedule(xs,(a,b)=>b.skep*rnd()-a.skep*rnd())[0];
   return select(xs,1,["lottery1",seed,"press",q],j=>Math.round(j.skep*100))[0];
  },
  shift(xs,q,l,id,ag,rnd){
   if(rule==="schedule")return schedule(xs,()=>rnd()-.5).slice(0,2);
   assert(Number.isSafeInteger(id));
   return select(xs,2,["lottery1",seed,"staff",q,l,id,ag],()=>1);
  }
 };
}
module.exports={rules,power,hash,choice,select,ticket,schedule};
