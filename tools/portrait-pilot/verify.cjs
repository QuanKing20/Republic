const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('crypto').createHash('sha256').update(b).digest('hex');
module.exports=function verify(root){
 const data=require('./manifest.json'),people=require('./cast.json');
 const pins=JSON.parse(fs.readFileSync(path.join(root,'tools/runtime-profile/inventory.json')));
 const seen=new Set(),sources=new Map();
 assert.equal(people.length,20);assert.equal(Object.keys(data).length,140);
 for(const [i,e] of people.entries()){
  assert.equal(e.i,'pilot'+(3001+i));assert.equal(e.n,7);
  for(const stage of 'abcdefg'){
   const name=e.i+stage+'.webp',m=data[name],file='assets/portraits/'+name;
   const b=fs.readFileSync(path.join(root,file));
   assert.equal(m.id,e.i);assert.equal(m.stage,stage);
   assert.equal(sha(b),m.sha256);assert.equal(m.sha256,pins[file]);
   assert(!seen.has(m.sha256));seen.add(m.sha256);
   assert.equal(Object.values(pins).filter(x=>x===m.sha256).length,1);
   assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');
   assert.equal(b.readUInt16LE(26)&16383,m.width);assert.equal(b.readUInt16LE(28)&16383,m.height);
   assert(m.width>=640&&m.height>=800&&m.width*5===m.height*4);
   assert.equal(m.upscaled,false);assert.match(m.sourceHash,/^[a-f0-9]{64}$/);
   const [w,h]=m.sourceSize;
   const x=Math.round(w*(i%2?.75:.25)-m.width/2);
   assert.equal(m.crop,m.width+'x'+m.height+'+'+x+'+0');
   assert(x>=0&&x+m.width<=w&&m.height<=h);
   assert.equal(m.source,stage+Math.floor(i/2));
   if(sources.has(m.sourceHash))assert.equal(sources.get(m.sourceHash),m.source);
   sources.set(m.sourceHash,m.source);
  }
 }
 console.log('PASS 20 complete identities, 140 native stages, distinct hashes, crop bounds and source records');
}
