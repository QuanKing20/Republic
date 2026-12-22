// Run from repository root. The parent, original staged art and finished WebPs are read-only inputs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [parent,source,batch]=process.argv.slice(2);
const read=f=>fs.readFileSync(f),old=f=>read(path.join(parent,f)),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),json=o=>JSON.stringify(o,null,2)+'\n';
const people=require('./cast.json'),ids=people.map(e=>e.i),frames=JSON.parse(read(path.join(batch,'frames.json')));
assert.deepEqual(ids,require('./pairs.json').flat());assert.equal(ids.length,14);
const dir='desktop-preview/',images='assets/portraits/',inv='tools/runtime-profile/inventory.json',launch='tools/runtime-profile/launch.cjs';
const raw=old(inv),pins=JSON.parse(raw),previous=new Set(Object.values(pins)),add={},originals={};
assert.equal(hash(raw),'3c02d9c21bc0c7401138933c76e7f031dc12ec6d401f7177de51a58d8056f013');
for(const part of ['','expansion/']){
 const data=JSON.parse(read(path.join(source,part,'manifest.json')));
 for(const entry of data.identities)for(const image of entry.stages){
  const f=entry.identity+image.stage+'.webp',bytes=read(path.join(source,part,image.file));
  assert.equal(hash(bytes),image.sha256);assert.equal(bytes.length,image.bytes);
  assert(ids.includes(entry.identity)&&!originals[f]);originals[f]=image.sha256;
 }
}
assert.equal(Object.keys(originals).length,77);assert.equal(new Set(Object.values(originals)).size,77);
assert.equal(Object.keys(frames).length,98);
for(const id of ids)for(const s of 'abcdefg'){
 const file=id+s+'.webp',key=images+file,b=read(path.join(batch,file)),m=frames[file];
 assert.equal(m.sha256,hash(b));assert.equal(m.bytes,b.length);assert(!m.upscaled);
 assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');assert.equal(b.readUInt16LE(26)&16383,752);assert.equal(b.readUInt16LE(28)&16383,940);
 assert(!pins[key]&&!previous.has(m.sha256)&&!Object.values(originals).includes(m.sha256));previous.add(m.sha256);
 add[key]=b;
}
const index=images+'index.js',chron='src/pface.js';
add[index]=String(old(index)).replace(/\];\s*$/,','+JSON.stringify(people).slice(1)+';\n');
add[chron]=String(old(chron)).replace('["abcdefg", "','["abcdefg", "'+ids.join(' ')+' ');
for(const [key,b] of Object.entries(add)){
 assert.notEqual(hash(b),pins[key]);
 if(fs.existsSync(dir+key))assert([hash(b),pins[key]].includes(hash(read(dir+key))),key);
 pins[key]=hash(b);
}
const updated=json(Object.fromEntries(Object.keys(pins).sort().map(k=>[k,pins[k]])));
const loader=String(old(launch)).replace(hash(raw),hash(updated));assert(loader.includes(hash(updated)));
for(const [key,b] of Object.entries(add))fs.writeFileSync(dir+key,b);
fs.writeFileSync(dir+inv,updated);fs.writeFileSync(dir+launch,loader);
fs.writeFileSync(__dirname+'/sources.json',json(originals));fs.writeFileSync(__dirname+'/frames.json',json(frames));
console.log('Verified 77 original hashes and installed 98 native paintings');
const verifier=read('candidate-qa/verify-unified.cjs').toString()
 .replace(hash(raw),hash(updated)).replace(hash(old(launch)),hash(loader))
 .replace(/\b1976\b/g,'2074').replace(/\b1804\b/g,'1902').replace(/\b1778\b/g,'1876')
 .replace(/const added=\[.*?\];/,'const added=Object.keys(require("../tools/portrait-reconciliation/frames.json")).map(x=>"assets/portraits/"+x);')
 .replace(/const modified=\[.*?\];/,'const modified=["assets/portraits/index.js","src/pface.js"];')
 .replace('Exact #582','Exact #587');
fs.writeFileSync('candidate-qa/verify-268.cjs',verifier+'\nrequire("../tools/portrait-reconciliation/check.cjs")(root);\n');
