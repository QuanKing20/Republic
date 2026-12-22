// Refresh only the left portrait in two reviewed middle-age sheets.
// Use a staging folder. Retain the untouched paired sitter's original hash.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const exec=require('node:child_process').execFileSync;
const [src,out]=process.argv.slice(2),sha=b=>require('crypto').createHash('sha256').update(b).digest('hex');
const ledger=path.join(out,'frames.json'),frames=JSON.parse(fs.readFileSync(ledger));
for(const i of [2,3]){
 const name=require('./pairs.json')[i][0]+'d.webp',target=path.join(out,name),m=frames[name];
 const sheet='fix'+i+'.png',file=path.join(src,sheet);
 assert.equal(exec('magick',['identify','-format','%wx%h',file]).toString(),'1536x1024');
 assert.equal(sha(fs.readFileSync(target)),m.sha256);
 assert.equal(m.crop,'752x940+8+0');
 if(m.sheet===sheet){assert.equal(m.sourceHash,sha(fs.readFileSync(file)));continue}
 exec('magick',[file,'-crop',m.crop,'+repage','-strip','-quality','90',target+'.tmp.webp']);
 const b=fs.readFileSync(target+'.tmp.webp');
 frames[name]={...m,previous:m.sha256,sheet,sourceHash:sha(fs.readFileSync(file)),sha256:sha(b),bytes:b.length};
 fs.renameSync(target+'.tmp.webp',target);
 fs.writeFileSync(ledger+'.tmp',JSON.stringify(frames,null,2)+'\n');fs.renameSync(ledger+'.tmp',ledger);
}
