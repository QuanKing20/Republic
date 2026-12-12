"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path"), os=require("node:os"), cp=require("node:child_process");
const {localResource}=require("../tools/qa/package-acceptance");
test("rebuilding leaves sibling outputs alone and rejects unrelated runtime inputs",t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),"republic-build-"));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for(const dir of ["tools","src","dist"]) fs.mkdirSync(path.join(root,dir));
  const script=path.join(root,"tools/package.js");
  fs.copyFileSync(path.join(__dirname,"../tools/package.js"),script);
  const write=file=>fs.writeFileSync(path.join(root,file),"example");
  write("dist/sibling");write("index.html");write("src/game.js");
  const build=()=>cp.execFileSync(process.execPath,[script],{stdio:"pipe"});
  build();
  assert.equal(fs.readFileSync(path.join(root,"dist/sibling"),"utf8"),"example");
  write("src/notes.txt");
  assert.throws(build,/Unexpected package input/);
});
test("desktop gate distinguishes bundled resources from network attempts",()=>{
  for(const u of ["file:///C:/Republic/index.html","data:image/png,","blob:null/id"]) assert.ok(localResource(u));
  for(const u of ["https://example.invalid/","http://localhost/","file://server/share","wss://example.invalid/"]) assert.equal(localResource(u),false);
});
