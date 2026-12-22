// Offline crop-only import of paired full-resolution source sheets.
// node ingest.cjs <source directory> <staging directory> [a0 ...]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const exec=require('node:child_process').execFileSync;
const [src,out,...keys]=process.argv.slice(2);
const only=process.env.PORTRAIT_RETRY;
if(only&&(!/^pilot30(0[1-9]|1[0-9]|20)[a-g]\.webp$/.test(only)||keys.length!==1||keys[0]!==only[9]+Math.floor((Number(only.slice(5,9))-3001)/2)))throw Error("Provide the exact retry filename and paired sheet key");
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const save=(file,obj)=>{fs.writeFileSync(file+'.tmp',JSON.stringify(obj,null,2)+'\n');fs.renameSync(file+'.tmp',file)};
if(!src||!out)throw Error("Expected source and staging directories");
fs.mkdirSync(out,{recursive:true});
const ledger=path.join(out,'imports.json');
const imports=fs.existsSync(ledger)?read(ledger):{};
const magick=(bin,...args)=>process.platform==='win32'?exec('magick',[bin,...args]):exec(bin,args);
for(const key of keys.length?keys:fs.readdirSync(src).filter(x=>/^[a-g]\d\.png$/.test(x)).map(x=>x.slice(0,2))){
 if(!/^[a-g]\d$/.test(key))throw Error('Bad key');
 const source=path.join(src,key+'.png'),sourceHash=sha(source);
 const [w,h]=String(magick('identify','-format','%w %h',source)).split(' ').map(Number);
 if(w/h<1.3||w/h>1.7)throw Error('Unexpected sheet aspect '+key);
 const width=Math.floor(Math.min(w/2-16,h*.8)/4)*4,height=width*5/4;
 if(width<640)throw Error('No upscaling '+key);
 for(let side=0;side<2;side++){
  const id='pilot'+(3001+2*Number(key[1])+side),name=id+key[0]+'.webp',file=path.join(out,name);
  if(only&&only!==name)continue;
  if(fs.existsSync(file)){
   if(imports[name]?.sourceHash===sourceHash&&imports[name].sha256===sha(file))continue;
   throw Error('Staged file differs. Move the disputed stage to review before retrying '+name)
  }
  const x=Math.round(w*(side?.75:.25)-width/2),y=0;
  const crop=width+'x'+height+'+'+x+'+'+y;
  magick('convert',source,'-crop',crop,'+repage','-strip','-quality','90',file+'.tmp.webp');
  fs.renameSync(file+'.tmp.webp',file);
  imports[name]={id,stage:key[0],source:key,sourceHash,sourceSize:[w,h],crop,width,height,upscaled:false,sha256:sha(file)};
  save(ledger,imports);
 }
}
console.log(Object.keys(imports).length,'staged frames');
