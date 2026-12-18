"use strict";
// CH44 candidate bounded cache: exact same key domain and numeric return values
// as docs/ch33/cache.cjs. Differences: one Map.get per hit and FIFO eviction of
// the oldest entry instead of clearing the whole table. Bounded to limit entries.
module.exports=function install(math,limit){
 if(!Number.isInteger(limit)||limit<0||limit>4096)throw RangeError("cache capacity");
 const stats={};
 for(const key of ["exp","log","log10","sin","cos","sqrt","tanh"]){
  const f=math[key],table=new Map();
  const s=stats[key]={calls:0,hits:0,evicted:0,clears:0,fifoDeletes:0,peak:0};
  math[key]=x=>{
   s.calls++;
   if(!limit||x===0)return f(x);
   const hit=table.get(x);
   if(hit!==undefined){s.hits++;return hit}
   const y=f(x);
   if(table.size===limit){table.delete(table.keys().next().value);s.evicted++;s.fifoDeletes++}
   table.set(x,y);
   if(table.size>s.peak)s.peak=table.size;
   return y;
  };
 }
 return stats;
};
