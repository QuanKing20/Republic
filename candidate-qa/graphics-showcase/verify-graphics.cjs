"use strict";
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'desktop-preview'),receipt=JSON.parse(fs.readFileSync(path.join(__dirname,'graphics-provenance.json')));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function read(name){assert(!path.isAbsolute(name)&&!name.includes('\\')&&!name.split('/').some(x=>!x||x==='.'||x==='..'));let p=root;for(const x of name.split('/')){p=path.join(p,x);assert(!fs.lstatSync(p).isSymbolicLink(),'Symlink: '+name)}return fs.readFileSync(p)}
const raw=read('tools/runtime-profile/inventory.json');assert.equal(sha(raw),receipt.inventory,'Candidate inventory mismatch');const entries=JSON.parse(raw);
assert.equal(Object.keys(entries).length,receipt.inventoryCount);
for(const [name,pin] of Object.entries(entries))assert.equal(sha(read(name)),pin,'Source or asset mismatch: '+name);
const launch=read('tools/runtime-profile/launch.cjs');assert.equal(sha(launch),receipt.launcher);assert.ok(launch.toString().includes('const INVENTORY_SHA="'+receipt.inventory+'"'),'Launcher pin mismatch');
assert.equal(Object.keys(entries).filter(p=>p.startsWith('assets/')).length,receipt.assetCount);
for(const file of receipt.changed)assert.equal(sha(read(file.path)),file.after,'Published source mismatch: '+file.path);
assert.equal(receipt.assetCount,receipt.preservedAssetCount);
console.log('PASS '+receipt.inventoryCount+' runtime digests; '+receipt.assetCount+' unchanged assets; launcher and '+receipt.changed.length+' graphics paths.');
