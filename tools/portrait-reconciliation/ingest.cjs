// Offline crop-only ingestion. First argument contains paired paintings named n0a.png ... n6g.png.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const exec=require('node:child_process').execFileSync;
const [src,out]=process.argv.slice(2),sha=b=>require('crypto').createHash('sha256').update(b).digest('hex');
const pairs=require('./pairs.json');
fs.mkdirSync(out,{recursive:true});
const ledger=path.join(out,'frames.json'),frames=fs.existsSync(ledger)?JSON.parse(fs.readFileSync(ledger)):{};
for(const f of fs.readdirSync(src).filter(f=>/^n[0-6][a-g]\.png$/.test(f)).sort()){
 const file=path.join(src,f),pair=pairs[Number(f[1])],s=f[2];
 if(pair.every(id=>frames[id+s+'.webp']&&fs.existsSync(path.join(out,id+s+'.webp'))))continue;
 const sig=sha(fs.readFileSync(file)),size=exec('magick',['identify','-format','%wx%h',file]).toString();
 assert.equal(size,'1536x1024',f);
 for(const [side,id] of pair.entries()){
  const name=id+s+'.webp',target=path.join(out,name);
  if(fs.existsSync(target)){assert.equal(sha(fs.readFileSync(target)),frames[name].sha256);continue}
  const crop='752x940+'+(8+768*side)+'+0';
  exec('magick',[file,'-crop',crop,'+repage','-strip','-quality','90',target+'.tmp.webp']);
  const b=fs.readFileSync(target+'.tmp.webp');
  frames[name]={sheet:f,sourceHash:sig,sourceSize:size,crop,width:752,height:940,sha256:sha(b),bytes:b.length,upscaled:false};
  fs.writeFileSync(ledger+'.tmp',JSON.stringify(frames,null,2)+'\n');
  fs.renameSync(ledger+'.tmp',ledger);fs.renameSync(target+'.tmp.webp',target);
 }
}
console.log(Object.keys(frames).length,'paintings');
