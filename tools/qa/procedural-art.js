"use strict";
// Accurate vector artwork for reference compositing and UI review; no invented map shapes or results.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const ROOT=path.resolve(__dirname,"../..");
function mapData(){return vm.runInNewContext(fs.readFileSync(path.join(ROOT,"src/mapdata.js"),"utf8")+"\nMAPD",Object.create(null),{timeout:1000})}
function board(m,home){
 if(!Object.hasOwn(m,home)||!/^[A-Z]{2}$/.test(home))throw Error("Unknown state");
 const ids=Object.keys(m).sort();const paths=ids.map(id=>'<path data-state="'+id+'" d="'+m[id].d+'" fill="'+(id===home?"#be9b63":"#34495e")+'" stroke="#c4c8c8" stroke-width="1.4"><title>'+id+'</title></path>').join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="680" viewBox="0 0 1024 680" role="img" aria-label="United States campaign briefing; home state '+home+'"><rect width="1024" height="680" rx="12" fill="#182838"/><text x="28" y="36" fill="#e7dbc1" font-family="Georgia,serif" font-size="22">CAMPAIGN BRIEFING</text><text x="996" y="36" text-anchor="end" fill="#e7dbc1" font-family="sans-serif" font-size="14">HOME: '+home+'</text><g transform="translate(24 48)">'+paths+'</g><text x="28" y="664" fill="#c4c8c8" font-family="sans-serif" font-size="12">US Census cartographic boundaries • geography only, not a polling forecast</text></svg>';
}
function test(m){assert.ok(Object.keys(m).length>=50);for(const k of ["AL","AK","HI","OH","TX","CA","NY"])assert.ok(m[k]?.d);const s=board(m,"OH");assert.equal((s.match(/data-state=/g)||[]).length,Object.keys(m).length);assert.equal((s.match(/fill="#be9b63"/g)||[]).length,1);assert.throws(()=>board(m,"<x>"));console.log("Procedural geographic artwork checks passed.");}
function main(){const m=mapData();if(process.argv.includes("--self-test"))return test(m);const home=process.argv.find(a=>a.startsWith("--state="))?.slice(8)||"OH";const dir=path.join(process.env.FEDERALIS_HOME||"D:\\Documents\\Federalis","artwork-procedural");fs.mkdirSync(dir,{recursive:true});const f=path.join(dir,"campaign-board-"+home+".svg"),s=board(m,home);if(fs.existsSync(f)){if(fs.readFileSync(f,"utf8")!==s)throw Error("Existing board differs; preserved "+f)}else fs.writeFileSync(f,s,{flag:"wx"});console.log(f);}
if(require.main===module)main();module.exports={board,mapData};
