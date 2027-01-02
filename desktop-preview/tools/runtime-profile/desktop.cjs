"use strict";
// Normal desktop entrypoint for the qualified repository runtime. No git or browser changes.
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const {start,snapshot,INVENTORY_SHA}=require("./launch.cjs");
function parseDesktopArgs(args){
 assert.ok(args.length===new Set(args).size&&args.every(x=>["--no-open","--rollback","--help","--serve","--serve-child","--foreground","--stop","--tab"].includes(x)),"Options: --no-open, --rollback, --help");
 return {noOpen:args.includes("--no-open"),rollback:args.includes("--rollback"),help:args.includes("--help"),serve:args.includes("--serve"),tab:args.includes("--tab"),child:args.includes("--serve-child"),stop:args.includes("--stop"),foreground:args.includes("--foreground")};
}
function browserCommand(platform,url){
 // Open only the fixed local root, without shell-meaningful query arguments.
 assert.equal(url,"http://127.0.0.1:47725/","Unexpected desktop launch origin");
 if(platform==="win32")return {file:"cmd.exe",args:["/d","/s","/c",'start "" '+url],options:{windowsVerbatimArguments:true,windowsHide:true}};
 if(platform==="darwin")return {file:"open",args:[url],options:{}};
 if(platform==="linux")return {file:"xdg-open",args:[url],options:{}};
 throw Error("Unsupported automatic opener; open the printed local URL manually");
}
function openBrowser(url,{platform=process.platform,spawn=cp.spawn,warn=console.warn}={}){
 try{
  const c=browserCommand(platform,url),child=spawn(c.file,c.args,{...c.options,stdio:"ignore",detached:false});
  child.once("error",e=>warn("Could not open the browser: "+e.message+". Open "+url+" manually."));
  child.once("exit",code=>{if(code!==0)warn("Browser opener did not confirm success. Open "+url+" manually.")});
  child.unref();
 }catch(e){warn(e.message)}
}
// The game opens in its own app window (chromeless) in the browser the person already uses: Chrome or Edge, only when one of them is the default browser;
// otherwise a normal tab (also with --tab). The window is opened in the browser profile that already holds this address's saves, named explicitly with
// --profile-directory, because without it Chrome may use another profile and the careers would seem to be gone.
function saveProfile(userData,{readdir=fs.readdirSync,stat=fs.statSync}={}){
 let best="Default",newest=-1;
 try{for(const n of readdir(userData)){if(n!=="Default"&&!/^Profile \d+$/.test(n))continue;try{const t=stat(path.win32.join(userData,n,"IndexedDB","http_127.0.0.1_"+PORT+".indexeddb.leveldb")).mtimeMs;if(t>newest){newest=t;best=n}}catch(e){}}}catch(e){}
 return best;
}
function appWindowCommand({platform=process.platform,progId="",env=process.env,exists=fs.existsSync,readdir,stat}={},url){
 if(platform!=="win32")return null;
 const pf=[env.ProgramFiles,env["ProgramFiles(x86)"],env.LOCALAPPDATA].filter(Boolean),find=rel=>pf.map(b=>path.win32.join(b,rel)).find(exists);
 const chrome=/^ChromeHTML/i.test(progId),edge=/^MSEdgeHTM/i.test(progId);if(!chrome&&!edge)return null;
 const exe=chrome?find("Google\\Chrome\\Application\\chrome.exe"):find("Microsoft\\Edge\\Application\\msedge.exe");if(!exe||!env.LOCALAPPDATA)return null;
 const data=path.win32.join(env.LOCALAPPDATA,...(chrome?["Google","Chrome"]:["Microsoft","Edge"]),"User Data");
 return {file:exe,args:["--app="+url,"--profile-directory="+saveProfile(data,{readdir,stat})]};
}
function defaultBrowserId(exec=(f,a)=>cp.execFileSync(f,a,{encoding:"utf8",windowsHide:true})){
 try{const m=/ProgId\s+REG_SZ\s+(\S+)/.exec(exec("reg",["query","HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice","/v","ProgId"]));return m?m[1]:""}catch(e){return ""}
}
function openApp(url,{open=openBrowser,spawn=cp.spawn,warn=console.warn,detect=defaultBrowserId,env=process.env,platform=process.platform,exists=fs.existsSync,readdir,stat}={}){
 const c=appWindowCommand({platform,progId:detect(),env,exists,readdir,stat},url);
 if(!c)return open(url,{platform,spawn,warn});
 try{const child=spawn(c.file,c.args,{stdio:"ignore",detached:true,windowsHide:false});child.once("error",()=>open(url,{platform,spawn,warn}));child.unref()}catch(e){open(url,{platform,spawn,warn})}
}
function startDesktop(root,options){return start(root,{...options,desktop:true,trail:path.join(root,"launcher-log.txt")})}
// ---- A second start finds the fixed port taken: say what is running, and offer to switch without touching saves (saves live in the browser).
const PORT=47725;
function probe(route,{method="GET",headers={},port=PORT,timeout=1500,request=require("node:http").request}={}){
 return new Promise(resolve=>{
  const req=request({host:"127.0.0.1",port,path:route,method,headers,timeout},res=>{let b="";res.setEncoding("utf8");res.on("data",d=>{b+=d});res.on("end",()=>resolve({status:res.statusCode,body:b}))});
  req.on("timeout",()=>{req.destroy();resolve(null)});req.on("error",()=>resolve(null));req.end();
 });
}
function parseNetstat(text,port=PORT){
 for(const line of String(text).split(/\r?\n/)){const m=/^\s*TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$/i.exec(line);if(m&&Number(m[1])===port)return Number(m[2])}
 return null;
}
// Windows only, and only for a process that is node.exe. Returns true when it was stopped.
function stopOldNode({platform=process.platform,exec=(f,a)=>cp.execFileSync(f,a,{encoding:"utf8",windowsHide:true}),port=PORT,note=()=>{}}={}){
 if(platform!=="win32")return false;
 try{
  const pid=parseNetstat(exec("netstat",["-ano","-p","tcp"]),port);if(!pid)return false;
  const name=exec("tasklist",["/FI","PID eq "+pid,"/FO","CSV","/NH"]);if(!/^"node\.exe"/i.test(String(name).trim())){note("The program on the game's address is not Node, so it was left alone.");return false}
  // Other Node programs may run on this computer: stop it only if its command line shows it is Federalis's launcher.
  const line=String(exec("powershell",["-NoProfile","-Command","(Get-CimInstance Win32_Process -Filter 'ProcessId="+pid+"').CommandLine"]));
  if(!(/runtime-profile/i.test(line)&&/desktop\.cjs/i.test(line))){note("A different Node program is using the game's address, so it was left alone. Close that program, or restart the computer, then start Federalis again.");return false}
  exec("taskkill",["/PID",String(pid),"/F"]);return true;
 }catch(e){return false}
}
// Plain-words reasons. A start that fails must say why, on screen and in launcher-log.txt, never silently.
const PORT_MSG="Another program is already using the address Federalis needs (127.0.0.1:"+PORT+"), so the game cannot start. Close that program (or restart the computer) and start Federalis again. Your saved careers are not affected.";
function friendlyStartError(e){
 const m=String(e&&e.message||e),f=/Missing or changed package file: ([^\n]+)/.exec(m);
 if(f)return "This copy of Federalis is damaged or out of date: the file \""+f[1]+"\" does not match the list this version was built with. Extract the ZIP again into an empty folder and start it from there. Your saved careers are not affected.";
 if(/Changed package inventory/.test(m))return "This copy of Federalis is damaged or out of date (its file list does not match). Extract the ZIP again into an empty folder and start it from there. Your saved careers are not affected.";
 if(e&&e.code==="EADDRINUSE")return PORT_MSG;
 return "Federalis could not start: "+m;
}
const isFatal=e=>/Missing or changed package file|Changed package inventory|Node 22\+ required/.test(String(e&&e.message));
function portFree(port=PORT,net=require("node:net")){return new Promise(r=>{const s=net.createServer();s.once("error",()=>r(false));s.listen(port,"127.0.0.1",()=>s.close(()=>r(true)))})}
function logLine(root,msg){try{fs.appendFileSync(path.join(root,"launcher-log.txt"),new Date().toISOString()+"  "+msg+"\n")}catch(e){}}
function lastLog(root){try{const l=fs.readFileSync(path.join(root,"launcher-log.txt"),"utf8").trim().split("\n");return l[l.length-1]||""}catch(e){return ""}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function askYesNo(q){
 return new Promise(resolve=>{
  if(!process.stdin.isTTY)return resolve(false);
  const rl=require("node:readline").createInterface({input:process.stdin,output:process.stdout});
  rl.question(q+" [Y/N] ",a=>{rl.close();resolve(/^y/i.test(String(a).trim()))});
 });
}
// The running game may be a copy from before the name Federalis: it answers under /__republic/ instead.
async function askRunning(probeFn){
 for(const name of ["federalis","republic"]){
  const r=await probeFn("/__"+name+"/status");if(!r)return {up:false,info:null,name};
  let info=null;try{info=r.status===200?JSON.parse(r.body):null}catch(e){}
  if(info&&info.app===name)return {up:true,info,name};
 }
 return {up:true,info:null,name:"federalis"};
}
const stopRunning=(probeFn,name)=>probeFn("/__"+name+"/stop",{method:"POST",headers:{["x-"+name+"-stop"]:"1"}});
// Returns "switched" (port free, start again), "same" (this build already runs), or "declined".
async function handleBusy(build,{probeFn=probe,stopOld=a=>stopOldNode(a),ask=askYesNo,log=console.log,wait=sleep}={}){
 const {info,name}=await askRunning(probeFn);
 if(info&&info.app==="federalis"&&info.build===build){log("Federalis (build "+build+") is already running. Opening it again. Nothing was changed.");return "same"}
 const what=info?"another version of Federalis (build "+info.build+"; this one is build "+build+")":"an older version of Federalis, or another program,";
 log("\n"+what.charAt(0).toUpperCase()+what.slice(1)+" is still running in a different black window.\nYour saved careers are NOT affected: they live in your browser, not in this window.");
 // A running Federalis can be replaced without asking: the game server holds no saves (careers live in the browser), and the open tab says so and reloads on F5.
 const known=info&&info.stop;
 if(known)log("Switching to this version now. The old tab will tell you to press F5; its careers were already saved in your browser.");
 const yes=known||await ask("Close the running one and start this version instead?");
 if(!yes){log("Nothing was changed. Close the other black window (or press Ctrl+C in it), then start this again.");return "declined"}
 let stopped=false;
 if(info&&info.stop){const s=await stopRunning(probeFn,name);stopped=!!(s&&s.status===200)}
 if(!stopped)stopped=stopOld({note:m=>log(m)});
 if(!stopped){log("Nothing was closed. If it is an older Federalis window, close that black window by hand (click it, press Ctrl+C), then start this again.");return "declined"}
 for(let i=0;i<20;i++){await wait(250);if(!(await probeFn("/__federalis/status")))return "switched"}
 log("The old window is still shutting down. Wait a few seconds and start this again.");return "declined";
}
async function run(args,{root=path.resolve(__dirname,"../.."),startRuntime=startDesktop,open=openBrowser,log=console.log,busy=b=>handleBusy(b,{log}),idleMs=Number(process.env.FEDERALIS_IDLE_MS)||10*60*1000}={}){
 const opt=parseDesktopArgs(args);
 if(opt.help){log("Federalis desktop candidate: double-click PLAY-FEDERALIS.cmd or npm start.\n--rollback keeps IndexedDB on the same origin, disables retained renderer and save worker.\n--no-open prints the local URL without opening a browser.\n--foreground keeps the game in this window (Ctrl+C stops it); --stop stops a running game.\nLegacy file:// saves require explicit export/import. Node 22+ and the extracted folder required.");return null}
 assert.ok(Number(process.versions.node.split(".")[0])>=22,"Node 22+ required");
 let game=startRuntime(root,opt.rollback?{ui:false,worker:false}:{});
 try{await game.listen()}catch(e){
  if(e.code!=="EADDRINUSE")throw e;
  const outcome=await busy(game.receipt.hash.slice(0,8));
  if(outcome==="same"){if(!opt.child&&!opt.noOpen)open(game.origin+"/");return null}
  if(outcome!=="switched")throw Error("Federalis was not started. No browser opened, and no other save address was chosen.");
  game=startRuntime(root,opt.rollback?{ui:false,worker:false}:{});await game.listen();
 }
 const url=game.origin+"/";
 if(opt.child){if(game.idle)game.idle(idleMs,idleMs);return game}
 log("Federalis: Political Sandbox — desktop candidate, build "+game.receipt.hash.slice(0,8)+"\n"+(opt.rollback?"Rollback: IndexedDB + synchronous saves, original renderer.":"Default: IndexedDB + save worker + retained renderer; original arithmetic.")+"\n"+url+"\nSnapshot "+game.receipt.hash+" ("+game.receipt.files+" files)\nUse the same browser profile for Continue. Leave this window open while playing. Ctrl+C closes the server.\nExisting file:// or other-origin saves are NOT moved automatically: export/import explicitly.");
 if(!opt.noOpen)open(url);
 return game;
}
// The hidden game is watched by a small supervisor: if the game process dies for any reason except Exit, --stop or the idle end, it is started again.
async function supervise(args,{spawn=cp.spawn,wait=sleep,trail=()=>{},maxPerMinute=5,file=__filename}={}){
 const rest=args.filter(a=>a!=="--serve"),times=[];
 for(;;){
  const child=spawn(process.execPath,[file,"--serve-child",...rest],{stdio:"ignore",windowsHide:true});
  const code=await new Promise(r=>{child.once("error",()=>r(1));child.once("exit",(c,sg)=>r(c===0?0:(c==null?1:c)))});
  if(code===0){trail("game ended normally");return 0}
  if(code===3){trail("the game cannot start (reason in the line above); not trying again");return 3}
  trail("game process died (code "+code+"); starting it again");
  times.push(Date.now());while(times.length&&Date.now()-times[0]>60000)times.shift();
  if(times.length>maxPerMinute){trail("giving up: it kept dying");return 1}
  await wait(1000);
 }
}
function wmiCommand(exe,args){
 const q=x=>'"'+String(x).replace(/"/g,'\\"')+'"',cmdline=[exe,...args].map(q).join(" ");
 return {file:"powershell.exe",args:["-NoProfile","-WindowStyle","Hidden","-Command","$r=Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{CommandLine='"+cmdline.replace(/'/g,"''")+"'}; if($r.ReturnValue -ne 0){exit 1}"]};
}
function wmiStart(exe,args,spawn,failed){
 try{const c=wmiCommand(exe,args),child=spawn(c.file,c.args,{stdio:"ignore",windowsHide:true});child.once("error",failed);child.once("exit",code=>{if(code!==0)failed()});child.unref()}catch(e){failed()}
}
// Normal start: the game runs in a hidden background process, so closing this window by accident never breaks an open tab. It ends by itself when
// the tab has been gone for ten minutes, when Exit is used in the game, or with PLAY-FEDERALIS.cmd --stop. Saves live in the browser and are never touched.
async function launch(args,{root=path.resolve(__dirname,"../.."),check=r=>snapshot(r,__dirname),free=portFree,spawn=cp.spawn,probeFn=probe,open=null,log=console.log,busy=b=>handleBusy(b,{log}),wait=sleep,tries=480}={}){
 const opt=parseDesktopArgs(args);
 if(opt.serve){const t=m=>{try{fs.appendFileSync(path.join(root,"launcher-log.txt"),new Date().toISOString()+"  supervisor  "+m+"\n")}catch(e){}};process.exitCode=await supervise(args,{trail:t});return null}
 if(opt.child){try{return await run(args,{root,open,log,busy})}catch(e){logLine(root,"could not start: "+friendlyStartError(e));process.exitCode=isFatal(e)?3:1;return null}}
 if(!open)open=opt.tab?openBrowser:openApp;
 if(opt.help||opt.foreground)return run(args.filter(a=>a!=="--foreground"),{root,open,log,busy});
 if(opt.stop){const r=await stopRunning(probeFn,(await askRunning(probeFn)).name);log(r&&r.status===200?"Federalis was stopped. Your saved careers are untouched.":"No Federalis game is running (or it is an older version: close its black window).");return null}
 const build=INVENTORY_SHA.slice(0,8),url="http://127.0.0.1:"+PORT+"/";
 assert.ok(Number(process.versions.node.split(".")[0])>=22,"Node 22+ required");
 try{check(root)}catch(e){logLine(root,"refused to start: "+friendlyStartError(e));throw Error(friendlyStartError(e))}
 if(await probeFn("/__federalis/status")){
  const outcome=await busy(build);
  if(outcome==="same"){if(!opt.noOpen)open(url);return null}
  if(outcome!=="switched")throw Error("Federalis was not started. No browser opened, and no other save address was chosen.");
 }
 if(!(await probeFn("/__federalis/status"))&&!(await free())){logLine(root,"port "+PORT+" is used by another program");throw Error(PORT_MSG)}
 const sargs=[__filename,"--serve",...(opt.rollback?["--rollback"]:[])];
 log("Starting Federalis…");
 let up=false,died=false,exitCode=null;
 const waitUp=async n=>{for(let i=0;i<n&&!up&&!died;i++){await wait(250);const r=await probeFn("/__federalis/status");try{up=!!(r&&r.status===200&&JSON.parse(r.body).build===build)}catch(e){}}};
 // Checking thousands of files can take over a minute. Never race a live supervisor with a second one.
 const child=spawn(process.execPath,sargs,{detached:true,stdio:"ignore",windowsHide:true});
 if(child.once){child.once("exit",code=>{if(!up){died=true;exitCode=code}});child.once("error",()=>{died=true})}child.unref();
 await waitUp(tries);
 if(!up&&exitCode===0){log("Federalis closed during startup.");return null}
 if(!up&&died&&exitCode!==3&&process.platform==="win32"&&!process.env.FEDERALIS_NO_WMI){died=false;wmiStart(process.execPath,sargs,spawn,()=>{died=true});await waitUp(tries)}
 if(!up){const why=lastLog(root);throw Error("The game did not start."+(why?" The launcher log (launcher-log.txt, next to this program) says: "+why.replace(/^\S+\s+/,""):" Run PLAY-FEDERALIS.cmd --foreground to see the reason."))}
 log("Federalis is running (build "+build+") at "+url+"\nYou can close this window: the game keeps running in the background. It stops by itself ten minutes after you close the game tab,\nwhen you use Exit in the game, or with PLAY-FEDERALIS.cmd --stop. Your saved careers live in your browser and are never moved.");
 if(!opt.noOpen)open(url);
 return {url,build};
}
if(require.main===module)launch(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={friendlyStartError,portFree,wmiCommand,saveProfile,appWindowCommand,openApp,supervise,parseDesktopArgs,browserCommand,openBrowser,run,launch,probe,parseNetstat,stopOldNode,handleBusy};
