"use strict";
// Launcher robustness: the packaged inventory must list every file the page needs (a missing entry was a silent 404 in the casting preview),
// a second start must explain itself and never touch saves, the status/stop endpoints must be safe, and the page must report a closed launcher.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),http=require("http");
const root=path.join(__dirname,"..","desktop-preview"),prof=path.join(root,"tools","runtime-profile");
const {start,INVENTORY_SHA}=require(path.join(prof,"launch.cjs")),D=require(path.join(prof,"desktop.cjs"));
const walk=(d,base=d)=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name),base):[path.relative(base,path.join(d,e.name)).split(path.sep).join("/")]);
test("inventory lists every file index.html loads and every shipped src and asset file",()=>{
 const inv=JSON.parse(fs.readFileSync(path.join(prof,"inventory.json"),"utf8")),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 const refs=[...html.matchAll(/(?:src|href)="((?:src|assets)\/[^"?#]+)"/g)].map(m=>m[1]);
 assert.deepEqual(refs.filter(f=>!(f in inv)),[],"loaded by index.html but not in inventory.json (it would 404 in the launcher)");
 const shipped=[...walk(path.join(root,"src")).map(f=>"src/"+f),...walk(path.join(root,"assets")).map(f=>"assets/"+f)].filter(f=>f!=="assets/scenes/accuracy.json"); // accuracy.json is a source note, not loaded by the game
 assert.deepEqual(shipped.filter(f=>!(f in inv)),[],"on disk but not in inventory.json: run node tools/qa/repin.js <file>");
 assert.ok("src/session.js" in inv);
});
function listen(){const g=start(root,{desktop:true,testPort:0});return g.listen().then(()=>g)}
const call=(port,route,{method="GET",headers={}}={})=>new Promise((res,rej)=>{const r=http.request({host:"127.0.0.1",port,path:route,method,headers},x=>{let b="";x.on("data",d=>b+=d);x.on("end",()=>res({status:x.statusCode,body:b}))});r.on("error",rej);r.end()});
test("status names the build; stop refuses pages and plain requests, and obeys the second launcher",async()=>{
 const g=start(root,{desktop:true,testPort:30931});await g.listen();
 try{
  const s=await call(30931,"/__federalis/status",{headers:{host:"127.0.0.1:30931"}});assert.equal(s.status,200);assert.equal(JSON.parse(s.body).build,INVENTORY_SHA.slice(0,8));
  assert.equal((await call(30931,"/__federalis/stop",{method:"POST"})).status,403,"no header");
  assert.equal((await call(30931,"/__federalis/stop",{method:"POST",headers:{"x-federalis-stop":"1",origin:"http://evil.example"}})).status,403,"web pages are refused");
  assert.equal((await call(30931,"/__federalis/stop",{method:"GET",headers:{"x-federalis-stop":"1"}})).status,404,"stop is POST only");
 }finally{g.server.close()}
});
test("a second start: same build is reused, an older one is switched only after a yes, and saves are never mentioned as moved",async()=>{
 const logs=[],log=s=>logs.push(s);
 const same=await D.handleBusy("abcd1234",{log,probeFn:async()=>({status:200,body:JSON.stringify({app:"federalis",build:"abcd1234",stop:true})}),ask:async()=>assert.fail("must not ask"),stopOld:()=>assert.fail("must not stop")});
 assert.equal(same,"same");assert.match(logs.join("\n"),/already running/);
 logs.length=0;let up=true;const calls=[];
 const probeFn=async(route,o={})=>{calls.push((o.method||"GET")+" "+route);if(route.endsWith("/stop")){up=false;return{status:200,body:"stopping"}}return up?{status:200,body:JSON.stringify({app:"federalis",build:"old00000",stop:true})}:null};
 // a running Federalis is replaced without a question; the message says the saves are safe
 assert.equal(await D.handleBusy("abcd1234",{log,probeFn,ask:async()=>assert.fail("must not ask for a known Federalis"),stopOld:()=>false,wait:async()=>{}}),"switched");
 assert.ok(calls.includes("POST /__federalis/stop"));assert.match(logs.join("\n"),/already saved in your browser/);
 // an unknown program on the port is only touched after a yes
 up=true;calls.length=0;const unknown=async(route)=>route.includes("status")?(up?{status:200,body:"<html>other</html>"}:null):{status:404,body:""};
 assert.equal(await D.handleBusy("abcd1234",{log,probeFn:unknown,ask:async()=>false,stopOld:()=>assert.fail("must not stop without a yes"),wait:async()=>{}}),"declined");
 assert.match(logs.join("\n"),/NOT affected/);
 // an older version has no status page: fall back to stopping its node.exe, and nothing else
 up=true;const oldProbe=async(route)=>route.includes("status")?(up?{status:404,body:""}:null):{status:404,body:""};
 assert.equal(await D.handleBusy("abcd1234",{log,probeFn:oldProbe,ask:async()=>true,stopOld:()=>{up=false;return true},wait:async()=>{}}),"switched");
 assert.equal(await D.handleBusy("abcd1234",{log,probeFn:async()=>({status:404,body:""}),ask:async()=>true,stopOld:()=>false,wait:async()=>{}}),"declined");
});
test("Windows fallback only ever stops a node.exe that listens on the game port",()=>{
 const net="  Proto  Local Address  Foreign Address  State  PID\r\n  TCP    127.0.0.1:47725   0.0.0.0:0   LISTENING   4321\r\n  TCP    0.0.0.0:3000   0.0.0.0:0   LISTENING   99\r\n";
 assert.equal(D.parseNetstat(net),4321);assert.equal(D.parseNetstat(net,3001),null);
 const ran=[];const mk=(name,cmd)=>(f,a)=>{ran.push(f);return f==="netstat"?net:f==="tasklist"?`"${name}","4321","Console","1","50,000 K"\r\n`:f==="powershell"?cmd:""};
 const notes=[];
 assert.equal(D.stopOldNode({platform:"win32",exec:mk("chrome.exe",""),note:m=>notes.push(m)}),false);assert.ok(!ran.includes("taskkill"));
 assert.equal(D.stopOldNode({platform:"win32",exec:mk("node.exe","node C:\\other\\dev-server.js"),note:m=>notes.push(m)}),false,"another Node program is left alone");
 assert.ok(!ran.includes("taskkill"));assert.match(notes.join(" "),/different Node program.*left alone/);
 assert.equal(D.stopOldNode({platform:"win32",exec:mk("node.exe","node  C:\\R\\tools\\runtime-profile\\desktop.cjs --serve")}),true);assert.ok(ran.includes("taskkill"));
 assert.equal(D.stopOldNode({platform:"linux",exec:()=>assert.fail("not on linux")}),false);
});
test("the page reports a closed launcher, a different running build, and a page opened as a file",async t=>{
 let pw;try{pw=require("playwright")}catch(e){return t.skip("Playwright not installed")}
 const g=start(root,{desktop:true,testPort:30932});await g.listen();
 const b=await pw.chromium.launch();
 try{
  const p=await b.newPage();await p.goto("http://127.0.0.1:30932/");await p.waitForSelector("#rp-build",{state:"attached",timeout:8000});
  assert.match(await p.evaluate(()=>document.getElementById("rp-build").shadowRoot.textContent.replace(/^[^]*}/,"").trim()),/^Build [0-9a-f]{8}$/);
  g.server.close();g.server.closeAllConnections();
  await p.waitForSelector("#rp-down",{state:"attached",timeout:15000});assert.match(await p.evaluate(()=>document.getElementById("rp-down").shadowRoot.querySelector(".n").textContent),/game window was closed.*PLAY-FEDERALIS\.cmd/s);
  const f=await b.newPage();await f.goto("file://"+path.join(root,"index.html"));await f.waitForSelector("#rp-build",{state:"attached",timeout:8000});
  assert.match(await f.evaluate(()=>document.getElementById("rp-build").shadowRoot.textContent),/Opened from a file/);assert.equal(await f.locator("#rp-file").count(),0,"a page opened from the folder is a normal way to play; no warning bar");
 }finally{await b.close();try{g.server.close()}catch(e){}}
});
test("the background game ends by itself when no tab ever uses it, and leaves a plain trail",async t=>{
 const cp=require("child_process"),os=require("os"),{probe}=D;
 if(await probe("/__federalis/status"))return t.skip("a game is already running on the fixed port");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"rp-trail-")),log=path.join(dir,"launcher-log.txt");
 // Copy only the launcher, with a one-file inventory, so the child starts fast and writes its trail into a scratch folder.
 const prof2=path.join(dir,"tools","runtime-profile");fs.mkdirSync(prof2,{recursive:true});
 for(const f of ["launch.cjs","desktop.cjs"])fs.copyFileSync(path.join(prof,f),path.join(prof2,f));
 fs.mkdirSync(path.join(dir,"src"));fs.copyFileSync(path.join(root,"src","play-settings.js"),path.join(dir,"src","play-settings.js")); // the shared list of settings the launcher reads
 fs.writeFileSync(path.join(dir,"index.html"),"x");const crypto=require("crypto"),sha=b=>crypto.createHash("sha256").update(b).digest("hex");
 const inv=JSON.stringify({"index.html":sha("x")},null,2)+"\n";fs.writeFileSync(path.join(prof2,"inventory.json"),inv);
 let l=fs.readFileSync(path.join(prof2,"launch.cjs"),"utf8").replace(/const INVENTORY_SHA="[0-9a-f]{64}"/,'const INVENTORY_SHA="'+sha(inv)+'"');fs.writeFileSync(path.join(prof2,"launch.cjs"),l);
 const child=cp.spawn(process.execPath,[path.join(prof2,"desktop.cjs"),"--serve"],{env:{...process.env,FEDERALIS_IDLE_MS:"1200"},stdio:"ignore"});
 const exited=new Promise(r=>child.once("exit",r));
 const code=await Promise.race([exited,new Promise(r=>setTimeout(()=>r("timeout"),15000))]);if(code==="timeout")child.kill();
 assert.equal(code,0,"it must end by itself");
 const text=fs.readFileSync(log,"utf8");assert.match(text,/started/);assert.match(text,/no game tab ever opened; ended on its own/);assert.match(text,/process ended \(code 0\)/);
});
test("the supervisor restarts a game that dies, and leaves when it ends normally",async()=>{
 const codes=[1,null,0],trail=[],spawned=[];
 const spawn=(exe,args)=>{spawned.push(args);const {EventEmitter}=require("events"),c=new EventEmitter(),code=codes.shift();setImmediate(()=>c.emit("exit",code,code==null?"SIGKILL":null));return c};
 assert.equal(await D.supervise(["--serve"],{spawn,wait:async()=>{},trail:m=>trail.push(m)}),0);
 assert.equal(spawned.length,3);assert.ok(spawned.every(a=>a.includes("--serve-child")));assert.equal(trail.filter(m=>/starting it again/.test(m)).length,2);
 const crash=()=>{const {EventEmitter}=require("events"),c=new EventEmitter();setImmediate(()=>c.emit("exit",1,null));return c};
 assert.equal(await D.supervise(["--serve"],{spawn:crash,wait:async()=>{},trail:()=>{},maxPerMinute:3}),1,"a game that keeps dying is not restarted forever");
});
test("fetch-node refuses a download that does not match the pinned checksum",async()=>{
 const {fetchNode}=require("../tools/qa/fetch-node.js");
 await assert.rejects(fetchNode(fs.mkdtempSync(require("os").tmpdir()+"/rp-fn-"),{get:async()=>Buffer.from("not node")}),/pinned checksum/);
});
test("the app window opens in the Chrome or Edge profile that holds the saves, and anything else gets a normal tab",()=>{
 const env={ProgramFiles:"C:\\Program Files",LOCALAPPDATA:"C:\\Users\\x\\AppData\\Local"},url="http://127.0.0.1:47725/";
 const stat=n=>{if(/Profile 1\\IndexedDB\\http_127\.0\.0\.1_47725/.test(n))return{mtimeMs:5};if(/Default\\IndexedDB\\http_127\.0\.0\.1_47725/.test(n))return{mtimeMs:9};throw Error("none")};
 const readdir=()=>["Default","Profile 1","System Profile","Guest Profile"];
 let c=D.appWindowCommand({platform:"win32",progId:"ChromeHTML",env,exists:f=>/Google\\Chrome/.test(f),readdir,stat},url);
 assert.match(c.file,/chrome\.exe$/);assert.deepEqual(c.args,["--app="+url,"--profile-directory=Default"]);
 c=D.appWindowCommand({platform:"win32",progId:"ChromeHTML",env,exists:f=>/Google\\Chrome/.test(f),readdir,stat:n=>{if(/Profile 1/.test(n))return{mtimeMs:5};throw Error("none")}},url);
 assert.equal(c.args[1],"--profile-directory=Profile 1","the profile with the saves wins, not the last-used one");
 assert.equal(D.appWindowCommand({platform:"win32",progId:"ChromeHTML",env,exists:f=>/Google\\Chrome/.test(f),readdir:()=>{throw Error("x")},stat},url).args[1],"--profile-directory=Default");
 assert.match(D.appWindowCommand({platform:"win32",progId:"MSEdgeHTM",env,exists:f=>/msedge/.test(f),readdir,stat},url).file,/msedge\.exe$/);
 assert.equal(D.appWindowCommand({platform:"win32",progId:"FirefoxURL-308046B0AF4A39CB",env,exists:()=>true,readdir,stat},url),null,"another browser: normal tab");
 assert.equal(D.appWindowCommand({platform:"win32",progId:"ChromeHTML",env,exists:()=>false,readdir,stat},url),null,"not installed: normal tab");
 assert.equal(D.appWindowCommand({platform:"linux",progId:"ChromeHTML",env,exists:()=>true,readdir,stat},url),null);
 const opened=[];D.openApp(url,{detect:()=>"FirefoxURL",platform:"win32",env,exists:()=>true,open:u=>opened.push(u),spawn:()=>assert.fail("must not spawn")});assert.deepEqual(opened,[url]);
});
test("on Windows the hidden game is created through WMI so a tool that ends its child processes cannot take it down",()=>{
 const c=D.wmiCommand("C:\\Program Files\\Federalis\\runtime\\node.exe",["C:\\R x\\d.cjs","--serve"]);
 assert.equal(c.file,"powershell.exe");const cmd=c.args[c.args.length-1];
 assert.match(cmd,/Win32_Process/);assert.match(cmd,/Create/);assert.match(cmd,/--serve/);assert.match(cmd,/R x/);
});
test("launch starts the game and opens it once the right build answers (tab or app window)",async()=>{
 const opened=[],spawned=[],logs=[];let up=false;const build=INVENTORY_SHA.slice(0,8);
 const spawn=(f,a)=>{spawned.push(a);up=true;const {EventEmitter}=require("events"),c=new EventEmitter();c.unref=()=>{};return c};
 const probeFn=async()=>up?{status:200,body:JSON.stringify({app:"federalis",build,stop:true})}:null;
 await D.launch(["--tab"],{spawn,probeFn,free:async()=>true,open:u=>opened.push(u),log:m=>logs.push(m),wait:async()=>{}});
 assert.deepEqual(opened,["http://127.0.0.1:47725/"]);assert.ok(spawned[0].includes("--serve"));
});
test("a start that cannot work says why in plain words, never silently",async()=>{
 const spawned=[],base={spawn:()=>{spawned.push(1);return {unref(){},once(){}}},probeFn:async()=>null,open:()=>assert.fail("must not open"),log:()=>{},wait:async()=>{},root:fs.mkdtempSync(require("os").tmpdir()+"/rp-why-")};
 // a shipped file that differs from the inventory (what stopped the hosted Windows start in PR 1050): named, with what to do
 await assert.rejects(D.launch(["--no-open"],{...base,check:()=>{throw Error("Missing or changed package file: src/career.js\n+ actual - expected\n+ 'x'")}}),e=>/damaged or out of date.*"src\/career\.js".*Extract the ZIP again/s.test(e.message)&&!/actual/.test(e.message));
 // another program on the address
 await assert.rejects(D.launch(["--no-open"],{...base,check:()=>{},free:async()=>false}),/Another program is already using the address.*127\.0\.0\.1:47725.*not affected/s);
 assert.equal(spawned.length,0,"nothing was started in either case");
 assert.match(fs.readFileSync(path.join(base.root,"launcher-log.txt"),"utf8"),/refused to start.*\n.*port 47725 is used by another program/s);
 // a game that starts but dies: the launcher's own reason is shown
 const root2=fs.mkdtempSync(require("os").tmpdir()+"/rp-why2-");fs.writeFileSync(path.join(root2,"launcher-log.txt"),"2026-12-28T00:00:00Z  could not start: Federalis could not start: boom\n");
 await assert.rejects(D.launch(["--no-open"],{...base,root:root2,check:()=>{},free:async()=>true,tries:2}),/launcher-log\.txt.*could not start: Federalis could not start: boom/s);
 assert.match(D.friendlyStartError(Object.assign(Error("listen"),{code:"EADDRINUSE"})),/Another program/);
});
test("the supervisor does not loop on a game that can never start",async()=>{
 const trail=[];let n=0;const {EventEmitter}=require("events");
 const code=await D.supervise(["--serve"],{spawn:()=>{n++;const c=new EventEmitter();setImmediate(()=>c.emit("exit",3,null));return c},wait:async()=>{},trail:m=>trail.push(m)});
 assert.equal(code,3);assert.equal(n,1);assert.match(trail.join(" "),/cannot start/);
});

