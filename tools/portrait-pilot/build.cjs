// Run from repository root with an unmodified #575 worktree and reviewed staging directory.
// Materialize a draft candidate only after validating the complete set.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const [parent,staged]=process.argv.slice(2),root='desktop-preview/',prof='tools/runtime-profile/',inv=prof+'inventory.json';
const read=f=>fs.readFileSync(path.join(parent,'desktop-preview',f));
const json=o=>JSON.stringify(o,null,2)+'\n';
const inventory=read(inv),files=JSON.parse(inventory),oldHashes=new Set(Object.values(files));
assert.equal(files && Object.keys(files).length,1814);
assert.equal(sha(inventory),'f058709442478f97310fb7d76a5057d4875b73577964cdfe470080e8e4ddaaf8');
const meta=require('./cast.json'),manifest=JSON.parse(fs.readFileSync(path.join(staged,'imports.json')));
assert.equal(meta.length,20);
const ids=meta.map(e=>e.i),arts='assets/portraits/',add={};
for(let [i,id] of ids.entries()){
 assert.equal(id,'pilot'+(3001+i));
 for(const stage of 'abcdefg'){
  let name=id+stage+'.webp',b=fs.readFileSync(path.join(staged,name)),f=manifest[name];
  assert.equal(f.id,id);assert.equal(f.stage,stage);assert.equal(f.sha256,sha(b));assert.equal(f.upscaled,false);
  assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);
  assert(f.width>=640&&f.height>=800&&f.width*5===f.height*4);
  assert(!oldHashes.has(f.sha256)&&!files[arts+name],name);oldHashes.add(f.sha256);add[arts+name]=b;
 }
}
const catalog=arts+'index.js',source=String(read(catalog)),chronology='src/pface.js';
assert(source.trimEnd().endsWith('];'));
add[catalog]=source.replace(/\];\s*$/,','+JSON.stringify(meta).slice(1)+';\n');
const c=String(read(chronology));assert.equal(c.split('["abcdefg", "').length,2);
add[chronology]=c.replace('["abcdefg", "','["abcdefg", "'+ids.join(' ')+' ');
const previous=fs.existsSync(__dirname+"/manifest.json")?require("./manifest.json"):{};
const css="src/ch138-report-refinement.css";
add[css]=String(read(css)).replace("border-left:2px solid #b29a65","border-left:3px solid #b29a65");
assert.notEqual(sha(add[css]),files[css]);
for(const [name,data] of Object.entries(add)){
 const file=root+name;
 if(fs.existsSync(file))assert([sha(data),files[name],previous[path.basename(name)]?.sha256].includes(sha(fs.readFileSync(file))),file);
 files[name]=sha(data);
}
const raw=json(Object.fromEntries(Object.entries(files).sort(([a],[b])=>a<b?-1:a>b?1:0)));
const launcher=String(read(prof+'launch.cjs')).replace(sha(inventory),sha(raw));assert(launcher.includes(sha(raw)));
for(const [name,data] of Object.entries(add))fs.writeFileSync(root+name,data);
fs.writeFileSync(root+inv,raw);fs.writeFileSync(root+prof+'launch.cjs',launcher);
fs.writeFileSync(__dirname+'/manifest.json',json(Object.fromEntries(Object.keys(manifest).sort().map(k=>[k,manifest[k]]))));
const qa='candidate-qa/';
const old=f=>fs.readFileSync(path.join(parent,qa,f),'utf8');
const list=JSON.stringify(ids).slice(1,-1);
for(const f of fs.readdirSync(qa).filter(f=>/^studio-2047-.*\.cjs$/.test(f)||/^portrait-ranking-2047-.*\.cjs$/.test(f))){
 const content=old(f).replace(/\b231\b/g,'251').replace(/\b1617\b/g,'1757').replace('"studio2043"])','"studio2043",'+list+'])');
 fs.writeFileSync(qa+f,f==="studio-2047-generations-browser.cjs"?content.replace("  await p.evaluate(()=>{startFresh();ngPid",'  await require("../tools/portrait-pilot/timeline.cjs")(p);\n  await p.evaluate(()=>{startFresh();ngPid'):content);
}
const verifier=old('verify-ch139-combined.cjs')
 .replace('CH139 combined verifier, parent #574','Portrait pilot, parent #575')
 .replace(sha(inventory),sha(raw)).replace(sha(read(prof+'launch.cjs')),sha(launcher))
 .replace(/\b1814\b/g,'1954').replace(/\b1643\b/g,'1783')
 .replace(/const added=\[.*?\];/,'const added=Object.keys(require("../tools/portrait-pilot/manifest.json")).map(n=>"assets/portraits/"+n);')
 .replace('Exact #574','Exact #575');
fs.writeFileSync(qa+'verify-portrait-pilot.cjs',verifier+'\nrequire("../tools/portrait-pilot/verify.cjs")(root);\n');
