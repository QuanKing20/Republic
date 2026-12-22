const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname,m=require('./manifest.json'),seen=new Set(),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(m.identity,'civic4302');assert.equal(m.frames.length,7);
for(const [i,f] of m.frames.entries()){
 assert.equal(f.file,'proposals/civic4302'+'abcdefg'[i]+'.webp');
 const b=fs.readFileSync(path.join(root,f.file));assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');
 const w=b.readUInt16LE(26)&16383,h=b.readUInt16LE(28)&16383;assert.equal(w,f.width);assert.equal(h,f.height);assert.equal(w*5,h*4);assert(w>=640&&h>=800);assert.equal(f.upscaled,false);
 const [x,y,cw,ch]=f.crop;assert(x>=0&&y>=0&&x+cw<=f.sourceSize[0]&&y+ch<=f.sourceSize[1]&&cw===w&&ch===h);
 assert(!seen.has(f.sha256));seen.add(f.sha256);
}
console.log('PASS seven distinct native portrait stages and source crop bounds');
