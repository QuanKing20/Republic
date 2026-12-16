"use strict";
// Exploratory tasks from Republic review work. Strings remain data, never shell input.
const path=require("node:path"),cp=require("node:child_process"),assert=require("node:assert/strict");
const tasks=[
 ["#293","Office tab scroll position after navigation","restore"],
 ["#275","fundraising after primary defeat","fund"],
 ["#295","journalist selection for interviews","intTick"],
 ["#295","comeback candidate in House elections","challenger"],
 ["#299","executive staffing shifts between departments","exAct"],
 ["#299","packed slot decode before save restore","slotText"]
];
const roots=process.argv.slice(2).map(p=>path.resolve(p));
assert.equal(roots.length,2);
const git=(cwd,...args)=>cp.execFileSync("git",args,{cwd,encoding:"utf8"}).trim();
const lookup=roots.map((p,i)=>{
 assert.equal(git(p,"rev-parse","HEAD"),["26a7ae6a3edd20a307e16b17b6e05e200f7c895a","e628573b5269884e47fdf07fd36d9d0de3f6a2bb"][i]);
 assert.equal(git(p,"status","--porcelain"),"");
 return require(path.join(p,"tools/foundry/knowledge")).brief;
});
const result=tasks.map(([pr,text,symbol])=>{
 const locations=git(roots[1],"grep","-n","-F","function "+symbol+"(","--","src").split("\n");
 assert.equal(locations.length,1);
 const [file,line]=locations[0].split(":");
 const rank=fn=>{const b=fn(text);return {place:b.files.indexOf(file)+1,anchor:b.text.includes(symbol+":"+line),files:b.files}};
 return {pr,text,symbol,file,line,foundation:rank(lookup[0]),hardened:rank(lookup[1]),identifier:rank(q=>lookup[1](q+" "+symbol))};
});
console.log(JSON.stringify(result,null,1));
