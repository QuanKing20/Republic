const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const inv=require('../../desktop-preview/tools/runtime-profile/inventory.json');
const read=f=>fs.readFileSync(__dirname+'/../../'+f,'utf8');
const review=require('../catalog-screen/review.json');
const gallery=vm.runInNewContext(read('tools/catalog-screen/review-data.js')+';catalog');
assert.equal(gallery.length,268);
assert.equal(new Set(review.map(e=>e.id)).size,268);
module.exports=function check(runtime){
assert.equal(runtime.length,268);
for(const [i,entry] of runtime.entries()){
 const g=gallery.find(x=>x.id===entry.i);
 for(const [k,v] of Object.entries(entry))assert.equal(JSON.stringify(g[k]),JSON.stringify(v),entry.i);
 assert.equal(g.id,entry.i);
 assert.equal(g.order,review.find(e=>e.id===entry.i).order);
 assert.equal(g.id,review.find(e=>e.id===entry.i).id);
}
for(const [id,v] of Object.entries(require('./repairs.json'))){
 assert.equal(inv['assets/portraits/'+id+'g.webp'],v.sha256);
 assert.equal(review.find(e=>e.id===id).order[v.band],'g',id);
}
const held=require('./holds.json');assert.equal(held.length,22);
for(const h of held)assert(!Object.values(inv).includes(h.sha256),h.file);
console.log('PASS gallery, age bands, ten approved repair hashes and 22 exclusions');
}
