const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(process.argv[2]),parent=path.resolve(process.argv[3]),h=b=>crypto.createHash("sha256").update(b).digest("hex"),read=(root,p)=>fs.readFileSync(path.join(root,p));
const key="tools/runtime-profile/inventory.json",raw=read(root,key),prev=JSON.parse(read(parent,key)),inv=JSON.parse(raw);
assert.equal(h(raw),"05e02e35d19002cbaa9e9152ec874af4e59a0e5f543471087ad35d8dc793cba9");
const launch=read(root,"tools/runtime-profile/launch.cjs");assert.equal(h(launch),"a86085db307cfeba63b388f0b81e59877bf28aa040cfdbdc0033a0a959b76123");assert(launch.toString().includes(h(raw)));
assert.equal(Object.keys(inv).length,2083);assert.deepEqual(Object.keys(inv).filter(k=>!prev[k]),["src/ch144-refinement.css"]);assert.deepEqual(Object.keys(prev).filter(k=>prev[k]!==inv[k]),["index.html"]);
for(const [k,v] of Object.entries(inv))assert.equal(h(read(root,k)),v,k);
console.log("PASS exact #598 runtime parent comparison: CSS and link only, 2083 verified byte pins");
