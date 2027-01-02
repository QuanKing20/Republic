"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path"), os=require("node:os"), cp=require("node:child_process");
const {localResource}=require("../tools/qa/package-acceptance");
test("rebuilding leaves sibling outputs alone and rejects unrelated runtime inputs",t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),"federalis-build-"));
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
  for(const u of ["file:///C:/Federalis/index.html","data:image/png,","blob:null/id"]) assert.ok(localResource(u));
  for(const u of ["https://example.invalid/","http://localhost/","file://server/share","wss://example.invalid/"]) assert.equal(localResource(u),false);
});

test("a PATH without archive utilities produces a repeatable real ZIP with UTF-8 file names", t => {
  const {readZip, entryData} = require("../tools/qa/package-acceptance");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "zip-test-"));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  for (const folder of ["tools", "src"]) fs.mkdirSync(path.join(root, folder));
  const script = path.join(root, "tools/package.js");
  fs.copyFileSync(path.join(__dirname,"../tools/package.js"), script);
  fs.writeFileSync(path.join(root,"index.html"), "offline");
  fs.writeFileSync(path.join(root,"src/é.js"), "const test = 1;");
  function build() {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== "PATH"));
    cp.execFileSync(process.execPath, [script], {env:{...env, PATH:root}});
    return fs.readFileSync(path.join(root,"dist/Federalis.zip"));
  }
  const zip = build();
  // Developer-only input must have zero effect on either archive membership or bytes.
  for (const rel of ["tools/dev/replay.js","tools/dev/eval/tasks.json","tools/dev/eval/provenance.json","tools/dev/scope.js","tools/qa/lab/scheduler.js","tools/ci/simulation-times-242.json","node_modules/dev-only/index.js","package.json","tests/toolkit.test.js"]) {
    fs.mkdirSync(path.dirname(path.join(root,rel)),{recursive:true});
    fs.writeFileSync(path.join(root,rel),'{"description":"development only"}');
  }
  assert.deepEqual(zip, build());
  assert.equal(zip.readUInt32LE(), 0x04034b50);
  const entries = readZip(zip);
  assert.deepEqual(entries.map(e => e.name), ["Federalis/HOW_TO_PLAY.txt","Federalis/index.html","Federalis/src/é.js"]);
  // No development material can reach a player: the archive holds the game and its readme only.
  assert.deepEqual(entries.filter(e => /^Federalis\/(?:tools|tests|docs|qa-report)\//.test(e.name)), []);
  for (const e of entries) assert.deepEqual(entryData(zip,e), fs.readFileSync(path.join(root,"dist",e.name)));
});

test("LF and CRLF source checkouts produce the same Windows distribution without changing source bytes", t => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),"zip-eol-"));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for(const dir of ["tools","src","assets"])fs.mkdirSync(path.join(root,dir));
  const script=path.join(root,"tools/package.js");
  fs.copyFileSync(path.join(__dirname,"../tools/package.js"),script);
  const image=Buffer.from([255,10,13,10,0]);
  fs.writeFileSync(path.join(root,"assets/image.webp"),image);
  function build(eol){
    const source="const name = 'é';"+eol;
    fs.writeFileSync(path.join(root,"index.html"),"offline"+eol);
    fs.writeFileSync(path.join(root,"src/main.js"),source);
    cp.execFileSync(process.execPath,[script]);
    assert.equal(fs.readFileSync(path.join(root,"src/main.js"),"utf8"),source);
    assert.deepEqual(fs.readFileSync(path.join(root,"dist/Federalis/assets/image.webp")),image);
    return fs.readFileSync(path.join(root,"dist/Federalis.zip"));
  }
  assert.deepEqual(build("\n"),build("\r\n"));
});
