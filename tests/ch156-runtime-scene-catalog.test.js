"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path");
const {assertDependencies,snapshot}=require("../desktop-preview/tools/runtime-profile/launch.cjs");
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
const bytes=Buffer.from("test scene");
const entry={file:"people-hall.webp",bytes:bytes.length,sha256:sha(bytes)};
const fixture=(meta=entry,asset=bytes)=>new Map([
 ["/index.html",{bytes:Buffer.from('<script src="assets/scenes/index.js"></script>')}],
 ["/assets/scenes/index.js",{bytes:Buffer.from("const SCENE_PAINT = "+JSON.stringify({"people-hall":meta})+";")}],
 ...(asset?[["/assets/scenes/people-hall.webp",{bytes:asset}]]:[])
]);
test("dynamic scene catalog assets must be allowlisted even when not directly linked by HTML or CSS",()=>{
 assert.throws(()=>assertDependencies(fixture(entry,null)),/Unlisted assets\/scenes\/index.js dependency: \/assets\/scenes\/people-hall.webp/);
 assert.doesNotThrow(()=>assertDependencies(fixture()));
});
test("catalog rejects wrong scene bytes and invalid catalog paths",()=>{
 assert.throws(()=>assertDependencies(fixture(entry,Buffer.from("bad"))),/byte size mismatch/);
 assert.throws(()=>assertDependencies(fixture(entry,Buffer.alloc(bytes.length))),/hash mismatch/);
 assert.throws(()=>assertDependencies(fixture({...entry,file:"../people-hall.webp"})),/Invalid scene catalog entry/);
});
test("committed launcher validates every catalog photo and both recovered resources",()=>{
 const root=path.resolve(__dirname,"../desktop-preview"),prof=root+"/tools/runtime-profile";
 const inv=JSON.parse(fs.readFileSync(prof+"/inventory.json","utf8"));
 for(const name of ["src/ch151-focus.css","src/ch151-focus.js","src/storylines.js","assets/scenes/people-hall.webp","assets/scenes/situation-room.webp"])assert.equal(sha(fs.readFileSync(root+"/"+name)),inv[name],name);
 const receipt=snapshot(root,prof).receipt;assert.equal(receipt.files,Object.keys(inv).length);
});
