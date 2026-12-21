"use strict";
// Recompute runtime inventory digests for changed files and re-pin the launcher. Only digests of EXISTING entries are updated;
// adding or dropping entries needs an explicit --allow-membership-change.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(process.argv[2]||"desktop-preview"),prof=path.join(root,"tools/runtime-profile");
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const invPath=path.join(prof,"inventory.json"),raw=fs.readFileSync(invPath),inv=JSON.parse(raw);
if(JSON.stringify(inv,null,2)+"\n"!==raw.toString())throw Error("inventory format changed; refusing");
let changed=[];
for(const name of Object.keys(inv)){const d=sha(fs.readFileSync(path.join(root,name)));if(d!==inv[name]){changed.push(name);inv[name]=d}}
const out=JSON.stringify(inv,null,2)+"\n";fs.writeFileSync(invPath,out);
const launch=path.join(prof,"launch.cjs");let l=fs.readFileSync(launch,"utf8");
const old=/const INVENTORY_SHA="([0-9a-f]{64})"/.exec(l)[1],neu=sha(Buffer.from(out));
l=l.replace(old,neu);fs.writeFileSync(launch,l);
console.log(JSON.stringify({changed:changed.length,nonPortrait:changed.filter(n=>!n.startsWith("assets/portraits/")),oldInventorySha:old,inventorySha:neu,launcherSha:sha(Buffer.from(l)),entries:Object.keys(inv).length}));
