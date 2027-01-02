"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{EventEmitter}=require("node:events"),{parseDesktopArgs,browserCommand,openBrowser,run}=require("../tools/runtime-profile/desktop.cjs");
test("normal desktop default, explicit rollback, and no accidental experimental modes",async()=>{
 const calls=[],logs=[],game={origin:"http://127.0.0.1:47725",receipt:{hash:"a",files:1},listen:async()=>calls.push("listen")};
 const dep={root:"fixture",startRuntime:(root,opts)=>{calls.push([root,opts]);return game},open:url=>calls.push(url),log:s=>logs.push(s)};
 await run([],dep);assert.deepEqual(calls,[["fixture",{}],"listen","http://127.0.0.1:47725/"]);assert.match(logs[0],/original arithmetic/);
 calls.length=0;await run(["--rollback","--no-open"],dep);assert.deepEqual(calls,[["fixture",{ui:false,worker:false}],"listen"]);assert.match(logs[1],/same browser profile/);
 calls.length=0;assert.equal(await run(["--help"],dep),null);assert.deepEqual(calls,[]);
 for(const args of [["--power=hybrid"],["--baseline"],["--no-open","--no-open"],["--port=1234"]])assert.throws(()=>parseDesktopArgs(args),/Options/);
});
test("port conflict or corrupt snapshot never opens another server or browser",async()=>{
 let opens=0;const base={root:"fixture",log:()=>{},open:()=>opens++};
 await assert.rejects(run([],{...base,startRuntime:()=>({listen:async()=>{throw Object.assign(Error("collision"),{code:"EADDRINUSE"})}})}),/already occupied/);
 await assert.rejects(run([],{...base,startRuntime:()=>{throw Error("pin mismatch")}}),/pin mismatch/);assert.equal(opens,0);
});
test("native browser launch accepts only the fixed origin and degrades to manual instructions",()=>{
 const url="http://127.0.0.1:47725/";assert.deepEqual(browserCommand("win32",url),{file:"cmd.exe",args:["/d","/s","/c",'start "" '+url],options:{windowsVerbatimArguments:true,windowsHide:true}});
 assert.equal(browserCommand("darwin",url).file,"open");assert.equal(browserCommand("linux",url).file,"xdg-open");
 for(const u of ["http://127.0.0.1:47726/","https://example.com","http://127.0.0.1:47725/?x=&cmd"])assert.throws(()=>browserCommand("win32",u),/Unexpected/);
 const c=new EventEmitter(),warnings=[];c.unref=()=>{};openBrowser(url,{platform:"win32",spawn:(file,args,opts)=>{assert.equal(file,"cmd.exe");assert.ok(opts.windowsVerbatimArguments);return c},warn:s=>warnings.push(s)});c.emit("error",Error("not installed"));assert.match(warnings[0],/manually/);
});
test("repository normal npm and Windows desktop entry point select the same qualified implementation",()=>{
 const fs=require("node:fs"),path=require("node:path"),root=path.resolve(__dirname,".."),pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
 assert.equal(pkg.scripts.start,"node tools/runtime-profile/desktop.cjs");assert.equal(pkg.scripts["game:rollback"],"node tools/runtime-profile/desktop.cjs --rollback");
 assert.match(fs.readFileSync(path.join(root,"START-FEDERALIS.cmd"),"utf8"),/node "%~dp0tools\\runtime-profile\\desktop\.cjs" %\*/);
});
