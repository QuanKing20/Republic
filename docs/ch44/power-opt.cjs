"use strict";
// CH44 candidate: bounded memoization wrapper for the unchanged CH23 power().
// Returns the identical Number for identical numeric inputs. Fast-path values
// that distinguish -0/+0 or are cheap (x===0, y===0, x===1) bypass the cache.
// Failed calls are never cached. Evicts one oldest entry when at capacity.
module.exports=function wrapPower(power,limit){
 if(!Number.isInteger(limit)||limit<0||limit>4096)throw RangeError("power cache capacity");
 const table=new Map(),stats={calls:0,hits:0,misses:0,evicted:0,clears:0,peak:0,size:0};
 function evictOne(){
  const y0=table.keys().next().value,set0=table.get(y0);
  const x0=set0.keys().next().value;
  set0.delete(x0);stats.evicted++;stats.size--;
  if(!set0.size){table.delete(y0);stats.clears++}
  return y0;
 }
 function fn(x,y){
  stats.calls++;
  if(!limit||x===0||y===0||x===1||!Number.isFinite(x)||!Number.isFinite(y))return power(x,y);
  const byY=table.get(y);
  if(byY!==undefined){
   const hit=byY.get(x);
   if(hit!==undefined){stats.hits++;return hit}
  }
  const result=power(x,y);
  stats.misses++;
  let m=byY;
  if(m===undefined){m=new Map();table.set(y,m)}
  while(stats.size>=limit)evictOne();
  // An eviction can remove the current bucket entirely if it was the oldest;
  // re-create it in that case so the entry is stored under y.
  m=table.get(y);
  if(m===undefined){m=new Map();table.set(y,m)}
  if(!m.has(x))stats.size++;
  m.set(x,result);
  if(stats.size>stats.peak)stats.peak=stats.size;
  return result;
 }
 return {fn,stats};
};