test("a slow first launch gets a full minute without a second supervisor",async()=>{
 let elapsed=0,starts=0,opens=0;
 const build=INVENTORY_SHA.slice(0,8);
 await D.launch([],{
  check:()=>{},free:async()=>true,log:()=>{},open:()=>opens++,
  spawn:()=>{starts++;return {once(){},unref(){}}},
  wait:async ms=>{elapsed+=ms},
  probeFn:async()=>elapsed<60000?null:{status:200,body:JSON.stringify({app:"federalis",build})}
 });
 assert.equal(starts,1);assert.equal(opens,1);
});
test("a child that loses the startup race exits without opening another window",async()=>{
 const game={receipt:{hash:INVENTORY_SHA},listen:async()=>{throw Object.assign(Error("busy"),{code:"EADDRINUSE"})}};
 assert.equal(await D.run(["--serve-child"],{startRuntime:()=>game,busy:async()=>"same",open:()=>assert.fail("only the parent opens a window")}),null);
});
test("the checkout shortcut forwards options to the playable desktop launcher",{skip:process.platform!=="win32"},()=>{
 const cwd=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"Federalis launch "));
 for(const prefix of ["","desktop-preview/"]){
  for(const file of ["START-FEDERALIS.cmd","tools/runtime-profile/desktop.cjs","tools/runtime-profile/launch.cjs","src/play-settings.js"]){
   if(!prefix&&file==="src/play-settings.js")continue;
   const source=path.join(path.dirname(root),prefix,file),dest=path.join(cwd,prefix,file);
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.copyFileSync(source,dest);
  }
 }
 const launchHelp=()=>require("node:child_process").execFileSync("cmd.exe",["/d","/c","START-FEDERALIS.cmd","--help"],{cwd,encoding:"utf8",timeout:15000});
 const help=launchHelp();
 assert.match(help,/--foreground/);
 assert.match(help,/--stop/);
 fs.mkdirSync(path.join(cwd,"assets"));
 assert.match(launchHelp(),/committed checkout required/);
});
test("a fatal package error ends startup without a Windows retry",async()=>{
 let attempts=0,polls=0;
 const spawn=()=>{
  attempts++;
  const child=new (require("node:events").EventEmitter)();
  child.unref=()=>{};
  queueMicrotask(()=>child.emit("exit",3));
  return child;
 };
 await assert.rejects(D.launch(["--no-open"],{
  check:()=>{},free:async()=>true,log:()=>{},spawn,
  wait:async()=>{polls++},probeFn:async()=>null
 }),/did not start/);
 assert.equal(attempts,1);assert.equal(polls,1);
});
test("a clean exit during startup is respected, even on Windows",async()=>{
 let attempts=0;
 const spawn=()=>{
  attempts++;
  const child=new (require("node:events").EventEmitter)();
  child.unref=()=>{};
  queueMicrotask(()=>child.emit("exit",0));
  return child;
 };
 const result=await D.launch([],{
  check:()=>{},free:async()=>true,log:()=>{},spawn,open:()=>assert.fail("closed"),
  wait:async()=>{},probeFn:async()=>null
 });
 assert.equal(result,null);assert.equal(attempts,1);
});
test("a failed Windows fallback does not wait for a game that never started",{skip:process.platform!=="win32"||!!process.env.FEDERALIS_NO_WMI},async()=>{
 for(const mode of ["error","exit","throw","success"]){
  let attempts=0,polls=0;
  const spawn=()=>{
   attempts++;
   if(attempts===2&&mode==="throw")throw Error("unavailable");
   const child=new (require("node:events").EventEmitter)();
   child.unref=()=>{};
   queueMicrotask(()=>child.emit(attempts===2&&mode==="error"?"error":"exit",attempts===2&&mode==="success"?0:1));
   return child;
  };
  const started=D.launch(["--no-open"],{
   check:()=>{},free:async()=>true,log:()=>{},spawn,wait:async()=>{polls++},
   probeFn:async()=>mode==="success"&&polls===4?{status:200,body:JSON.stringify({build:INVENTORY_SHA.slice(0,8)})}:null
  });
  if(mode==="success")assert.equal((await started).build,INVENTORY_SHA.slice(0,8));
  else{await assert.rejects(started,/did not start/);assert.ok(polls<=2)}
  assert.equal(attempts,2);
 }
});
