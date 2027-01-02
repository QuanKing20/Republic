"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const {snapshot,sha} = require("../runtime-profile/launch.cjs");
const root = path.resolve(__dirname, "../..");
const profile = path.join(root, "tools/runtime-profile");
const changes = require("./changes.json");
function compose() {
 const {receipt,files} = snapshot(root);
 assert.equal(receipt.hash, "c3f27501799933f90a78aaa963c32072276bc878753fc5819ae47cef7000b8c2", "Requalify changed parent");
 assert.deepEqual(changes.map(c=>c.pr), [426,430,431,432,433,435,436,438,439,441,442,444,445,446,429]);
 for (const c of changes) {
  const file = files.get("/"+c.path);
  assert.equal(sha(file.bytes), c.before, c.path);
  const lines = file.bytes.toString().split(/(?<=\n)/);
  for (const [i,j,s] of [...c.edits].reverse()) lines.splice(i,j-i,s);
  file.bytes = Buffer.from(lines.join(""));
  assert.equal(sha(file.bytes), c.after, c.path);
 }
 return files;
}
function build(out) {
 const files = compose(), inventory = {};
 fs.mkdirSync(out); // refuse to reuse or overwrite any existing directory
 function write(name, bytes) {
  const to = path.join(out,name);
  fs.mkdirSync(path.dirname(to),{recursive:true});
  fs.writeFileSync(to,bytes,{flag:"wx"});
 }
 for (const [key,{bytes}] of files) {
  write(key.slice(1),bytes);
  inventory[key.slice(1)] = sha(bytes);
 }
 const raw = Buffer.from(JSON.stringify(inventory,null,2)+"\n");
 write("tools/runtime-profile/inventory.json",raw);
 // Keep the desktop redirects, CSP, origin checks, port and Windows opener.
 // Replace the Git-only snapshot reader for this extracted copy alone.
 const source = name=>fs.readFileSync(path.join(profile,name),"utf8").replace(/\r\n/g,"\n");
 const launcher = source("launch.cjs");
 assert.equal(sha(Buffer.from(launcher)), "bd911b912fb1b0d6b56a0bf12c3217bba40cac5e9dee63f13534c3d57cb32d4a");
 const reader = fs.readFileSync(path.join(__dirname,"portable.cjs"),"utf8");
 const code = launcher.slice(0,launcher.indexOf("function manifest(")) +
  'const INVENTORY_SHA="'+sha(raw)+'";\n' + reader +
  launcher.slice(launcher.indexOf("function start("),launcher.indexOf("function parseArgs(")) +
  "module.exports={start,snapshot};\n";
 write("tools/runtime-profile/launch.cjs",code);
 write("tools/runtime-profile/desktop.cjs",source("desktop.cjs").replace("and a committed checkout","and the extracted folder"));
 write("START-FEDERALIS.cmd",fs.readFileSync(path.join(root,"START-FEDERALIS.cmd")));
 write("ROLLBACK.cmd",'@echo off\r\ncall "%~dp0START-FEDERALIS.cmd" --rollback\r\n');
 write("READ-ME.txt", "Federalis - internal combined playtest, December 20, 2026\r\n"+
  "Extract all files first. Use Node.js 22+ and double-click START-FEDERALIS.cmd. No Git or npm install required.\r\n"+
  "Back up your career first. Use a separate browser profile for testing. Export and import old file saves manually.\r\n"+
  "Keep this window open. Use the same profile for Continue. Do not open index.html directly.\r\n"+
  "Stop with Ctrl+C before ROLLBACK.cmd (same saves, original renderer and synchronous saves, same gameplay).\r\n"+
  "This is a development build. Career outcomes and political balance are under review.\r\n");
 return sha(raw);
}
if(require.main===module) console.log(build(path.resolve(process.argv[2])));
module.exports={build,compose};
