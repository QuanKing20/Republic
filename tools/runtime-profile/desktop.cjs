"use strict";
// Normal desktop entrypoint for the qualified repository runtime. No git or browser changes.
const path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const {start}=require("./launch.cjs");
function parseDesktopArgs(args){
 assert.ok(args.length===new Set(args).size&&args.every(x=>["--no-open","--rollback","--help"].includes(x)),"Options: --no-open, --rollback, --help");
 return {noOpen:args.includes("--no-open"),rollback:args.includes("--rollback"),help:args.includes("--help")};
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
function startDesktop(root,options){return start(root,{...options,desktop:true})}
async function run(args,{root=path.resolve(__dirname,"../.."),startRuntime=startDesktop,open=openBrowser,log=console.log}={}){
 const opt=parseDesktopArgs(args);
 if(opt.help){log("Federalis desktop candidate: double-click START-FEDERALIS.cmd or npm start.\n--rollback keeps IndexedDB on the same origin, disables retained renderer and save worker.\n--no-open prints the local URL without opening a browser.\nLegacy file:// saves require explicit export/import. Node 22+ and a committed checkout required.");return null}
 assert.ok(Number(process.versions.node.split(".")[0])>=22,"Node 22+ required");
 const game=startRuntime(root,opt.rollback?{ui:false,worker:false}:{});
 try{await game.listen()}catch(e){
  if(e.code==="EADDRINUSE")throw Error("Federalis's fixed save origin is already occupied. Close the other local server and retry. No browser opened, no alternate save origin selected.");
  throw e;
 }
 const url=game.origin+"/";
 log("Federalis: Political Sandbox — desktop candidate\n"+(opt.rollback?"Rollback: IndexedDB + synchronous saves, original renderer.":"Default: IndexedDB + save worker + retained renderer; original arithmetic.")+"\n"+url+"\nSnapshot "+game.receipt.hash+" ("+game.receipt.files+" files)\nUse the same browser profile for Continue. Leave this window open while playing. Ctrl+C closes the server.\nExisting file:// or other-origin saves are NOT moved automatically: export/import explicitly.");
 if(!opt.noOpen)open(url);
 return game;
}
if(require.main===module)run(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={parseDesktopArgs,browserCommand,openBrowser,run};
