const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=__dirname, data=require('./manifest.json'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(data.frames.length,5);const seen=new Set();
for(const f of data.frames){
 const b=fs.readFileSync(path.join(root,'proposals',f.stage+'.webp'));
 assert.equal(hash(b),f.sha256);assert.equal(b.length,f.bytes);assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');
 const w=b.readUInt16LE(26)&16383,h=b.readUInt16LE(28)&16383;assert.equal(w,f.width);assert.equal(h,f.height);assert.equal(w*5,h*4);assert(!f.upscaled);
 const [x,y,cw,ch]=f.crop;assert(x>=0&&y>=0&&x+cw<=f.sourceSize[0]&&y+ch<=f.sourceSize[1]&&cw===w&&ch===h);
 assert(!seen.has(f.sha256));seen.add(f.sha256);assert.notEqual(f.sha256,f.priorSha256);
 for(const ref of f.references)assert.match(ref.sha256,/^[0-9a-f]{64}$/);
}
console.log('PASS 5 staged repairs: native VP8 dimensions, source crop bounds, byte pins, unique hashes');
