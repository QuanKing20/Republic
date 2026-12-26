'use strict';
const assert=require('node:assert/strict');
const {propose,improved,routes}=require('../tools/local-workers/sweep.cjs');
const clean=[1440,1280].flatMap(width=>routes.map(route=>({width,route,count:0,controls:8,overflow:0,active:1,clipped:[]})));
const before=structuredClone(clean);
before[0].count=1;
before[0].clipped=[{selector:'button.important',x:25,y:0}];
assert.match(propose(before),/Office.*button\.important/);
assert.ok(improved(before,clean));
assert.ok(!improved(clean,clean));
assert.ok(!improved(before,clean.slice(1)));
for(const patch of [{active:0},{overflow:5},{controls:7},{count:1},{route:'Office'}]){
 const after=structuredClone(clean);Object.assign(after[3],patch);
 assert.equal(improved(before,after),false);
}
for(const selector of ['button.x{}','button.a:has(*)','button.e}body{display:none','button.x,html']){
 before[0].clipped[0].selector=selector;assert.equal(propose(before),'');
}
console.log('PASS CSS selector constraints, coverage, improvement, navigation and regression checks');
