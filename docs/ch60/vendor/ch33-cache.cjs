"use strict";
// Self-contained for the isolated browser realm. Never share entries across loads.
module.exports=function install(math,limit){
 if(!Number.isInteger(limit)||limit<0||limit>4096)throw RangeError("cache capacity");
 const stats={};
 for(const key of ["exp","log","log10","sin","cos","sqrt","tanh"]){
  const f=math[key],table=new Map();
  const s=stats[key]={calls:0,hits:0,evicted:0,peak:0};
  math[key]=x=>{
   s.calls++;
   // Map treats -0 and +0 as equal. Neither can enter the cache.
   if(!limit||x===0)return f(x);
   if(table.has(x)){s.hits++;return table.get(x)}
   const y=f(x);
   if(table.size===limit){s.evicted+=table.size;table.clear()}
   table.set(x,y);
   if(table.size>s.peak)s.peak=table.size;
   return y;
  };
 }
 return stats;
};
