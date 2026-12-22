const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
module.exports=function check(root){
 const read=f=>fs.readFileSync(path.join(root,f));
 const pins=JSON.parse(read('tools/runtime-profile/inventory.json'));
 const sources=require('./sources.json'),review=require('./source-review.json'),approved=require('./final-review.json');
 const frames=require('./frames.json'),pairs=require('./pairs.json'),cast=require('./cast.json');
 assert.deepEqual(cast.map(e=>e.i),pairs.flat());
 assert.equal(pairs.length,7);assert.equal(new Set(pairs.flat()).size,14);
 assert.equal(Object.keys(sources).length,77);assert.equal(Object.keys(review).length,77);
 const counts={pass:0,advisory:0,hold:0,reject:0};
 for(const [name,digest] of Object.entries(sources)){
  assert.equal(review[name].sha256,digest);counts[review[name].verdict]++;
  assert(review[name].reason.trim().length>0);
  assert(!Object.values(pins).includes(digest),name);
 }
 assert.deepEqual(counts,{pass:18,advisory:21,hold:35,reject:3});
 assert.equal(Object.keys(frames).length,98);assert.equal(Object.keys(approved).length,98);
 const sheets=new Map();
 for(const [i,id] of pairs.flat().entries()){
  for(const s of 'abcdefg'){
   const name=id+s+'.webp',f=frames[name],target='assets/portraits/'+name,b=read(target);
   const retouch=s==='d'&&[4,6].includes(i);
   assert.equal(f.sheet,retouch?'fix'+(i/2)+'.png':'n'+Math.floor(i/2)+s+'.png');
   if(retouch)assert.match(f.previous,/^[0-9a-f]{64}$/);
   assert.equal(f.sourceSize,'1536x1024');assert.equal(f.crop,'752x940+'+(8+768*(i%2))+'+0');
   assert.match(f.sourceHash,/^[0-9a-f]{64}$/);assert.equal(f.upscaled,false);
   if(sheets.has(f.sourceHash))assert.equal(sheets.get(f.sourceHash),f.sheet);
   sheets.set(f.sourceHash,f.sheet);
   assert.equal(f.sha256,hash(b));assert.equal(b.length,f.bytes);
   assert.equal(pins[target],f.sha256);assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');
   assert.equal(f.width,752);assert.equal(f.height,940);
   assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);
   assert.equal(approved[name].sha256,f.sha256);
   assert(['pass','advisory'].includes(approved[name].verdict),name);
   assert.equal(Boolean(sources[name]),id.startsWith('studio'));
  }
 }
 console.log('PASS 77 reviewed source hashes excluded, 98 reviewed native paintings in 14 complete families');
};
