// The CH132–134 checks pin the unmodified source. Run those against #579,
// then prove that the candidate promotes exactly the six reviewed files.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
assert(process.argv[2]&&process.argv[3]);
const root=path.resolve(process.argv[2]),parent=path.resolve(process.argv[3]);
const read=p=>fs.readFileSync(path.join(root,p)),sha=b=>createHash('sha256').update(b).digest('hex');
const inv=JSON.parse(read('tools/runtime-profile/inventory.json')),ids=new Set();
for(const group of ['ch132-age-corrections','ch133-age-corrections','ch134-age-correction']){
 const dir=path.resolve(__dirname,'../combined',group);
 execFileSync(process.execPath,[path.join(dir,'verify.cjs'),parent],{stdio:'inherit'});
 for(const a of require(path.join(dir,'manifest.json')).proposals){
  const key=a.target.replace(/^desktop-preview\//,''),bytes=read(key);
  assert.equal(sha(bytes),a.sha256,key);
  assert.equal(inv[key],a.sha256,key);
  assert.equal(bytes.length,a.bytes);
  assert.equal(bytes.readUInt16LE(26)&16383,a.width);
  assert.equal(bytes.readUInt16LE(28)&16383,a.height);
  assert.equal(sha(read(a.reference)),a.reference_sha256,a.reference);
  assert.equal(Object.values(inv).filter(x=>x===a.sha256).length,1);
  ids.add(key);
 }
}
assert.equal(ids.size,6);console.log('PASS candidate matches all six reviewed promotions')
