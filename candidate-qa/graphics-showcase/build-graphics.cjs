"use strict";
// Rebuild only this isolated review candidate; the #488 input remains immutable.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const project=path.resolve(__dirname,'..'),base=path.resolve(process.argv[2]||path.join(project,'base-next')),root=path.resolve(process.argv[3]||path.join(project,'game'));
const receiptFile=path.resolve(process.argv[4]||path.join(__dirname,'graphics-provenance.json'));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=(r,p)=>fs.readFileSync(path.join(r,p));
const original=JSON.parse(read(base,'tools/runtime-profile/inventory.json'));
assert.equal(sha(read(base,'tools/runtime-profile/inventory.json')),'188200c4ef96519fdf669e2a9ebfa17f7d5390519de2f75a58ca3dd0f0741ff0','Expected exact #488 batch-four baseline');
const extras=['src/graphics-office.css','src/graphics-people.css','src/graphics-data.css',...['office','people','data'].map(n=>'src/graphics-'+n+'.js').filter(n=>fs.existsSync(path.join(root,n)))];
let html=read(root,'index.html').toString();
for(const file of extras.filter(f=>f.endsWith('.js'))){if(!html.includes('src="'+file+'"'))html=html.replace('</body>', '<script src="'+file+'"></script>\n</body>')}
// The Office wrapper must exist before main.js performs the restored first render.
html=html.replace('<script src="src/graphics-office.js"></script>\n','');
assert(html.includes('<script src="src/main.js"></script>'),'Missing startup script boundary');
html=html.replace('<script src="src/main.js"></script>','<script src="src/graphics-office.js"></script>\n<script src="src/main.js"></script>');
fs.writeFileSync(path.join(root,'index.html'),html);
const allowed=new Set(['index.html',...extras]);
for(const [file,pin] of Object.entries(original)){
  assert.equal(sha(read(base,file)),pin,'Baseline mismatch: '+file);
  if(!allowed.has(file))assert.equal(sha(read(root,file)),pin,'Unexpected edit outside graphics scope: '+file);
}
const entries={};for(const file of [...new Set([...Object.keys(original),...extras])].sort())entries[file]=sha(read(root,file));
const raw=JSON.stringify(entries,null,2)+'\n',inventory=sha(raw);
fs.writeFileSync(path.join(root,'tools/runtime-profile/inventory.json'),raw);
let launch=read(base,'tools/runtime-profile/launch.cjs').toString();
assert.match(launch,/const INVENTORY_SHA="[a-f0-9]{64}"/);
launch=launch.replace(/const INVENTORY_SHA="[a-f0-9]{64}"/,'const INVENTORY_SHA="'+inventory+'"');
// Carry the new visual-comparison option through the existing safe presentation
// allowlist. Storage, worker, arithmetic, host and path rules remain unchanged.
const presentationOptions='look:["dusk","ink","studio","original"],leg:["original","M1","M2","A","B"]';
assert(launch.includes(presentationOptions),'Missing presentation-only query allowlist');
launch=launch.replace(presentationOptions,presentationOptions+',graphics:["off"]');
fs.writeFileSync(path.join(root,'tools/runtime-profile/launch.cjs'),launch);
const changed=[...allowed,'tools/runtime-profile/inventory.json','tools/runtime-profile/launch.cjs'].map(p=>({path:p,before:fs.existsSync(path.join(base,p))?sha(read(base,p)):null,after:sha(read(root,p))}));
const receipt={parent:'6e871cd8dbd857b7923d8dda1092ea380efa86ee',originalSource:'031ea104e7d4d6891da07daece9812a9ae60c662',scope:'Presentation only: Office, Executive, People, Courts, Economy and Energy',baselineInventory:sha(read(base,'tools/runtime-profile/inventory.json')),inventory,launcher:sha(Buffer.from(launch)),inventoryCount:Object.keys(entries).length,assetCount:Object.keys(entries).filter(n=>n.startsWith('assets/')).length,preservedAssetCount:Object.keys(original).filter(n=>n.startsWith('assets/')).length,changed};
fs.writeFileSync(receiptFile,JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify({inventory,files:receipt.inventoryCount,assetsUnchanged:receipt.preservedAssetCount,changed:changed.map(x=>x.path)}));
